// Firebase configuration
const firebaseConfig = {
  apiKey: "AIzaSyBvE0KBM_ceY2gnEIIgg7xRuXDm3V2b9b8",
  authDomain: "gen-lang-client-0395385938.firebaseapp.com",
  projectId: "gen-lang-client-0395385938",
  storageBucket: "gen-lang-client-0395385938.firebasestorage.app",
  messagingSenderId: "9909060983",
  appId: "1:9909060983:web:e2ddeb3fd63f3092d0ac50"
};

// Initialize Firebase
firebase.initializeApp(firebaseConfig);
const db = firebase.firestore();

// Replace WebSocket connection with Firestore
function initFirestore() {
  console.log('Connecting to Firestore...');
  document.getElementById('connectionStatus').textContent = 'LIVE';
  document.getElementById('connectionStatus').classList.remove('disconnected');
  
  // Listen to agent status
  ['benedict', 'hank', 'boris'].forEach(agent => {
    db.collection('agent_status').doc(agent).onSnapshot(doc => {
      if (doc.exists) {
        const data = doc.data();
        updateAgentStatus(agent, data);
      }
    });
  });
  
  // Listen to office messages (activity feed)
  db.collection('office_messages')
    .orderBy('timestamp', 'desc')
    .limit(50)
    .onSnapshot(snapshot => {
      const activities = [];
      snapshot.forEach(doc => {
        const msg = doc.data();
        activities.push({
          agent: msg.agent,
          message: msg.text,
          time: msg.timestamp ? msg.timestamp.toDate().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' }) : 'now',
          timestamp: msg.timestamp ? msg.timestamp.toMillis() : Date.now()
        });
      });
      
      // Update activity log
      const activityLog = document.getElementById('activityLog');
      if (activityLog) {
        activityLog.innerHTML = '';
        activities.forEach(activity => {
          addActivity(activity);
        });
      }
    });
}

// Replace the original connect() function
window.connect = initFirestore;
