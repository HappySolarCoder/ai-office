#!/bin/bash
# Auto-log Benedict's activity to dashboard
# Called automatically when Benedict is working

DASHBOARD_URL="http://136.114.25.174"
AGENT="Benedict"

# Function to update status
update_status() {
    local status="$1"
    local task="$2"
    
    curl -s -X POST "$DASHBOARD_URL/api/status" \
        -H "Content-Type: application/json" \
        -d "{\"agent\":\"benedict\",\"status\":\"$status\",\"currentTask\":\"$task\"}" \
        > /dev/null 2>&1
}

# Function to log activity
log_activity() {
    local message="$1"
    
    curl -s -X POST "$DASHBOARD_URL/api/activity" \
        -H "Content-Type: application/json" \
        -d "{\"agent\":\"$AGENT\",\"message\":\"$message\"}" \
        > /dev/null 2>&1
}

# Main entry point
case "$1" in
    start)
        update_status "active" "${2:-Working on task...}"
        log_activity "${2:-Started working}"
        ;;
    update)
        update_status "active" "${2:-Processing...}"
        ;;
    activity)
        log_activity "$2"
        ;;
    idle)
        update_status "idle" "Idle - awaiting tasks..."
        ;;
    *)
        echo "Usage: $0 {start|update|activity|idle} [message]"
        exit 1
        ;;
esac
