import express from 'express';
import { WebSocketServer } from 'ws';
import { readFileSync, writeFileSync, existsSync, watchFile } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const app = express();
const PORT = process.env.PORT || 80;

// Paths
const ACTIVITY_LOG = '/home/evan/.openclaw/workspace/ai-team-dashboard/activity.json';
const STATUS_FILE = '/home/evan/.openclaw/workspace/ai-team-dashboard/status.json';
const RESOURCES_FILE = '/home/evan/.openclaw/workspace/ai-team-dashboard/resources.json';
const BUDGET_TRACKER = '/home/evan/.openclaw/workspace/budget-tracker.json';
const BUDGET_CONFIG = '/home/evan/.openclaw/workspace/budget-config.json';
const MESSAGES_FILE = '/home/evan/.openclaw/workspace/ai-team-dashboard/messages.json';

// Initialize files if they don't exist
function initFiles() {
  if (!existsSync(ACTIVITY_LOG)) {
    writeFileSync(ACTIVITY_LOG, JSON.stringify({
      activities: [],
      stats: {
        tasksToday: 0,
        startTime: Date.now(),
        lastActivity: Date.now()
      }
    }));
  }
  
  if (!existsSync(STATUS_FILE)) {
    writeFileSync(STATUS_FILE, JSON.stringify({
      benedict: {
        status: 'active',
        currentTask: 'Initializing...',
        lastUpdate: Date.now()
      },
      localLLM: {
        status: 'offline',
        currentTask: 'Awaiting setup...',
        lastUpdate: Date.now()
      }
    }));
  }
  
  if (!existsSync(MESSAGES_FILE)) {
    writeFileSync(MESSAGES_FILE, JSON.stringify({
      'general': [],
      'data-analysis': [],
      'projects': [],
      'dm-benedict': [],
      'dm-hank': []
    }));
  }
  
  if (!existsSync(RESOURCES_FILE)) {
    writeFileSync(RESOURCES_FILE, JSON.stringify({
      timestamp: Date.now(),
      vps: {
        hostname: "openclaw-server",
        location: "GCP us-central1-c",
        cpu: { cores: 2, usage: 0, available: 100 },
        memory: { total: 4000, used: 0, available: 4000, percent: 0 },
        disk: { total: "20", used: "0", percent: 0 },
        agents: { current: 1, capacity: 3, names: ["Benedict"] }
      },
      pinova: {
        hostname: "pinova-mini-pc",
        location: "Local (pending)",
        status: "offline",
        cpu: { cores: 4, usage: 0, available: 0 },
        memory: { total: 16000, used: 0, available: 0, percent: 0 },
        disk: { total: "512", used: "0", percent: 0 },
        agents: { current: 0, capacity: 0, names: [] }
      }
    }));
  }
}

initFiles();

// Serve static files
app.use(express.static(join(__dirname, '..')));
app.use(express.json());

// API endpoints
app.get('/api/status', (req, res) => {
  const status = JSON.parse(readFileSync(STATUS_FILE, 'utf-8'));
  const activity = JSON.parse(readFileSync(ACTIVITY_LOG, 'utf-8'));
  
  res.json({
    agents: status,
    stats: activity.stats,
    recentActivities: activity.activities.slice(-10).reverse()
  });
});

app.get('/api/resources', (req, res) => {
  const resources = JSON.parse(readFileSync(RESOURCES_FILE, 'utf-8'));
  res.json(resources);
});

app.get('/api/budget', (req, res) => {
  try {
    const tracker = JSON.parse(readFileSync(BUDGET_TRACKER, 'utf-8'));
    const config = JSON.parse(readFileSync(BUDGET_CONFIG, 'utf-8'));
    
    res.json({
      tracker,
      config
    });
  } catch (error) {
    res.status(500).json({ error: 'Budget data not available' });
  }
});

