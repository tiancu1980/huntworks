// Render 4 keyframe PNGs of a deterministic scene for visual inspection.
// usage: node preview.mjs <scene.html> <outDir> <duration> [width] [height]
import { createRequire } from 'module';
import { mkdirSync } from 'fs';
import { resolve } from 'path';
// playwright is installed in the code-video skill folder
const require = createRequire('C:/Users/tudor/Desktop/Code/.claude/skills/code-video/package.json');
const { chromium } = require('playwright');

const [, , scenePath, outDir, durS, wS = '1920', hS = '1080'] = process.argv;
const dur = parseFloat(durS), W = +wS, H = +hS;
mkdirSync(resolve(outDir), { recursive: true });

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: W, height: H } });
await page.goto('file:///' + resolve(scenePath).replace(/\\/g, '/'));
await page.waitForFunction('typeof window.renderAtTime === "function"');
for (const frac of [0, 0.25, 0.5, 0.85]) {
  const t = dur * frac;
  await page.evaluate(s => window.renderAtTime(s), t);
  const out = resolve(outDir, scenePath.split(/[\\/]/).pop().replace(/\.html$/, '') + `@${t}s.png`);
  await page.screenshot({ path: out });
  console.log(out);
}
await browser.close();