import { TAU, clamp01, defineEffect, ease, fall, keys, lerp, ramp } from '../../core/index.ts';
import type { Fx, Vec2 } from '../../core/index.ts';
import { glow, ring } from '../../shapes/basic.ts';
import { spoon } from '../../shapes/arcane-spoon.ts';

type Param = 'lift' | 'spin' | 'trail' | 'hang' | 'size' | 'swing' | 'tilt' | 'motes' | 'pulses' | 'glint';

/** Length of the whole play, in seconds. */
const DURATION = 2.6;
/** Where the spoon leaves the saucer and where it lands, as shares of the play. */
const START = 0.05;
const LAND = 0.88;
/** Share of the play over which the ghost arc closes up once the spoon has landed. */
const CLOSE = 0.09;

interface Pose {
  /** Where the bowl's middle is, in units from the saucer's middle. */
  pos: Vec2;
  /** The spoon's turn in the picture, radians, 0 lying flat. */
  rot: number;
  /** The spoon's turn about its own length, radians. */
  turn: number;
  /** How far up it is, 0 on the saucer to 1 hanging. */
  height: number;
}

/**
 * The spoon's whole journey as a pure function of the play's time `u` (0..1): it slides off the saucer and rises, hangs
 * and turns, then drops back to the exact place it began, the turn settling on a whole number of turns so the bowl
 * lands face up as it left. Every part that rides with the spoon (its picture, the glint, the halo, the ghost arc)
 * reads this one function, so none can drift from the others.
 */
function journey(fx: Fx<Param>, calm: boolean): (u: number) => Pose {
  const { lift, swing, tilt, hang, spin, size } = fx.p;
  const move = (LAND - START) * (1 - hang);
  const upAt = START + move * 0.55;
  const downAt = LAND - move * 0.45;
  const rate = calm ? 0 : spin;
  const sway = calm ? 0.03 : 0.09;
  /** Turn about its own length at second `sec` after it left. */
  const turnAt = (sec: number): number => TAU * rate * sec * ease.smooth(clamp01(sec / 0.7));
  const t0 = turnAt((downAt - START) * DURATION);
  const target = Math.ceil(t0 / TAU - 1e-6) * TAU;
  const half = size * 0.5;
  return (u) => {
    let x = 0;
    let y = 0;
    let rot = 0;
    let turn = 0;
    let h = 0;
    if (u >= LAND) {
      x = 0;
    } else if (u > START) {
      if (u < upAt) {
        const s = (u - START) / (upAt - START);
        const e = ease.outCubic(s);
        h = e;
        x = swing * ease.smooth(s) ** 1.5;
        y = lift * e;
        rot = tilt * ease.smooth(s);
        turn = turnAt((u - START) * DURATION);
      } else if (u < downAt) {
        const s = (u - upAt) / (downAt - upAt);
        h = 1;
        x = swing + 0.04 * Math.sin(TAU * s * 1.5);
        y = lift + 0.07 * Math.sin(TAU * s * 1.5 + 0.6) * Math.sin(Math.PI * s) ** 0.5;
        rot = tilt + sway * Math.sin(TAU * s);
        turn = turnAt((u - START) * DURATION);
      } else {
        const s = (u - downAt) / (LAND - downAt);
        const e = ease.in(s);
        h = 1 - e;
        // It comes back by another way: out past the saucer's edge the other side, so the ghost is an arc, not a line.
        x = swing * (1 - ease.out(s)) - 0.5 * swing * Math.sin(Math.PI * s) * (1 - s);
        y = lift * (1 - e);
        rot = tilt * (1 - ease.smooth(s));
        turn = lerp(t0, target, ease.out(s));
      }
    }
    // The bowl is half the handle's length from the middle of the spoon along its length.
    const bx = Math.cos(rot) * half;
    const by = Math.sin(rot) * half;
    return { pos: [x + bx, y + by + 0.05], rot, turn, height: h };
  };
}

/** The spoon is one picture, so what rides with it uses its middle, not the bowl: the middle is `pos` less the bowl's offset. */
function middle(p: Pose, half: number): Vec2 {
  return [p.pos[0] - Math.cos(p.rot) * half, p.pos[1] - Math.sin(p.rot) * half - 0.05];
}

