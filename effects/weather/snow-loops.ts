import { defineEffect, fade, keys, TAU } from '../../core/index.ts';
import type { Fx, Vec2 } from '../../core/index.ts';

type SnowLoopParam = 'count' | 'loopSize' | 'width' | 'fall' | 'spread' | 'sway' | 'curl' | 'flakes';

const PERIOD = 3;
const RELEASE = 0.65;

function snowLoops(fx: Fx<SnowLoopParam>, calm: boolean): void {
  const p = fx.p;
  const flat = fx.look.solid > 0;
  const soft = fx.look.edge > 0.2;
  const softMote = 1 + 0.65 * fx.look.edge;
  const flatSpriteScale = flat ? 1 / Math.sqrt(fx.look.chunk) : 1;

  const g = fx.look.gravity;
  const gClamp = Math.max(-1.15, Math.min(1.15, g));
  const floatMix = 1 - Math.min(1, Math.abs(g));
  const gSign = g < 0 ? -1 : 1;
  const windDrift = Math.max(-0.85, Math.min(0.85, fx.look.wind * 0.025));

  const n = Math.max(2, Math.round(p.count * Math.sqrt(fx.intensity)));
  const startPhase = fx.rand.next();

  const closeRibbon = flat
    ? {
        size: keys([0, 1], [0.22, 0.68], [0.34, 0]),
        alpha: keys([0, 1], [0.34, 1], [0.46, 0]),
      }
    : {
        size: keys([0, 1], [0.25, 0.65], [0.68, 0]),
        alpha: keys([0, 1], [0.35, 0.8], [0.74, 0]),
      };
  const closeSprite = flat
    ? {
        size: keys([0, 1], [0.2, 0.55], [0.35, 0]),
        alpha: keys([0, 1], [0.35, 1], [0.48, 0]),
      }
    : {
        size: keys([0, 1], [0.25, 0.6], [0.7, 0]),
        alpha: keys([0, 1], [0.35, 0.8], [0.76, 0]),
      };

  const loopFade = fade(0.16, 0.2);

  for (let i = 0; i < n; i++) {
    const lane = (((i * 0.61803398875 + 0.28) % 1) - 0.5) * 2;
    const floatLane = (((i * 0.38196601125 + 0.19) % 1) - 0.5) * 2;
    const offset = (startPhase + i / n) % 1;
    const phase = fx.rand.next() * TAU;
    const rScale = i === 0 ? 1 : 0.72 + 0.38 * fx.rand.next();
    const rx = p.loopSize * rScale;
    const ry = rx * (0.56 + 0.22 * fx.rand.next());
    const bank0 = (fx.rand.next() - 0.5) * 0.72;
    const spinSign = i % 2 === 0 ? 1 : -1;
    const baseT = 0.14 + 0.72 * ((i + 0.5) / n);

    const baseWidth = p.width * (0.85 + 0.25 * (1 - Math.abs(lane))) * (flat ? 1.56 : 1.18);
    const age = (u: number): number => (u + offset) % 1;
    const weight = (u: number): number => {
      const env = calm ? 0.84 + 0.14 * Math.sin(TAU * u + phase) : loopFade(age(u));
      if (flat && env < 0.26) return 0;
      return baseWidth * env;
    };

    const floatSpanY = Math.max(p.fall * 0.44, p.spread * 0.85);
    const path = (s: number, u: number): Vec2 => {
      const t = calm ? baseT + 0.04 * Math.sin(TAU * u + phase) : age(u);
      const driftX = (t - 0.5) * windDrift;
      const swayX = p.sway * (calm ? 0.18 : 1) * Math.sin(TAU * t + phase);
      const cx = p.spread * lane + swayX + driftX;

      const fallY = (0.5 - t) * p.fall * gClamp;
      const floatY = floatLane * floatSpanY + 0.22 * p.sway * Math.sin(TAU * t + phase * 1.4);
      const cy = fallY * (1 - floatMix) + floatY * floatMix;

      const spinRate = calm ? 0.14 : 0.65;
      const theta = (s - 0.5) * TAU * 1.28 + phase + spinSign * spinRate * TAU * t;
      const radMod = 1 + 0.22 * p.curl * Math.sin(2 * theta - phase);
      const tailSweep = (0.34 + 0.28 * p.curl) * rx * (s - 0.5);
      const lx = rx * radMod * Math.cos(theta) + tailSweep;
      const ly =
        ry * radMod * Math.sin(theta) +
        0.38 * p.curl * ry * Math.sin(2 * theta + phase) +
        0.2 * ry * (s - 0.5);

      const bank = bank0 + (calm ? 0.07 : 0.28) * Math.sin(TAU * t + phase * 1.3);
      const cb = Math.cos(bank);
      const sb = Math.sin(bank);
      return [cx + lx * cb - ly * sb, cy + lx * sb + ly * cb];
    };

    const taper = (s: number): number =>
      Math.pow(Math.sin(Math.PI * s), flat ? 0.18 : 0.28) * (0.82 + 0.24 * Math.sin(TAU * s + 0.7));

    const ribbonBase = {
      path,
      segments: 21,
      head: 1,
      tail: 0,
      taper,
      close: closeRibbon,
    };

    fx.ribbon({
      ...ribbonBase,
      name: 'loopAura',
      width: (u) => weight(u) * (flat ? 1.62 : 2.85),
      color: ['secondary', 'secondary', 'accent', 'secondary'],
      alpha: flat ? 1 : 0.54,
      glow: soft ? 0.74 : 0,
    });

    fx.ribbon({
      ...ribbonBase,
      name: 'loops',
      width: weight,
      color: ['primary', 'core', 'primary', 'accent', 'core'],
      alpha: 1,
      glow: soft ? 0.96 : 0,
    });
  }

  fx.light({
    name: 'loopAura',
    color: 'primary',
    radius: p.spread + p.loopSize * 1.5,
    intensity: (u) => (calm ? 0.42 : 0.48 + 0.14 * Math.sin(TAU * u)),
    close: { alpha: keys([0, 1], [0.4, 0.5], [0.75, 0]) },
  });

  const motion = calm ? 0.25 : 1;
  const flakeSpawnW = Math.max(1.0, p.spread * 2.1);
  const flakeSpawnH = Math.max(0.8, p.fall * 0.78);

  fx.sprites({
    name: 'flakes',
    sprite: 'mote',
    rate: p.flakes * fx.intensity,
    life: [1.0, 1.5],
    from: { shape: 'box', w: flakeSpawnW, h: flakeSpawnH, at: [0, gSign * p.fall * 0.16] },
    dir: -Math.PI / 2,
    spread: 0.55,
    speed: [0.15 * motion, 0.45 * motion],
    drag: 1.9,
    gravity: [0, -2.1 * motion],
    wobble: { amp: 0.38 * p.sway * motion, freq: 0.85 },
    size: [0.095 * softMote * flatSpriteScale, 0.18 * softMote * flatSpriteScale],
    sizeOver: fade(0.18, 0.3),
    alpha: flat ? 1 : 0.94,
    alphaOver: fade(0.2, 0.32),
    color: ['accent', 'primary', 'core'],
    glow: soft ? 0.82 : 0,
    close: closeSprite,
  });

  fx.sprites({
    name: 'glints',
    sprite: 'flare',
    rate: Math.max(2, p.flakes * 0.52) * fx.intensity,
    life: [0.5, 1.0],
    from: { shape: 'box', w: flakeSpawnW * 0.96, h: Math.max(0.8, p.fall * 0.85) },
    dir: -Math.PI / 2,
    spread: 0.7,
    speed: [0.1 * motion, 0.32 * motion],
    drag: 2.0,
    gravity: [0, -1.05 * motion],
    rot: [0, TAU],
    spin: calm ? [-0.35, 0.35] : [-1.8, 1.8],
    size: [0.095 * flatSpriteScale, 0.175 * flatSpriteScale],
    sizeOver: fade(0.24, 0.34),
    alpha: flat ? 1 : 0.95,
    alphaOver: fade(0.26, 0.38),
    color: ['accent', 'secondary', 'core'],
    glow: soft ? 0.88 : 0,
    close: closeSprite,
  });

  fx.sound('sparkle', { loop: true, volume: 0.12, pitch: 1.18 });
}

