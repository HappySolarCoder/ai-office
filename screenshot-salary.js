const { chromium } = require('playwright');

(async () => {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage();
  await page.setViewportSize({ width: 1400, height: 900 });
  
  console.log('Loading AI Team Dashboard...');
  await page.goto('http://localhost', { waitUntil: 'networkidle' });
  await page.waitForTimeout(2000);
  
  // Click salary button
  console.log('Opening salary modal...');
  await page.click('#salaryBtn');
  await page.waitForTimeout(1000);
  
  console.log('Taking screenshot...');
  await page.screenshot({ path: '/tmp/ai-team-salary.png', fullPage: false });
  
  await browser.close();
  console.log('Screenshot saved!');
})();
