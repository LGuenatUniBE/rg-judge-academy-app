// Renders the app icons from the SVG sources in /tmp-free folder scripts/logo (run: node scripts/icons.cjs)
const { chromium } = require('playwright');
const fs = require('fs');
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage();
  const jobs = [['icon-square.svg', 'pwa-192.png', 192], ['icon-square.svg', 'pwa-512.png', 512], ['icon-maskable.svg', 'pwa-512-maskable.png', 512], ['icon-square.svg', 'apple-touch-icon.png', 180]];
  for (const [src, out, size] of jobs) {
    const svg = fs.readFileSync(`scripts/logo/${src}`, 'utf8').replace('<svg ', `<svg width="${size}" height="${size}" `);
    await p.setViewportSize({ width: size, height: size });
    await p.setContent(`<html><body style="margin:0;background:#fff">${svg}</body></html>`);
    await p.screenshot({ path: `public/${out}` });
  }
  await b.close();
})();
