FROM python:3.11-slim

WORKDIR /app

# Install system dependencies
RUN apt-get update && apt-get install -y \
    htop \
    stress-ng \
    curl \
    && rm -rf /var/lib/apt/lists/*

# Copy requirements
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

# Copy application files
COPY . .

# Create logs directory
RUN mkdir -p /app/logs

# Make scripts executable
RUN chmod +x /app/start_datacenter.sh

# Expose monitoring port
EXPOSE 9090

# Start the data center simulation
CMD ["./start_datacenter.sh"]
