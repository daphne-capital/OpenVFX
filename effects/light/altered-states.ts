import { bump, defineEffect, ease, fade, fall, keys, ramp, TAU } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { disc, glow, ring } from '../../shapes/basic.ts';
import { carouselFan, carouselWalls } from '../../shapes/light-carousel.ts';
import { solidRing } from '../../shapes/solid.ts';

type Params =
  | 'radius' | 'blades' | 'bladeWidth' | 'spin' | 'roomSpin' | 'walls' | 'roomSize' | 'tilt' | 'drift' | 'marks'
  | 'smear' | 'motes' | 'lamp';

// Three seconds: a whole number of drawings in the stepped themes, and room for whole turns of fan and walls.
const PERIOD = 3;
// Seconds the opening takes: the fan spins up and the room swings open. The standing layers start here, exactly where
// the opening copies end.
const OPEN = 0.4;
// Seconds the slow-down takes after stop().
const RELEASE = 1.6;
// Share of the release the fan takes to come to rest. Everything shrinks away over the last share.
const BRAKE = 0.8;
const GONE = 0.86;
// The far wall ring stands this much further out than the near one.
const FAR = 1.28;
// Where a shape's own radius sits inside its quad, leaving room for the edge and the ink.
const FIT = 0.86;
const FAN_FIT = 0.82;

/** How far (in turns, as a share of one turn per release) a fan turning at a constant speed is ahead of one that brakes. */
function brakeLoss(e: number): number {
  const s = Math.min(1, e / BRAKE);
  return e - (BRAKE * (1 - (1 - s) ** 3)) / 3;
}

/** The room does not brake: it carries on, overshoots a little and settles. `far` is how much further this ring slides. */
function slideLoss(reach: number): (e: number) => number {
  const L = reach / 3;
  const m = 1 / L;
  const d = 3.4;
  const k = 8;
  return (e) => e - L * (1 - Math.exp(-d * e) * (Math.cos(k * e) + ((d - m) / k) * Math.sin(k * e)));
}

