#!/bin/bash

echo "Starting Data Center: $DC_ID ($DC_NAME)"
echo "Backend URL: $BACKEND_URL"
echo "CPU Cores: $CPU_CORES, Memory: ${MEMORY_GB}GB"

# Start background task simulation
python task_simulator.py &

# Start monitoring agent
python monitoring_agent.py &

# Keep container running
wait
