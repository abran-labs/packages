![AbranLabs UI banner showing a page with a bar and a button beside the name](https://raw.githubusercontent.com/abran-labs/packages/main/.github/assets/ui-banner.svg)

# AbranLabs UI

[![npm](https://img.shields.io/npm/v/@abran-labs/ui)](https://www.npmjs.com/package/@abran-labs/ui)

**One look for every AbranLabs website.**

Page shell, controls and colour themes in plain CSS and TypeScript, with React wrappers. Dark only.

## Install

```sh
bun add @abran-labs/ui
```

## Use

```tsx
import "@abran-labs/ui/fonts-inline.css";
import "@abran-labs/ui/styles.css";

import { AccountMenu } from "@abran-labs/ui/react/account-menu";
import { Header } from "@abran-labs/ui/react/header";
import { Nav } from "@abran-labs/ui/react/nav";
import { Stars } from "@abran-labs/ui/react/stars";

const links = [{ label: "Home", href: "/" }, { label: "Docs", href: "/docs/" }];
const rows = [{ id: "logout", label: "Log out", href: "/logout" }];

<Stars />
<Header
  nav={<Nav links={links} pathname={pathname} />}
  account={<AccountMenu user={user} rows={rows} links={links} pathname={pathname} login={{ href: "/login" }} />}
/>
```

## Pick a theme

`nova`, `apex`, `void`, `nebula`, `solstice`, `aurora`, `lunar` or `blood`. Set it on `<html>`, or on any element for just that part of the page:

```html
<html data-ui-theme="aurora">
```

## Imports

| Import | For |
| --- | --- |
| `styles.css` | Everything. Plain HTML and Tailwind 3 |
| `styles.layer.css` | The same in `@layer components`. Tailwind 4 |
| `fonts-inline.css`, `fonts.css` | Inter and OpenMono, with the Latin letters in the CSS or all as separate files |
| `themes.css`, `themes/<name>.css` | Only the theme colours |
| `react`, `react/<name>` | React wrappers |
| `browser.js` | Stars, bar, tooltips and drawers for a page without a bundler |
| `tailwind/v3`, `tailwind/v4.css` | The colours as Tailwind names |

The main import has the functions without React, and `themes`, a list for pickers.

**Tailwind 3:** add the preset and import `styles.css` before your own CSS. Never import `styles.layer.css`.

```js
import ui from "@abran-labs/ui/tailwind/v3";
export default { presets: [ui], content: ["./src/**/*.{astro,tsx}"] };
```

**Tailwind 4:**

```css
@import "tailwindcss";
@import "@abran-labs/ui/styles.layer.css";
@import "@abran-labs/ui/tailwind/v4.css";
```

**Pages built once for everyone:** give `AccountMenu` `prerendered`, and have the server set `<html data-session="guest">` or any other value for someone signed in.

**Without React:** use the same class names. [`gallery/plain.html`](https://github.com/abran-labs/packages/blob/main/ui/gallery/plain.html) is a full page.

## Add a theme

Add `themes/<name>.json`. That is the only step. The build stops if a colour is invalid or text would be hard to read. Set `primaryText` when `primary` is too dark for text on the background.

Other people's work in here is listed in [THIRD_PARTY.md](THIRD_PARTY.md).
