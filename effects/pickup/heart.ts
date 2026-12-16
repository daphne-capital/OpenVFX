import { bump, clamp01, defineEffect, ease, fade, fall, keys, ramp, Rng } from '../../core/index.ts';
import type { Fx, Pen, Rgb, Role, SimIo, Vec2 } from '../../core/index.ts';
import { burst, glow, ring } from '../../shapes/basic.ts';
import { heartMark } from '../../shapes/heart.ts';
import { solidRing } from '../../shapes/solid.ts';

type Params = 'plusCount' | 'rise' | 'reach' | 'arcHeight' | 'heartSize' | 'medkit' | 'motes' | 'ringSize';

const DURATION = 0.6;
const UP = Math.PI / 2;
const lum = (c: Rgb): number => 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];

interface Leaper {
  delay: number; dur: number;
  sx: number; sy: number;
  arc: number; sway: number;
  size: number; rot: number; r: number;
  tx: number[]; ty: number[];
}
interface SimState {
  rng: Rng; spawned: boolean; items: Leaper[]; ticks: number;
}

function make(fx: Fx<Params>, calm: boolean): void {
  const { plusCount, rise, reach, arcHeight, heartSize, medkit, motes, ringSize } = fx.p;
  const k = Math.sqrt(fx.intensity);
  const chunk = fx.look.chunk;
  const soft = fx.look.edge > 0.2;
  const flat = fx.look.solid > 0;
  // Over a light background some themes darken `core` into deep ink; keep the default highlight bright.
  const hot: Role = lum(fx.look.rgb.core) > lum(fx.look.rgb.good) ? 'core' : 'good';
  const role = (part: string, base: Role, custom: Role): Role => (fx.recoloured(part) ? custom : base);
  const targetNow = (): Vec2 => fx.target ?? [reach, 0];

  // ---- 1. Origin heart / plus flash (`heart`): pops where the pickup lay and rises 0.3 units as it fades/shrinks.
  const heartPop = flat
    ? keys([0, 0.46], [0.16, 0.88], [0.56, 0.74], [0.82, 0.02], [1, 0])
    : keys([0, 0.46], [0.16, 0.88], [1, 0.65]);
  fx.shape(heartMark, {
    name: 'heart', dur: flat ? 0.31 : 0.35,
    pos: (u) => [0, rise * ease.outCubic(u)],
    size: heartSize * 1.42 * k,
    color: role('heart', 'good', 'primary'), color2: role('heart', hot, 'accent'), glow: soft ? 0.85 : 0.15,
    alpha: soft ? keys([0, 0.55], [0.15, 1], [0.62, 0.85], [1, 0]) : 1,
    p: { size: heartPop, medkit, gloss: 0.78 },
  });
  if (soft) {
    fx.shape(glow, {
      name: 'heart', dur: 0.25,
      pos: (u) => [0, rise * 0.7 * ease.outCubic(u)],
      size: heartSize * 1.95 * k, color: role('heart', 'good', 'secondary'), color2: role('heart', hot, 'primary'), glow: 1,
      alpha: keys([0, 0.6], [0.2, 0.78], [1, 0]), p: { radius: 0.9, power: 1.9 },
    });
  }

  // ---- 2. Small plus signs (`pluses`) leaping from the pickup spot to the player in short curving arcs.
  const plusSeed = fx.rand.int(0x7fffffff);
  const plusTotal = Math.max(2, Math.round(plusCount));
  fx.sim<SimState>({
    name: 'pluses',
    init: () => ({ rng: new Rng(plusSeed), spawned: false, items: [], ticks: 0 }),
    step(s, _dt, _t, _rng, io) {
      if (!s.spawned) {
        s.spawned = true;
        const n = Math.max(2, Math.round(plusTotal * io.intensity * io.density));
        for (let i = 0; i < n; i += 1) {
          const frac = n > 1 ? i / (n - 1) : 0.5;
          const delay = 0.015 + frac * 0.11;
          const dur = s.rng.range(0.24, 0.3);
          // Spread arc heights and slight vertical offsets so each leaping plus reads clearly apart.
          const spread = (frac - 0.5) * 2;
          s.items.push({
            delay, dur,
            sx: s.rng.range(-0.18, 0.16),
            sy: s.rng.range(-0.14, 0.18),
            arc: arcHeight * (0.55 + 0.65 * ((i % 3) / 2)) * (calm ? 0.5 : 1),
            sway: spread * 0.32 * (calm ? 0.4 : 1),
            size: s.rng.range(0.135, 0.19) * (1 + 0.26 * fx.look.edge),
            rot: s.rng.range(-0.12, 0.12),
            r: s.rng.next(),
            tx: [], ty: [],
          });
        }
      }
      s.ticks += 1;
    },
    draw(s, pen: Pen, t, io) {
      const dst = fx.target ?? [reach, 0];
      const plusRec = fx.recoloured('pluses');
      // Gravity shapes how high the leaping arcs loft; top-down (gravity: 0) keeps a flatter direct curve.
      const gScale = 0.42 + 0.58 * clamp01(io.gravity * 0.5 + 0.5);
      let idx = 0;
      for (const p of s.items) {
        const i = idx;
        idx += 1;
        const age = t - p.delay;
        if (age >= 0 && age < p.dur) {
          const u = clamp01(age / p.dur);
          const prog = ease.inOut(u);
          const loft = 4 * u * (1 - u);
          const x = p.sx + (dst[0] - p.sx) * prog + io.wind * 0.06 * loft;
          const y = p.sy + (dst[1] - p.sy) * prog + p.arc * gScale * loft + p.sway * loft;
          const pop = Math.min(1, u / 0.16);
          const arrive = u > 0.8 ? 1 - (u - 0.8) / 0.2 : 1;
          const sz = (p.size / Math.sqrt(chunk)) * (flat ? pop * arrive : 0.55 + 0.45 * pop * arrive);
          if (sz > 0.02) {
            const col: Role = plusRec
              ? (u < 0.2 || u > 0.78 ? 'accent' : (i % 2 === 1 ? 'secondary' : 'primary'))
              : (u < 0.2 || u > 0.78 ? hot : 'good');
            pen.mark({
              x, y, size: sz, rot: p.rot, sprite: 'cross', color: col,
              alpha: soft ? pop * arrive : 1, glow: soft ? 0.9 : 0, rand: p.r,
            });
          }
        }
      }
    },
  });

  // ---- 3. Healing motes (`motes`) curving alongside the plus signs into the player.
  if (motes >= 1) {
    const moteSeed = fx.rand.int(0x7fffffff);
    const moteTotal = Math.round(motes);
    fx.sim<SimState>({
      name: 'motes',
      init: () => ({ rng: new Rng(moteSeed), spawned: false, items: [], ticks: 0 }),
      step(s, _dt, _t, _rng, io) {
        if (!s.spawned) {
          s.spawned = true;
          const n = Math.max(1, Math.round(moteTotal * io.intensity * io.density));
          for (let i = 0; i < n; i += 1) {
            const frac = n > 1 ? i / (n - 1) : 0.5;
            const delay = 0.01 + frac * 0.12;
            const dur = s.rng.range(0.22, 0.3);
            const side = i % 2 === 0 ? 1 : -1;
            s.items.push({
              delay, dur,
              sx: s.rng.range(-0.22, 0.18),
              sy: s.rng.range(-0.18, 0.22),
              arc: arcHeight * s.rng.range(0.25, 1.2) * (calm ? 0.45 : 1),
              sway: side * s.rng.range(0.14, 0.42) * (calm ? 0.4 : 1),
              size: s.rng.range(0.065, 0.105),
              rot: 0,
              r: s.rng.next(),
              tx: [], ty: [],
            });
          }
        }
        s.ticks += 1;
      },
      draw(s, pen: Pen, t, io) {
        const dst = fx.target ?? [reach, 0];
        const moteRec = fx.recoloured('motes');
        const gScale = 0.42 + 0.58 * clamp01(io.gravity * 0.5 + 0.5);
        let idx = 0;
        for (const p of s.items) {
          const i = idx;
          idx += 1;
          const age = t - p.delay;
          if (age >= 0 && age < p.dur) {
            const u = clamp01(age / p.dur);
            const prog = ease.inOut(u);
            const loft = 4 * u * (1 - u);
            const x = p.sx + (dst[0] - p.sx) * prog + io.wind * 0.08 * loft;
            const y = p.sy + (dst[1] - p.sy) * prog + p.arc * gScale * loft + p.sway * loft;
            const pop = Math.min(1, u / 0.14);
            const arrive = u > 0.78 ? 1 - (u - 0.78) / 0.22 : 1;
            const sz = (p.size / Math.sqrt(chunk)) * (flat ? pop * arrive : 0.5 + 0.5 * pop * arrive);
            if (sz > 0.015) {
              const col: Role = moteRec
                ? (u < 0.32 || i % 3 === 0 ? 'accent' : 'secondary')
                : (u < 0.3 ? hot : 'good');
              // Subtle trail bead behind the leaping mote in soft themes so the curving flight path reads at a glance.
              if (soft && u > 0.08 && u < 0.9) {
                const uPrev = Math.max(0, u - 0.1);
                const progP = ease.inOut(uPrev);
                const loftP = 4 * uPrev * (1 - uPrev);
                const px = p.sx + (dst[0] - p.sx) * progP + io.wind * 0.08 * loftP;
                const py = p.sy + (dst[1] - p.sy) * progP + p.arc * gScale * loftP + p.sway * loftP;
                pen.mark({
                  x: px, y: py, size: sz * 0.7, sprite: 'mote', color: moteRec ? 'secondary' : 'good',
                  alpha: 0.48 * pop * arrive, glow: 0.9, rand: p.r,
                });
              }
              pen.mark({
                x, y, size: sz, sprite: 'mote', color: col,
                alpha: soft ? pop * arrive : 1, glow: soft ? 1 : 0, rand: p.r,
              });
            }
          }
        }
      },
    });
  }

  // ---- 4. Soft contact blink (`blink`) right at the player when the pluses and motes arrive.
  fx.shape(burst, {
    name: 'blink', at: 0.26, dur: 0.21,
    pos: targetNow,
    size: (u) => (0.2 + 0.34 * bump(0.26)(u)) * k,
    rot: 0, color: role('blink', 'good', 'accent'), color2: role('blink', hot, 'primary'), glow: soft ? 0.95 : 0.15,
    alpha: soft ? keys([0, 0], [0.22, 0.85], [1, 0]) : 1,
    p: {
      radius: flat ? keys([0, 0.15], [0.26, 0.86], [0.85, 0.02], [1, 0]) : 0.86,
      spikes: 4, sharp: 1.9, inner: 0.28, jitter: 0,
    },
  });
  if (soft) {
    fx.shape(glow, {
      name: 'blink', at: 0.25, dur: 0.25, pos: targetNow,
      size: 0.88 * k, color: role('blink', 'good', 'secondary'), color2: role('blink', hot, 'accent'), glow: 1,
      alpha: keys([0, 0], [0.26, 0.78], [1, 0]), p: { radius: 0.9, power: 1.8 },
    });
  }
  // Tiny buoyant glints lifting briefly off the player on contact (negative gravity responds cleanly to game forces).
  fx.sprites({
    name: 'blink', sprite: 'flare', at: 0.27, count: Math.max(3, Math.round(4 * fx.intensity)), emit: 0.04,
    life: [0.14, 0.19], from: { shape: 'disc', r: 0.24, at: [reach, 0] },
    dir: UP, spread: 1.0, speed: [0.45, 0.95], gravity: -1.8, drag: 1.5,
    size: [0.08, 0.13], sizeOver: bump(0.3), alphaOver: fade(0.1, 0.4),
    rot: 0, color: fx.recoloured('blink') ? ['accent', 'primary'] : [hot, 'good'], glow: soft ? 0.95 : 0.1,
    each: (p) => {
      if (fx.target) {
        p.x += fx.target[0] - reach;
        p.y += fx.target[1];
      }
    },
  });

  // ---- 5. Gentle ring opening at the player's feet (`ring`), in ground space.
  const footPos = (): Vec2 => {
    const t = targetNow();
    return [t[0], t[1] - 0.16];
  };
  if (flat) {
    fx.shape(solidRing, {
      name: 'ring', space: 'ground', at: 0.25, dur: 0.26, pos: footPos,
      size: ringSize * 1.15 * k, color: role('ring', 'good', 'secondary'), color2: role('ring', hot, 'accent'), glow: 0,
      p: { radius: ramp(0.18, 0.86, ease.outCubic), width: keys([0, 0.18], [0.55, 0.12], [0.88, 0], [1, 0]) },
    });
  } else {
    fx.shape(ring, {
      name: 'ring', space: 'ground', at: 0.25, dur: 0.3, pos: footPos,
      size: ringSize * 1.2 * k, color: role('ring', 'good', 'secondary'), color2: role('ring', hot, 'accent'), glow: 0.78,
      alpha: keys([0, 0], [0.18, 0.85], [1, 0]),
      p: { radius: ramp(0.16, 0.86, ease.outCubic), width: ramp(0.14, 0.03, ease.out), bloom: 0.7 },
    });
  }

  // ---- 6. Gentle scene light (`light`) ----
  fx.light({
    name: 'light', dur: 0.52, pos: [reach * 0.5, 0.1], color: role('light', 'good', 'primary'), radius: 3.2 * k,
    intensity: keys([0, 0.9], [0.22, 0.55], [0.58, 1.15], [1, 0]),
  });

  // ---- Sound & camera feel ----
  fx.sound('heal', { at: 0, pitch: 1.25, volume: 0.65 });
  fx.sound('sparkle', { at: 0.27, pitch: 1.35, volume: 0.55 });
  if (!calm) fx.feel({ at: 0.27, zoom: 0.015 });
}

