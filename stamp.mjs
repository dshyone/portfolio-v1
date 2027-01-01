// Run before every push: node stamp.mjs
// GitHub Pages lets browsers keep files for 10 minutes. This adds each file's own fingerprint
// to its link, so a phone downloads a file again as soon as it changes.
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';

const root = import.meta.dirname;
const stamp = (file, pattern) => {
  const full = path.join(root, file), old = fs.readFileSync(full, 'utf8');
  const next = old.replace(pattern, (_, before, link, after) => {
    const target = path.join(path.dirname(full), link);
    return `${before}${link}?v=${createHash('sha256').update(fs.readFileSync(target)).digest('hex').slice(0, 8)}${after}`;
  });
  if (next !== old) { fs.writeFileSync(full, next); console.log('updated', file); }
};
stamp('main.js', /(from ')(\.\/[^'?]+\.js)(?:\?v=\w+)?(')/g);  // first, so index.html sees its new fingerprint
for (const page of ['index.html', 'panel/index.html']) stamp(page, /((?:stylesheet" href|script type="module" src)=")([^"?]+)(?:\?v=\w+)?(")/g);
