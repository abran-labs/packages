import { join } from "node:path";

import { loadThemes, readColourTokens, themeBlocks, themeModule } from "./themes.js";

export const root = join(import.meta.dir, "..");

/** Checks themes/*.json, writes the typed list and returns the CSS of each theme. */
export const generateThemes = async () => {
  const tokens = readColourTokens(await Bun.file(join(root, "src/css/tokens.css")).text());
  const themes = await loadThemes(join(root, "themes"), tokens);

  const target = Bun.file(join(root, "src/themes.generated.ts"));
  const module = themeModule(themes);
  if (!(await target.exists()) || (await target.text()) !== module) await Bun.write(target, module);

  return themeBlocks(themes, tokens);
};

if (import.meta.main) {
  try {
    console.log(`${(await generateThemes()).size} themes`);
  } catch (error) {
    console.error((error as Error).message);
    process.exit(1);
  }
}