export default defineEffect({
  id: 'pickup.heart',
  title: 'Health pickup',
  category: 'pickup',
  kind: 'motes',
  objects: [],
  use: 'The player grabs a heart, medkit or health orb: a flash pops and rises where it lay while plus signs and motes arc into the player (pass target) and a gentle ring opens at their feet.',
  find: {
    en: ['health pickup', 'heart pickup', 'medkit', 'health orb', 'collect heart', 'heal pickup', 'hp restore', 'life pickup'],
    zh: ['拾取生命', '血包', '红心拾取', '回复道具', '生命球', '医疗包'],
  },
  events: ['pickup.health'],
  timing: 'once',
  duration: DURATION,
  extent: 1.85,
  center: [0.7, 0.08],
  extentMax: 4.1,
  params: {
    plusCount: { default: 5, min: 2, max: 12, about: 'Number of small plus signs leaping from the pickup to the player; rounded to a whole number.' },
    rise: { default: 0.3, min: 0.1, max: 0.9, about: 'How high the initial heart or plus flash rises where the pickup lay, in units.' },
    reach: { default: 1.35, min: 0.5, max: 2.6, about: 'Distance along +x to the player when no live target is passed, in units.' },
    arcHeight: { default: 0.65, min: 0.15, max: 1.3, about: 'How high the curving arcs of plus signs and motes bow upward in flight, in units.' },
    heartSize: { default: 0.56, min: 0.25, max: 0.9, about: 'Size of the initial heart or plus flash where the pickup lay, in units.' },
    medkit: { default: 0, min: 0, max: 1, about: 'Shape of the pickup flash: 0 is a heart, 1 is a medical plus sign.' },
    motes: { default: 7, min: 0, max: 18, about: 'Number of glowing motes leaping along the arcs beside the plus signs (0 for none).' },
    ringSize: { default: 0.82, min: 0.4, max: 1.6, about: 'Radius of the gentle ring opening at the player\'s feet on contact, in units.' },
  },
  variants: {
    medkit: {
      about: 'A first-aid pack pickup: a crisp crimson medical plus flash, more leaping pluses and a wider foot ring.',
      colors: ['#ff4766', '#b81d3a', '#ffe3e8'],
      params: { medkit: 1, plusCount: 8, heartSize: 0.58, ringSize: 1.05 },
    },
    elixir: {
      about: 'A full-heal bottle: a large turquoise-emerald heart pop with high arcs, abundant motes and a wide ring.',
      colors: ['#2ef2c2', '#0d8f7d', '#d9fff5'],
      params: { heartSize: 0.78, plusCount: 10, motes: 15, arcHeight: 1.0, ringSize: 1.35, rise: 0.55 },
      volume: 1.25,
    },
    drop: {
      about: 'A small enemy health drop: a compact quick heart pop, three pluses and no ring at the feet.',
      params: { heartSize: 0.32, plusCount: 3, motes: 3, arcHeight: 0.3, rise: 0.2 },
      parts: { ring: { off: true } },
      volume: 0.65, speed: 1.2,
    },
    crimson: {
      about: 'A classic ruby-red arcade heart with twinkling star motes arcing cleanly into the player.',
      colors: ['#ff3b6b', '#a8143b', '#ffd6e0'],
      shapes: { mote: 'star' },
      params: { heartSize: 0.62, motes: 11, arcHeight: 0.72 },
    },
    orb: {
      about: 'A glowing life-orb pickup with no heart icon, sending a stream of bright motes and pluses into the player.',
      colors: ['#9dff52', '#38a832', '#f2ffd1'],
      params: { plusCount: 4, motes: 16, arcHeight: 0.8, ringSize: 1.1 },
      parts: { heart: { off: true } },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
