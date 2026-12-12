# Polaris Explorer

A folder browser mod for [Herdr](https://herdr.dev). Drag files into an agent's chat, copy and paste files, rename, move to the Trash, and search names below the folder. The full description, what it does, and what it touches are in [RECIPE.md](RECIPE.md).

![Polaris Explorer](preview.png)

## Install

Copy this folder to Herdr's mods folder, then restart or reopen the Explorer panel:

```sh
mkdir -p ~/.config/herdr-app/mods/explorer
rsync -a --exclude tests --exclude .git --exclude docs --exclude LICENSE --exclude package.json --exclude README.md --exclude RECIPE.md --exclude preview.png ./ ~/.config/herdr-app/mods/explorer/
```

Open it from the command palette: **Explorer**.

## Requirements

- macOS only. Listing uses BSD `stat -f`, and copy, paste, and Move to Trash use `osascript`, so the mod does not run on other systems.
- Node.js 18 or newer, to run the tests.

## Tests

```sh
npm test
```

The tests cover the listing, search, selection, and menu rules. They run without Herdr.

## Licence

MIT. See [LICENSE](LICENSE). The file and folder icons in `icons/` are Polaris icons, made for this project and released under the same MIT licence. The chevron in `icons/chevron-right.svg` and the mod icon `icon.svg` are from [Lucide](https://lucide.dev) (ISC), with Feather notices in `icons/LICENSE-lucide.txt`.
