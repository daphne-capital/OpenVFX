import { defineEffect, fade, keys } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { telephonyBoard, telephonyCords, telephonyLamps, telephonyPlugs } from '../../shapes/ambient-telephony.ts';

type Params =
  | 'cols' | 'calls' | 'cordSlack' | 'plugSpeed' | 'jackGlow' | 'snap' | 'lampSize' | 'cordWidth' | 'sparks';

/** One round of calls: a whole number of drawings in toon (15 a second) and pixel (12), so the stepped themes repeat. */
const PERIOD = 3;
/** Seconds the board takes to go quiet when stopped. */
const RELEASE = 0.7;
/** Distance between jacks, in units: the shapes use the same number. */
const PITCH = 0.7;
const TOP = 1.7;
const BOTTOM = -2.4;
const JACK_Y = 0.55;

/** Both versions share one builder; `calm` is the reduced-motion one: no blinking, no ringing cords, no sparks. */
function make(fx: Fx<Params>, calm: boolean): void {
  const p = fx.p;
  const cols = Math.round(p.cols);
  const calls = Math.min(cols, Math.max(1, Math.round(p.calls)));
  const halfw = ((cols - 1) * PITCH) / 2 + 0.85;
  const halfh = (TOP - BOTTOM) / 2;
  const cy = (TOP + BOTTOM) / 2;
  // Each plug goes to the jack `shift` columns along from its seat; the game's seed picks how far.
  const shift = 1 + Math.floor(fx.rand.next() * (cols - 1));
  // The game can set `traffic` live (handle.set('traffic', n)): how busy the line is makes the lamps burn brighter.
  const traffic = (): number => Math.min(2, Math.max(0.3, fx.input('traffic', 1)));
  const geo = {
    halfw, halfh, cy, cols, calls, slack: p.cordSlack, speed: p.plugSpeed, glow: p.jackGlow, snap: p.snap, sh: shift,
    lampSize: p.lampSize, cordW: p.cordWidth, bright: 1, calm: calm ? 1 : 0,
  };
  const lampGeo = { ...geo, bright: traffic };
  // The board stays to the end; the moving parts leave first, so a closing board is bare.
  const quick = { size: keys([0, 1], [0.3, 1], [0.55, 0]), alpha: keys([0, 1], [0.3, 1], [0.55, 0]) };
  const last = { size: keys([0, 1], [0.45, 1], [0.9, 0]), alpha: keys([0, 1], [0.45, 1], [0.8, 0]) };
  const spec = { size: [halfw, halfh] as [number, number], pos: [0, cy] as [number, number] };

  fx.shape(telephonyBoard, { ...spec, name: 'board', color: 'secondary', color2: 'accent', color3: 'core', glow: 0.1, p: geo, close: last });
  fx.shape(telephonyLamps, { ...spec, name: 'lamps', color: 'primary', color2: 'core', color3: 'secondary', glow: 1, p: lampGeo, close: quick });
  fx.shape(telephonyCords, { ...spec, name: 'cords', color: 'accent', color2: 'core', color3: 'primary', glow: 0.2, p: geo, close: quick });
  fx.shape(telephonyPlugs, { ...spec, name: 'plugs', color: 'core', color2: 'accent', color3: 'primary', glow: 0.3, p: geo, close: quick });

  // A spray of sparks where each plug lands: connection i lands a fixed moment in every round.
  if (!calm && p.sparks > 0) {
    const land = 0.4 + 0.2 / p.plugSpeed;
    for (let i = 0; i < calls; i += 1) {
      const jackCol = (Math.floor((i * cols) / calls) + shift) % cols;
      const at = ((i / calls + land) % 1) * PERIOD;
      fx.sprites({
        name: 'sparks', sprite: 'spark', at, loop: true, count: p.sparks * fx.intensity, emit: 0,
        life: [0.15, 0.32], from: { shape: 'point', at: [(jackCol - (cols - 1) / 2) * PITCH, JACK_Y] },
        speed: [1.2, 3.2], drag: 5, size: [0.03, 0.06], aspect: [2.5, 4], sizeOver: fade(0.1, 0.5),
        color: ['core', 'primary', 'accent'], glow: 1, close: { size: keys([0, 1], [0.4, 0]) },
      });
    }
  }

  fx.sound('pop', { volume: 0.35 });
  fx.sound('sparkle', { when: 'stop', volume: 0.3 });
}