export default defineEffect({
  id: 'weather.snow-loops',
  title: 'Glowing snow loops',
  category: 'weather',
  use: 'Place over a winter or dreamscape scene to drift luminous snow loops and flakes gently downward.',
  find: {
    en: [
      'glowing snow loops drifting down',
      'falling snow ribbons',
      'luminous frost loops',
      'floating liquid glaze loops drifting',
      'drifting glowing rings',
    ],
    zh: ['飘落的发光雪环', '下雪光带', '漂浮液态釉环', '发光冰丝环'],
  },
  events: ['weather.snow', 'ambient.dust'],
  elemental: true,
  timing: 'loop',
  duration: PERIOD,
  release: RELEASE,
  extent: 2.95,
  extentMax: 4.9,
  kind: 'trail',
  objects: [],
  params: {
    count: { default: 6, min: 3, max: 9, about: 'Number of drifting glowing loops.' },
    loopSize: { default: 0.8, min: 0.45, max: 1.08, about: 'Radius of each drifting loop.' },
    width: { default: 0.145, min: 0.09, max: 0.21, about: 'Ribbon thickness of each loop.' },
    fall: { default: 3.4, min: 0.8, max: 4.2, about: 'Vertical distance each loop drifts through one cycle.' },
    spread: { default: 1.65, min: 0.65, max: 2.1, about: 'Horizontal spread across which the loops drift.' },
    sway: { default: 0.4, min: 0.12, max: 0.72, about: 'Side-to-side drift and sway of the loops.' },
    curl: { default: 0.36, min: 0.06, max: 0.72, about: 'Ribbon wave and curl twist along each loop.' },
    flakes: { default: 15, min: 4, max: 28, about: 'Glowing snowflakes and glints shed per second.' },
  },
  variants: {
    liquidGlaze: {
      about: 'Glossy pearlescent liquid glaze loops floating lazily with drifting droplets.',
      colors: ['#ff6db8', '#22d0e6', '#ffb84d', '#fff4e0'],
      gravity: 0.12,
      speed: 0.72,
      glow: 0.82,
      shapes: { mote: 'drop', flare: 'disc' },
      params: { count: 6, loopSize: 0.78, width: 0.155, fall: 1.1, spread: 1.75, sway: 0.56, curl: 0.56, flakes: 16 },
    },
    blizzard: {
      about: 'Dense, fast-falling icy blue snow loops swept sideways in a winter gust.',
      colors: ['#7be8ff', '#2874d8', '#d6f7ff', '#ffffff'],
      speed: 1.55,
      wind: 8,
      intensity: 1.3,
      params: { count: 9, loopSize: 0.64, width: 0.115, fall: 4.0, spread: 1.85, sway: 0.65, curl: 0.6, flakes: 26 },
    },
    aurora: {
      about: 'Wide emerald and violet aurora loops drifting slowly through calm air.',
      colors: ['#4dffb8', '#7c4dff', '#72f0ff', '#eafffb'],
      speed: 0.65,
      glow: 1.35,
      params: { count: 4, loopSize: 1.05, width: 0.175, fall: 2.4, spread: 1.3, sway: 0.25, curl: 0.16, flakes: 9 },
    },
    ember: {
      about: 'Warm amber and crimson glowing loops drifting downward without star glints.',
      colors: ['#ff9838', '#c92a49', '#ffe169', '#fff6d6'],
      scale: 0.85,
      speed: 0.85,
      parts: { glints: { off: true } },
      params: { count: 5, loopSize: 0.66, width: 0.12, fall: 2.8, curl: 0.48, flakes: 12 },
    },
  },
  build(fx) {
    snowLoops(fx, false);
  },
  reduced(fx) {
    snowLoops(fx, true);
  },
});
