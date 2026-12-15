import { defineEffect, fall, keys, TAU } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { disc, glow, ring } from '../../shapes/basic.ts';
import { patakaBeam, patakaHand } from '../../shapes/holy-pataka.ts';

type Param = 'reach' | 'fan' | 'spread' | 'wrist' | 'turns' | 'height' | 'pillars' | 'shadow' | 'motes';

/** The pillars stand at angles from -span to +span; the beam swings through wrist, so span reaches a little past it. */
const spanOf = (wrist: number): number => wrist + 0.35;

/**
 * The pataka blade: a flat hand held upright at the origin, pointing along +x, with a clean edge of light running up its
 * leading side and a wedge of light laid on the stage floor in front of it. The wrist turns to and fro (`turns` times a
 * period, `wrist` radians each way): the hand tilts and the wedge swings across the floor, and as it swings, the shadow of
 * each pillar standing on the floor slides across it, from one pillar to the next. `calm` is the reduced-motion version:
 * the wrist and the beam stand still, and the shadows with them.
 *
 * Colours. The hand and the light are `primary`, lit `core` along the edge and at the fingertips, with `accent` at the
 * wrist and `secondary` at the far end of the beam; the pillars are `secondary` with `accent` on top; the motes
 * rising off the edge are `core` and `accent`.
 */
function blade(fx: Fx<Param>, calm: boolean): void {
  const { reach, fan, spread, wrist, height, pillars, shadow, motes } = fx.p;
  const turns = Math.max(1, Math.round(fx.p.turns));
  const n = Math.max(2, Math.min(5, Math.round(pillars)));
  const swing = calm ? 0 : wrist;
  const span = spanOf(wrist);
  const chunk = fx.look.chunk;
  /** The wrist's angle at layer time u: one whole swing, to and fro, `turns` times a period. */
  const turn = (u: number): number => swing * Math.sin(TAU * turns * u);

  // The pool of light where the hand stands, on the floor.
  // Soft themes get a pool of soft light; flat themes a solid disc (a soft pool would dither there).
  if (fx.look.solid > 0) {
    fx.shape(disc, {
      name: 'beam', space: 'ground', size: 0.55 * Math.sqrt(fx.intensity) + 0.2, color: 'primary', color2: 'core', glow: 0,
      p: { radius: 0.85, bloom: 0 }, close: { size: fall(0) },
    });
  } else {
    fx.shape(glow, {
      name: 'beam', space: 'ground', size: 0.9 * Math.sqrt(fx.intensity) + 0.4, color: 'primary', color2: 'core', glow: 0.8, alpha: 0.7,
      p: { radius: 1, power: 1.2 }, close: { size: fall(0) },
    });
  }
  // The wedge of light on the floor. It closes as the wrist is released: the fan narrows to nothing.
  fx.shape(patakaBeam, {
    name: 'beam', space: 'ground', size: reach, color: 'primary', color2: 'core', color3: 'secondary', glow: 0.7,
    p: { fan, wrist: swing, turns, pillars: n, span, shadow, line: 0.035 * chunk, px: fx.look.theme.pixel },
    close: { p: { fan: fall(0) }, alpha: fall(0.2) },
  });
  // Pillars stand on the floor where the shadows start: a dark base with a lit top, as discs.
  for (let k = 0; k < n; k++) {
    const a = span * ((2 * k) / (n - 1) - 1);
    const r = reach * (0.5 + 0.12 * ((k * 2) % 3));
    const pos: [number, number] = [Math.cos(a) * r, Math.sin(a) * r];
    fx.shape(disc, {
      name: 'pillars', space: 'ground', size: 0.26 * chunk, pos, color: 'secondary', color2: 'accent', glow: 0.3,
      p: { radius: 0.8, bloom: 0.4 }, close: { size: fall(0) },
    });
    fx.shape(ring, {
      name: 'pillars', space: 'ground', size: 0.38 * chunk, pos, color: 'accent', color2: 'core', glow: 0.5,
      p: { radius: 0.66, width: 0.1, bloom: 0.2 }, close: { size: fall(0) },
    });
  }
  // The hand stands on the wrist at the origin and tilts with it.
  const half = height * 1.15;
  fx.shape(patakaHand, {
    name: 'hand', size: half, pos: [0, 0], rot: (u) => -0.3 * turn(u), color: 'primary', color2: 'core', color3: 'accent', glow: 0.6,
    p: { h: height, spread, shine: 1 }, close: { p: { h: fall(0) } },
  });
  // The clean edge of light: a bright line up the hand's leading side, longer than the hand, swinging with it.
  const edgeX = 0.2 * height;
  fx.ribbon({
    name: 'edge', color: ['core', 'primary'], glow: 1, segments: 8, head: 1, tail: 0,
    path: (s, u) => {
      const a = -0.3 * turn(u);
      const y = 0.04 * height + s * 1.5 * height;
      return [edgeX * Math.cos(a) - y * Math.sin(a), edgeX * Math.sin(a) + y * Math.cos(a)];
    },
    width: fx.look.chunk * 0.07, taper: (s) => 1 - 0.85 * s * s, close: { size: fall(0), alpha: fall(0) },
  });
  // Motes of light rising off the edge: real lift, so a wind or a game's lift carries them.
  fx.sprites({
    name: 'motes', sprite: 'mote', rate: motes * fx.intensity, life: [0.5, 1], from: { shape: 'line', from: [edgeX, 0.2 * height], to: [edgeX, 1.4 * height] },
    dir: Math.PI / 2, spread: 1.2, speed: [0.1, 0.5], gravity: -0.5, drag: 0.5, size: [0.05, 0.1], sizeOver: keys([0, 0.6], [0.3, 1], [1, 0]),
    alphaOver: fall(0.5), color: ['core', 'accent'], glow: 1, close: { size: keys([0, 1], [0.4, 0]) },
  });
  fx.sound('rise', { volume: 0.5 });
  fx.sound('sparkle', { when: 'stop', volume: 0.5 });
}

