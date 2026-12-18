import { bump, defineEffect, ease, fall, keys, ramp } from '../../core/index.ts';
import type { Fx, Role } from '../../core/index.ts';
import { glow } from '../../shapes/basic.ts';
import { breakCrack, clampRack, larchPlank } from '../../shapes/impact-board-break-splinter-burst.ts';

type Params =
  | 'clampTightness'
  | 'plankCount'
  | 'plankWidth'
  | 'splinterCount'
  | 'splinterSpeed'
  | 'crackSize'
  | 'grainContrast';

const DURATION = 1.12;
// All planks finish sliding and locking before this instant, then sit level showing the dark clamp-bite seam.
const LOCK_WINDOW = 0.36;
// Moment the central strike snaps all clamped planks apart.
const BREAK = 0.55;
// Duration of the rack and plank stubs so they exit cleanly before the effect ends.
const RIG_DUR = 0.94;
// Vertical pitch between stacked larch planks in units.
const PLANK_PITCH = 0.25;

/** Shared builder for full and reduced-motion versions so both stay aligned. */
function make(fx: Fx<Params>, calm: boolean): void {
  const k = Math.sqrt(fx.intensity);
  const soft = fx.look.edge > 0.2;
  const flat = fx.look.solid > 0;
  const pix = fx.look.theme.pixel > 0;

  const nPlanks = Math.max(1, Math.min(5, Math.round(fx.p.plankCount)));
  const tightness = fx.p.clampTightness;
  const plankW = fx.p.plankWidth * k;
  const splinterSpeed = fx.p.splinterSpeed * (0.85 + 0.3 * tightness);
  const crackR = fx.p.crackSize * k;
  const grain = fx.p.grainContrast;

  const plankQuad = plankW * 0.90;
  const plankHalfW = 0.54 * plankQuad;
  const stackHalfH = (nPlanks * PLANK_PITCH) * 0.5;
  const rackQuad = Math.max(plankW * 0.96, 1.65);
  const rackSpan = (plankHalfW + 0.04) / rackQuad;
  const rackHalfH = (stackHalfH + 0.04) / rackQuad;

  // Staggered slide-in and metal-click lock times for each plank, evenly spaced across LOCK_WINDOW.
  const slideDur = calm ? 0.12 : 0.14;
  const lockTimes: number[] = [];
  for (let i = 0; i < nPlanks; i += 1) {
    const start = nPlanks === 1 ? 0.04 : (i / (nPlanks - 1)) * (LOCK_WINDOW - slideDur - 0.04) + 0.02;
    lockTimes.push(start + slideDur);
  }
  const allLockedAt = lockTimes[nPlanks - 1]!;

  // Single-part recolour guards wherever 'core' is used as a highlight.
  const rackHot: Role = fx.recoloured('rack', true) ? 'accent' : 'primary';
  const crackHot: Role = fx.recoloured('crack', true) ? 'primary' : 'core';
  const clickColors: readonly Role[] = fx.recoloured('clicks', true)
    ? ['primary', 'accent']
    : ['core', 'accent', 'primary'];

  // ---- 1. Steel clamp rack: steady frame whose jaws cinch tighter as planks lock and flash on each metal click.
  const rigOpen = flat
    ? keys([0, 0.82], [0.04, 1], [0.85, 1], [0.96, 0])
    : keys([0, 0.95], [0.04, 1], [0.80, 1], [1, 0.88]);
  const rigAlpha = flat
    ? 1
    : keys([0, 0.35], [0.04, 1], [0.78, 1], [1, 0]);

  const biteCurve = (u: number): number => {
    const t = u * RIG_DUR;
    if (t < allLockedAt) {
      const base = 0.2 + 0.35 * (t / Math.max(allLockedAt, 0.05));
      return base * tightness;
    }
    const lockIn = Math.min(1, (t - allLockedAt) / 0.07);
    const cinched = (0.55 + 0.45 * ease.outCubic(lockIn)) * tightness;
    if (t < BREAK) return cinched;
    const relax = Math.min(1, (t - BREAK) / 0.18);
    return cinched * (1 - 0.35 * ease.out(relax));
  };

  const clickPulseCurve = (u: number): number => {
    const t = u * RIG_DUR;
    let peak = 0;
    for (let i = 0; i < lockTimes.length; i += 1) {
      const dt = t - lockTimes[i]!;
      if (dt >= 0 && dt < 0.08) {
        peak = Math.max(peak, 1 - ease.out(dt / 0.08));
      }
    }
    if (t >= BREAK && t < BREAK + 0.12) {
      peak = Math.max(peak, 0.9 * (1 - ease.out((t - BREAK) / 0.12)));
    }
    return peak;
  };

  fx.shape(clampRack, {
    name: 'rack', dur: RIG_DUR, size: rackQuad,
    color: 'secondary', color2: rackHot, color3: 'accent', glow: 0.58,
    alpha: rigAlpha,
    p: {
      span: rackSpan,
      height: rackHalfH,
      bite: biteCurve,
      click: clickPulseCurve,
      open: rigOpen,
    },
  });

  // ---- 2. Stacked larch planks: slide into the clamp rack one by one, lock level with dark bite seam, then split!
  const plankHalfH = Math.min(0.105, Math.max(0.056, 0.102 / plankQuad));
  const slideOffset = calm ? 0.34 : 0.62;

  for (let i = 0; i < nPlanks; i += 1) {
    const lockAt = lockTimes[i]!;
    const startAt = Math.max(0, lockAt - slideDur);
    const ySlot = (i - (nPlanks - 1) * 0.5) * PLANK_PITCH;
    const fromDir = i % 2 === 0 ? -1 : 1;
    const pDur = RIG_DUR - startAt;
    const lockU = (lockAt - startAt) / pDur;
    const breakU = (BREAK - startAt) / pDur;
    const allLockU = Math.max(lockU, (allLockedAt - startAt) / pDur);

    const plankPos = (u: number): readonly [number, number] => {
      if (u < lockU) {
        const f = u / Math.max(lockU, 0.01);
        const x = fromDir * slideOffset * (1 - ease.outCubic(f));
        return [x, ySlot];
      }
      // Subtle micro-click settle right as the plank seats level in the steel clamp jaws.
      const settle = (u - lockU) / Math.max(0.04, 0.05 / pDur);
      if (!calm && settle < 1) {
        return [-fromDir * 0.025 * Math.sin(settle * Math.PI) * (1 - settle), ySlot];
      }
      return [0, ySlot];
    };

    const seamCurve = (u: number): number => {
      if (u < allLockU) {
        if (u < lockU) return 0;
        return 0.25 * tightness;
      }
      const f = Math.min(1, (u - allLockU) / Math.max(0.04, 0.08 / pDur));
      return (0.20 + 0.80 * ease.outCubic(f)) * (0.20 + 0.80 * tightness);
    };

    const splitCurve = (u: number): number => {
      if (u < breakU) return 0;
      const f = Math.min(1, (u - breakU) / Math.max(0.08, 0.20 / pDur));
      return (calm ? 0.55 : 1.0) * ease.outCubic(f);
    };

    const plankOpen = flat
      ? keys([0, 0.75], [0.06, 1], [0.84, 1], [0.96, 0])
      : keys([0, 0.92], [0.06, 1], [0.78, 1], [1, 0.85]);

    const plankAlpha = flat
      ? 1
      : keys([0, 0.25], [0.06, 1], [0.76, 1], [1, 0]);

    fx.shape(larchPlank, {
      name: 'planks', at: startAt, dur: pDur, pos: plankPos, size: plankQuad,
      color: 'primary', color2: 'accent', color3: 'secondary', glow: 0.62,
      alpha: plankAlpha,
      p: {
        halfW: 0.54,
        halfH: plankHalfH,
        grain,
        seam: seamCurve,
        split: splitCurve,
        open: plankOpen,
      },
    });

    // ---- 3. Metallic lock-click sparks at left and right clamp jaws as each plank locks level.
    const clickCount = Math.max(2, Math.round(3 * fx.intensity));
    for (const side of [-1, 1] as const) {
      fx.sprites({
        name: 'clicks', at: lockAt, sprite: 'spark',
        count: clickCount,
        life: [0.09, 0.18],
        from: { shape: 'point', at: [side * plankHalfW, ySlot] },
        dir: side > 0 ? 0 : Math.PI,
        spread: 1.5,
        speed: [1.4, 3.0],
        drag: 4.5,
        gravity: 6.5,
        size: [0.05, 0.08],
        aspect: [2.0, 3.4],
        rot: 'velocity',
        sizeOver: pix ? keys([0, 0.8], [0.25, 1], [0.85, 0.45], [1, 0]) : fall(0.25),
        alphaOver: pix ? undefined : fall(0.35),
        color: clickColors,
        glow: 1,
      });
    }

    // Short metal click sound as each plank locks into the steel clamp rack.
    fx.sound('pop', { at: lockAt, volume: 0.42 });
  }

  // ---- 4. Central fracture crack flash and glow right when the clamped boards snap apart.
  fx.shape(breakCrack, {
    name: 'crack', at: BREAK - 0.01, dur: 0.22,
    size: calm ? ramp(crackR * 0.5, crackR * 0.95, ease.out) : ramp(crackR * 0.4, crackR * 1.15, ease.outExpo),
    color: 'accent', color2: 'primary', color3: crackHot, glow: 0.95,
    alpha: flat ? 1 : (calm ? keys([0, 0.72], [0.35, 0.6], [1, 0]) : fall(0.35, ease.out)),
    p: {
      radius: flat ? keys([0, 0.45], [0.26, 0.78], [0.90, 0]) : ramp(0.45, 0.78, ease.outCubic),
      width: flat ? keys([0, 0.16], [0.24, 0.12], [0.88, 0]) : ramp(0.16, 0.025, ease.out),
      spikes: 8,
    },
  });
  if (soft) {
    fx.shape(glow, {
      name: 'crack', at: BREAK - 0.01, dur: 0.24,
      size: crackR * 1.35, color: 'primary', color2: crackHot, glow: 1,
      alpha: calm ? ramp(0.42, 0, ease.out) : ramp(0.74, 0, ease.out),
      p: { power: 1.8 },
    });
  }
  fx.light({
    name: 'crack', at: BREAK, dur: 0.26,
    color: 'primary', intensity: fall(0.1, ease.out), radius: crackR * 3.4 + 1.2,
  });

  // ---- 5. Flying wooden splinters blasting outward from the snapped board stack under real gravity.
  const shardSizeOver = pix ? keys([0, 0.85], [0.2, 1], [0.82, 0.5], [1, 0]) : fall(0.45);
  const shardAlphaOver = pix ? undefined : fall(0.5);
  const stackBoxH = Math.max(0.22, nPlanks * PLANK_PITCH * 0.9);

  fx.sprites({
    name: 'splinters', at: BREAK, sprite: 'shard',
    count: fx.p.splinterCount * fx.intensity,
    life: [0.20, 0.42],
    from: { shape: 'box', w: 0.18, h: stackBoxH },
    speed: [splinterSpeed * 0.50, splinterSpeed * 1.05],
    drag: 1.9,
    gravity: 11.5,
    size: [0.075, 0.13],
    aspect: [2.4, 4.4],
    rot: 'velocity',
    sizeOver: shardSizeOver,
    alphaOver: shardAlphaOver,
    color: ['primary', 'accent', 'secondary'],
    glow: 0.9,
  });

  fx.sprites({
    name: 'splinters', at: BREAK + 0.015, sprite: 'shard',
    count: Math.max(4, Math.round(fx.p.splinterCount * 0.35)) * fx.intensity,
    life: [0.22, 0.44],
    from: { shape: 'box', w: 0.26, h: stackBoxH },
    speed: [splinterSpeed * 0.30, splinterSpeed * 0.68],
    drag: 1.5,
    gravity: 12.5,
    size: [0.06, 0.105],
    aspect: [1.6, 2.6],
    spin: [-12, 12],
    sizeOver: shardSizeOver,
    alphaOver: shardAlphaOver,
    color: ['secondary', 'primary'],
    glow: 0.72,
  });

  // ---- 6. Fine larch sawdust and resin motes drifting outward and settling under gravity.
  fx.sprites({
    name: 'sawdust', at: BREAK + 0.01, sprite: 'mote',
    count: (8 + nPlanks * 3) * fx.intensity,
    life: [0.22, 0.44],
    from: { shape: 'box', w: 0.30, h: stackBoxH },
    speed: [1.0, 2.9],
    drag: 3.0,
    gravity: 4.5,
    size: [0.06, 0.10],
    sizeOver: pix ? keys([0, 0.6], [0.2, 1], [0.80, 0.45], [1, 0]) : bump(0.2),
    alphaOver: pix ? undefined : fall(0.45),
    color: ['accent', 'secondary', 'primary'],
    glow: 0.82,
  });

  // ---- Signals, camera feel and break sounds.
  fx.signal('locked', allLockedAt);
  fx.signal('break', BREAK);
  fx.feel({ at: BREAK, shake: 0.28, hitstop: 50, zoom: 0.045 });
  fx.sound('heavy', { at: BREAK, volume: 0.92 });
  fx.sound('hit', { at: BREAK + 0.015, volume: 0.7 });
}

