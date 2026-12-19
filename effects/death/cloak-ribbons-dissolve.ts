import { defineEffect, ease, fade, keys, ramp, TAU } from '../../core/index.ts';
import type { Fx, Role, SpritesSpec } from '../../core/index.ts';
import { glow, ring } from '../../shapes/basic.ts';
import { cloakDissolveVeil } from '../../shapes/cloak-dissolve-veil.ts';
import { solidRing } from '../../shapes/solid.ts';

type Params = 'ribbons' | 'height' | 'spread' | 'ribbonWidth' | 'curl' | 'lift' | 'shreds' | 'motes';

const DURATION = 1.2;
const ROOM = 1.18;

/** Shared builder for normal and reduced-motion versions so both stay in step. */
function make(fx: Fx<Params>, calm: boolean): void {
  const count = Math.max(1, Math.round(fx.p.ribbons));
  const H = fx.p.height;
  const W = fx.p.spread;
  const ribW = fx.p.ribbonWidth;
  const curl = calm ? fx.p.curl * 0.45 : fx.p.curl;
  const lift = fx.p.lift * (calm ? 0.6 : 1);
  const shredCount = fx.p.shreds;
  const moteCount = fx.p.motes;
  const k = Math.sqrt(fx.intensity);

  const soft = fx.look.edge > 0.2;
  const flat = fx.look.solid > 0;
  const pix = fx.look.theme.pixel > 0;
  const chunk = fx.look.chunk;
  const phase = fx.rand.next() * TAU;

  const flatQuad = (u: number): number => (flat && u >= 0.9 ? 0 : 1);

  // ---- 1. Grounded hem wave where the cloak hem ignites and begins unravelling (0 .. 0.56 s) ----
  const hemQuad = W * 0.88 * ROOM;
  if (flat) {
    fx.shape(solidRing, {
      name: 'hemWave', space: 'ground', pos: [0, 0.05], dur: 0.5,
      size: (u) => hemQuad * flatQuad(u), color: 'primary', color2: 'core', glow: 0,
      p: {
        radius: ramp(0.28 / ROOM, 0.86 / ROOM, ease.outCubic),
        width: keys([0, 0.13 / ROOM], [0.24, 0.11 / ROOM], [0.84, 0], [1, 0]),
      },
    });
    fx.shape(solidRing, {
      name: 'hemWave', space: 'ground', at: 0.05, pos: [0, 0.05], dur: 0.44,
      size: (u) => hemQuad * 0.72 * flatQuad(u), color: 'secondary', color2: 'accent', glow: 0,
      p: {
        radius: ramp(0.2 / ROOM, 0.78 / ROOM, ease.outCubic),
        width: keys([0, 0.10 / ROOM], [0.26, 0.08 / ROOM], [0.82, 0], [1, 0]),
      },
    });
  } else {
    fx.shape(glow, {
      name: 'hemWave', space: 'ground', pos: [0, 0.05], dur: 0.48,
      size: hemQuad * 0.78, color: 'accent', color2: 'core', glow: 0.9,
      alpha: keys([0, 0.18], [0.16, 0.42], [0.68, 0.18], [1, 0]),
      p: { radius: 0.85, power: 2.3 },
    });
    fx.shape(ring, {
      name: 'hemWave', space: 'ground', pos: [0, 0.05], dur: 0.52,
      size: hemQuad, color: 'primary', color2: 'core', glow: 0.88,
      alpha: keys([0, 0.5], [0.12, 0.84], [0.6, 0.42], [1, 0]),
      p: { radius: ramp(0.28 / ROOM, 0.88 / ROOM, ease.outCubic), width: ramp(0.11 / ROOM, 0.022 / ROOM, ease.out), bloom: 0.72 },
    });
    fx.shape(ring, {
      name: 'hemWave', space: 'ground', at: 0.05, pos: [0, 0.05], dur: 0.44,
      size: hemQuad * 0.72, color: 'secondary', color2: 'accent', glow: 0.82,
      alpha: keys([0, 0.4], [0.14, 0.72], [0.6, 0.32], [1, 0]),
      p: { radius: ramp(0.2 / ROOM, 0.80 / ROOM, ease.outCubic), width: ramp(0.09 / ROOM, 0.02 / ROOM, ease.out), bloom: 0.65 },
    });
  }

  // ---- 2. Draped pleated cloak veil eroding upward from hem to crown (0 .. 0.78 s) ----
  const veilW = W * 1.05;
  const veilH = H * 0.50;
  const veilThin = flat ? keys([0, 1], [0.70, 1], [0.86, 0], [1, 0]) : 1;
  fx.shape(cloakDissolveVeil, {
    name: 'cloakVeil', dur: 0.78,
    pos: (u) => [0, H * (0.42 + 0.12 * ease.out(u))],
    size: [(u) => veilW * flatQuad(u), (u) => veilH * flatQuad(u)],
    color: 'primary', color2: 'secondary', color3: 'accent',
    glow: soft ? 0.58 : 0,
    alpha: flat ? 1 : keys([0, 0.78], [0.1, 0.92], [0.7, 0.76], [0.95, 0], [1, 0]),
    p: {
      dissolve: ramp(0.02, 1.0, ease.inOut),
      pleats: Math.max(3, count),
      curl: fx.p.curl,
      thin: veilThin,
    },
  });

  // ---- 3. Hero cloak ribbons fanning across the body, curling and dissolving upward (0 .. 1.08 s) ----
  const mainPaints: readonly (readonly Role[])[] = [
    ['secondary', 'primary', 'accent', 'core'],
    ['primary', 'accent', 'secondary', 'core'],
    ['accent', 'secondary', 'primary', 'core'],
  ];
  const liftStretch = 0.94 + 0.14 * (lift / 1.55);
  const ribWMain = Math.max(ribW * (flat ? Math.pow(chunk, 0.35) : 1), pix ? 0.14 : 0);
  const ribAlpha = flat ? 1 : keys([0, 0.78], [0.1, 0.98], [0.78, 0.86], [0.95, 0], [1, 0]);
  const mainSegments = Math.min(38, Math.max(24, Math.round(20 + curl * 9)));

  for (let i = 0; i < count; i += 1) {
    const lane = count === 1 ? 0 : -1 + (2 * i) / (count - 1);
    const absLane = Math.abs(lane);
    const rPhase = phase + i * 1.23;
    const swaySign = lane === 0 ? (phase > Math.PI ? 1 : -1) : Math.sign(lane);
    const stagger = absLane * 0.04;
    const dur = 1.05 - absLane * 0.04;
    // Outer cloak strips fan wide at hem and curl gracefully outward aloft; centre spine climbs tallest.
    const topY = H * (1.16 - 0.12 * absLane * absLane) * liftStretch;
    const localW = ribWMain * (1.08 - 0.16 * absLane);
    const paint = mainPaints[i % mainPaints.length] ?? mainPaints[0]!;

    fx.ribbon({
      name: 'cloakRibbons',
      at: stagger,
      dur,
      segments: mainSegments,
      path: (s, u) => {
        // Fan wide across the hem (s = 0), cinch through the waist/shoulders, then sweep outward in curling S-waves aloft.
        const drapeX = lane * W * (0.88 - 0.44 * Math.sin(s * Math.PI * 0.72) + 0.24 * s * s);
        const curlFreq = count === 1 ? Math.PI * (2.0 + 0.9 * curl) : Math.PI * (1.55 + 0.65 * curl);
        const curlAmp = count === 1
          ? W * (0.34 + 0.26 * curl) * (0.28 + 0.72 * Math.sin(s * Math.PI * 0.9))
          : (0.14 + 0.21 * curl) * (0.2 + 0.8 * s);
        const wave = Math.sin(s * curlFreq + rPhase + (calm ? 0 : u * 2.5)) * curlAmp;
        const flare = swaySign * (0.09 + 0.16 * curl) * (s ** 1.7) * (0.35 + 0.65 * u);
        const x = drapeX + wave + flare;
        const y = 0.06 + topY * (s ** 0.92) + Math.cos(s * curlFreq + rPhase) * 0.07 * curl * s;
        return [x, y];
      },
      // Hanging cloak ribbons are already draped on frame 1, reaching high as their bottom hem dissolves upward.
      head: (u) => 0.46 + 0.54 * ease.outCubic(Math.min(1, u / 0.58)),
      tail: (u) => ease.inOut(Math.max(0, (u - 0.08) / 0.85)),
      width: keys([0, localW * 0.76], [0.1, localW], [0.74, localW * 0.86], [0.92, 0], [1, 0]),
      taper: (q) => (q ** 0.45) * (Math.sin(Math.PI * (0.05 + 0.9 * q)) ** 0.34),
      color: paint,
      alpha: ribAlpha,
      glow: soft ? 0.88 : 0,
    });
  }

  // ---- 4. Slender curling fray filaments peeling loose and winding higher (0.07 .. 1.08 s) ----
  const threadCount = Math.max(2, Math.min(5, Math.ceil(count * 0.55)));
  const threadPaints: readonly (readonly Role[])[] = [
    ['accent', 'primary', 'core'],
    ['secondary', 'accent', 'core'],
    ['primary', 'secondary', 'core'],
  ];
  const threadWBase = Math.max(ribW * 0.48 * (flat ? Math.pow(chunk, 0.35) : 1), pix ? 0.11 : 0);

  for (let i = 0; i < threadCount; i += 1) {
    const lane = threadCount === 1 ? 0 : -0.92 + (1.84 * i) / (threadCount - 1);
    const tPhase = phase * 1.3 + i * 2.09;
    const at = 0.07 + (i % 3) * 0.03;
    const dur = 0.98;
    const paint = threadPaints[i % threadPaints.length] ?? threadPaints[0]!;
    const topY = H * (1.22 - 0.08 * lane * lane) * liftStretch;

    fx.ribbon({
      name: 'frayThreads',
      at,
      dur,
      segments: Math.min(36, Math.max(22, Math.round(20 + curl * 8))),
      path: (s, u) => {
        const baseX = lane * W * (0.78 - 0.28 * Math.sin(s * Math.PI * 0.7));
        const freq = Math.PI * (1.9 + 0.85 * curl);
        const amp = (0.18 + 0.24 * curl) * (0.24 + 0.76 * s);
        const x = baseX + Math.sin(s * freq + tPhase + (calm ? 0 : u * 2.8)) * amp;
        const y = 0.16 + topY * (s ** 0.92) + Math.cos(s * freq * 0.7 + tPhase) * 0.08 * curl * s;
        return [x, y];
      },
      head: (u) => ease.outCubic(Math.min(1, u / 0.56)),
      tail: (u) => ease.in(Math.max(0, (u - 0.14) / 0.78)),
      width: keys([0, threadWBase * 0.5], [0.14, threadWBase], [0.74, threadWBase * 0.80], [0.91, 0], [1, 0]),
      taper: (q) => (q ** 0.52) * (Math.sin(Math.PI * (0.05 + 0.9 * q)) ** 0.35),
      color: paint,
      alpha: flat ? 1 : keys([0, 0.72], [0.14, 0.96], [0.76, 0.80], [0.95, 0], [1, 0]),
      glow: soft ? 0.95 : 0,
    });
  }

  // Helper to shed particles along the upward-sweeping dissolve front so flakes & motes peel directly off the ribbons.
  const shedRising = (spec: SpritesSpec & { count: number; emit: number; startAt: number }): void => {
    const steps = Math.min(10, spec.count);
    for (let i = 0; i < steps; i += 1) {
      const dt = spec.emit / steps;
      const u = (i + 0.5) / steps;
      const y = 0.16 + H * 0.82 * ease.inOut(u);
      const boxW = W * (1.62 - 0.52 * u);
      const n = Math.round(((i + 1) * spec.count) / steps) - Math.round((i * spec.count) / steps);
      if (n > 0) {
        fx.sprites({
          ...spec,
          at: spec.startAt + i * dt,
          emit: dt,
          count: n,
          from: { shape: 'box', w: boxW, h: 0.24, at: [0, y] },
        });
      }
    }
  };

  // ---- 5. Tattered cloth shards peeling off the rising dissolve edge and floating upward (0.05 .. 1.22 s) ----
  const totalShreds = shredCount > 0 ? Math.max(1, Math.round(shredCount * k)) : 0;
  if (totalShreds > 0) {
    const shredSizeOver = flat
      ? keys([0, 0.52], [0.14, 1], [0.72, 0.76], [0.86, 0], [1, 0])
      : keys([0, 0.30], [0.12, 1], [0.74, 0.8], [1, 0.06]);
    shedRising({
      name: 'shreds',
      sprite: 'shard',
      startAt: 0.05,
      emit: 0.64,
      count: totalShreds,
      life: [0.26, 0.40],
      dir: Math.PI / 2,
      spread: calm ? 0.38 : 0.68,
      speed: [0.46 + lift * 0.22, 0.92 + lift * 0.38],
      gravity: -lift * 1.35,
      drag: 0.9,
      size: [0.060, 0.108],
      aspect: [0.9, 1.9],
      sizeOver: shredSizeOver,
      rot: [0, TAU],
      spin: calm ? [-1.0, 1.0] : [-4.8, 4.8],
      alphaOver: flat ? undefined : fade(0.06, 0.32),
      wobble: calm ? undefined : { amp: 0.09 * Math.min(1.8, fx.p.curl), freq: 2.5 },
      color: ['secondary', 'primary', 'accent'],
      glow: soft ? 0.6 : 0,
    });
  }

  // ---- 6. Rising luminous dissolution motes dancing above the unravelling ribbons (0.06 .. 1.24 s) ----
  const totalMotes = moteCount > 0 ? Math.max(1, Math.round(moteCount * k)) : 0;
  if (totalMotes > 0) {
    const moteSizeOver = flat
      ? keys([0, 0.56], [0.16, 1], [0.72, 0.76], [0.86, 0], [1, 0])
      : keys([0, 0.26], [0.14, 1], [0.74, 0.76], [1, 0]);
    shedRising({
      name: 'motes',
      sprite: 'mote',
      startAt: 0.06,
      emit: 0.66,
      count: totalMotes,
      life: [0.24, 0.38],
      dir: Math.PI / 2,
      spread: calm ? 0.35 : 0.65,
      speed: [0.55 + lift * 0.26, 1.15 + lift * 0.44],
      gravity: -lift * 1.65,
      drag: 0.82,
      size: [0.054, 0.090],
      sizeOver: moteSizeOver,
      alphaOver: flat ? undefined : fade(0.06, 0.34),
      wobble: calm ? undefined : { amp: 0.11 * Math.min(1.8, fx.p.curl), freq: 3.1 },
      color: ['accent', 'primary', 'core'],
      glow: soft ? 0.96 : 0,
    });
  }

  // ---- 7. Rising light, camera feel and audio ----
  fx.light({
    name: 'light',
    dur: 1.02,
    pos: [0, H * 0.55],
    color: 'primary',
    intensity: keys([0, 0.25], [0.18, 1.2], [0.76, 0.74], [1, 0]),
    radius: W * 2.2 + H * 0.75,
  });

  fx.signal('gone', 0.70);

  if (!calm) {
    fx.feel({ at: 0.04, shake: 0.09, zoom: 0.02 });
  }
  fx.sound('sweep', { at: 0, pitch: 0.94, volume: 0.72 });
  fx.sound('whoosh', { at: 0.22, pitch: 1.12, volume: 0.56 });
  fx.sound('sparkle', { at: 0.58, pitch: 1.06, volume: 0.44 });
}