function psychic(fx: Fx<Param>, calm: boolean): void {
  const { lift, trail, size, swing, motes, pulses, glint } = fx.p;
  const k = Math.sqrt(fx.intensity);
  const soft = fx.look.edge > 0.2;
  const track = journey(fx, calm);
  const half = size * 0.5;
  const upAt = START + (LAND - START) * (1 - fx.p.hang) * 0.55;
  /** Maps a layer's own time (0..1) back to the play's, for a layer that starts `at` seconds in and runs `dur` seconds. */
  const play = (at: number, dur: number) => (u: number): number => (at + u * dur) / DURATION;
  /** A position function riding the middle of the spoon, for a layer of that window. */
  const along = (at: number, dur: number, up = 0): ((u: number) => Vec2) => {
    const to = play(at, dur);
    return (u) => {
      const m = middle(track(to(u)), half);
      return [m[0], m[1] + up];
    };
  };
  const whole = (u: number): Pose => track(u);

  // The saucer, drawn as a rim and a ring flat on the ground, with a pale glow of its own that wakes as the spoon goes.
  const rest = (a: number): ((u: number) => number) => keys([0, 0], [0.04, a], [0.88, a], [0.99, 0]);
  fx.shape(ring, {
    name: 'saucer', space: 'ground', size: 1.1 * size / 0.85, color: 'accent', color2: 'secondary', alpha: rest(1), glow: 0.5,
    p: { radius: 0.74, width: 0.11, bloom: 0.45 },
  });
  fx.shape(ring, {
    name: 'saucer', space: 'ground', size: 1.1 * size / 0.85, color: 'primary', color2: 'secondary', alpha: rest(1), glow: 0.4,
    p: { radius: 0.43, width: 0.06, bloom: 0.4 },
  });

  // The pull lets go: a ring runs across the saucer as the spoon leaves it, and a small one where it lands.
  fx.shape(ring, {
    name: 'saucer', space: 'ground', at: START * DURATION, dur: 0.5, size: 1.25 * size / 0.85, color: 'core', color2: 'primary',
    alpha: fall(0.2, ease.out), glow: 0.8, p: { radius: ramp(0.35, 0.78, ease.outCubic), width: ramp(0.12, 0.02, ease.out), bloom: 0.5 },
  });
  fx.shape(ring, {
    name: 'saucer', space: 'ground', at: LAND * DURATION - 0.05, dur: 0.32, size: 1.0 * size / 0.85, color: 'core', color2: 'accent',
    alpha: fall(0.15, ease.out), glow: 0.8, p: { radius: ramp(0.2, 0.78, ease.outCubic), width: ramp(0.12, 0.02, ease.out), bloom: 0.5 },
  });

  // The ghost arc: a pale band along the way the bowl went. Its head runs with the spoon, its tail trails by `trail`
  // of the whole way; once the spoon has landed the tail catches the head up and the arc is gone.
  const span = LAND - START;
  const way = (s: number): Vec2 => track(START + clamp01(s) * span).pos;
  const head = (u: number): number => clamp01((u - START) / span);
  const tail = (u: number): number => {
    const h = head(u);
    if (u <= LAND) return Math.max(0, h - trail);
    return lerp(1 - trail, 1, ease.smooth(clamp01((u - LAND) / CLOSE)));
  };
  const ghostWidth = 0.11 * size / 0.85;
  fx.ribbon({
    name: 'ghost', path: (s) => way(s), head, tail, width: keys([0, 0], [START, ghostWidth], [LAND + CLOSE * 0.6, ghostWidth], [LAND + CLOSE, 0]),
    color: ['accent', 'primary', 'core'], alpha: soft ? 0.6 : 0.9, glow: 0.9, segments: 48,
  });

  // The force round the spoon: a pale halo that grows as it lifts, and rings that spread out of the hanging spoon.
  const hold = (u: number): number => whole(u).height;
  if (soft) {
    fx.shape(glow, {
      name: 'force', pos: (u) => middle(track(u), half), size: 1.5 * size / 0.85 * k, color: 'primary', color2: 'accent',
      alpha: (u) => 0.55 * ease.smooth(hold(u)), glow: 1, p: { power: 1.7 },
    });
  }
  const n = Math.round(pulses);
  const ringSpan = (LAND - upAt) * 0.8;
  for (let i = 0; i < n; i += 1) {
    const at = (upAt + (ringSpan * i) / Math.max(1, n)) * DURATION;
    const dur = 0.7;
    fx.shape(ring, {
      name: 'force', pos: along(at, dur, 0.05), at, dur, size: ramp(0.7, 1.7, ease.outCubic), color: i % 2 === 0 ? 'primary' : 'accent', color2: 'core',
      alpha: keys([0, 0], [0.15, 0.7], [1, 0]), glow: 0.7,
      p: { radius: ramp(0.35, 0.95, ease.outCubic), width: ramp(0.09, 0.02, ease.out), bloom: 0.6 },
    });
  }

  // The spoon itself. Its largest shape comes first, so a game's own picture replaces it.
  fx.shape(spoon, {
    name: 'spoon', pos: (u) => middle(track(u), half), size: size, rot: (u) => whole(u).rot,
    color: 'primary', color2: 'secondary', color3: 'core', alpha: keys([0, 0], [START, 1], [LAND + 0.04, 1], [0.995, 0]),
    glow: 0.25, p: { turn: (u) => whole(u).turn, shine: glint },
  });

  // The glint: when the bowl faces the light a star of light blinks on it. It follows the turn, so it blinks once
  // for every turn and brighter the bigger `glint` is.
  const bowl = (u: number): Vec2 => track(u).pos;
  fx.shape(glow, {
    name: 'glint', pos: bowl, size: (u) => 0.28 * size / 0.85 * (0.6 + 0.8 * glint) * k * (0.4 + 0.6 * whole(u).height), color: 'core', color2: 'accent',
    alpha: (u) => {
      const p = whole(u);
      const f = Math.max(0, Math.sin(p.turn * 2 - 0.4));
      return Math.min(1, glint * 0.9 * f ** 6 * ease.smooth(p.height));
    },
    glow: 1, p: { power: 2.4 },
  });

  // Motes lifted off the saucer, drawn up toward where the spoon hangs.
  if (motes >= 1 && !calm) {
    const hang: Vec2 = [swing, lift];
    fx.sprites({
      name: 'motes', sprite: 'mote', at: START * DURATION, count: motes * fx.intensity, emit: (upAt - START) * DURATION * 0.9, life: [0.6, 1.0],
      from: { shape: 'disc', r: 0.8 * size / 0.85 }, speed: [0.2, 0.9], drag: 1.5, size: soft ? [0.05, 0.1] : [0.035, 0.065],
      sizeOver: keys([0, 0.3], [0.25, 1], [0.8, 0.9], [1, 0]), color: ['core', 'primary', 'accent', 'secondary'], alphaOver: fall(0.6), glow: 1,
      pull: { to: [hang[0] * 0.7, hang[1] * 0.8], over: ramp(0, 0.85, ease.inOut) },
    });
    // A few drift down again as the spoon drops, the way dust settles when a held thing is let go.
    fx.sprites({
      name: 'motes', sprite: 'mote', at: (LAND - 0.12) * DURATION, count: Math.max(2, Math.round(motes * 0.4)) * fx.intensity, emit: 0.2,
      life: [0.3, 0.55], from: { shape: 'disc', r: 0.6 * size / 0.85 }, speed: [0.3, 1.4], dir: Math.PI / 2, spread: 2.4, gravity: 3, drag: 2,
      size: soft ? [0.05, 0.09] : [0.035, 0.06], sizeOver: fall(0.3), color: ['core', 'accent', 'primary'], alphaOver: fall(0.4), glow: 1,
    });
  }

  fx.light({ name: 'force', color: 'primary', radius: 3.4 * size / 0.85, intensity: (u) => 1.1 * ease.smooth(hold(u)), at: 0, dur: LAND * DURATION + 0.2 });
  fx.sound('rise', { at: START * DURATION, volume: 0.6, pitch: 1.5 });
  fx.sound('sparkle', { at: upAt * DURATION, volume: 0.5, pitch: 1.4 });
  fx.sound('hit', { at: LAND * DURATION, volume: 0.35, pitch: 2.2 });
  fx.signal('landed', LAND * DURATION);
  fx.feel({ at: LAND * DURATION, shake: calm ? 0 : 0.04 });
}

