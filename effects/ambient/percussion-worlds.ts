import { bump, clamp01, defineEffect, ease, fall, keys, lerp, ramp } from '../../core/index.ts';
import type { Role, Vec2 } from '../../core/index.ts';
import { burst, disc, glow } from '../../shapes/basic.ts';

type Param = 'reach' | 'height' | 'sweep' | 'hang' | 'crescent' | 'bow' | 'stickWidth' | 'glints' | 'motes';

/** Where the swing ends, in radians from straight ahead: a little past straight overhead, so the stick stands raised. */
const TOP = 1.85;
/** The pieces the lifted path is cut into for glints that stay behind in the air. */
const PIECES = 4;
/** Seconds the trail layer lives, and the share of that the stick spends climbing; after it the trail folds. */
const TRAIL_DUR = 0.95;
const CLIMB = 0.58;
/** When the crescent starts, and how long it lives. */
const CRES_AT = 0.5;
const CRES_DUR = 0.6;

export default defineEffect({
  id: 'ambient.percussion-worlds',
  title: 'Drums of the World',
  category: 'ambient',
  use: 'A drummer lifts a stick overhead for a big stroke: a pale trail hangs behind the swing and folds into a bright crescent at the top, just before the strike. Play it at the performer, facing the drum.',
  find: {
    en: ['upswing', 'drum stick swing', 'taiko', 'drummer wind up', 'stick arc', 'crescent trail', 'percussion', 'drum strike telegraph', 'raised mallet'],
    zh: ['太鼓', '鼓槌', '挥臂', '弧形光痕', '新月', '击鼓前摇', '打击乐'],
  },
  events: ['attack.heavy', 'attack.melee', 'attack.warning'],
  timing: 'once',
  duration: 1.15,
  extent: 1.7,
  extentMax: 4,
  center: [0.5, 0.5],
  params: {
    reach: { default: 1.5, min: 0.8, max: 2.4, about: 'How far the stick tip is from the performer, in units: a mallet or a long pole.' },
    height: { default: 1, min: 0.6, max: 1.4, about: 'How tall the arc is compared with how wide: low and flat, or a high lift well over the head.' },
    sweep: { default: 2.5, min: 1.6, max: 3.2, about: 'Angle the stick sweeps on its way up, in radians: a short lift from the shoulder or a long wind-up from low down.' },
    hang: { default: 0.55, min: 0.25, max: 0.9, about: 'How much of the swing the pale trail keeps hanging behind the stick before it folds.' },
    crescent: { default: 0.5, min: 0.2, max: 0.9, about: 'Thickness of the bright crescent at the top, in units.' },
    bow: { default: 1.1, min: 0.6, max: 2, about: 'How much of a circle the crescent covers, in radians: a short sliver or a wide moon.' },
    stickWidth: { default: 0.16, min: 0.08, max: 0.3, about: 'Thickness of the stick itself, in units.' },
    glints: { default: 10, min: 0, max: 24, about: 'Small glints left hanging in the air along the trail; 0 for none.' },
    motes: { default: 10, min: 0, max: 24, about: 'Specks that float up from the crescent as it forms; 0 for none.' },
  },
  variants: {
    mallet: {
      about: 'A short, fat mallet: a low arc with a thick stick and a broad crescent.',
      params: { reach: 1.1, height: 0.7, stickWidth: 0.28, crescent: 0.75, bow: 1.6 },
    },
    pole: {
      about: 'A long ceremonial pole raised high over the head, with a thin tall crescent and a long hanging trail.',
      scale: 1.2, params: { reach: 2.2, height: 1.35, stickWidth: 0.1, crescent: 0.3, hang: 0.85 },
    },
    ember: {
      about: 'A fire-drum swing: orange and red light, with plenty of glints and a swarm of rising specks.',
      colors: ['#ff8a2a', '#c4281a', '#ffe08a'], params: { glints: 20, motes: 22 },
    },
    quick: {
      about: 'A snappy flick: a short fast lift with a thin crescent and few specks.',
      speed: 1.5, params: { sweep: 1.8, hang: 0.3, crescent: 0.3, glints: 3, motes: 3 },
    },
    moonlit: {
      about: 'A pale blue-white swing: a slow, wide silver crescent with the stick thinned to a wand.',
      colors: ['#bcd8ff', '#5a7dff', '#ffffff'], speed: 0.8, params: { crescent: 0.8, bow: 1.8, stickWidth: 0.08 },
    },
  },
  source: 'percussion-worlds/upswing-arc',
  build(fx) {
    const { reach, height, sweep, hang, crescent, bow, stickWidth } = fx.p;
    const soft = fx.look.edge > 0.2;
    const pixel = fx.look.theme.pixel > 0;
    /** The head's flare grows with the stick, so a short mallet is not lost in its own light. */
    const kr = Math.sqrt(reach / 1.5);
    const rx = reach * 0.85;
    const ry = reach * height;
    const a0 = TOP - sweep;
    /** The point on the swing at angle a, with the stick's tip pushed out by `out` of the radius. */
    const at = (a: number, out = 1): Vec2 => [Math.cos(a) * rx * out, Math.sin(a) * ry * out];
    /** Where the climb has got to by layer time u of the trail: eased, so the stick slows as it nears the top. */
    const climb = (u: number): number => ease.out(clamp01(u / CLIMB));
    const angleAt = (u: number): number => a0 + sweep * climb(u);
    /** A time inside the play, in seconds, at which the stick has climbed a share `s` of the way. */
    const reached = (s: number): number => TRAIL_DUR * CLIMB * (1 - Math.sqrt(1 - Math.min(0.98, s)));
    const own = (part: string): boolean => fx.recoloured(part, true);
    const hot = (part: string): Role => (own(part) ? 'primary' : 'core');

    // The pale trail: a thin band along the lifted path, its head on the stick and its tail trailing a share of the
    // swing behind. At the top the tail runs up to the head, so the trail is drawn in as the crescent forms.
    const tail = (u: number): number => {
      const h = climb(u);
      if (u <= CLIMB) return Math.max(0, h - hang);
      return lerp(1 - hang, 1, ease.inOut(clamp01((u - CLIMB) / 0.27)));
    };
    const trailWidth = 0.05 + 0.3 * stickWidth;
    fx.ribbon({
      name: 'trail', dur: TRAIL_DUR, path: (s) => at(a0 + sweep * s), head: climb, tail,
      width: keys([0, trailWidth], [0.75, trailWidth], [0.9, 0]), segments: 32,
      color: soft ? ['primary', 'core', hot('trail')] : 'secondary', alpha: fall(0.6), glow: 0.8,
    });

    // The stick: a thick short band from the hand out to the tip, standing at the top of the swing until the strike.
    fx.ribbon({
      name: 'stick', dur: 1.0,
      path: (s, u) => at(angleAt(u / TRAIL_DUR), lerp(0.42, 1, s)),
      head: 1, tail: 0, width: keys([0, stickWidth], [0.82, stickWidth], [0.97, 0]), taper: (s) => 0.55 + 0.45 * s,
      segments: 8, color: soft ? ['secondary', 'accent'] : 'accent', alpha: fall(0.8), glow: 0.2,
    });

    // The tip: a bright head riding the path, flaring as the crescent forms.
    const tip = (u: number): Vec2 => at(angleAt(u));
    const tipSize = (u: number): number => kr * keys([0, 0.12], [CLIMB, 0.3], [0.72, 0.7], [0.95, 0])(u);
    // Soft themes draw the head as a light; flat ones as a small solid disc that grows and shrinks shut.
    if (soft) {
      fx.shape(glow, {
        name: 'tip', dur: TRAIL_DUR, pos: tip, size: tipSize,
        color: 'primary', color2: 'core', alpha: keys([0, 0.4], [0.5, 0.7], [0.74, 1], [0.95, 0]), glow: 1, p: { power: 1.5 },
      });
    } else {
      fx.shape(disc, {
        name: 'tip', dur: TRAIL_DUR, pos: tip, size: (u) => 0.55 * tipSize(u), color: 'primary', color2: 'core', alpha: 1,
        p: { radius: 0.8, hole: -1, bloom: 0 },
      });
    }
    fx.shape(burst, {
      name: 'tip', at: 0.48, dur: 0.45, pos: tip(1), size: (u) => kr * keys([0, 0.1], [0.3, 0.55], [1, 0])(u), rot: ramp(0.2, 1.2),
      color: 'accent', color2: 'core', alpha: fall(0.35), glow: 1, p: { spikes: 6, sharp: 2.2, inner: 0.18, jitter: 0.25 },
    });

    // The crescent: the trail's last stretch drawn in until it is short, thick in the middle and pointed at both
    // ends, bowing out a little as it closes. It ends bright on the stick's tip, just before the strike.
    const span0 = Math.max(bow, hang * sweep);
    const span = (u: number): number => lerp(span0, bow, ease.out(clamp01(u / 0.45)));
    const bulge = (u: number): number => 0.16 * ease.out(clamp01(u / 0.45));
    fx.ribbon({
      name: 'crescent', at: CRES_AT, dur: CRES_DUR,
      path: (s, u) => {
        const w = span(u);
        const a = TOP - w * (1 - s) - 0.04;
        return at(a, 1 + bulge(u) * Math.sin(Math.PI * s));
      },
      head: 1, tail: 0, taper: (s) => Math.sin(Math.PI * s) ** 0.8,
      width: keys([0, 0.04], [0.2, crescent], [0.62, crescent * 0.8], [1, 0]), segments: 28,
      color: soft ? ['secondary', 'core', 'accent'] : 'primary', alpha: fall(0.5), glow: 1,
    });

    // Glints left hanging in the air behind the stick: they do not fall, they only drift a little and go out.
    const n = fx.intensity;
    const glintCount = Math.round(fx.p.glints * n);
    if (glintCount > 0) {
      for (let i = 0; i < PIECES; i += 1) {
        const s = (i + 0.7) / (PIECES + 0.4);
        const count = Math.round((glintCount * (i + 1)) / PIECES) - Math.round((glintCount * i) / PIECES);
        if (count > 0) fx.sprites({
          name: 'glints', sprite: 'spark', at: reached(s), count, emit: 0.06, life: [0.35, 0.6],
          from: { shape: 'disc', r: 0.1 * reach, at: at(a0 + sweep * s) }, speed: [0.1, 0.5], drag: 2,
          size: [0.05, 0.1], aspect: pixel ? 1 : [1, 1.6], rot: [0, 6.28], sizeOver: keys([0, 0.6], [0.3, 1], [1, 0]),
          color: ['core', 'accent', 'primary'], glow: 1, alphaOver: fall(0.45),
        });
      }
    }

    // Specks that lift from the crescent as it closes.
    const moteCount = Math.round(fx.p.motes * n);
    if (moteCount > 0) {
      fx.sprites({
        name: 'motes', sprite: 'mote', at: CRES_AT + 0.05, count: moteCount, emit: 0.12, life: [0.3, 0.42],
        from: { shape: 'disc', r: 0.35 * crescent + 0.1, at: at(TOP - bow * 0.5, 1.08) }, speed: [0.2, 0.8], drag: 1.5,
        gravity: -0.8, size: soft ? [0.06, 0.11] : [0.03, 0.05], sizeOver: bump(0.3), color: ['accent', 'secondary', 'core', 'primary'],
        glow: soft ? 0.9 : 0.3, alphaOver: bump(0.3),
      });
    }

    fx.light({
      name: 'tip', at: 0.35, dur: 0.65, color: 'primary', radius: 3.2 * reach, pos: tip(1),
      intensity: keys([0, 0], [0.4, 1.3], [1, 0]),
    });
    fx.sound('whoosh', { volume: 0.7 });
  },
});
