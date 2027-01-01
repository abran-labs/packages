# abran.ui

The shared look of the AbranLabs websites, for sites built with `blood-web`. The look is class names (`.ui-*`), variables (`--ui-*`) and `data-ui-theme`; the Blood functions write that HTML and add the behaviour.

| To change | Edit |
| --- | --- |
| A theme, or add one | `themes/<name>.json`, nothing else |
| Greys, shadows, fonts, sizes | `src/css/tokens.css` |
| How a component looks | `src/css/<name>.css`; add global sheets to `SHEETS` in `generate/main.blood` |
| How it behaves | `src/<name>.blood` |
| Preparing page images | `script/media.blood`, run from a site's folder as in the README |
| The demo pages | `gallery/` |

## Build and see it

Run everything from the root of the repository:

```sh
blood run abran.ui.generate.main   # after a change in src/css, themes, assets or morph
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

The generator builds `target/morph-base.wasm` and `target/morph-full.wasm`, then embeds both alongside `assets/morph.js`. `MorphBuild.args` in `generate/main.blood` defines the build command. Each generated file records hashes of its build inputs, including its export package, and its embedded binary. CI checks both hashes, then compiles both engines without comparing compilers' output bytes.

`morph/` is the shared library, so `blood test` links it natively without Wasm flags. Only `morph/base/` and `morph/full/` allow browser imports at link time. The base exports pass the classic plugin lookup; the full exports pass the complete lookup.

Plain HTML and CSS do as much as they can, so pages work without scripts: menus are popovers, dialogs and drawers are `<dialog>`, tooltips are CSS, and the browser places them with CSS anchors. Islands add the rest. A site's WebAssembly holds only the islands its `bw_call` mounts (`src/client.blood`). `Html` inside an island gets a `<span>` around it, so icons there use `draw_outline`.

`assets/navigate.js` follows links without a reload: the header and stars stay, and everything after `.ui-header` is swapped. It starts blood-web islands in swapped HTML. A page with another header, stylesheet or script loads normally, as do links with `target="_self"`. After an update of `blood-web`, check that `window.__bwIslands` and the `bootAll` export of `blood-boot` still exist.

The same navigation script registers `<ui-morph>` and imports its content-hashed driver only when one connects. Keep server text and options in the light DOM for blood-web. The engine owns the shadow DOM, including `src/css/morph.css`, which is not in `ui.css`. Without morphs, neither driver nor WebAssembly loads. Plain morphs use base (classic, fade, scale, numbers and groups); a page starting with other effects loads full only. If an effect appears later, it loads full once without moving existing base morphs unless their own options require full.

## Rules

- A page only downloads and runs what it uses. A new part must add nothing to pages without it, apart from a few hundred bytes to load it, and an idle page does no work for it. Scripts, WebAssembly, fonts and large styles load when the part first appears. Check it in the browser's network log on a page without the part.
- Surfaces are square and see-through with a 1px border. Controls follow OpenCode: 6px corners and a slight bevel.
- Global stylesheets in `src/css` are joined into one, so no `@import`.
- A page must stay readable with scripts off.
- Never name a theme in component CSS. Use `--ui-primary` for fills and lines, `--ui-primary-text` for text and small icons.
- A variable built from another colour must be declared on `:root, [data-ui-theme]`, or it won't change inside a themed section.
- The navigation bar and the profile menu share one centre line, set by `--ui-header-top`. Don't position either one separately.
- Anything that belongs to one site is a parameter, not a default.
