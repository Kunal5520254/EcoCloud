from fastapi import FastAPI, HTTPException, BackgroundTasks
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from contextlib import asynccontextmanager
import asyncio
import logging
from datetime import datetime, timedelta
from typing import List, Optional, Dict, Any
import os

from database import Database
from models import (
    MetricData, TaskRequest, TaskAssignment,
    DataCenterStatus, EnergyReport, SystemStats
)
from ml_scheduler.scheduler import MLScheduler
from workload_simulator import workload_simulator

# Configure logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

# Global variables
db: Database = None
ml_scheduler: MLScheduler = None

@asynccontextmanager
async def lifespan(app: FastAPI):
    """Application lifespan manager"""
    global db, ml_scheduler
    
    # Startup
    logger.info("Starting SmartGreen Cloud Backend...")
    
    # Initialize database
    db = Database()
    await db.connect()
    
    # Initialize ML scheduler
    ml_scheduler = MLScheduler(db)
    await ml_scheduler.initialize()
    
    # Start background tasks
    asyncio.create_task(cleanup_old_metrics())

    # Initialize workload simulator
    await workload_simulator.start_simulator()

    logger.info("Backend startup complete!")

    yield

    # Shutdown
    logger.info("Shutting down backend...")
    await workload_simulator.stop_simulator()
    if db:
        await db.disconnect()

# Create FastAPI app
app = FastAPI(
    title="SmartGreen Cloud API",
    description="Energy-Efficient Resource Management System",
    version="1.0.0",
    lifespan=lifespan
)

# CORS middleware - Allow both port 3000 and 3001 for frontend
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:3000",
        "http://127.0.0.1:3000",
        "http://localhost:3001",
        "http://127.0.0.1:3001"
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Health check endpoint
@app.get("/health")
async def health_check():
    """Health check endpoint"""
    return {
        "status": "healthy",
        "timestamp": datetime.utcnow().isoformat(),
        "version": "1.0.0"
    }

# Metrics endpoints
@app.post("/api/metrics/report")
async def report_metrics(metric: MetricData):
    """Receive metrics from data center monitoring agents"""
    try:
        await db.store_metric(metric)
        logger.info(f"Stored metric from {metric.dc_id}: CPU={metric.cpu_usage}%, Memory={metric.memory_usage}%")
        return {"status": "success", "message": "Metric stored successfully"}
    except Exception as e:
        logger.error(f"Error storing metric: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/api/metrics/live", response_model=List[DataCenterStatus])
async def get_live_metrics():
    """Get current live metrics for all data centers"""
    try:
        metrics = await db.get_latest_metrics()
        return metrics
    except Exception as e:
        logger.error(f"Error fetching live metrics: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/api/metrics/history/{dc_id}")
