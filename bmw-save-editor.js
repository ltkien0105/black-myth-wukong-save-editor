#!/usr/bin/env node
// Black Myth: Wukong offline save editor, command-line front end. Format logic lives in bmw-save-core.js.
// Run only while the game is closed. A timestamped backup is written before every change.

'use strict';
const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');
const core = require('./bmw-save-core.js');
const catalog = require('./bmw-item-catalog.js');

const DEFAULT_SAVE_ROOT = 'E:/Games/Steam/steamapps/common/BlackMythWukong/b1/Saved/SaveGames';

function findDefaultSave() {
  if (!fs.existsSync(DEFAULT_SAVE_ROOT)) return null;
  for (const dir of fs.readdirSync(DEFAULT_SAVE_ROOT)) {
    const full = path.join(DEFAULT_SAVE_ROOT, dir);
    if (!fs.statSync(full).isDirectory()) continue;
    const saves = fs.readdirSync(full).filter(f => /^ArchiveSaveFile\.\d+\.sav$/.test(f));
    if (saves.length) return path.join(full, saves.sort()[0]);
  }
  return null;
}

function gameIsRunning() {
  try {
    return /b1-Win64-Shipping\.exe|b1\.exe/i.test(execSync('tasklist /FO CSV /NH', { encoding: 'utf8' }));
  } catch { return false; }
}

function parseAmount(text, label) {
  if (!/^\d+$/.test(text || '')) throw new Error(`${label} must be a non-negative integer`);
  const n = Number(text);
  if (n > core.INT32_MAX) throw new Error(`${label} must be <= ${core.INT32_MAX}`);
  return n;
}

function usage() {
  console.log(`Black Myth: Wukong save editor (close the game first)

Usage:
  node bmw-save-editor.js show [--file <save.sav>]
  node bmw-save-editor.js set-will <amount> [--file <save.sav>]
  node bmw-save-editor.js set-spark <amount> [--file <save.sav>]   unspent Spark
  node bmw-save-editor.js set-exp <exp> [--file <save.sav>]       EXP inside the current level (total EXP follows)
  node bmw-save-editor.js set-level <level> [--add-spark] [--file <save.sav>]
                                   level 1..342; resets the EXP bar to 0 and sets total EXP to match;
                                   --add-spark adds 1 Spark per level gained
  node bmw-save-editor.js items [--file <save.sav>]           list inventory items, plus missing ones that can be added
  node bmw-save-editor.js set-item <id> <qty> [--file <save.sav>]
                                   change an item's quantity; an item not in the save can be added only
                                   if it is a material, ingredient, seed or soak (listed by "items"),
                                   up to ${catalog.ADD_MAX}.
                                   Formulas cannot be edited.
                                   For medicines <qty> is the carried count; the game does not cap it
  node bmw-save-editor.js pills [--file <save.sav>]           list stat pills used and the stat each raises
  node bmw-save-editor.js set-pill <id> <count> [--file <save.sav>]
                                   change how many of a stat pill count as used; the game rebuilds the
                                   stat from it (amount per pill shown by "pills"; no cap).
                                   Only pills already in the save can be changed
  node bmw-save-editor.js relics [--file <save.sav>]          list relic slots and which upgrade nodes are unlocked
  node bmw-save-editor.js set-relic <node id> <on|off> [--file <save.sav>]
                                   turn one relic upgrade node on or off (ids from "relics", e.g. 200303).
                                   Turning off gives no relic point back
  node bmw-save-editor.js unlock-relics [--file <save.sav>]   unlock all 3 upgrade nodes of every relic in the save
                                   (normally one per playthrough). Relics not found yet have no slot and
                                   are skipped; an unspent relic point is used up
  node bmw-save-editor.js spirits [--file <save.sav>]         list spirits with their level (0..5), plus ones not collected
  node bmw-save-editor.js set-spirit <id> <level> [--file <save.sav>]
                                   set a spirit's level 0..5 (<id> = any id of that spirit, e.g. 8022);
                                   a spirit not collected yet is added at that level
  node bmw-save-editor.js max-spirits [--file <save.sav>]     raise every collected spirit to level 5
  node bmw-save-editor.js curios [--file <save.sav>]          list curios (owned count, or not collected)
  node bmw-save-editor.js add-curio <id>... | all [--file <save.sav>]
                                   add curios as new pickups: missing ones, or another copy of one you own
                                   (repeat an id for several copies; "all" = every missing one)
  node bmw-save-editor.js set-curio <id> <count> [--file <save.sav>]
                                   set how many of a curio you own: copies are added, or removed (unworn ones
                                   first, newest first; a worn copy is taken out of its slot before it is deleted)
  node bmw-save-editor.js set-curio-slots <n> [--file <save.sav>]
                                   raise the number of curio slots, up to 5 (new slots are empty)
  node bmw-save-editor.js set-money <type> <amount> [--file <save.sav>]
  node bmw-save-editor.js dump-role [--file <save.sav>]     raw role section, for research

Default file: first ArchiveSaveFile.N.sav under ${DEFAULT_SAVE_ROOT}
A backup "<file>.bak-<timestamp>" is written before any change.`);
}

