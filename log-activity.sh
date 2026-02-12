#!/bin/bash
# Log activity to AI Team Dashboard
# Usage: ./log-activity.sh "message"

MESSAGE="$1"
AGENT="${2:-Benedict}"

if [ -z "$MESSAGE" ]; then
  echo "Usage: $0 <message> [agent]"
  exit 1
fi

curl -s -X POST http://localhost:80/api/activity \
  -H "Content-Type: application/json" \
  -d "{\"agent\": \"$AGENT\", \"message\": \"$MESSAGE\"}" > /dev/null

# Also update status to active
curl -s -X POST http://localhost:80/api/status \
  -H "Content-Type: application/json" \
  -d "{\"agent\": \"benedict\", \"status\": \"active\", \"currentTask\": \"$MESSAGE\"}" > /dev/null
