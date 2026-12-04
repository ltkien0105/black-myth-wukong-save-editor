#!/usr/bin/env node
// Build release/bmw-save-editor.html: the GUI as one self-contained file (scripts inlined, background image embedded),
// so it can be shared and opened on its own, e.g. as a Nexus Mods download.
//
//   node tools/build-standalone.js
'use strict';
const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');
const read = file => fs.readFileSync(path.join(root, file), 'utf8');
let html = read('bmw-save-editor.html');

// <script src="x.js"></script> -> inline; "</script" inside the code would end the tag early, so escape it.
html = html.replace(/<script src="([^"]+)"><\/script>/g, (_, src) =>
  `<script>\n${read(src).replace(/<\/script/gi, '<\\/script')}\n</script>`);

// url("assets/….jpg") -> data URI
html = html.replace(/url\("(assets\/[^"]+\.jpg)"\)/g, (_, file) =>
  `url("data:image/jpeg;base64,${fs.readFileSync(path.join(root, file)).toString('base64')}")`);

if (/<script src=|url\("assets\//.test(html)) throw new Error('an external reference is left in the page');
fs.mkdirSync(path.join(root, 'release'), { recursive: true });
const out = path.join(root, 'release', 'bmw-save-editor.html');
fs.writeFileSync(out, html);
console.log(`${path.relative(root, out)}: ${(fs.statSync(out).size / 1024).toFixed(0)} KB`);
