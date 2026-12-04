// Read files from an unencrypted Black Myth: Wukong mod pak (UE pak v11) and parse Unreal .locres string tables.
// Base game paks have an AES-encrypted index and are not supported.
'use strict';
const fs = require('fs');
const zlib = require('zlib');

const PAK_MAGIC = Buffer.from([0xe1, 0x12, 0x6f, 0x5a]);

function fstring(buf, pos) {
  const n = buf.readInt32LE(pos);
  pos += 4;
  if (n === 0) return ['', pos];
  if (n < 0) return [buf.subarray(pos, pos - n * 2 - 2).toString('utf16le'), pos - n * 2];
  return [buf.subarray(pos, pos + n - 1).toString('utf8'), pos + n];
}

// List the files of a mod pak and return a reader for them.
function openPak(pakPath) {
  const pak = fs.readFileSync(pakPath);
  const m = pak.lastIndexOf(PAK_MAGIC);
  if (m < 0) throw new Error('not a pak file');
  if (pak[m - 1]) throw new Error('pak index is encrypted (base game pak); only mod paks are supported');
  // This game's footer has 2 extra bytes between the version and the index offset.
  const idxOff = Number(pak.readBigUInt64LE(m + 10));
  const idxSize = Number(pak.readBigUInt64LE(m + 18));
  const idx = pak.subarray(idxOff, idxOff + idxSize);
  let p;
  [, p] = fstring(idx, 0); // mount point
  p += 4 + 8; // entry count, path hash seed
  if (idx.readUInt32LE(p)) p += 4 + 8 + 8 + 20; else p += 4; // path hash index
  if (!idx.readUInt32LE(p)) throw new Error('pak has no full directory index');
  const dirOff = Number(idx.readBigUInt64LE(p + 4));
  const dirSize = Number(idx.readBigUInt64LE(p + 12));
  p += 4 + 8 + 8 + 20;
  const encSize = idx.readUInt32LE(p);
  const encoded = idx.subarray(p + 4, p + 4 + encSize);

  const dir = pak.subarray(dirOff, dirOff + dirSize);
  const files = new Map();
  let q = 4;
  for (let d = dir.readUInt32LE(0); d > 0; d--) {
    let dirName, name;
    [dirName, q] = fstring(dir, q);
    let count = dir.readUInt32LE(q);
    q += 4;
    for (; count > 0; count--) {
      [name, q] = fstring(dir, q);
      files.set(dirName + name, dir.readUInt32LE(q));
      q += 4;
    }
  }

  function entry(eo) {
    let e = eo;
    const flags = encoded.readUInt32LE(e);
    e += 4;
    if ((flags & 0x3f) === 0x3f) e += 4; // explicit compression block size
    const num = fits => { const v = fits ? encoded.readUInt32LE(e) : Number(encoded.readBigUInt64LE(e)); e += fits ? 4 : 8; return v; };
    const offset = num(flags >>> 31 & 1);
    const usize = num(flags >>> 30 & 1);
    const comp = (flags >>> 23) & 0x3f;
    return { offset, usize, comp };
  }

  function read(path) {
    if (!files.has(path)) throw new Error(`${path} not in pak`);
    const { offset: o, usize, comp } = entry(files.get(path));
    // The in-file entry header starts 1 byte after the indexed offset; block offsets are relative to that offset.
    if (!comp) return pak.subarray(o + 54, o + 54 + usize);
    const parts = [];
    for (let i = 0, n = pak.readUInt32LE(o + 49); i < n; i++) {
      const a = Number(pak.readBigUInt64LE(o + 53 + i * 16));
      const b = Number(pak.readBigUInt64LE(o + 61 + i * 16));
      parts.push(zlib.inflateSync(pak.subarray(o + a, o + b)));
    }
    return Buffer.concat(parts);
  }

  return { files: [...files.keys()], read };
}

// Parse a .locres (versions 2-3) into { "namespace|key": text }.
function parseLocres(buf) {
  const version = buf[16];
  if (version < 2) throw new Error(`unsupported locres version ${version}`);
  let p = 17;
  const strOff = Number(buf.readBigInt64LE(p));
  p += 8 + (version >= 3 ? 4 : 0);
  const strings = [];
  let s = strOff + 4, text;
  for (let n = buf.readInt32LE(strOff); n > 0; n--) { [text, s] = fstring(buf, s); strings.push(text); s += 4; }
  const map = {};
  let ns, key;
  for (let nsCount = buf.readUInt32LE(p), i = (p += 4, 0); i < nsCount; i++) {
    [ns, p] = fstring(buf, p + 4);
    let keys = buf.readUInt32LE(p);
    p += 4;
    for (; keys > 0; keys--) {
      [key, p] = fstring(buf, p + 4);
      map[`${ns}|${key}`] = strings[buf.readInt32LE(p + 4)];
      p += 8;
    }
  }
  return map;
}

module.exports = { openPak, parseLocres };
