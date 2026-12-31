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
