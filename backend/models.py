from pydantic import BaseModel, Field
from typing import Optional, List, Dict, Any
from datetime import datetime
from enum import Enum

class TaskType(str, Enum):
    CPU_INTENSIVE = "cpu_intensive"
    MEMORY_INTENSIVE = "memory_intensive"
    BALANCED = "balanced"
    IO_INTENSIVE = "io_intensive"

class TaskPriority(str, Enum):
    LOW = "low"
    MEDIUM = "medium"
    HIGH = "high"
    CRITICAL = "critical"

class MetricData(BaseModel):
    """Data model for metrics reported by data center monitoring agents"""
    dc_id: str = Field(..., description="Data center identifier")
    dc_name: str = Field(..., description="Human-readable data center name")
    timestamp: datetime = Field(default_factory=datetime.utcnow)
    cpu_usage: float = Field(..., ge=0, le=100, description="CPU usage percentage")
    memory_usage: float = Field(..., ge=0, le=100, description="Memory usage percentage")
    active_tasks: int = Field(default=0, ge=0, description="Number of active tasks")
    total_cores: int = Field(..., gt=0, description="Total CPU cores available")
    total_memory_gb: float = Field(..., gt=0, description="Total memory in GB")
    power_consumption: float = Field(default=0, ge=0, description="Estimated power consumption in watts")
    temperature: Optional[float] = Field(default=None, description="Temperature in Celsius")
    network_io: Optional[float] = Field(default=0, description="Network I/O in MB/s")
    disk_io: Optional[float] = Field(default=0, description="Disk I/O in MB/s")

class TaskRequest(BaseModel):
    """Data model for incoming task requests"""
    task_id: str = Field(..., description="Unique task identifier")
    task_type: TaskType = Field(..., description="Type of computational task")
    priority: TaskPriority = Field(default=TaskPriority.MEDIUM, description="Task priority level")
    estimated_duration: int = Field(..., gt=0, description="Estimated duration in seconds")
    cpu_requirement: float = Field(..., ge=0, le=100, description="Required CPU percentage")
    memory_requirement: float = Field(..., ge=0, description="Required memory in GB")
    deadline: Optional[datetime] = Field(default=None, description="Task deadline")
    metadata: Optional[Dict[str, Any]] = Field(default_factory=dict, description="Additional task metadata")

class TaskStatus(str, Enum):
    ASSIGNED = "assigned"
    RUNNING = "running"
    COMPLETED = "completed"
    CANCELLED = "cancelled"
    FAILED = "failed"

class TaskAssignment(BaseModel):
    """Data model for task assignment results"""
    task_id: str
    assigned_dc_id: str
    assigned_dc_name: str
    assignment_timestamp: datetime = Field(default_factory=datetime.utcnow)
    confidence: float = Field(..., ge=0, le=1, description="ML model confidence score")
    predicted_energy: float = Field(..., ge=0, description="Predicted energy consumption")
    predicted_completion_time: int = Field(..., gt=0, description="Predicted completion time in seconds")
    reasoning: str = Field(..., description="Human-readable assignment reasoning")
    alternative_dcs: Optional[List[str]] = Field(default=None, description="Alternative data centers considered")
    status: TaskStatus = Field(default=TaskStatus.ASSIGNED, description="Current task status")
    started_timestamp: Optional[datetime] = Field(default=None, description="When task started running")
    completed_timestamp: Optional[datetime] = Field(default=None, description="When task completed")
    cancelled_timestamp: Optional[datetime] = Field(default=None, description="When task was cancelled")
    failed_timestamp: Optional[datetime] = Field(default=None, description="When task failed")

class DataCenterStatus(BaseModel):
    """Current status of a data center"""
    dc_id: str
    dc_name: str
    last_update: datetime
    cpu_usage: float
    memory_usage: float
    active_tasks: int
    total_cores: int
    total_memory_gb: float
    power_consumption: float
    status: str = Field(default="online", description="Data center status")
    efficiency_score: Optional[float] = Field(default=None, description="Current efficiency score")

class EnergyReport(BaseModel):
    """Energy consumption report"""
    report_period_start: datetime
    report_period_end: datetime
    total_energy_consumed: float = Field(..., description="Total energy in kWh")
    energy_by_dc: Dict[str, float] = Field(..., description="Energy consumption per data center")
    average_efficiency: float = Field(..., description="Average system efficiency")
    peak_consumption: float = Field(..., description="Peak power consumption")
    energy_savings: float = Field(default=0, description="Estimated energy savings from ML scheduling")
    carbon_footprint: float = Field(default=0, description="Estimated carbon footprint in kg CO2")

class SystemStats(BaseModel):
    """Overall system statistics"""
    total_data_centers: int
    active_data_centers: int
    total_tasks_processed: int
    tasks_in_queue: int
    average_response_time: float = Field(..., description="Average response time in seconds")
    system_uptime: float = Field(..., description="System uptime in hours")
    ml_model_accuracy: Optional[float] = Field(default=None, description="Current ML model accuracy")
    last_model_update: Optional[datetime] = Field(default=None, description="Last ML model update timestamp")

class AlertLevel(str, Enum):
    INFO = "info"
    WARNING = "warning"
    ERROR = "error"
    CRITICAL = "critical"

class SystemAlert(BaseModel):
    """System alert/notification"""
    alert_id: str
    level: AlertLevel
    title: str
    message: str
    dc_id: Optional[str] = Field(default=None, description="Related data center ID")
    timestamp: datetime = Field(default_factory=datetime.utcnow)
    resolved: bool = Field(default=False)
    metadata: Optional[Dict[str, Any]] = Field(default_factory=dict)

class MLModelInfo(BaseModel):
    """Information about the ML model"""
    model_type: str
    version: str
    training_date: datetime
    accuracy: float
    features_used: List[str]
    training_samples: int
    performance_metrics: Dict[str, float]
