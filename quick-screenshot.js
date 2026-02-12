const puppeteer = require('puppeteer');

(async () => {
  const browser = await puppeteer.launch({ headless: true, args: ['--no-sandbox'] });
  const page = await browser.newPage();
  await page.setViewport({ width: 1400, height: 900 });
  await page.goto('http://localhost:8080', { waitForNetworkIdle: true });
  await page.waitForSelector('.sprite-character');
  await new Promise(r => setTimeout(r, 3000));
  await page.screenshot({ path: 'screenshot-final-dashboard.png', fullPage: false });
  console.log('✅ Screenshot saved: screenshot-final-dashboard.png');
  await browser.close();
})();