export default defineEffect({
  id: 'arcane.psychic',
  title: 'Psychic and mental powers',
  category: 'arcane',
  use: 'Telekinesis on a small object: a spoon, a key or a coin lifts off its resting place, hangs and turns in the air, then drops back exactly where it began. Play it on the object, where it rests.',
  find: {
    en: ['psychic', 'telekinesis', 'levitate', 'mind power', 'floating object', 'poltergeist', 'lift', 'hover', 'mental power', 'spoon bend', 'tk'],
    zh: ['念力', '隔空取物', '悬浮', '超能力', '灵异', '心灵感应'],
  },
  events: ['spell.cast', 'item.drop', 'pickup.item'],
  timing: 'once',
  duration: DURATION,
  extent: 2.05,
  center: [0.2, 0.8],
  extentMax: 3.4,
  elemental: true,
  params: {
    lift: { default: 1.5, min: 0.6, max: 3, about: 'How high the spoon hangs above the saucer, in units; 1.5 is about chin height.' },
    spin: { default: 0.7, min: 0.2, max: 2.4, about: 'How fast the spoon turns about its own length while it hangs, in turns a second; it always lands face up.' },
    trail: { default: 0.5, min: 0.15, max: 1, about: 'How much of its journey the pale ghost arc keeps behind it, as a share of the whole way: 1 holds the whole arc.' },
    hang: { default: 0.45, min: 0.2, max: 0.65, about: 'How much of the play the spoon spends hanging, against rising and dropping: more is a longer pause in the air.' },
    size: { default: 0.85, min: 0.5, max: 1.2, about: 'Half the length of the spoon in units; the saucer, the glow and the ghost arc grow with it.' },
    swing: { default: 0.6, min: 0, max: 1.2, about: 'How far to the side it slides as it rises, in units: 0 lifts it straight up and the ghost arc is a thin line, wider bows it out.' },
    tilt: { default: 0.9, min: 0.2, max: 1.5, about: 'How steeply the spoon tips while it hangs, in radians: 0.2 nearly level, 1.5 almost upright.' },
    motes: { default: 14, min: 0, max: 32, about: 'Specks of light drawn up off the saucer toward the spoon; 0 for none.' },
    pulses: { default: 2, min: 0, max: 5, about: 'Rings of force that spread out of the hanging spoon; 0 for none.' },
    glint: { default: 1, min: 0.3, max: 1.6, about: 'How brightly the silver bowl catches the light, and how big its blink is.' },
  },
  variants: {
    gentle: {
      about: 'A slow, careful lift: a low, calm hover with the spoon turning lazily and plenty of drifting motes.',
      speed: 0.8, params: { lift: 1, spin: 0.3, hang: 0.6, tilt: 0.4, pulses: 0, motes: 26 },
    },
    poltergeist: {
      about: 'A restless ghostly haunting: a green-white spoon thrown high, spinning fast with rings of force and a long ghost arc.',
      colors: { primary: '#7dffb0', secondary: '#1f8a6a', accent: '#c4ff6e', core: '#f2fff0' },
      params: { lift: 2.4, spin: 2.2, trail: 1, swing: 1.1, tilt: 1.4, pulses: 5 },
    },
    giant: {
      about: 'A huge spoon for a giant or a boss: a big, heavy lift that hangs long and shakes the screen on its landing.',
      scale: 1.6, params: { size: 1.1, hang: 0.55, spin: 0.35, pulses: 1 }, shake: 3,
    },
    mirage: {
      about: 'A pale violet apparition: no motes or rings, only the glinting spoon and its long ghost arc.',
      colors: ['#c9b8ff', '#6a4dff', '#ffffff'], params: { trail: 0.95, glint: 1.5 },
      parts: { motes: { off: true }, force: { off: true } },
    },
  },
  source: 'psychic/spoon-off-the-saucer',
  build(fx) {
    psychic(fx, false);
  },
  reduced(fx) {
    psychic(fx, true);
  },
});
