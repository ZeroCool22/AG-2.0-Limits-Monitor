const fs = require('fs');
const path = require('path');

const distDir = path.join(__dirname, '..', 'dist');
const templatePath = path.join(__dirname, '..', 'src', 'app.html');
const bundlePath = path.join(distDir, 'ui.bundle.js');
const outPath = path.join(distDir, 'app.html');

const template = fs.readFileSync(templatePath, 'utf8');
const bundle = fs.readFileSync(bundlePath, 'utf8');

const finalHtml = template.replace('<!-- INLINE_SCRIPT -->', () => `<script>${bundle}</script>`);
fs.mkdirSync(distDir, { recursive: true });
fs.writeFileSync(outPath, finalHtml, 'utf8');
console.log('Built self-contained MCP App HTML:', outPath, `(${finalHtml.length} bytes)`);
