import { bump, defineEffect, ease, fade, fall, keys, ramp } from '../../core/index.ts';
import type { Fx, Particle, Vec2 } from '../../core/index.ts';
import { disc, glow } from '../../shapes/basic.ts';
import { darkWaveFront, shadowWake } from '../../shapes/dark-wave.ts';
import { solidRing } from '../../shapes/solid.ts';

type Param = 'width' | 'travel' | 'height' | 'rollTime' | 'curl' | 'smoke' | 'motes';

// Total duration matches the brief: the wave rolls over 0.8 s and the darkened floor lightens again by 2 s.
const DURATION = 2.0;

/**
 * Darkens billowing shadow smoke while keeping 100% of whatever colour the theme or game painted it with
 * (scaling the resolved rgb keeps recolours and per-part colours intact without falling back to the un-recoloured `dark` role).
 */
const shadowShade = (p: Particle): void => {
  const shade = 0.52 - 0.16 * p.u;
  p.rgb[0] *= shade;
  p.rgb[1] *= shade;
  p.rgb[2] *= shade;
};

/** Shared builder for full and reduced-motion (`calm`) plays. */
function make(fx: Fx<Param>, calm: boolean): void {
  const k = Math.sqrt(fx.intensity);
  const n = fx.intensity;
  const W = fx.p.width * Math.sqrt(0.65 + 0.35 * fx.intensity);
  const T = fx.p.travel;
  const H = fx.p.height * Math.sqrt(0.65 + 0.35 * fx.intensity);
  const roll = fx.p.rollTime;
  const curl = calm ? fx.p.curl * 0.55 : fx.p.curl;

  const soft = fx.look.edge > 0.2;
  const flat = fx.look.solid > 0;
  const P = (Math.sqrt(W * H) * 0.4) / Math.sqrt(fx.look.chunk);

  // Wave front fraction along +x over normalized roll time u (0..1): fast surge out of origin, rolling steadily forward.
  const frontFrac = (u: number): number => ease.outCubic(Math.min(1, Math.max(0, u)));
  const frontX = (u: number): number => 0.15 + (T - 0.15) * frontFrac(u);

  // ---- 1. Darkened floor wake (`wake`): unrolls behind the front over `roll`, lingers dark, then lightens cleanly by 1.94 s.
  const wakeDur = 1.96;
  const wakeHalfX = T * 0.62 + 0.35;
  const wakeCenterX = T * 0.5;
  const wakeHalfY = W * 0.68;
  fx.shape(shadowWake, {
    name: 'wake', space: 'ground', at: 0, dur: wakeDur,
    pos: [wakeCenterX, 0], size: [wakeHalfX, wakeHalfY],
    color: 'secondary', color2: 'bad', color3: 'accent',
    alpha: flat ? 1 : keys([0, 0.65], [0.08, 0.96], [0.88, 0.88], [1, 0]),
    glow: flat ? 0 : 0.24,
    p: {
      front: (u) => Math.max(0.08, frontFrac((u * wakeDur) / Math.max(0.25, roll))),
      recede: (u) => {
        const t = u * wakeDur;
        const start = Math.min(wakeDur - 0.52, roll + 0.22);
        if (t <= start) return 0;
        return ease.inOut(Math.min(1, (t - start) / (wakeDur - start)));
      },
      halfW: 0.64,
      bloom: flat ? 0 : 1,
    },
  });

  // ---- 2. Origin shadow surge (`surge`): darkness erupting from (0, 0) as the wave rises.
  const surgeDur = Math.min(0.42, roll * 0.62);
  if (flat) {
    fx.shape(solidRing, {
      name: 'surge', space: 'ground', at: 0, dur: surgeDur,
      pos: [0.15, 0], size: [W * 0.46, W * 0.58],
      color: 'bad', color2: 'accent', glow: 0, alpha: 1,
      p: {
        radius: ramp(0.18, 0.86, ease.outCubic),
        width: keys([0, 0.24], [0.65, 0.15], [0.92, 0.05], [1, 0]),
      },
    });
  } else {
    fx.shape(disc, {
      name: 'surge', space: 'ground', at: 0, dur: surgeDur,
      pos: [0.15, 0], size: [W * 0.44, W * 0.56],
      color: 'secondary', color2: 'bad', glow: 0.6,
      alpha: keys([0, 0.55], [0.2, 0.88], [1, 0]),
      p: { radius: ramp(0.28, 0.84, ease.outCubic), hole: ramp(0, 0.62, ease.in), bloom: 0.75 },
    });
  }

  // ---- 3. Low rolling front of dark smoke & shadow (`crest`): rises at origin and rolls along +x over `roll`.
  const crestDur = Math.min(roll + 0.2, 1.38);
  const crestHalfX = Math.max(0.85, H * 0.92 + W * 0.16);
  const crestHalfY = Math.max(0.84, H * 0.98);
  fx.shape(darkWaveFront, {
    name: 'crest', at: 0, dur: crestDur,
    pos: (u): Vec2 => {
      const t = u * crestDur;
      const frac = Math.min(1, t / Math.max(0.2, roll));
      const x = frontX(frac);
      const rise = keys([0, 0.35], [0.14, 1], [0.76, 0.94], [1, 0.12])(u);
      return [x, H * 0.42 * rise];
    },
    size: [crestHalfX, crestHalfY],
    color: 'secondary', color2: 'bad', color3: 'accent',
    alpha: flat ? 1 : keys([0, 0.7], [0.1, 0.98], [0.84, 0.92], [1, 0]),
    glow: flat ? 0 : 0.36,
    p: {
      scale: keys([0, 0.42], [0.14, 1], [0.76, 0.96], [1, 0]),
      curl,
      bloom: flat ? 0 : 1,
    },
  });

  // Soft-theme sinister glow tracking beneath the rolling crest.
  if (soft) {
    fx.shape(glow, {
      name: 'crest', at: 0, dur: crestDur * 0.94,
      pos: (u): Vec2 => [frontX(Math.min(1, (u * crestDur * 0.94) / Math.max(0.2, roll))), H * 0.28],
      size: [crestHalfX * 1.15, crestHalfY * 0.95],
      color: 'bad', color2: 'accent', glow: 0.95,
      alpha: keys([0, 0.25 * fx.look.edge], [0.16, 0.52 * fx.look.edge], [0.74, 0.36 * fx.look.edge], [1, 0]),
      p: { radius: 0.92, power: 1.8 },
    });
  }

  // ---- 4. Curling leading-edge wisps (`wisps`): shadow ribbons arching forward off the rolling crest in bad & accent.
  const wispDur = Math.min(roll + 0.16, 1.32);
  const wispCount = calm ? 2 : 3;
  for (let w = 0; w < wispCount; w += 1) {
    const lane = (w / (wispCount - 1) - 0.5) * 2; // -1, 0, +1 (or -1, +1 in calm)
    const yOff = lane * W * 0.24;
    const hScale = 1 - 0.16 * Math.abs(lane);
    const delay = 0.025 * Math.abs(lane);
    const dur = Math.max(0.25, wispDur - delay);
    fx.ribbon({
      name: 'wisps', at: delay, dur,
      path: (s, u) => {
        const t = delay + u * dur;
        const frac = Math.min(1, t / Math.max(0.2, roll));
        const cx = frontX(frac);
        const reach = (0.52 + 0.38 * curl) * H;
        // Arch rises from behind the crest, peaks forward, and curls smoothly downward at the leading tip (s = 1).
        const archX = cx + (s - 0.56) * reach * 1.18 + 0.20 * curl * H * Math.sin(s * Math.PI);
        const waveY = H * 0.12 + Math.sin(s * Math.PI * 0.86) * H * 0.78 * hScale - 0.14 * curl * H * s * s;
        const flutter = calm ? 0 : 0.08 * H * Math.sin(s * 8 - u * 15 + w * 2.1);
        return [archX, yOff + Math.max(-W * 0.32, waveY + flutter)];
      },
      head: keys([0, 0.35], [0.16, 1], [1, 1]),
      tail: keys([0, 0], [0.70, 0.1], [0.94, 1], [1, 1]),
      width: keys([0, 0.04 * H], [0.14, H * 0.22], [0.68, H * 0.14], [0.94, 0], [1, 0]),
      taper: (s) => Math.sin(s * Math.PI) * (0.65 + 0.35 * s),
      color: w === 1 ? ['secondary', 'bad', 'core'] : ['secondary', 'bad', 'accent'],
      alpha: flat ? 1 : keys([0, 0.4], [0.12, 0.96], [0.78, 0.86], [1, 0]),
      glow: flat ? 0 : 0.88,
      segments: 12,
    });
  }

  // ---- 5. Billowing dark smoke (`smoke`): staggered puff bursts along the wave's +x roll with buoyant lift.
  if (fx.p.smoke >= 1) {
    const stations = 4;
    const perStation = (fx.p.smoke * n) / stations;
    for (let i = 0; i < stations; i += 1) {
      const f = (i + 0.42) / stations;
      const atT = roll * (0.04 + 0.76 * (i / (stations - 1)));
      const xPos = 0.2 + (T - 0.35) * f;
      const maxLife = Math.min(0.68, DURATION - atT - 0.08);
      fx.sprites({
        name: 'smoke', sprite: 'puff', at: atT,
        count: Math.max(1, Math.round(perStation)), emit: calm ? 0.12 : 0.08,
        life: [maxLife * 0.6, maxLife],
        from: { shape: 'box', w: T * 0.16, h: W * 0.48, at: [xPos, H * 0.14] },
        dir: 0.38, spread: 0.95,
        speed: calm ? [0.6, 1.3] : [1.1, 2.3],
        drag: 2.6, gravity: -1.15 * Math.max(0.7, H * 0.7),
        size: [0.32 * P, 0.54 * P],
        sizeOver: flat
          ? keys([0, 0.45], [0.24, 1.1], [0.72, 0.85], [1, 0])
          : ramp(0.45, 1.25, ease.outCubic),
        rot: [0, 6.28], spin: [-0.9, 0.9],
        color: ['secondary', 'secondary', 'accent'],
        alphaOver: flat ? undefined : keys([0, 0], [0.16, 0.8], [0.68, 0.62], [1, 0]),
        glow: flat ? 0 : 0.15,
        each: shadowShade,
      });
    }
  }

  // ---- 6. Leading-edge curling motes & cinders (`motes`): bad-role & accent marks whipped off the front under real gravity.
  if (fx.p.motes >= 1) {
    const stations = 4;
    const moteCount = (fx.p.motes * 0.6 * n) / stations;
    const cinderCount = (fx.p.motes * 0.4 * n) / stations;
    for (let i = 0; i < stations; i += 1) {
      const f = (i + 0.55) / stations;
      const atT = roll * (0.04 + 0.78 * (i / (stations - 1)));
      const xPos = 0.25 + (T - 0.25) * f;
      const maxLife = Math.min(0.64, DURATION - atT - 0.08);
      // Buoyant curling bad-role motes lifting off the wave lip.
      fx.sprites({
        name: 'motes', sprite: 'mote', at: atT,
        count: Math.max(1, Math.round(moteCount)), emit: 0.1,
        life: [maxLife * 0.55, maxLife],
        from: { shape: 'box', w: T * 0.14, h: W * 0.54, at: [xPos, H * 0.42] },
        dir: 0.48, spread: 1.15,
        speed: calm ? [0.8, 1.5] : [1.4, 2.8],
        drag: 2.1, gravity: -1.65 * Math.max(0.7, H * 0.75),
        size: [0.075, 0.135],
        sizeOver: flat ? keys([0, 0.6], [0.18, 1], [0.76, 0.86], [1, 0]) : bump(0.25),
        alphaOver: flat ? undefined : fade(0.1, 0.42),
        wobble: { amp: 0.13 * curl, freq: 2.3 },
        color: ['core', 'bad', 'accent'],
        glow: flat ? 0 : 1,
      });
      // Falling bad/accent spark flecks dropping back toward the darkened floor under real downward gravity.
      fx.sprites({
        name: 'motes', sprite: 'spark', at: atT + 0.02,
        count: Math.max(1, Math.round(cinderCount)), emit: 0.08,
        life: [maxLife * 0.5, maxLife * 0.88],
        from: { shape: 'box', w: T * 0.12, h: W * 0.46, at: [xPos, H * 0.56] },
        dir: 0.25, spread: 0.9,
        speed: calm ? [0.9, 1.8] : [1.8, 3.6],
        drag: 2.4, gravity: calm ? 2.8 : 5.4,
        size: [0.06, 0.1], aspect: [2.2, 3.8],
        sizeOver: flat ? keys([0, 0.75], [0.18, 1], [0.76, 0.82], [1, 0]) : fall(0.35),
        alphaOver: flat ? undefined : fall(0.45),
        color: ['core', 'bad', 'accent'],
        glow: flat ? 0 : 1,
      });
    }
  }

  // ---- 7. Dynamic light, feel, signal & sound.
  fx.light({
    name: 'light', at: 0, dur: wakeDur * 0.88, pos: [T * 0.45, H * 0.35],
    color: 'bad', radius: Math.max(3.5, T * 0.9) * k,
    intensity: keys([0, 0.35], [0.18, 1.45], [0.58, 0.95], [1, 0]),
  });

  fx.signal('crest', roll);
  fx.feel(calm ? { at: 0.04, hitstop: 25 } : { at: 0.04, shake: 0.24, hitstop: 25, zoom: 0.025 });
  fx.sound('whoosh', { at: 0, pitch: 0.72, volume: 0.85 });
  fx.sound('sweep', { at: roll * 0.35, pitch: 0.65, volume: 0.55 });
}

