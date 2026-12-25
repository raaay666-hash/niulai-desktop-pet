const path = require('path');
const fs = require('fs');
const esbuild = require('esbuild');

const projectRoot = path.resolve(__dirname, '..');

for (const entry of ['renderer', 'overlay']) {
  const result = esbuild.buildSync({
    entryPoints: [path.join(projectRoot, entry + '.js')],
    bundle: true,
    format: 'iife',
    platform: 'browser',
    target: 'chrome128',
    outfile: path.join(projectRoot, entry + '.bundle.js'),
    metafile: true,
    logLevel: 'info'
  });
  // Canonicalize only esbuild-generated dependency source comments. A junction
  // used by Windows QA resolves two levels above the checkout, whereas a clean
  // macOS npm install is local. Comments must not change the verified package.
  const bundle = path.join(projectRoot, entry + '.bundle.js');
  const bytes = fs.readFileSync(bundle, 'utf8');
  const canonical = bytes.replace(/^  \/\/ (?:\.\.\/)*node_modules\/(?=(?:esm-env|number-flow)\/)/gm, '  // ../../node_modules/');
  if (canonical !== bytes) fs.writeFileSync(bundle, canonical);
  const inputs = Object.keys(result.metafile.inputs);
  if (inputs.some(input => /(?:node_modules\/three|skeletal-animation|desktop-roaming|\.glb$)/i.test(input))) {
    throw new Error('Desktop renderer contains a removed dependency');
  }
}
