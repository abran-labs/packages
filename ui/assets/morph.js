// Browser primitives for the Blood engine. Geometry and WAAPI adapters from Torph (MIT).
const prefix = "ui-morph-";
const probeStep = 100;
const first = /^\P{M}\p{M}*/u;
const last = /\P{M}\p{M}*$/u;
const shaped = /[\p{Script=Arabic}\p{Script=Syriac}\p{Script=Nko}\p{Script=Mongolian}\p{Script=Adlam}\p{Script=Mandaic}\p{Script=Hanifi_Rohingya}\p{Script=Devanagari}\p{Script=Bengali}\p{Script=Gurmukhi}\p{Script=Gujarati}\p{Script=Oriya}\p{Script=Tamil}\p{Script=Telugu}\p{Script=Kannada}\p{Script=Malayalam}\p{Script=Sinhala}\p{Script=Thai}\p{Script=Lao}\p{Script=Myanmar}\p{Script=Khmer}\p{Script=Tibetan}]/u;
const symbol = /[\p{P}\p{S}]/u;
const rtlLetter = /[\p{Script=Hebrew}\p{Script=Arabic}\p{Script=Syriac}\p{Script=Thaana}\p{Script=Nko}\p{Script=Samaritan}\p{Script=Mandaic}\p{Script=Adlam}\p{Script=Hanifi_Rohingya}]/u;
const fills = ["none", "backwards", "forwards", "both"];
const events = ["ui-morph-start", "ui-morph-complete", "ui-morph-cancel"];

function remember(cache, key, make, limit = 256) {
  if (cache.has(key)) return cache.get(key);
  const value = make();
  if (cache.size >= limit) cache.delete(cache.keys().next().value);
  cache.set(key, value);
  return value;
}

function table() {
  // Reuse slots, not handles: a WAAPI callback can still refer to a freed slot.
  const values = [undefined], stamps = [0], free = [];
  const step = 1 << 20, mask = step - 1;
  return {
    get(id) {
      id >>>= 0;
      const at = id & mask;
      return stamps[at] === id ? values[at] : undefined;
    },
    add(value) {
      const at = free.pop() ?? values.length;
      if (at > mask) throw new RangeError("ui-morph handle table is full");
      const id = stamps[at] ?? at;
      stamps[at] = id;
      values[at] = value;
      return id;
    },
    drop(id) {
      id >>>= 0;
      const at = id & mask;
      if (stamps[at] !== id || values[at] === undefined) return;
      values[at] = undefined;
      // Retire this slot on wrap rather than aliasing its first handle.
      if (id <= 0xffffffff - step) {
        stamps[at] = id + step;
        free.push(at);
      }
    },
  };
}

function layoutSize(node, style = getComputedStyle(node)) {
  const width = parseFloat(style.width), height = parseFloat(style.height);
  return Number.isNaN(width) || Number.isNaN(height)
    ? node.getBoundingClientRect()
    : { width, height };
}

function matrix(transform) {
  return /^matrix\(([^)]+)\)$/.exec(transform)?.[1].split(",").map(Number)
    ?? [1, 0, 0, 1, 0, 0];
}

function opacityOf(style) {
  const opacity = parseFloat(style.opacity);
  return Number.isFinite(opacity) ? opacity : 1;
}

function layoutOffset(child, root) {
  let x = 0, y = 0;
  for (let node = child; node && node !== root; node = node.offsetParent) {
    x += node.offsetLeft;
    y += node.offsetTop;
  }
  return [x, y];
}

function putRect(out, at, rect) {
  out[at] = rect?.left ?? NaN;
  out[at + 1] = rect?.top ?? NaN;
  out[at + 2] = rect?.width ?? NaN;
  out[at + 3] = rect?.height ?? NaN;
}

function makeText() {
  const text = document.createElement("span");
  text.setAttribute(prefix + "text", "");
  text.setAttribute("aria-hidden", "true");
  const probe = document.createElement("i");
  probe.style.cssText = "position:absolute;left:0;top:0";
  for (const [left, top] of [[probeStep, 0], [0, probeStep]]) {
    const point = document.createElement("i");
    point.style.cssText = `position:absolute;left:${left}px;top:${top}px`;
    probe.append(point);
  }
  text.append(probe);
  return text;
}

function setLines(text, value) {
  (value || "\u200b").split("\n").forEach((line, i) => {
    if (i) text.append(document.createElement("br"));
    text.append(document.createTextNode(line));
  });
}

function canvas(options) {
  return document.createElement("canvas").getContext("2d", options);
}

