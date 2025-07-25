#!/usr/bin/env python3
"""
Task Simulator - Simulates various computational tasks in a data center
"""

import os
import time
import random
import threading
import multiprocessing
import psutil
import numpy as np
from datetime import datetime
import logging

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(f"TaskSimulator-{os.getenv('DC_ID', 'DC1')}")

class TaskSimulator:
    def __init__(self):
        self.dc_id = os.getenv('DC_ID', 'DC1')
        self.dc_name = os.getenv('DC_NAME', 'DataCenter-1')
        self.cpu_cores = int(os.getenv('CPU_CORES', '4'))
        self.memory_gb = float(os.getenv('MEMORY_GB', '8'))
        self.running_tasks = []
        self.task_counter = 0
        
    def cpu_intensive_task(self, duration: int, intensity: float = 0.7):
        """Simulate CPU-intensive task"""
        task_id = f"{self.dc_id}-CPU-{self.task_counter}"
        self.task_counter += 1
        
        logger.info(f"Starting CPU task {task_id} for {duration}s at {intensity*100}% intensity")
        
        start_time = time.time()
        end_time = start_time + duration
        
        def cpu_worker():
            while time.time() < end_time:
                # Perform CPU-intensive calculations
                for _ in range(int(1000000 * intensity)):
                    _ = sum(i * i for i in range(100))
                time.sleep(0.01)  # Small break to allow monitoring
        
        # Start multiple threads based on intensity
        threads = []
        num_threads = max(1, int(self.cpu_cores * intensity))
        
        for _ in range(num_threads):
            thread = threading.Thread(target=cpu_worker)
            thread.start()
            threads.append(thread)
        
        # Wait for all threads to complete
        for thread in threads:
            thread.join()
        
        logger.info(f"Completed CPU task {task_id}")
    
    def memory_intensive_task(self, duration: int, memory_mb: int = 512):
        """Simulate memory-intensive task"""
        task_id = f"{self.dc_id}-MEM-{self.task_counter}"
        self.task_counter += 1
        
        logger.info(f"Starting Memory task {task_id} for {duration}s using {memory_mb}MB")
        
        try:
            # Allocate memory
            data_arrays = []
            chunk_size = 1024 * 1024  # 1MB chunks
            num_chunks = memory_mb
            
            for i in range(num_chunks):
                # Create array filled with random data
                chunk = np.random.random(chunk_size // 8).astype(np.float64)  # 8 bytes per float64
                data_arrays.append(chunk)
                
                if i % 100 == 0:  # Log progress every 100MB
                    logger.debug(f"Allocated {i}MB for task {task_id}")
            
            # Keep memory allocated for the duration
            start_time = time.time()
            while time.time() - start_time < duration:
                # Occasionally access the data to prevent optimization
                if random.random() < 0.1:
                    random_array = random.choice(data_arrays)
                    _ = np.sum(random_array[:1000])
                time.sleep(1)
            
            logger.info(f"Completed Memory task {task_id}")
            
        except MemoryError:
            logger.warning(f"Memory task {task_id} hit memory limit")
        except Exception as e:
            logger.error(f"Error in memory task {task_id}: {str(e)}")
    
    def io_intensive_task(self, duration: int):
        """Simulate I/O intensive task"""
        task_id = f"{self.dc_id}-IO-{self.task_counter}"
        self.task_counter += 1
        
        logger.info(f"Starting I/O task {task_id} for {duration}s")
        
        start_time = time.time()
        file_counter = 0
        
        try:
            while time.time() - start_time < duration:
                # Create temporary files and perform I/O operations
                filename = f"/tmp/io_task_{task_id}_{file_counter}.tmp"
                
                # Write data
                with open(filename, 'w') as f:
                    for _ in range(1000):
                        f.write(f"Line {_} of data for I/O simulation task {task_id}\n")
                
                # Read data back
                with open(filename, 'r') as f:
                    lines = f.readlines()
                    _ = len(lines)
                
                # Clean up
                os.remove(filename)
                file_counter += 1
                
                time.sleep(0.1)  # Small delay between operations
            
            logger.info(f"Completed I/O task {task_id}")
            
        except Exception as e:
            logger.error(f"Error in I/O task {task_id}: {str(e)}")
    
    def balanced_task(self, duration: int):
        """Simulate balanced CPU/Memory/I/O task"""
        task_id = f"{self.dc_id}-BAL-{self.task_counter}"
        self.task_counter += 1
        
        logger.info(f"Starting Balanced task {task_id} for {duration}s")
        
        # Run different components in parallel
        def cpu_component():
            self.cpu_intensive_task(duration // 2, 0.3)
        
        def memory_component():
            self.memory_intensive_task(duration // 2, 256)
        
        def io_component():
            self.io_intensive_task(duration // 2)
        
        threads = [
            threading.Thread(target=cpu_component),
            threading.Thread(target=memory_component),
            threading.Thread(target=io_component)
        ]
        
        for thread in threads:
            thread.start()
        
        for thread in threads:
            thread.join()
        
        logger.info(f"Completed Balanced task {task_id}")
    
    def generate_random_task(self):
        """Generate a random task based on realistic patterns"""
        task_types = ['cpu', 'memory', 'io', 'balanced']
        task_type = random.choice(task_types)
        
        # Task duration: 30 seconds to 10 minutes
        duration = random.randint(30, 600)
        
        if task_type == 'cpu':
            intensity = random.uniform(0.3, 0.9)
            threading.Thread(
                target=self.cpu_intensive_task,
                args=(duration, intensity)
            ).start()
            
        elif task_type == 'memory':
            memory_mb = random.randint(128, min(1024, int(self.memory_gb * 1024 * 0.3)))
            threading.Thread(
                target=self.memory_intensive_task,
                args=(duration, memory_mb)
            ).start()
            
        elif task_type == 'io':
            threading.Thread(
                target=self.io_intensive_task,
                args=(duration,)
            ).start()
            
        elif task_type == 'balanced':
            threading.Thread(
                target=self.balanced_task,
                args=(duration,)
            ).start()
    
    def run_continuous_simulation(self):
        """Run continuous task simulation"""
        logger.info(f"Starting continuous task simulation for {self.dc_name}")
        
        while True:
            try:
                # Generate tasks at random intervals
                interval = random.randint(10, 60)  # 10 seconds to 1 minute
                time.sleep(interval)
                
                # Check current system load before generating new task
                cpu_percent = psutil.cpu_percent(interval=1)
                memory_percent = psutil.virtual_memory().percent
                
                # Reduce task generation if system is heavily loaded
                if cpu_percent < 80 and memory_percent < 85:
                    self.generate_random_task()
                else:
                    logger.info(f"System load high (CPU: {cpu_percent}%, Memory: {memory_percent}%), skipping task generation")
                
            except KeyboardInterrupt:
                logger.info("Task simulation stopped")
                break
            except Exception as e:
                logger.error(f"Error in task simulation: {str(e)}")
                time.sleep(5)  # Wait before retrying

def main():
    """Main function"""
    simulator = TaskSimulator()
    
    # Start with some initial load
    logger.info("Starting initial background load...")
    
    # Generate some initial tasks
    for _ in range(2):
        simulator.generate_random_task()
        time.sleep(5)
    
    # Start continuous simulation
    simulator.run_continuous_simulation()

if __name__ == "__main__":
    main()