export default defineEffect({
  id: 'death.cloak-ribbons-dissolve',
  title: 'Cloak ribbons dissolve',
  category: 'death',
  use: 'A cloaked figure vanishes as draped fabric ribbons peel loose, curl upward and dissolve into shreds and rising light motes; place at the feet and hide the character on the "gone" signal.',
  find: {
    en: [
      'cloak ribbons dissolve upward',
      'cloak dissolve',
      'curling light ribbon dissolve',
      'ribbons dissolve upward',
      'fabric vanish',
      'cape unravel',
      'shroud ribbons',
      'cloth dissolve',
      'vanish upward',
    ],
    zh: ['斗篷丝带向上消散', '披风消散', '卷曲光带消散', '丝带消融', '织物瓦解', '斗篷化烟'],
  },
  events: ['death.enemy', 'teleport.out'],
  timing: 'once',
  duration: DURATION,
  extent: 1.98,
  extentMax: 3.55,
  center: [0, 1.38],
  kind: 'strips',
  objects: [],
  elemental: true,
  params: {
    ribbons: {
      default: 6, min: 1, max: 9,
      about: 'Number of draped cloak ribbons that curl and dissolve upward; rounded to a whole number.',
    },
    height: {
      default: 2.3, min: 1.3, max: 3.1,
      about: 'Height in units that the dissolving cloak ribbons climb as they unravel.',
    },
    spread: {
      default: 1.05, min: 0.45, max: 1.55,
      about: 'Horizontal width across the cloak hem and ribbon fan in units.',
    },
    ribbonWidth: {
      default: 0.22, min: 0.11, max: 0.34,
      about: 'Base thickness of the main draped cloak ribbons in units.',
    },
    curl: {
      default: 1.0, min: 0.25, max: 2.0,
      about: 'How strongly the rising ribbons and frayed threads curl and wave as they dissolve.',
    },
    lift: {
      default: 1.55, min: 0.5, max: 2.4,
      about: 'Upward buoyancy lifting the shredded cloth flakes and luminous motes.',
    },
    shreds: {
      default: 34, min: 0, max: 64,
      about: 'Number of tattered cloth shards peeling off the rising dissolve front; 0 for none.',
    },
    motes: {
      default: 28, min: 0, max: 54,
      about: 'Number of luminous motes drifting up from the dissolving ribbons; 0 for none.',
    },
  },
  variants: {
    curlingLight: {
      about: 'A luminous curling light ribbon dissolving upward in a sweeping spiral into radiant rising motes.',
      colors: ['#ffb732', '#00b8e6', '#ff6b35'],
      params: { ribbons: 1, spread: 0.58, ribbonWidth: 0.28, curl: 1.95, height: 2.35, lift: 1.8, shreds: 0, motes: 46 },
      parts: { cloakVeil: { off: true }, hemWave: { size: 0.72 } },
    },
    phantomShroud: {
      about: 'A spectral violet-indigo cloak dissolving slowly into wide tattered shreds and cool ghost-blue wisps.',
      colors: ['#8b5cf6', '#312e81', '#38bdf8'],
      speed: 0.8,
      params: { ribbons: 8, spread: 1.4, curl: 1.35, shreds: 54, motes: 22, lift: 1.15 },
    },
    emberMantle: {
      about: 'A burning crimson-gold cloak unravelling rapidly upward in fiery ribbons and dense rising cinders.',
      colors: ['#ff5e1a', '#8c1d18', '#ffcc33'],
      speed: 1.2,
      params: { ribbons: 7, height: 2.8, ribbonWidth: 0.26, lift: 2.25, shreds: 44, motes: 48, curl: 0.75 },
    },
    silkVanish: {
      about: 'A sleek emerald-teal stealth vanish: narrow low-curl cloak strips lifting cleanly with minimal debris.',
      colors: ['#10b981', '#0f5c5c', '#67e8f9'],
      speed: 1.28,
      params: { ribbons: 4, spread: 0.78, ribbonWidth: 0.14, curl: 0.45, height: 1.95, shreds: 10, motes: 16 },
      parts: { hemWave: { off: true } },
    },
    smokeCurtain: {
      about: 'A silver ribbon dissolves from the bottom up into a broad curtain of slate smoke.',
      colors: ['#858399', '#555367', '#c5c1d2', '#e1e3ea'],
      speed: 0.72,
      glow: 0,
      density: 1.7,
      params: { ribbons: 1, spread: 1.48, ribbonWidth: 0.34, curl: 0.64, height: 2.12, lift: 0.65, shreds: 0, motes: 54 },
      parts: {
        cloakVeil: { off: true }, hemWave: { off: true }, light: { off: true }, frayThreads: { off: true },
        motes: { size: 15, colors: ['#504f61', '#343343', '#666579', '#89879a'] },
      },
    },
    royalBanner: {
      about: 'A grand wide-draped ceremonial cloak dissolving tall in broad regal plum-and-gold ribbons.',
      colors: ['#d946ef', '#4a148c', '#f59e0b'],
      speed: 0.88,
      params: { ribbons: 9, spread: 1.48, height: 2.95, ribbonWidth: 0.31, curl: 0.65, shreds: 40, motes: 34 },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
