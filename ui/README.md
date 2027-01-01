![AbranLabs UI banner showing a page with a bar and a button beside the name](../.github/assets/ui-banner.svg)

# AbranLabs UI

**One look for every AbranLabs website.**

## Install

```sh
blood pkg add github:abran-labs/packages@ui-v0.0.7 --path ui --name abran.ui
blood pkg add github:anomalyco/blood-web@7fa7b4e35525c610d31d289cbc2b05f0baa4982f --path pkg/web
blood pkg add github:anomalyco/blood-web@7fa7b4e35525c610d31d289cbc2b05f0baa4982f --path pkg/web/build --name web.build --caps .Fs --caps .Stdio
```

Keep `blood-web` on this exact commit.

## Make a page

```blood
let assets = abran.ui.publish { name, move bytes => site.add_asset_bytes(name, move bytes) }
let wasm = site.add_asset("site.wasm", "site.wasm")?
let header = abran.ui.Header {
    links: [abran.ui.Link.new("Home", "/"), abran.ui.Link.new("Docs", "/docs/")],
    path: "/",
    wasm: wasm.clone(),
}
site.add_html("/", abran.ui.page(web.Head { title: "Home", ..assets.head() }, .Blood) { v =>
    abran.ui.stars(mut v, .Blood, wasm)
    abran.ui.header(mut v, header)
    v.main { v => v.h1(class: "ui-wordmark") { v => v.text("Home") } }
    abran.ui.footer(mut v, abran.ui.Footer { copyright: "© 2026 AbranLabs" })
})
```

`site` is a `web.build.Site`, and `site.wasm` is built from this:

```blood
@export("bw_call")
pub fn bw_call(op: u32, h: u64, arg: u32, input: [u8], mut out: [u8]) -> u64 {
    web.host.dispatch_all_prod(abran.ui.mounts, op, h, arg, input, mut out)
}
```

`package.blood` needs `ffi: Ffi { symbols: ["bw_call"] }`. Build the WebAssembly first, then the site:

```sh
blood build site.bw_call -o site.wasm --emit cdylib --target wasm32-unknown-unknown --opt z --lto full
blood run site.main
```

Give every page the same header, stylesheets and scripts, so links switch pages without a reload.

[`gallery`](gallery) is a full site with every part in use.

## Text that morphs

Keep an ordinary `str` in island state. Letters slide and fade and digits roll when it changes:

```blood
s.label = "Saved"
abran.ui.text_morph(mut v, s.label)
```

To change the effect, pass `plugins: .Some([abran.ui.MorphPlugin.odometer()])` or another
[`MorphPlugin`](src/morph.blood). Use `MorphOptions` for duration, easing, springs and reduced motion.
Pass already formatted text for numbers. `abran.ui.MorphPlugin.rows(":")` keys each line by the part before the colon; by default it uses the whole line.
`MorphMask.from` accepts a side or `.Auto`, not a callback.

Outside an island, set the `<ui-morph>` element's `textContent`. Listen for bubbling
`ui-morph-start`, `ui-morph-complete` and `ui-morph-cancel` events. No extra setup with `assets.head()`:
the text works without scripts, and the morph code loads only when a morph appears.

## Logo and name

Give the header a `brand` to show your logo and name in the left corner. It links to your home page, or to `href`.

```blood
brand: .Some(abran.ui.Brand { name: "Arisuna", logo: web.Html.trusted("<svg ...>") })  // an SVG, in the text colour
brand: .Some(abran.ui.Brand { name: "Arisuna", image: "/logo.png" })                   // any picture
```

## Page images

Run this from the folder with your site's `package.blood`. The command uses the copy of `abran.ui` pinned by your site. You need `jq` and ImageMagick 7 with AVIF and WebP on the computer preparing the images.

```sh
media() {
  local ui
  ui=$(blood pkg info abran.ui --json | jq -er '.cache_path') || return
  blood run "$ui/script/media.blood" -- "$@"
}
media team/suna ~/Pictures/suna.png --trim
media --check
```

Commit `public/media/` and the generated `media.blood` in your source folder. Set `site.public_dir = "public"` and use the constant from that file:

```blood
abran.ui.image(mut v, media.TEAM_SUNA, "Suna holding a sword", sizes: "min(400px, 100vw)")
```

`image` sets the dimensions and lets the browser choose a width and format. Describe the picture where you use it. Pass `""` for decoration. `sizes` tells the browser how much space the image gets on the page (default `100vw`). Use `lazy: true` for pictures below the fold.

- The command makes 720px and 1064px AVIF and WebP files. It caps widths at the original and combines duplicates. For a wide banner, add `--widths 1280,1920`. `--trim` crops a uniform border, including transparent padding.
- Use the same name to replace a picture. To remove one, delete its files and run `media` without arguments. `media --check` verifies hashes, pairs and the generated list without writing anything. Builds and servers only need the committed files.
- Reserve `public/media/` for these pictures. Keep fixed addresses such as `/favicon.svg` and `/og.png` directly in `public/`. Keep originals with the artwork. Large video, audio, models and downloads go in separate file storage, with one base URL per site.

Each filename includes a hash of its contents. Cache these URLs for a year. In Caddy, exclude `/media/*` from any catch-all `no-cache` rule and add:

```caddyfile
header /media/* Cache-Control "public, max-age=31536000, immutable"
```

## Live stats

`live_stats` looks like `stats`, and asks for new numbers every 30 seconds while the page is open and visible. Digits that changed roll to the new ones. `url` is a text file on your site with one value per line, in the same order:

```blood
abran.ui.live_stats(mut v, [("Visits", "55.6M"), ("Playing", "276")], "/live/game.txt", wasm)
```

If your `bw_call` mounts `shell_mounts` instead of `mounts`, add `m.mount_prod(abran.ui.live_stats_app())`.

## Themes

`nova`, `apex`, `void`, `nebula`, `solstice`, `aurora`, `lunar` and `blood`. Give one to `page` and `stars`, or set `data-ui-theme` on any element for just that part of the page. Use the `--ui-*` colours in your own CSS, and it follows the theme.

Other people's work in here is listed in [THIRD_PARTY.md](THIRD_PARTY.md).
