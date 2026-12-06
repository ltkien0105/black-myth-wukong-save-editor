// Black Myth: Wukong save format core, shared by the CLI (bmw-save-editor.js) and the GUI (bmw-save-editor.html).
// Works on Uint8Array only, so it runs unchanged in Node and in the browser.
//
// File layout (reverse-engineered):
//   outer protobuf  { 1: header message, 2: bytes payload }
//   header.1        = md5_hex(payload bytes + MD5_SALT), checked by the game on load
//   payload         = archive protobuf XOR-ed with a fixed 8-byte key
//   archive.1.1     = RoleCs { 1: Base{2:name, 4:level},
//                              2: Bag{1: repeated Money{1:type, 2:value},
//                                     2: repeated Item{1:id, 2:quantity (carried, for medicines), 3:medicine reserve},
//                                     4: repeated StatPill{1:id, 2:number used}},
//                              3: { 2: Growth{1: EXP inside current level, 2: unspent Spark,
//                                             4: repeated talent{1:id, 2:level}, 7: total EXP,
//                                             8: repeated RelicSlot{1:relic id, 3:unspent upgrade point,
//                                                                   4: repeated node{1:talent id, 2:1 if unlocked}}},
//                                   3: playthrough number (1 = first run, 2 = NG+1) } }
//   Money type 1    = Will
//   Bag field 7     = spirits {1: id (level in the id), 2: order collected}; loadout 1.1.3.1 field 9 = equipped spirit
//   Proto3 omits zero values, so a missing field means 0.
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.BmwSaveCore = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const XOR_KEY = [0x7b, 0x5c, 0xda, 0x91, 0x3e, 0xfc, 0xda, 0x37];
  const MD5_SALT = 'lhx2tkh6lj1wj8jmrgs3k1xb2brusehx'; // BGW_GameArchiveMgr.ARCHIVE_MD5_MAGIC_SALT
  const MONEY_WILL = 1;
  const INT32_MAX = 2147483647;
  const utf8 = { enc: new TextEncoder(), dec: new TextDecoder() };

  // ---------- bytes ----------

  function concat(parts) {
    const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
    let o = 0;
    for (const p of parts) { out.set(p, o); o += p.length; }
    return out;
  }

  // MD5 (RFC 1321). WebCrypto has no MD5, so it is implemented here for both runtimes.
  const MD5_S = [7, 12, 17, 22, 5, 9, 14, 20, 4, 11, 16, 23, 6, 10, 15, 21];
  const MD5_K = Array.from({ length: 64 }, (_, i) => Math.floor(Math.abs(Math.sin(i + 1)) * 2 ** 32) >>> 0);
  function md5Hex(bytes) {
    const len = bytes.length;
    const padded = new Uint8Array(((len + 8) >> 6) * 64 + 64);
    padded.set(bytes);
    padded[len] = 0x80;
    const view = new DataView(padded.buffer);
    view.setUint32(padded.length - 8, (len * 8) >>> 0, true);
    view.setUint32(padded.length - 4, Math.floor(len / 0x20000000), true);
    let a0 = 0x67452301, b0 = 0xefcdab89, c0 = 0x98badcfe, d0 = 0x10325476;
    const M = new Uint32Array(16);
    for (let off = 0; off < padded.length; off += 64) {
      for (let i = 0; i < 16; i++) M[i] = view.getUint32(off + i * 4, true);
      let A = a0, B = b0, C = c0, D = d0;
      for (let i = 0; i < 64; i++) {
        let F, g;
        if (i < 16) { F = (B & C) | (~B & D); g = i; }
        else if (i < 32) { F = (D & B) | (~D & C); g = (5 * i + 1) % 16; }
        else if (i < 48) { F = B ^ C ^ D; g = (3 * i + 5) % 16; }
        else { F = C ^ (B | ~D); g = (7 * i) % 16; }
        const s = MD5_S[(i >> 4) * 4 + (i % 4)];
        const x = (A + F + MD5_K[i] + M[g]) >>> 0;
        A = D; D = C; C = B;
        B = (B + ((x << s) | (x >>> (32 - s)))) >>> 0;
      }
      a0 = (a0 + A) >>> 0; b0 = (b0 + B) >>> 0; c0 = (c0 + C) >>> 0; d0 = (d0 + D) >>> 0;
    }
    const out = new DataView(new ArrayBuffer(16));
    [a0, b0, c0, d0].forEach((w, i) => out.setUint32(i * 4, w, true));
    return Array.from(new Uint8Array(out.buffer), b => b.toString(16).padStart(2, '0')).join('');
  }

  // ---------- minimal lossless protobuf ----------

  function readVarint(buf, pos) {
    let result = 0n, shift = 0n, byte;
    do {
      if (pos >= buf.length) throw new Error('truncated varint');
      byte = buf[pos++];
      result |= BigInt(byte & 0x7f) << shift;
      shift += 7n;
    } while (byte & 0x80);
    return [result, pos];
  }

  function writeVarint(value) {
    let v = BigInt(value);
    const out = [];
    do {
      let b = Number(v & 0x7fn);
      v >>= 7n;
      if (v) b |= 0x80;
      out.push(b);
    } while (v);
    return Uint8Array.from(out);
  }

  // Decode one message level into fields; nested messages stay as raw bytes (wire type 2).
  function decode(buf) {
    const fields = [];
    let pos = 0;
    while (pos < buf.length) {
      let tag;
      [tag, pos] = readVarint(buf, pos);
      const num = Number(tag >> 3n), wire = Number(tag & 7n);
      if (num === 0) throw new Error('invalid field number 0');
      if (wire === 0) { let v; [v, pos] = readVarint(buf, pos); fields.push({ num, wire, value: v }); }
      else if (wire === 1) { fields.push({ num, wire, bytes: buf.subarray(pos, pos + 8) }); pos += 8; }
      else if (wire === 5) { fields.push({ num, wire, bytes: buf.subarray(pos, pos + 4) }); pos += 4; }
      else if (wire === 2) {
        let len; [len, pos] = readVarint(buf, pos);
        const end = pos + Number(len);
        if (end > buf.length) throw new Error('length-delimited field overruns buffer');
        fields.push({ num, wire, bytes: buf.subarray(pos, end) }); pos = end;
      } else throw new Error(`unsupported wire type ${wire}`);
    }
    if (pos !== buf.length) throw new Error('trailing bytes');
    return fields;
  }

  function encode(fields) {
    const parts = [];
    for (const f of fields) {
      parts.push(writeVarint((BigInt(f.num) << 3n) | BigInt(f.wire)));
      if (f.wire === 0) parts.push(writeVarint(f.value));
      else if (f.wire === 2) { parts.push(writeVarint(f.bytes.length)); parts.push(f.bytes); }
      else parts.push(f.bytes);
    }
    return concat(parts);
  }

  const first = (fields, num) => fields.find(f => f.num === num);
  const varintOf = (fields, num) => { const f = first(fields, num); return f ? f.value : 0n; };

  // Apply `edit` to the sub-message reached by `numPath` (first occurrence at each level) and re-encode parents.
  function editAt(buf, numPath, edit) {
    if (numPath.length === 0) return edit(buf);
    const fields = decode(buf);
    const f = first(fields, numPath[0]);
    if (!f || f.wire !== 2) throw new Error(`field ${numPath[0]} not found`);
    f.bytes = editAt(f.bytes, numPath.slice(1), edit);
    return encode(fields);
  }

  function readAt(buf, numPath) {
    let cur = buf;
    for (const n of numPath) {
      const f = first(decode(cur), n);
      if (!f || f.wire !== 2) throw new Error(`field ${n} not found`);
      cur = f.bytes;
    }
    return cur;
  }

  // Set a varint field in a message, keeping field order ascending and omitting zero (proto3 default).
  function setVarint(msg, num, value) {
    const fields = decode(msg).filter(f => f.num !== num);
    if (value !== 0) {
      const idx = fields.findIndex(f => f.num > num);
      fields.splice(idx < 0 ? fields.length : idx, 0, { num, wire: 0, value: BigInt(value) });
    }
    return encode(fields);
  }

  // ---------- save container ----------

  const xor = buf => buf.map((b, i) => b ^ XOR_KEY[i % 8]);
  const ROLE = [1, 1];
  const BASE = [...ROLE, 1];
  const BAG = [...ROLE, 2];
  const GROWTH = [...ROLE, 3, 2];
  const BASE_LEVEL = 4;
  const GROWTH_EXP = 1;
  const GROWTH_SPARK = 2;
  const GROWTH_TOTAL_EXP = 7;
  // EXP needed to go from level L to L+1 (index L-1), levels 1..341; 342 is the cap.
  // Source: Bilibili wiki 升级经验表; matches every EXP value observed in real saves (levels 6-30).
  const EXP_TO_NEXT = [
    342, 389, 438, 487, 539, 591, 645, 700, 756, 814, 873, 933, 994, 1057, 1121, 1186, 1253, 1321, 1390, 1460,
    1532, 1605, 1679, 1755, 1839, 1924, 2011, 2100, 2190, 2281, 2374, 2468, 2564, 2661, 2760, 2860, 2961, 3065, 3169, 3275,
    3383, 3492, 3602, 3714, 3827, 3942, 4058, 4176, 4295, 4416, 4538, 4662, 4787, 4914, 5042, 5171, 5302, 5435, 5569, 5704,
    5841, 5980, 6120, 6261, 6404, 6548, 6694, 6841, 6990, 7140, 7292, 7445, 7600, 7756, 7914, 8073, 8233, 8395, 8559, 8724,
    8891, 9059, 9228, 9399, 9572, 9740, 9905, 10068, 10228, 10386, 10542, 10696, 10847, 10996, 11143, 11288, 11431, 11572, 11711, 11848,
    11983, 12116, 12247, 12377, 12505, 12631, 12756, 12879, 13000, 13120, 13238, 13355, 13470, 13584, 13697, 13808, 13917, 14026, 14133, 14238,
    14343, 14446, 14548, 14649, 14748, 14846, 14944, 15040, 15135, 15229, 15322, 15413, 15504, 15594, 15683, 15771, 15857, 15943, 16028, 16112,
    16195, 16278, 16359, 16439, 16519, 16598, 16676, 16753, 16829, 16905, 16980, 17054, 17127, 17200, 17272, 17343, 17413, 17483, 17552, 17620,
    17688, 17755, 17822, 17887, 17953, 18017, 18081, 18144, 18207, 18269, 18331, 18392, 18452, 18512, 18572, 18630, 18689, 18747, 18804, 18861,
    18917, 18973, 19028, 19083, 19137, 19191, 19244, 19297, 19349, 19401, 19453, 19504, 19555, 19605, 19655, 19704, 19753, 19802, 19850, 19898,
    19946, 19993, 20039, 20086, 20132, 20177, 20222, 20267, 20312, 20356, 20400, 20443, 20486, 20529, 20572, 20614, 20656, 20697, 20738, 20779,
    20820, 20860, 20900, 20940, 20979, 21018, 21057, 21095, 21134, 21172, 21197, 21224, 21254, 21287, 21322, 21359, 21398, 21440, 21485, 21532,
    21581, 21632, 21686, 21743, 21802, 21863, 21926, 21992, 22061, 22132, 22205, 22280, 22358, 22439, 22522, 22607, 22694, 22784, 22877, 22972,
    23069, 23168, 23270, 23375, 23482, 23591, 23702, 23816, 23933, 24052, 24173, 24296, 24422, 24551, 24682, 24815, 24950, 25088, 25229, 25372,
    25517, 25664, 25814, 25967, 26122, 26279, 26438, 26600, 26765, 26932, 27101, 27272, 27446, 27623, 27802, 27983, 28166, 28352, 28541, 28732,
    28925, 29120, 29318, 29519, 29722, 29927, 30134, 30344, 30557, 30772, 30989, 31208, 31430, 31655, 31882, 32111, 32342, 32576, 32813, 33052,
    33293, 33536, 33782, 34031, 34282, 34535, 34790, 35048, 35309, 35572, 35837, 36104, 36374, 36647, 36922, 37199, 37478, 37760, 38045, 38332,
    38621,
  ];
  const MAX_LEVEL = EXP_TO_NEXT.length + 1;
  const LEVEL_START_EXP = [0, 0];
  for (let l = 1; l < MAX_LEVEL; l++) LEVEL_START_EXP[l + 1] = LEVEL_START_EXP[l] + EXP_TO_NEXT[l - 1];
  const expToNext = level => (level >= 1 && level < MAX_LEVEL ? EXP_TO_NEXT[level - 1] : 0);

  function loadSave(raw) {
    const outer = decode(raw);
    const payload = first(outer, 2);
    if (!payload || payload.wire !== 2) throw new Error('not a Wukong archive save (missing payload)');
    const archive = xor(payload.bytes);
    decode(archive); // sanity check: must be valid protobuf after decryption
    return { outer, archive };
  }

  const checksum = payload => md5Hex(concat([payload, utf8.enc.encode(MD5_SALT)]));

  function verifyChecksum(save) {
    const stored = first(decode(first(save.outer, 1).bytes), 1);
    return !!stored && utf8.dec.decode(stored.bytes) === checksum(first(save.outer, 2).bytes);
  }

  function serializeSave(save) {
    save.archive = syncCounters(save.archive);
    const payload = xor(save.archive);
    first(save.outer, 2).bytes = payload;
    const header = first(save.outer, 1);
    const hdr = decode(header.bytes);
    first(hdr, 1).bytes = utf8.enc.encode(checksum(payload));
    header.bytes = encode(hdr);
    return encode(save.outer);
  }

  // ---------- fields ----------

  function getMoney(archive, type) {
    for (const f of decode(readAt(archive, BAG))) {
      if (f.num !== 1 || f.wire !== 2) continue;
      const m = decode(f.bytes);
      if (varintOf(m, 1) === BigInt(type)) return varintOf(m, 2);
    }
    return 0n;
  }

  function setMoney(archive, type, value) {
    return editAt(archive, BAG, bag => {
      const fields = decode(bag);
      const hit = fields.find(f => f.num === 1 && f.wire === 2 && varintOf(decode(f.bytes), 1) === BigInt(type));
      if (hit) {
        hit.bytes = setVarint(hit.bytes, 2, value);
      } else if (value !== 0) {
        const idx = fields.findIndex(f => f.num !== 1); // keep money list ahead of other bag fields
        const entry = encode([{ num: 1, wire: 0, value: BigInt(type) }, { num: 2, wire: 0, value: BigInt(value) }]);
        fields.splice(idx < 0 ? fields.length : idx, 0, { num: 1, wire: 2, bytes: entry });
      }
      return encode(fields);
    });
  }

  // Bag records {1: id, 2: count, ...}. Only the count is edited; other record fields are kept untouched.
  //   field 2 = inventory items. For medicines the count is the carried count (field 3 is the shrine reserve);
  //             it is not capped by the game (59 of 9 loaded and stayed after a shrine rest).
  //   field 4 = stat pills used. The game rebuilds the stat bonus from this count on load (Water Jade Pill
  //             36 -> 30 -> 40 gave Burn Resistance 90 -> 78 -> 98, +2 each) and does not cap it.
  const BAG_ITEM = 2;
  const BAG_PILL = 4;
  const RECORD_COUNT = 2;
  const isRecord = num => f => f.num === num && f.wire === 2;

  function getRecords(archive, num) {
    return decode(readAt(archive, BAG)).filter(isRecord(num)).map(f => {
      const m = decode(f.bytes);
      return { id: Number(varintOf(m, 1)), qty: Number(varintOf(m, RECORD_COUNT)) };
    });
  }

  // Set a record's count. A missing record is appended after the last record of that field (count > 0 only).
  function setRecord(archive, num, id, qty) {
    return editAt(archive, BAG, bag => {
      const fields = decode(bag);
      const hit = fields.find(f => isRecord(num)(f) && varintOf(decode(f.bytes), 1) === BigInt(id));
      if (hit) {
        hit.bytes = setVarint(hit.bytes, RECORD_COUNT, qty);
      } else if (qty !== 0) {
        let last = -1;
        fields.forEach((f, i) => { if (f.num <= num) last = i; });
        const entry = encode([{ num: 1, wire: 0, value: BigInt(id) }, { num: RECORD_COUNT, wire: 0, value: BigInt(qty) }]);
        fields.splice(last + 1, 0, { num, wire: 2, bytes: entry });
      }
      return encode(fields);
    });
  }

  const getItems = archive => getRecords(archive, BAG_ITEM);
  const setItem = (archive, id, qty) => setRecord(archive, BAG_ITEM, id, qty);
  const getPills = archive => getRecords(archive, BAG_PILL);
  // Only pills already in the save are edited; adding a pill type the save has never had is untested.
  function setPill(archive, id, qty) {
    if (!getPills(archive).some(p => p.id === id)) throw new Error(`stat pill ${id} is not in the save`);
    return setRecord(archive, BAG_PILL, id, qty);
  }

  // Relics (six slots 4091..4096, one per relic found). Each slot has three upgrade nodes; the game unlocks
  // one per playthrough. Spending a point in game (verified on a real save) removes slot field 3, sets node
  // field 2 to 1 and adds the node to the talent list as {id, level 1}; unlockAllRelics does exactly that.
  const GROWTH_TALENT = 4;
  const GROWTH_RELIC = 8;
  const RELIC_POINT = 3;
  const RELIC_NODE = 4;
  const NODE_UNLOCKED = 2;

  function getRelics(archive) {
    return decode(readAt(archive, GROWTH)).filter(isRecord(GROWTH_RELIC)).map(f => {
      const slot = decode(f.bytes);
      return {
        id: Number(varintOf(slot, 1)),
        point: Number(varintOf(slot, RELIC_POINT)),
        nodes: slot.filter(isRecord(RELIC_NODE)).map(n => {
          const node = decode(n.bytes);
          return { id: Number(varintOf(node, 1)), unlocked: varintOf(node, NODE_UNLOCKED) === 1n };
        }),
      };
    });
  }

  const getTalents = archive => decode(readAt(archive, GROWTH)).filter(isRecord(GROWTH_TALENT)).map(f => {
    const m = decode(f.bytes);
    return { id: Number(varintOf(m, 1)), level: Number(varintOf(m, 2)) };
  });

  // Turn one relic upgrade node on or off. On: node field 2 = 1 and a level-1 talent entry (kept sorted by id, like
  // the game). Off: both removed, which no in-game action does, so it is the editor's own "undo" of an upgrade
  // (verified in game: turning 200103 off showed it as not unlocked and its effect was gone; turning a single node
  // on works too).
  // An unspent relic point (slot field 3) is dropped once all three nodes of that relic are on, as it can no longer
  // be spent; otherwise it is kept so it can still be used in game. Turning a node off gives no point back.
  function setRelicNode(archive, nodeId, on) {
    const slot = getRelics(archive).find(r => r.nodes.some(n => n.id === nodeId));
    if (!slot) throw new Error(`relic node ${nodeId} is not in the save (its relic is not found yet)`);
    return editAt(archive, GROWTH, g => {
      const fields = decode(g);
      const talentId = f => Number(varintOf(decode(f.bytes), 1));
      const slotField = fields.find(f => isRecord(GROWTH_RELIC)(f) && Number(varintOf(decode(f.bytes), 1)) === slot.id);
      let slotMsg = decode(slotField.bytes);
      const node = slotMsg.find(n => isRecord(RELIC_NODE)(n) && Number(varintOf(decode(n.bytes), 1)) === nodeId);
      node.bytes = setVarint(node.bytes, NODE_UNLOCKED, on ? 1 : 0);
      if (slotMsg.filter(isRecord(RELIC_NODE)).every(n => varintOf(decode(n.bytes), NODE_UNLOCKED) === 1n))
        slotMsg = slotMsg.filter(x => x.num !== RELIC_POINT);
      slotField.bytes = encode(slotMsg);

      const at = fields.findIndex(f => isRecord(GROWTH_TALENT)(f) && talentId(f) === nodeId);
      if (!on && at >= 0) fields.splice(at, 1);
      if (on && at < 0) {
        let pos = fields.findIndex(f => isRecord(GROWTH_TALENT)(f) && talentId(f) > nodeId);
        if (pos < 0) { fields.forEach((f, i) => { if (f.num <= GROWTH_TALENT) pos = i + 1; }); if (pos < 0) pos = 0; }
        const entry = encode([{ num: 1, wire: 0, value: BigInt(nodeId) }, { num: 2, wire: 0, value: 1n }]);
        fields.splice(pos, 0, { num: GROWTH_TALENT, wire: 2, bytes: entry });
      }
      return encode(fields);
    });
  }

  // Unlock every node of every relic slot in the save. Relics not yet found have no slot and stay untouched.
  const unlockAllRelics = archive =>
    getRelics(archive).flatMap(r => r.nodes).reduce((a, n) => setRelicNode(a, n.id, true), archive);

  // Spirits (bag field 7: {1: spirit id, 2: order collected}). The level is part of the id: 8000 + 100 * level + n,
  // level 0..5, n = the spirit's number (11..92). Upgrading in game swaps the id in place and, when that spirit is
  // equipped, also the id in loadout field 9 {1: spirit id, 2: order} (seen in two real saves: 8313 -> 8513).
  const BAG_SPIRIT = 7;
  const LOADOUT = [...ROLE, 3, 1];
  const LOADOUT_SPIRIT = 9;
  const SPIRIT_MAX_LEVEL = 5;
  const spiritBase = id => 8000 + (id % 100);
  const spiritLevel = id => Math.floor((id - 8000) / 100);
  const spiritId = (base, level) => base + 100 * level;

  const getSpirits = archive => decode(readAt(archive, BAG)).filter(isRecord(BAG_SPIRIT)).map(f => {
    const m = decode(f.bytes);
    const id = Number(varintOf(m, 1));
    return { id, base: spiritBase(id), level: spiritLevel(id), order: Number(varintOf(m, 2)) };
  });

  // Set a spirit's level; a spirit not in the save is added as the most recently collected one
  // (verified in game: 8586 added this way showed at level 5, worked in combat and survived a save/reload;
  // raising all 53 owned spirits to level 5 showed the new levels and kept the equipped spirit).
  function setSpiritLevel(archive, base, level) {
    if (!Number.isInteger(level) || level < 0 || level > SPIRIT_MAX_LEVEL) throw new Error(`spirit level must be 0..${SPIRIT_MAX_LEVEL}`);
    const owned = getSpirits(archive).find(s => s.base === base);
    const id = spiritId(base, level);
    if (owned && owned.id === id) return archive;
    let out = editAt(archive, BAG, bag => {
      const fields = decode(bag);
      if (owned) {
        const hit = fields.find(f => isRecord(BAG_SPIRIT)(f) && Number(varintOf(decode(f.bytes), 1)) === owned.id);
        hit.bytes = setVarint(hit.bytes, 1, id);
      } else {
        const order = Math.max(getCounter(archive, COUNTER_SPIRIT), ...getSpirits(archive).map(s => s.order)) + 1;
        let last = -1;
        fields.forEach((f, i) => { if (f.num <= BAG_SPIRIT) last = i; });
        const entry = encode([{ num: 1, wire: 0, value: BigInt(id) }, { num: 2, wire: 0, value: BigInt(order) }]);
        fields.splice(last + 1, 0, { num: BAG_SPIRIT, wire: 2, bytes: entry });
      }
      return encode(fields);
    });
    if (!owned) out = setCounter(out, COUNTER_SPIRIT, Math.max(...getSpirits(out).map(s => s.order)));
    if (owned) {
      out = editAt(out, LOADOUT, loadout => {
        const fields = decode(loadout);
        for (const f of fields.filter(isRecord(LOADOUT_SPIRIT))) {
          if (Number(varintOf(decode(f.bytes), 1)) === owned.id) f.bytes = setVarint(f.bytes, 1, id);
        }
        return encode(fields);
      });
    }
    return out;
  }

  // Bag field 6 holds counters the game bumps when something new is picked up: field 1 = last equipment serial
  // (equal to the highest serial in every real save), field 2 = last spirit order. New records take counter + 1.
  const BAG_COUNTERS = 6;
  const COUNTER_EQUIP = 1;
  const COUNTER_SPIRIT = 2;
  const getCounter = (archive, num) => {
    const f = decode(readAt(archive, BAG)).find(isRecord(BAG_COUNTERS));
    return f ? Number(varintOf(decode(f.bytes), num)) : 0;
  };
  const setCounter = (archive, num, value) => editAt(archive, [...BAG, BAG_COUNTERS], c => setVarint(c, num, value));

  // Raise the pickup counters to at least the highest serial / order in use. A no-op on saves written by the game;
  // it repairs saves where a record was added without bumping its counter (older editor versions adding a spirit).
  function syncCounters(archive) {
    const equip = Math.max(0, ...getEquipment(archive).map(e => e.serial));
    const spirit = Math.max(0, ...getSpirits(archive).map(s => s.order));
    let out = archive;
    if (!decode(readAt(out, BAG)).some(isRecord(BAG_COUNTERS))) return out;
    if (getCounter(out, COUNTER_EQUIP) < equip) out = setCounter(out, COUNTER_EQUIP, equip);
    if (getCounter(out, COUNTER_SPIRIT) < spirit) out = setCounter(out, COUNTER_SPIRIT, spirit);
    return out;
  }

  // Equipment (bag field 3): one record per piece, {1: equipment id, 4: serial, 5: staff data}.
  const BAG_EQUIP = 3;
  const getEquipment = archive => decode(readAt(archive, BAG)).filter(isRecord(BAG_EQUIP)).map(f => {
    const m = decode(f.bytes);
    return { id: Number(varintOf(m, 1)), serial: Number(varintOf(m, 4)) };
  });

  // Add one piece of equipment as a fresh pickup: appended after the last equipment record with the next serial.
  // Only plain records ({id, serial}, like curios) are written; staffs carry extra data and are not supported.
  // Verified in game: 16034 added this way was usable, raised Max Mana and survived a save/reload.
  function addEquipment(archive, id) {
    const serial = Math.max(getCounter(archive, COUNTER_EQUIP), ...getEquipment(archive).map(e => e.serial)) + 1;
    const out = editAt(archive, BAG, bag => {
      const fields = decode(bag);
      let last = -1;
      fields.forEach((f, i) => { if (f.num <= BAG_EQUIP) last = i; });
      const entry = encode([{ num: 1, wire: 0, value: BigInt(id) }, { num: 4, wire: 0, value: BigInt(serial) }]);
      fields.splice(last + 1, 0, { num: BAG_EQUIP, wire: 2, bytes: entry });
      return encode(fields);
    });
    return setCounter(out, COUNTER_EQUIP, serial);
  }

  // Curio slots (loadout field 10): one {1: curio id, 2: serial, 3: slot index} per slot, empty slots included.
  // The game appends a slot as the story unlocks it (the 4th came after Yin Tiger); its UI has labels for 5.
  // Verified in game: a 5th empty slot appended this way showed up, took a curio and survived a save/reload.
  const LOADOUT_CURIOS = 10;
  const CURIO_SLOT_MAX = 5;
  const curioSlotsField = archive => decode(readAt(archive, LOADOUT)).find(isRecord(LOADOUT_CURIOS));
  const getCurioSlots = archive => {
    const f = curioSlotsField(archive);
    return f ? decode(f.bytes).filter(isRecord(2)).length : 0;
  };
  // Raise the slot count to n by appending empty slots; existing slots and what they hold are kept.
  function setCurioSlots(archive, n) {
    const have = getCurioSlots(archive);
    if (!curioSlotsField(archive)) throw new Error('no curio slots in this save yet');
    if (!Number.isInteger(n) || n < have || n > CURIO_SLOT_MAX) throw new Error(`curio slots can only be raised, from ${have} up to ${CURIO_SLOT_MAX}`);
    return editAt(archive, LOADOUT, loadout => encode(decode(loadout).map(f => {
      if (!isRecord(LOADOUT_CURIOS)(f)) return f;
      const slots = decode(f.bytes);
      for (let i = have; i < n; i++) slots.push({ num: 2, wire: 2, bytes: encode([{ num: 3, wire: 0, value: BigInt(i) }]) });
      return { ...f, bytes: encode(slots) };
    })));
  }

  // What each curio slot holds: {slot, id, serial}; id and serial are 0 for an empty slot.
  const getCurioSlotItems = archive => {
    const f = curioSlotsField(archive);
    return f ? decode(f.bytes).filter(isRecord(2)).map(s => {
      const m = decode(s.bytes);
      return { slot: Number(varintOf(m, 3)), id: Number(varintOf(m, 1)), serial: Number(varintOf(m, 2)) };
    }) : [];
  };

  // Remove one piece of equipment by serial. A curio slot holding it is emptied first (only the slot index stays),
  // then its bag record is deleted.
  function removeEquipment(archive, serial) {
    const s = BigInt(serial);
    if (!getEquipment(archive).some(e => e.serial === serial)) throw new Error(`no equipment with serial ${serial}`);
    let out = archive;
    if (curioSlotsField(out)) out = editAt(out, LOADOUT, loadout => encode(decode(loadout).map(f => {
      if (!isRecord(LOADOUT_CURIOS)(f)) return f;
      return { ...f, bytes: encode(decode(f.bytes).map(slot => {
        if (!isRecord(2)(slot) || varintOf(decode(slot.bytes), 2) !== s) return slot;
        return { ...slot, bytes: encode(decode(slot.bytes).filter(x => x.num === 3)) };
      })) };
    })));
    return editAt(out, BAG, bag => encode(decode(bag).filter(f => !(isRecord(BAG_EQUIP)(f) && varintOf(decode(f.bytes), 4) === s))));
  }

  // Set how many copies of a curio the save holds. Copies are added as fresh pickups, or removed:
  // unworn copies first, newest first; a worn copy is taken out of its slot before it is deleted.
  // Verified in game: a worn Tridacna Pendant set to 0 left its slot empty, 103 Thunderflame Seals set to 4,
  // the emptied slot took another curio, and all of it survived a save/reload.
  function setCurioCount(archive, id, want) {
    const mine = getEquipment(archive).filter(e => e.id === id);
    if (want >= mine.length) {
      let out = archive;
      for (let i = mine.length; i < want; i++) out = addEquipment(out, id);
      return out;
    }
    const worn = new Set(getCurioSlotItems(archive).map(s => s.serial));
    return mine.sort((x, y) => worn.has(x.serial) - worn.has(y.serial) || y.serial - x.serial)
      .slice(0, mine.length - want).reduce((out, e) => removeEquipment(out, e.serial), archive);
  }

  // Check a curio edit: `want` maps curio id -> count. Every other piece of equipment is unchanged, each edited curio
  // has its count, old slots are unchanged unless they held a removed copy (then empty), and slots added after are empty.
  function curioEditOk(before, after, want) {
    const eqB = getEquipment(before), eqA = getEquipment(after);
    const others = eq => JSON.stringify(eq.filter(e => !want.has(e.id)));
    const left = new Set(eqA.map(e => e.serial));
    const sB = getCurioSlotItems(before), sA = getCurioSlotItems(after);
    return others(eqB) === others(eqA) && [...want].every(([id, n]) => eqA.filter(e => e.id === id).length === n) &&
      sA.length >= sB.length && sA.every((s, i) => {
        const b = sB[i];
        if (!b) return s.id === 0 && s.serial === 0;
        if (want.has(b.id) && b.serial && !left.has(b.serial)) return s.id === 0 && s.serial === 0 && s.slot === b.slot;
        return JSON.stringify(s) === JSON.stringify(b);
      });
  }

  const getEquippedSpirit = archive => {
    const f = decode(readAt(archive, LOADOUT)).find(isRecord(LOADOUT_SPIRIT));
    return f ? Number(varintOf(decode(f.bytes), 1)) : 0;
  };

  const growthOf = archive => decode(readAt(archive, GROWTH));
  const getSpark = archive => varintOf(growthOf(archive), GROWTH_SPARK);
  const getExp = archive => varintOf(growthOf(archive), GROWTH_EXP);
  const getLevel = archive => varintOf(decode(readAt(archive, BASE)), BASE_LEVEL);
  const setSpark = (archive, value) => editAt(archive, GROWTH, g => setVarint(g, GROWTH_SPARK, value));

  // Set EXP inside the current level and shift total EXP by the same delta so both stay consistent.
  // The game clamps it to (threshold - 1) on load, so the same clamp is applied here; at most one level-up follows.
  const maxExp = level => Math.max(0, expToNext(level) - 1);
  function setExp(archive, exp) {
    exp = Math.min(exp, maxExp(Number(getLevel(archive))));
    return editAt(archive, GROWTH, g => {
      const m = decode(g);
      const total = varintOf(m, GROWTH_TOTAL_EXP) - varintOf(m, GROWTH_EXP) + BigInt(exp);
      return setVarint(setVarint(g, GROWTH_EXP, exp), GROWTH_TOTAL_EXP, Number(total < 0n ? 0n : total));
    });
  }

  // Set level, reset the EXP bar to 0 and set total EXP to the start of that level.
  function setLevel(archive, level) {
    if (level < 1 || level > MAX_LEVEL) throw new Error(`level must be 1..${MAX_LEVEL}`);
    const out = editAt(archive, BASE, b => setVarint(b, BASE_LEVEL, level));
    return editAt(out, GROWTH, g => setVarint(setVarint(g, GROWTH_EXP, 0), GROWTH_TOTAL_EXP, LEVEL_START_EXP[level]));
  }

  function summary(archive) {
    const base = decode(readAt(archive, BASE));
    const nameField = first(base, 2);
    const growth = growthOf(archive);
    return {
      name: nameField ? utf8.dec.decode(nameField.bytes) : '',
      level: Number(varintOf(base, BASE_LEVEL)),
      exp: Number(varintOf(growth, GROWTH_EXP)),
      totalExp: Number(varintOf(growth, GROWTH_TOTAL_EXP)),
      will: Number(getMoney(archive, MONEY_WILL)),
      spark: Number(getSpark(archive)),
    };
  }

  return {
    MONEY_WILL, INT32_MAX, MAX_LEVEL, LEVEL_START_EXP, expToNext, maxExp, ROLE,
    decode, encode, readAt, md5Hex,
    loadSave, serializeSave, verifyChecksum, summary,
    getMoney, setMoney, getItems, setItem, getPills, setPill, getSpark, setSpark, getExp, setExp, getLevel, setLevel,
    getRelics, getTalents, setRelicNode, unlockAllRelics,
    getCounter, COUNTER_EQUIP, COUNTER_SPIRIT, getEquipment, addEquipment, CURIO_SLOT_MAX, getCurioSlots, setCurioSlots, getCurioSlotItems, removeEquipment, setCurioCount, curioEditOk,
    SPIRIT_MAX_LEVEL, getSpirits, setSpiritLevel, getEquippedSpirit, spiritId,
  };
});
