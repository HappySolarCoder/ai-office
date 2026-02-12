#!/usr/bin/env node
/**
 * Daily Agent Standup Trigger
 * 
 * Posts a structured standup agenda to #standup channel
 * and notifies agents to participate.
 * 
 * Run manually: node trigger-standup.js
 * Or via cron: 0 8 * * * (8:00 AM daily)
 */

const fs = require('fs');
const path = require('path');

const MESSAGES_FILE = path.join(__dirname, 'messages.json');

function loadMessages() {
  try {
    if (!fs.existsSync(MESSAGES_FILE)) {
      return {
        'general': [],
        'standup': [],
        'data-analysis': [],
        'projects': [],
        'dm-benedict': [],
        'dm-hank': []
      };
    }
    const data = fs.readFileSync(MESSAGES_FILE, 'utf8');
    const messages = JSON.parse(data);
    
    // Ensure standup channel exists
    if (!messages.standup) {
      messages.standup = [];
    }
    
    return messages;
  } catch (err) {
    console.error('Error loading messages:', err);
    return {
      'general': [],
      'standup': [],
      'data-analysis': [],
      'projects': [],
      'dm-benedict': [],
      'dm-hank': []
    };
  }
}

function saveMessages(messages) {
  try {
    fs.writeFileSync(MESSAGES_FILE, JSON.stringify(messages, null, 2));
  } catch (err) {
    console.error('Error saving messages:', err);
  }
}

function formatDate() {
  const now = new Date();
  const options = { 
    weekday: 'long', 
    year: 'numeric', 
    month: 'long', 
    day: 'numeric',
    timeZone: 'America/Phoenix' 
  };
  return now.toLocaleDateString('en-US', options);
}

function getStandupAgenda() {
  const topics = [
    "📊 **Review Yesterday's Work**",
    "   • What did each agent accomplish?",
    "   • Key metrics or insights discovered?",
    "   • Any completed tasks from Project Manager?",
    "",
    "🎯 **Today's Priorities**",
    "   • What is each agent focusing on today?",
    "   • Any dependencies between agents?",
    "   • Estimated completion times?",
    "",
    "🚧 **Blockers & Challenges**",
    "   • Any obstacles preventing progress?",
    "   • Questions for Evan?",
    "   • Resource needs (API access, data, etc.)?",
    "",
    "💡 **Ideas & Improvements**",
    "   • Suggestions for process improvements",
    "   • New features or capabilities to explore",
    "   • Lessons learned from recent work",
    "",
    "---",
    "",
    "**Instructions:**",
    "• Benedict: Please respond to each topic",
    "• Hank: Please respond to each topic (when operational)",
    "• Discussion encouraged - respond to each other's points",
    "• At the end, summarize action items for the day"
  ];
  
  return topics.join('\n');
}

function triggerStandup() {
  const messages = loadMessages();
  
  const standupMessage = {
    id: `msg-${Date.now()}-standup`,
    author: 'System',
    channel: 'standup',
    text: `🏢 **Daily Agent Standup**\n${formatDate()}\n\n${getStandupAgenda()}`,
    timestamp: new Date().toISOString(),
    attachments: []
  };
  
  // Add message to standup channel
  if (!messages.standup) {
    messages.standup = [];
  }
  messages.standup.push(standupMessage);
  
  saveMessages(messages);
  
  console.log('✅ Standup triggered successfully');
  console.log(`📝 Posted to #standup at ${standupMessage.timestamp}`);
  console.log('\n📋 Agenda:');
  console.log(getStandupAgenda());
  
  return standupMessage;
}

// Run if executed directly
if (require.main === module) {
  triggerStandup();
}

module.exports = { triggerStandup };
