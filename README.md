# Battle Wizard

A desktop desk for Dungeons & Dragons 5th edition. Create Monster Manual–style stat blocks, keep a library of characters and encounters, and run combat with per-creature hit points, limited uses, and spell slots.

Battle Wizard is an Electron app. The library you see in the program is the save system. A JSON export is only a backup.

## Download

Windows builds are in the `release` folder of this repository:

- `release/Battle-Wizard-Setup-1.2.0.exe` — installer
- `release/Battle-Wizard-Portable-1.2.0.exe` — portable executable, no install step

The build is unsigned, so Windows SmartScreen may ask you to choose **More info → Run anyway**.

`npm run dist:linux` produces `release/Battle-Wizard-1.0.0-linux.AppImage`. That file is over this git host's 100 MB file limit, so it is not stored in the repository. A macOS package was not produced from this Linux build machine. If a library was saved by the earlier Mythwright name, the first launch copies `library.json` and `session.json` into the Battle Wizard folder.

## Run from source

Requirements: Node.js 22+.

```bash
npm install
npm run dev
```

Checks:

```bash
npm test
npm run typecheck
npm run build
```

## Package

```bash
npm run dist:win     # Windows installer and portable exe
npm run dist:linux   # AppImage
```

Windows packaging from Linux uses Wine for the installer.

## Where your library is stored

The in-app Library (stat blocks, encounters, characters, and combats) is written to a file in the OS app-data folder. It survives restarts and app updates.

| System | Folder |
| --- | --- |
| Windows | `%APPDATA%\Battle Wizard\library.json` |
| macOS | `~/Library/Application Support/Battle Wizard/library.json` |
| Linux | `~/.config/Battle Wizard/library.json` |

A combat in progress is one of the saved combats. The app always opens on the library; resume a fight from the Combats section. **Import Library** and **Export Library** are on that screen and in the File menu. **Import Creature** and **Export Creature** sit beside New on stat blocks. The DM Screen is stored in the same library file, so a library export includes it. Import can replace the library or merge by id.

## What’s included

The first launch seeds a goblin, a mage (spell slots, innate castings, a 1/day trait, and a recharge action), two characters, two encounters, and a sample combat so the tracker is usable immediately. The goblin and the mage’s prepared spells follow the 5e Systems Reference Document. The mage’s innate list, Contingency, and Arcane Pulse are sample entries so the usage boxes are visible.

Screenshots of the running app are in `docs/screenshots`.
