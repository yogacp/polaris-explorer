# Contributing to Polaris Explorer

Thanks for helping. Polaris Explorer is one Herdr mod. Most changes touch `main.js` (the panel), `menu.js` (menu and paste rules), `list.js` (listing and search), `selection.js` (selection), or `icons.js` (which icon a row shows).

## Before you start

- Open an issue to describe the change, unless it is a small fix or a typo.
- Read [RECIPE.md](RECIPE.md). It describes what the mod shows, what it runs and what it reads.
- Security problems go through the private report, not an issue. See [SECURITY.md](SECURITY.md).

## Setup

You need Node.js 18 or newer for the tests, and the Herdr desktop app on macOS for the check.

```sh
npm test                    # the tests under tests/, which run without Herdr
herdr-app check .           # the Herdr check, from this folder
```

The mod files import from `herdr` and `gpui-kit` only when Herdr loads them. Keep logic the tests need in a module with no Herdr imports, as `list.js`, `menu.js`, `selection.js` and `icons.js` do.

## Making a change

1. Branch from `main`. Do not commit directly to `main`.
2. Keep one logical change per commit, with a subject in the form `type(scope): summary`, for example `fix(explorer): ...`.
3. Add or update tests for the change, and run `npm test`.
4. Run `herdr-app check` on the folder.
5. Open a pull request into `main`, and say what you checked and how.

## Rules for the code

- Run external programs with argument arrays, never with a shell string. Pass paths as arguments.
- Fail closed: if a check errors, deny the action. Do not swallow errors silently.
- Do not add a dependency without saying why in the pull request.
- Do not commit credentials, tokens or personal paths.
- Keep the Lucide chevron and icon under their ISC licence, and keep `LICENSE-lucide.txt`.

## Docs and screenshots

Update [RECIPE.md](RECIPE.md) when behaviour changes. If you change the look, update `preview.png`, or say in the pull request that you did not.

## Code of conduct

Participation is governed by the [Code of Conduct](CODE_OF_CONDUCT.md).
