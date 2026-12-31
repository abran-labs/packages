export type Star = {
  readonly baseOpacity: number;
  /** Position at rotation zero, relative to the galaxy centre, so one matrix turns the whole field. */
  readonly baseX: number;
  readonly baseY: number;
  readonly radius: number;
  readonly spawnDelayMs: number;
  readonly tone: string;
  readonly twinkleOffset: number;
  readonly twinkleSpeed: number | null;
};

export type Palette = {
  readonly foreground: string;
  readonly muted: string;
  readonly primary: string;
};

export type StarGenerationOptions = {
  readonly allStarsTwinkle: boolean;
  readonly maxTwinkleSpeed: number;
  readonly minTwinkleSpeed: number;
  /** Stars per square pixel. */
  readonly starDensity: number;
  readonly twinkleProbability: number;
};

export const DEFAULT_STAR_GENERATION: StarGenerationOptions = {
  allStarsTwinkle: false,
  maxTwinkleSpeed: 0.85,
  minTwinkleSpeed: 0.28,
  starDensity: 0.00029,
  twinkleProbability: 0.4,
};

const DEFAULT_PALETTE: Palette = { foreground: "#e4e6ea", muted: "#96989d", primary: "#77a0dc" };

/** Radians per millisecond: about 13 minutes a turn. */
const ROTATION_SPEED = 0.000008;
const MAX_STAR_COUNT = 1150;
const SPAWN_SPREAD_MS = 1400;
const SPAWN_FADE_MS = 480;
const CULL_MARGIN = 8;
const TAU = Math.PI * 2;

/** The same sky on every visit. */
const createRandom = () => {
  let seed = 7;
  return () => {
    seed = (seed * 48271) % 2147483647;
    return seed / 2147483647;
  };
};

export const readPalette = (element: Element): Palette => {
  const styles = getComputedStyle(element);
  const read = (name: string) => styles.getPropertyValue(name).trim();
  return {
    foreground: read("--ui-foreground") || DEFAULT_PALETTE.foreground,
    muted: read("--ui-muted-foreground") || DEFAULT_PALETTE.muted,
    primary: read("--ui-primary") || DEFAULT_PALETTE.primary,
  };
};

const getCentre = (width: number, height: number) => ({ x: width + height * 0.1, y: height * 1.5 });

const getDistanceRange = (width: number, height: number) => {
  const centre = getCentre(width, height);
  const distances = [0, width].flatMap((x) => [0, height].map((y) => Math.hypot(x - centre.x, y - centre.y)));
  return { min: Math.min(...distances) * 0.82, max: Math.max(...distances) * 1.06 };
};

type StarFieldSpec = {
  readonly generation: StarGenerationOptions;
  readonly height: number;
  readonly palette: Palette;
  readonly width: number;
};

export const generateStars = ({ width, height, palette, generation }: StarFieldSpec): Star[] => {
  const random = createRandom();
  const between = (min: number, max: number) => min + random() * (max - min);

  const area = width * height;
  const { min, max } = getDistanceRange(width, height);
  const visible = Math.floor(area * generation.starDensity);
  const ringScale = (Math.PI * (max * max - min * min)) / Math.max(area, 1);
  const count = Math.min(MAX_STAR_COUNT, Math.max(visible, Math.floor(visible * ringScale)));

  return Array.from({ length: count }, () => {
    const angle = random() * TAU;
    const distance = Math.sqrt(between(min * min, max * max));
    const toneRoll = random();
    const radiusRoll = random();
    const opacityRoll = random();
    const twinkles = generation.allStarsTwinkle || random() < generation.twinkleProbability;

    return {
      baseOpacity: opacityRoll < 0.7 ? between(0.35, 0.62) : between(0.62, 0.92),
      baseX: Math.cos(angle) * distance,
      baseY: Math.sin(angle) * distance,
      radius: radiusRoll < 0.78 ? between(0.45, 0.9) : radiusRoll < 0.97 ? between(0.9, 1.35) : between(1.35, 1.7),
      spawnDelayMs: random() * SPAWN_SPREAD_MS,
      tone: toneRoll < 0.7 ? palette.foreground : toneRoll < 0.92 ? palette.muted : palette.primary,
      twinkleOffset: between(0, TAU),
      twinkleSpeed: twinkles ? between(generation.minTwinkleSpeed, generation.maxTwinkleSpeed) : null,
    };
  });
};

type PaintStarFieldInput = {
  readonly ctx: CanvasRenderingContext2D;
  readonly height: number;
  readonly introStartedAt: number | null;
  readonly reducedMotion: boolean;
  readonly stars: readonly Star[];
  readonly timestamp: number;
  readonly width: number;
};

export const paintStarField = ({ ctx, stars, timestamp, width, height, reducedMotion, introStartedAt }: PaintStarFieldInput) => {
  const centre = getCentre(width, height);
  const rotation = reducedMotion ? 0 : timestamp * ROTATION_SPEED;
  const cos = Math.cos(rotation);
  const sin = Math.sin(rotation);
  const introAge = reducedMotion || introStartedAt === null ? Infinity : timestamp - introStartedAt;
  const twinklePhase = timestamp * 0.0009;

  let tone = "";
  for (const star of stars) {
    const x = centre.x + star.baseX * cos - star.baseY * sin;
    if (x < -CULL_MARGIN || x > width + CULL_MARGIN) continue;
    const y = centre.y + star.baseX * sin + star.baseY * cos;
    if (y < -CULL_MARGIN || y > height + CULL_MARGIN) continue;

    const spawned = Math.min(1, (introAge - star.spawnDelayMs) / SPAWN_FADE_MS);
    if (spawned <= 0) continue;
    const spawnAlpha = 1 - (1 - spawned) ** 3;
    const pulse =
      reducedMotion || star.twinkleSpeed === null
        ? 1
        : 0.82 + ((Math.sin(twinklePhase * star.twinkleSpeed + star.twinkleOffset) + 1) / 2) * 0.24;

    // Setting fillStyle parses the colour, so only do it when the colour changes.
    if (star.tone !== tone) ctx.fillStyle = tone = star.tone;
    ctx.globalAlpha = Math.min(0.95, star.baseOpacity * pulse * spawnAlpha);
    ctx.beginPath();
    ctx.arc(x, y, star.radius, 0, TAU);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
};
