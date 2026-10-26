const path = require('path');
const root = path.resolve(__dirname, '..');
const ar = require(path.join(root, 'messages/ar.json'));
const en = require(path.join(root, 'messages/en.json'));
const fs = require('fs');

function get(obj, path) {
  return path.split('.').reduce((o, k) => (o && o[k] !== undefined ? o[k] : undefined), obj);
}

function checkFile(file, map) {
  const src = fs.readFileSync(file, 'utf8');
  const decl = {};
  for (const mm of src.matchAll(/const\s+(t[a-z]?)\s*=\s*useTranslations\(([^)]*)\)/g)) {
    let ns = mm[2].replace(/['"]/g, '').trim();
    if (ns === 'undefined') ns = '';
    decl[mm[1]] = ns;
  }
  const missing = { ar: [], en: [] };
  const re = /\b(t[a-z]?)\(\s*'([^']+)'/g;
  let m;
  while ((m = re.exec(src))) {
    const v = m[1];
    if (!(v in decl)) continue;
    const ns = decl[v] ?? '';
    const key = m[2];
    // dynamic keys with template literals or variables are skipped (static '...' only)
    const full = (ns ? ns + '.' : '') + key;
    for (const [loc, msgs] of [['ar', ar], ['en', en]]) {
      if (get(msgs, full) === undefined) missing[loc].push(full);
    }
  }
  return missing;
}

const files = process.argv.slice(2);
for (const f of files) {
  const miss = checkFile(f);
  const a = [...new Set(miss.ar)];
  const e = [...new Set(miss.en)];
  console.log('\n=== ' + f);
  console.log('missing in ar:', a.length ? a.join(' | ') : '(none)');
  console.log('missing in en:', e.length ? e.join(' | ') : '(none)');
}
