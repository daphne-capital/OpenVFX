import { defineEffect, ease, pulse } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { disc, glow } from '../../shapes/basic.ts';
import { solidRing } from '../../shapes/solid.ts';
import { crate, gantryBoom } from '../../shapes/ambient-harbor.ts';

type Param = 'boomLength' | 'swing' | 'sweepSpeed' | 'shadowLength' | 'panels' | 'stacks' | 'truss' | 'dusk';

/** One full sweep and back, in seconds. 6 s is a whole number of frames at 12 fps (pixel) and 15 fps (toon). */
const PERIOD = 6;
const RELEASE = 0.8;
const ATTACK = 0.5;
/** The boom's reach, as a share of its quad's half-size: the shape draws it to 0.86, leaving room for its joints. */
const REACH = 0.86;
/** Where the boom points when it is at the middle of its sweep, in radians. */
const HOME = 0.6;
/** The direction the low sun throws shadows, in radians. */
const SUN = -0.55;
/** The stacks of containers on the quay: where, which way they lie, and which colour of the effect each is. */
const STACKS = [
  { at: [-1.7, -2.5], turn: 0, role: 'primary' },
  { at: [0.2, -3.3], turn: 0, role: 'accent' },
  { at: [2.6, -1.4], turn: Math.PI / 2, role: 'secondary' },
  { at: [-3.3, 0.6], turn: Math.PI / 2, role: 'accent' },
] as const;

/**
 * A gantry crane at dusk, seen from above on the quay: the boom sweeps to and fro round its mast over stacks of
 * containers, a lamp at its tip and a trolley running along it, and the low sun throws its lattice shadow long across
 * the quay. `calm` is the reduced-motion version: the same boom at half the swing, with a steady lamp.
 */
function gantry(fx: Fx<Param>, calm: boolean): void {
  const Lb = fx.p.boomLength * Math.sqrt(fx.intensity);
  const Q = Lb / REACH;
  const amp = ((fx.p.swing * Math.PI) / 180) * (calm ? 0.5 : 1);
  const cycles = Math.round(fx.p.sweepSpeed);
  const wave = (u: number): number => Math.sin(2 * Math.PI * cycles * u);
  const ang = (u: number): number => HOME + amp * wave(u);
  const closeIn = { size: (e: number): number => 1 - ease.in(e) };
  const soft = fx.look.edge > 0.2;
  const k = Lb / 5;
  const tw = 0.06 * fx.p.truss;
  const chord = 0.014 * fx.p.truss;
  const panels = Math.round(fx.p.panels);
  const shadowAt = fx.p.shadowLength * 0.5 * Lb;
  const off: [number, number] = [shadowAt * Math.cos(SUN), shadowAt * Math.sin(SUN)];
  const boomP = { len: REACH, back: 0.24, tw, chord, panels };

  // The glow of the dusk light over the quay, and a painted ring on the ground where the boom can reach.
  if (fx.p.dusk > 0) {
    if (soft) {
      fx.shape(glow, {
        name: 'dusk', space: 'ground', size: Q * 1.1, color: 'accent', color2: 'primary', glow: 1, alpha: 0.3 * Math.min(1, fx.p.dusk), p: { power: 1.8 },
        close: closeIn,
      });
    }
    fx.shape(solidRing, {
      name: 'dusk', space: 'ground', size: Q, color: 'accent', color2: 'primary', glow: 0, close: closeIn,
      p: { radius: REACH * 1.02, width: 0.012 * Math.min(1.5, 0.5 + fx.p.dusk) },
    });
  }

  // The stacks of containers: a long box with a smaller one set on top of it.
  const stacks = Math.round(fx.p.stacks);
  for (let s = 0; s < stacks && s < STACKS.length; s += 1) {
    const st = STACKS[s] ?? STACKS[0];
    const at: [number, number] = [st.at[0] * k, st.at[1] * k];
    fx.shape(crate, {
      name: 'boxes', space: 'ground', pos: at, rot: st.turn, size: [1.15 * k + 0.1, 0.5 * k + 0.05], color: st.role, color2: 'secondary', color3: 'core', glow: 0,
      p: { ribs: 9, round: 0.12 }, close: closeIn,
    });
    fx.shape(crate, {
      name: 'boxes', space: 'ground', pos: [at[0] + 0.1 * k, at[1] + 0.08 * k], rot: st.turn + 0.06, size: [0.9 * k + 0.08, 0.42 * k + 0.04], color: s % 2 === 0 ? 'accent' : 'primary',
      color2: 'secondary', color3: 'core', glow: 0, p: { ribs: 7, round: 0.12 }, close: closeIn,
    });
  }

  // The shadows: the boom's lattice, slid along the low sun's direction, and the mast's, a line from the foot of the mast to
  // the foot of that shifted boom. Painted in the effect's own deep colour, darkened, so a recolour reaches them and no
  // faint see-through patch is left in a flat style.
  fx.shape(gantryBoom, {
    name: 'shadow', space: 'ground', pos: off, size: Q, color: 'secondary', color2: 'secondary', color3: 'secondary', glow: 0, close: closeIn,
    p: { ...boomP, ang, tone: 0.28 },
  });
  const reach = Math.max(shadowAt, 0.4);
  fx.shape(gantryBoom, {
    name: 'shadow', space: 'ground', size: reach / REACH, color: 'secondary', color2: 'secondary', color3: 'secondary', glow: 0, close: closeIn,
    p: { len: REACH, back: 0, tw: 0.045 * fx.p.truss, chord: 0.01 * fx.p.truss, panels: 3, ang: -SUN, tone: 0.28 },
  });

  // The boom itself, over the shadows and the boxes.
  fx.shape(gantryBoom, {
    name: 'boom', space: 'ground', size: Q, color: 'primary', color2: 'accent', color3: 'core', glow: 0.4, close: closeIn,
    p: { ...boomP, ang, tone: 1 },
  });
  // The trolley runs out and back along it.
  const along = (u: number): number => 0.55 + 0.35 * Math.sin(2 * Math.PI * (cycles * 2) * u + 1);
  fx.shape(crate, {
    name: 'boom', space: 'ground', size: [0.26 * k + 0.04, 0.15 * k + 0.03], rot: ang, color: 'accent', color2: 'secondary', color3: 'core', glow: 0.3,
    pos: (u) => [Lb * along(u) * Math.cos(ang(u)), Lb * along(u) * Math.sin(ang(u))], p: { ribs: 5, round: 0.12 }, close: closeIn,
  });
  // The mast.
  fx.shape(disc, {
    name: 'mast', space: 'ground', size: 0.5 * k + 0.15, color: 'secondary', color2: 'core', glow: 0.3, p: { radius: 0.62, bloom: 0.4 }, close: closeIn,
  });
  // The lamp at the boom's tip: it blinks, or in the calm version stays lit.
  fx.shape(disc, {
    name: 'lamp', space: 'ground', size: (u) => (calm ? 0.26 : 0.2 + 0.1 * pulse(cycles * 6)(u)) + 0.04 * k, color: 'accent', color2: 'core', glow: 1,
    pos: (u) => [Lb * Math.cos(ang(u)), Lb * Math.sin(ang(u))], p: { radius: 0.62, bloom: 0.8 }, close: closeIn,
  });

  if (fx.p.dusk > 0) {
    fx.light({ name: 'dusk', pos: [0, 0], color: 'accent', radius: Q * 0.9, intensity: 0.35 * fx.p.dusk });
  }
  fx.sound('sweep', { loop: true, volume: 0.25 });
}

