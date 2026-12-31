import { cp, mkdir, readdir, rename, rm } from "node:fs/promises";
import { basename, join } from "node:path";

import { generateThemes, root } from "./generate.js";

/** In cascade order. "themes" comes from themes/*.json. */
const CSS = [
  "tokens",
  "themes",
  "base",
  "stars",
  "panel",
  "table",
  "code",
  "button",
  "icon-button",
  "keys",
  "tooltip",
  "menu",
  "field",
  "switch",
  "dialog",
  "sheet",
  "header",
  "nav",
  "footer",
  "account-menu",
];

const MODULES = [
  ...["stars", "stars-scene", "stars-resize", "nav-indicator", "tooltip", "copy"].map((name) => `core/${name}.ts`),
  ...["stars", "header", "nav", "mobile-nav", "account-menu", "avatar", "footer", "sheet"].map((name) => `react/${name}.tsx`),
  ...["button", "icon-button", "tooltip", "menu", "field", "switch", "dialog", "copy-button"].map((name) => `react/${name}.tsx`),
  "tailwind/v3.ts",
  "tailwind/v4.css",
];

export const build = async ({ allowMissing = false } = {}) => {
  const src = (path: string) => Bun.file(join(root, "src", path));
  const missing: string[] = [];
  for (const path of [...CSS.filter((name) => name !== "themes").map((name) => `css/${name}.css`), ...MODULES]) {
    if (!(await src(path).exists())) missing.push(`src/${path}`);
  }
  if (missing.length && !allowMissing) throw new Error(`Missing files:\n  ${missing.join("\n  ")}`);
  if (missing.length) console.warn(`Skipped, not written yet:\n  ${missing.join("\n  ")}`);

  const blocks = await generateThemes();
  // Built beside dist and swapped in at the end, so a failed build leaves the last good one.
  const out = join(root, `node_modules/.build-${process.pid}`);
  const write = (path: string, text: string) => Bun.write(join(out, path), text);

  try {
    const tsc = Bun.spawnSync(["bun", "x", "tsc", "-p", "tsconfig.build.json", "--outDir", out], { cwd: root });
    if (tsc.exitCode) {
      const report = tsc.stdout.toString() + tsc.stderr.toString();
      if (!allowMissing) throw new Error(report);
      console.warn(report);
    }

    const themesCss = [...blocks.values()].join("\n");
    const sheets: string[] = [];
    for (const name of CSS) {
      if (name === "themes") sheets.push(themesCss);
      else if (await src(`css/${name}.css`).exists()) sheets.push(await src(`css/${name}.css`).text());
    }
    // Sizes and variants weigh nothing, so one utility class can override them as well.
    const styles = sheets
      .map((sheet) => sheet.trim().replace(/\[data-(?:size|variant)\^?="[^"]*"\]/g, ":where($&)"))
      .join("\n\n") + "\n";
    if (/@(import|layer|tailwind|apply)\b/.test(styles)) throw new Error("src/css must not use @import, @layer or Tailwind rules");

    await write("styles.css", styles);
    await write(
      "styles.layer.css",
      `@layer theme, base, components, utilities;\n\n@layer components {\n${styles.replace(/^(?=.)/gm, "  ")}}\n`,
    );
    await write("themes.css", themesCss);
    for (const [name, css] of blocks) await write(`themes/${name}.css`, css);
    if (await src("tailwind/v4.css").exists()) await write("tailwind/v4.css", await src("tailwind/v4.css").text());

    await buildFonts(out);

    if (await src("browser.ts").exists()) {
      const result = await Bun.build({
        entrypoints: [join(root, "src/browser.ts")],
        format: "iife",
        target: "browser",
        minify: true,
        plugins: allowMissing ? [stubMissing] : [],
      });
      await write("browser.js", await result.outputs[0]!.text());
    } else if (!allowMissing) throw new Error("Missing src/browser.ts");

    await rm(join(root, "dist"), { recursive: true, force: true });
    await rename(out, join(root, "dist"));
  } finally {
    await rm(out, { recursive: true, force: true });
  }
};

const buildFonts = async (out: string) => {
  const from = join(root, "assets/fonts");
  const css = await Bun.file(join(from, "fonts.css")).text();
  await mkdir(join(out, "fonts"), { recursive: true });
  for (const file of await readdir(from)) {
    if (file !== "fonts.css") await cp(join(from, file), join(out, "fonts", file), { recursive: true });
  }

  // A separate file arrives after the first paint; "optional" would then keep the fallback for the whole visit.
  await Bun.write(
    join(out, "fonts.css"),
    css.replaceAll("url(./", "url(./fonts/").replaceAll("font-display:optional", "font-display:swap"),
  );

  // An inlined face still decodes after the first frame, so "optional" could drop it too.
  let inline = css.replace(/^.*-latin\.woff2.*$/gm, (face) => face.replace("font-display:optional", "font-display:block"));
  for (const [url, file] of css.matchAll(/url\(\.\/([a-z0-9-]+-latin\.woff2)\)/g)) {
    const data = Buffer.from(await Bun.file(join(from, file!)).arrayBuffer()).toString("base64");
    inline = inline.replace(url, `url(data:font/woff2;base64,${data})`);
  }
  await Bun.write(join(out, "fonts-inline.css"), inline.replaceAll("url(./", "url(./fonts/"));
};

/** Work in progress only: an import that is not written yet becomes an empty module. */
export const stubMissing: Bun.BunPlugin = {
  name: "stub-missing",
  setup(builder) {
    builder.onResolve({ filter: /^\.{1,2}\// }, async ({ path, importer }) => {
      if (importer.includes("node_modules")) return;
      const base = join(importer, "..", path).replace(/\.js$/, "");
      for (const file of [base, `${base}.ts`, `${base}.tsx`]) if (await Bun.file(file).exists()) return;
      return { path: basename(base), namespace: "missing" };
    });
    builder.onLoad({ filter: /.*/, namespace: "missing" }, () => ({ contents: "module.exports = {}", loader: "js" }));
  },
};

if (import.meta.main) {
  try {
    await build({ allowMissing: process.argv.includes("--allow-missing") });
    console.log("Built dist");
  } catch (error) {
    console.error((error as Error).message);
    process.exit(1);
  }
}
