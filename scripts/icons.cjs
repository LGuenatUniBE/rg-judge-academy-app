// Renders public/icon.svg to PNG icons with the preinstalled Chromium (run: node scripts/icons.cjs)
const { chromium } = require('playwright');
const fs = require('fs');
(async () => {
  const svg = fs.readFileSync('public/icon.svg', 'utf8');
  const b = await chromium.launch();
  const p = await b.newPage();
  for (const [name, size, pad, round] of [['pwa-192.png', 192, 0, true], ['pwa-512.png', 512, 0, true], ['pwa-512-maskable.png', 512, 0.1, false], ['apple-touch-icon.png', 180, 0, false]]) {
    await p.setViewportSize({ width: size, height: size });
    const inner = round ? svg : svg.replace('rx="112"', 'rx="0"');
    await p.setContent(`<html><body style="margin:0;background:#1f2a44"><div style="width:${size}px;height:${size}px;display:flex;align-items:center;justify-content:center"><div style="width:${size * (1 - 2 * pad)}px;height:${size * (1 - 2 * pad)}px">${inner.replace('<svg ', '<svg width="100%" height="100%" ')}</div></div></body></html>`);
    await p.screenshot({ path: `public/${name}`, omitBackground: round });
  }
  await b.close();
})();
