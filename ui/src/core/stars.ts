import { shouldRegenerateStarField, type StarFieldResizeSnapshot } from "./stars-resize.js";
import {
  DEFAULT_STAR_GENERATION,
  generateStars,
  paintStarField,
  readPalette,
  type Palette,
  type Star,
  type StarGenerationOptions,
} from "./stars-scene.js";

export type StarsOptions = Partial<StarGenerationOptions> & {
  /** Takes the star colours from this element's theme. Defaults to `<html>`. */
  themeFrom?: Element | null;
};

export type Stars = {
  destroy(): void;
  pause(): void;
  resume(): void;
  /** Reads the theme's colours again. A changed `data-ui-theme` is noticed without it. */
  refresh(): void;
};

type Scene = StarFieldResizeSnapshot & {
  readonly introStartedAt: number | null;
  readonly palette: Palette | null;
  readonly stars: readonly Star[];
};

/** About 30 a second is plenty for this slow movement. */
const FRAME_MS = 33;

/** The fade-in plays once per tab, not on every refresh. */
const claimIntro = () => {
  try {
    if (sessionStorage.getItem("ui-stars-intro")) return false;
    sessionStorage.setItem("ui-stars-intro", "1");
    return true;
  } catch {
    return false;
  }
};

/** Wall-clock time, so the rotation carries on across refreshes. */
const now = () => performance.timeOrigin + performance.now();

export function mountStars(canvas: HTMLCanvasElement, options: StarsOptions = {}): Stars {
  const { themeFrom, ...given } = options;
  const context = canvas.getContext("2d");
  if (!context) return { destroy() {}, pause() {}, resume() {}, refresh() {} };
  const ctx = context;

  const generation: StarGenerationOptions = {
    allStarsTwinkle: given.allStarsTwinkle ?? DEFAULT_STAR_GENERATION.allStarsTwinkle,
    maxTwinkleSpeed: given.maxTwinkleSpeed ?? DEFAULT_STAR_GENERATION.maxTwinkleSpeed,
    minTwinkleSpeed: given.minTwinkleSpeed ?? DEFAULT_STAR_GENERATION.minTwinkleSpeed,
    starDensity: given.starDensity ?? DEFAULT_STAR_GENERATION.starDensity,
    twinkleProbability: given.twinkleProbability ?? DEFAULT_STAR_GENERATION.twinkleProbability,
  };
  const palette = () => readPalette(themeFrom ?? document.documentElement);
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
  const coarsePointer = matchMedia("(pointer: coarse)");
  const listeners = new AbortController();

  let scene: Scene = { devicePixelRatio: 1, hasStars: false, height: 0, width: 0, introStartedAt: null, palette: null, stars: [] };
  let frame: number | null = null;
  let lastFrame = 0;
  let paused = false;
  let navigating = false;

  const paint = (timestamp: number) => {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    paintStarField({ ...scene, ctx, reducedMotion: reducedMotion.matches, timestamp });
  };

  const render = (timestamp: number) => {
    frame = null;
    if (paused || navigating) return;
    if (timestamp - lastFrame >= FRAME_MS) {
      lastFrame = timestamp;
      paint(performance.timeOrigin + timestamp);
      // Nothing moves under reduced motion, so one painted frame is enough.
      if (reducedMotion.matches) return;
    }
    start();
  };

  const start = () => {
    frame ??= requestAnimationFrame(render);
  };

  const resize = () => {
    const rect = canvas.getBoundingClientRect();
    const next: StarFieldResizeSnapshot = {
      devicePixelRatio: devicePixelRatio || 1,
      hasStars: scene.hasStars,
      height: rect.height || innerHeight,
      width: rect.width || innerWidth,
    };

    // Setting the size clears the canvas even when it is the same.
    const width = Math.floor(next.width * next.devicePixelRatio);
    const height = Math.floor(next.height * next.devicePixelRatio);
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
    }
    ctx.setTransform(next.devicePixelRatio, 0, 0, next.devicePixelRatio, 0, 0);

    if (shouldRegenerateStarField(scene, next, coarsePointer.matches ? "coarse" : "fine")) {
      const colours = palette();
      const intro = !scene.hasStars && !reducedMotion.matches && claimIntro();
      const stars = generateStars({ ...next, generation, palette: colours });
      scene = { ...next, hasStars: stars.length > 0, introStartedAt: intro ? now() : null, palette: colours, stars };
    }
    paint(now());
  };

  const refresh = () => {
    const colours = palette();
    if (scene.palette && Object.values(colours).join() === Object.values(scene.palette).join()) return;
    scene = { ...scene, palette: colours, stars: generateStars({ ...scene, generation, palette: colours }) };
    paint(now());
  };

  resize();
  const resizes = new ResizeObserver(resize);
  resizes.observe(canvas);
  const themes = new MutationObserver(refresh);
  themes.observe(document.documentElement, { attributeFilter: ["data-ui-theme"], subtree: true });

  const { signal } = listeners;
  reducedMotion.addEventListener("change", start, { signal });
  // Astro's page transition must not capture a canvas that redraws every frame.
  document.addEventListener("astro:before-preparation", () => (navigating = true), { signal });
  document.addEventListener(
    "astro:after-swap",
    () => {
      navigating = false;
      start();
    },
    { signal },
  );
  start();

  return {
    destroy() {
      if (frame !== null) cancelAnimationFrame(frame);
      resizes.disconnect();
      themes.disconnect();
      listeners.abort();
    },
    pause() {
      paused = true;
    },
    resume() {
      paused = false;
      start();
    },
    refresh,
  };
}