async def get_metrics_history(dc_id: str, hours: int = 24):
    """Get historical metrics for a specific data center"""
    try:
        since = datetime.utcnow() - timedelta(hours=hours)
        metrics = await db.get_metrics_history(dc_id, since)
        return metrics
    except Exception as e:
        logger.error(f"Error fetching metrics history: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))

# Task scheduling endpoints
@app.post("/api/tasks/schedule", response_model=TaskAssignment)
async def schedule_task(task: TaskRequest):
    """Schedule a new task using ML-based energy-efficient assignment"""
    try:
        assignment = await ml_scheduler.schedule_task(task)
        logger.info(f"Task {task.task_id} assigned to {assignment.assigned_dc_id} (confidence: {assignment.confidence:.2f})")

        # Execute the task with actual workload (if enabled)
        execution_started = await workload_simulator.execute_task(assignment)
        if execution_started:
            logger.info(f"Started workload execution for task {task.task_id}")

        return assignment
    except Exception as e:
        logger.error(f"Error scheduling task: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/api/tasks/assignments")
async def get_task_assignments(limit: int = 100):
    """Get recent task assignments"""
    try:
        assignments = await db.get_task_assignments(limit)
        return assignments
    except Exception as e:
        logger.error(f"Error fetching task assignments: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/api/tasks/active/{dc_id}")
async def get_active_tasks_for_dc(dc_id: str):
    """Get active tasks count for a specific data center"""
    try:
        assignments = await db.get_task_assignments(1000)  # Get more to ensure we have all active
        active_count = 0
        active_tasks = []

        for task in assignments:
            if (task.get('assigned_dc_id') == dc_id and
                task.get('status', 'assigned') in ['assigned', 'running']):
                active_count += 1
                active_tasks.append({
                    'task_id': task.get('task_id'),
                    'status': task.get('status', 'assigned'),
                    'assignment_timestamp': task.get('assignment_timestamp')
                })

        return {
            'dc_id': dc_id,
            'active_count': active_count,
            'active_tasks': active_tasks
        }
    except Exception as e:
        logger.error(f"Error fetching active tasks for DC {dc_id}: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))

@app.delete("/api/tasks/{task_id}")
async def remove_task(task_id: str):
    """Remove/cancel a task"""
    try:
        # Update task status to cancelled in database
        result = await db.cancel_task(task_id)
        if result:
            return {"message": f"Task {task_id} has been cancelled successfully", "task_id": task_id}
        else:
            raise HTTPException(status_code=404, detail="Task not found")
    except Exception as e:
        logger.error(f"Error cancelling task {task_id}: {str(e)}")
        raise HTTPException(status_code=500, detail="Failed to cancel task")

@app.patch("/api/tasks/{task_id}/status")
async def update_task_status(task_id: str, status: str):
    """Update task status (running, completed, cancelled, failed)"""
    try:
        valid_statuses = ["running", "completed", "cancelled", "failed"]
        if status not in valid_statuses:
            raise HTTPException(status_code=400, detail=f"Invalid status. Must be one of: {valid_statuses}")

        # Handle workload simulator actions
        if status == "cancelled" or status == "failed":
            await workload_simulator.stop_task(task_id)

        result = await db.update_task_status(task_id, status)
        if result:
            return {"message": f"Task {task_id} status updated to {status}", "task_id": task_id, "status": status}
        else:
            raise HTTPException(status_code=404, detail="Task not found")
    except Exception as e:
        logger.error(f"Error updating task {task_id} status: {str(e)}")
        raise HTTPException(status_code=500, detail="Failed to update task status")

# Workload management endpoints
@app.get("/api/workload/status")
async def get_workload_status():
    """Get current workload simulator status"""
    try:
        return workload_simulator.get_simulator_stats()
    except Exception as e:
        logger.error(f"Error getting workload status: {str(e)}")
        raise HTTPException(status_code=500, detail="Failed to get workload status")

@app.get("/api/workload/tasks")
async def get_active_workload_tasks():
    """Get currently executing workload tasks"""
    try:
        return workload_simulator.get_active_tasks()
    except Exception as e:
        logger.error(f"Error getting active workload tasks: {str(e)}")
        raise HTTPException(status_code=500, detail="Failed to get active tasks")

@app.post("/api/workload/stop/{task_id}")
async def stop_workload_task(task_id: str):
    """Stop a specific workload task"""
    try:
        success = await workload_simulator.stop_task(task_id)
        if success:
            return {"message": f"Workload task {task_id} stopped successfully", "task_id": task_id}
        else:
            raise HTTPException(status_code=404, detail="Task not found or already stopped")
    except Exception as e:
        logger.error(f"Error stopping workload task {task_id}: {str(e)}")
        raise HTTPException(status_code=500, detail="Failed to stop workload task")

# Analytics endpoints
@app.get("/api/analytics/energy-report", response_model=EnergyReport)
async def get_energy_report(hours: int = 24):
    """Get energy consumption report"""
    try:
        since = datetime.utcnow() - timedelta(hours=hours)
        report = await db.get_energy_report(since)
        return report
    except Exception as e:
        logger.error(f"Error generating energy report: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/api/analytics/system-stats", response_model=SystemStats)
async def get_system_stats():
    """Get overall system statistics"""
    try:
        stats = await db.get_system_stats()
        return stats
    except Exception as e:
        logger.error(f"Error fetching system stats: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))

# ML Model endpoints
@app.post("/api/ml/retrain")
async def retrain_model(background_tasks: BackgroundTasks):
    """Trigger ML model retraining"""
    try:
        background_tasks.add_task(ml_scheduler.retrain_model)
        return {"status": "success", "message": "Model retraining started"}
    except Exception as e:
        logger.error(f"Error starting model retraining: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/api/ml/model-info")
async def get_model_info():
    """Get information about the current ML model"""
    try:
        info = await ml_scheduler.get_model_info()
        return info
    except Exception as e:
        logger.error(f"Error fetching model info: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))

# Background tasks
async def cleanup_old_metrics():
    """Clean up old metrics data periodically"""
    while True:
        try:
            # Clean up metrics older than 7 days
            cutoff = datetime.utcnow() - timedelta(days=7)
            deleted_count = await db.cleanup_old_metrics(cutoff)
            if deleted_count > 0:
                logger.info(f"Cleaned up {deleted_count} old metric records")
        except Exception as e:
            logger.error(f"Error during cleanup: {str(e)}")
        
        # Run cleanup every hour
        await asyncio.sleep(3600)

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
