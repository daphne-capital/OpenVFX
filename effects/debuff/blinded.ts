import { defineEffect, ease, keys, ramp, TAU } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { blindBand } from '../../shapes/blind-band.ts';

type Param = 'bandWidth' | 'turnSpeed' | 'radius' | 'height' | 'blink' | 'wisps' | 'motes' | 'smoke';

/** One 2 s cycle: exact whole number of drawings at both 15 fps (toon) and 12 fps (pixel) for seamless loops. */
const PERIOD = 2;
/** Opening wrap-in handoff time, in seconds. */
const OPEN = 0.24;
/** Ending unwind and blow-away time after stop(), in seconds. */
const RELEASE = 0.56;

/**
 * Periodic thinning curve over one cycle (0..1): holds full thickness most of the time, briefly thins around u = 0.58
 * as if the character almost peeks through, then closes tightly again. Equals 1 at u = 0 and u = 1 so loops join seamlessly.
 */
function blinkCurve(depth: number): (u: number) => number {
  return (u) => {
    const start = 0.42;
    const end = 0.72;
    if (u <= start || u >= end) return 1;
    const x = (u - start) / (end - start);
    const dip = Math.sin(x * Math.PI);
    return 1 - depth * 0.76 * dip * dip;
  };
}

/**
 * Blinded debuff. `calm` is the reduced-motion version: the smoky band holds still without turning or shaking,
 * keeping a calm dark veil, light falling motes, and the sounds.
 */
