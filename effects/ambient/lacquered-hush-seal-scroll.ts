import { defineEffect, ease, fade, fall, keys, ramp } from '../../core/index.ts';
import type { Fx, Vec2 } from '../../core/index.ts';
import { lacquerSeal } from '../../shapes/ambient-lacquered-hush-seal-scroll.ts';
import { disc, ring } from '../../shapes/basic.ts';
import { solidRing } from '../../shapes/solid.ts';
import { ripple } from '../../shapes/warp.ts';

type Param =
  | 'poolSpread'
  | 'glossLevel'
  | 'pourSpeed'
  | 'rimWidth'
  | 'waxLobes'
  | 'cordSpan'
  | 'drops'
  | 'vapor';

const DURATION = 1.55;
const ROOM = 1.24;
const UP = Math.PI / 2;

/**
 * Shared builder for normal and reduced-motion plays.
 * In calm (reduced motion), the heat-shimmer scene distortion, camera shake and brisk spatter ease down into a
 * gentle lacquer pour, calm cord wrap and softly rising curing vapour while preserving every sound and cue.
 */
function make(fx: Fx<Param>, calm: boolean): void {
  const k = Math.sqrt(fx.intensity);
  const n = fx.intensity;
  const S = fx.p.poolSpread * k;
  const gloss = fx.p.glossLevel;
  const pourSpd = fx.p.pourSpeed;
  const rimW = fx.p.rimWidth;
  const lobes = Math.round(fx.p.waxLobes);
  const cordSpan = fx.p.cordSpan;
  const phase = fx.rand.next();

  const soft = fx.look.edge > 0.2;
  const flat = fx.look.solid > 0;
  const pix = fx.look.theme.pixel > 0;
  const chunk = fx.look.chunk;

  // Seal lifecycle and pour phase inside DURATION, paced cleanly by pourSpeed.
  const sealDur = Math.min(DURATION * 0.94, 1.42 / Math.pow(pourSpd, 0.16));
  const pourDur = Math.min(sealDur * 0.62, 0.72 / Math.pow(pourSpd, 0.55));

  // ---- 1. Lacquer pool: rolled scroll mouth + spreading glossy scalloped wax seal + raised rim & hush sigil.
  fx.shape(lacquerSeal, {
    name: 'lacquerPool',
    dur: sealDur,
    size: S * ROOM,
    color: 'primary',
    color2: 'secondary',
    color3: 'accent',
    glow: soft ? 0.52 + 0.18 * Math.min(1.4, gloss) : 0.08,
    alpha: flat ? 1 : keys([0, 0.88], [0.07, 1], [0.78, 0.94], [1, 0]),
    p: {
      progress: (u) => u,
      pour: (u) => Math.min(1, 0.06 + (u * sealDur) / Math.max(pourDur, 0.22)),
      gloss,
      rim: rimW,
      lobes,
      bloom: soft ? 1.0 : 0,
      phase,
    },
  });

  // ---- 2. Pour stream: thick glossy ribbon of molten lacquer leaving a ladle above and pooling into the scroll mouth.
  const streamW = (0.14 + 0.04 * rimW) * (flat ? Math.sqrt(chunk) : 1) * k;
  const streamDur = Math.min(pourDur * 0.92, sealDur * 0.56);
  const ladleSide = phase > 0.5 ? 1 : -1;
  fx.ribbon({
    name: 'pourStream',
    dur: streamDur,
    segments: 20,
    path: (s, u): Vec2 => {
      // s = 0 elevated ladle lip, s = 1 scroll mouth at (0, 0).
      const topX = ladleSide * S * 0.24 * (1 - 0.15 * u);
      const topY = S * 0.96;
      const bend = ladleSide * S * 0.1 * Math.sin(s * Math.PI);
      const x = topX * (1 - s) * (1 - s) + bend * (1 - 0.35 * u);
      const y = topY * (1 - s);
      return [x, y];
    },
    head: keys([0, 0.58], [0.16, 1], [1, 1]),
    tail: keys([0, 0], [0.46, 0.04], [0.95, 1], [1, 1]),
    width: keys([0, 0], [0.1, streamW], [0.68, streamW * 0.88], [0.96, 0], [1, 0]),
    taper: (s) => 0.35 + 0.65 * (1 - 0.3 * s),
    color: ['core', 'accent', 'primary'],
    alpha: 1,
    glow: soft ? 0.86 : 0.2,
  });

  // Molten centre splash bead where the lacquer stream meets the scroll mouth.
  const beadSize = (0.3 + 0.08 * rimW) * k;
  fx.shape(disc, {
    name: 'pourStream',
    dur: streamDur * 0.95,
    size: flat
      ? keys([0, 0.4 * beadSize], [0.25, beadSize], [0.8, 0.25 * beadSize], [0.95, 0], [1, 0])
      : keys([0, 0.35 * beadSize], [0.25, beadSize], [1, 0.12 * beadSize]),
    color: 'accent',
    color2: 'core',
    glow: soft ? 0.92 : 0.18,
    alpha: flat ? 1 : keys([0, 0.85], [0.22, 1], [0.75, 0.5], [1, 0]),
    p: { radius: 0.72, bloom: soft ? 1.0 : 0 },
  });

  // ---- 3. Silk cords: two pale silk binding ribbons sweeping around the rolled scroll ends to cinch against the seal.
  const cordW = (0.092 + 0.026 * rimW) * (flat ? Math.sqrt(chunk) : 1) * k;
  const cordAt = pourDur * 0.28;
  const cordDur = Math.min(sealDur - cordAt - 0.06, 0.96);
  for (let i = 0; i < 2; i += 1) {
    const side = i === 0 ? -1 : 1;
    fx.ribbon({
      name: 'silkCords',
      at: cordAt + i * 0.04,
      dur: cordDur,
      segments: 22,
      path: (s, u): Vec2 => {
        // Cinching silk cord wrapping in from each scroll end, looping over the scroll cylinder and tucking into the seal rim.
        const reachX = S * 1.12 * cordSpan;
        const x = side * reachX * (1 - 0.64 * s);
        const cinch = 1 - 0.42 * u;
        const y = S * (side * 0.34 * Math.sin(s * Math.PI * 1.35) * cinch + side * 0.12 * (1 - s));
        return [x, y];
      },
      head: keys([0, 0.22], [0.34, 1], [1, 1]),
      tail: keys([0, 0], [0.58, 0.08], [0.95, 1], [1, 1]),
      width: keys([0, 0], [0.12, cordW], [0.76, cordW * 0.9], [0.96, 0], [1, 0]),
      taper: (s) => 0.25 + 0.75 * Math.sin(s * Math.PI),
      color: i === 0 ? ['core', 'accent', 'secondary'] : ['accent', 'core', 'secondary'],
      alpha: 1,
      glow: soft ? 0.84 : 0.2,
    });
  }

  // ---- 4. Hush ring: cooling silence halo spreading outward once the lacquer rim sets, plus gentle heat shimmer.
  const hushAt = pourDur * 0.45;
  const hushDur = Math.min(sealDur - hushAt - 0.06, 0.84);
  const hushSize = S * (1.28 + 0.12 * gloss);
  if (flat) {
    fx.shape(solidRing, {
      name: 'hushRing',
      at: hushAt,
      dur: hushDur,
      size: hushSize,
      color: 'accent',
      color2: 'core',
      glow: 0,
      p: {
        radius: ramp(0.32, 0.84, ease.outCubic),
        width: keys([0, 0.11 * chunk], [0.25, 0.085 * chunk], [0.88, 0], [1, 0]),
      },
    });
  } else {
    fx.shape(ring, {
      name: 'hushRing',
      at: hushAt,
      dur: hushDur,
      size: hushSize * 1.32,
      color: 'accent',
      color2: 'core',
      glow: 0.88,
      alpha: keys([0, 0], [0.18, calm ? 0.55 : 0.85], [0.74, 0.48], [1, 0]),
      p: {
        radius: ramp(0.24, 0.64, ease.outCubic),
        width: ramp(0.085 * Math.sqrt(rimW), 0.02, ease.out),
        bloom: 0.9,
      },
    });
  }

  // Subtle warm curing heat-shimmer distortion where the host provides a scene image.
  if (!calm) {
    fx.post(ripple, {
      name: 'hushRing',
      anchored: true,
      at: hushAt,
      dur: Math.min(hushDur, 0.72),
      alpha: fall(0.22, ease.out),
      fallback: 'none',
      p: {
        radius: ramp(0.28 * S, 1.15 * S, ease.outCubic),
        width: ramp(0.28 * S, 0.4 * S),
        strength: 0.1 * Math.min(1.35, S / 1.4),
      },
    });
  }

  fx.light({
    name: 'hushRing',
    dur: sealDur,
    color: 'accent',
    radius: S * 2.4,
    intensity: keys([0, 0.75], [0.35, calm ? 0.95 : 1.4], [0.8, 0.4], [1, 0]),
  });

  // ---- 5. Wax drops: glossy molten lacquer beads spattering off the pour and dripping down under real gravity.
  if (fx.p.drops >= 1) {
    const dropEmit = Math.min(pourDur * 0.65, 0.34);
    const dropLifeMax = Math.min(0.84, DURATION - dropEmit - 0.14);
    fx.sprites({
      name: 'waxDrops',
      sprite: 'drop',
      at: 0.04,
      count: fx.p.drops * n,
      emit: dropEmit,
      life: [dropLifeMax * 0.52, dropLifeMax],
      from: { shape: 'ring', r: S * 0.52 },
      dir: UP,
      spread: 2.4,
      speed: calm ? [0.65, 1.3] : [1.3, 2.45],
      drag: 1.35,
      gravity: 5.6,
      size: [0.08, 0.135],
      aspect: [1.3, 2.0],
      sizeOver: pix
        ? keys([0, 0.55], [0.16, 1], [0.72, 0.85], [1, 0])
        : keys([0, 0.45], [0.14, 1], [0.76, 0.78], [1, 0]),
      alphaOver: pix ? undefined : fade(0.06, 0.34),
      color: ['primary', 'accent', 'core', 'secondary'],
      glow: soft ? 0.8 : 0.16,
    });
  }

  // ---- 6. Heat vapour: warm curing vapour motes rising softly off the cooling lacquer with real upward buoyancy.
  if (fx.p.vapor >= 1) {
    const vapAt = Math.min(pourDur * 0.32, 0.22);
    const vapEmit = Math.min(sealDur * 0.4, 0.44);
    const vapLifeMax = Math.min(0.76, DURATION - vapAt - vapEmit - 0.08);
    fx.sprites({
      name: 'heatVapor',
      sprite: 'mote',
      at: vapAt,
      count: fx.p.vapor * n,
      emit: vapEmit,
      life: [vapLifeMax * 0.52, vapLifeMax],
      from: { shape: 'line', from: [-S * 0.5, S * 0.22], to: [S * 0.5, S * 0.22] },
      dir: UP,
      spread: 1.25,
      speed: calm ? [0.22, 0.5] : [0.42, 0.92],
      drag: 1.75,
      gravity: -2.15,
      size: [0.065, 0.12],
      sizeOver: pix
        ? keys([0, 0.45], [0.18, 1], [0.7, 0.85], [1, 0])
        : keys([0, 0.35], [0.18, 1], [0.74, 0.78], [1, 0]),
      alphaOver: pix ? undefined : fade(0.1, 0.36),
      color: ['secondary', 'accent', 'core', 'primary'],
      glow: soft ? 0.78 : 0.18,
    });
  }

  // ---- Feel and sound: warm liquid pour swish, crisp seal stamp pop, and soft quieting chime.
  fx.feel(calm ? { hitstop: 16 } : { shake: 0.12, zoom: 0.014 });
  fx.sound('whoosh', { volume: 0.5, pitch: 0.85 * Math.sqrt(pourSpd) });
  fx.sound('pop', { at: hushAt, volume: 0.56, pitch: 0.94 * Math.sqrt(pourSpd) });
  fx.sound('sparkle', { at: hushAt + 0.06, volume: 0.42, pitch: 0.82 });
}

