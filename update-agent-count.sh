#!/bin/bash
# Update agent count when activating/deactivating agents
# Usage: ./update-agent-count.sh <machine> <operation> <agent-name>
# Example: ./update-agent-count.sh vps add Watson
# Example: ./update-agent-count.sh pinova remove Watson

RESOURCES_FILE="/home/evan/.openclaw/workspace/ai-team-dashboard/resources.json"
MACHINE="$1"
OPERATION="$2"
AGENT_NAME="$3"

if [ -z "$MACHINE" ] || [ -z "$OPERATION" ] || [ -z "$AGENT_NAME" ]; then
    echo "Usage: $0 <vps|pinova> <add|remove> <agent-name>"
    exit 1
fi

# Read current resources
if [ ! -f "$RESOURCES_FILE" ]; then
    echo "Error: Resources file not found: $RESOURCES_FILE"
    exit 1
fi

# Use Python to update the JSON (easier than bash)
python3 << EOF
import json
import sys

with open('$RESOURCES_FILE', 'r') as f:
    data = json.load(f)

machine = '$MACHINE'
operation = '$OPERATION'
agent_name = '$AGENT_NAME'

if machine not in data:
    print(f"Error: Unknown machine: {machine}")
    sys.exit(1)

agents = data[machine]['agents']

if operation == 'add':
    if agent_name not in agents['names']:
        agents['names'].append(agent_name)
        agents['current'] = len(agents['names'])
        print(f"Added {agent_name} to {machine}")
    else:
        print(f"{agent_name} already on {machine}")
elif operation == 'remove':
    if agent_name in agents['names']:
        agents['names'].remove(agent_name)
        agents['current'] = len(agents['names'])
        print(f"Removed {agent_name} from {machine}")
    else:
        print(f"{agent_name} not found on {machine}")
else:
    print(f"Error: Unknown operation: {operation}")
    sys.exit(1)

# Update capacity calculation if needed
# (Will be recalculated by collect-resources.sh anyway)

with open('$RESOURCES_FILE', 'w') as f:
    json.dump(data, f, indent=2)

print(f"Updated {machine}: {agents['current']} agents running")
EOF

# Trigger immediate resource collection
/home/evan/.openclaw/workspace/ai-team-dashboard/collect-resources.sh

echo "Agent count updated and resources refreshed"
