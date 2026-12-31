const colour = (name: string) => `color-mix(in oklab, var(--ui-${name}) calc(<alpha-value> * 100%), transparent)`;

const pair = (name: string) => ({ DEFAULT: colour(name), foreground: colour(`${name}-foreground`) });

/**
 * Tailwind 3 preset with the package's colours and fonts. A plain
 * `var(--ui-primary)` would make `bg-primary/85` produce no CSS at all.
 */
const preset = {
  content: [] as string[],
  theme: {
    extend: {
      colors: {
        background: colour("background"),
        foreground: colour("foreground"),
        surface: {
          lowest: colour("background"),
          low: colour("surface-low"),
          DEFAULT: colour("card"),
          high: colour("muted"),
          highest: colour("secondary"),
          bright: colour("border"),
          tint: colour("primary"),
        },
        card: { DEFAULT: colour("card"), foreground: colour("foreground") },
        popover: { DEFAULT: colour("popover"), foreground: colour("foreground") },
        primary: { ...pair("primary"), text: colour("primary-text") },
        secondary: pair("secondary"),
        muted: pair("muted"),
        accent: pair("accent"),
        destructive: pair("destructive"),
        success: { DEFAULT: colour("success"), foreground: colour("background") },
        warning: { DEFAULT: colour("warning"), foreground: colour("background") },
        info: { DEFAULT: colour("info"), foreground: colour("background") },
        border: colour("border"),
        input: colour("input"),
        ring: colour("ring"),
      },
      fontFamily: {
        sans: ["var(--ui-font-sans)"],
        mono: ["var(--ui-font-mono)"],
        icon: ['"OpenMono Icons"'],
      },
    },
  },
};

export default preset;
