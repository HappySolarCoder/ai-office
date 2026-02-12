/**
 * Capture animated dashboard screenshots
 * Shows characters in various states and activities
 */

const puppeteer = require('puppeteer');
const fs = require('fs');
const path = require('path');

async function captureAnimated() {
  console.log('🎬 Starting animated dashboard capture...');
  
  const browser = await puppeteer.launch({
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox']
  });

  try {
    const page = await browser.newPage();
    await page.setViewport({ width: 1200, height: 800 });
    
    const url = 'http://localhost:8080';
    console.log(`📡 Connecting to ${url}...`);
    
    await page.goto(url, { waitForNetworkIdle: true, timeout: 10000 });
    
    // Wait for characters to load
    await page.waitForSelector('.sprite-character', { timeout: 5000 });
    console.log('✅ Characters loaded');
    
    // Wait for initial positioning
    await new Promise(resolve => setTimeout(resolve, 2000));
    
    // Capture 1: Initial state (characters at desks)
    console.log('📸 Capture 1: Initial state...');
    await page.screenshot({
      path: 'screenshot-animated-01-initial.png',
      fullPage: false
    });
    
    // Capture 2: After some movement (wait for autonomous behavior)
    console.log('⏱️  Waiting for autonomous movement...');
    await new Promise(resolve => setTimeout(resolve, 8000));
    
    console.log('📸 Capture 2: After movement...');
    await page.screenshot({
      path: 'screenshot-animated-02-movement.png',
      fullPage: false
    });
    
    // Capture 3: Trigger activity via console
    console.log('🎭 Simulating activity...');
    await page.evaluate(() => {
      // Simulate status update
      if (window.benedict) {
        benedict.setState('typing');
        benedict.say('Working on analysis...', 10000);
      }
      if (window.watson) {
        watson.setState('typing');
        watson.say('Processing data...', 10000);
      }
    });
    
    await new Promise(resolve => setTimeout(resolve, 2000));
    
    console.log('📸 Capture 3: Active working...');
    await page.screenshot({
      path: 'screenshot-animated-03-working.png',
      fullPage: false
    });
    
    // Capture 4: With test page open
    console.log('🧪 Opening test page...');
    const testPage = await browser.newPage();
    await testPage.setViewport({ width: 1400, height: 900 });
    await testPage.goto('http://localhost:8080/test-animations.html', { 
      waitForNetworkIdle: true, 
      timeout: 10000 
    });
    
    await testPage.waitForSelector('.test-container', { timeout: 5000 });
    await new Promise(resolve => setTimeout(resolve, 2000));
    
    console.log('📸 Capture 4: Test suite...');
    await testPage.screenshot({
      path: 'screenshot-animated-04-tests.png',
      fullPage: true
    });
    
    // Run some tests
    console.log('🧪 Running automated tests...');
    await testPage.evaluate(() => {
      testWalking('down');
      testSitting();
      testTyping();
    });
    
    await new Promise(resolve => setTimeout(resolve, 3000));
    
    console.log('📸 Capture 5: Tests running...');
    await testPage.screenshot({
      path: 'screenshot-animated-05-tests-running.png',
      fullPage: true
    });
    
    await testPage.close();
    
    // Capture 6: Back to main page, show chat bubbles
    console.log('💬 Showing chat interactions...');
    await page.evaluate(() => {
      if (window.benedict && window.watson) {
        benedict.goToLocation('coffee');
        benedict.say('Need coffee!', 10000);
        
        setTimeout(() => {
          watson.goToLocation('coffee');
          watson.say('Great idea!', 10000);
        }, 2000);
      }
    });
    
    await new Promise(resolve => setTimeout(resolve, 5000));
    
    console.log('📸 Capture 6: Chat interactions...');
    await page.screenshot({
      path: 'screenshot-animated-06-interaction.png',
      fullPage: false
    });
    
    console.log('✅ All screenshots captured successfully!');
    console.log('\nScreenshots saved:');
    console.log('  - screenshot-animated-01-initial.png');
    console.log('  - screenshot-animated-02-movement.png');
    console.log('  - screenshot-animated-03-working.png');
    console.log('  - screenshot-animated-04-tests.png');
    console.log('  - screenshot-animated-05-tests-running.png');
    console.log('  - screenshot-animated-06-interaction.png');
    
  } catch (error) {
    console.error('❌ Error capturing screenshots:', error);
    throw error;
  } finally {
    await browser.close();
  }
}

// Run
captureAnimated().catch(error => {
  console.error('Fatal error:', error);
  process.exit(1);
});
