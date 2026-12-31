# @abran-labs/ui

The shared look of the AbranLabs websites. The contract is class names (`.ui-*`), variables (`--ui-*`) and `data-ui-theme`; the React components are thin wrappers over them.

| To change | Edit |
| --- | --- |
| A theme, or add one | `themes/<name>.json`, nothing else |
| Greys, shadows, fonts, sizes | `src/css/tokens.css` |
| How a component looks | `src/css/<name>.css` |
| How it behaves | `src/react/<name>.tsx`; `src/core/` for code that also runs without React |
| The Tailwind colour names | `src/tailwind/` |
| The demo pages | `gallery/` |

A new CSS file or module also goes in the lists at the top of `scripts/build.ts`, and a React one in `src/react/index.ts`.

## The Blood version

`package.blood` is `abran.ui`, for sites built with `blood-web`. Its code is `src/*.blood`, and `gallery/*.blood` is its demo page. Run everything from the root of the repository:

```sh
blood run abran.ui.generate.main   # after any change in src/css, themes or assets
blood check && blood lint && blood test
mkdir -p target
blood build abran.ui.gallery.bw_call -o target/gallery.wasm --emit cdylib --target wasm32-unknown-unknown --opt z --lto full
blood run abran.ui.gallery.main    # writes target/gallery, or the folder after `--`
```

Blood can't read a package's files at build time, so `src/generated/` holds the stylesheet, themes and fonts as Blood code. Commit it, and never edit it by hand. A test fails when it is out of date. `package.blood`, `gallery/package.blood` and `assets/blood-web/` must come from the same `blood-web` commit.

Plain HTML and CSS do as much as they can, so pages work without scripts: menus are popovers, dialogs and drawers are `<dialog>`, tooltips are CSS, and the browser places them with CSS anchors. Islands add the rest. A site's WebAssembly holds only the islands its `bw_call` mounts (`src/client.blood`). `Html` inside an island gets a `<span>` around it, so icons there use `draw_outline`.

`assets/navigate.js` follows links without a reload: the header and stars stay, and everything after `.ui-header` is swapped. It is the one script of our own, because blood-web never starts islands in HTML that arrives later. A page with another header, stylesheet or script loads normally, as do links with `target="_self"`. After an update of `blood-web`, check that `window.__bwIslands` and the `bootAll` export of `blood-boot` still exist.

## See it

```sh
bun install
bun run gallery:serve   # builds everything and prints the address
```

`?theme=blood&session=user` opens the gallery in that state. Check a visual change there at 1440px and 375px, in `blood` (light text on the accent) and `lunar` (very pale accent).

## Rules

- Surfaces are square and see-through with a 1px border. Controls follow OpenCode: 6px corners and a slight bevel.
- No Tailwind classes, `@layer`, `@import` or `@apply` in `src/css`. The build makes the layered stylesheet.
- Every component must work as plain HTML with only the stylesheet. `gallery/plain.html` shows it.
- Never name a theme in component CSS. Use `--ui-primary` for fills and lines, `--ui-primary-text` for text and small icons.
- A variable built from another colour must be declared on `:root, [data-ui-theme]`, or it won't change inside a themed section.
- The navigation bar and the profile menu share one centre line, set by `--ui-header-top`. Don't position either one separately.
- Anything that belongs to one site is a prop, not a default.