const fontOf = style => `${style.fontStyle} ${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
let refineRuler;

function refine(lines, spans, style, rtl, out) {
  const ruler = refineRuler ??= canvas();
  if (!ruler) return;
  ruler.font = fontOf(style);
  ruler.fontKerning = style.fontKerning;
  if ("letterSpacing" in ruler) ruler.letterSpacing = style.letterSpacing;
  if ("wordSpacing" in ruler) ruler.wordSpacing = style.wordSpacing;
  for (let i = 0; i < spans.length;) {
    const start = i++;
    const { line, rect: firstRect, from } = spans[start];
    while (spans[i]?.line === line) i++;
    const data = lines[line].data;
    const total = ruler.measureText(data.slice(from)).width;
    const lastRect = spans[i - 1].rect;
    let x = 0;
    for (let j = start; j < i; j++) {
      const { rect, at } = spans[j];
      let end = rtl ? firstRect.right - lastRect.left : lastRect.right - firstRect.left;
      if (j + 1 < i) {
        const next = spans[j + 1];
        const pixel = rtl ? firstRect.right - next.rect.right : next.rect.left - firstRect.left;
        const fine = total - ruler.measureText(data.slice(next.from)).width;
        end = fine > pixel - 0.01 && fine < pixel + 1.01 ? fine : pixel + 0.5;
      }
      out[at] = rtl ? firstRect.right - end : firstRect.left + x;
      out[at + 1] = rect.top;
      out[at + 2] = end - x;
      out[at + 3] = rect.height;
      x = end;
    }
  }
}

function layout(text, segments, out, range) {
  const probe = text.firstElementChild;
  const origin = probe.getBoundingClientRect();
  const x = probe.firstElementChild.getBoundingClientRect();
  const y = probe.lastElementChild.getBoundingClientRect();
  out[0] = (x.left - origin.left) / probeStep;
  out[1] = (x.top - origin.top) / probeStep;
  out[2] = (y.left - origin.left) / probeStep;
  out[3] = (y.top - origin.top) / probeStep;
  const style = getComputedStyle(text);
  const rtl = style.direction === "rtl";
  out[4] = +rtl;
  const lines = Array.from(text.childNodes).filter(node => node.nodeType === Node.TEXT_NODE);
  const starts = [], spans = [];
  let whole = true, count = 0;
  for (let i = 0, at = 5; i < segments.length; i += 3, at += 4) {
    const line = segments[i], from = segments[i + 1], to = segments[i + 2];
    const node = lines[line];
    if (!node || to > node.length || from >= to) {
      putRect(out, at);
      continue;
    }
    range.setStart(node, from);
    range.setEnd(node, to);
    const rect = range.getBoundingClientRect();
    putRect(out, at, rect);
    spans.push({ rect, line, from, at });
    if (!starts[line]) {
      starts[line] = rect;
      count++;
    } else if (!Number.isInteger(rtl ? starts[line].right - rect.right : rect.left - starts[line].left)) {
      whole = false;
    }
  }
  if (whole && spans.length > count && Math.abs(out[0] - 1) < 1e-3 && Math.abs(out[1]) < 1e-3) {
    refine(lines, spans, style, rtl, out);
  }
}

function detached(root, nodes, get, out) {
  if (!nodes.length) return;
  const frame = root.getBoundingClientRect();
  const box = layoutSize(root);
  const flat = Math.abs(frame.width - box.width) < 0.5 && Math.abs(frame.height - box.height) < 0.5;
  for (let i = 0, at = 0; i < nodes.length; i++, at += 9) {
    const child = get(nodes[i]);
    if (child.tagName === "BR") {
      out.fill(NaN, at, at + 9);
      continue;
    }
    const style = getComputedStyle(child);
    const [a, b, c, d, tx, ty] = matrix(style.transform);
    const { width, height } = layoutSize(child, style);
    const rect = flat && a === 1 && b === 0 && c === 0 && d === 1 ? child.getBoundingClientRect() : null;
    const [x, y] = rect && Math.abs(rect.width - width) < 0.5 && Math.abs(rect.height - height) < 0.5
      ? [rect.left - frame.left - root.clientLeft - tx, rect.top - frame.top - root.clientTop - ty]
      : layoutOffset(child, root);
    out.set([
      x + tx - (parseFloat(style.marginLeft) || 0), y + ty - (parseFloat(style.marginTop) || 0),
      width, height, opacityOf(style), a, b, c, d,
    ], at);
  }
}

function pairWidth(ruler, a, b) {
  return ruler.measureText(a + b).width - ruler.measureText(a).width - ruler.measureText(b).width;
}

function joins(ruler, font, a, b) {
  if (!ruler || a === "\n" || b === "\n") return false;
  const left = last.exec(a)?.[0].replace("\u00a0", " ");
  const right = first.exec(b)?.[0].replace("\u00a0", " ");
  if (!left || !right) return false;
  return remember(font.pairs, `${left}\n${right}`, () => {
    ruler.font = font.name;
    const plain = pairWidth(ruler, left, right);
    if (Math.abs(plain) < 0.01 || !("letterSpacing" in ruler)) return false;
    ruler.letterSpacing = "10px";
    const spaced = pairWidth(ruler, left, right);
    ruler.letterSpacing = "0px";
    return Math.abs(spaced - plain) >= 0.01;
  });
}

function inkRows(g) {
  const { width, height } = g.canvas;
  const data = g.getImageData(0, 0, width, height).data;
  let top = -1, bottom = -1;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (data[(y * width + x) * 4 + 3] <= 128) continue;
      if (top < 0) top = y;
      bottom = y;
      break;
    }
  }
  return top < 0 ? -1 : top * height + bottom;
}

function swaps(g, font, left, mid, right) {
  if (!g) return false;
  return remember(font.triples, `${left}\n${mid}\n${right}`, () => {
    g.font = font.name;
    const text = left + mid + right;
    const size = Math.ceil(g.measureText("M").width * 2) + 8;
    g.canvas.width = Math.min(Math.ceil(g.measureText(text).width) + 16, 2048);
    g.canvas.height = Math.min(size * 2, 512);
    g.font = font.name;
    const midAt = 8 + g.measureText(left + mid).width - g.measureText(mid).width;
    const rightAt = 8 + g.measureText(text).width - g.measureText(right).width;
    const draw = (value, x, op) => {
      g.globalCompositeOperation = op;
      g.fillText(value, x, size + 4);
    };
    draw(text, 8, "source-over");
    draw(left, 8, "destination-out");
    draw(right, rightAt, "destination-out");
    const together = inkRows(g);
    g.clearRect(0, 0, g.canvas.width, g.canvas.height);
    draw(mid, midAt, "source-over");
    return together !== inkRows(g);
  });
}

function ink(ruler, font, glyphs) {
  if (!ruler) return null;
  return remember(font.inks, glyphs, () => {
    ruler.font = font.name;
    const m = ruler.measureText(glyphs);
    return m.fontBoundingBoxAscent || m.fontBoundingBoxDescent
      ? [m.fontBoundingBoxAscent, m.fontBoundingBoxDescent, m.actualBoundingBoxAscent, m.actualBoundingBoxDescent]
      : null;
  }, 32);
}

function substitute(parts, args, at = 0) {
  let value = parts[0];
  for (let i = 1; i < parts.length; i++) value += args[at++] + parts[i];
  return value;
}

function compileFrames(text) {
  const fields = [], frames = [];
  let at = 0;
  for (const frame of text.split("\x1e")) {
    const fixed = {};
    frames.push(fixed);
    if (!frame) continue;
    for (const field of frame.split("\x1f")) {
      const eq = field.indexOf("=");
      const name = field.slice(0, eq);
      const css = field.slice(eq + 1);
      if (css.includes("@")) {
        const parts = css.split("@");
        fields.push([frames.length - 1, name, parts, at]);
        at += parts.length - 1;
      } else fixed[name] = name === "offset" ? Number(css) : css;
    }
  }
  if (!fields.length) return { args: 0, make: () => frames };
  return { args: at, make: args => {
    const live = frames.map(frame => ({ ...frame }));
    for (const [i, name, parts, at] of fields) {
      const value = substitute(parts, args, at);
      live[i][name] = name === "offset" ? Number(value) : value;
    }
    return live;
  } };
}

function browserDom(memory, wake) {
  const decoder = new TextDecoder("utf-8", { ignoreBOM: true });
  const encoder = new TextEncoder();
  let owner, buffer, bytes, ints, floats;
  function refresh() {
    const current = memory();
    // Both builds use non-shared memory: grow detaches the old buffer.
    if (owner === current && buffer?.byteLength) return;
    owner = current;
    buffer = current.buffer;
    bytes = new Uint8Array(buffer);
    ints = new Uint32Array(buffer);
    floats = new Float64Array(buffer);
  }
  function view(type, ptr, len) {
    refresh();
    const elements = type === 1 ? bytes : type === 4 ? ints : floats;
    const at = (ptr >>> 0) / type;
    return elements.subarray(at, at + Number(len));
  }
  const templates = new Map(), cssParts = new Map();
  function read(ptr, len) {
    return len ? decoder.decode(view(1, ptr, len)) : "";
  }

  const nodes = table(), motions = table(), nodeMotions = new WeakMap();
  const snapshots = new Map(), running = new Map(), where = new Map();
  function animationsOf(node) {
    return snapshots.size ? running.get(node) ?? [] : node.getAnimations();
  }
  function releaseMotion(id) {
    id >>>= 0;
    const entry = motions.get(id);
    if (!entry) return;
    entry.ids.delete(id);
    if (!entry.ids.size) nodeMotions.delete(entry.node);
    motions.drop(id);
  }
  function animation(id) {
    return motions.get(id)?.anim;
  }
  function putPose(out, at, node) {
    const style = getComputedStyle(node), transform = style.transform;
    if (transform === "none") out[at] = out[at + 1] = 0;
    else {
      const m = matrix(transform);
      out[at] = m[4];
      out[at + 1] = m[5];
    }
    out[at + 2] = opacityOf(style);
  }
  function track(node, anim, handle = true) {
    if (snapshots.size) {
      let list = running.get(node);
      if (!list) running.set(node, list = []);
      list.push(anim);
    }
    // Even unobserved WAAPI plays reject `finished` when they are interrupted.
    anim.finished.catch(() => {});
    if (!handle) return;
    let ids = nodeMotions.get(node);
    if (!ids) nodeMotions.set(node, ids = new Set());
    const id = motions.add({ anim, node, ids });
    ids.add(id);
    return id;
  }
  function play(node, fp, fl, ap, al, ep, el, tp, tl, x, y) {
    const template = read(fp, fl);
    const parsed = remember(templates, template, () => compileFrames(template));
    const args = view(8, ap, al);
    let frames = parsed.make(args);
    const timing = view(8, tp, tl);
    const ease = read(ep, el);
    const options = {
      duration: timing[0], delay: timing[1],
      easing: args.length > parsed.args ? substitute(remember(cssParts, ease, () => ease.split("@")), args, parsed.args) : ease,
      fill: fills[timing[2]], composite: timing[3] ? "add" : "replace",
    };
    const pose = x !== undefined && where.get(node);
    if (pose && !timing[3]) {
      frames = frames.map(frame => ({ ...frame }));
      const touches = new Set(frames.flatMap(Object.keys));
      for (const key of ["offset", "easing", "composite"]) touches.delete(key);
      for (const anim of animationsOf(node)) {
        if ("animationName" in anim || "transitionProperty" in anim) continue;
        if (anim.effect?.getKeyframes().some(frame => Object.keys(frame).some(key => touches.has(key)))) anim.cancel();
      }
      const firstFrame = frames[0];
      if ((frames.length === 1 && firstFrame.offset !== 0) || firstFrame.offset > 0) frames.unshift({ offset: 0 });
      if (touches.has("transform")) {
        const was = pose.transform === "none" ? "" : pose.transform;
        frames[0].transform = x || y ? `translate(${x}px, ${y}px) ${was}`.trim() : pose.transform;
        frames[0].transformOrigin = pose.transformOrigin;
      }
      if (touches.has("opacity")) frames[0].opacity = pose.opacity;
    }
    return track(node, node.animate(frames, options));
  }

  const pending = new Map();
  function later(token, schedule) {
    imports.dom_forget(token);
    const entry = { cancel: undefined };
    pending.set(token, entry);
    entry.cancel = schedule(now => {
      if (pending.get(token) !== entry) return;
      pending.delete(token);
      wake(token, now);
    });
  }
  function settled(list, token) {
    later(token, done => {
      Promise.allSettled(list.map(a => a.finished)).then(() => done(performance.now()));
    });
  }
  function finite(anim) {
    return Number.isFinite(anim.effect?.getComputedTiming().endTime)
      && anim.playState !== "finished" && anim.playState !== "idle";
  }

  const fonts = [undefined], fontIds = new Map(), fontCaches = new Map();
  const formats = new Map(), segmenters = new Map();
  let ruler, pixels, watchingFonts, range, reduced, features;
  function fontId(style) {
    const name = fontOf(style);
    const known = fontIds.get(name);
    if (known) return known;
    if (!watchingFonts && document.fonts) {
      watchingFonts = true;
      document.fonts.addEventListener("loadingdone", () => fontCaches.clear());
    }
    const id = fonts.length;
    fonts.push(name);
    fontIds.set(name, id);
    return id;
  }
  function fontCache(id) {
    return remember(fontCaches, id, () => ({
      name: fonts[id], pairs: new Map(), triples: new Map(), inks: new Map(),
    }), 32);
  }
  const get = nodes.get;
  const imports = {
    dom_make: () => nodes.add(document.createElement("span")),
    dom_make_item(newline, ptr, len) {
      const node = document.createElement(newline ? "br" : "span");
      node.setAttribute(prefix + "item", "");
      node.setAttribute(prefix + "id", read(ptr, len));
      node.setAttribute("aria-hidden", "true");
      return nodes.add(node);
    },
    dom_make_rest(ptr, len, measure) {
      const node = makeText();
      setLines(node, read(ptr, len));
      if (measure) node.style.cssText = "position:absolute;left:0;top:0;visibility:hidden";
      return nodes.add(node);
    },
    dom_insert: (parent, node, before) => get(parent).insertBefore(get(node), get(before) ?? null),
    dom_remove(id) {
      const node = get(id);
      if (!node) return;
      const ids = nodeMotions.get(node);
      // A pending wake may still hold the cancelled handle until it calls release.
      if (ids) for (const motion of ids) animation(motion)?.cancel();
      node.remove();
      nodes.drop(id);
    },
    dom_copy(id) {
      const node = get(id), copy = node.cloneNode(true);
      for (const name of copy.getAttributeNames()) if (name.startsWith(prefix)) copy.removeAttribute(name);
      copy.setAttribute("aria-hidden", "true");
      copy.style.position = "absolute";
      copy.style.pointerEvents = "none";
      node.before(copy);
      return nodes.add(copy);
    },
    dom_text: (node, ptr, len) => { get(node).textContent = read(ptr, len); },
    dom_attr: (node, np, nl, vp, vl) => get(node).setAttribute(read(np, nl), read(vp, vl)),
    dom_no_attr: (node, ptr, len) => get(node).removeAttribute(read(ptr, len)),
    dom_has_attr: (node, ptr, len) => get(node).hasAttribute(read(ptr, len)),
    dom_style(node, np, nl, cp, cl, ap, al) {
      const name = read(np, nl), css = read(cp, cl), style = get(node).style;
      const value = al ? substitute(remember(cssParts, css, () => css.split("@")), view(8, ap, al)) : css;
      if (name.includes("-")) {
        if (style.getPropertyValue(name) !== value) style.setProperty(name, value);
      } else if (style[name] !== value) style[name] = value;
    },
    dom_widths(np, nl, vp, vl) {
      const ids = view(4, np, nl), widths = view(8, vp, vl);
      for (let i = 0; i < widths.length; i++) {
        const width = widths[i];
        if (Number.isNaN(width)) continue;
        const style = get(ids[i]).style, value = `${width}px`;
        if (style.width !== value) style.width = value;
      }
    },
    dom_pin(id, ptr, len, scaled) {
      const node = get(id), style = node.style, v = view(8, ptr, len);
      node.setAttribute(prefix + "exiting", "");
      if (style.position !== "absolute") style.position = "absolute";
      if (style.pointerEvents !== "none") style.pointerEvents = "none";
      const left = `${v[0]}px`, top = `${v[1]}px`, width = `${v[2]}px`, height = `${v[3]}px`;
      if (style.left !== left) style.left = left;
      if (style.top !== top) style.top = top;
      if (style.width !== width) style.width = width;
      if (style.height !== height) style.height = height;
      const opacity = String(v[4]);
      if (style.opacity !== opacity) style.opacity = opacity;
      const transform = scaled ? `matrix(${v[5]}, ${v[6]}, ${v[7]}, ${v[8]}, 0, 0)` : "";
      if (style.transform !== transform) style.transform = transform;
    },
    dom_rects(np, nl, op, ol) {
      const ids = view(4, np, nl), out = view(8, op, ol);
      for (let i = 0; i < ids.length; i++) putRect(out, i * 4, get(ids[i]).getBoundingClientRect());
    },
    dom_poses(np, nl, op, ol) {
      const ids = view(4, np, nl), out = view(8, op, ol);
      for (let i = 0; i < ids.length; i++) putPose(out, i * 3, get(ids[i]));
    },
    dom_measure(root, np, nl, op, ol) {
      const ids = view(4, np, nl), out = view(8, op, ol);
      putRect(out, 0, get(root).getBoundingClientRect());
      for (let i = 0; i < ids.length; i++) putRect(out, i * 7 + 4, get(ids[i]).getBoundingClientRect());
      for (let i = 0; i < ids.length; i++) putPose(out, i * 7 + 8, get(ids[i]));
    },
    dom_sizes(np, nl, op, ol) {
      const ids = view(4, np, nl), out = view(8, op, ol);
      for (let i = 0; i < ids.length; i++) {
        const { width, height } = layoutSize(get(ids[i]));
        out[i * 2] = width;
        out[i * 2 + 1] = height;
      }
    },
    dom_detached: (root, np, nl, op, ol) => detached(get(root), view(4, np, nl), get, view(8, op, ol)),
    dom_layout: (node, sp, sl, op, ol) => layout(get(node), view(4, sp, sl), view(8, op, ol), range ??= document.createRange()),
    dom_letters(node, ep, el, op, ol) {
      const word = get(node), text = word.firstChild;
      const ends = view(4, ep, el), out = view(8, op, ol);
      range ??= document.createRange();
      let start = 0;
      for (let i = 0; i < ends.length; i++) {
        const end = ends[i];
        if (text?.nodeType === Node.TEXT_NODE && start < end && end <= text.length) {
          range.setStart(text, start);
          range.setEnd(text, end);
          putRect(out, i * 4, range.getBoundingClientRect());
        } else putRect(out, i * 4);
        start = end;
      }
      out[ends.length * 4] = parseFloat(word.style.width);
    },
    dom_read(id, ink, op, ol) {
      const node = get(id), style = getComputedStyle(node), out = view(8, op, ol);
      const { width, height } = layoutSize(node, style);
      const size = parseFloat(style.fontSize);
      const fade = style.getPropertyValue("--ui-morph-fade").trim();
      const ligatures = style.fontVariantLigatures || "normal";
      const contextual = ligatures !== "none" && !ligatures.includes("no-contextual");
      const common = ligatures !== "none" && (contextual || !ligatures.includes("no-common-ligatures"));
      const shaping = !!size && (!style.fontFeatureSettings || style.fontFeatureSettings === "normal");
      out[0] = size;
      out[1] = parseFloat(style.lineHeight);
      out[2] = parseFloat(fade) * (fade.endsWith("em") ? size : 1);
      out[3] = width;
      out[4] = height;
      out[5] = +common | (+contextual << 1) | (+(style.direction === "rtl") << 2) | (+shaping << 3);
      return shaping || ink ? fontId(style) : 0;
    },
    dom_rtl: id => getComputedStyle(get(id)).direction === "rtl",
    dom_line_box_height: id => get(id).offsetHeight,
    dom_features: () => features ??= +CSS.supports("height: 1lh") | (+CSS.supports("width: round(up, 1.5px, 1px)") << 1),
    dom_joins: (f, ap, al, bp, bl) => joins(ruler ??= canvas(), fontCache(f), read(ap, al), read(bp, bl)),
    dom_swaps: (f, lp, ll, mp, ml, rp, rl) => swaps(pixels ??= canvas({ willReadFrequently: true }), fontCache(f), read(lp, ll), read(mp, ml), read(rp, rl)),
    dom_ink(f, gp, gl, op, ol) {
      const metrics = ink(ruler ??= canvas(), fontCache(f), read(gp, gl));
      if (!metrics) return false;
      view(8, op, ol).set(metrics);
      return true;
    },
    dom_cut(root, ptr, len, words, ep, el) {
      const text = read(ptr, len), ends = view(4, ep, el);
      const granularity = words ? "word" : "grapheme";
      const node = get(root);
      const locale = node?.closest("[lang]")?.lang || node?.getRootNode().host?.closest("[lang]")?.lang || "en";
      const seg = typeof Intl.Segmenter === "function" && remember(segmenters, `${locale}|${granularity}`, () => {
        try { return new Intl.Segmenter(locale, { granularity }); }
        catch { return new Intl.Segmenter("en", { granularity }); }
      }, 32);
      const pieces = seg ? seg.segment(text) : words ? text.match(/\s|[^\s]+/gu) ?? [] : text;
      let at = 0, n = 0;
      for (const piece of pieces) {
        const value = seg ? piece.segment : piece;
        for (const char of value) {
          const code = char.codePointAt(0);
          at += code < 0x80 ? 1 : code < 0x800 ? 2 : code < 0x10000 ? 3 : 4;
        }
        ends[n++] = at;
      }
      return n;
    },
    dom_classes(ptr, len) {
      const text = read(ptr, len);
      return +shaped.test(first.exec(text)?.[0] ?? "")
        | (+shaped.test(last.exec(text)?.[0] ?? "") << 1)
        | (+shaped.test(text) << 2)
        | (+(/^[\p{P}\p{S}]$/u.test(text)) << 3)
        | (+symbol.test(text) << 4)
        | (+rtlLetter.test(/\p{L}/u.exec(text)?.[0] ?? "") << 5);
    },
    dom_format(value, decimals, grouped, op, ol) {
      const format = remember(formats, decimals * 2 + +grouped, () => new Intl.NumberFormat("en", {
        minimumFractionDigits: decimals, maximumFractionDigits: decimals, useGrouping: !!grouped,
      }), 32);
      return encoder.encodeInto(format.format(value), view(1, op, ol)).written;
    },
    dom_animate: (id, ...args) => play(get(id), ...args),
    dom_animate_from: (id, ...args) => play(get(id), ...args),
    dom_snapshot(id) {
      imports.dom_unsnapshot(id);
      const seen = new Set();
      snapshots.set(id, seen);
      for (const anim of get(id).getAnimations({ subtree: true })) {
        const target = anim.effect?.target;
        if (!target) continue;
        if (!seen.has(target)) {
          running.set(target, []);
          seen.add(target);
          where.delete(target);
        }
        running.get(target).push(anim);
      }
      for (const target of seen) {
        if (running.get(target).some(anim => anim.effect?.composite && anim.effect.composite !== "replace")) continue;
        const { transform, transformOrigin, opacity } = getComputedStyle(target);
        where.set(target, { transform, transformOrigin, opacity });
      }
    },
    dom_unsnapshot(id) {
      const seen = snapshots.get(id);
      if (!seen) return;
      snapshots.delete(id);
      for (const node of seen) {
        running.delete(node);
        where.delete(node);
      }
      if (!snapshots.size) running.clear();
    },
    dom_cancel_all: id => animationsOf(get(id)).forEach(anim => anim.cancel()),
    dom_share_motion(from, tp, tl) {
      const list = animationsOf(get(from)).slice();
      for (const id of view(4, tp, tl)) {
        const node = get(id);
        for (const anim of list) {
          const effect = anim.effect;
          if (!effect) continue;
          const copy = node.animate(effect.getKeyframes(), effect.getTiming());
          copy.currentTime = anim.currentTime;
          track(node, copy, false);
        }
      }
    },
    dom_cancel: id => animation(id)?.cancel(),
    dom_release: id => releaseMotion(id),
    dom_seek(id, ms) { const anim = animation(id); if (anim) anim.currentTime = ms; },
    dom_rate: (id, times) => animation(id)?.updatePlaybackRate(times),
    dom_hurry(id, ms) {
      for (const anim of animationsOf(get(id))) {
        const left = anim.effect?.getComputedTiming().endTime - (anim.currentTime ?? 0);
        if (Number.isFinite(left) && left > ms) anim.updatePlaybackRate(left / ms);
      }
    },
    dom_current: id => animation(id)?.currentTime ?? NaN,
    dom_easing: (ptr, len) => CSS.supports("transition-timing-function", read(ptr, len)),
    dom_after(ms, token) {
      later(token, done => {
        const task = setTimeout(() => done(performance.now()), ms);
        return () => clearTimeout(task);
      });
    },
    dom_frame(token) {
      later(token, done => {
        const task = requestAnimationFrame(done);
        return () => cancelAnimationFrame(task);
      });
    },
    dom_settled(ap, al, token) {
      const list = [];
      for (const id of view(4, ap, al)) {
        const anim = animation(id);
        if (anim) list.push(anim);
      }
      settled(list, token);
    },
    dom_idle(id, deep, token) {
      const node = get(id);
      const list = (deep ? node.getAnimations({ subtree: true }) : animationsOf(node)).filter(finite);
      if (!list.length) return false;
      settled(list, token);
      return true;
    },
    dom_idle_many(np, nl, tp, tl) {
      const ids = view(4, np, nl), tokens = view(4, tp, tl);
      const roots = new Map(), byNode = new Map();
      for (const id of ids) {
        const node = get(id), root = node.getRootNode();
        roots.set(root, roots.has(root) ? null : node);
        byNode.set(node, []);
      }
      for (const [root, single] of roots) {
        // Include pseudo-element animations even when the root has only one leaver.
        const searchable = root.nodeType === Node.DOCUMENT_NODE || (root.nodeType === Node.DOCUMENT_FRAGMENT_NODE && root.host);
        const list = single && searchable
          ? single.getAnimations({ subtree: true }) : root.getAnimations?.() ?? [];
        for (const anim of list) {
          const waiting = byNode.get(anim.effect?.target);
          if (waiting && finite(anim)) waiting.push(anim);
        }
      }
      for (let i = 0; i < ids.length; i++) settled(byNode.get(get(ids[i])), tokens[i]);
    },
    dom_forget(token) {
      pending.get(token)?.cancel?.();
      pending.delete(token);
    },
    dom_now: () => performance.now(),
    dom_random: () => Math.random(),
    dom_state: () => +((reduced ??= matchMedia("(prefers-reduced-motion: reduce)")).matches) | (+document.hidden << 1),
    dom_event(id, kind) {
      const node = get(id);
      const target = node.getRootNode().host ?? node;
      // User handlers may remove the element or write a new value. Don't re-enter Wasm.
      queueMicrotask(() => target.dispatchEvent(new CustomEvent(events[kind], { bubbles: true, composed: true })));
    },
  };
  return {
    imports, nodes,
    bytes: (ptr, len) => view(1, ptr, len),
    end() {
      snapshots.clear();
      running.clear();
      where.clear();
      range = undefined;
    },
    stop() {
      for (const token of pending.keys()) imports.dom_forget(token);
    },
  };
}

// blood-web owns the light DOM (the initial text and each update). The engine
// owns the shadow DOM, so neither hydration nor setting textContent touches it.
function installMorph(baseUrl, fullUrl, css) {
  const optionsAttr = "data-ui-morph-options";
  const cursorAttr = "data-ui-morph-cursor";
  const classic = /^(?:classic|fade|scale|numbers|groups)?(?:\||$)/;
  const needsEffects = options => options.split("\n").some(line =>
    line.startsWith("plugin=") && !classic.test(line.slice(7)));
  const encoder = new TextEncoder();
  const queued = new Set(), active = new Map(), observers = new WeakMap();
  let scheduled = false, sheet;
  const base = { url: baseUrl }, full = { url: fullUrl };

  function restore(el) {
    if (el.shadowRoot) el.shadowRoot.replaceChildren(document.createElement("slot"));
  }

  function fail(engine, error) {
    if (engine.failed) return;
    engine.failed = true;
    engine.dom.stop();
    for (const [el, state] of active) {
      if (state.engine !== engine) continue;
      for (const animation of state.root.getAnimations({ subtree: true })) animation.cancel();
      restore(el);
      active.delete(el);
    }
    engine.wasm = engine.dom = undefined;
    console.error("ui-morph:", error);
    schedule();
  }

  function load(engine) {
    if (engine.loading) return;
    const dom = browserDom(() => engine.wasm.memory, (token, now) => {
      try { engine.wasm.morph_wake(engine.handle, token, now); }
      catch (error) { fail(engine, error); }
      finally { dom.end(); }
    });
    engine.dom = dom;
    engine.ptr = engine.capacity = 0;
    engine.loading = (async () => {
      const response = await fetch(engine.url);
      if (!response.ok) throw new Error(`WebAssembly fetch failed: HTTP ${response.status}`);
      const imports = { env: dom.imports };
      const { instance } = typeof WebAssembly.instantiateStreaming === "function"
        && response.headers.get("content-type")?.includes("application/wasm")
        ? await WebAssembly.instantiateStreaming(response, imports)
        : await WebAssembly.instantiate(await response.arrayBuffer(), imports);
      const wasm = engine.wasm = instance.exports;
      wasm.__wasm_call_ctors?.();
      engine.handle = wasm.morph_start((Math.random() * 2 ** 32) >>> 0);
      schedule();
    })().catch(error => fail(engine, error));
  }

  function schedule(el) {
    if (el) queued.add(el);
    if (scheduled || !queued.size) return;
    scheduled = true;
    queueMicrotask(flush);
  }

  function write(engine, a, b = "") {
    const { wasm, dom } = engine;
    const need = 3 * (a.length + b.length);
    if (need > engine.capacity) {
      if (engine.ptr) wasm.blood_free(engine.ptr, engine.capacity);
      engine.capacity = Math.max(need, engine.capacity * 2, 256);
      engine.ptr = wasm.blood_alloc(engine.capacity, 16) >>> 0;
      if (!engine.ptr) throw new Error("WebAssembly input allocation failed");
    }
    const { ptr, capacity } = engine;
    const size = a ? encoder.encodeInto(a, dom.bytes(ptr, capacity)).written : 0;
    const at = ptr + size;
    const rest = b ? encoder.encodeInto(b, dom.bytes(at, capacity - size)).written : 0;
    return [ptr, size, at, rest];
  }

  function close(el, { engine, id }) {
    try {
      engine.wasm.morph_close(engine.handle, id);
      engine.dom.imports.dom_remove(id);
    } catch (error) { fail(engine, error); }
    active.delete(el);
  }

  function flush() {
    scheduled = false;
    // Choose once for the initial batch, including plain text on a page with effects.
    if (!base.loading && !full.loading) {
      for (const el of queued) {
        if (el.isConnected && needsEffects(el.getAttribute(optionsAttr) ?? "")) {
          load(full);
          break;
        }
      }
    }
    for (const el of queued) {
      const state = active.get(el);
      if (!el.isConnected) {
        queued.delete(el);
        if (state) close(el, state);
        continue;
      }
      const options = el.getAttribute(optionsAttr) ?? "";
      const defaultEngine = base.loading || !full.loading || full.failed ? base : full;
      const wantsFull = state?.engine === full || (state?.options !== options && needsEffects(options));
      const engine = wantsFull ? full : state?.engine ?? defaultEngine;
      if (!engine.wasm && !engine.failed) {
        load(engine);
        continue;
      }
      queued.delete(el);
      if (engine.failed) {
        if (state) close(el, state);
        restore(el);
        continue;
      }
      try {
        const { wasm, handle, dom } = engine;
        const text = el.textContent;
        if (!state || state.engine !== engine) {
          if (state) close(el, state);
          if (!sheet) {
            sheet = new CSSStyleSheet();
            sheet.replaceSync(css);
          }
          const shadow = el.shadowRoot ?? el.attachShadow({ mode: "open" });
          shadow.adoptedStyleSheets = [sheet];
          const root = document.createElement("span");
          if (el.hasAttribute("dir")) root.setAttribute("dir", el.getAttribute("dir"));
          root.textContent = text;
          shadow.replaceChildren(root);
          const id = dom.nodes.add(root);
          active.set(el, { id, root, options, text, engine });
          wasm.morph_open(handle, id, ...write(engine, options, text));
          engine.changed = true;
        } else {
          if (options !== state.options) {
            wasm.morph_configure(handle, state.id, ...write(engine, options).slice(0, 2));
            state.options = options;
            engine.changed = true;
          }
          if (text !== state.text) {
            const cursor = el.getAttribute(cursorAttr);
            wasm.morph_update(handle, state.id, ...write(engine, text).slice(0, 2), cursor === null ? -1 : Number(cursor) | 0);
            state.text = text;
            engine.changed = true;
          }
        }
      } catch (error) { fail(engine, error); }
    }
    for (const engine of [base, full]) {
      try {
        if (engine.changed && !engine.failed) engine.wasm.morph_flush(engine.handle);
      } catch (error) { fail(engine, error); }
      finally {
        engine.changed = false;
        engine.dom?.end();
      }
    }
  }

  return {
    connect(el) {
      if (observers.has(el)) return;
      const observer = new MutationObserver(() => schedule(el));
      observer.observe(el, {
        childList: true, characterData: true, subtree: true, attributes: true,
        attributeFilter: [optionsAttr],
      });
      observers.set(el, observer);
      schedule(el);
    },
    disconnect(el) {
      observers.get(el)?.disconnect();
      observers.delete(el);
      schedule(el);
    },
  };
}

export { browserDom, installMorph };