export default defineEffect({
  id: 'ambient.lacquered-hush-seal-scroll',
  title: 'Lacquered Hush Seal Scroll',
  category: 'ambient',
  use: 'A thick stream of molten lacquer pours over the rolled mouth of a scroll, spreading into a glossy scalloped wax seal with a raised rim, stamped hush sigil and binding silk cords. Play it on silence wards, sealed contracts or quiet decrees.',
  find: {
    en: ['lacquer seal', 'wax seal', 'hush scroll', 'sealed scroll', 'molten wax', 'silence ward', 'scroll binding', 'vermilion seal'],
    zh: ['火漆封卷', '静默封印', '红漆封口', '丝带束卷', '封蜡印章', '禁声卷轴'],
  },
  events: ['ui.confirm', 'checkpoint', 'debuff.clear'],
  timing: 'once',
  duration: DURATION,
  extent: 2.5,
  center: [0, 0],
  // At poolSpread 2.2, cordSpan 1.5, falling wax drops and rising vapour, furthest reach stays within ~4.1 units.
  extentMax: 4.3,
  elemental: true,
  needs: ['scene-image'],
  source: 'lacquered-hush-seal-scroll/lacquer-pool-scroll-mouth',
  params: {
    poolSpread: {
      default: 1.55,
      min: 1.0,
      max: 2.2,
      about: 'Final spread radius of the glossy lacquer seal over the scroll mouth, in units.',
    },
    glossLevel: {
      default: 1.0,
      min: 0.25,
      max: 1.6,
      about: 'Brightness and sheen of the wet specular highlight gliding across the raised lacquer rim.',
    },
    pourSpeed: {
      default: 1.0,
      min: 0.6,
      max: 1.8,
      about: 'How swiftly the molten lacquer pours from the ladle and spreads to stiffen along the rim.',
    },
    rimWidth: {
      default: 1.0,
      min: 0.55,
      max: 1.65,
      about: 'Thickness of the raised cooled wax bead rim and the stamped hush-sigil grooves.',
    },
    waxLobes: {
      default: 6,
      min: 4,
      max: 8,
      about: 'Number of organic scalloped wax lobes formed around the poured seal perimeter; rounded to a whole number.',
    },
    cordSpan: {
      default: 1.0,
      min: 0.65,
      max: 1.5,
      about: 'Reach of the silk binding cords sweeping in from both sides to cinch against the scroll.',
    },
    drops: {
      default: 12,
      min: 0,
      max: 28,
      about: 'Molten lacquer droplets spattering off the pour and falling under gravity; 0 for none.',
    },
    vapor: {
      default: 16,
      min: 0,
      max: 32,
      about: 'Warm curing vapour motes rising softly off the cooling lacquer seal; 0 for none.',
    },
  },
  variants: {
    cinnabarDecree: {
      about: 'A regal vermilion-and-gold lacquer pour with high wet gloss, warm ivory silk cords and lingering curing vapour.',
      colors: ['#e0352b', '#5e1a24', '#ffd86b', '#fffaf0'],
      speed: 0.86,
      params: { glossLevel: 1.48, pourSpeed: 0.78, rimWidth: 1.32, vapor: 26 },
    },
    midnightVow: {
      about: 'A brisk deep-indigo silence ward with silver-cyan sheen, wide spread and molten droplets switched off.',
      colors: ['#4b5ce6', '#1e1b4d', '#7df2ff', '#f2ffff'],
      speed: 1.22,
      params: { poolSpread: 1.95, pourSpeed: 1.55, waxLobes: 7 },
      parts: { waxDrops: { off: true } },
    },
    amberResin: {
      about: 'A slow honey-gold pine resin seal with five thick lobes, heavy falling droplets and silk cords switched off.',
      colors: ['#f0a332', '#6b3614', '#ffe999', '#fffdf2'],
      speed: 0.8,
      params: { waxLobes: 5, rimWidth: 1.55, drops: 26, pourSpeed: 0.68 },
      parts: { silkCords: { off: true } },
    },
    emeraldWarden: {
      about: 'A compact jade-slate archive seal stamped swiftly with eight crisp lobes, strong shake and curing vapour switched off.',
      colors: ['#32d48e', '#1a4a44', '#bfff70', '#f5fff8'],
      scale: 0.82,
      shake: 1.8,
      params: { poolSpread: 1.32, waxLobes: 8, pourSpeed: 1.6 },
      parts: { heatVapor: { off: true } },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
