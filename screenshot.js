const { chromium } = require('playwright');

(async () => {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage();
  await page.setViewportSize({ width: 1400, height: 900 });
  
  console.log('Loading AI Team Dashboard...');
  await page.goto('http://localhost', { waitUntil: 'networkidle' });
  await page.waitForTimeout(3000);
  
  console.log('Taking screenshot...');
  await page.screenshot({ path: '/tmp/ai-team-dashboard.png', fullPage: false });
  
  await browser.close();
  console.log('Screenshot saved!');
})();