export default defineEffect({
  id: 'ambient.harbors',
  title: 'Gantry sweep',
  category: 'ambient',
  use: 'A harbour at dusk from above: a gantry crane sweeps its boom over stacked containers and throws a long lattice shadow. Play it where the crane\'s mast stands, and stop it when the scene ends.',
  find: {
    en: ['gantry crane', 'harbour', 'harbor', 'port crane', 'container yard', 'dock', 'shipping port', 'crane shadow', 'quay'],
    zh: ['龙门吊', '港口', '集装箱', '码头', '起重机', '吊臂阴影'],
  },
  events: ['ambient.dust'],
  timing: 'sustained',
  duration: PERIOD,
  release: RELEASE,
  attack: ATTACK,
  // The boom's quad reaches 5.8 units round the mast at the default, and the shadow is slid 2 further.
  extent: 7.8,
  // At boom 7 the quad reaches 8.1, and a shadow at 1.2 is slid 4.2 along the sun.
  extentMax: 12.4,
  source: 'harbors/gantry-sweep',
  params: {
    boomLength: { default: 5, min: 3, max: 7, about: 'Length of the crane\'s boom in units, from the mast to its tip.' },
    swing: { default: 60, min: 20, max: 100, about: 'How far the boom swings to each side of its middle, in degrees.' },
    sweepSpeed: { default: 1, min: 1, max: 3, about: 'How many times the boom sweeps to and fro every six seconds. Rounded to a whole number so the loop has no jump.' },
    shadowLength: { default: 0.8, min: 0.3, max: 1.2, about: 'How far the low sun throws the lattice shadow from the boom, as a share of half the boom\'s length: long at dusk, short at noon.' },
    panels: { default: 8, min: 4, max: 14, about: 'How many bays of cross-bracing the lattice has along the boom, which are the bars of its shadow too. Rounded to a whole number.' },
    stacks: { default: 3, min: 0, max: 4, about: 'How many stacks of containers stand on the quay; 0 for none. Rounded to a whole number.' },
    truss: { default: 1, min: 0.5, max: 2, about: 'How deep and heavy the lattice is: 0.5 a fine wire frame, 2 a stout girder.' },
    dusk: { default: 1, min: 0, max: 1.5, about: 'How strong the warm dusk light on the quay is, with the painted ring marking the crane\'s reach; 0 for none.' },
  },
  variants: {
    dawn: {
      about: 'A pale-gold dawn: warm light and a short, crisp shadow across the quay.',
      colors: { primary: '#ffb347', secondary: '#7a3a1e', accent: '#ffe9a8', core: '#fff7e0' }, params: { shadowLength: 0.4, dusk: 1.3 },
    },
    night: {
      about: 'A floodlit night yard: cool steel, a stout truss and a full stack of containers.',
      colors: { primary: '#8fb4ff', secondary: '#1f2f5a', accent: '#ffd966', core: '#e9f1ff' }, params: { truss: 1.6, stacks: 4, dusk: 0.6 },
    },
    long: {
      about: 'A very long boom swinging slowly, with a shadow that runs far across the water.',
      params: { boomLength: 7, shadowLength: 1.2, panels: 13, swing: 35 },
    },
    busy: {
      about: 'A crane working fast: wide quick sweeps and a short fine boom.',
      params: { sweepSpeed: 3, swing: 95, boomLength: 4, panels: 6, truss: 0.7 },
    },
    mini: {
      about: 'A small port crane over a couple of boxes, for a corner of a map.',
      params: { boomLength: 3.8, panels: 5, stacks: 2, truss: 1.8, shadowLength: 0.6 },
    },
  },
  build(fx) {
    gantry(fx, false);
  },
  reduced(fx) {
    gantry(fx, true);
  },
});