function main(argv) {
  const args = [...argv];
  let file = null;
  const fi = args.indexOf('--file');
  if (fi >= 0) { file = args[fi + 1]; args.splice(fi, 2); }
  const ai = args.indexOf('--add-spark');
  const addSpark = ai >= 0;
  if (addSpark) args.splice(ai, 1);
  const [cmd, ...rest] = args;
  if (!cmd || cmd === '--help' || cmd === '-h') { usage(); return 0; }

  file = file || findDefaultSave();
  if (!file || !fs.existsSync(file)) throw new Error('save file not found; pass --file <path>');
  const save = core.loadSave(fs.readFileSync(file));

  if (cmd === 'show') {
    const s = core.summary(save.archive);
    console.log(`File : ${file}\nName : ${s.name}\nLevel: ${s.level}  (EXP ${s.exp}/${core.expToNext(s.level) || 'max'}, total ${s.totalExp})\nWill : ${s.will}\nSpark: ${s.spark}`);
    console.log(`Checksum: ${core.verifyChecksum(save) ? 'OK' : 'INVALID (game will reject this save)'}`);
    return 0;
  }
  if (cmd === 'items') {
    const items = core.getItems(save.archive);
    const byCat = {};
    for (const it of items) {
      const i = catalog.info(it.id);
      (byCat[i.category] ||= []).push(`  ${String(it.id).padStart(5)}  ${String(it.qty).padStart(6)}  ${i.name}${i.vi ? ` - ${i.vi}` : ''}${i.zh ? ` (${i.zh})` : ''}`);
    }
    for (const cat of [...catalog.CATEGORIES, 'Unknown']) if (byCat[cat]) console.log(`${cat}:\n${byCat[cat].join('\n')}`);
    const missing = catalog.ADDABLE_ITEMS.filter(id => !items.some(it => it.id === id));
    if (missing.length) console.log(`Not in the save, addable with set-item (up to ${catalog.ADD_MAX}):\n${missing.map(id => `  ${String(id).padStart(5)}  ${catalog.info(id).name} - ${catalog.info(id).vi}  [${catalog.info(id).category}]`).join('\n')}`);
    return 0;
  }
  if (cmd === 'pills') {
    for (const p of core.getPills(save.archive)) {
      const i = catalog.info(p.id), [en = '?', vi = '?', per = null] = catalog.STAT_PILLS[p.id] || [];
      const amount = per === null ? '' : ` +${per} each, total +${per * p.qty}`;
      console.log(`  ${String(p.id).padStart(5)}  ${String(p.qty).padStart(6)}  ${i.name} - ${i.vi}  [${en} / ${vi}${amount}]`);
    }
    return 0;
  }
  if (cmd === 'relics') {
    const relics = core.getRelics(save.archive);
    if (!relics.length) console.log('No relic found yet.');
    for (const r of relics) {
      const i = catalog.info(r.id), done = r.nodes.filter(n => n.unlocked).length;
      console.log(`  ${r.id}  ${done}/${r.nodes.length}  ${i.name} - ${i.vi}${r.point ? `  (${r.point} unspent point)` : ''}`);
      for (const n of r.nodes) {
        const [en = `Node ${n.id}`, vi = ''] = catalog.RELIC_NODES[n.id] || [];
        console.log(`      [${n.unlocked ? 'x' : ' '}] ${n.id}  ${en}${vi ? ` - ${vi}` : ''}`);
      }
    }
    return 0;
  }
  if (cmd === 'spirits') {
    const owned = core.getSpirits(save.archive), equipped = core.getEquippedSpirit(save.archive);
    for (const base of Object.keys(catalog.SPIRITS)) {
      const s = owned.find(x => x.base === Number(base));
      const lv = s ? `lv ${s.level}/${core.SPIRIT_MAX_LEVEL}` : 'not collected';
      console.log(`  ${base}  ${lv.padEnd(13)} ${catalog.spiritLabel(base, 'en')} | ${catalog.spiritLabel(base, 'vi')}${s && s.id === equipped ? '  (equipped)' : ''}`);
    }
    return 0;
  }
  if (cmd === 'curios') {
    console.log(`Curio slots: ${core.getCurioSlots(save.archive)} / ${core.CURIO_SLOT_MAX}`);
    const owned = core.getEquipment(save.archive);
    for (const [id, [en, vi]] of Object.entries(catalog.CURIOS)) {
      const n = owned.filter(e => e.id === Number(id)).length;
      console.log(`  ${id}  ${(n ? `owned x${n}` : 'not collected').padEnd(13)} ${en} - ${vi}`);
    }
    return 0;
  }
  if (cmd === 'dump-role') {
    for (const f of core.decode(core.readAt(save.archive, core.ROLE)))
      console.log(f.num, f.wire === 0 ? `= ${f.value}` : `<${f.bytes.length} bytes>`);
    return 0;
  }

  let label, apply, read, target, extraCheck = () => true;
  if (cmd === 'set-will' || cmd === 'set-money') {
    const type = cmd === 'set-will' ? core.MONEY_WILL : parseAmount(rest[0], 'type');
    const amount = parseAmount(cmd === 'set-will' ? rest[0] : rest[1], 'amount');
    label = type === core.MONEY_WILL ? 'Will ' : `Money type ${type}`;
    apply = a => core.setMoney(a, type, amount);
    read = a => Number(core.getMoney(a, type));
    target = amount;
  } else if (cmd === 'set-item') {
    const id = parseAmount(rest[0], 'item id');
    const qty = parseAmount(rest[1], 'quantity');
    // A formula is learned once and never consumed; its count is not worth changing.
    if (catalog.info(id).category === 'Formulas') throw new Error(`item ${id} is a formula; formulas cannot be edited`);
    const qtyOf = a => { const it = core.getItems(a).find(x => x.id === id); return it ? it.qty : null; };
    if (qtyOf(save.archive) === null) {
      if (!catalog.ADDABLE_ITEMS.includes(id)) throw new Error(`item ${id} is not in the save; only materials, ingredients, seeds and soaks can be added (see "items")`);
      if (qty < 1 || qty > catalog.ADD_MAX) throw new Error(`a new item needs a quantity of 1..${catalog.ADD_MAX}`);
    }
    label = catalog.info(id).name;
    apply = a => core.setItem(a, id, qty);
    read = a => qtyOf(a) ?? 0;
    target = qty;
    const others = a => JSON.stringify(core.getItems(a).filter(x => x.id !== id));
    const before = others(save.archive);
    extraCheck = a => others(a) === before;
  } else if (cmd === 'set-pill') {
    const id = parseAmount(rest[0], 'pill id');
    const qty = parseAmount(rest[1], 'count');
    const qtyOf = a => { const p = core.getPills(a).find(x => x.id === id); return p ? p.qty : null; };
    if (qtyOf(save.archive) === null) throw new Error(`stat pill ${id} is not in the save; only pills already used can be changed`);
    label = `${catalog.info(id).name} (used)`;
    apply = a => core.setPill(a, id, qty);
    read = qtyOf;
    target = qty;
    const others = a => JSON.stringify([core.getPills(a).filter(x => x.id !== id), core.getItems(a)]);
    const before = others(save.archive);
    extraCheck = a => others(a) === before;
  } else if (cmd === 'set-spark') {
    const amount = parseAmount(rest[0], 'amount');
    label = 'Spark';
    apply = a => core.setSpark(a, amount);
    read = a => Number(core.getSpark(a));
    target = amount;
  } else if (cmd === 'set-exp') {
    let exp = parseAmount(rest[0], 'exp');
    const cap = core.maxExp(Number(core.getLevel(save.archive)));
    if (exp > cap) { console.warn(`Note: the game caps EXP at ${cap} for this level; using ${cap}.`); exp = cap; }
    label = 'EXP  ';
    apply = a => core.setExp(a, exp);
    read = a => Number(core.getExp(a));
    target = exp;
  } else if (cmd === 'set-level') {
    const level = parseAmount(rest[0], 'level');
    if (level < 1 || level > core.MAX_LEVEL) throw new Error(`level must be 1..${core.MAX_LEVEL}`);
    // --add-spark grants 1 Spark per level gained, like a real level-up; lowering the level leaves Spark alone.
    const gained = Math.max(0, level - Number(core.getLevel(save.archive)));
    const spark = Number(core.getSpark(save.archive)) + (addSpark ? gained : 0);
    if (addSpark) console.log(`Spark: ${core.getSpark(save.archive)} -> ${spark} (+${gained})`);
    label = 'Level';
    apply = a => (addSpark ? core.setSpark(core.setLevel(a, level), spark) : core.setLevel(a, level));
    read = a => Number(core.getLevel(a));
    target = level;
    if (addSpark) extraCheck = a => Number(core.getSpark(a)) === spark;
  } else if (cmd === 'set-relic') {
    const nodeId = parseAmount(rest[0], 'node id');
    if (!['on', 'off'].includes(rest[1])) throw new Error('state must be "on" or "off"');
    const on = rest[1] === 'on';
    const nodeOf = a => core.getRelics(a).flatMap(r => r.nodes).find(n => n.id === nodeId);
    if (!nodeOf(save.archive)) throw new Error(`relic node ${nodeId} is not in the save; see "relics"`);
    const [en = `Node ${nodeId}`] = catalog.RELIC_NODES[nodeId] || [];
    label = `${en} (${nodeId})`;
    apply = a => core.setRelicNode(a, nodeId, on);
    read = a => (nodeOf(a).unlocked ? 'on' : 'off');
    target = rest[1];
    // The talent entry must follow the node, and nothing outside this node may change.
    const others = a => JSON.stringify([core.summary(a), core.getItems(a), core.getPills(a), core.getSpirits(a),
      core.getRelics(a).map(r => r.nodes.filter(n => n.id !== nodeId)), core.getTalents(a).filter(t => t.id !== nodeId)]);
    const before = others(save.archive);
    extraCheck = a => others(a) === before && core.getTalents(a).some(t => t.id === nodeId) === on;
  } else if (cmd === 'unlock-relics') {
    const relics = core.getRelics(save.archive);
    if (!relics.length) throw new Error('no relic found in this save yet');
    const unlocked = a => core.getRelics(a).reduce((n, r) => n + r.nodes.filter(x => x.unlocked).length, 0);
    const nodeIds = relics.flatMap(r => r.nodes.map(n => n.id));
    label = 'Relic nodes unlocked';
    apply = core.unlockAllRelics;
    read = unlocked;
    target = nodeIds.length;
    // Every node must also be a level-1 talent, and nothing outside the relics may change.
    const rest = a => JSON.stringify([core.summary(a), core.getItems(a), core.getPills(a),
      core.getTalents(a).filter(t => !nodeIds.includes(t.id))]);
    const before = rest(save.archive);
    extraCheck = a => rest(a) === before && nodeIds.every(id => core.getTalents(a).some(t => t.id === id && t.level === 1));
  } else if (cmd === 'add-curio') {
    const has = (a, id) => core.getEquipment(a).some(e => e.id === id);
    const ids = rest[0] === 'all'
      ? Object.keys(catalog.CURIOS).map(Number).filter(id => !has(save.archive, id))
      : rest.map(r => parseAmount(r, 'curio id'));
    if (!ids.length) throw new Error(rest[0] === 'all' ? 'every curio is already in the save' : 'give at least one curio id');
    for (const id of ids) if (!catalog.CURIOS[id]) throw new Error(`${id} is not a curio; see "curios"`);
    const before = core.getEquipment(save.archive);
    const count = (a, id) => core.getEquipment(a).filter(e => e.id === id).length;
    for (const id of ids) console.log(`Adding ${id}  ${catalog.CURIOS[id][0]} - ${catalog.CURIOS[id][1]} (owned x${count(save.archive, id)})`);
    label = 'Curio records added';
    apply = a => ids.reduce(core.addEquipment, a);
    read = a => core.getEquipment(a).length - before.length;
    target = ids.length;
    // One new record per id, each with the next serial; everything else unchanged.
    const rest_ = a => JSON.stringify([core.summary(a), core.getItems(a), core.getPills(a), core.getRelics(a), core.getSpirits(a)]);
    const beforeRest = rest_(save.archive);
    extraCheck = a => {
      const eq = core.getEquipment(a), added = eq.slice(before.length);
      return JSON.stringify(eq.slice(0, before.length)) === JSON.stringify(before) &&
        JSON.stringify(added.map(e => e.id)) === JSON.stringify(ids) &&
        added.every((e, i) => e.serial === core.getCounter(a, core.COUNTER_EQUIP) - ids.length + 1 + i) && rest_(a) === beforeRest;
    };
  } else if (cmd === 'set-curio') {
    const id = parseAmount(rest[0], 'curio id'), want = parseAmount(rest[1], 'count');
    if (!catalog.CURIOS[id]) throw new Error(`${id} is not a curio; see "curios"`);
    const count = a => core.getEquipment(a).filter(e => e.id === id).length;
    const have = count(save.archive);
    if (want === have) throw new Error(`already ${have}`);
    console.log(`${catalog.CURIOS[id][0]} - ${catalog.CURIOS[id][1]}: ${have} -> ${want}`);
    label = `${catalog.CURIOS[id][0]} owned`;
    apply = a => core.setCurioCount(a, id, want);
    read = count;
    target = want;
    // Only this curio's copies change (and slots that held a removed copy); nothing else in the save may change.
    const rest_ = a => JSON.stringify([core.summary(a), core.getItems(a), core.getPills(a), core.getRelics(a), core.getSpirits(a)]);
    const before = rest_(save.archive), origArchive = save.archive;
    extraCheck = a => rest_(a) === before && core.curioEditOk(origArchive, a, new Map([[id, want]]));
  } else if (cmd === 'set-curio-slots') {
    const n = parseAmount(rest[0], 'slot count');
    label = 'Curio slots';
    apply = a => core.setCurioSlots(a, n);
    read = core.getCurioSlots;
    target = n;
    // Only empty slots are appended; equipment and everything else stay the same.
    const rest_ = a => JSON.stringify([core.summary(a), core.getItems(a), core.getPills(a), core.getRelics(a), core.getSpirits(a), core.getEquipment(a)]);
    const before = rest_(save.archive);
    extraCheck = a => rest_(a) === before;
  } else if (cmd === 'set-spirit' || cmd === 'max-spirits') {
    const owned = core.getSpirits(save.archive);
    const levels = a => JSON.stringify(core.getSpirits(a).map(s => [s.base, s.level, s.order]));
    let want;
    if (cmd === 'set-spirit') {
      const id = parseAmount(rest[0], 'spirit id'), level = parseAmount(rest[1], 'level');
      const base = 8000 + (id % 100);
      if (!catalog.SPIRITS[base]) throw new Error(`${id} is not a spirit id; see "spirits"`);
      if (level > core.SPIRIT_MAX_LEVEL) throw new Error(`level must be 0..${core.SPIRIT_MAX_LEVEL}`);
      label = `${catalog.spiritLabel(base, 'en')} level`;
      apply = a => core.setSpiritLevel(a, base, level);
      read = a => { const s = core.getSpirits(a).find(x => x.base === base); return s ? s.level : 'not collected'; };
      target = level;
      want = owned.map(s => [s.base, s.base === base ? level : s.level, s.order]);
      if (!owned.some(s => s.base === base)) want.push([base, level, Math.max(0, ...owned.map(s => s.order)) + 1]);
    } else {
      if (!owned.length) throw new Error('no spirit collected yet');
      label = 'Spirits at max level';
      apply = a => owned.reduce((x, s) => core.setSpiritLevel(x, s.base, core.SPIRIT_MAX_LEVEL), a);
      read = a => core.getSpirits(a).filter(s => s.level === core.SPIRIT_MAX_LEVEL).length;
      target = owned.length;
      want = owned.map(s => [s.base, core.SPIRIT_MAX_LEVEL, s.order]);
    }
    // The equipped spirit must follow its new id, and nothing else in the save may change.
    const equippedBase = core.getEquippedSpirit(save.archive) % 100;
    const rest_ = a => JSON.stringify([core.summary(a), core.getItems(a), core.getPills(a), core.getRelics(a)]);
    const before = rest_(save.archive);
    extraCheck = a => levels(a) === JSON.stringify(want) && rest_(a) === before &&
      (!equippedBase || core.getSpirits(a).some(s => s.id === core.getEquippedSpirit(a) && s.base % 100 === equippedBase));
  } else { usage(); return 2; }

  if (gameIsRunning()) throw new Error('the game is running; close it first or it will overwrite the save');

  const beforeValue = read(save.archive);
  save.archive = apply(save.archive);
  const out = core.serializeSave(save);

  // Verify the rewritten file before touching disk.
  const check = core.loadSave(out);
  if (read(check.archive) !== target || !extraCheck(check.archive) || !core.verifyChecksum(check))
    throw new Error('verification failed; nothing written');

  const stamp = new Date().toISOString().replace(/[:.]/g, '-');
  const backup = `${file}.bak-${stamp}`;
  fs.copyFileSync(file, backup);
  fs.writeFileSync(file, out);
  console.log(`Backup: ${backup}`);
  console.log(`${label}: ${beforeValue} -> ${read(check.archive)}`);
  return 0;
}

if (require.main === module) {
  try { process.exitCode = main(process.argv.slice(2)); }
  catch (e) { console.error(`Error: ${e.message}`); process.exitCode = 1; }
}