export default defineEffect({
  id: 'holy.indian-classical-arts',
  title: 'Pataka blade',
  category: 'holy',
  use: 'A held gesture of light: place it on a dancer or a priest and point it the way they face; a flat hand stands upright with a clean edge of light and sends a swinging blade of light across the floor, past the pillars, until the game stops it.',
  find: {
    en: ['pataka', 'mudra', 'hand gesture', 'blade of light', 'temple dance', 'indian classical dance', 'bharatanatyam', 'light beam', 'stage light'],
    zh: ['手印', '光刃', '印度古典舞', '寺庙', '舞台光', '光束'],
  },
  events: ['buff.luck', 'charge.gather'],
  timing: 'sustained',
  duration: 3,
  attack: 0.25,
  release: 0.5,
  extent: 3.3,
  center: [0.2, 0.5],
  extentMax: 4.8,
  params: {
    reach: { default: 3, min: 1.8, max: 4.5, about: 'How far the beam of light runs across the floor, in units; the pillars stand along it.' },
    fan: { default: 0.24, min: 0.08, max: 0.5, about: 'Half the angle of the beam in radians: 0.08 is a needle of light, 0.5 a broad fan.' },
    spread: { default: 0.04, min: 0, max: 0.35, about: 'How far the four fingers fan apart, in radians between neighbours: 0 is one flat blade of a hand.' },
    wrist: { default: 0.5, min: 0.1, max: 0.9, about: 'How far the wrist turns each way, in radians; the beam swings across the floor by as much, and the hand tilts with it.' },
    turns: { default: 1, min: 1, max: 3, about: 'Turns of the wrist to and fro in every 3 s; whole numbers.' },
    height: { default: 1.4, min: 0.8, max: 2, about: 'Height of the upright hand, in units.' },
    pillars: { default: 3, min: 2, max: 5, about: 'How many pillars stand on the floor casting shadows across the beam; whole numbers.' },
    shadow: { default: 0.85, min: 0.2, max: 1, about: 'How dark the pillars\' shadows are in the beam: 0.2 a faint dimming, 1 cut out fully.' },
    motes: { default: 5, min: 0, max: 14, about: 'Motes of light rising off the hand\'s edge each second: 0 for none.' },
  },
  variants: {
    needle: { about: 'A hair-thin blade: a tight needle of light on the floor from a hand with its fingers pressed together, swinging slowly.', params: { fan: 0.08, spread: 0, wrist: 0.35, reach: 4 } },
    fan: { about: 'A broad fan of light from a hand with its fingers wide, swinging across the whole floor.', params: { fan: 0.45, spread: 0.3, wrist: 0.8, pillars: 5, reach: 3.5 } },
    saffron: { about: 'A saffron and crimson temple light that swings quickly past a row of pillars.', colors: ['#ff9d2e', '#c1121f', '#ffe3a3'], params: { turns: 2, pillars: 4, shadow: 1 } },
    moonlit: { about: 'A cool moonlit blade, calm and slow, with few motes and soft pillars.', colors: ['#bcd7ff', '#3a4f9a', '#ffffff'], speed: 0.7, params: { shadow: 0.4, motes: 10, spread: 0.1 } },
    shrine: { about: 'A tall shrine hand of gold light over a wide, steady beam with many pillars.', colors: ['#ffd24d', '#a0522d', '#fff4cc'], params: { height: 2, wrist: 0.2, pillars: 5, reach: 4.2 }, scale: 1.1 },
  },
  source: 'indian-classical-arts/pataka-blade',
  build(fx) {
    blade(fx, false);
  },
  reduced(fx) {
    blade(fx, true);
  },
});
