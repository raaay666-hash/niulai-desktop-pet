import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';
const project = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const root = path.resolve(project, '..');
const output = path.join(project, 'build/web');
const { version } = JSON.parse(await fs.readFile(path.join(project, 'package.json'), 'utf8'));
await fs.mkdir(path.join(output, 'assets'), { recursive: true });
for (const file of ['styles.css', 'compat.js', 'market-mobile.css', 'adaptive.css', 'news-job.html']) await fs.copyFile(path.join(project, 'web', file), path.join(output, file));
const indexHtml = (await fs.readFile(path.join(project, 'web/index.html'), 'utf8'))
  .replace(/当前版本 \d+\.\d+\.\d+/g, '当前版本 ' + version)
  .replace(/牛来盯盘 Android · \d+\.\d+\.\d+/g, '牛来盯盘 Android · ' + version);
await fs.writeFile(path.join(output, 'index.html'), indexHtml, 'utf8');
await fs.copyFile(path.join(root, 'renderer-modules/market-chart.css'), path.join(output, 'market-chart.css'));
await fs.copyFile(path.join(root, 'renderer-modules/market-panels.css'), path.join(output, 'market-panels.css'));
await fs.copyFile(path.join(root, 'renderer-modules/feedback-form.css'), path.join(output, 'feedback-form.css'));
for (const obsolete of ['pet.html','pet.css','pet.js']) await fs.rm(path.join(output,obsolete),{force:true});
for (const [from, to] of [
  ['assets/2d/bull-window-v2.png', 'bull-window-v2.png'],
  ['niulai-android/web/motion-catalog.json', 'motion-catalog.json'],
  ['niulai-android/web/bull-frames.json', 'bull-frames.json'],
  ['assets/2d/bull-poses-v3.png', 'bull-poses-v3.png'],
  ['assets/audio/niulai-tap.wav', 'niulai-tap.wav'],
  ['assets/audio/niulai.mp3', 'niulai.mp3'], ['assets/audio/mama.mp3', 'mama.mp3'],
  ['build/icon.png', 'icon.png']
]) await fs.copyFile(path.join(root, from), path.join(output, 'assets', to));
await fs.mkdir(path.join(output, 'assets/frames'), { recursive: true });
await fs.mkdir(path.join(output, 'assets/hq'), { recursive: true });
const hqSource = path.join(root, 'assets/2d/frames/mobile-hq');
const hqFiles = new Set(await fs.readdir(hqSource));
for (const file of await fs.readdir(path.join(output, 'assets/hq'))) {
  if (!hqFiles.has(file)) await fs.rm(path.join(output, 'assets/hq', file));
}
for (const file of hqFiles) {
  await fs.copyFile(path.join(hqSource, file), path.join(output, 'assets/hq', file));
}
const animation = JSON.parse(await fs.readFile(path.join(project, 'web/bull-frames.json'), 'utf8'));
const frameFiles = new Set(Object.values(animation.sheets).map(sheet => sheet.file));
for (const file of await fs.readdir(path.join(output, 'assets/frames'))) {
  if (!frameFiles.has(file)) await fs.rm(path.join(output, 'assets/frames', file));
}
for (const file of frameFiles) {
  await fs.copyFile(path.join(root, 'assets/2d/frames/webp', file), path.join(output, 'assets/frames', file));
}
for (const obsolete of ['bull-rig.json', 'bull-parts-v4.png', 'wood-knock.wav']) await fs.rm(path.join(output, 'assets', obsolete), { force: true });
await build({ entryPoints: ['app', 'news-job'].map(name => path.join(project, 'web', name + '.mjs')), outdir: output,
  bundle: true, minify: true, target: 'chrome58', format: 'iife', legalComments: 'none', metafile: true }).then(async result => {
    const inputs = Object.keys(result.metafile.inputs);
    if (inputs.some(p => /three|skeletal|3d|\.glb$/i.test(p))) throw new Error('Unexpected 3D dependency');
    await fs.writeFile(path.join(project, 'build/web-inputs.json'), JSON.stringify(inputs, null, 2));
  });
console.log('2D Android web assets ready: ' + output);
