// Follows links without loading a new document: the header and the stars go on, and what comes
// after the header is swapped. blood-web can't do this itself, because it never starts islands in
// HTML that arrives later. Without this file, or when a page doesn't fit, links load as usual.
// `target="_self"` on a link always loads it.

const KEEP_MS = 30000;
const NAV = ".ui-nav a[href], .ui-sheet__list a[href], .ui-sidenav a[href]";

const header = document.querySelector(".ui-header");
// Cloudflare can add its analytics beacon to a document but omit it from the same URL fetched as HTML.
const files = (doc) =>
  [...doc.querySelectorAll('link[rel="stylesheet"], script[src]:not([data-cf-beacon])')]
    .map((e) => e.getAttribute("href") ?? e.getAttribute("src")).join("\n");
const here = () => location.pathname + location.search;

if (header) start();

// Called with the addresses of `assets/morph.js` and Torph. Pages without a `<ui-morph>` never fetch them.
function loadMorph(...files) {
  let ready, morph;
  customElements.define("ui-morph", class extends HTMLElement {
    async connectedCallback() {
      ready ??= Promise.all(files.map((file) => import(file))).then(([m]) => (morph = m));
      await ready;
      if (this.isConnected) morph.connect(this);
    }
    disconnectedCallback() {
      morph?.disconnect(this);
    }
  });
}

function start() {
  const ownFiles = files(document);
  const ownText = header.textContent;
  const boot = document.querySelector('script[src*="/blood-boot."]')?.src;
  const pages = new Map();
  let shown = here();
  let turn = 0;
  let saving = 0;

  const status = document.createElement("div");
  status.className = "ui-visually-hidden";
  status.setAttribute("role", "status");
  document.body.append(status);

  function load(href) {
    const kept = pages.get(href);
    if (kept && performance.now() - kept.at < KEEP_MS) return kept.page;
    const page = fetch(href, { headers: { Accept: "text/html" } }).then(async (res) => {
      if (!res.ok || !res.headers.get("content-type")?.startsWith("text/html")) {
        res.body?.cancel();
        throw new Error("not a page");
      }
      return { url: res.url, html: await res.text() };
    });
    pages.set(href, { at: performance.now(), page });
    page.catch(() => pages.delete(href));
    return page;
  }

  function linkOf(event) {
    const a = event.target?.closest?.("a[href]");
    if (!a || a.target || a.hasAttribute("download") || a.origin !== location.origin) return null;
    // Signing in or out changes the header, and must never be fetched ahead.
    if (a.closest(".ui-header__account") && !a.matches(NAV)) return null;
    if (/\.(?!html?$)\w+$/i.test(a.pathname)) return null;
    return a;
  }

  const after = (el) => {
    const out = [];
    for (let n = el.nextSibling; n; n = n.nextSibling) out.push(n);
    return out;
  };

  /** False when the page has another header or other files. */
  function swap(html) {
    const doc = new DOMParser().parseFromString(html, "text/html");
    const next = doc.querySelector(".ui-header");
    if (!next || next.textContent !== ownText || files(doc) !== ownFiles) return false;
    const links = header.querySelectorAll("a");
    const nextLinks = next.querySelectorAll("a");
    if (links.length !== nextLinks.length) return false;

    const old = after(header);
    const islands = window.__bwIslands ?? [];
    for (let i = islands.length - 1; i >= 0; i--) {
      if (old.some((n) => n.contains(islands[i].root))) islands.splice(i, 1)[0].unmount();
    }
    // The script that does this in `footer` only runs when a page loads the usual way.
    for (const el of doc.querySelectorAll(".ui-footer__year")) el.textContent = new Date().getFullYear();
    header.after(...after(next));
    for (const n of old) n.remove();

    links.forEach((a, i) => {
      // The bar's own island marks its links.
      if (a.closest(".ui-nav")) return;
      for (const name of ["href", "aria-current"]) {
        const value = nextLinks[i].getAttribute(name);
        if (value === null) a.removeAttribute(name);
        else a.setAttribute(name, value);
      }
    });
    for (const at of ['meta[name="description"]', 'link[rel="canonical"]']) {
      const [a, b] = [document.head.querySelector(at), doc.head.querySelector(at)];
      if (a && b) a.replaceWith(b);
    }
    document.title = doc.title;
    status.textContent = doc.title;
    return true;
  }

  const remember = () => {
    clearTimeout(saving);
    history.replaceState({ ...history.state, uiY: scrollY }, "");
  };

  /** `back`: the address has changed already, and `y` is where that page was scrolled to. */
  async function show(href, back, y = 0) {
    const mine = ++turn;
    const page = await load(href).catch(() => null);
    if (mine !== turn) return;
    if (!page || !swap(page.html)) {
      if (back) location.reload();
      else location.assign(href);
      return;
    }
    if (!back) {
      remember();
      history.pushState({}, "", page.url + new URL(href).hash);
    }
    shown = here();
    // Tells the bar where the page is now.
    dispatchEvent(new PopStateEvent("popstate", { state: history.state }));
    const target = !back && location.hash ? document.getElementById(decodeURIComponent(location.hash.slice(1))) : null;
    if (target) target.scrollIntoView({ behavior: "instant" });
    else scrollTo({ top: y, behavior: "instant" });
    if (boot) (await import(boot)).bootAll();
  }

  addEventListener("click", (event) => {
    if (event.defaultPrevented || event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const a = linkOf(event);
    if (!a) return;
    if (a.pathname + a.search === shown) {
      // Re-selecting the current page also cancels a pending navigation.
      // Leave fragment links and links outside the navigation to the browser.
      if (!a.hash && a.href === location.href && a.matches(`${NAV}, .ui-header__brand`)) {
        event.preventDefault();
        turn++;
        scrollTo({ top: 0, behavior: "instant" });
      }
      return;
    }
    event.preventDefault();
    show(a.href, false);
  }, true);

  for (const type of ["pointerover", "pointerdown", "focusin"]) {
    addEventListener(type, (event) => {
      const a = linkOf(event);
      if (a?.matches(NAV) && a.pathname + a.search !== shown) load(a.href).catch(() => {});
    }, { capture: true, passive: true });
  }

  addEventListener("popstate", (event) => {
    if (!event.isTrusted) return;
    clearTimeout(saving);
    const y = event.state?.uiY;
    if (here() !== shown) show(location.href, true, y);
    else {
      turn++;
      if (y !== undefined) scrollTo({ top: y, behavior: "instant" });
    }
  });

  addEventListener("scroll", () => {
    clearTimeout(saving);
    saving = setTimeout(remember, 100);
  }, { passive: true });

  // The browser would scroll the old page. On a reload it does know best.
  history.scrollRestoration = "manual";
  addEventListener("pagehide", () => { history.scrollRestoration = "auto"; });
  addEventListener("pageshow", () => { history.scrollRestoration = "manual"; });
}
