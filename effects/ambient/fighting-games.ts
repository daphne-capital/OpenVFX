import { bump, defineEffect, ease, fall, keys, ramp } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { burst, disc, glow } from '../../shapes/basic.ts';

type Param = 'sparks' | 'spread' | 'reach' | 'fade' | 'tiers' | 'sparkSize' | 'rays' | 'guard' | 'embers';

/** Top spark speed in units a second at reach 1: with the drag below, the farthest sparks stop roughly 3 to 6 units out. */
const TOP = 19;
const DRAG = 4;

/**
 * A fist meets a guard. The sparks leave the contact point in a fan along +x, in tiers by distance: the nearest tier
 * is gone first and each tier outward lingers a little longer, so the fan dies from the contact point outward.
 * Fixed rays of light mark the arc of the fan and are eaten from their near end the same way. `calm` is the
 * reduced-motion version: the same fan, slower, with no flash.
 */
function fan(fx: Fx<Param>, calm: boolean): void {
  const n = fx.intensity;
  const F = fx.p.fade * (calm ? 1.25 : 1);
  const half = fx.p.spread;
  const tiers = Math.round(fx.p.tiers);
  const reach = fx.p.reach * (calm ? 0.7 : 1);
  const flat = fx.look.solid > 0;

  // The pop at the contact point.
  if (!calm) {
    fx.shape(burst, {
      name: 'flash', dur: 0.12, size: ramp(0.35 * fx.p.guard, 1.05 * fx.p.guard, ease.outExpo), rot: fx.rand.angle(),
      color: 'secondary', color2: 'core', alpha: fall(0.4), glow: 0.9,
      p: { spikes: 9, sharp: 2, inner: ramp(0.3, 0.1), jitter: 0.5 },
    });
    if (fx.look.edge > 0.2) {
      fx.shape(glow, {
        name: 'flash', dur: 0.1, size: ramp(0.5 * fx.p.guard, 1.1 * fx.p.guard, ease.outExpo), color: 'core', color2: 'primary',
        alpha: fall(0.1), glow: 1, p: { power: 1.6 },
      });
    } else {
      fx.shape(disc, {
        name: 'flash', dur: 0.09, size: ramp(0.2 * fx.p.guard, 0.5 * fx.p.guard, ease.outExpo), color: 'core', color2: 'core', glow: 0,
        p: { radius: 0.8, bloom: 0 },
      });
    }
  }

  // The guard: a bracket of light where the fist met the arm, bulging back toward the blow. It sweeps open from the
  // middle outward and closes up from its ends.
  const gr = 0.8 * fx.p.guard;
  fx.ribbon({
    name: 'guard', at: 0.01, dur: calm ? 0.45 : 0.3, color: ['core', 'secondary', 'accent'], glow: 0.9,
    path: (s) => {
      const a = Math.PI + (s - 0.5) * 2.1;
      return [0.5 * fx.p.guard + gr * Math.cos(a), gr * Math.sin(a)];
    },
    head: ramp(0.5, 1, ease.outCubic), tail: ramp(0.5, 0, ease.outCubic),
    width: keys([0, 0], [0.15, 0.32 * fx.p.guard], [1, 0]), taper: (s) => 0.35 + 0.65 * Math.sin(Math.PI * s),
    alpha: 1,
  });

  // The rays: fixed lines of light along the fan, long and short in turn. Each is drawn out and then eaten from its
  // near end, so the nearest part goes first.
  const rays = Math.round(fx.p.rays);
  for (let i = 0; i < rays; i++) {
    const a = rays === 1 ? 0 : (-1 + (2 * i) / (rays - 1)) * half;
    const len = (i % 2 ? 2.1 : 3) * reach;
    const c = Math.cos(a);
    const s = Math.sin(a);
    fx.ribbon({
      name: 'rays', at: 0.01, dur: 0.55 * F, color: ['core', 'accent', 'primary'], glow: 0.8,
      path: (t) => [(0.3 + t * len) * c, (0.3 + t * len) * s],
      head: ramp(0, 1, ease.outExpo), tail: keys([0, 0], [0.3, 0.05], [1, 1]),
      width: (u) => (flat ? 0.1 : 0.08) * (1 - 0.4 * u), alpha: 1,
    });
  }

  // The sparks, in tiers by distance. A tier throws its sparks across a band of speeds that begins where the tier
  // inside it ends, and lives longer than the tier inside it, so they go out in order from the nearest.
  const total = fx.p.sparks * n;
  const hold = (k: number) => keys([0, 0.5], [0.08, 1], [0.55 + 0.1 * k, 1], [1, 0]);
  for (let k = 0; k < tiers; k++) {
    const a = k / tiers;
    const b = (k + 1) / tiers;
    const life = F * (0.4 + 0.6 * ((k + 1) / tiers));
    fx.sprites({
      name: 'sparks', sprite: 'spark', at: 0.005, count: (total * (0.8 + 0.4 * b)) / tiers, emit: 0.04, life: [life * 0.9, life],
      dir: 0, spread: 2 * half, speed: [TOP * reach * (0.18 + 0.82 * a), TOP * reach * (0.18 + 0.82 * b)], drag: DRAG, gravity: 5,
      size: [0.08 * fx.p.sparkSize / fx.look.chunk ** 0.6, 0.13 * fx.p.sparkSize / fx.look.chunk ** 0.6], aspect: [3, 5], sizeOver: hold(k),
      color: ['core', 'secondary', 'accent', 'primary', 'secondary'], glow: 1,
    });
  }

  // Slow embers that hang at the contact point after the fan has gone.
  if (fx.p.embers >= 1) {
    fx.sprites({
      name: 'embers', sprite: 'mote', at: 0.05, count: fx.p.embers * n, emit: 0.1, life: [0.35 * F + 0.15, 0.55 * F + 0.2],
      from: { shape: 'disc', r: 0.25 }, dir: 0, spread: 2.6, speed: [0.5, 2], drag: 2.5, gravity: -1.5,
      size: [0.06, 0.1], sizeOver: bump(0.2), color: ['primary', 'secondary', 'accent'], glow: 1,
    });
  }

  fx.light({ name: 'flash', dur: 0.3, color: 'primary', radius: 3, intensity: keys([0, 1.6], [0.2, 0.7], [1, 0]) });
  fx.feel(calm ? { hitstop: 40 } : { shake: 0.18, hitstop: 40 });
  fx.sound('hit');
}

