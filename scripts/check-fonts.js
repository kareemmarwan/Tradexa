const fs = require('fs');
const path = require('path');
const dir = path.resolve(__dirname, '..', 'src', 'fonts');

function validateTtf(file) {
  const buf = fs.readFileSync(file);
  const size = buf.length;
  const magic = buf.readUInt32BE(0);
  const ok = [0x00010000, 0x74746366, 0x4f54544f, 0x74727565].includes(magic);
  const numTables = buf.readUInt16BE(4);
  const bad = [];
  for (let i = 0; i < numTables; i++) {
    const off = 12 + i * 16;
    const tag = buf.toString('ascii', off, off + 4);
    const toff = buf.readUInt32BE(off + 8);
    const len = buf.readUInt32BE(off + 12);
    if (toff + len > size) bad.push(`${tag}@${toff}+${len}>${size}`);
  }
  return { magic: '0x' + magic.toString(16), ok, numTables, bad, size };
}

const files = fs.readdirSync(dir).filter((f) => f.endsWith('.ttf'));
for (const f of files) {
  const r = validateTtf(path.join(dir, f));
  const status = r.ok && r.bad.length === 0 ? 'OK' : `BAD magic=${r.magic} broken=[${r.bad.join(', ')}]`;
  console.log(`${status === 'OK' ? 'OK  ' : 'FAIL'} ${f} (${r.size}b, ${r.numTables} tables)`);
}
