import { readdir } from "node:fs/promises";
import { basename, join } from "node:path";

export type Theme = {
  name: string;
  label: string;
  description: string;
  primary: string;
  primaryForeground: string;
  primaryText?: string;
  accent: string;
  accentForeground: string;
  gradient?: { dark: string; bright: string };
  tokens?: Record<string, string>;
};

export const DEFAULT_THEME = "nova";
const MIN_CONTRAST = 4.5;

const REQUIRED = ["name", "label", "description", "primary", "primaryForeground", "accent", "accentForeground"] as const;
const COLOURS = ["primary", "primaryForeground", "primaryText", "accent", "accentForeground"] as const;
const FIELDS = new Set<string>([...REQUIRED, "primaryText", "gradient", "tokens"]);

/** Set by every theme's own fields, or worked out from them, so not allowed in `tokens`. */
const RESERVED = new Set([
  "primary",
  "primary-foreground",
  "primary-text",
  "accent",
  "accent-foreground",
  "gradient-dark",
  "gradient-bright",
]);

const rgba = (value: unknown) => {
  if (typeof value !== "string" || /[;{}]/.test(value)) return null;
  return Bun.color(value, "[rgba]");
};

const luminance = (value: string) => {
  const [r, g, b] = rgba(value)!.map((channel) => {
    const c = channel / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  }) as [number, number, number, number];
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};

export const contrast = (a: string, b: string) => {
  const [low, high] = [luminance(a), luminance(b)].sort((x, y) => x - y) as [number, number];
  return (high + 0.05) / (low + 0.05);
};