export default defineEffect({
  id: 'impact.board-break-splinter-burst',
  title: 'Board Break Splinter Burst',
  category: 'impact',
  kind: 'debris',
  objects: ['rack', 'planks'],
  use: 'Stacked larch planks slide into a steel clamp rack with metallic lock clicks, show a sharp dark seam where the jaws bite, and snap cleanly apart in a burst of flying splinters and sawdust.',
  find: {
    en: ['board break', 'splinter burst', 'plank clamp', 'wood break', 'karate board', 'larch plank', 'dojo break', 'timber snap'],
    zh: ['破板', '木屑飞溅', '木板夹具', '击碎木板', '空手道破板', '道场击打'],
  },
  events: ['break.wood', 'hit.heavy', 'hit.crit'],
  timing: 'once',
  duration: DURATION,
  attack: BREAK,
  extent: 2.1,
  // At max plankWidth (2.45), plankCount (5), splinterSpeed (8.2) and crackSize (1.55), flying splinters and the
  // five-plank rack reach about 3.15 units from the origin.
  extentMax: 3.3,
  elemental: true,
  params: {
    clampTightness: {
      default: 0.65, min: 0.15, max: 1.0,
      about: 'How tightly the steel jaws bite into the plank ends and deepen the dark seam under every edge.',
    },
    plankCount: {
      default: 3, min: 1, max: 5,
      about: 'Number of larch planks sliding into the steel clamp rack; rounded to a whole number.',
    },
    plankWidth: {
      default: 1.82, min: 1.05, max: 2.45,
      about: 'Span of the larch planks and steel clamp rack in units.',
    },
    splinterCount: {
      default: 22, min: 6, max: 46,
      about: 'Number of wooden splinters launched when the clamped planks break.',
    },
    splinterSpeed: {
      default: 5.2, min: 2.4, max: 8.2,
      about: 'Outward launch speed of the flying splinters in units per second.',
    },
    crackSize: {
      default: 0.95, min: 0.45, max: 1.55,
      about: 'Size of the fracture flash and vertical snap cleft at the break point in units.',
    },
    grainContrast: {
      default: 0.65, min: 0.2, max: 1.0,
      about: 'Strength of the larch wood grain bands across every plank.',
    },
  },
  variants: {
    masterStack: {
      about: 'A five-board exhibition break: tight jaws, wide warm amber planks, huge fracture burst and dense splinters.',
      colors: ['#e8963a', '#4c5c70', '#ffe082', '#fff7dc'],
      params: { plankCount: 5, clampTightness: 0.95, plankWidth: 2.25, splinterCount: 40, splinterSpeed: 7.0, crackSize: 1.35 },
      shake: 1.8,
    },
    singleSnap: {
      about: 'A crisp single-board snap: one narrow pine plank locking quickly and splitting in a tight, fast burst.',
      colors: ['#f5c242', '#3a78b5', '#fff2a6'],
      speed: 1.35, scale: 0.85,
      params: { plankCount: 1, clampTightness: 0.45, plankWidth: 1.25, splinterCount: 12, splinterSpeed: 4.0, crackSize: 0.65 },
    },
    ironVise: {
      about: 'A heavy forged clamp break: four planks under maximum bite in crimson and slate steel with no sawdust haze.',
      colors: ['#ff5938', '#334155', '#ffbe4f'],
      params: { plankCount: 4, clampTightness: 1.0, splinterCount: 30, crackSize: 1.15, grainContrast: 0.9 },
      parts: { sawdust: { off: true } },
    },
    sandScatter: {
      about: 'A dry board splits, scattering brown wood splinters through a spray of pale sand.',
      colors: ['#a95929', '#512916', '#d18948', '#ffe4ad'],
      glow: 0, density: 2, scale: 1.15,
      params: { plankCount: 1, plankWidth: 1.36, grainContrast: 0.9, splinterCount: 12, splinterSpeed: 5.4 },
      parts: {
        rack: { off: true }, clicks: { off: true }, crack: { off: true },
        sawdust: { colors: ['#e4bf7b', '#bd934e', '#ffe2a7'], size: 1.6 },
      },
    },
    cleanSplit: {
      about: 'A calm dojo demonstration break: three pale jade-cedar planks splitting smoothly with no clamp click sparks.',
      colors: ['#4fd1a5', '#2a5870', '#c4ffea'],
      speed: 0.84,
      params: { plankCount: 3, clampTightness: 0.55, splinterCount: 16, splinterSpeed: 3.8, grainContrast: 0.45 },
      parts: { clicks: { off: true } },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
