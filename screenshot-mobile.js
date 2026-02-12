const { chromium } = require('playwright');

(async () => {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage();
  
  // Mobile viewport
  await page.setViewportSize({ width: 390, height: 844 }); // iPhone size
  
  console.log('Loading AI Team Dashboard (mobile)...');
  await page.goto('http://localhost:80', { waitUntil: 'networkidle' });
  await page.waitForTimeout(3000);
  
  console.log('Taking mobile screenshot...');
  await page.screenshot({ path: '/tmp/ai-team-mobile.png', fullPage: true });
  
  await browser.close();
  console.log('Mobile screenshot saved!');
})();
