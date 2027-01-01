# abran.ui

The shared look of the AbranLabs websites, for sites built with `blood-web`. The look is class names (`.ui-*`), variables (`--ui-*`) and `data-ui-theme`; the Blood functions write that HTML and add the behaviour.

| To change | Edit |
| --- | --- |
| A theme, or add one | `themes/<name>.json`, nothing else |
| Greys, shadows, fonts, sizes | `src/css/tokens.css` |
| How a component looks | `src/css/<name>.css`; a new file also goes in `SHEETS` in `generate/main.blood` |
| How it behaves | `src/<name>.blood` |
| Preparing page images | `script/media.blood`, run from a site's folder as in the README |
| The version of Torph behind `text_morph` | `bash ui/script/torph.sh VERSION`, needs Bun; then compare its options with `src/morph.blood` |
| The demo pages | `gallery/` |

## Build and see it

Run everything from the root of the repository:

```sh
blood run abran.ui.generate.main   # after any change in src/css, themes or assets
blood check && blood lint && blood test
mkdir -p target
blood build abran.ui.gallery.bw_call -o target/gallery.wasm --emit cdylib --target wasm32-unknown-unknown --opt z --lto full
blood run abran.ui.gallery.main    # writes target/gallery, or the folder after `--`
python3 -m http.server 4747 --bind 127.0.0.1 -d target/gallery
```

`/` is the demo as a guest and `/user/` signed in. Check a visual change at 1440px and 375px, in `blood` (light text on the accent) and `lunar` (very pale accent).

The media command runs as a single file from an installed package, outside the workspace build. Test it with `bash ui/script/test-media.sh` (ImageMagick 7 with AVIF and WebP). To update the gallery example, run `blood run ../script/media.blood -- banner ../../.github/assets/ui-banner.svg` in `ui/gallery/`.

## How it works

Blood can't read a package's files at build time, so `src/generated/` holds the stylesheet, themes, fonts and scripts as Blood code. Commit it, and never edit it by hand. A test fails when it is out of date. `package.blood`, `gallery/package.blood`, `assets/blood-web/` and the install steps in `README.md` must name the same `blood-web` commit.

Plain HTML and CSS do as much as they can, so pages work without scripts: menus are popovers, dialogs and drawers are `<dialog>`, tooltips are CSS, and the browser places them with CSS anchors. Islands add the rest. A site's WebAssembly holds only the islands its `bw_call` mounts (`src/client.blood`). `Html` inside an island gets a `<span>` around it, so icons there use `draw_outline`.

`assets/navigate.js` follows links without a reload: the header and stars stay, and everything after `.ui-header` is swapped. It exists because blood-web never starts islands in HTML that arrives later. A page with another header, stylesheet or script loads normally, as do links with `target="_self"`. After an update of `blood-web`, check that `window.__bwIslands` and the `bootAll` export of `blood-boot` still exist.

The header shows the bar, the brand or the menu button by the room there is, in CSS alone. `header_fit` draws hidden copies that wrap, and `header.css` explains the rest. The copies use the same classes, so a change to the bar's look reaches both.

`text_morph` is Torph, run by `assets/morph.js`. `navigate.js` fetches both when a page first has a `<ui-morph>`, and `assets/torph/effects.js` comes only with an effect that needs it. blood-web owns the text inside the element, so Torph draws in a shadow root and follows that text.

## Rules

- A page only downloads what it uses. A new part adds nothing to pages without it, apart from a few hundred bytes to load it. Check the browser's network log on a page without the part.
- Surfaces are square and see-through with a 1px border. Controls follow OpenCode: 6px corners and a slight bevel.
- The files in `src/css` are joined into one, so no `@import`.
- A page must stay readable with scripts off.
- Never name a theme in component CSS. Use `--ui-primary` for fills and lines, `--ui-primary-text` for text and small icons.
- A variable built from another colour must be declared on `:root, [data-ui-theme]`, or it won't change inside a themed section.
- The navigation bar and the profile menu share one centre line, set by `--ui-header-top`. Don't position either one separately.
- Anything that belongs to one site is a parameter, not a default.