/** Both versions share one builder; `calm` is the reduced-motion one: the fan turns slowly, the room holds still. */
function make(fx: Fx<Params>, calm: boolean): void {
  const R = fx.p.radius;
  const k = Math.sqrt(fx.intensity);
  const spinWhole = Math.round(fx.p.spin);
  const spin = calm ? Math.sign(spinWhole) : spinWhole;
  const roomSpin = calm ? 0 : Math.round(fx.p.roomSpin);
  const sway = calm ? 0 : fx.p.drift;
  const flat = fx.look.solid > 0;
  const pix = fx.look.theme.pixel > 0;
  const soft = fx.look.edge > 0.2;
  const chunk = fx.look.chunk;
  const smear = calm ? 0 : fx.p.smear * Math.min(1, Math.abs(spinWhole) / 2);
  const shrink = keys([0, 1], [GONE, 1], [1, 0]);
  const decay = (e: number): number => (1 - e) * (1 - e);

  // ---- The fan: blades round a hub, turning `spin` whole turns each period. After the stop it brakes smoothly to a
  // standstill (`turn` is how far the loop's turn is held back) and its smear dies with its speed.
  const quadF = R / FAN_FIT;
  const fanBase = {
    radius: FAN_FIT, hub: 0.14, blades: fx.p.blades, width: 0.2 * fx.p.bladeWidth, curl: 0.45, dir: spin < 0 ? -1 : 1,
    phase: fx.rand.next(),
  };
  const spinUp = (u: number): number => spin * (u - 1) * (OPEN / PERIOD);
  const growF = (u: number): number => quadF * (0.3 + 0.7 * ease.outCubic(u));
  fx.shape(carouselFan, {
    name: 'blades', loop: false, dur: OPEN, size: growF, color: 'primary', color2: 'core', color3: 'secondary', glow: 0.9,
    p: { ...fanBase, spin: 0, turn: spinUp, smear: ramp(0, smear) },
  });
  fx.shape(carouselFan, {
    name: 'blades', at: OPEN, size: quadF, color: 'primary', color2: 'core', color3: 'secondary', glow: 0.9,
    p: { ...fanBase, spin, turn: 1, smear },
    close: {
      size: shrink,
      p: { turn: (e) => 1 - ((spin * RELEASE) / PERIOD) * brakeLoss(e), smear: (e) => (1 - Math.min(1, e / BRAKE)) ** 2 },
    },
  });

  // ---- The walls: two rings of straight walls turning about the same still lamp, tipped away from the viewer. The
  // far ring turns the other way. After the stop they keep sliding, overshoot and settle; the far ring slides farther.
  const rings = [
    { reach: 1, radius: fx.p.roomSize, thick: 1, colors: ['secondary', 'accent', 'primary'] as const, turns: roomSpin },
    { reach: 1.6, radius: fx.p.roomSize * FAR, thick: 0.85, colors: ['accent', 'core', 'secondary'] as const, turns: -roomSpin },
  ];
  rings.forEach((ring2, i) => {
    const quad = (ring2.radius + sway) / FIT;
    const th = 0.12 * ring2.thick * chunk;
    const base = {
      radius: ring2.radius / quad, walls: fx.p.walls, thick: th / quad, gap: 0.12, squash: fx.p.tilt, marks: fx.p.marks,
      phase: fx.rand.next(),
    };
    const [c0, c1, c2] = ring2.colors;
    const slide = slideLoss(ring2.reach);
    const turnIn = (u: number): number => ring2.turns * (u - 1) * (OPEN / PERIOD);
    const dx = (u: number): number => (sway / quad) * Math.sin(TAU * u + i);
    const dy = (u: number): number => (sway / quad) * 0.6 * Math.sin(TAU * 2 * u + i * 2);
    fx.shape(carouselWalls, {
      name: 'walls', loop: false, dur: OPEN, size: (u) => quad * (0.5 + 0.5 * ease.outCubic(u)), color: c0, color2: c1, color3: c2,
      glow: 0.4, p: { ...base, spin: 0, turn: turnIn },
    });
    fx.shape(carouselWalls, {
      name: 'walls', at: OPEN, size: quad, color: c0, color2: c1, color3: c2, glow: 0.4,
      p: { ...base, spin: ring2.turns, turn: 1, dx, dy },
      close: {
        size: shrink,
        p: { turn: (e) => 1 - ((ring2.turns * RELEASE) / PERIOD) * slide(e), dx: decay, dy: decay },
      },
    });
  });

  // ---- The lamp: one still bulb at the centre, which the fan and the room turn round.
  const bulb = fx.p.lamp / 0.8;
  const flicker = (u: number): number => 1 + 0.06 * Math.cos(TAU * 3 * u);
  fx.shape(disc, {
    name: 'lamp', loop: false, dur: OPEN, size: (u) => bulb * (0.4 + 0.6 * ease.outCubic(u)), color: 'accent', color2: 'core', glow: 0.8,
    p: { radius: 0.8, bloom: 1 },
  });
  fx.shape(disc, {
    name: 'lamp', at: OPEN, size: (u) => bulb * flicker(u), color: 'accent', color2: 'core', glow: 0.8,
    p: { radius: 0.8, bloom: 1 }, close: { size: shrink },
  });
  if (soft) {
    fx.shape(glow, {
      name: 'lamp', size: fx.p.lamp * 5, color: 'primary', color2: 'core', glow: 1, alpha: (u) => 0.42 + 0.1 * Math.cos(TAU * 3 * u),
      p: { power: 1.6 },
    });
    fx.light({ name: 'lamp', color: 'primary', intensity: 0.9, radius: fx.p.roomSize * 1.6, close: { alpha: keys([0, 1], [GONE, 1], [1, 0]) } });
  }

  // ---- Dust drifting round in the lamp light, going with the room. Lives are half the period so a loop closes.
  const omega = (TAU * (roomSpin === 0 ? 0.3 : roomSpin)) / PERIOD;
  const orbit: [number, number] = omega > 0 ? [omega * 0.7, omega * 1.2] : [omega * 1.2, omega * 0.7];
  fx.sprites({
    name: 'motes', sprite: 'mote', rate: fx.p.motes * fx.intensity, life: [0.8, 1.5], from: { shape: 'disc', r: fx.p.roomSize * 0.85 },
    speed: 0, orbit: calm ? 0 : orbit,
    size: [0.05, 0.1], sizeOver: pix ? keys([0, 0.4], [0.2, 1], [0.8, 0.8], [1, 0]) : keys([0, 0.2], [0.2, 1], [1, 0.3]),
    alphaOver: pix ? undefined : fade(0.15, 0.3), color: ['core', 'primary', 'accent'], glow: 1, close: { size: keys([0, 1], [0.35, 0]) },
  });

  // ---- When it settles: a ring runs out from the lamp across the stopped fan, and a few glints lift off it.
  if (flat) {
    fx.shape(solidRing, {
      name: 'pulse', when: 'stop', at: RELEASE * 0.55, dur: 0.5, size: R * 1.5, color: 'core', color2: 'primary', glow: 0,
      p: { radius: ramp(0.12, 0.72, ease.outCubic), width: ramp(0.14, 0) },
    });
  } else {
    fx.shape(ring, {
      name: 'pulse', when: 'stop', at: RELEASE * 0.55, dur: 0.5, size: R * 1.5, color: 'core', color2: 'primary', glow: 1, alpha: fall(0.2, ease.out),
      p: { radius: ramp(0.12, 0.72, ease.outCubic), width: ramp(0.12, 0.03, ease.out) },
    });
  }
  fx.sprites({
    name: 'glints', when: 'stop', at: RELEASE * 0.55, sprite: 'flare', count: fx.p.motes * 0.5 * k, life: [0.25, 0.45], from: { shape: 'disc', r: R * 0.8 },
    speed: [0.3, 1.1], drag: 2, size: [0.07, 0.13], sizeOver: bump(0.3), color: ['core', 'accent'], glow: 1,
  });

  fx.sound('sweep', { loop: true });
  fx.sound('sparkle', { when: 'stop', volume: 0.5 });
}

