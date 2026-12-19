# Battle Wizard DM Desk

Battle Wizard DM Desk is a Windows desktop desk for Dungeons & Dragons 5th edition. It keeps your creatures, encounters, characters, and fights in one library, runs combat from those encounters, and opens a full-screen DM screen of reference panels.

The library you see in the program is the save system. A JSON export is a backup, not the only copy. The same JSON files move between the Windows app and the Chromebook web app.

## Chromebook and Chrome

The web app runs in Chrome with nothing to install first: [Battle Wizard DM Desk on GitHub Pages](https://deiongaton.github.io/battle-wizard-dm-desk/).

On a Chromebook, open that link in Chrome and use the install icon in the address bar (**Install Battle Wizard DM Desk**). It then opens in its own window, like an app. After the first visit it keeps working offline. The library and the last screen are saved in the browser with IndexedDB. **Import Library**, **Export Library**, **Import Creature**, and **Export Creature** use the same JSON as the Windows app, so a library can move from one to the other with those buttons.

The Windows installer on the [releases page](https://github.com/deiongaton/battle-wizard-dm-desk/releases) is still the desktop app. It opens maximized and keeps saving `library.json` in the Battle Wizard DM Desk app-data folder. The installed app checks GitHub Releases for a newer version and can download the Setup installer. The Portable exe downloads the new Portable file instead of replacing itself. The web app shows **Update available — Reload** when a new version is ready.

## Features

- Monster Manual–style stat blocks, with current hit points, ability scores, usage pips, and effects kept per creature in a fight
- A searchable library of stat blocks, encounters, characters, and combats, with view, edit, rename, and delete
- Duplicate for creatures. Encounters, characters, and combats are not duplicated from the library
- Import and export the whole library, or one creature at a time
- Encounter builder with XP and difficulty from the characters’ levels
- Combat tracker that waits on **Begin**, then advances with **Next** and **Previous**. Going back before the first turn returns to Begin
- Cheat Sheet beside the stat block, and a full-screen **DM Screen** you can reorder, hide, edit, and extend with your own panels
- DM Screen customizations are saved in the library and included in library export and import. The Cheat Sheet shows the same panels, order, and hidden state

## Screenshots

![Library](docs/screenshots/library.png)

![Stat block](docs/screenshots/stat-block.png)

![Encounter](docs/screenshots/encounter.png)

![Combat tracker and cheat sheet](docs/screenshots/tracker.png)

![DM Screen](docs/screenshots/dm-screen.png)

![DM Screen with a custom panel](docs/screenshots/dm-screen-custom.png)

## Download and install

Windows builds are attached to [GitHub Releases](https://github.com/deiongaton/battle-wizard-dm-desk/releases), not stored in this repository.

- `Battle-Wizard-DM-Desk-Setup-1.5.0.exe` — installer. You can choose the install folder. It adds a Start menu shortcut named Battle Wizard DM Desk.
- `Battle-Wizard-DM-Desk-Portable-1.5.0.exe` — one file you can run without installing.

The build is unsigned. Windows SmartScreen may say it prevented an unrecognized app from starting. Choose **More info**, then **Run anyway**.

A macOS package and a Linux AppImage are not part of this release. You can still run the app from source on those systems.

### Your library stays put

The first launch of this version looks for a library saved by an older name and copies it. It does not delete the old files.

| If this folder already has your library | It is copied into |
| --- | --- |
| `%APPDATA%\Battle Wizard` | `%APPDATA%\Battle Wizard DM Desk` |
| `%APPDATA%\Mythwright` | `%APPDATA%\Battle Wizard DM Desk` |

A file that is already in `Battle Wizard DM Desk` is left alone. When both older folders exist, the Battle Wizard copy is the one that is used.

| System | Library file |
| --- | --- |
| Windows | `%APPDATA%\Battle Wizard DM Desk\library.json` |
| macOS | `~/Library/Application Support/Battle Wizard DM Desk/library.json` |
| Linux | `~/.config/Battle Wizard DM Desk/library.json` |

The app always opens on the library. Resume a fight from the Combats section. **Import Library** and **Export Library** are on that screen and in the File menu. **Import Creature** and **Export Creature** sit beside New on stat blocks.

## Build from source

Requirements: Node.js 22+.

```bash
npm install
npm test
npm run dev
```

`npm run dev` opens the Electron app. `npm run typecheck` and `npm run build` check and compile it.

Windows installer and portable exe:

```bash
npm run dist:win
```

The files are written to `release/`, which is gitignored. Packaging the Windows installer from Linux needs Wine. `npm run dist:linux` builds an AppImage, and `npm run dist:mac` builds a zip when run on macOS.

## Rules text

Panel text on the DM Screen and Cheat Sheet is paraphrased from the System Reference Document 5.1 by Wizards of the Coast, available under [CC-BY-4.0](https://creativecommons.org/licenses/by/4.0/). It is not the full official rules text. See [LICENSE-SRD](LICENSE-SRD).

The **WotC** tab is every monster from that same SRD 5.1, converted at build time from the [5e-bits/5e-database](https://github.com/5e-bits/5e-database) SRD JSON (MIT for the dataset, CC-BY-4.0 for the creature text). Those stat blocks ship with the app. They are read-only, they are not saved in your library file, and they are left out of Export Library. Duplicate one, or start a new creature from it, to get an editable custom copy. Custom creatures can also keep a portrait, which is included in creature and library export files.

The first launch seeds a goblin and a mage so the tracker is usable immediately. The goblin and the mage’s prepared spells follow that SRD. The mage’s innate list, Contingency, and Arcane Pulse are sample entries so the usage boxes are visible.

## License

The application code is [MIT](LICENSE), copyright Deion. The SRD attribution above is separate from that license.
