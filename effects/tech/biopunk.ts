import { bump, defineEffect, fade, keys, TAU } from '../../core/index.ts';
import type { Curve, Fx, ShapeSpec } from '../../core/index.ts';
import { ventWall } from '../../shapes/tech-vent-wall.ts';

type Params =
  | 'wallWidth' | 'vents' | 'ventSize' | 'breaths' | 'airPulse' | 'clayTone' | 'roughness' | 'lanes' | 'laneAngle'
  | 'shaftTail' | 'wave' | 'puffs';

/** One cycle of the standing wall. A whole number of seconds, so the stepped styles loop exactly. */
const PERIOD = 3;
/** Seconds the ending takes after stop(). */
const RELEASE = 0.9;
/** The wall's height over its width. */
const SHAPE = 0.6;
const CLAY = 0;
const VENTS = 1;
const SHAFTS = 2;

/** Both versions share one builder; `calm` is the reduced-motion one: it holds one slow breath and its light. */
function make(fx: Fx<Params>, calm: boolean): void {
  const W = fx.p.wallWidth;
  const k = Math.sqrt(fx.intensity);
  // A whole number of breaths in a cycle, so the loop closes with no jump.
  const breaths = calm ? 1 : Math.max(1, Math.round(fx.p.breaths));
  const phase: Curve = (u: number): number => TAU * breaths * u;
  const cell = (2 * 0.84 * W) / fx.p.vents;
  const size: [Curve, Curve] = [W, W * SHAPE];
  const swell = calm ? fx.p.airPulse * 0.4 : fx.p.airPulse;

  // When stopped the shafts die away, the vents seal, and the wall holds still and shrinks away. Nothing is left
  // half see-through in a flat style: the last third is size.
  const away = {
    size: keys([0, 1], [0.55, 1], [1, 0]),
    alpha: keys([0, 1], [0.8, 1], [1, 0]),
    p: { gain: keys([0, 1], [0.3, 0]), seal: keys([0, 1], [0.1, 1], [0.55, 0]) },
  };
  const part = (name: string, mode: number, color: ShapeSpec['color'], color2: ShapeSpec['color2'], color3: ShapeSpec['color3'], p: Record<string, Curve>): void => {
    fx.shape(ventWall, {
      name, size, color, color2, color3, close: away,
      p: { mode, cell, phase, swell, tone: fx.p.clayTone, rough: fx.p.roughness, lag: fx.p.wave, ...p },
    });
  };
  // The clay (deep tone where it is darker, a catch of light when it swells), the vents and the lanes of light.
  part('clay', CLAY, 'primary', 'secondary', 'accent', {});
  part('vents', VENTS, 'secondary', 'accent', 'core', { vent: fx.p.ventSize });
  part('shafts', SHAFTS, 'accent', 'core', 'core', {
    lanes: fx.p.lanes, dir: (fx.p.laneAngle * Math.PI) / 180, tail: fx.p.shaftTail,
  });

  // The breath itself: pale air drifting up off the wall and thinning out.
  const reach = W * 0.8;
  const scaleUp = Math.sqrt(W / 3);
  fx.sprites({
    name: 'puffs', sprite: 'puff', rate: fx.p.puffs * fx.intensity, life: [0.75, 1.5], from: { shape: 'box', w: reach, h: reach * SHAPE },
    speed: [0.1, 0.35], drag: 1.5, gravity: -0.25, size: [0.1 * scaleUp * k, 0.2 * scaleUp * k], sizeOver: bump(0.4), alphaOver: fade(0.2, 0.7),
    color: ['accent', 'core', 'primary'], glow: 0.5, close: { size: keys([0, 1], [0.4, 0]) },
  });

  fx.sound('sweep', { volume: 0.35 });
  fx.sound('rise', { when: 'stop', volume: 0.3 });
  if (!calm) fx.feel({ zoom: 0.008 });
}

