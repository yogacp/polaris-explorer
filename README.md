# Polaris Explorer

A folder browser mod for [Herdr](https://herdr.dev). Drag files into an agent's chat, copy and paste files, rename, move to the Trash, and search names below the folder. The full description, what it does, and what it touches are in [RECIPE.md](RECIPE.md).

![Polaris Explorer](preview.png)

## Install

Copy this folder to Herdr's mods folder, then restart or reopen the Explorer panel:

```sh
mkdir -p ~/.config/herdr-app/mods/explorer
rsync -a --exclude .DS_Store --exclude tests --exclude .git --exclude docs --exclude LICENSE --exclude package.json --exclude README.md --exclude RECIPE.md --exclude CONTRIBUTING.md --exclude SECURITY.md --exclude CODE_OF_CONDUCT.md --exclude preview.png ./ ~/.config/herdr-app/mods/explorer/
```

Open it from the command palette: **Explorer**.

## Contributing and security

- [CONTRIBUTING.md](CONTRIBUTING.md): setup, branch rules and code rules.
- [SECURITY.md](SECURITY.md): report a vulnerability privately, through the Security tab.
- [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md): the Contributor Covenant 3.0.

Polaris Explorer is part of [Polaris](https://github.com/yogacp/polaris), a layout and mod set for Herdr.

## Requirements

- macOS only. Listing uses BSD `stat -f`, and copy, paste, and Move to Trash use `osascript`, so the mod does not run on other systems.
- Node.js 18 or newer, to run the tests.
- The mod makes no network requests.

## Tests

```sh
npm test
```

The tests cover the listing, search, selection, and menu rules. They run without Herdr.

## Licence

MIT. See [LICENSE](LICENSE). The file and folder icons in `icons/` are Polaris icons, made for this project and released under the same MIT licence. The chevron in `icons/chevron-right.svg` and the mod icon `icon.svg` are from [Lucide](https://lucide.dev) (ISC), with Feather notices in `icons/LICENSE-lucide.txt`.
