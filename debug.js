import puppeteer from 'puppeteer';

(async () => {
  const browser = await puppeteer.launch();
  const page = await browser.newPage();
  
  await page.evaluateOnNewDocument(() => {
    const originalReload = window.location.reload;
    window.location.reload = function() {
      console.log('RELOAD CALLED:\n' + new Error().stack);
    };
    Object.defineProperty(window.location, 'href', {
      set: function(v) {
        console.log('HREF SET: ' + v + '\n' + new Error().stack);
      }
    });
  });

  page.on('console', msg => console.log('PAGE LOG:', msg.text()));
  page.on('pageerror', error => console.log('PAGE ERROR:', error.message));

  console.log('Navigating to http://localhost:5173...');
  await page.goto('http://localhost:5173', { waitUntil: 'networkidle2', timeout: 10000 }).catch(e => console.log('Goto error:', e.message));
  
  await new Promise(r => setTimeout(r, 5000));
  
  const body = await page.evaluate(() => document.body.innerHTML);
  console.log('BODY LENGTH:', body.length);
  
  await browser.close();
})();
