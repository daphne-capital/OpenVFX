import { clamp01, defineEffect, ease, fade, fall, keys, ramp } from '../../core/index.ts';
import type { Fx, Particle } from '../../core/index.ts';
import { burst, disc, glow, ring } from '../../shapes/basic.ts';
import { boostJet } from '../../shapes/boost-jet.ts';

type Params = 'length' | 'coneWidth' | 'pulses' | 'ringSize' | 'sparks' | 'smoke' | 'flicker';

const DURATION = 1.45;

/** Hot exhaust puffs cool from added light to solid smoke in the theme's own mix (never overriding Styling.blend). */
const cooling = (p: Particle): void => {
  p.glow *= (1 - p.u) * (1 - p.u);
};

/**
 * Shared builder for normal and reduced motion (`calm` softens the ignition flash, slows the cone pulses, removes
 * camera shake, and keeps the jet silhouette, whoosh sound and dying smoke puff readable).
 */
function make(fx: Fx<Params>, calm: boolean): void {
  const k = Math.sqrt(fx.intensity);
  const soft = fx.look.edge > 0.2;
  const flat = fx.look.solid > 0;
  const px = fx.look.theme.pixel;
  const len = fx.p.length * (0.85 + 0.15 * k);
  const coneW = fx.p.coneWidth * (0.85 + 0.15 * k);
  const pulseCount = Math.max(1, Math.round(fx.p.pulses));
  const turb = calm ? Math.min(0.45, fx.p.flicker * 0.45) : fx.p.flicker;
  const cool = fx.look.blend === undefined ? cooling : undefined;

  // Quad sizing so uv.x = -0.78 aligns with the exhaust nozzle (0, 0) and uv.x = +0.72 reaches +len with room for jitter.
  const jetDur = 1.18;
  const quadHalfW = len / 1.50;
  const quadHalfH = Math.max(0.72, coneW / 0.56);
  const quadX = 0.78 * quadHalfW;

  /**
   * Four-act timeline over `jetDur` (1.18 s):
   * - 0.00..0.10 s: explosive ignition push to full `length` in a sleek supersonic lance
   * - 0.10..0.20 s: folds back into a shorter, wider roaring cone
   * - 0.18..1.00 s: pulses `pulses` times (default 3) with clear surge & recoil beats
   * - 1.00..1.18 s: shrinks rapidly into a sputtering flicker and dies cleanly to 0
   */
  const pulseWave = (tSec: number): number => {
    if (tSec < 0.16 || tSec > 1.02) return 0;
    const uP = clamp01((tSec - 0.18) / 0.82);
    const cycles = calm ? Math.min(2, pulseCount) : pulseCount;
    const wave = 0.5 - 0.5 * Math.cos(uP * cycles * Math.PI * 2);
    const gate = smoothRange(0.16, 0.22, tSec) * (1 - smoothRange(0.94, 1.02, tSec));
    return wave * gate;
  };

  const reachAt = (u: number): number => {
    const t = u * jetDur;
    if (t <= 0.10) {
      // One crisp push to full length in 0.1 s.
      return 0.16 + 0.84 * ease.outExpo(t / 0.10);
    }
    if (t <= 0.20) {
      // Fold back into the shorter, wider cone.
      return 1 - 0.44 * ease.inOut((t - 0.10) / 0.10);
    }
    if (t <= 1.00) {
      const pw = pulseWave(t);
      return 0.54 + (calm ? 0.14 : 0.30) * pw;
    }
    // After 1.0 s: shrink into a quick sputtering flicker and die to 0 before jetDur ends.
    const f = clamp01((t - 1.00) / (jetDur - 1.00));
    const sputter = calm ? 1 : 0.72 + 0.38 * Math.sin(f * Math.PI * 5 * (0.65 + 0.35 * turb));
    return clamp01((1 - ease.in(f)) * 0.52 * sputter);
  };

  const spreadAt = (u: number): number => {
    const t = u * jetDur;
    if (t <= 0.10) {
      // Sleek, focused supersonic lance during the 0.1 s push.
      return 0.46 + 0.10 * ease.out(t / 0.10);
    }
    if (t <= 0.20) {
      // Flare out into the wider cone as the jet folds back.
      return 0.56 + 0.22 * ease.inOut((t - 0.10) / 0.10);
    }
    if (t <= 1.00) {
      const pw = pulseWave(t);
      return 0.70 + (calm ? 0.14 : 0.28) * pw;
    }
    const f = clamp01((t - 1.00) / (jetDur - 1.00));
    return clamp01((1 - ease.in(f)) * 0.68);
  };

  const coneAt = (u: number): number => {
    const t = u * jetDur;
    if (t <= 0.10) return 0;
    if (t <= 0.22) return ease.inOut((t - 0.10) / 0.12);
    if (t <= 1.00) return 1;
    return clamp01(1 - (t - 1.00) / 0.16);
  };

  const jetPulseAt = (u: number): number => {
    const t = u * jetDur;
    if (t <= 0.14) return 1 - 0.5 * (t / 0.14);
    if (t <= 1.00) return 0.18 + 0.82 * pulseWave(t);
    return clamp01((1 - (t - 1.00) / 0.14) * 0.42);
  };

  // ---- 1. Soft atmospheric heat halo behind the jet on soft themes only (skipped in flat themes for zero ghosts)
  if (soft) {
    fx.shape(glow, {
      name: 'flame', dur: jetDur, pos: [quadX * 0.62, 0], size: [quadHalfW * 0.90, quadHalfH * 0.92],
      color: 'secondary', color2: 'primary', glow: 0.9,
      alpha: (u) => {
        const r = reachAt(u);
        return clamp01(r * (calm ? 0.26 : 0.40) * fx.look.edge);
      },
      p: { radius: 0.94, power: 1.9 },
    });
  }

  // ---- 2. Main nitro flame jet along +x: hot core, primary body, secondary outer sheath & tapered licking tip
  fx.shape(boostJet, {
    name: 'flame', dur: jetDur, pos: [quadX, 0], size: [quadHalfW, quadHalfH],
    color: 'primary', color2: 'core', color3: 'secondary', glow: soft ? 0.92 : 0.2,
    // Keep flat themes at alpha 1 and vanish cleanly by shrinking reach/spread to 0 (zero toon ghosts or pixel checkers).
    alpha: (u) => {
      if (reachAt(u) <= 0.025) return 0;
      if (flat) return 1;
      const t = u * jetDur;
      if (t > 1.04) return clamp01(1 - (t - 1.04) / (jetDur - 1.04));
      return 1;
    },
    p: { reach: reachAt, spread: spreadAt, cone: coneAt, pulse: jetPulseAt, turb, part: 0, px },
  });

  // ---- 3. Supersonic Mach shock diamonds pulsing inside the flame axis (paints `accent` + `core`)
  fx.shape(boostJet, {
    name: 'mach', dur: 1.02, pos: [quadX, 0], size: [quadHalfW, quadHalfH],
    color: 'accent', color2: 'core', color3: 'primary', glow: soft ? 1 : 0.35,
    alpha: (u) => {
      const t = u * 1.02;
      if (t > 0.98) return 0;
      if (flat) return t < 0.94 ? 1 : 0;
      return clamp01(smoothRange(0, 0.04, t) * (1 - smoothRange(0.88, 1.0, t)) * (calm ? 0.72 : 0.96));
    },
    p: {
      reach: (u) => reachAt((u * 1.02) / jetDur),
      spread: (u) => spreadAt((u * 1.02) / jetDur),
      cone: (u) => coneAt((u * 1.02) / jetDur),
      pulse: (u) => jetPulseAt((u * 1.02) / jetDur),
      turb, part: 1, px,
    },
  });

  // ---- 4. Nozzle shockwave ring bursting off the exhaust on ignition (foreshortened vertical ellipse moving along +x)
  const rSize = fx.p.ringSize * (0.85 + 0.15 * k);
  const ringDur = calm ? 0.34 : 0.24;
  fx.shape(ring, {
    name: 'ring', at: 0.0, dur: ringDur,
    pos: (u) => [0.08 + 0.46 * ease.outCubic(u) * (len / 3.4), 0],
    size: [rSize * 0.44, rSize],
    color: 'accent', color2: 'core', glow: soft ? 0.92 : 0.25,
    alpha: flat ? (u) => (u < 0.88 ? 1 : 0) : fall(0.32, ease.out),
    p: {
      radius: ramp(0.16, 0.78, ease.outCubic),
      width: flat ? ramp(0.24, 0, ease.out) : ramp(0.22, 0.04, ease.out),
      bloom: soft ? 0.9 : 0,
    },
  });

  // ---- 5. Hot ignition muzzle flare at the exhaust mouth (0, 0)
  const nozR = Math.max(0.38, coneW * 0.82);
  if (!calm) {
    fx.shape(burst, {
      name: 'nozzle', dur: 0.11, pos: [0.06, 0], size: ramp(nozR * 0.55, nozR * 1.15, ease.outExpo),
      rot: fx.rand.angle(), color: 'accent', color2: 'core', glow: soft ? 1 : 0.3,
      alpha: flat ? (u) => (u < 0.85 ? 1 : 0) : fall(0.35),
      p: { radius: flat ? ramp(0.86, 0.02, ease.in) : 0.84, spikes: 7, sharp: 1.7, inner: 0.3, jitter: 0.38 },
    });
  }
  fx.shape(disc, {
    name: 'nozzle', dur: 0.16, pos: [0.04, 0], size: flat ? ramp(nozR * 0.42, 0.01, ease.in) : ramp(nozR * 0.48, nozR * 0.2, ease.out),
    color: 'accent', color2: 'core', glow: soft ? 1 : 0.25,
    alpha: flat ? (u) => (u < 0.88 ? 1 : 0) : fall(0.25),
    p: { radius: 0.78, bloom: soft ? 0.8 : 0 },
  });

  // ---- 6. Hot exhaust sparks streaming out past the flame along +x with real gravity (arcs gently downward)
  if (fx.p.sparks > 0) {
    const sparkCount = fx.p.sparks * fx.intensity;
    fx.sprites({
      name: 'sparks', sprite: 'spark', at: 0.02, emit: 0.92, count: sparkCount,
      life: [0.22, 0.36], from: { shape: 'line', from: [0.35, -coneW * 0.34], to: [0.35, coneW * 0.34] },
      dir: 0, spread: 0.46, speed: [len * 1.9, len * 3.1], drag: 2.2, gravity: 3.4,
      size: [0.07, 0.12], aspect: [2.4, 4.2], sizeOver: fall(0.35),
      color: ['core', 'accent', 'primary', 'secondary'], alphaOver: fall(0.42), glow: 1,
    });
  }

  // ---- 7. Dying puff of exhaust smoke coughed out as the flame flickers out after 1.0 s (buoyant upward drift)
  if (fx.p.smoke > 0) {
    const smokeCount = fx.p.smoke * fx.intensity;
    const puffScale = Math.max(0.28, Math.min(0.54, coneW * 0.52)) / Math.sqrt(fx.look.chunk);
    fx.sprites({
      name: 'smoke', sprite: 'puff', at: 1.03, emit: 0.12, count: smokeCount,
      life: [0.22, 0.28], from: { shape: 'disc', r: coneW * 0.24, at: [0.18, 0] },
      dir: 0, spread: 0.72, speed: [len * 0.42, len * 0.88], drag: 2.2, gravity: -2.0,
      size: [puffScale * 0.9, puffScale * 1.4],
      sizeOver: flat ? keys([0, 0.55], [0.28, 1.18], [0.76, 0.70], [1, 0]) : ramp(0.55, 1.42, ease.outCubic),
      rot: [0, 6.28], spin: [-1.4, 1.4],
      color: fx.recoloured('smoke') ? ['secondary', 'primary', 'accent'] : ['secondary', 'dark', 'dark'],
      alpha: flat ? 1 : 0.84,
      alphaOver: fade(0.10, 0.46),
      glow: soft ? 0.38 : 0.05, each: cool,
    });
  }

  // ---- 8. Warm dynamic exhaust light, whoosh sound, and light camera shake
  fx.light({
    name: 'light', dur: jetDur, pos: [len * 0.28, 0], color: 'primary', radius: len * 1.45,
    intensity: (u) => {
      const t = u * jetDur;
      if (t >= 1.14) return 0;
      return (0.9 + 1.3 * jetPulseAt(u)) * reachAt(u);
    },
  });
  fx.sound('whoosh', { pitch: 1.04, volume: 0.85 });
  if (fx.p.smoke > 0) fx.sound('pop', { at: 1.02, pitch: 0.62, volume: 0.32 });
  if (!calm) fx.feel({ shake: 0.18 });
}