function blinded(fx: Fx<Param>, calm: boolean): void {
  const R = fx.p.radius;
  const H = fx.p.height;
  const W = fx.p.bandWidth;
  const k = Math.sqrt(fx.intensity);
  const soft = fx.look.edge > 0.2;
  const turn = calm ? 0 : Math.round(fx.p.turnSpeed);
  const phase = fx.rand.next();
  const blowDir = fx.rand.sign();
  const thin = blinkCurve(fx.p.blink);

  // Quad sizing: horizontal half-size puts the wrap at R units (band reaches 0.72 of quad half-width, room for halo);
  // vertical half-size holds band thickness + wavy smoky curls + 3D perspective arc cleanly inside borders.
  const quadW = (R / 0.72) * (1 + 0.08 * (k - 1));
  const quadH = Math.max(0.68, W * 1.72 + 0.18 * fx.p.smoke) * (1 + 0.08 * (k - 1));
  const bandH = Math.min(0.48, (W * 0.62) / quadH);

  // Close curve on stop(): the blindfold swells slightly as it loosens, unwinds sideways, and shrinks cleanly to zero
  // well before RELEASE ends (solid in flat themes -> zero ghosts or checkerboards).
  const closeBand = {
    size: keys([0, 1], [0.16, 1.08], [0.58, 1.04], [0.74, 0], [1, 0]),
    alpha: soft ? keys([0, 1], [0.45, 0.72], [0.76, 0], [1, 0]) : keys([0, 1], [0.64, 1], [0.68, 0], [1, 0]),
    p: { tight: keys([0, 1], [0.6, 0], [1, 0]) },
  };

  // ---- 1. Smoky blindfold band at eye level (cinch-in opening handing off seamlessly to the standing loop at OPEN).
  // Intro phase ends at exact `phase` when u = 1 so the handoff at OPEN has zero angle discontinuity.
  const introPhase = (u: number): number => phase + turn * (u - 1) * (OPEN / PERIOD);
  fx.shape(blindBand, {
    name: 'band', loop: false, dur: OPEN, pos: [0, H], size: [(u) => u >= 1 - 1e-8 ? 0 : quadW, quadH],
    color: 'secondary', color2: 'primary', color3: 'accent', glow: soft ? 0.35 : 0.08,
    alpha: soft ? keys([0, 0.15], [0.35, 0.92], [1, 1]) : 1,
    p: {
      bandH, spin: 0, phase: introPhase, thin: 1,
      tight: ramp(0.2, 1, ease.outCubic), smoke: fx.p.smoke, soft: soft ? 1 : 0, drift: 0,
    },
    close: closeBand,
  });
  fx.shape(blindBand, {
    name: 'band', at: OPEN, pos: [0, H], size: [quadW, quadH],
    color: 'secondary', color2: 'primary', color3: 'accent', glow: soft ? 0.35 : 0.08,
    p: {
      bandH, spin: turn, phase, thin, tight: 1, smoke: fx.p.smoke, soft: soft ? 1 : 0, drift: 0.28 * blowDir,
    },
    close: closeBand,
  });

  // ---- 2. Intertwining smoky veil ribbons wrapping around the head at eye level, unwinding on stop (wisps: 0 for none).
  const wispWeight = fx.p.wisps;
  if (wispWeight > 0) {
    const ribW = (0.075 + 0.055 * W) * Math.sqrt(wispWeight) * (soft ? 1 : 1.15);
    const ribClose = { size: keys([0, 1], [0.46, 0], [1, 0]), alpha: keys([0, 1], [0.48, 1], [0.52, 0], [1, 0]) };
    const strands = calm ? 1 : 2;
    for (let i = 0; i < strands; i += 1) {
      const sign = i === 0 ? 1 : -1;
      const offset = phase * TAU + i * Math.PI;
      const yTilt = sign * W * 0.24;
      const arcSpan = Math.PI * 1.18;
      fx.ribbon({
        name: 'wisps',
        path: (s, u) => {
          const ang = offset + s * arcSpan + u * TAU * turn;
          const x = Math.cos(ang) * R * 1.06;
          const z = Math.sin(ang);
          const wave = Math.sin(s * Math.PI * 2 + u * TAU * (turn === 0 ? 1 : turn)) * W * 0.14 * fx.p.smoke;
          const y = H + z * (W * 0.24) + (s - 0.5) * yTilt + wave;
          return [x, y];
        },
        head: 1, tail: 0, segments: 24,
        width: (u) => ribW * (0.45 + 0.55 * thin(u)),
        taper: (s) => Math.sin(s * Math.PI) ** 0.7,
        color: i === 0 ? ['secondary', 'primary'] : ['accent', 'accent'],
        alpha: soft ? 0.82 : 1, glow: soft ? 0.5 : 0.1,
        close: ribClose,
      });

      // On stop: smoky ribbons unwind off the head and stream away with the breeze.
      fx.ribbon({
        name: 'wisps', when: 'stop', dur: RELEASE * 0.78,
        path: (s, u) => {
          const drift = ease.outCubic(u) * (0.95 + 0.45 * R) * blowDir;
          const ang = offset + s * arcSpan * (1 - 0.45 * u) + u * 2.2 * blowDir;
          const x = Math.cos(ang) * R * (1 + 0.35 * u) + drift * (0.35 + 0.65 * s);
          const y = H + Math.sin(ang) * W * 0.22 * (1 - 0.5 * u) + sign * 0.12 * u + Math.sin(s * 6 + u * 5) * 0.08 * fx.p.smoke;
          return [x, y];
        },
        head: ramp(0.85, 1, ease.out), tail: ramp(0, 0.85, ease.in), segments: 20,
        width: keys([0, ribW * 1.1], [0.3, ribW * 0.9], [0.88, 0], [1, 0]),
        taper: (s) => Math.sin(s * Math.PI) ** 0.65,
        color: i === 0 ? ['secondary', 'primary'] : ['accent', 'accent'],
        alpha: soft ? keys([0, 0.85], [0.65, 0.6], [1, 0]) : keys([0, 1], [0.88, 1], [0.94, 0], [1, 0]),
        glow: soft ? 0.55 : 0.1,
      });
    }
  }

  // ---- 3. Dark smoky motes peeling off the underside of the blindfold and drifting downward under real gravity.
  // Longest life (1.0 s) cleanly divides PERIOD (2 s) so baked loops close without seams.
  const moteRate = fx.p.motes * fx.intensity;
  const soot = fx.recoloured('motes') ? 'accent' : 'dark';
  const bandBox = { shape: 'box' as const, w: R * 1.6, h: W * 0.55, at: [0, H - W * 0.18] as const };
  const shrinkClose = { size: keys([0, 1], [0.32, 0], [1, 0]) };
  const moteSizeOver = keys([0, 0.35], [0.16, 1], [0.72, 0.8], [1, 0]);
  const moteAlphaOver = soft ? keys([0, 0], [0.14, 0.88], [0.72, 0.7], [1, 0]) : keys([0, 1], [0.84, 1], [1, 0]);

  fx.sprites({
    name: 'motes', sprite: 'puff', rate: moteRate * 0.55, life: [0.65, 1], from: bandBox,
    dir: -Math.PI / 2, spread: 0.85, speed: [0.35, 0.78], gravity: 2.0, drag: 0.6,
    size: soft ? [0.12, 0.2] : [0.095, 0.155], sizeOver: moteSizeOver, alphaOver: moteAlphaOver,
    wobble: calm ? undefined : { amp: 0.09 * fx.p.smoke, freq: 1.6 },
    color: ['secondary', 'primary', soot], glow: soft ? 0.52 : 0.05, close: shrinkClose,
  });
  fx.sprites({
    name: 'motes', sprite: 'mote', rate: moteRate * 0.45, life: [0.6, 1], from: bandBox,
    dir: -Math.PI / 2, spread: 0.95, speed: [0.4, 0.88], gravity: 2.35, drag: 0.5,
    size: soft ? [0.075, 0.125] : [0.055, 0.09], sizeOver: moteSizeOver, alphaOver: moteAlphaOver,
    wobble: calm ? undefined : { amp: 0.07, freq: 2.1 },
    color: ['secondary', soot, 'primary'], glow: soft ? 0.58 : 0.05, close: shrinkClose,
  });

  // On stop: smoky blindfold puffs detach and blow away sideways into the air, finishing cleanly well before RELEASE.
  const blowDirAngle = blowDir > 0 ? 0.12 : Math.PI - 0.12;
  fx.sprites({
    name: 'motes', when: 'stop', sprite: 'puff', count: Math.max(4, Math.round(fx.p.motes * 0.65 * k)), emit: 0.08,
    life: [0.18, 0.32], from: { shape: 'box', w: R * 1.6, h: W * 0.65, at: [0, H] }, dir: blowDirAngle, spread: 0.75, speed: [1.8, 3.4], gravity: 0.9, drag: 2.8,
    size: [0.095, 0.16], sizeOver: keys([0, 0.5], [0.2, 1], [0.72, 0.75], [1, 0]),
    alphaOver: soft ? keys([0, 0.9], [0.65, 0.6], [1, 0]) : keys([0, 1], [0.85, 1], [1, 0]),
    color: ['secondary', 'primary', soot], glow: soft ? 0.35 : 0.05,
  });

  // ---- 4. Cursed eye-veil accent glints flickering along the turning band and drifting softly down.
  const glintRate = Math.max(3, Math.round((3 + 0.32 * fx.p.motes) * fx.intensity));
  fx.sprites({
    name: 'glints', sprite: 'spark', rate: glintRate, life: [0.45, 0.6667],
    from: { shape: 'line', from: [-R * 0.82, H - W * 0.1] as const, to: [R * 0.82, H - W * 0.1] as const },
    dir: -Math.PI / 2, spread: 1.1, speed: [0.25, 0.62], gravity: 1.85, drag: 0.9,
    size: soft ? [0.055, 0.095] : [0.05, 0.075], aspect: [1.4, 2.4],
    sizeOver: keys([0, 0.25], [0.18, 1], [0.7, 0.8], [1, 0]),
    alphaOver: soft ? keys([0, 0], [0.15, 0.95], [0.7, 0.75], [1, 0]) : keys([0, 1], [0.84, 1], [1, 0]),
    color: ['accent', 'core', 'primary'], glow: 0.9, close: shrinkClose,
  });

  // ---- 5. Dim cursed light pulsing gently with the blindfold blink and fading out on stop.
  fx.light({
    name: 'light', pos: [0, H], color: 'secondary', radius: R * 2.4 + 0.6,
    intensity: (u) => (0.55 + 0.25 * (1 - thin(u))) * k,
    close: { alpha: keys([0, 1], [0.65, 0], [1, 0]) },
  });

  // ---- 6. Sound and subtle tactile feel: dark enveloping sweep on cast, unwinding whoosh on stop.
  fx.sound('sweep', { pitch: 0.72, volume: 0.68 });
  fx.sound('whoosh', { when: 'stop', pitch: 0.9, volume: 0.55 });
  if (!calm) {
    fx.feel({ shake: 0.05 * k });
  }
}

