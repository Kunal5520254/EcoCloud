// MongoDB initialization script for SmartGreen Cloud

// Switch to the smartgreen_db database
db = db.getSiblingDB('smartgreen_db');

// Create collections with validation
db.createCollection('metrics', {
    validator: {
        $jsonSchema: {
            bsonType: 'object',
            required: ['dc_id', 'dc_name', 'timestamp', 'cpu_usage', 'memory_usage'],
            properties: {
                dc_id: { bsonType: 'string' },
                dc_name: { bsonType: 'string' },
                timestamp: { bsonType: 'date' },
                cpu_usage: { bsonType: 'double', minimum: 0, maximum: 100 },
                memory_usage: { bsonType: 'double', minimum: 0, maximum: 100 },
                active_tasks: { bsonType: 'int', minimum: 0 },
                total_cores: { bsonType: 'int', minimum: 1 },
                total_memory_gb: { bsonType: 'double', minimum: 0 },
                power_consumption: { bsonType: 'double', minimum: 0 }
            }
        }
    }
});

db.createCollection('task_assignments', {
    validator: {
        $jsonSchema: {
            bsonType: 'object',
            required: ['task_id', 'assigned_dc_id', 'assignment_timestamp'],
            properties: {
                task_id: { bsonType: 'string' },
                assigned_dc_id: { bsonType: 'string' },
                assigned_dc_name: { bsonType: 'string' },
                assignment_timestamp: { bsonType: 'date' },
                confidence: { bsonType: 'double', minimum: 0, maximum: 1 },
                predicted_energy: { bsonType: 'double', minimum: 0 },
                predicted_completion_time: { bsonType: 'int', minimum: 0 }
            }
        }
    }
});

db.createCollection('alerts', {
    validator: {
        $jsonSchema: {
            bsonType: 'object',
            required: ['alert_id', 'level', 'title', 'message', 'timestamp'],
            properties: {
                alert_id: { bsonType: 'string' },
                level: { enum: ['info', 'warning', 'error', 'critical'] },
                title: { bsonType: 'string' },
                message: { bsonType: 'string' },
                timestamp: { bsonType: 'date' },
                resolved: { bsonType: 'bool' }
            }
        }
    }
});

// Create indexes for better performance
db.metrics.createIndex({ 'dc_id': 1, 'timestamp': -1 });
db.metrics.createIndex({ 'timestamp': -1 });
db.task_assignments.createIndex({ 'task_id': 1 });
db.task_assignments.createIndex({ 'assigned_dc_id': 1, 'assignment_timestamp': -1 });
db.alerts.createIndex({ 'timestamp': -1 });

// Insert sample data for testing
db.metrics.insertMany([
    {
        dc_id: 'DC1',
        dc_name: 'DataCenter-East',
        timestamp: new Date(),
        cpu_usage: 45.2,
        memory_usage: 62.8,
        active_tasks: 3,
        total_cores: 4,
        total_memory_gb: 8,
        power_consumption: 285.5
    },
    {
        dc_id: 'DC2',
        dc_name: 'DataCenter-West',
        timestamp: new Date(),
        cpu_usage: 32.1,
        memory_usage: 48.3,
        active_tasks: 2,
        total_cores: 6,
        total_memory_gb: 12,
        power_consumption: 245.2
    },
    {
        dc_id: 'DC3',
        dc_name: 'DataCenter-Central',
        timestamp: new Date(),
        cpu_usage: 58.7,
        memory_usage: 71.4,
        active_tasks: 5,
        total_cores: 8,
        total_memory_gb: 16,
        power_consumption: 342.8
    }
]);

print('SmartGreen Cloud database initialized successfully!');
print('Collections created: metrics, task_assignments, alerts');
print('Indexes created for optimal performance');
print('Sample data inserted for testing');
