import { defineEffect, ease, keys } from '../../core/index.ts';
import type { Fx, Role } from '../../core/index.ts';
import { glow } from '../../shapes/basic.ts';
import { inkTube } from '../../shapes/ui-ink-tube.ts';

type Params = 'bleed' | 'length' | 'thickness' | 'glowDecay' | 'level' | 'drop' | 'beadSize' | 'ripple' | 'splash' | 'drips';

// One period: a blow lands, a dark bead races down the tube, the level falls and leaves a glowing wet rim that
// dries, then the ink is pumped back up so the loop closes. All times are seconds into the period.
const PERIOD = 3;
const BLOW = 0.3;
const REFILL = 2.5;
const REFILL_LEN = 0.5;
// The tube's bore is this share of the quad's half-height (see shapes/ui-ink-tube.ts).
const BORE = 0.56;

const clamp = (x: number, a = 0, b = 1): number => Math.min(b, Math.max(a, x));

/** Both versions share one builder; `calm` is the reduced-motion one: no racing bead, no slosh, no spray. */
function make(fx: Fx<Params>, calm: boolean): void {
  const P = fx.p;
  const k = Math.sqrt(fx.intensity);
  const flat = fx.look.solid > 0;
  const chunk = Math.sqrt(fx.look.chunk);
  const quadH = P.thickness / (2 * BORE);
  const quadW = P.length / 2 + 0.44 * quadH;
  const half = P.length / 2 / quadH;
  const size: [number, number] = [quadW, quadH];

  const flight = 0.45 / P.bleed;
  const arrive = BLOW + flight;
  const fallAt = BLOW + 0.1;
  const fallLen = 0.9 / P.bleed;
  const fallEnd = fallAt + fallLen;
  const base = (): number => clamp(fx.input('level', P.level));
  // The level over the period, in seconds: it falls with the blow, holds, then is pumped back.
  const level = (t: number): number => {
    const fallen = ease.inOut(clamp((t - fallAt) / fallLen));
    const refilled = ease.inOut(clamp((t - REFILL) / REFILL_LEN));
    return clamp(base() - P.drop * (fallen - refilled));
  };
  const wet = (t: number): number => {
    if (t < fallAt) return 0;
    const dry = t < fallEnd ? 1 : Math.max(0, 1 - (t - fallEnd) / P.glowDecay) ** 1.6;
    return dry * (1 - ease.smooth(clamp((t - (REFILL - 0.1)) / 0.1)));
  };
  const beadAt = (t: number): number => (calm || t < BLOW || t > arrive ? -1 : ((t - BLOW) / flight) ** 1.5);
  const slosh = (t: number): number => {
    if (calm || t < arrive) return 0;
    return P.ripple * Math.max(0, 1 - (t - arrive) / 0.9) ** 2;
  };
  // Light: a steady glow that swells with the ink and flares when the bead lands, then cools over `glowDecay`.
  const flare = (t: number): number => (t < arrive ? 0 : Math.max(0, 1 - (t - arrive) / (P.glowDecay + 0.3)) ** 2);

  const tube = (name: string, see: Record<string, number>, color: Role): void => {
    fx.shape(inkTube, {
      name, size, color, color2: 'core', color3: 'secondary', glow: 0.6,
      close: { size: keys([0, 1], [0.55, 1], [1, 0]) },
      p: {
        half, solid: flat ? 1 : 0, beadSize: P.beadSize, ...see,
        level: (u) => level(u * PERIOD),
        wetTop: () => base(),
        wet: (u) => wet(u * PERIOD),
        bead: (u) => beadAt(u * PERIOD),
        ripple: (u) => slosh(u * PERIOD),
      },
    });
  };

  // ---- A soft light behind the tube, swelling with the ink and flaring when the bead lands. Soft themes only.
  if (!flat) {
    fx.shape(glow, {
      name: 'glow', size, color: 'primary', color2: 'core', glow: 1,
      alpha: (u) => clamp(0.1 + 0.2 * level(u * PERIOD) + 0.5 * flare(u * PERIOD), 0, 0.85),
      p: { radius: 1, power: 1.7 },
      close: { size: keys([0, 1], [0.55, 1], [1, 0]) },
    });
  }
  // ---- The glass, the ink, the wet film and the bead, back to front.
  tube('glass', { seeTint: 1 }, 'accent');
  tube('ink', { seeInk: 1 }, 'primary');
  tube('wetRim', { seeWet: 1 }, 'accent');
  tube('bead', { seeBead: 1 }, 'primary');
  tube('glass', { seeGlass: 1 }, 'accent');

  // ---- Ink flung from the drain end when the bead lands, and the drips that gather on the wet rim.
  const endX = -P.length / 2 + quadH * BORE * 0.4;
  if (P.splash > 0 && !calm) {
    fx.sprites({
      name: 'drops', at: arrive, sprite: 'mote', count: P.splash * k, life: [0.3, 0.5], from: { shape: 'point', at: [endX, 0] },
      dir: Math.PI, spread: 1.7, speed: [0.8, 2], gravity: 7, drag: 1.5, size: [0.05 / chunk, 0.1 / chunk], sizeOver: keys([0, 1], [0.7, 1], [1, 0.2]),
      color: ['primary', 'secondary'], glow: 0.4, close: { size: keys([0, 1], [0.3, 0]) },
    });
  }
  const x0 = -P.length / 2 + quadH * BORE * 0.5;
  const span = P.length - quadH * BORE;
  const xLow = x0 + span * clamp(P.level - P.drop);
  const xHigh = x0 + span * clamp(P.level);
  fx.sprites({
    name: 'drips', at: fallEnd - 0.2, sprite: 'mote', count: P.drips * (calm ? 0.5 : 1) * k, emit: 1.1, life: [0.4, 0.65],
    from: { shape: 'line', from: [xLow, -P.thickness * 0.5], to: [Math.max(xHigh, xLow + 0.05), -P.thickness * 0.5] },
    speed: 0, gravity: 6, size: [0.05 / chunk, 0.085 / chunk], sizeOver: keys([0, 0.6], [0.2, 1], [1, 0.4]), aspect: [1, 1.5], rot: Math.PI / 2,
    color: ['primary', 'accent'], glow: 0.5, close: { size: keys([0, 1], [0.3, 0]) },
  });

  fx.sound('whoosh', { at: BLOW, volume: 0.35, pitch: 1.3 });
  fx.sound('hit', { at: arrive, volume: 0.5, pitch: 0.7 });
  if (!calm) fx.feel({ at: arrive, shake: 0.05 });
}

