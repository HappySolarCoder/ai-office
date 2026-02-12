#!/usr/bin/env node
/**
 * Simple HTTP API for agents to update their status on the dashboard
 * Run on VPS, agents can POST updates from remote machines
 */

const http = require('http');
const fs = require('fs').promises;
const path = require('path');

const PORT = 3003;
const STATUS_FILE = path.join(__dirname, 'status.json');

// CORS headers for cross-origin requests
const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization',
  'Content-Type': 'application/json'
};

async function readStatus() {
  try {
    const data = await fs.readFile(STATUS_FILE, 'utf8');
    return JSON.parse(data);
  } catch (error) {
    console.error('Error reading status:', error);
    return {};
  }
}

async function writeStatus(status) {
  try {
    await fs.writeFile(STATUS_FILE, JSON.stringify(status, null, 2));
    return true;
  } catch (error) {
    console.error('Error writing status:', error);
    return false;
  }
}

const server = http.createServer(async (req, res) => {
  // Handle CORS preflight
  if (req.method === 'OPTIONS') {
    res.writeHead(200, CORS_HEADERS);
    res.end();
    return;
  }

  // GET /status - Return current status
  if (req.method === 'GET' && req.url === '/status') {
    const status = await readStatus();
    res.writeHead(200, CORS_HEADERS);
    res.end(JSON.stringify(status));
    return;
  }

  // POST /status/:agent - Update agent status
  const updateMatch = req.url.match(/^\/status\/(\w+)$/);
  if (req.method === 'POST' && updateMatch) {
    const agent = updateMatch[1];
    
    let body = '';
    req.on('data', chunk => body += chunk);
    req.on('end', async () => {
      try {
        const update = JSON.parse(body);
        const status = await readStatus();
        
        // Update or create agent status
        status[agent] = {
          ...status[agent],
          status: update.status || status[agent]?.status || 'online',
          currentTask: update.currentTask || status[agent]?.currentTask || 'Working...',
          lastUpdate: Date.now(),
          model: update.model || status[agent]?.model || 'Unknown',
          location: update.location || status[agent]?.location || 'Unknown'
        };
        
        const success = await writeStatus(status);
        
        if (success) {
          console.log(`[${new Date().toISOString()}] Updated ${agent}:`, update.currentTask);
          res.writeHead(200, CORS_HEADERS);
          res.end(JSON.stringify({ success: true, agent, status: status[agent] }));
        } else {
          res.writeHead(500, CORS_HEADERS);
          res.end(JSON.stringify({ success: false, error: 'Failed to write status' }));
        }
      } catch (error) {
        console.error('Error processing update:', error);
        res.writeHead(400, CORS_HEADERS);
        res.end(JSON.stringify({ success: false, error: error.message }));
      }
    });
    return;
  }

  // 404 for unknown routes
  res.writeHead(404, CORS_HEADERS);
  res.end(JSON.stringify({ error: 'Not found' }));
});

server.listen(PORT, () => {
  console.log(`Status API running on http://localhost:${PORT}`);
  console.log(`Agents can POST to: http://136.114.25.174:${PORT}/status/{agent}`);
  console.log('Example: curl -X POST http://136.114.25.174:3003/status/boris -H "Content-Type: application/json" -d \'{"status":"active","currentTask":"Building new feature"}\'');
});
