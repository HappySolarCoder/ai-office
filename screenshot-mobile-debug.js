const { chromium } = require('playwright');

(async () => {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage();
  
  // Mobile viewport
  await page.setViewportSize({ width: 390, height: 844 });
  
  console.log('Loading...');
  await page.goto('http://localhost:80', { waitUntil: 'networkidle' });
  await page.waitForTimeout(4000);
  
  // Check if bubbles exist and are visible
  const bubbles = await page.$$eval('.chat-bubble', els => els.map(el => ({
    text: el.textContent,
    visible: window.getComputedStyle(el).display !== 'none',
    coords: el.getBoundingClientRect()
  })));
  
  console.log('Chat bubbles:', JSON.stringify(bubbles, null, 2));
  
  console.log('Taking screenshot...');
  await page.screenshot({ path: '/tmp/ai-team-mobile.png', fullPage: false });
  
  await browser.close();
})();
