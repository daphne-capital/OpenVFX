import { bump, defineEffect, ease, fall, keys, ramp } from '../../core/index.ts';
import type { Role, Vec2 } from '../../core/index.ts';
import { burst } from '../../shapes/basic.ts';

/** Seconds the blade's leading end takes to cross its whole arc: the draw itself, far quicker than the hand. */
const DRAW = 0.13;
/** Seconds the arc takes to close up and thin away once it has hung. */
const CLOSE = 0.15;
/** How long the hand's blur lasts at hand speed 1. */
const HAND = 0.18;
/** The most echoes the afterimage may have. */
const ECHOES = 4;

export default defineEffect({
  id: 'ambient.samurai-cinema',
  title: 'Sheathe before the stroke',
  category: 'ambient',
  use: 'A swordsman draws in one move. Place it at the hilt, pointing the way they face: a blur of the hand drops in, and a thin bright arc hangs ahead before the blade is clear of its sheath.',
  find: {
    en: ['quick draw', 'iaido', 'sword draw', 'samurai', 'jidaigeki', 'afterimage', 'blade arc', 'drawn blade', 'katana', 'unsheathe', 'fast draw'],
    zh: ['拔刀', '居合', '拔刀斩', '武士', '残影', '刀光', '时代剧'],
  },
  events: ['attack.slash', 'attack.melee'],
  timing: 'once',
  duration: 0.92,
  extent: 2.3,
  center: [1, 0.55],
  extentMax: 3.6,
  elemental: true,
  params: {
    reach: { default: 1.5, min: 0.8, max: 2.2, about: 'Radius of the drawing arc in units: how far the blade reaches.' },
    drawArc: { default: 2, min: 0.8, max: 2.6, about: 'Angle in radians the blade covers while it leaves the sheath: a short flick to a deep sweep.' },
    lift: { default: 1.1, min: 0.3, max: 1.3, about: 'Angle in radians the arc rises at the hilt before it bends over: 0.3 is a flat cut, 1.3 a steep rising draw.' },
    width: { default: 0.1, min: 0.05, max: 0.26, about: 'Thickness of the bright arc at its middle, in units.' },
    afterimage: { default: 0.25, min: 0.08, max: 0.35, about: 'Seconds the arc hangs in the air after the blade has passed, before it closes up and thins away.' },
    echoes: { default: 2, min: 1, max: ECHOES, about: 'Fainter copies of the arc fanned out behind it. Rounded to a whole number.' },
    handSpeed: { default: 1, min: 0.8, max: 2, about: 'How fast the hand drops to the hilt: higher is a shorter blur and an earlier draw.' },
    blurs: { default: 3, min: 1, max: 5, about: 'Streaks in the blur of the hand. Rounded to a whole number.' },
    glints: { default: 6, min: 0, max: 14, about: 'Twinkles of light left along the arc as it hangs; 0 for none.' },
    sparks: { default: 5, min: 2, max: 16, about: 'Sparks scraped off the mouth of the sheath as the steel leaves it.' },
  },
  variants: {
    moonlit: {
      about: 'A cold silver draw under the moon: a pale blue arc with a long, many-layered afterimage and plenty of twinkles.',
      colors: ['#cfe8ff', '#5f86ff', '#ffffff', '#9ec5ff'], params: { afterimage: 0.35, echoes: 4, glints: 12, width: 0.07 },
    },
    crimson: {
      about: 'A killing stroke: a thick blood-red arc with fierce sparks and a single heavy blur of the hand.',
      colors: ['#ff3b30', '#8c0f24', '#ffd8c8', '#ff8a3d'], params: { width: 0.2, sparks: 14, blurs: 1, echoes: 1, drawArc: 2.4 },
    },
    swift: {
      about: 'A lightning quick draw: the hand barely shows, and a short flat arc is gone almost at once.',
      speed: 1.2, params: { handSpeed: 2, afterimage: 0.12, echoes: 1, drawArc: 1.4, lift: 0.5, reach: 1.9, width: 0.2, glints: 4 },
    },
    drifting: {
      about: 'A dreamlike slow draw: the arc hangs for a long time and fans out into many echoes, with no sparks.',
      speed: 0.8, parts: { sparks: { off: true } }, params: { afterimage: 0.35, echoes: 4, handSpeed: 0.8, drawArc: 2.6 },
    },
    mini: {
      about: 'A small, neat draw for a tiny fighter: a short arc and a light blur.',
      scale: 0.85, params: { reach: 1.3, width: 0.24, echoes: 3, blurs: 2, glints: 4, sparks: 4 },
    },
  },
  source: 'samurai-cinema/sheathe-before-the-stroke',
  build(fx) {
    const { reach, drawArc, lift, afterimage } = fx.p;
    const n = fx.intensity;
    const soft = fx.look.edge > 0.2;
    const flat = fx.look.solid > 0;
    const pixel = fx.look.theme.pixel > 0;
    // Flat themes draw thin marks bigger so they still read; pixel art cannot draw anything under one art pixel.
    const thick = pixel ? 2.2 : flat ? 1.5 : 1;
    const echoes = Math.max(1, Math.min(ECHOES, Math.round(fx.p.echoes)));
    const blurs = Math.max(1, Math.round(fx.p.blurs));

    // Timing: the hand drops first, the blade starts to leave a little before the hand has landed, crosses its arc in
    // DRAW seconds, hangs for the afterimage, then closes up.
    const lead = HAND / fx.p.handSpeed;
    const arcAt = lead * 0.7;
    const span = DRAW + afterimage + CLOSE;
    const drawU = DRAW / span;
    const holdU = (DRAW + afterimage) / span;
    const swept = ease.outQuint;

    // The paths. The arc leaves the hilt at the origin rising at angle `lift`, and bends over a circle of `radius` for
    // `drawArc` radians, so it is a crest hanging in front of the swordsman.
    const arcPoint = (radius: number, s: number): Vec2 => {
      const turn = drawArc * s;
      return [radius * (Math.sin(lift) - Math.sin(lift - turn)), radius * (Math.cos(lift - turn) - Math.cos(lift))];
    };
    const arcPath = (radius: number) => (s: number): Vec2 => arcPoint(radius, s);
    const headTail = keys([0, 0], [holdU, 0], [1, 1]);
    const headAt = ramp(0, 1, swept);
    const headCurve = (u: number): number => headAt(Math.min(1, u / drawU));
    const tailCurve = (u: number): number => ease.in(headTail(u));

    // Painting, each part with its job: the arc is the main colour, its hot centre the core, the echoes the second
    // colour and the blur of the hand the accent. A part given colours of its own paints its first colour wherever it
    // would paint the hot core, so that colour shows.
    const own = (part: string): boolean => fx.recoloured(part, true);
    const hot = (part: string): Role => (own(part) ? 'primary' : 'core');

    // ---- the hand: streaks dropping from above and behind to the hilt
    const handDur = Math.max(0.1, lead * 1.25);
    for (let k = 0; k < blurs; k += 1) {
      const t = blurs === 1 ? 0 : k / (blurs - 1) - 0.5;
      const ox = t * 0.5;
      const oy = t * 0.22;
      fx.ribbon({
        name: 'blur', at: 0, dur: handDur,
        path: (s): Vec2 => {
          const a = 1 - s;
          const x0 = -0.95 + ox;
          const y0 = 1.25 + oy;
          return [a * a * x0 + 2 * a * s * (-1.2 + ox) + s * s * (-0.12 + ox * 0.3), a * a * y0 + 2 * a * s * (0.55 + oy) + s * s * (0.04 + oy * 0.3)];
        },
        head: keys([0, 0], [0.6, 1], [1, 1]), tail: keys([0, 0], [0.35, 0.05], [1, 1]),
        width: keys([0, 0.2 * thick], [0.6, 0.16 * thick], [1, 0]),
        color: soft ? ['accent', hot('blur')] : 'accent', alpha: keys([0, 0.85], [0.7, 0.55], [1, 0]), glow: 0.5, segments: 18,
      });
    }

    // ---- the afterimage: fainter, wider copies of the arc, each a little smaller and later than the one before
    for (let i = echoes; i >= 1; i -= 1) {
      const gap = 0.075 * i;
      fx.ribbon({
        name: 'echo', at: arcAt + 0.025 * i, dur: span,
        path: arcPath(reach * (1 - gap)), head: headCurve, tail: tailCurve,
        width: keys([0, fx.p.width * (1.7 + 0.2 * i) * thick], [holdU, fx.p.width * (1.3 + 0.2 * i) * thick], [1, 0]),
        color: 'secondary', alpha: keys([0, 0.5 / (1 + 0.25 * i)], [holdU, 0.35 / (1 + 0.25 * i)], [1, 0]), glow: 0.4, segments: 26,
      });
    }

    // ---- the arc itself: a thin bright line with a hot centre, hanging in the air
    const w = fx.p.width * thick;
    const bodyWidth = keys([0, w], [holdU, w * 0.85], [1, 0]);
    const lineAlpha = keys([0, 1], [holdU, 0.9], [1, 0]);
    fx.ribbon({
      name: 'arc', at: arcAt, dur: span, path: arcPath(reach), head: headCurve, tail: tailCurve, width: bodyWidth,
      color: soft ? ['primary', hot('arc')] : 'primary', alpha: lineAlpha, glow: 1, segments: 30,
    });
    if (soft) {
      fx.ribbon({
        name: 'arc', at: arcAt, dur: span, path: arcPath(reach), head: headCurve, tail: tailCurve,
        width: keys([0, w * 0.4], [holdU, w * 0.3], [1, 0]),
        color: own('arc') ? 'secondary' : 'core', alpha: lineAlpha, glow: 1, segments: 30,
      });
    }

    // ---- the steel's glint riding the blade's leading end, and sparks off the mouth of the sheath
    fx.shape(burst, {
      name: 'glint', at: arcAt, dur: DRAW + 0.14,
      pos: (u): Vec2 => arcPoint(reach, headAt(Math.min(1, (u * (DRAW + 0.14)) / DRAW))),
      size: keys([0, 0.1], [0.4, 0.5 * Math.sqrt(n)], [1, 0]), rot: ramp(0, 0.8),
      color: 'primary', color2: hot('glint'), alpha: fall(0.2), glow: 1,
      p: { radius: 0.95, spikes: 4, sharp: 2.4, inner: 0.06, jitter: 0 },
    });
    const sparkCount = Math.round(fx.p.sparks * n);
    fx.sprites({
      name: 'sparks', sprite: 'spark', count: sparkCount, at: arcAt, emit: 0.05, life: [0.14, 0.3],
      from: { shape: 'point' }, dir: lift * 0.6, spread: 1.1, speed: [2.5, 7], drag: 4, gravity: 6,
      size: pixel ? [0.04, 0.07] : soft ? [0.035, 0.07] : [0.05, 0.09], aspect: pixel ? 1 : [1.8, 3.5], sizeOver: fall(0.3),
      color: own('sparks') ? ['primary', 'primary', 'secondary'] : soft ? ['core', 'primary'] : 'secondary', glow: 1,
    });

    // ---- twinkles left along the arc while it hangs
    const gl = Math.round(fx.p.glints * n);
    if (gl > 0) {
      fx.sprites({
        name: 'glints', sprite: 'flare', count: gl, at: arcAt + DRAW * 0.6, emit: Math.max(0.05, afterimage * 0.9), life: [0.12, 0.26],
        from: { shape: 'arc', r: reach, a0: lift + Math.PI / 2, a1: lift + Math.PI / 2 - drawArc, at: [reach * Math.sin(lift), -reach * Math.cos(lift)] },
        speed: [0.1, 0.5], drag: 3, size: soft ? [0.07, 0.14] : [0.06, 0.1], sizeOver: keys([0, 0.2], [0.25, 1], [0.6, 0.7], [1, 0]),
        color: soft ? [hot('glints'), 'accent'] : [hot('glints'), 'accent', 'accent'], glow: 0.8,
      });
    }

    fx.light({ name: 'light', color: 'primary', at: arcAt, dur: span * 0.8, intensity: bump(0.15), radius: 2.4, pos: [reach * 0.5, reach * 0.3] });
    fx.sound('whoosh', { volume: 0.5, pitch: 1.2 });
    fx.sound('slash', { at: arcAt, volume: 0.8 });
  },
});