export default defineEffect<Params>({
  id: 'ambient.telephony',
  title: 'Switchboard plug-in',
  category: 'ambient',
  use: 'An old telephone switchboard at work: lamps call, plugs are pushed into jacks and the cords snap taut as each lamp goes dark. Play it centred on the board; set `traffic` live (0.3 to 2) to make the lamps burn brighter.',
  find: {
    en: ['switchboard', 'telephone operator', 'plug and jack', 'patch panel', 'old telephone', 'call routing', 'exchange', 'patch cord', 'connecting call'],
    zh: ['电话交换机', '接线员', '插头', '插孔', '老式电话', '总机', '接线板'],
  },
  events: ['objective'],
  timing: 'reactive',
  duration: PERIOD,
  release: RELEASE,
  attack: 0.3,
  extent: 2.8,
  center: [0, (TOP + BOTTOM) / 2],
  extentMax: 4.2,
  params: {
    cols: { default: 6, min: 4, max: 10, about: 'Jacks in each row of the board. Rounded to a whole number.' },
    calls: { default: 3, min: 1, max: 5, about: 'Calls being connected at once, each with its own lamp, plug and cord. Rounded to a whole number.' },
    cordSlack: { default: 0.6, min: 0.2, max: 0.9, about: 'How much the cords droop while a plug travels: 0.2 hangs nearly straight, 0.9 sags deeply.' },
    plugSpeed: { default: 1, min: 0.5, max: 2, about: 'How quickly each plug is pushed to its jack: 0.5 is a slow, careful push, 2 a snap.' },
    jackGlow: { default: 1, min: 0, max: 2, about: 'Brightness of the ring of light round a jack as its plug lands; 0 for none.' },
    snap: { default: 0.4, min: 0, max: 1, about: 'How hard the cord rings when it snaps taut; 0 pulls it tight with no wobble.' },
    lampSize: { default: 1, min: 0.6, max: 1.6, about: 'Size of the lamps above the jacks.' },
    cordWidth: { default: 1, min: 0.6, max: 2, about: 'Thickness of the cords: 0.6 thin wire, 2 stout cable.' },
    sparks: { default: 10, min: 0, max: 24, about: 'Sparks thrown off each jack as its plug lands; 0 for none.' },
  },
  variants: {
    busy: {
      about: 'A rush hour: a wide board with five calls at once and plugs pushed in fast.',
      params: { cols: 8, calls: 5, plugSpeed: 1.7, sparks: 16 },
    },
    lazy: {
      about: 'A quiet night shift: two calls, slow plugs and cords that droop and wobble.',
      params: { calls: 2, plugSpeed: 0.5, cordSlack: 0.9, snap: 1 },
    },
    neon: {
      about: 'A glowing green board with big bright lamps, for a futuristic exchange.',
      colors: ['#39ff9c', '#0d5a3a', '#d8fff0'], params: { jackGlow: 1.9, lampSize: 1.5, cordWidth: 0.7 },
    },
    taut: {
      about: 'Tight, thin cords that pull straight with no wobble and no sparks, for a calm, precise board.',
      params: { cordSlack: 0.2, snap: 0, sparks: 0, cordWidth: 0.7 },
    },
    vintage: {
      about: 'A small brass-and-amber board with stout fabric cords.',
      colors: ['#ffb347', '#4a2a12', '#ffe9b0'], params: { cols: 5, cordWidth: 1.7, calls: 2 },
    },
  },
  source: 'telephony/plug-routing',
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
