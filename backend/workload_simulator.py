"""
Workload Simulator - Generates actual computational load on data centers
"""

import asyncio
import logging
import multiprocessing
import threading
import time
import random
import numpy as np
from datetime import datetime, timedelta
from typing import Dict, List, Optional
import psutil
import os

from models import TaskAssignment, TaskRequest

logger = logging.getLogger(__name__)

class WorkloadSimulator:
    """Simulates actual computational workloads to generate real load on data centers"""
    
    def __init__(self):
        self.active_tasks: Dict[str, Dict] = {}
        self.cpu_cores = multiprocessing.cpu_count()
        self.total_memory = psutil.virtual_memory().total / (1024**3)  # GB
        self.running = False
        
    async def start_simulator(self):
        """Start the workload simulator"""
        self.running = True
        logger.info("Workload simulator started")
        
    async def stop_simulator(self):
        """Stop the workload simulator and all running tasks"""
        self.running = False
        
        # Stop all active tasks
        for task_id in list(self.active_tasks.keys()):
            await self.stop_task(task_id)
            
        logger.info("Workload simulator stopped")
    
    async def execute_task(self, assignment: TaskAssignment) -> bool:
        """Execute a task assignment with actual computational work"""
        try:
            task_id = assignment.task_id
            
            if task_id in self.active_tasks:
                logger.warning(f"Task {task_id} is already running")
                return False
            
            # Determine task type from task_id or use balanced as default
            task_type = "balanced"
            if "CPU" in task_id.upper():
                task_type = "cpu_intensive"
            elif "MEM" in task_id.upper():
                task_type = "memory_intensive"
            elif "IO" in task_id.upper():
                task_type = "io_intensive"
            
            # Create task info
            task_info = {
                'assignment': assignment,
                'task_type': task_type,
                'start_time': datetime.utcnow(),
                'duration': assignment.predicted_completion_time,
                'processes': [],
                'threads': [],
                'stop_event': threading.Event()
            }
            
            self.active_tasks[task_id] = task_info
            
            # Start the workload in background
            asyncio.create_task(self._run_workload(task_info))
            
            logger.info(f"Started executing task {task_id} ({task_type}) for {assignment.predicted_completion_time}s")
            return True
            
        except Exception as e:
            logger.error(f"Error executing task {assignment.task_id}: {str(e)}")
            return False
    
    async def stop_task(self, task_id: str) -> bool:
        """Stop a running task"""
        try:
            if task_id not in self.active_tasks:
                return False
            
            task_info = self.active_tasks[task_id]
            
            # Signal stop
            task_info['stop_event'].set()
            
            # Terminate processes
            for process in task_info['processes']:
                if process.is_alive():
                    process.terminate()
                    process.join(timeout=5)
                    if process.is_alive():
                        process.kill()
            
            # Wait for threads
            for thread in task_info['threads']:
                if thread.is_alive():
                    thread.join(timeout=5)
            
            # Remove from active tasks
            del self.active_tasks[task_id]
            
            logger.info(f"Stopped task {task_id}")
            return True
            
        except Exception as e:
            logger.error(f"Error stopping task {task_id}: {str(e)}")
            return False
    
    async def _run_workload(self, task_info: Dict):
        """Run the actual workload for a task"""
        try:
            task_type = task_info['task_type']
            duration = task_info['duration']
            stop_event = task_info['stop_event']
            
            if task_type == "cpu_intensive":
                await self._cpu_intensive_workload(task_info, duration, stop_event)
            elif task_type == "memory_intensive":
                await self._memory_intensive_workload(task_info, duration, stop_event)
            elif task_type == "io_intensive":
                await self._io_intensive_workload(task_info, duration, stop_event)
            else:
                await self._balanced_workload(task_info, duration, stop_event)
                
        except Exception as e:
            logger.error(f"Error in workload execution: {str(e)}")
        finally:
            # Clean up
            task_id = task_info['assignment'].task_id
            if task_id in self.active_tasks:
                del self.active_tasks[task_id]
    
    async def _cpu_intensive_workload(self, task_info: Dict, duration: int, stop_event: threading.Event):
        """Generate CPU-intensive workload"""
        def cpu_work():
            end_time = time.time() + duration
            while time.time() < end_time and not stop_event.is_set():
                # Perform CPU-intensive calculations
                result = sum(i * i * i for i in range(10000))
                # Add some randomness to prevent optimization
                result += random.randint(1, 1000)
        
        # Create multiple processes to utilize CPU cores
        num_processes = min(4, self.cpu_cores)
        processes = []
        
        for _ in range(num_processes):
            process = multiprocessing.Process(target=cpu_work)
            process.start()
            processes.append(process)
            task_info['processes'].append(process)
        
        # Wait for completion or stop signal
        await asyncio.sleep(duration)
    
    async def _memory_intensive_workload(self, task_info: Dict, duration: int, stop_event: threading.Event):
        """Generate memory-intensive workload"""
        def memory_work():
            arrays = []
            end_time = time.time() + duration
            
            while time.time() < end_time and not stop_event.is_set():
                try:
                    # Allocate memory in chunks
                    size = random.randint(10, 100) * 1024 * 1024  # 10-100 MB
                    array = np.random.random(size // 8)  # 8 bytes per float64
                    arrays.append(array)
                    
                    # Occasionally free some memory
                    if len(arrays) > 10:
                        arrays.pop(0)
                    
                    time.sleep(0.1)
                except MemoryError:
                    # Free some memory if we hit limits
                    arrays = arrays[-5:] if arrays else []
                    time.sleep(1)
        
        thread = threading.Thread(target=memory_work)
        thread.start()
        task_info['threads'].append(thread)
        
        await asyncio.sleep(duration)
    
    async def _io_intensive_workload(self, task_info: Dict, duration: int, stop_event: threading.Event):
        """Generate I/O-intensive workload"""
        def io_work():
            end_time = time.time() + duration
            temp_files = []
            
            while time.time() < end_time and not stop_event.is_set():
                try:
                    # Create temporary files and perform I/O operations
                    filename = f"/tmp/workload_{random.randint(1000, 9999)}.tmp"
                    temp_files.append(filename)
                    
                    # Write data
                    with open(filename, 'wb') as f:
                        data = os.urandom(1024 * 1024)  # 1MB random data
                        f.write(data)
                    
                    # Read data back
                    with open(filename, 'rb') as f:
                        _ = f.read()
                    
                    # Clean up old files
                    if len(temp_files) > 5:
                        old_file = temp_files.pop(0)
                        try:
                            os.remove(old_file)
                        except:
                            pass
                    
                    time.sleep(0.1)
                    
                except Exception:
                    time.sleep(1)
            
            # Clean up all temp files
            for filename in temp_files:
                try:
                    os.remove(filename)
                except:
                    pass
        
        thread = threading.Thread(target=io_work)
        thread.start()
        task_info['threads'].append(thread)
        
        await asyncio.sleep(duration)
    
    async def _balanced_workload(self, task_info: Dict, duration: int, stop_event: threading.Event):
        """Generate balanced workload (CPU + Memory + I/O)"""
        # Run a combination of workloads with reduced intensity
        tasks = [
            self._cpu_intensive_workload(task_info, duration // 3, stop_event),
            self._memory_intensive_workload(task_info, duration // 3, stop_event),
            self._io_intensive_workload(task_info, duration // 3, stop_event)
        ]
        
        # Run tasks sequentially with some overlap
        for i, task in enumerate(tasks):
            if not stop_event.is_set():
                await asyncio.sleep(i * duration // 6)  # Stagger start times
                asyncio.create_task(task)
        
        await asyncio.sleep(duration)
    
    def get_active_tasks(self) -> List[Dict]:
        """Get information about currently active tasks"""
        active = []
        for task_id, task_info in self.active_tasks.items():
            runtime = (datetime.utcnow() - task_info['start_time']).total_seconds()
            active.append({
                'task_id': task_id,
                'task_type': task_info['task_type'],
                'runtime': runtime,
                'duration': task_info['duration'],
                'progress': min(100, (runtime / task_info['duration']) * 100),
                'processes': len(task_info['processes']),
                'threads': len(task_info['threads'])
            })
        return active
    
    def get_simulator_stats(self) -> Dict:
        """Get simulator statistics"""
        return {
            'running': self.running,
            'active_tasks': len(self.active_tasks),
            'cpu_cores': self.cpu_cores,
            'total_memory_gb': self.total_memory,
            'tasks': self.get_active_tasks()
        }

# Global simulator instance
workload_simulator = WorkloadSimulator()
