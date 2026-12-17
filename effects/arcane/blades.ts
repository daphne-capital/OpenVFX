import { bump, clamp01, defineEffect, ease, fall, keys, lerp } from '../../core/index.ts';
import type { Role } from '../../core/index.ts';
import { steelBlade } from '../../shapes/arcane-blade.ts';

type Params = 'reach' | 'sweep' | 'sheenWidth' | 'slide' | 'linger' | 'thickness' | 'glints' | 'pitch';

/** Seconds the blade takes to cut through its arc; the band of light is on the steel for all of it. */
const SWING = 0.3;
/** Seconds the blade takes to leave once the cut is done: it draws down into its hilt. */
const LEAVE = 0.12;
/** Half the blade's height, in units, at thickness 1: the guard is twice the blade's width. */
const HALF_HEIGHT = 0.3;
/** Pieces the arc is cut into for shedding glints behind the point. */
const PIECES = 4;

/** How far through its cut the blade is after t seconds, 0 to 1: a slow lift, a fast cut and a settle. */
const progress = (t: number): number => ease.inOut(clamp01(t / SWING));

export default defineEffect({
  id: 'arcane.blades',
  title: 'Steel sheen sweep',
  category: 'arcane',
  kind: 'sweep',
  objects: ['blade'],
  source: 'blades/steel-sheen-sweep',
  use: 'A swordsman turns a polished blade through a high cut. Play it on the attacker, facing the way they face: the blade swings from above and behind down in front, a band of light sliding along the steel.',
  find: {
    en: ['sword sheen', 'blade gleam', 'steel glint', 'sword swing', 'polished blade', 'high cut', 'sword shine', 'blade reflection', 'katana'],
    zh: ['剑光', '刀光', '钢刃反光', '挥剑', '高斩', '利刃闪光'],
  },
  events: ['attack.melee', 'attack.heavy'],
  timing: 'once',
  duration: SWING + LEAVE + 0.18,
  extent: 2.5,
  center: [0.3, 0.4],
  extentMax: 4.2,
  params: {
    reach: { default: 1.8, min: 1, max: 3, about: 'Length of the blade from the hand to its point, in units.' },
    sweep: { default: 2.6, min: 1.6, max: 3.6, about: 'Angle the blade turns through, in radians: a short chop or a wide cut.' },
    sheenWidth: { default: 0.18, min: 0.08, max: 0.45, about: 'Width of the band of light on the steel, as a share of the blade: a thin gleam or a broad flash.' },
    slide: { default: 1, min: 0.7, max: 2, about: 'How fast the band slides from the guard to the point: 0.7 and it is still on the steel when the cut ends, 2 and it has left the steel early in the cut.' },
    linger: { default: 0.2, min: 0.05, max: 0.6, about: 'Seconds the light the point leaves behind stays in the air.' },
    thickness: { default: 1, min: 0.6, max: 1.7, about: 'Width of the blade and its guard: a rapier or a broadsword.' },
    glints: { default: 8, min: 0, max: 18, about: 'Stars of light shed along the arc after the point; 0 for none.' },
    pitch: { default: 0, min: -0.6, max: 0.6, about: 'Tilts the whole cut up (positive) or down (negative), in radians.' },
  },
  variants: {
    katana: {
      about: 'A slim, fast katana cut: a narrow blade with a thin bright gleam and a long afterimage.',
      speed: 1.25, params: { thickness: 0.65, sheenWidth: 0.1, linger: 0.4, reach: 2.3 },
    },
    broadsword: {
      about: 'A heavy broadsword: a thick blade turned slowly with a wide band of light.',
      speed: 0.8, params: { thickness: 1.6, sheenWidth: 0.35, reach: 2.2, slide: 0.7, glints: 4 },
    },
    gilded: {
      about: 'A gilded ceremonial blade: golden steel, a white band and a cloud of glints.',
      colors: ['#e8b94a', '#b3862a', '#fff0b8', '#ffffff'], params: { glints: 18, linger: 0.4 },
    },
    frost: {
      about: 'An icy blade: pale blue steel with a cold flash and few glints.',
      colors: ['#8fd8ff', '#4a9bd8', '#dff6ff', '#ffffff'], params: { sheenWidth: 0.3, glints: 3 },
    },
    swiftCut: {
      about: 'A quick low cut: a short sweep tilted down with no light left in the air.',
      params: { sweep: 1.8, pitch: -0.4, slide: 2 }, parts: { trail: { off: true } },
    },
    icySheen: {
      about: 'An icy sheen spreading along polished steel: a slow broad band of frost light gliding from guard to tip with cold glints.',
      speed: 0.65,
      colors: ['#8e9aa8', '#3cb8ff', '#c8f2ff', '#7ce8ff'],
      params: { reach: 2.3, thickness: 1.45, sweep: 1.6, pitch: -0.4, sheenWidth: 0.45, slide: 0.7, glints: 10 },
      parts: { trail: { off: true } },
    },
  },
  build(fx) {
    const { reach, sweep, thickness, pitch } = fx.p;
    const soft = fx.look.edge > 0.2;
    const pixel = fx.look.theme.pixel > 0;
    const a0 = 2 + pitch;
    const angle = (t: number): number => a0 - sweep * progress(t);
    const hh = HALF_HEIGHT * thickness;

    // Colours: the steel is the main colour, the band of light the hot core, the guard and the edge's line the
    // contrast colour, the light left behind the point the second colour. Left to the theme, the guard is gold; a
    // game's own colours take the roles a list is laid on instead.
    const own = (part: string, given: Role, plain: Role): Role => (fx.recoloured(part) ? given : plain);
    const paleOnLight: Role = fx.look.backdrop === 'light' ? 'gold' : 'core';
    const hot = (part: string): Role => (fx.recoloured(part) ? 'core' : paleOnLight);

    // The blade: it rises into view at the hand, turns through its cut, then draws down into its hilt.
    const D = SWING + LEAVE;
    const scale = (u: number): number => {
      const t = u * D;
      return ease.out(clamp01(t / 0.06)) * (1 - ease.in(clamp01((t - SWING) / LEAVE)));
    };
    const along = (u: number): readonly [number, number] => {
      const a = angle(u * D);
      const half = (reach / 2) * scale(u);
      return [Math.cos(a) * half, Math.sin(a) * half];
    };
    // Where the band of light is along the blade: it enters at the guard and runs to the point and off it.
    const BAND_FROM = -0.25;
    const BAND_TO = 1.25;
    const run = SWING;
    const band = (u: number): number => lerp(BAND_FROM, BAND_TO, clamp01((u * D * fx.p.slide) / run));
    fx.shape(steelBlade, {
      name: 'blade', dur: D, pos: along, size: [(u) => (reach / 2) * 1.08 * scale(u), (u) => hh * 1.08 * scale(u)], rot: (u) => angle(u * D),
      color: own('blade', 'primary', 'primary'), color2: hot('blade'), color3: own('blade', 'accent', 'gold'), glow: 0.5,
      p: { band, sw: fx.p.sheenWidth, edge: 1 },
    });

    // The light the point leaves in the air: a thin crescent that is drawn behind it and then closes up.
    const R = reach * 0.98;
    const T = SWING + fx.p.linger;
    const ahead = (s: number): [number, number] => {
      const a = a0 - sweep * s;
      return [Math.cos(a) * R, Math.sin(a) * R];
    };
    const wTrail = 0.16 * thickness;
    fx.ribbon({
      name: 'trail', dur: T, path: ahead, head: (u) => progress(u * T), tail: (u) => progress((u * T - fx.p.linger) / 1),
      width: keys([0, wTrail], [0.6, wTrail * 0.8], [1, wTrail * 0.4]),
      color: ['secondary', 'primary', 'accent'], alpha: fall(0.75), glow: 0.8, segments: 28,
    });

    // The moment the band of light leaves the point: one bright star at the tip.
    const exit = Math.min(SWING * 0.95, (run * (1 - BAND_FROM)) / (BAND_TO - BAND_FROM) / fx.p.slide);
    const flareK = soft ? 1.4 : pixel ? 0.5 : 0.8;
    const tipAngle = angle(exit);
    fx.sprites({
      name: 'flare', sprite: 'flare', count: 1, at: exit, life: 0.2,
      from: { shape: 'point', at: [Math.cos(tipAngle) * R, Math.sin(tipAngle) * R] }, speed: 0,
      size: [0.5 * Math.sqrt(reach / 1.8) * flareK, 0.6 * Math.sqrt(reach / 1.8) * flareK], sizeOver: bump(0.35),
      color: [hot('flare'), 'secondary'], glow: 1,
    });

    // Glints, shed along the arc just behind the point as it passes.
    const count = Math.round(fx.p.glints);
    if (count > 0) {
      const when = (f: number): number => {
        let lo = 0;
        let hi = SWING;
        for (let i = 0; i < 18; i += 1) {
          const mid = (lo + hi) / 2;
          if (progress(mid) < f) lo = mid;
          else hi = mid;
        }
        return hi;
      };
      const k = Math.sqrt(reach / 1.8);
      for (let i = 0; i < PIECES; i += 1) {
        const n = Math.round((count * (i + 1)) / PIECES) - Math.round((count * i) / PIECES);
        const f0 = i / PIECES;
        const f1 = (i + 1) / PIECES;
        const at = when(Math.max(f1 - 0.05, 0.02)) + 0.02;
        if (n > 0) {
          fx.sprites({
            name: 'glints', sprite: 'flare', count: n * fx.intensity, at, emit: Math.max(0.02, when(Math.min(1, f1 + 0.25)) - at), life: [0.12, 0.22],
            from: { shape: 'arc', r: reach * 0.95, a0: a0 - sweep * f0, a1: a0 - sweep * f1 }, speed: [0.4 * k, 1.2 * k], drag: 3,
            size: pixel ? [0.07 * k, 0.1 * k] : [0.07 * k * (soft ? 1.7 : 1), 0.12 * k * (soft ? 1.7 : 1)], sizeOver: keys([0, 0.3], [0.2, 1], [0.55, 0.8], [1, 0]),
            color: [hot('glints'), 'secondary'], glow: 0.8,
          });
        }
      }
    }

    fx.light({ name: 'light', dur: D, pos: [Math.cos(a0 - sweep / 2) * reach * 0.5, Math.sin(a0 - sweep / 2) * reach * 0.5], color: 'core', intensity: bump(0.4), radius: reach * 1.5 });
    fx.sound('slash');
  },
});