export default defineEffect({
  id: 'light.altered-states',
  title: 'Carousel ceiling',
  category: 'light',
  kind: 'orbit',
  objects: ['blades', 'walls', 'lamp'],
  use: 'A dizzy room: a ceiling fan spins round one still lamp while the walls turn and sway, then slows to a stop as the walls slide on and settle. Play it centred on the dizzy character or scene while the state lasts, and stop it when it ends.',
  find: {
    en: ['dizzy', 'spinning room', 'ceiling fan', 'vertigo', 'confused', 'drunk', 'carousel', 'room spin', 'woozy', 'faint'],
    zh: ['头晕', '天旋地转', '吊扇', '眩晕', '旋转房间', '醉酒', '晕眩'],
  },
  events: ['debuff.confuse', 'debuff.stun', 'debuff.sleep'],
  timing: 'loop',
  duration: PERIOD,
  release: RELEASE,
  attack: OPEN,
  extent: 2.7,
  // At roomSize 3 the far ring reaches 3 x 1.28 units, plus the room's sway at its largest and the wall thickness.
  extentMax: 4.6,
  source: 'altered-states/carousel-ceiling',
  params: {
    radius: { default: 1, min: 0.5, max: 1.8, about: 'Length of the fan blades in units; 1 is about one character across.' },
    blades: { default: 4, min: 2, max: 8, about: 'Number of fan blades; rounded to a whole number.' },
    bladeWidth: { default: 1, min: 0.5, max: 1.6, about: 'Width of the blades: 0.5 is thin paddles, 1.6 broad ones.' },
    spin: {
      default: 2, min: -4, max: 4,
      about: 'Turns the fan makes every 3 s; negative turns it the other way, 0 holds it still. Rounded to a whole number.',
    },
    roomSpin: {
      default: 1, min: -3, max: 3,
      about: 'Turns the near walls make every 3 s while the far ones turn the other way; 0 holds the room still. Rounded to a whole number.',
    },
    walls: { default: 4, min: 3, max: 8, about: 'Number of walls in each ring: 3 is a triangle room, 8 nearly round. Rounded to a whole number.' },
    roomSize: { default: 1.9, min: 1.3, max: 3, about: 'Distance of the near walls from the lamp in units; the far ring stands a little further out.' },
    tilt: { default: 0.85, min: 0.45, max: 1, about: 'How flat the room lies: 1 is straight top-down, 0.45 tips it far away from the viewer.' },
    drift: { default: 0.12, min: 0, max: 0.5, about: 'How far the whole room sways about the lamp in units; 0 for none.' },
    marks: { default: 2, min: 0, max: 3, about: 'Lit windows on each wall; 0 for none. Rounded to a whole number.' },
    smear: { default: 1, min: 0, max: 2, about: 'Motion smear trailing each blade of a fast fan: 0 for none, 2 almost a solid disc.' },
    motes: { default: 10, min: 0, max: 30, about: 'Dust motes drifting round each second, and the glints when it settles; 0 for none.' },
    lamp: { default: 0.3, min: 0.15, max: 0.6, about: 'Radius of the still lamp at the centre in units.' },
  },
  variants: {
    woozy: {
      about: 'A violent, drunken spin: a fast smeared fan, a quick tilted room swaying wide, and plenty of dust.',
      colors: ['#c34bff', '#ff4fa3', '#ffe45c'],
      params: { spin: 4, roomSpin: 2, tilt: 0.55, drift: 0.4, smear: 1.8, motes: 26 },
    },
    dusk: {
      about: 'A slow, warm evening room: an amber lamp, a lazy fan and still, bare walls.',
      colors: ['#ff9a3c', '#7a2d12', '#ffe2a0'], speed: 0.65,
      params: { spin: 1, roomSpin: -1, smear: 0.3, drift: 0.04, marks: 1, motes: 5 },
    },
    carnival: {
      about: 'A merry-go-round: a six-bladed fan, a six-sided room full of lit windows, in fairground colours.',
      colors: ['#ff3b6b', '#3bd1ff', '#ffd23f'],
      params: { blades: 6, walls: 6, marks: 3, roomSpin: 2, bladeWidth: 0.8 },
    },
    cell: {
      about: 'A small close room: a short two-bladed fan and a four-wall box that tips steeply, with no dust.',
      params: { radius: 0.6, blades: 2, roomSize: 1.3, tilt: 0.5, motes: 0, lamp: 0.2 },
    },
    bare: {
      about: 'Only the fan and the lamp: the walls and the dust are switched off.',
      params: { smear: 1.4 }, parts: { walls: { off: true }, motes: { off: true } },
    },
    ceilingBands: {
      about: 'Two tilted bands of light wobble across the ceiling around a small central bulb.',
      colors: ['#79e5ff', '#4362df', '#6effe7'], speed: 0.72,
      params: { walls: 8, marks: 0, roomSize: 1.8, tilt: 0.5, drift: 0.29, roomSpin: 1, motes: 0, lamp: 0.16 },
      parts: { blades: { off: true } },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
