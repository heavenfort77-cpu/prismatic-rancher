// Bundles src/ (three.js included) into one offline file: dist/index.html.
// Usage: node tools/build.mjs
import { build } from 'esbuild';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';

const out = await build({ entryPoints: ['src/main.js'], bundle: true, format: 'iife', minify: true, write: false, target: 'es2020', legalComments: 'eof' });
const code = out.outputFiles[0].text.replace(/<\/script/gi, '<\\/script');
const page = readFileSync('index.html', 'utf8');
if (!page.includes('<script>/*BUNDLE*/</script>')) throw new Error('bundle marker missing in index.html');
mkdirSync('dist', { recursive: true });
const html = page.replace('<script>/*BUNDLE*/</script>', () => '<script>' + code + '</script>');
writeFileSync('dist/index.html', html);
console.log('built dist/index.html ' + (html.length / 1024).toFixed(0) + ' KB');