app.post('/api/activity', (req, res) => {
  const { agent, message } = req.body;
  
  const activity = JSON.parse(readFileSync(ACTIVITY_LOG, 'utf-8'));
  
  activity.activities.push({
    agent,
    message,
    time: new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: false }),
    timestamp: Date.now()
  });
  
  activity.stats.tasksToday++;
  activity.stats.lastActivity = Date.now();
  
  // Keep only last 100 activities
  if (activity.activities.length > 100) {
    activity.activities = activity.activities.slice(-100);
  }
  
  writeFileSync(ACTIVITY_LOG, JSON.stringify(activity, null, 2));
  
  // Broadcast to all WebSocket clients
  broadcast({ type: 'activity', data: activity.activities[activity.activities.length - 1] });
  
  res.json({ success: true });
});

app.post('/api/status', (req, res) => {
  const { agent, status, currentTask } = req.body;
  
  const statusData = JSON.parse(readFileSync(STATUS_FILE, 'utf-8'));
  
  statusData[agent] = {
    status,
    currentTask,
    lastUpdate: Date.now()
  };
  
  writeFileSync(STATUS_FILE, JSON.stringify(statusData, null, 2));
  
  // Broadcast to all WebSocket clients
  broadcast({ type: 'status', agent, data: statusData[agent] });
  
  res.json({ success: true });
});

app.post('/api/chat/message', (req, res) => {
  const { author, channel, text } = req.body;
  
  if (!author || !channel || !text) {
    return res.status(400).json({ error: 'Missing required fields' });
  }
  
  const messages = JSON.parse(readFileSync(MESSAGES_FILE, 'utf-8'));
  
  if (!messages[channel]) {
    messages[channel] = [];
  }
  
  const message = {
    channel,
    author,
    text,
    timestamp: Date.now()
  };
  
  messages[channel].push(message);
  
  // Keep only last 100 messages per channel
  if (messages[channel].length > 100) {
    messages[channel] = messages[channel].slice(-100);
  }
  
  writeFileSync(MESSAGES_FILE, JSON.stringify(messages, null, 2));
  
  // Broadcast to all WebSocket clients
  broadcast({
    type: 'chat_message',
    message: message
  });
  
  res.json({ success: true, message });
});

const server = app.listen(PORT, '0.0.0.0', () => {
  console.log(`AI Team Server running on http://0.0.0.0:${PORT}`);
  const publicUrl = PORT === 80 ? 'http://136.114.25.174' : `http://136.114.25.174:${PORT}`;
  console.log(`Public access: ${publicUrl}`);
});

// WebSocket server
const wss = new WebSocketServer({ server });

const clients = new Set();

wss.on('connection', (ws) => {
  console.log('Client connected');
  clients.add(ws);
  
  // Send initial state
  const status = JSON.parse(readFileSync(STATUS_FILE, 'utf-8'));
  const activity = JSON.parse(readFileSync(ACTIVITY_LOG, 'utf-8'));
  const resources = JSON.parse(readFileSync(RESOURCES_FILE, 'utf-8'));
  
  let budget = null;
  try {
    const tracker = JSON.parse(readFileSync(BUDGET_TRACKER, 'utf-8'));
    const config = JSON.parse(readFileSync(BUDGET_CONFIG, 'utf-8'));
    budget = { tracker, config };
  } catch (error) {
    console.error('Budget files not available:', error);
  }
  
  ws.send(JSON.stringify({
    type: 'init',
    data: {
      agents: status,
      stats: activity.stats,
      recentActivities: activity.activities.slice(-10).reverse(),
      resources: resources,
      budget: budget
    }
  }));
  
  ws.on('message', (data) => {
    try {
      const msg = JSON.parse(data);
      
      if (msg.type === 'get_messages') {
        const messages = JSON.parse(readFileSync(MESSAGES_FILE, 'utf-8'));
        ws.send(JSON.stringify({
          type: 'message_history',
          messages: messages
        }));
      } else if (msg.type === 'send_message') {
        const messages = JSON.parse(readFileSync(MESSAGES_FILE, 'utf-8'));
        
        if (!messages[msg.message.channel]) {
          messages[msg.message.channel] = [];
        }
        
        messages[msg.message.channel].push(msg.message);
        
        // Keep only last 100 messages per channel
        if (messages[msg.message.channel].length > 100) {
          messages[msg.message.channel] = messages[msg.message.channel].slice(-100);
        }
        
        writeFileSync(MESSAGES_FILE, JSON.stringify(messages, null, 2));
        
        // Broadcast to all clients
        broadcast({
          type: 'chat_message',
          message: msg.message
        });
      }
    } catch (error) {
      console.error('Error handling message:', error);
    }
  });
  
  ws.on('close', () => {
    console.log('Client disconnected');
    clients.delete(ws);
  });
});

