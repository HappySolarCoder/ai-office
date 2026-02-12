#!/bin/bash
# Collect system resource metrics for dashboard
# Called periodically to update resource status

RESOURCES_FILE="/home/evan/.openclaw/workspace/ai-team-dashboard/resources.json"

# Get CPU usage (average over 1 second)
CPU_USAGE=$(top -bn2 -d 0.5 | grep "Cpu(s)" | tail -1 | awk '{print $2}' | cut -d'%' -f1)

# Get memory usage
MEM_TOTAL=$(free -m | awk 'NR==2{print $2}')
MEM_USED=$(free -m | awk 'NR==2{print $3}')
MEM_PERCENT=$(awk "BEGIN {printf \"%.1f\", ($MEM_USED/$MEM_TOTAL)*100}")

# Get disk usage
DISK_TOTAL=$(df -h / | awk 'NR==2{print $2}' | sed 's/G//')
DISK_USED=$(df -h / | awk 'NR==2{print $3}' | sed 's/G//')
DISK_PERCENT=$(df -h / | awk 'NR==2{print $5}' | sed 's/%//')

# Get CPU cores
CPU_CORES=$(nproc)

# Estimate capacity based on current usage
# Rough heuristic: Each Sonnet agent uses ~10% CPU, ~500MB RAM
CURRENT_AGENTS=1  # Benedict
AVG_CPU_PER_AGENT=10
AVG_RAM_PER_AGENT=500

# Calculate headroom
CPU_HEADROOM=$(awk "BEGIN {printf \"%.0f\", (100 - $CPU_USAGE) / $AVG_CPU_PER_AGENT}")
RAM_AVAILABLE=$((MEM_TOTAL - MEM_USED))
RAM_HEADROOM=$((RAM_AVAILABLE / AVG_RAM_PER_AGENT))

# Take the minimum as true capacity
if [ $CPU_HEADROOM -lt $RAM_HEADROOM ]; then
    CAPACITY=$CPU_HEADROOM
else
    CAPACITY=$RAM_HEADROOM
fi

# Ensure capacity is not negative
if [ $CAPACITY -lt 0 ]; then
    CAPACITY=0
fi

# Write JSON
cat > "$RESOURCES_FILE" << EOF
{
  "timestamp": $(date +%s)000,
  "vps": {
    "hostname": "openclaw-server",
    "location": "GCP us-central1-c",
    "cpu": {
      "cores": $CPU_CORES,
      "usage": $CPU_USAGE,
      "available": $(awk "BEGIN {printf \"%.1f\", 100 - $CPU_USAGE}")
    },
    "memory": {
      "total": $MEM_TOTAL,
      "used": $MEM_USED,
      "available": $RAM_AVAILABLE,
      "percent": $MEM_PERCENT
    },
    "disk": {
      "total": "$DISK_TOTAL",
      "used": "$DISK_USED",
      "percent": $DISK_PERCENT
    },
    "agents": {
      "current": $CURRENT_AGENTS,
      "capacity": $CAPACITY,
      "names": ["Benedict"]
    }
  },
  "pinova": {
    "hostname": "pinova-mini-pc",
    "location": "Local (pending)",
    "status": "offline",
    "cpu": {
      "cores": 4,
      "usage": 0,
      "available": 0
    },
    "memory": {
      "total": 16000,
      "used": 0,
      "available": 0,
      "percent": 0
    },
    "disk": {
      "total": "512",
      "used": "0",
      "percent": 0
    },
    "agents": {
      "current": 0,
      "capacity": 0,
      "names": []
    }
  }
}
EOF

echo "Resources updated: CPU ${CPU_USAGE}%, RAM ${MEM_PERCENT}%, Disk ${DISK_PERCENT}%, Capacity: +${CAPACITY} agents"
