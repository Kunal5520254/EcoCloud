import os
import logging
from datetime import datetime, timedelta
from typing import List, Optional, Dict, Any
from motor.motor_asyncio import AsyncIOMotorClient
from pymongo import ASCENDING, DESCENDING
import asyncio

from models import (
    MetricData, TaskAssignment, DataCenterStatus, 
    EnergyReport, SystemStats, SystemAlert
)

logger = logging.getLogger(__name__)

class Database:
    """MongoDB database connection and operations"""
    
    def __init__(self):
        self.client: Optional[AsyncIOMotorClient] = None
        self.db = None
        self.mongodb_url = os.getenv("MONGODB_URL", "mongodb://admin:smartgreen123@localhost:27017/smartgreen_db?authSource=admin")
        
    async def connect(self):
        """Connect to MongoDB"""
        try:
            self.client = AsyncIOMotorClient(self.mongodb_url)
            self.db = self.client.smartgreen_db
            
            # Test connection
            await self.client.admin.command('ping')
            logger.info("Connected to MongoDB successfully")
            
            # Create indexes
            await self._create_indexes()
            
        except Exception as e:
            logger.error(f"Failed to connect to MongoDB: {str(e)}")
            raise
    
    async def disconnect(self):
        """Disconnect from MongoDB"""
        if self.client:
            self.client.close()
            logger.info("Disconnected from MongoDB")
    
    async def _create_indexes(self):
        """Create database indexes for better performance"""
        try:
            # Metrics collection indexes
            await self.db.metrics.create_index([("dc_id", ASCENDING), ("timestamp", DESCENDING)])
            await self.db.metrics.create_index([("timestamp", DESCENDING)])
            
            # Task assignments collection indexes
            await self.db.task_assignments.create_index([("task_id", ASCENDING)])
            await self.db.task_assignments.create_index([("assigned_dc_id", ASCENDING), ("assignment_timestamp", DESCENDING)])
            await self.db.task_assignments.create_index([("assignment_timestamp", DESCENDING)])
            
            # Alerts collection indexes
            await self.db.alerts.create_index([("timestamp", DESCENDING)])
            await self.db.alerts.create_index([("dc_id", ASCENDING), ("resolved", ASCENDING)])
            
            logger.info("Database indexes created successfully")
            
        except Exception as e:
            logger.error(f"Error creating indexes: {str(e)}")
    
    async def store_metric(self, metric: MetricData):
        """Store a metric data point"""
        try:
            metric_dict = metric.model_dump()
            await self.db.metrics.insert_one(metric_dict)
        except Exception as e:
            logger.error(f"Error storing metric: {str(e)}")
            raise
    
    async def get_latest_metrics(self) -> List[DataCenterStatus]:
        """Get the latest metrics for all data centers"""
        try:
            pipeline = [
                {"$sort": {"timestamp": -1}},
                {"$group": {
                    "_id": "$dc_id",
                    "latest_metric": {"$first": "$$ROOT"}
                }},
                {"$replaceRoot": {"newRoot": "$latest_metric"}}
            ]

            cursor = self.db.metrics.aggregate(pipeline)
            metrics = []

            async for doc in cursor:
                # Ensure timestamp is properly formatted as ISO string
                timestamp = doc["timestamp"]
                if hasattr(timestamp, 'isoformat'):
                    timestamp_str = timestamp.isoformat()
                else:
                    timestamp_str = str(timestamp)

                status = DataCenterStatus(
                    dc_id=doc["dc_id"],
                    dc_name=doc["dc_name"],
                    last_update=timestamp_str,
                    cpu_usage=float(doc["cpu_usage"]),
                    memory_usage=float(doc["memory_usage"]),
                    active_tasks=int(doc.get("active_tasks", 0)),
                    total_cores=int(doc["total_cores"]),
                    total_memory_gb=float(doc["total_memory_gb"]),
                    power_consumption=float(doc.get("power_consumption", 0)),
                    status="online",
                    efficiency_score=self._calculate_efficiency_score(doc)
                )
                metrics.append(status)

            return metrics

        except Exception as e:
            logger.error(f"Error fetching latest metrics: {str(e)}")
            raise
    
    async def get_metrics_history(self, dc_id: str, since: datetime) -> List[Dict[str, Any]]:
        """Get historical metrics for a specific data center"""
        try:
            cursor = self.db.metrics.find(
                {"dc_id": dc_id, "timestamp": {"$gte": since}},
                {"_id": 0}
            ).sort("timestamp", ASCENDING)
            
            return await cursor.to_list(length=None)
            
        except Exception as e:
            logger.error(f"Error fetching metrics history: {str(e)}")
            raise
    
    async def store_task_assignment(self, assignment: TaskAssignment):
        """Store a task assignment"""
        try:
            assignment_dict = assignment.model_dump()
            await self.db.task_assignments.insert_one(assignment_dict)
        except Exception as e:
            logger.error(f"Error storing task assignment: {str(e)}")
            raise
    
    async def get_task_assignments(self, limit: int = 100) -> List[Dict[str, Any]]:
        """Get recent task assignments"""
        try:
            cursor = self.db.task_assignments.find(
                {},
                {"_id": 0}
            ).sort("assignment_timestamp", DESCENDING).limit(limit)

            return await cursor.to_list(length=None)

        except Exception as e:
            logger.error(f"Error fetching task assignments: {str(e)}")
            raise

    async def cancel_task(self, task_id: str) -> bool:
        """Cancel a task by updating its status"""
        try:
            result = await self.db.task_assignments.update_one(
                {"task_id": task_id},
                {
                    "$set": {
                        "status": "cancelled",
                        "cancelled_timestamp": datetime.utcnow()
                    }
                }
            )
            return result.modified_count > 0
        except Exception as e:
            logger.error(f"Error cancelling task {task_id}: {str(e)}")
            raise

    async def update_task_status(self, task_id: str, status: str) -> bool:
        """Update task status"""
        try:
            update_data = {
                "status": status,
                "last_updated": datetime.utcnow()
            }

            # Add specific timestamp fields based on status
            if status == "running":
                update_data["started_timestamp"] = datetime.utcnow()
            elif status == "completed":
                update_data["completed_timestamp"] = datetime.utcnow()
            elif status == "cancelled":
                update_data["cancelled_timestamp"] = datetime.utcnow()
            elif status == "failed":
                update_data["failed_timestamp"] = datetime.utcnow()

            result = await self.db.task_assignments.update_one(
                {"task_id": task_id},
                {"$set": update_data}
            )
            return result.modified_count > 0
        except Exception as e:
            logger.error(f"Error updating task {task_id} status: {str(e)}")
            raise
    
    async def get_energy_report(self, since: datetime) -> EnergyReport:
        """Generate energy consumption report"""
        try:
            # Aggregate energy data by data center
            pipeline = [
                {"$match": {"timestamp": {"$gte": since}}},
                {"$group": {
                    "_id": "$dc_id",
                    "total_energy": {"$sum": "$power_consumption"},
                    "avg_efficiency": {"$avg": {
                        "$divide": [
                            {"$add": ["$cpu_usage", "$memory_usage"]},
                            200  # Normalize to 0-1 scale
                        ]
                    }},
                    "peak_power": {"$max": "$power_consumption"}
                }}
            ]
            
            cursor = self.db.metrics.aggregate(pipeline)
            energy_by_dc = {}
            total_energy = 0
            peak_consumption = 0
            efficiency_scores = []
            
            async for doc in cursor:
                dc_energy = doc["total_energy"] / 1000  # Convert to kWh
                energy_by_dc[doc["_id"]] = dc_energy
                total_energy += dc_energy
                peak_consumption = max(peak_consumption, doc["peak_power"])
                efficiency_scores.append(doc["avg_efficiency"])
            
            average_efficiency = sum(efficiency_scores) / len(efficiency_scores) if efficiency_scores else 0
            
            # Estimate energy savings (simplified calculation)
            energy_savings = total_energy * 0.15  # Assume 15% savings from ML scheduling
            
            # Estimate carbon footprint (0.5 kg CO2 per kWh - average grid)
            carbon_footprint = total_energy * 0.5
            
            return EnergyReport(
                report_period_start=since,
                report_period_end=datetime.utcnow(),
                total_energy_consumed=total_energy,
                energy_by_dc=energy_by_dc,
                average_efficiency=average_efficiency,
                peak_consumption=peak_consumption,
                energy_savings=energy_savings,
                carbon_footprint=carbon_footprint
            )
            
        except Exception as e:
            logger.error(f"Error generating energy report: {str(e)}")
            raise
    
    async def get_system_stats(self) -> SystemStats:
        """Get overall system statistics with real-time data"""
        try:
            # Count data centers
            total_dcs = await self.db.metrics.distinct("dc_id")

            # Count active data centers (updated in last 2 minutes for real-time feel)
            two_minutes_ago = datetime.utcnow() - timedelta(minutes=2)
            active_dcs = await self.db.metrics.distinct(
                "dc_id",
                {"timestamp": {"$gte": two_minutes_ago}}
            )

            # Count total tasks processed
            total_tasks = await self.db.task_assignments.count_documents({})

            # Count tasks currently in queue (assigned or running)
            tasks_in_queue = await self.db.task_assignments.count_documents({
                "status": {"$in": ["assigned", "running"]}
            })

            # Calculate real average response time from recent completed tasks
            recent_completed = await self.db.task_assignments.find({
                "status": "completed",
                "completed_timestamp": {"$gte": datetime.utcnow() - timedelta(hours=1)}
            }).to_list(length=100)

            avg_response_time = 2.5  # Default
            if recent_completed:
                response_times = []
                for task in recent_completed:
                    if task.get("started_timestamp") and task.get("completed_timestamp"):
                        start = task["started_timestamp"]
                        end = task["completed_timestamp"]
                        if isinstance(start, str):
                            start = datetime.fromisoformat(start.replace('Z', '+00:00'))
                        if isinstance(end, str):
                            end = datetime.fromisoformat(end.replace('Z', '+00:00'))
                        response_times.append((end - start).total_seconds())

                if response_times:
                    avg_response_time = sum(response_times) / len(response_times)

            # System uptime (time since first metric)
            first_metric = await self.db.metrics.find_one({}, sort=[("timestamp", ASCENDING)])
            uptime_hours = 0
            if first_metric:
                uptime_delta = datetime.utcnow() - first_metric["timestamp"]
                uptime_hours = uptime_delta.total_seconds() / 3600

            # Get ML model accuracy from recent predictions
            ml_accuracy = 0.85  # Default
            try:
                # This would be calculated from actual ML model performance
                # For now, simulate based on recent task success rate
                recent_tasks = await self.db.task_assignments.find({
                    "assignment_timestamp": {"$gte": datetime.utcnow() - timedelta(hours=24)}
                }).to_list(length=1000)

                if recent_tasks:
                    successful_tasks = len([t for t in recent_tasks if t.get("status") == "completed"])
                    ml_accuracy = min(0.95, max(0.75, successful_tasks / len(recent_tasks)))
            except:
                pass

            return SystemStats(
                total_data_centers=len(total_dcs),
                active_data_centers=len(active_dcs),
                total_tasks_processed=total_tasks,
                tasks_in_queue=tasks_in_queue,
                average_response_time=avg_response_time,
                system_uptime=uptime_hours,
                ml_model_accuracy=ml_accuracy,
                last_model_update=datetime.utcnow() - timedelta(hours=6)  # Placeholder
            )
            
        except Exception as e:
            logger.error(f"Error fetching system stats: {str(e)}")
            raise
    
    async def cleanup_old_metrics(self, cutoff: datetime) -> int:
        """Clean up old metrics data"""
        try:
            result = await self.db.metrics.delete_many({"timestamp": {"$lt": cutoff}})
            return result.deleted_count
        except Exception as e:
            logger.error(f"Error during cleanup: {str(e)}")
            raise
    
    def _calculate_efficiency_score(self, metric_doc: Dict[str, Any]) -> float:
        """Calculate efficiency score for a data center"""
        try:
            cpu_usage = metric_doc.get("cpu_usage", 0)
            memory_usage = metric_doc.get("memory_usage", 0)
            power_consumption = metric_doc.get("power_consumption", 100)
            
            # Simple efficiency calculation: resource utilization vs power consumption
            utilization = (cpu_usage + memory_usage) / 200  # Normalize to 0-1
            efficiency = utilization / (power_consumption / 100) if power_consumption > 0 else 0
            
            return min(max(efficiency, 0), 1)  # Clamp between 0 and 1
            
        except Exception:
            return 0.5  # Default efficiency score
