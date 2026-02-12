#!/usr/bin/env node

/**
 * Simple AI Office Chat → Telegram Bridge
 * 
 * Forwards messages from AI Office Chat to Benedict via Telegram.
 * Benedict responds via Telegram naturally.
 * 
 * Lightweight: No CLI spawning, just HTTP and file watching.
 */

const fs = require('fs');
const path = require('path');
const http = require('http');

const MESSAGES_FILE = path.join(__dirname, 'messages.json');
const STATE_FILE = path.join(__dirname, 'chat-bridge-state.json');
const CHECK_INTERVAL = 10000; // 10 seconds (gentle polling)

// Channels Benedict monitors
const MONITORED_CHANNELS = ['dm-benedict', 'general', 'projects', 'standup'];

// Benedict's Telegram ID
const BENEDICT_TELEGRAM = '7652092155';

// Load state
function loadState() {
  try {
    if (fs.existsSync(STATE_FILE)) {
      return JSON.parse(fs.readFileSync(STATE_FILE, 'utf8'));
    }
  } catch (err) {
    console.error('Error loading state:', err.message);
  }
  return { lastSeen: {} };
}

// Save state
function saveState(state) {
  try {
    fs.writeFileSync(STATE_FILE, JSON.stringify(state, null, 2));
  } catch (err) {
    console.error('Error saving state:', err.message);
  }
}

// Load messages
function loadMessages() {
  try {
    if (fs.existsSync(MESSAGES_FILE)) {
      return JSON.parse(fs.readFileSync(MESSAGES_FILE, 'utf8'));
    }
  } catch (err) {
    console.error('Error loading messages:', err.message);
  }
  return {};
}

// Send message to Telegram via OpenClaw message tool
function sendTelegramMessage(text) {
  return new Promise((resolve, reject) => {
    const { exec } = require('child_process');
    
    // Escape single quotes in the message
    const escapedText = text.replace(/'/g, "'\\''");
    
    const cmd = `openclaw message send --channel telegram --target ${BENEDICT_TELEGRAM} --message '${escapedText}'`;
    
    exec(cmd, { timeout: 30000 }, (error, stdout, stderr) => {
      if (error) {
        reject(new Error(`CLI failed: ${error.message}`));
        return;
      }
      
      if (stderr && stderr.includes('error')) {
        reject(new Error(`CLI error: ${stderr}`));
        return;
      }
      
      resolve(true);
    });
  });
}

// Check if message needs attention
function needsAttention(message, channel) {
  // Ignore Benedict's own messages
  if (message.author === 'Benedict') return false;
  
  // Monitor specific channels
  if (MONITORED_CHANNELS.includes(channel)) {
    return true;
  }
  
  return false;
}

// Format message for Telegram
function formatMessageForTelegram(message, channel) {
  const channelName = channel === 'dm-benedict' ? 'DM' : `#${channel}`;
  const emoji = channel === 'dm-benedict' ? '💬' : '📢';
  
  return `${emoji} **AI Office Chat - ${channelName}**\n\n**${message.author}:** ${message.text}`;
}

// Main monitoring loop
async function monitorChat() {
  const state = loadState();
  const messages = loadMessages();
  
  for (const [channel, channelMessages] of Object.entries(messages)) {
    if (!Array.isArray(channelMessages)) continue;
    
    const lastSeen = state.lastSeen[channel] || 0;
    const newMessages = channelMessages.filter(msg => msg.timestamp > lastSeen);
    
    for (const message of newMessages) {
      // Update last seen IMMEDIATELY to prevent reprocessing
      state.lastSeen[channel] = Math.max(state.lastSeen[channel] || 0, message.timestamp);
      
      if (needsAttention(message, channel)) {
        console.log(`\n📨 New message in ${channel} from ${message.author}`);
        console.log(`   "${message.text.substring(0, 80)}..."`);
        
        try {
          const telegramMessage = formatMessageForTelegram(message, channel);
          console.log(`   → Forwarding to Benedict via Telegram...`);
          
          await sendTelegramMessage(telegramMessage);
          console.log(`   ✅ Forwarded successfully`);
        } catch (err) {
          console.error(`   ❌ Error forwarding:`, err.message);
        }
      }
    }
  }
  
  saveState(state);
}

// Start monitoring
console.log('🌉 AI Office Chat → Telegram Bridge');
console.log(`📺 Monitoring: ${MONITORED_CHANNELS.join(', ')}`);
console.log(`⏱️  Polling interval: ${CHECK_INTERVAL}ms`);
console.log(`📞 Forwarding to: Benedict (Telegram ${BENEDICT_TELEGRAM})`);
console.log('');

// Initial check
monitorChat().catch(err => {
  console.error('Error in initial check:', err.message);
});

// Set up periodic checking
setInterval(() => {
  monitorChat().catch(err => {
    console.error('Error in monitoring loop:', err.message);
  });
}, CHECK_INTERVAL);

// Handle graceful shutdown
process.on('SIGINT', () => {
  console.log('\n👋 Chat Bridge shutting down...');
  process.exit(0);
});

process.on('SIGTERM', () => {
  console.log('\n👋 Chat Bridge shutting down...');
  process.exit(0);
});