export default defineEffect({
  id: 'ambient.fighting-games',
  title: 'Spark fan',
  category: 'ambient',
  kind: 'spray',
  objects: [],
  use: 'A blow meets a guard or a parry in a fighting game: a fan of sparks bursts from the contact point along +x. Point it away from the attacker.',
  find: {
    en: ['spark fan', 'block spark', 'guard spark', 'parry', 'clash', 'fighting game', 'blocked hit', 'sparks'],
    zh: ['火花扇', '格挡火花', '招架', '格斗游戏', '碰撞火花'],
  },
  events: ['hit.blocked'],
  timing: 'once',
  duration: 1.1,
  center: [1.4, 0],
  extent: 3,
  extentMax: 5.6,
  elemental: true,
  params: {
    sparks: { default: 24, min: 8, max: 48, about: 'How many sparks are in the fan.' },
    spread: { default: 0.7, min: 0.25, max: 1.3, about: 'Half the width of the fan in radians: 0.25 is a narrow jet, 1.3 nearly a half circle.' },
    reach: { default: 1, min: 0.6, max: 1.6, about: 'How far the sparks fly: 0.6 a short pop, 1.6 a long throw.' },
    fade: { default: 0.6, min: 0.25, max: 0.85, about: 'How long the farthest sparks last, in seconds; the nearer tiers go out one after another before it.' },
    tiers: { default: 3, min: 2, max: 5, about: 'How many bands of sparks go out one after another from the nearest.' },
    sparkSize: { default: 1, min: 0.6, max: 1.8, about: 'Thickness of each spark; 1.8 is fat bolts, 0.6 fine needles.' },
    rays: { default: 7, min: 3, max: 11, about: 'How many fixed rays of light mark the arc of the fan.' },
    guard: { default: 1, min: 0.5, max: 1.7, about: 'Size of the flash and the bracket of light at the guard.' },
    embers: { default: 8, min: 0, max: 20, about: 'How many slow embers hang at the contact point after the fan; 0 for none.' },
  },
  variants: {
    jet: {
      about: 'A narrow, long jet of fine sparks for a grazing blow or a blade scraping along a guard.',
      params: { spread: 0.3, reach: 1.5, sparks: 30, sparkSize: 1.1, rays: 3, embers: 2 },
    },
    shatter: {
      about: 'A wide, heavy fan that breaks a guard: fat sparks thrown in a near half circle with a big flash and a shake.',
      params: { spread: 1.25, sparks: 44, sparkSize: 1.5, guard: 1.5, rays: 11, reach: 1.2 }, shake: 2,
    },
    ice: {
      about: 'Cold blue sparks that hang a little longer and fall slowly, for a frost parry.',
      colors: { primary: '#7fd8ff', secondary: '#2f6bff', accent: '#c8f2ff', core: '#f2fbff' },
      params: { fade: 0.85, embers: 14, reach: 0.9, sparkSize: 1.4, guard: 1.3 }, gravity: 0.4,
    },
    quick: {
      about: 'A fast, tiny flick for a stream of light blocks: few sparks that are gone almost at once.',
      scale: 0.85, speed: 1.3, params: { sparks: 22, tiers: 2, rays: 3, fade: 0.45, embers: 0, sparkSize: 1.3 }, volume: 0.6,
    },
    dullBlade: {
      about: 'A few tiny, fine, short-lived sparks with a small dim flash, as from a dull blade scraping a guard.',
      scale: 0.95, params: { sparks: 22, spread: 0.55, reach: 0.75, sparkSize: 1, tiers: 2, rays: 3, guard: 1, fade: 0.5, embers: 4 },
    },
  },
  build(fx) {
    fan(fx, false);
  },
  reduced(fx) {
    fan(fx, true);
  },
});