export default defineEffect({
  id: 'ui.hud',
  title: 'Ink bar drains',
  category: 'ui',
  kind: 'hud',
  objects: ['glass'],
  use: 'A health or stamina gauge drawn as a glass tube of ink: each blow sends a dark bead down the tube and the level falls, leaving a glowing wet rim.',
  find: {
    en: ['health bar', 'ink bar', 'health gauge', 'life bar', 'hp bar', 'ink tube', 'glass tube', 'drain', 'diegetic hud', 'vital readout', 'bleed'],
    zh: ['血条', '墨水条', '生命值', '玻璃管', '体力条', '掉血', '仪表'],
  },
  events: ['player.lowhealth', 'debuff.bleed'],
  source: 'hud/ink-bar-drains',
  timing: 'reactive',
  duration: PERIOD,
  release: 0.5,
  attack: 0.2,
  extent: 1.9,
  extentMax: 3.4,
  params: {
    bleed: { default: 1, min: 0.5, max: 2.5, about: 'How fast the ink bleeds: the bead races faster and the level falls sooner; 2.5 is a sudden gush.' },
    length: { default: 2.8, min: 1.4, max: 5, about: 'Length of the tube in units; the whole bar scales with it.' },
    thickness: { default: 0.6, min: 0.3, max: 1, about: 'Width of the glass tube in units.' },
    glowDecay: { default: 0.8, min: 0.3, max: 1.2, about: 'Seconds the wet rim and the flash keep glowing after the level has dropped.' },
    level: { default: 0.85, min: 0.2, max: 1, about: 'How full the tube stands before a blow, 0 to 1. A game sets it live with the input `level`.' },
    drop: { default: 0.35, min: 0.1, max: 0.6, about: 'How much of the tube one blow drains away.' },
    beadSize: { default: 1, min: 0.5, max: 1.5, about: 'Size of the dark bead that races down the tube.' },
    ripple: { default: 1, min: 0, max: 2, about: 'How hard the ink surface sloshes after the bead lands; 0 for a still surface.' },
    splash: { default: 10, min: 0, max: 24, about: 'Drops of ink flung out of the drain end when the bead lands; 0 for none.' },
    drips: { default: 5, min: 0, max: 12, about: 'Drops that gather on the wet rim and fall after the level drops; 0 for none.' },
  },
  variants: {
    toxic: {
      about: 'A sickly green venom with a fast bead and a heavy drip, for a poison gauge.',
      colors: ['#7dff3a', '#1f9d3a', '#e6ff7a'], params: { bleed: 1.7, drips: 10, splash: 16 },
    },
    mini: {
      about: 'A short thin vial for a small readout beside an icon.',
      params: { length: 1.5, thickness: 0.34, splash: 4, drips: 2, beadSize: 0.8 }, volume: 0.6, shake: 0,
    },
    slow: {
      about: 'A slow, heavy bleed that keeps its glow and drips for a long time, for a dying character.',
      params: { bleed: 0.5, glowDecay: 1.2, beadSize: 1.35, drips: 11, drop: 0.5 }, pitch: 0.8,
    },
    deep: {
      about: 'Ink the colour of a bruise in a fat, long tube that barely sloshes, for a calm boss bar.',
      colors: ['#7a3bff', '#2a0f6b', '#e0b8ff'], params: { length: 4.2, thickness: 0.9, ripple: 0.3, splash: 16, glowDecay: 1.1 }, shake: 1.5,
    },
    coolingDrop: {
      about: 'A slim blue cooling gauge drops from nearly full to one-third, leaving a pale icy rim.',
      colors: ['#0872fa', '#082879', '#65ceff'],
      params: { length: 3.6, thickness: 0.4, level: 0.93, drop: 0.6, bleed: 0.85, glowDecay: 0.65, ripple: 0, splash: 0, drips: 0 },
      parts: { bead: { off: true } }, volume: 0, shake: 0,
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