export default defineEffect({
  id: 'shadow.dark-wave',
  title: 'Dark wave',
  category: 'shadow',
  kind: 'shadow',
  objects: [],
  use: 'A low wave of dark smoke and shadow rolls forward along +x across the ground, curling with bad-role wisps and motes while darkening the floor behind it until it lightens again; play it at the caster facing the wave direction.',
  find: {
    en: ['dark wave', 'shadow wave', 'darkness wave', 'rolling shadow', 'curse wave', 'corrupt ground', 'dark surge', 'shadow spell'],
    zh: ['暗影波', '黑暗浪潮', '暗波', '阴影波浪', '暗影席卷', '腐蚀地面'],
  },
  events: ['spell.cast'],
  timing: 'once',
  duration: DURATION,
  // Wave travels along +x from 0 to 5, so center sits at the middle of the 5-unit corridor.
  center: [2.5, 0.15],
  extent: 3.65,
  // At travel 6.8, width 3.4, height 2.2 together, the far front and wisps reach ~5.8 units from center [2.5, 0.15].
  extentMax: 6.2,
  elemental: true,
  params: {
    width: { default: 2.2, min: 1.2, max: 3.4, about: 'Width of the rolling shadow front and darkened ground wake across the floor, in units.' },
    travel: { default: 5.0, min: 2.8, max: 6.8, about: 'Distance the dark wave rolls forward along +x in units.' },
    height: { default: 1.35, min: 0.7, max: 2.2, about: 'Height of the curling shadow crest and wisps above the ground, in units.' },
    rollTime: { default: 0.8, min: 0.45, max: 1.15, about: 'Seconds the wave front takes to roll from the origin to its full travel distance.' },
    curl: { default: 1.0, min: 0.35, max: 1.75, about: 'How strongly the leading shadow crest and wisps arch and curl forward.' },
    smoke: { default: 18, min: 0, max: 36, about: 'Dark smoke puffs billowing along the rolling front; 0 for none.' },
    motes: { default: 22, min: 0, max: 44, about: 'Curling wisps and motes in the bad role whipped off the leading edge; 0 for none.' },
  },
  variants: {
    abyss: {
      about: 'A deep violet-indigo abyssal surge: tall curling crest, dense shadow smoke and wide darkened ground.',
      colors: ['#b54dff', '#2c1466', '#61e8ff'],
      params: { width: 2.9, height: 1.85, smoke: 30 },
    },
    crimson: {
      about: 'A cursed blood-red shadow wave: fast lunge with sharp curling wisps and a storm of bad-role motes.',
      colors: ['#ff2e4c', '#4a0d24', '#ff9e3d'],
      params: { rollTime: 0.55, curl: 1.55, motes: 38 },
    },
    phantom: {
      about: 'A ghostly teal shadow drift: slow, low spectral wake with curling wisps and no billowing smoke.',
      colors: ['#2ef2c8', '#153b4a', '#a8ff78'],
      params: { height: 0.9, rollTime: 1.1, smoke: 0, motes: 30 },
      parts: { smoke: { off: true } },
    },
    narrow: {
      about: 'A focused shadow corridor: narrow dark lane reaching far forward along the ground.',
      params: { width: 1.3, travel: 6.5, height: 1.0, curl: 0.7 },
    },
    colorWave: {
      about: 'A bright wave of color rolls forward with a curling pink lip and a turquoise wake.',
      colors: ['#ff468e', '#12e4ed', '#ffce39'],
      params: { width: 2.3, height: 1.7, travel: 4.55, rollTime: 1.1, curl: 1.18, smoke: 0, motes: 8 },
      parts: {
        surge: { off: true },
        wake: { brightness: 1.6 },
        crest: { colors: ['#675aff', '#15ecff', '#fff455'] },
        wisps: { colors: ['#ff4085', '#ff62c5', '#ffd54a'], size: 1.85 },
      },
    },
    steelRipple: {
      about: 'A low black wave sweeps across a gunmetal surface with silver glints along its edge.',
      colors: ['#73889d', '#0c131c', '#dcebf6'],
      glow: 0.12,
      params: { width: 2.1, height: 0.95, travel: 4.8, rollTime: 1.1, curl: 0.82, smoke: 0, motes: 0 },
      parts: {
        surge: { off: true },
        light: { off: true },
        wake: { colors: ['#acbcc8', '#99a6b3', '#f5fbff'], brightness: 1.45 },
        crest: { colors: ['#283745', '#05090e', '#bbc5cf'], size: 1.32 },
        wisps: { colors: ['#ecf7ff', '#78828c', '#dbe3ea'], size: 0.86 },
      },
    },
    chalkShockwave: {
      about: 'A dark red shockwave races over a pale chalk streak and kicks up flecks of white dust.',
      colors: ['#b21521', '#640813', '#e03230'],
      glow: 0.12,
      params: { width: 3.1, travel: 4.6, height: 1.05, rollTime: 0.91, curl: 0.46, smoke: 0, motes: 32 },
      parts: {
        light: { off: true },
        wake: { colors: ['#fffdf0', '#ede9dd', '#fffdf6'], brightness: 1.55 },
        surge: { colors: ['#bc1019', '#a30a12', '#de211b'], size: 1.3, brightness: 1.45 },
        crest: { colors: ['#b71017', '#720610', '#e52a26'], size: 1.48 },
        wisps: { colors: ['#8b0916', '#700812', '#db2428'], size: 1.25 },
        motes: { colors: ['#fffcf5', '#ebe6d8', '#fffdf1'], size: 0.7 },
      },
    },
    colossal: {
      about: 'A towering wall of darkness: wide rolling shadow front, high crest and dense smoke and motes.',
      params: { width: 3.3, travel: 6.4, height: 2.1, smoke: 34, motes: 36 },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
