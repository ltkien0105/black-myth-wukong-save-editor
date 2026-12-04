#!/usr/bin/env node
// Build an English - Vietnamese reference of Black Myth: Wukong names (items, equipment, spells, characters...).
// Vietnamese comes from the Canh Cut Team mod pak, which replaces Localization/Game/en/Game.locres; the same pak
// still holds the original French table. English comes from the original en Game.locres when given with --en
// (e.g. exported with FModel while the mod is disabled); otherwise only the item catalog's English names are used.
//
// --en may be repeated (e.g. the base table and a patch/DLC table); later files add to and override earlier ones.
//
//   node tools/build-term-reference.js [--pak <CanhcutTeam_P.pak>] [--en <en Game.locres>]... [--out <file.csv>]
'use strict';
const fs = require('fs');
const path = require('path');
const { openPak, parseLocres } = require('./bmw-locres.js');
const catalog = require('../bmw-item-catalog.js');

const DEFAULT_PAK = 'E:/Games/Steam/steamapps/common/BlackMythWukong/b1/Content/Paks/~mods/CanhcutTeam_P.pak';
const DEFAULT_OUT = path.join(__dirname, '..', 'reference', 'bmw-terms-en-vi.csv');

// Name fields worth looking up on a wiki, with a Vietnamese group label. The field is a regular expression.
const GROUPS = [
  ['ItemDesc', 'Name', 'Vật phẩm'],
  ['ItemDesc', 'TypeName', 'Loại vật phẩm'],
  ['EquipDesc', 'EquipName', 'Trang bị'],
  ['FUStSuitDesc', 'SuitName', 'Bộ trang bị'],
  ['SoulSkillDesc', 'SkillName', 'Kỹ năng / Tinh Phách'],
  ['FUStTalentDisplayDesc', 'DisplayCfg__\\d+\\.Name', 'Thiên phú'],
  ['CardDesc', 'UnitName', 'Ảnh Thần Đồ (nhân vật, boss)'],
  ['UnitBattleInfoExtendDesc', 'UnitName', 'Kẻ địch'],
  ['SceneMonsterNameplateDesc', 'Name', 'Tên hiển thị kẻ địch'],
  ['ChapterDesc', 'Chapter(Pre)?Name', 'Chương'],
  ['LevelDesc', '(Name|RebirthGroupName)', 'Màn chơi'],
  ['MapAtlasConfigDesc', 'AtlasName', 'Bản đồ'],
  ['FUStRebirthAreaDesc', 'Name', 'Khu vực'],
  ['FUStRebirthPointDesc', 'Name', 'Điểm dâng hương'],
  ['MeditationPointDesc', 'Name', 'Điểm thiền định'],
  ['AchievementDesc', 'Name', 'Thành tựu'],
  ['BossRushDebuffDesc', 'DebuffName', 'Hiệu ứng Boss Rush'],
  ['SoundTrackDesc', 'Name', 'Nhạc nền'],
];

function arg(name, fallback) {
  const i = process.argv.indexOf(name);
  return i >= 0 ? process.argv[i + 1] : fallback;
}

const csvCell = v => (/[",\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v);
const clean = v => (v || '').replace(/<[^>]*>/g, '').replace(/\s+/g, ' ').trim();

function main() {
  const pak = openPak(arg('--pak', DEFAULT_PAK));
  const vi = parseLocres(pak.read('b1/Content/Localization/Game/en/Game.locres'));
  const fr = parseLocres(pak.read('b1/Content/Localization/Game/fr/Game.locres'));
  const enFiles = process.argv.flatMap((a, i) => (a === '--en' ? [process.argv[i + 1]] : []));
  const en = {};
  for (const file of enFiles) {
    const table = parseLocres(fs.readFileSync(file));
    let added = 0, changed = 0;
    for (const [k, v] of Object.entries(table)) {
      if (!(k in en)) added++; else if (en[k] !== v) changed++;
      en[k] = v;
    }
    console.log(`${file}: ${Object.keys(table).length} entries, ${added} new, ${changed} overriding`);
  }
  const enFile = enFiles.length > 0;
  const out = arg('--out', DEFAULT_OUT);

  const rows = [];
  for (const [table, field, label] of GROUPS) {
    const re = new RegExp(`^StringKVMapDesc\\|${table}\\.(\\d+)\\.${field}$`);
    const seen = new Set();
    for (const key of Object.keys(vi)) {
      const m = key.match(re);
      if (!m) continue;
      const id = Number(m[1]);
      const viName = clean(vi[key]);
      const enName = clean(en[key]) || (table === 'ItemDesc' && catalog.ITEMS[id] ? catalog.ITEMS[id][0] : '');
      const dedupe = `${enName}|${viName}`;
      if (!viName || seen.has(dedupe)) continue; // equipment and spells repeat the same name under several IDs
      seen.add(dedupe);
      rows.push([label, id, enName, viName, clean(fr[key])]);
    }
  }
  // Formulas have no name of their own in the game text; take them from the item catalog.
  for (const id of Object.keys(catalog.ITEMS)) {
    const i = catalog.info(Number(id));
    if (i.category === 'Formulas' && i.vi) rows.push(['Công thức', i.id, i.name, i.vi, '']);
  }
  const order = label => (label === 'Công thức' ? 0.5 : GROUPS.findIndex(g => g[2] === label));
  rows.sort((a, b) => order(a[0]) - order(b[0]) || a[1] - b[1]);

  const header = ['Nhóm', 'ID', 'Tiếng Anh', 'Tiếng Việt', 'Tiếng Pháp (gốc)'];
  const csv = [header, ...rows].map(r => r.map(c => csvCell(String(c))).join(',')).join('\r\n');
  fs.mkdirSync(path.dirname(out), { recursive: true });
  fs.writeFileSync(out, '\ufeff' + csv + '\r\n'); // BOM so Excel opens it as UTF-8
  const withEn = rows.filter(r => r[2]).length;
  console.log(`Wrote ${rows.length} rows to ${out} (${withEn} with English${enFile ? '' : '; pass --en for the rest'})`);
}

main();