function smoothRange(a: number, b: number, x: number): number {
  const t = clamp01((x - a) / Math.max(1e-5, b - a));
  return t * t * (3 - 2 * t);
}

export default defineEffect({
  id: 'vehicle.boost',
  title: 'Nitro boost',
  category: 'vehicle',
  use: 'A vehicle fires its boost: a jet of flame shoots along +x in 0.1 s with a nozzle shock ring, folds into a wider pulsing cone, then flickers out into a puff of smoke. Place at the exhaust nozzle and turn it to face backward from the vehicle.',
  find: {
    en: ['nitro boost', 'vehicle boost', 'turbo flame', 'exhaust flame', 'afterburner', 'nitrous jet', 'rocket boost', 'car boost'],
    zh: ['氮气加速', '载具推进', '涡轮喷火', '尾气喷射', '加力燃烧', '氮气尾焰', '赛车加速'],
  },
  events: ['dash'],
  timing: 'once',
  duration: DURATION,
  center: [1.5, 0],
  extent: 2.55,
  extentMax: 4.9,
  elemental: true,
  source: 'vehicles/nitro-shot-flame',
  params: {
    length: { default: 3.4, min: 1.8, max: 5.0, about: 'Peak length of the initial boost flame jet along +x in units.' },
    coneWidth: { default: 0.78, min: 0.42, max: 1.25, about: 'Half-width of the wide pulsing flame cone in units.' },
    pulses: { default: 3, min: 1, max: 6, about: 'Number of afterburner pulses during the wide cone phase (rounded to a whole number).' },
    ringSize: { default: 1.05, min: 0.55, max: 1.75, about: 'Maximum vertical radius of the nozzle shockwave ring bursting off the exhaust, in units.' },
    sparks: { default: 18, min: 0, max: 36, about: 'Number of hot exhaust sparks shot out along the jet; 0 for none.' },
    smoke: { default: 9, min: 0, max: 20, about: 'Number of dying smoke puffs coughed out as the flame ends; 0 for none.' },
    flicker: { default: 1, min: 0.2, max: 2, about: 'Liveliness of the jet flame edge turbulence and final sputter.' },
  },
  variants: {
    nitro: {
      about: 'Electric street-racer NOS burst: razor-long cyan-indigo jet with crisp rapid pulses and bright exhaust sparks.',
      colors: ['#28d8ff', '#2c48ff', '#9bf4ff'],
      params: { length: 4.4, coneWidth: 0.64, pulses: 4, sparks: 28, smoke: 5, flicker: 1.2 },
      pitch: 1.22,
    },
    afterburner: {
      about: 'Heavy jet-engine afterburner: broad roaring orange-gold cone with five tight pulses, wide shock ring and heavier shake.',
      colors: ['#ff8a1f', '#d92818', '#ffe45e'],
      params: { length: 4.2, coneWidth: 1.15, pulses: 5, ringSize: 1.55, sparks: 26, smoke: 12 },
      shake: 1.7, pitch: 0.82,
    },
    overdrive: {
      about: 'Supercharged plasma overdrive: magenta-violet high-energy lance with intense flicker, dense sparks and no smoke.',
      colors: ['#ff38c8', '#7a2aff', '#72f8ff'],
      params: { length: 4.7, coneWidth: 0.74, pulses: 4, sparks: 34, smoke: 0, flicker: 1.75 },
      parts: { smoke: { off: true } },
      pitch: 1.32,
    },
    toxic: {
      about: 'Corrosive bio-fuel turbo spurt: wide sputtering acid-green flame that coughs out a thick lingering smoke cloud.',
      colors: ['#8dff2b', '#288818', '#e6ff6b'],
      params: { length: 2.9, coneWidth: 1.05, pulses: 2, sparks: 10, smoke: 18, flicker: 1.5 },
      pitch: 0.88,
    },
    mini: {
      about: 'Compact kart or hover-bike boost: short, brisk flame pop with two quick pulses, light sparks and a tiny smoke puff.',
      params: { length: 2.0, coneWidth: 0.48, pulses: 2, ringSize: 0.68, sparks: 8, smoke: 4, flicker: 0.75 },
      speed: 1.25, pitch: 1.3,
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
