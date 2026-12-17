import { clamp01, defineEffect, ease, fall, keys, ramp } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { burst, glow, ring } from '../../shapes/basic.ts';
import { punchLens, stareEye, stareGrin } from '../../shapes/ambient-stare.ts';

type Param =
  | 'zoomSpeed' | 'overshootDepth' | 'eyeSize' | 'eyeGap' | 'pupil' | 'judder' | 'judderRate'
  | 'focusLines' | 'streaks' | 'grinWidth' | 'grinCurve' | 'teeth' | 'lens';

/** The whole play, in seconds. */
const D = 1.5;
/** Seconds the picture takes to leave at the end. */
const LEAVE = 0.3;
/** The eye shape's white fills this share of its quad. */
const EYE_FILL = 0.8;

/** A repeatable pseudo-random number in -1..1 for step `n` and stream `k`. */
const noise = (n: number, k: number): number => {
  const v = Math.sin(n * 127.1 + k * 311.7) * 43758.5453;
  return (v - Math.floor(v)) * 2 - 1;
};

/**
 * The stare. A hard push inward (the eyes swell, the picture is drawn in), a few shakes that die away, and a grin that
 * is left frozen until the face leaves. `calm` is the reduced-motion version: the same stare, swelling gently, with no
 * shaking, no warp and no streaks.
 */