export default defineEffect({
  id: 'tech.biopunk',
  title: 'Breathing clay wall',
  category: 'tech',
  kind: 'deform',
  objects: ['clay'],
  use: 'A living wall inside a hive or mound: pale clay swells and sinks as hundreds of small vents breathe out and cool light runs down its corridors with each breath. Play it centred on the wall and stop it when the place dies or is left.',
  find: {
    en: ['biopunk', 'living wall', 'breathing wall', 'termite mound', 'hive wall', 'organic tech', 'clay wall', 'vents breathing', 'living technology'],
    zh: ['生物朋克', '呼吸的墙', '白蚁巢', '蜂巢墙', '有机科技', '泥墙'],
  },
  events: ['ambient.dust'],
  timing: 'sustained',
  duration: PERIOD,
  release: RELEASE,
  attack: 0.5,
  extent: 3,
  extentMax: 5.4,
  source: 'biopunk/termite-breath-wall',
  params: {
    wallWidth: { default: 3, min: 1.6, max: 4.5, about: 'Half the width of the wall in units; it is 0.6 times as tall.' },
    vents: { default: 14, min: 6, max: 26, about: 'Vents across the wall: fewer is a few wide vents, more is hundreds of small ones.' },
    ventSize: { default: 0.22, min: 0.1, max: 0.28, about: 'How wide each vent opens, as a share of its cell.' },
    breaths: { default: 2, min: 1, max: 4, about: 'Breaths in each 3 second cycle. Rounded to a whole number.' },
    airPulse: { default: 0.6, min: 0, max: 1, about: 'How far the whole wall swells and sinks with each breath; 0 holds it still.' },
    clayTone: { default: 0.4, min: 0, max: 1, about: 'How deep the clay is: 0 is pale, 1 is dark and baked.' },
    roughness: { default: 0.7, min: 0, max: 1, about: 'How mottled and layered the clay is; 0 is smooth.' },
    lanes: { default: 5, min: 0, max: 9, about: 'Lanes the shafts of light run down; 0 for none. Rounded to a whole number.' },
    laneAngle: { default: 90, min: 0, max: 180, about: 'Direction the corridors of light run, in degrees: 90 is down the wall, 0 is across it.' },
    shaftTail: { default: 0.7, min: 0.25, max: 1, about: 'How long each shaft trails behind its bright head, as a share of the wall.' },
    wave: { default: 0.5, min: 0, max: 1, about: 'How much each vent breathes after its neighbour, so a breath rolls over the wall; 0 breathes all together.' },
    puffs: { default: 12, min: 0, max: 40, about: 'Puffs of pale air drifting off the wall each second; 0 for none.' },
  },
  variants: {
    ember: {
      about: 'A baked red-brown wall with a hot glow in its vents, breathing fast, for a forge-hive or a dying mound.',
      colors: ['#b8482b', '#6e2214', '#ff9a3a', '#ffe0b0'], params: { breaths: 3, airPulse: 0.9, clayTone: 0.6, wave: 0.8 },
    },
    bone: {
      about: 'Pale bone-white clay with cold blue light, calm and slow, for a sterile or ancient hive.',
      colors: ['#ebe6d6', '#bdb290', '#8fd6ec', '#ffffff'], params: { breaths: 1, clayTone: 0.05, roughness: 0.3, lanes: 7 },
    },
    swamp: {
      about: 'A wet green wall packed with small vents and drifting spores, for a rotting or overgrown nest.',
      colors: ['#7f9650', '#3f4f26', '#b9ff7a', '#f2ffd0'], params: { vents: 22, ventSize: 0.27, puffs: 28, roughness: 1 },
    },
    sleeper: {
      about: 'One slow, shallow breath with two quiet lanes of light and little air, for a hive at rest.',
      params: { breaths: 1, airPulse: 0.3, lanes: 2, puffs: 3, shaftTail: 0.8 }, volume: 0.5,
    },
    ventLightLeak: {
      about: 'Amber light pulses through wide vents in a dark panel, brightening and fading in unison.',
      colors: ['#141c2b', '#1a1116', '#ff7216', '#ffcd54'], glow: 1.6,
      params: { vents: 6, ventSize: 0.28, breaths: 1, airPulse: 0, clayTone: 0.9, roughness: 0, wave: 0, lanes: 0, puffs: 0 },
    },
    chimeWall: {
      about: 'For a repeating chime, gold lights flash together across a blue wall once a second as bright streaks sweep upward.',
      colors: ['#263685', '#121639', '#ffbc48', '#fff8c6'], glow: 1.6, volume: 0,
      params: { vents: 9, ventSize: 0.28, breaths: 3, airPulse: 0, clayTone: 0.65, roughness: 0, wave: 0, lanes: 9, shaftTail: 1, puffs: 0 },
    },
    hive: {
      about: 'A tall wall of tiny close vents with many fast lanes running across it, for a crowded nest.',
      params: { vents: 26, ventSize: 0.14, lanes: 9, laneAngle: 20, breaths: 4, wallWidth: 3.6 },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
