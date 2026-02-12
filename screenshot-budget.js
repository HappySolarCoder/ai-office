const { chromium } = require('playwright');

(async () => {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage();
  await page.setViewportSize({ width: 1400, height: 900 });
  
  console.log('Loading AI Team Dashboard...');
  await page.goto('http://localhost', { waitUntil: 'networkidle' });
  await page.waitForTimeout(2000);
  
  // Click budget button
  console.log('Opening budget modal...');
  await page.click('#budgetBtn');
  await page.waitForTimeout(1000);
  
  console.log('Taking screenshot...');
  await page.screenshot({ path: '/tmp/ai-team-budget.png', fullPage: false });
  
  await browser.close();
  console.log('Screenshot saved!');
})();