function stare(fx: Fx<Param>, calm: boolean): void {
  const n = fx.intensity;
  const p = fx.p;
  const ts = calm ? 0.3 : Math.max(0.075, 0.15 / p.zoomSpeed);
  const ov = calm ? 0 : p.overshootDepth;
  const amp = calm ? 0 : p.judder;
  const rate = p.judderRate;

  /** The push over seconds: out to 1 + overshoot at the end of the snap, then back to rest with a small rebound. */
  const push = (t: number): number => (t < ts ? (1 + ov) * ease.outCubic(t / ts) : 1 + ov * Math.exp(-(t - ts) * 6.5) * Math.cos((t - ts) * 13));
  /** 1 until the end, then 0 over the last moments: the face leaves. */
  const stay = (t: number): number => 1 - ease.smooth(clamp01((t - (D - LEAVE)) / LEAVE));
  /** How much the picture still shakes: it dies away, and is quite still 0.7 s after the snap. */
  const shake = (t: number): number => (t < ts ? 0 : Math.exp(-(t - ts) * 3.5) * (1 - ease.smooth(clamp01((t - ts) / 0.7))));
  /** A shake offset on axis k: it changes `rate` times a second and holds between. */
  const jit = (t: number, k: number): number => amp * shake(t) * noise(Math.floor(t * rate), k);

  const swell = (t: number): number => 0.55 + 0.45 * push(t);

  // The focus lines: needles drawn inward toward the eyes, hardest at the snap.
  fx.shape(burst, {
    name: 'focus', dur: D, size: (u) => 3.9 * (0.82 + 0.18 * Math.min(1, push(u * D))) * stay(u * D),
    rot: (u) => jit(u * D, 2) * 0.35,
    color: 'accent', color2: 'primary',
    alpha: (u) => (u * D < ts ? 1 : 0.5 + 0.5 * Math.exp(-(u * D - ts) * 2.5)) * stay(u * D),
    glow: 0.5, p: { radius: 0.92, spikes: Math.round(p.focusLines), sharp: 2.2, inner: 0.16, jitter: 0.55 },
  });

  // The picture itself pulled in, where the host gives its picture; elsewhere the eyes and lines carry it.
  if (!calm) {
    fx.post(punchLens, {
      name: 'focus', anchored: true, dur: D, alpha: (u) => stay(u * D), fallback: 'none',
      p: { amount: (u) => p.lens * Math.max(0, push(u * D)) * (1 + 0.12 * shake(u * D) * noise(Math.floor(u * D * rate), 3)), radius: 7, flat: 0.45 },
    });
  }

  // The flash of the hit: a ring thrown outward and a brief pool of light.
  if (!calm && fx.look.edge > 0.2) {
    fx.shape(glow, {
      name: 'flash', dur: 0.2, size: ramp(1.6, 3.4, ease.outExpo), color: 'primary', color2: 'core', glow: 1,
      alpha: keys([0, 0.9], [1, 0]), p: { power: 1.7 },
    });
  }
  if (!calm) fx.shape(ring, {
    name: 'flash', dur: 0.26, size: 3.4, color: 'primary', color2: 'core', alpha: fall(0.3, ease.out), glow: 0.8,
    p: { radius: ramp(0.12, 0.95, ease.outCubic), width: ramp(0.16, 0.02, ease.out) },
  });

  // Streaks racing in from the edge of the frame to the eyes.
  if (!calm && p.streaks >= 1) {
    fx.sprites({
      name: 'streaks', sprite: 'spark', count: p.streaks * n, emit: ts, life: [0.14, 0.22], from: { shape: 'ring', r: 3.3 },
      speed: 0, pull: { to: [0, 0.3], over: ramp(0, 1, ease.in) }, rot: 'radial', size: [0.07, 0.12], aspect: [5, 8],
      sizeOver: fall(0.3), alphaOver: fall(0.5), color: ['accent', 'core', 'primary'], glow: 1,
    });
  }

  // The eyes: they swell past where they began, shake and settle.
  for (const side of [-1, 1]) {
    fx.shape(stareEye, {
      name: 'eyes',
      pos: (u) => {
        const t = u * D;
        return [side * p.eyeGap * (0.6 + 0.4 * push(t)) + jit(t, 0), 0.5 + jit(t, 1)];
      },
      size: (u) => (p.eyeSize / EYE_FILL) * swell(u * D) * stay(u * D) * Math.min(1, 0.2 + u * D / 0.05),
      dur: D, color: 'core', color2: 'accent', color3: 'secondary',
      alpha: (u) => (calm ? Math.min(1, u * D / 0.3) : 1) * stay(u * D), glow: 0.5,
      p: { iris: 0.55, pupil: p.pupil, look: 0 },
    });
  }

  // The grin: it arrives as the shaking dies, then stays still.
  const tg = ts + (calm ? 0.1 : 0.34);
  const gw = p.grinWidth / 2 / 0.8;
  fx.shape(stareGrin, {
    name: 'grin', at: tg, dur: D - tg,
    pos: (u) => {
      const t = tg + u * (D - tg);
      return [jit(t, 0) * 0.4, -0.95 - 0.5 * p.eyeSize + jit(t, 1) * 0.4];
    },
    size: (u) => {
      const t = tg + u * (D - tg);
      return gw * (0.35 + 0.65 * ease.outBack(clamp01(u * (D - tg) / 0.12))) * stay(t);
    },
    color: 'core', color2: 'primary', color3: 'secondary',
    alpha: (u) => Math.min(1, u * (D - tg) / 0.04) * stay(tg + u * (D - tg)), glow: 0.4,
    p: { curve: p.grinCurve, open: 0.4, teeth: Math.round(p.teeth) },
  });

  fx.feel(calm ? { hitstop: 40 } : { shake: 0.45, zoom: 0.06, hitstop: 50 });
  fx.sound('whoosh', { volume: 0.5 });
  fx.sound('hit', { at: ts, volume: 0.9 });
  fx.sound('pop', { at: tg, volume: 0.5, pitch: 1.4 });
}