export default defineEffect({
  id: 'debuff.blinded',
  title: 'Blinded',
  category: 'debuff',
  use: 'A character is blinded by darkness, smoke or glare: a smoky band wraps around the head at eye level, sheds falling motes and unwinds on stop.',
  find: {
    en: ['blinded', 'blind', 'darkness debuff', 'accuracy down', 'blindfold', 'smoke eyes', 'dark veil', 'shadow blind', 'debuff'],
    zh: ['致盲', '失明', '黑暗减益', '命中下降', '蒙眼', '黑雾', '减益'],
  },
  events: ['debuff.blind'],
  timing: 'sustained',
  duration: PERIOD,
  release: RELEASE,
  attack: 0.02,
  extent: 1.9,
  extentMax: 3.1,
  center: [0, 0.35],
  params: {
    bandWidth: { default: 0.5, min: 0.24, max: 0.76, about: 'Vertical thickness of the smoky blindfold band wrapping around the eyes, in units.' },
    turnSpeed: {
      default: 1, min: -2, max: 2,
      about: 'Whole turns the smoky band and orbiting wisps make per 2 s cycle; negative turns the other way, 0 holds still. Rounded to a whole number so the loop has no jump.',
    },
    radius: { default: 0.72, min: 0.45, max: 1.25, about: 'Horizontal width of the wrap around the head, in units; 0.72 fits tightly around a character\'s face.' },
    height: { default: 0.7, min: 0.35, max: 1.35, about: 'Eye-level height of the blindfold band above the origin, in units.' },
    blink: { default: 0.65, min: 0, max: 0.95, about: 'How deeply the band thins for a moment each cycle before closing again; 0 keeps it uniformly thick.' },
    wisps: { default: 1, min: 0, max: 2, about: 'Weight of the swirling smoky veil ribbons wrapping around the band and unwinding on stop; 0 for none.' },
    motes: { default: 14, min: 2, max: 32, about: 'Dark smoky motes peeling off the blindfold and drifting downward per second.' },
    smoke: { default: 0.75, min: 0.2, max: 1.4, about: 'Billowing raggedness and smoky curl along the blindfold edges and tendrils.' },
  },
  variants: {
    shadow: {
      about: 'A heavy curse of shadow: deep obsidian-violet smoke wrapped wide around the eyes with dense falling darkness.',
      colors: ['#5a36b8', '#1d1042', '#b38cff'],
      params: { bandWidth: 0.56, motes: 26, smoke: 1.2, blink: 0.35 },
    },
    sand: {
      about: 'Blinded by stinging grit: a warm ochre dust band whipping fast across the eyes and shedding swirling sandy motes.',
      colors: ['#d9a24c', '#7a4f22', '#ffe099'],
      params: { turnSpeed: 2, bandWidth: 0.36, motes: 24, smoke: 0.95, blink: 0.75 },
    },
    flashblind: {
      about: 'Dazzled by searing light: a pale golden glare band across the eyes that blinks sharply thin and shuts again.',
      colors: ['#ffe88a', '#d99a26', '#ffffff'],
      params: { blink: 0.92, bandWidth: 0.34, smoke: 0.35, wisps: 0.5, motes: 8 },
    },
    ink: {
      about: 'Splashed with dark ink: a thick indigo veil dripping slow heavy blobs with no wrapping veil ribbons.',
      colors: ['#3254b8', '#141e4f', '#66b8ff'],
      params: { bandWidth: 0.62, turnSpeed: 0, wisps: 0, motes: 22, blink: 0.15 },
    },
    curse: {
      about: 'An eldritch hex: a tight crimson-violet blindfold turning backward with vivid flickering glints.',
      colors: ['#d9387a', '#52113a', '#66f0ff'],
      params: { turnSpeed: -2, radius: 0.65, wisps: 1.6, smoke: 1.1, blink: 0.8 },
    },
  },
  build(fx) {
    blinded(fx, false);
  },
  reduced(fx) {
    blinded(fx, true);
  },
});
