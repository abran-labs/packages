import { cp, rm } from "node:fs/promises";
import { join } from "node:path";

import { createElement } from "react";
import { renderToString } from "react-dom/server";

import { build } from "./build.js";
import { root } from "./generate.js";

const out = join(root, "gallery/dist");

const page = (path: string, title: string, body: string, restoreScript: string) => `<!doctype html>
<html lang="en" data-ui-theme="nova" data-session="guest" data-path="${path}" style="background-color: #0f1013">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <meta name="description" content="The shared look of the AbranLabs websites." />
    <meta name="theme-color" content="#0f1013" />
    <title>${title} | AbranLabs UI</title>
    <script>${restoreScript}</script>
    <link rel="icon" href="/favicon.svg" />
    <link rel="stylesheet" href="/ui/fonts-inline.css" />
    <link rel="stylesheet" href="/ui/styles.css" />
    <link rel="stylesheet" href="/gallery.css" />
    <script type="module" src="/client.js"></script>
  </head>
  <body>
    <div id="root">${body}</div>
  </body>
</html>
`;

const buildGallery = async () => {
  await build();
  // Loaded after the build, which writes the theme list it needs.
  const { App, pages } = await import("../gallery/app.js");
  const { restoreScript } = await import("../gallery/preferences.js");

  await rm(out, { recursive: true, force: true });
  await cp(join(root, "gallery/public"), out, { recursive: true });
  await cp(join(root, "gallery/gallery.css"), join(out, "gallery.css"));
  for (const file of ["styles.css", "fonts.css", "fonts-inline.css", "fonts", "browser.js"]) {
    await cp(join(root, "dist", file), join(out, "ui", file), { recursive: true });
  }

  const client = await Bun.build({
    entrypoints: [join(root, "gallery/client.tsx")],
    target: "browser",
    minify: true,
    define: { "process.env.NODE_ENV": '"production"' },
  });
  await Bun.write(join(out, "client.js"), client.outputs[0]!);

  for (const [path, { title }] of Object.entries(pages)) {
    const body = renderToString(createElement(App, { path: path as keyof typeof pages }));
    await Bun.write(join(out, path, "index.html"), page(path, title, body, restoreScript));
  }
  await cp(join(root, "gallery/plain.html"), join(out, "plain/index.html"));
};

const serve = () => {
  const server = Bun.serve({
    hostname: "127.0.0.1",
    port: Number(process.env.PORT ?? 0),
    async fetch(request) {
      const path = decodeURIComponent(new URL(request.url).pathname);
      const file = Bun.file(join(out, path.endsWith("/") ? `${path}index.html` : path));
      return (await file.exists()) ? new Response(file) : new Response("Not found", { status: 404 });
    },
  });
  console.log(`Gallery: ${server.url}`);
};

try {
  await buildGallery();
  console.log("Built gallery/dist");
  if (process.argv.includes("--serve")) serve();
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
}