/** The colours in tokens.css that a theme may replace, with their normal values. */
export const readColourTokens = (css: string) => {
  const tokens = new Map<string, string>();
  for (const [, name, value] of css.matchAll(/--ui-([a-z0-9-]+):\s*([^;]+);/g)) {
    if (rgba(value) || /^(var|color-mix)\(/.test(value!)) tokens.set(name!, value!);
  }
  return tokens;
};

/** Returns every problem found, so a new theme can be fixed in one go. */
export const checkTheme = (file: string, theme: Theme, tokens: ReadonlyMap<string, string>) => {
  if (typeof theme !== "object" || theme === null || Array.isArray(theme)) return ["is not an object"];
  const problems: string[] = [];

  for (const field of REQUIRED) {
    if (typeof theme[field] !== "string" || !theme[field].trim()) problems.push(`"${field}" is missing`);
  }
  for (const field of Object.keys(theme)) {
    if (!FIELDS.has(field)) problems.push(`"${field}" is not a theme field`);
  }
  if (theme.name && theme.name !== basename(file, ".json")) {
    problems.push(`"name" is "${theme.name}" but the file is ${basename(file)}`);
  }
  if (theme.name && !/^[a-z][a-z0-9-]*$/.test(theme.name)) {
    problems.push(`"name" may only use lowercase letters, digits and dashes`);
  }

  const solid = new Set<string>();
  for (const field of COLOURS) {
    const value = theme[field];
    if (value === undefined) continue;
    const colour = rgba(value);
    if (!colour) problems.push(`"${field}" is not a colour: ${value}`);
    else if (colour[3] !== 255) problems.push(`"${field}" must not be see-through: ${value}`);
    else solid.add(field);
  }

  if (theme.gradient !== undefined) {
    for (const end of ["dark", "bright"] as const) {
      if (!rgba(theme.gradient?.[end])) problems.push(`"gradient.${end}" is not a colour: ${theme.gradient?.[end]}`);
    }
  }

  let background = tokens.get("background")!;
  for (const [name, value] of Object.entries(theme.tokens ?? {})) {
    if (RESERVED.has(name)) problems.push(`"tokens.${name}" has its own field`);
    else if (!tokens.has(name)) problems.push(`"tokens.${name}" is not a colour in tokens.css`);
    else if (!rgba(value)) problems.push(`"tokens.${name}" is not a colour: ${value}`);
    else if (name === "background") background = value;
  }

  const readable = (label: string, text: string, fill: string) => {
    const ratio = contrast(text, fill);
    if (ratio < MIN_CONTRAST) problems.push(`${label} is ${ratio.toFixed(2)}:1, below ${MIN_CONTRAST}:1`);
  };
  if (solid.has("primary") && solid.has("primaryForeground")) {
    readable("primaryForeground on primary", theme.primaryForeground, theme.primary);
  }
  if (solid.has("accent") && solid.has("accentForeground")) {
    readable("accentForeground on accent", theme.accentForeground, theme.accent);
  }
  const text = theme.primaryText ?? theme.primary;
  if (solid.has(theme.primaryText === undefined ? "primary" : "primaryText")) {
    readable(theme.primaryText === undefined ? "primary as text on the background (set primaryText)" : "primaryText on the background", text, background);
  }
  return problems;
};

export const loadThemes = async (directory: string, tokens: ReadonlyMap<string, string>) => {
  const files = (await readdir(directory)).filter((file) => file.endsWith(".json")).sort();
  const themes: Theme[] = [];
  const problems: string[] = [];

  for (const file of files) {
    try {
      const theme = (await Bun.file(join(directory, file)).json()) as Theme;
      problems.push(...checkTheme(file, theme, tokens).map((problem) => `themes/${file}: ${problem}`));
      themes.push(theme);
    } catch (error) {
      problems.push(`themes/${file}: is not valid JSON (${(error as Error).message})`);
    }
  }
  if (!problems.length && !themes.some((theme) => theme.name === DEFAULT_THEME)) {
    problems.push(`themes/${DEFAULT_THEME}.json: the default theme is missing`);
  }
  if (problems.length) throw new Error(`Invalid themes:\n  ${problems.join("\n  ")}`);

  return themes.sort((a, b) => Number(b.name === DEFAULT_THEME) - Number(a.name === DEFAULT_THEME));
};

/**
 * One CSS block per theme. The default's :root weighs nothing, so it never
 * beats a theme set on <html>, whichever file loads last. Every block sets the same variables, also the
 * optional ones, so a theme inside another theme inherits nothing from it.
 */
export const themeBlocks = (themes: readonly Theme[], tokens: ReadonlyMap<string, string>) => {
  const overridden = [...new Set(themes.flatMap((theme) => Object.keys(theme.tokens ?? {})))].sort();
  const blocks = new Map<string, string>();

  for (const theme of themes) {
    const values: Record<string, string> = {
      primary: theme.primary,
      "primary-foreground": theme.primaryForeground,
      "primary-text": theme.primaryText ?? "var(--ui-primary)",
      accent: theme.accent,
      "accent-foreground": theme.accentForeground,
      "gradient-dark": theme.gradient?.dark ?? "var(--ui-primary)",
      "gradient-bright": theme.gradient?.bright ?? "var(--ui-primary)",
    };
    for (const name of overridden) values[name] = theme.tokens?.[name] ?? tokens.get(name)!;

    const selector = `[data-ui-theme="${theme.name}"]`;
    const body = Object.entries(values).map(([name, value]) => `  --ui-${name}: ${value};\n`);
    blocks.set(theme.name, `${theme.name === DEFAULT_THEME ? `:where(:root),\n${selector}` : selector} {\n${body.join("")}}\n`);
  }
  return blocks;
};

export const themeModule = (themes: readonly Theme[]) => `// Generated from themes/*.json. Do not edit.
export type Theme = {
  readonly name: string;
  readonly label: string;
  readonly description: string;
  readonly primary: string;
  readonly primaryForeground: string;
  readonly primaryText?: string;
  readonly accent: string;
  readonly accentForeground: string;
  readonly gradient?: { readonly dark: string; readonly bright: string };
  readonly tokens?: Readonly<Record<string, string>>;
};

export const themes = ${JSON.stringify(themes, null, 2)} as const satisfies readonly Theme[];

export type ThemeName = (typeof themes)[number]["name"];

export const defaultTheme: ThemeName = "${DEFAULT_THEME}";
`;
