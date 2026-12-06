# Black Myth: Wukong – Save Editor

Offline save editor for **Black Myth: Wukong**, as a browser page (GUI) and a Node.js command line tool (CLI).
The interface is available in **Tiếng Việt / English / 中文**.

> Tài liệu tiếng Việt đầy đủ: [docs/bmw-save-editor.md](docs/bmw-save-editor.md)

## Features

| Section | What you can edit |
|---|---|
| Character | Level, EXP, unspent Sparks, Will |
| Stat Pills | How many of each stat pill count as used (the game rebuilds the stats from it) |
| Relics | Turn any relic upgrade on or off, or unlock all 18 at once (normally one per playthrough) |
| Spirits | Set any spirit's level 0–5, add spirits you have not collected |
| Curios | Set how many of each curio you own: add copies (worn together, they stack) or remove them (0 takes it off its slot first); raise curio slots up to 5 |
| Items | Change item counts; add missing Materials, Ingredients, Seeds and Soaks |

Every feature was tested in game on a real save. Before writing, the editor reads the new file back and checks
the values, the checksum and that nothing else changed; if a check fails, nothing is written.

## Usage

**Quit the game completely first**, or it overwrites the save when it exits.
The save is at `…\BlackMythWukong\b1\Saved\SaveGames\<SteamID>\ArchiveSaveFile.N.sav`.

### GUI

Open `bmw-save-editor.html` in Chrome or Edge (or the single-file build from the Releases / Nexus Mods page),
click **Open save file** and pick your save. Edit in the tabs, then **Save to file**: the original file is first
downloaded to your Downloads folder as a backup. Other browsers can use **Download edited file** and copy it over
the save. Everything runs locally; no data leaves your computer.

### CLI

Requires Node.js. Each change writes a `<save>.bak-<time>` backup next to the save and refuses to run while
the game is open.

```sh
node bmw-save-editor.js --help                 # all commands
node bmw-save-editor.js show --file <save.sav>
node bmw-save-editor.js unlock-relics --file <save.sav>
node bmw-save-editor.js max-spirits --file <save.sav>
node bmw-save-editor.js add-curio all --file <save.sav>
```

## Building

```sh
node tools/build-standalone.js   # release/bmw-save-editor.html: the GUI as one file, scripts and image inlined
```

The name tables are generated from the game files; see [docs/bmw-save-editor.md](docs/bmw-save-editor.md) for
`tools/build-item-names.js` (English/Vietnamese) and `tools/build-zh-names.js` (Chinese).

## Files

| File | Role |
|---|---|
| `bmw-save-editor.html` | GUI |
| `bmw-save-editor.js` | CLI |
| `bmw-save-core.js` | Save format: decryption, checksum, fields |
| `bmw-item-catalog.js`, `bmw-item-names.js`, `bmw-names-zh.js` | Item, relic, spirit and curio names |
| `tools/` | Name table generators and the single-file build |

## Credits

- Game text and artwork: Game Science. English and Chinese names come from the game's own data.
- Vietnamese names: the Canh Cut Team translation.
- Community data used for categories: [heishenhua_jiebao](https://github.com/STDquantum/heishenhua_jiebao),
  [Black-Myth-Wukong-Item-Id-List](https://github.com/MSCMonster/Black-Myth-Wukong-Item-Id-List).

## License

Source code: [MIT](LICENSE). Game names, text and artwork are not covered; they belong to their owners.
