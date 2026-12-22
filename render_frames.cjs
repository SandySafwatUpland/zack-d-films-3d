const { chromium } = require('playwright');
const fs = require('fs');

async function main() {
  const [url, width, height, fps, duration] = process.argv.slice(2);
  const browser = await chromium.launch({
    executablePath: process.env.CHROMIUM || (fs.existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : chromium.executablePath()),
    headless: true,
    args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader']
  });
  try {
    const page = await browser.newPage({ viewport: { width: Number(width), height: Number(height) }, deviceScaleFactor: 1 });
    page.on('pageerror', error => console.error(error));
    await page.goto(url, { waitUntil: 'load' });
    await page.waitForFunction(() => window.ready === true, null, { timeout: 60000 });
    const count = Math.round(Number(duration) * Number(fps));
    for (let frame = 0; frame < count; frame++) {
      await page.evaluate(t => window.renderAt(t), frame / Number(fps));
      const image = await page.screenshot({ type: 'jpeg', quality: 85, animations: 'disabled' });
      if (!process.stdout.write(image)) await new Promise(resolve => process.stdout.once('drain', resolve));
      if (frame % (Number(fps) * 10) === 0) console.error(`Rendered ${frame}/${count} frames`);
    }
  } finally {
    await browser.close();
  }
}

main().catch(error => { console.error(error); process.exitCode = 1; });