export default defineEffect({
  id: 'ambient.internet-culture',
  title: 'Punch-in stare',
  category: 'ambient',
  kind: 'jolt',
  objects: ['eyes', 'grin'],
  use: 'A shocked reaction beat: play it on a face or a portrait for the instant of surprise, a hard push inward that ends on a frozen grin.',
  find: {
    en: ['punch in', 'stare', 'reaction shot', 'meme zoom', 'crash zoom', 'shocked face', 'startled', 'jump scare', 'dramatic zoom', 'frozen grin'],
    zh: ['推镜头', '冲击变焦', '震惊表情', '表情包', '惊吓', '瞪眼', '僵住'],
  },
  events: ['enemy.alert', 'attack.warning'],
  timing: 'once',
  duration: D,
  extent: 3.6,
  extentMax: 5.6,
  needs: ['scene-image'],
  source: 'internet-culture/punch-in-stare',
  params: {
    zoomSpeed: { default: 1, min: 0.5, max: 2, about: 'How hard the push inward is: 0.5 takes 0.3 s to land, 2 snaps in a single drawing.' },
    overshootDepth: { default: 0.35, min: 0, max: 0.8, about: 'How far the push overshoots before it rests: 0 stops dead at the end of the push, 0.8 swells almost double and shrinks back.' },
    eyeSize: { default: 1.2, min: 0.7, max: 2, about: 'Radius of each eye once the push lands, in units; large eyes swell out of the frame.' },
    eyeGap: { default: 1.4, min: 0.5, max: 1.8, about: 'How far apart the eyes sit from the middle, in units; they spread a little as they swell.' },
    pupil: { default: 0.4, min: 0.15, max: 0.65, about: 'Size of the pupil as a share of the iris: small is a fright, large is dazed.' },
    judder: { default: 0.14, min: 0, max: 0.4, about: 'How far the picture shakes after the push, in units; 0 for none, a stare held perfectly still.' },
    judderRate: { default: 15, min: 6, max: 24, about: 'How many times a second the picture jumps to a new place while it shakes.' },
    focusLines: { default: 26, min: 10, max: 48, about: 'How many needles of the focus lines drawn in toward the eyes.' },
    streaks: { default: 20, min: 0, max: 44, about: 'How many bright streaks race in from the frame edge as the push lands; 0 for none.' },
    grinWidth: { default: 2.6, min: 1.2, max: 4.2, about: 'Width of the frozen grin, in units.' },
    grinCurve: { default: 0.55, min: 0.1, max: 1, about: 'How far the corners of the grin curl up: low is a flat smirk, high a wide hook.' },
    teeth: { default: 6, min: 3, max: 10, about: 'How many teeth show across the grin. Rounded to a whole number.' },
    lens: { default: 0.32, min: 0.1, max: 0.6, about: 'How far the game\'s own picture is drawn in behind the face, where the host gives its picture.' },
  },
  variants: {
    jumpscare: {
      about: 'A violent jump scare: a very hard push with a deep overshoot, a heavy shake and tiny pupils.',
      params: { zoomSpeed: 2, overshootDepth: 0.7, judder: 0.35, pupil: 0.15, eyeSize: 1.7 }, shake: 1.4,
    },
    smug: {
      about: 'A slow, smug push with no shake: wide eyes with big pupils and a broad grin.',
      speed: 0.9, params: { zoomSpeed: 0.55, overshootDepth: 0.1, judder: 0, pupil: 0.5, grinWidth: 3.6, grinCurve: 0.9 },
    },
    mini: {
      about: 'A small reaction pip for a corner of the screen: little eyes, a short grin and no focus lines.',
      scale: 0.6, params: { eyeSize: 0.8, grinWidth: 1.6, streaks: 8 }, parts: { focus: { off: true } },
    },
    toxic: {
      about: 'A sickly green stare with many streaks and a toothy grin.',
      colors: { primary: '#7cff3c', secondary: '#1f6b1c', accent: '#d8ff6a', core: '#f4ffd8' }, params: { teeth: 9, streaks: 36 },
    },
    startledRobot: {
      about: 'A startled robot face: cold steel-blue eyes with tiny lens-like pupils and a flat, ruler-straight grille of teeth, jolting hard.',
      colors: { primary: '#4cc8ff', secondary: '#27384f', accent: '#9fdcff', core: '#e6f4ff' },
      params: { zoomSpeed: 1.6, overshootDepth: 0.5, judder: 0.3, judderRate: 20, pupil: 0.18, eyeSize: 1.4, grinWidth: 2.2, grinCurve: 0.1, teeth: 10 },
    },
    bare: {
      about: 'Only the eyes and the grin: no focus lines, no streaks, no flash.',
      parts: { focus: { off: true }, streaks: { off: true }, flash: { off: true } },
    },
  },
  build(fx) {
    stare(fx, false);
  },
  reduced(fx) {
    stare(fx, true);
  },
});
