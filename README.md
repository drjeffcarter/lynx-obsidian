# Vellum

A calm, lean two-pane navigator for Obsidian—inspired by Bear Notes, Apple Notes, and Craft. Customized fork of [Lynx](https://github.com/wockerwalker/lynx-obsidian) by Alex Walker (MIT License).

## Highlights

- **Starred & Recent sections**: Collapsible **Starred** (drag to rearrange) and **Recent** (last 5 opened notes) sections directly below Search. Star/unstar notes via context menus, drag-and-drop onto Starred, or the **Vellum: Toggle star on active file** command.
- **Manual folder sorting**: Drag and drop folders to reorder them among siblings (plus **Move up** / **Move down** and **Reset folder order** in the folder menu).
- **Draggable pinned notes**: Pin notes to the top of any list and drag to rearrange them in your preferred order.
- **Date grouping headers**: Automatically groups notes under **Pinned**, **Today**, **Yesterday**, **Previous 7 Days**, **Previous 30 Days**, **Month**, and **Year** when sorted by Modified or Created date (toggleable under **Settings → Vellum → Notes List**).
- **Editor header**: Shows a star icon in front of `+ Add tag` when the active note is starred, along with subtle tags, links/backlinks, and properties controls.
- **Multi-tag bulk delete**: Use `Cmd/Ctrl`-click or `Shift`-click to select multiple tags in the Tags tree, then right-click to delete them together.
- **Clean two-pane styling**: Notes list matches your editor background color (`--background-primary`) with Comfortable, Cozy, and Compact densities.

## Local Installation

Clone this repository into your vault's plugins folder as `vellum`:

```bash
git clone https://github.com/drjeffcarter/lynx-obsidian.git "/path/to/your/vault/.obsidian/plugins/vellum"
```

Then open **Settings → Community plugins**, reload plugins, and enable **Vellum**.

## Development

Vellum has no build step—Obsidian loads `main.js`, `manifest.json`, and `styles.css` directly.

```bash
npm install
npm run check
```
