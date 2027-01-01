// Runs Torph (https://torph.dev) on `<ui-morph>`. blood-web owns the text inside the element, so
// Torph draws in a shadow root and follows that text.
import { MorphController, classic, fade, groups, numbers, scale } from "torph";

const OPTIONS = "data-ui-morph";
const CURSOR = "data-ui-morph-cursor";
const core = { classic, fade, groups, numbers, scale };
const morphs = new Map();
let effects;

// Torph keeps its styles in the document, where a shadow root can't see them. This one only makes them exist.
new MorphController().attach(document.createElement("span"), { respectReducedMotion: false });
const styles = new Set([document.querySelector("style[data-torph]").textContent]);
const sheet = new CSSStyleSheet();
sheet.replaceSync([...styles].join(""));

async function pluginsOf(list) {
  let all = core;
  if (list.some(([name]) => !(name in core))) all = { ...core, ...(await (effects ??= import("torph-effects"))) };
  return list.map(([name, { separator, ...options }]) => {
    const plugin = all[name](separator ? { key: (line) => line.split(separator)[0] } : options);
    if (plugin.css && !styles.has(plugin.css)) sheet.replaceSync([...styles.add(plugin.css)].join(""));
    return plugin;
  });
}

async function setUp(el, morph) {
  const json = (morph.json = el.getAttribute(OPTIONS));
  const { duration, ease, disabled, respectReducedMotion, willChange, debug, plugins: list } = JSON.parse(json ?? "{}");
  // Without its effects, text still changes the usual way.
  const plugins = list && (await pluginsOf(list).catch((error) => console.error("ui-morph:", error)));
  if (morphs.get(el) !== morph || morph.json !== json) return;
  const say = (name) => () => el.dispatchEvent(new CustomEvent(`ui-morph-${name}`, { bubbles: true }));
  const options = {
    duration, ease, disabled, respectReducedMotion, willChange, debug, plugins,
    locale: el.closest("[lang]")?.lang || undefined,
    onAnimationStart: say("start"), onAnimationComplete: say("complete"), onAnimationCancel: say("cancel"),
  };
  if (morph.root) morph.controller.configure(options);
  else {
    const shadow = el.shadowRoot ?? el.attachShadow({ mode: "open" });
    shadow.adoptedStyleSheets = [sheet];
    morph.root = document.createElement("span");
    shadow.replaceChildren(morph.root);
    morph.controller.attach(morph.root, options);
  }
  follow(el, morph);
}

function follow(el, morph) {
  if (!morph.root) return;
  const cursor = el.getAttribute(CURSOR);
  morph.controller.update(el.textContent, cursor === null ? undefined : Number(cursor));
}

export function connect(el) {
  if (morphs.has(el)) return;
  const morph = { controller: new MorphController() };
  morph.observer = new MutationObserver(() => {
    if (el.getAttribute(OPTIONS) === morph.json) follow(el, morph);
    else setUp(el, morph);
  });
  morph.observer.observe(el, { childList: true, characterData: true, subtree: true, attributeFilter: [OPTIONS] });
  morphs.set(el, morph);
  setUp(el, morph);
}

export function disconnect(el) {
  // An element that only moves is back before this runs.
  queueMicrotask(() => {
    const morph = morphs.get(el);
    if (!morph || el.isConnected) return;
    morph.observer.disconnect();
    morph.controller.destroy();
    morphs.delete(el);
  });
}