function broadcast(message) {
  const data = JSON.stringify(message);
  clients.forEach(client => {
    if (client.readyState === 1) { // OPEN
      client.send(data);
    }
  });
}

// Watch files for changes and broadcast
watchFile(STATUS_FILE, (curr, prev) => {
  if (curr.mtime !== prev.mtime) {
    const status = JSON.parse(readFileSync(STATUS_FILE, 'utf-8'));
    broadcast({ type: 'statusUpdate', data: status });
  }
});

watchFile(ACTIVITY_LOG, (curr, prev) => {
  if (curr.mtime !== prev.mtime) {
    const activity = JSON.parse(readFileSync(ACTIVITY_LOG, 'utf-8'));
    broadcast({ type: 'statsUpdate', data: activity.stats });
  }
});

watchFile(RESOURCES_FILE, (curr, prev) => {
  if (curr.mtime !== prev.mtime) {
    const resources = JSON.parse(readFileSync(RESOURCES_FILE, 'utf-8'));
    broadcast({ type: 'resourcesUpdate', data: resources });
  }
});

watchFile(BUDGET_TRACKER, (curr, prev) => {
  if (curr.mtime !== prev.mtime) {
    try {
      const tracker = JSON.parse(readFileSync(BUDGET_TRACKER, 'utf-8'));
      const config = JSON.parse(readFileSync(BUDGET_CONFIG, 'utf-8'));
      broadcast({ type: 'budgetUpdate', data: { tracker, config } });
    } catch (error) {
      console.error('Error reading budget files:', error);
    }
  }
});

// Auto-detect idle (no activity for 5 minutes)
setInterval(() => {
  const activity = JSON.parse(readFileSync(ACTIVITY_LOG, 'utf-8'));
  const status = JSON.parse(readFileSync(STATUS_FILE, 'utf-8'));
  
  const idleThreshold = 5 * 60 * 1000; // 5 minutes
  const timeSinceActivity = Date.now() - activity.stats.lastActivity;
  
  if (timeSinceActivity > idleThreshold && status.benedict.status !== 'idle') {
    status.benedict.status = 'idle';
    status.benedict.currentTask = 'Idle - awaiting tasks...';
    status.benedict.lastUpdate = Date.now();
    writeFileSync(STATUS_FILE, JSON.stringify(status, null, 2));
  }
}, 30000); // Check every 30 seconds

// Collect resources periodically
import { exec } from 'child_process';

function collectResources() {
  exec('/home/evan/.openclaw/workspace/ai-team-dashboard/collect-resources.sh', (error, stdout, stderr) => {
    if (error) {
      console.error('Resource collection error:', error);
      return;
    }
    if (stdout) console.log(stdout.trim());
  });
}

// Collect immediately on startup
collectResources();

// Then every 30 seconds
setInterval(collectResources, 30000);

console.log('AI Team Dashboard server initialized');
console.log('Activity logging enabled');
console.log('WebSocket server ready');
console.log('Resource monitoring active (30s interval)');
