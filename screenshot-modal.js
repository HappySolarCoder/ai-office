const { chromium } = require('playwright');

(async () => {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage();
  
  await page.setViewportSize({ width: 390, height: 844 });
  
  console.log('Loading...');
  await page.goto('http://localhost:80', { waitUntil: 'networkidle' });
  await page.waitForTimeout(3000);
  
  // Click the activity button to show modal
  await page.click('#activityBtn');
  await page.waitForTimeout(500);
  
  console.log('Taking modal screenshot...');
  await page.screenshot({ path: '/tmp/ai-team-modal.png', fullPage: false });
  
  await browser.close();
  console.log('Modal screenshot saved!');
})();
