---
name: abran-packages
description: >
  Use, change, add or release Abran's own Blood packages from the
  abran-labs/packages repo, such as abran.ui, the shared look of his websites.
  Use when building or styling a website in Blood, giving a site the AbranLabs
  look, stars, nav bar, profile menu, footer or a theme, adding a theme,
  installing or updating an abran package, or turning code into a reusable Blood
  package. Skip Blood's official packages (blood skill), and sites that aren't
  written in Blood.
---

# Abran's packages

One Git repo, `https://github.com/abran-labs/packages`. Each folder at its root is a Blood package: folder `ui` is package `abran.ui`. No registry: projects install a tag straight from Git. Load the `blood` skill as well if there is one.

## Use a package

```sh
git ls-remote --tags https://github.com/abran-labs/packages.git 'ui-v*'   # versions
blood pkg add github:abran-labs/packages@ui-v0.0.1 --path ui --name abran.ui
blood map 'abran.ui.*' --docs   # its API, and the folder it was downloaded to
```

- `@ui-v0.0.1` picks the version, `--path` the folder, `--name` the package. All three are needed.
- Update: run the same `blood pkg add` with the newer tag. `blood pkg update` stays on the old one.
- The repo is private. If the download is refused: `gh auth login`, then `gh auth setup-git`.
- Read the `README.md` in the downloaded folder before writing code.

## Build a site with `abran.ui`

1. Add `abran.ui` first. Then add `web` and `web.build` at the commit `package.lock` now lists for `web`. Another commit breaks the site.

   ```sh
   blood pkg add github:anomalyco/blood-web@COMMIT --path pkg/web
   blood pkg add github:anomalyco/blood-web@COMMIT --path pkg/web/build --name web.build --caps .Fs --caps .Stdio
   ```

2. Copy the page and the `bw_call` from the README. The site's `package.blood` needs `ffi: Ffi { symbols: ["bw_call"] }`.
3. Build the WebAssembly before the site, every time:

   ```sh
   blood build site.bw_call -o site.wasm --emit cdylib --target wasm32-unknown-unknown --opt z --lto full
   blood run site.main
   ```

4. Look at it in a browser at 1440px and 375px, and click every nav link.

| Rule | Why |
| --- | --- |
| Give every page the same header, stylesheets and scripts, and put its content after the header | Links then swap only the content. Otherwise the whole page reloads and the stars restart |
| Pass `wasm` to every function that takes it | Without it menus lose their keys and code blocks their copy button |
| Use the package's buttons, tables, panels, menus and dialogs | Every site should look the same |
| Colour the site's own CSS with `--ui-*` variables | It then follows the theme |
| Missing something, or the look is wrong? Change the package | A fix in one site drifts from the others |

`ui/gallery` in the repo is a full site with every part in use.

## Change a package

Work in a checkout of the repo. If this skill's folder is a symlink, `readlink -f` leads to it; otherwise clone the repo. Read the root `AGENTS.md` and the package's own. A theme is one file, `ui/themes/<name>.json`.

```sh
blood check && blood lint && blood test
```

## Add a package

It belongs in the repo when more than one project needs it. Check `blood pkg search WORD` first: Blood may have one already.

1. From the root of the repo: `blood new NAME --lib --name abran.NAME`
2. Delete the `AGENTS.md`, `.gitignore` and `.gitattributes` it made. The repo has its own.
3. In `NAME/package.blood`, set `version: "0.0.1"` and `caps: []`. List only the access it really needs.
4. Add `"NAME"` to `members` in `workspace.blood`. Demos and generators are members of their own, like `ui/gallery`.
5. Copy `LICENSE` into the folder and write a short `README.md`: what it is, install, one example.
6. Add a row to the table in the root `README.md`.
7. Release it.

Nothing that belongs to one project goes in: make it a parameter. No secrets or private addresses.

## Release

1. Raise `version` in its `package.blood`. Before 1.0, raise the last number for fixes and additions, and the middle one when projects have to change their code.
2. Put the new tag in the install commands: root `README.md`, the package's `README.md` and this file.
3. Run the checks above, then commit and push to `main`.
4. `git tag NAME-v0.0.2 && git push origin NAME-v0.0.2`
5. Install the new tag in an empty project and run `blood check` there.

Never move or reuse a tag: projects lock its contents. Fix a bad release with a new one.

## When it fails

| Message | Fix |
| --- | --- |
| `package name mismatch` | Add `--name abran.NAME` |
| `manifest missing` | Add `--path NAME` |
| `requires a revision selector` | Add `@NAME-vX.Y.Z` after `packages` |
| Test `src/generated matches its sources` fails | `blood run abran.ui.generate.main`, then commit `ui/src/generated` |
