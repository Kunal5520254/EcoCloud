#!/usr/bin/env python3
"""
Monitoring Agent - Collects system metrics and sends to backend API
"""

import os
import time
import json
import asyncio
import aiohttp
import psutil
import logging
from datetime import datetime
from typing import Dict, Any

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(f"MonitoringAgent-{os.getenv('DC_ID', 'DC1')}")

class MonitoringAgent:
    def __init__(self):
        self.dc_id = os.getenv('DC_ID', 'DC1')
        self.dc_name = os.getenv('DC_NAME', 'DataCenter-1')
        self.backend_url = os.getenv('BACKEND_URL', 'http://localhost:8000')
        self.cpu_cores = int(os.getenv('CPU_CORES', '4'))
        self.memory_gb = float(os.getenv('MEMORY_GB', '8'))
        self.report_interval = 5  # seconds
        self.session = None
        
    async def initialize(self):
        """Initialize the monitoring agent"""
        self.session = aiohttp.ClientSession(
            timeout=aiohttp.ClientTimeout(total=10)
        )
        logger.info(f"Monitoring agent initialized for {self.dc_name}")
    
    async def cleanup(self):
        """Cleanup resources"""
        if self.session:
            await self.session.close()
    
    async def collect_system_metrics(self) -> Dict[str, Any]:
        """Collect current system metrics"""
        try:
            # CPU metrics
            cpu_percent = psutil.cpu_percent(interval=1)
            cpu_count = psutil.cpu_count()
            
            # Memory metrics
            memory = psutil.virtual_memory()
            memory_percent = memory.percent
            memory_used_gb = memory.used / (1024**3)
            memory_total_gb = memory.total / (1024**3)
            
            # Process metrics
            active_processes = len([p for p in psutil.process_iter() if p.status() != psutil.STATUS_ZOMBIE])
            
            # Network I/O (if available)
            try:
                net_io = psutil.net_io_counters()
                network_io = (net_io.bytes_sent + net_io.bytes_recv) / (1024**2)  # MB
            except:
                network_io = 0
            
            # Disk I/O (if available)
            try:
                disk_io = psutil.disk_io_counters()
                disk_io_mb = (disk_io.read_bytes + disk_io.write_bytes) / (1024**2)  # MB
            except:
                disk_io_mb = 0
            
            # Temperature (if available)
            temperature = None
            try:
                temps = psutil.sensors_temperatures()
                if temps:
                    # Get first available temperature sensor
                    for name, entries in temps.items():
                        if entries:
                            temperature = entries[0].current
                            break
            except:
                pass
            
            # Calculate estimated power consumption
            power_consumption = self.calculate_power_consumption(cpu_percent, memory_percent)
            
            # Get real active tasks from backend
            active_tasks = await self.get_active_tasks_count()
            
            # Ensure timestamp is in proper UTC format
            current_time = datetime.utcnow()

            metrics = {
                'dc_id': self.dc_id,
                'dc_name': self.dc_name,
                'timestamp': current_time.isoformat(),  # Remove Z to match expected format
                'cpu_usage': round(cpu_percent, 2),
                'memory_usage': round(memory_percent, 2),
                'active_tasks': active_tasks,
                'total_cores': self.cpu_cores,
                'total_memory_gb': self.memory_gb,
                'power_consumption': round(power_consumption, 2),
                'temperature': temperature,
                'network_io': round(network_io, 2),
                'disk_io': round(disk_io_mb, 2)
            }
            
            return metrics
            
        except Exception as e:
            logger.error(f"Error collecting metrics: {str(e)}")
            return None
    
    def calculate_power_consumption(self, cpu_percent: float, memory_percent: float) -> float:
        """Calculate estimated power consumption based on resource usage"""
        # Base power consumption (idle state)
        base_power = 100  # watts
        
        # CPU power scaling
        cpu_power = (cpu_percent / 100) * 150  # Max 150W for CPU
        
        # Memory power scaling
        memory_power = (memory_percent / 100) * 50  # Max 50W for memory
        
        # Add some randomness to simulate real-world variations
        import random
        variation = random.uniform(0.9, 1.1)
        
        total_power = (base_power + cpu_power + memory_power) * variation
        
        return total_power

    async def get_active_tasks_count(self):
        """Get active tasks count for this data center from backend"""
        try:
            url = f"{self.backend_url}/api/tasks/assignments"
            async with self.session.get(url, timeout=aiohttp.ClientTimeout(total=5)) as response:
                if response.status == 200:
                    assignments = await response.json()
                    # Count tasks assigned to this data center that are running or assigned
                    active_count = 0
                    for task in assignments:
                        if (task.get('assigned_dc_id') == self.dc_id and
                            task.get('status', 'assigned') in ['assigned', 'running']):
                            active_count += 1
                    return active_count
                else:
                    logger.warning(f"Failed to get task assignments: {response.status}")
                    return 0
        except Exception as e:
            logger.warning(f"Error getting active tasks count: {str(e)}")
            # Fallback to process-based estimation
            try:
                active_processes = len([p for p in psutil.process_iter(['pid', 'name']) if p.info['name']])
                return max(0, min(active_processes - 15, 8))  # Subtract system processes, cap at 8
            except:
                return 0

    async def send_metrics_to_backend(self, metrics: Dict[str, Any]) -> bool:
        """Send metrics to the backend API"""
        try:
            url = f"{self.backend_url}/api/metrics/report"
            
            async with self.session.post(url, json=metrics) as response:
                if response.status == 200:
                    logger.debug(f"Metrics sent successfully: CPU={metrics['cpu_usage']}%, Memory={metrics['memory_usage']}%")
                    return True
                else:
                    error_text = await response.text()
                    logger.warning(f"Failed to send metrics: {response.status} - {error_text}")
                    return False
                    
        except aiohttp.ClientError as e:
            logger.warning(f"Network error sending metrics: {str(e)}")
            return False
        except Exception as e:
            logger.error(f"Unexpected error sending metrics: {str(e)}")
            return False
    
    async def run_monitoring_loop(self):
        """Main monitoring loop"""
        logger.info(f"Starting monitoring loop for {self.dc_name}")
        consecutive_failures = 0
        max_failures = 5
        
        while True:
            try:
                # Collect metrics
                metrics = await self.collect_system_metrics()
                
                if metrics:
                    # Send to backend
                    success = await self.send_metrics_to_backend(metrics)
                    
                    if success:
                        consecutive_failures = 0
                        logger.info(f"[{self.dc_id}] CPU: {metrics['cpu_usage']}%, Memory: {metrics['memory_usage']}%, Power: {metrics['power_consumption']}W")
                    else:
                        consecutive_failures += 1
                        
                        if consecutive_failures >= max_failures:
                            logger.error(f"Too many consecutive failures ({consecutive_failures}), continuing anyway...")
                            consecutive_failures = 0  # Reset to prevent spam
                
                # Wait for next collection interval
                await asyncio.sleep(self.report_interval)
                
            except KeyboardInterrupt:
                logger.info("Monitoring stopped by user")
                break
            except Exception as e:
                logger.error(f"Error in monitoring loop: {str(e)}")
                await asyncio.sleep(self.report_interval)
    
    async def health_check(self):
        """Perform health check with backend"""
        try:
            url = f"{self.backend_url}/health"
            async with self.session.get(url) as response:
                if response.status == 200:
                    logger.info("Backend health check passed")
                    return True
                else:
                    logger.warning(f"Backend health check failed: {response.status}")
                    return False
        except Exception as e:
            logger.warning(f"Backend health check error: {str(e)}")
            return False

async def main():
    """Main function"""
    agent = MonitoringAgent()
    
    try:
        # Initialize agent
        await agent.initialize()
        
        # Wait for backend to be ready
        logger.info("Waiting for backend to be ready...")
        for attempt in range(30):  # Wait up to 5 minutes
            if await agent.health_check():
                break
            await asyncio.sleep(10)
        else:
            logger.warning("Backend not responding, starting monitoring anyway...")
        
        # Start monitoring
        await agent.run_monitoring_loop()
        
    except KeyboardInterrupt:
        logger.info("Monitoring agent stopped")
    except Exception as e:
        logger.error(f"Fatal error in monitoring agent: {str(e)}")
    finally:
        await agent.cleanup()

if __name__ == "__main__":
    asyncio.run(main())
