import { clamp01, defineEffect, ease, fade, keys, TAU } from '../../core/index.ts';
import type { Fx, Particle, Vec2 } from '../../core/index.ts';
import { circlingBirds, deckRipples, wetDeck } from '../../shapes/ambient-circling-deck-birds.ts';

type ParamKey =
  | 'count'
  | 'orbitRadius'
  | 'altitude'
  | 'birdSize'
  | 'flapRate'
  | 'bank'
  | 'wetness'
  | 'slipstream'
  | 'spray';

/** Loop period in seconds: a whole number of frames at 12 fps (pixel) and 15 fps (toon). */
const PERIOD = 3;
const RELEASE = 0.9;
const DECK_Y = -0.82;
const DECK_H = 0.88;

function draw(fx: Fx<ParamKey>, calm: boolean): void {
  const n = fx.intensity;
  const soft = fx.look.edge > 0.2;
  const flat = fx.look.solid > 0;
  const pixel = fx.look.theme.pixel > 0;
  const count = Math.round(fx.p.count);
  const rx = fx.p.orbitRadius;
  const ry = rx * fx.p.bank * 0.62;
  const alt = fx.p.altitude;
  const birdSize = fx.p.birdSize;
  const flaps = Math.round(fx.p.flapRate);
  const wetness = fx.p.wetness;
  const pace = calm ? 0 : 1;

  // Deck half-width tracks orbit width with margin inside its quad so the wet halo never clips.
  const deckW = Math.min(3.9, rx * 1.24 + 0.55);
  const orbitY = alt - 0.12;
  // Bird quad wraps the full ellipse plus maximum banked wingspan and closing lift.
  const birdQuadW = rx + 0.95 * birdSize + 0.25;
  const birdQuadH = ry + 0.85 * birdSize + 0.55;

  // Clean closing for all standing shapes: shrink vis to 0 well before release finishes, with no flat-theme ghosting.
  const leave = flat
    ? { p: { vis: keys([0, 1], [0.58, 0]) }, alpha: keys([0, 1], [0.59, 1], [0.65, 0]) }
    : { p: { vis: keys([0, 1], [0.64, 0]) }, alpha: keys([0, 1], [0.55, 1], [0.72, 0]) };

  // ---- 1. Wet wooden deck (object part: turns off cleanly when a game provides its own deck)
  fx.shape(wetDeck, {
    name: 'deck',
    pos: [0, DECK_Y],
    size: [deckW, DECK_H],
    color: 'secondary',
    color2: 'accent',
    color3: 'primary',
    alpha: 1,
    glow: soft ? 0.35 : 0,
    p: { wetness, pace, vis: 1 },
    close: leave,
  });

  // ---- 2. Wet puddle ripples & mirrored circling bird glints on the deck surface
  fx.shape(deckRipples, {
    name: 'ripples',
    pos: [0, DECK_Y],
    size: [deckW, DECK_H],
    color: 'accent',
    color2: 'core',
    color3: 'primary',
    alpha: soft ? 0.92 : 1,
    glow: soft ? 0.72 : 0,
    p: { count, rx, ry, birdSize, wetness, pace, vis: 1 },
    close: leave,
  });
  fx.light({
    name: 'ripples',
    pos: [0, DECK_Y + 0.2],
    color: 'accent',
    intensity: (u) => (0.45 + 0.15 * wetness + 0.08 * Math.sin(u * TAU)) * n,
    radius: deckW * 1.6,
  });

  // ---- 3. Sweeping air-current slipstream arcs tracing the flock's circular flight path
  const slip = fx.p.slipstream;
  const leadPhase = fx.rand.range(0, TAU);
  if (slip > 0) {
    const arcCount = calm ? 1 : 2;
    const baseW = (flat ? 0.095 : 0.078) * slip * (pixel ? 1.15 : 1);
    const closeRib = {
      size: keys([0, 1], [0.62, 0]),
      alpha: keys([0, 1], [0.64, 1], [0.78, 0]),
    };
    for (let i = 0; i < arcCount; i += 1) {
      const ph = leadPhase + i * Math.PI;
      const radMul = i === 0 ? 0.95 : 0.78;
      const arcSpan = (calm ? 0.22 : 0.32) * TAU;
      fx.ribbon({
        name: 'slipstream',
        segments: 16,
        path: (s, u): Vec2 => {
          const lap = calm ? 0.04 * Math.sin(u * TAU) : u;
          const a = ph + TAU * lap + (s - 0.5) * arcSpan;
          return [Math.cos(a) * rx * radMul, orbitY + Math.sin(a) * ry * radMul];
        },
        head: 1,
        tail: 0,
        width: (u) => baseW * (0.78 + 0.22 * Math.sin(u * TAU + i * 2.1)),
        taper: (s) => Math.sin(Math.PI * s),
        color: i === 0 ? ['accent', 'primary', 'core'] : ['secondary', 'accent', 'core'],
        alpha: flat ? 1 : 0.76,
        glow: soft ? 0.75 : 0,
        close: closeRib,
      });
    }
  }

  // ---- 4. Circling flock of 3D-banked flapping seabirds overhead
  fx.shape(circlingBirds, {
    name: 'birds',
    pos: [0, orbitY],
    size: [birdQuadW, birdQuadH],
    color: 'primary',
    color2: 'core',
    color3: 'accent',
    alpha: 1,
    glow: soft ? 0.55 : 0,
    p: { count, rx, ry, birdSize, flaps, pace, vis: 1 },
    close: leave,
  });

  // ---- 5. Drifting sea mist and fine drizzle droplets falling over the wet deck
  const sprayAmt = fx.p.spray;
  if (sprayAmt > 0) {
    const rate = (calm ? 6 : 14) * sprayAmt * n;
    const minY = DECK_Y - DECK_H * 0.62;
    const maxY = orbitY + ry + 0.65;
    const maxX = deckW * 0.95;
    const clipSpray = (p: Particle): void => {
      const yFade = ease.smooth(clamp01((p.y - minY) / 0.35)) * ease.smooth(clamp01((maxY - p.y) / 0.35));
      const xFade = ease.smooth(clamp01((maxX - Math.abs(p.x)) / 0.4));
      p.alpha *= yFade * xFade;
    };
    fx.sprites({
      name: 'spray',
      sprite: 'mote',
      rate,
      // Max life 1 s divides the 3 s loop period cleanly so the stream repeats seamlessly.
      life: [0.5, 1],
      from: { shape: 'box', w: deckW * 1.45, h: 0.75, at: [0, orbitY + ry * 0.25] },
      dir: -Math.PI / 2 + 0.18,
      spread: 0.7,
      speed: calm ? [0.15, 0.4] : [0.35, 0.95],
      gravity: 2.4,
      drag: 0.8,
      size: pixel ? [0.055, 0.08] : [0.052, 0.085],
      aspect: flat ? [1, 1.35] : [1.3, 2.2],
      rot: 'velocity',
      color: ['core', 'accent', 'primary'],
      alpha: flat ? 1 : 0.78,
      alphaOver: fade(0.18, 0.35),
      glow: soft ? 0.7 : 0,
      close: { size: keys([0, 1], [0.28, 0]) },
      each: clipSpray,
    });
  }

  fx.sound('sweep', { loop: true, volume: Math.min(1, 0.22 + 0.04 * count) });
}

export default defineEffect({
  id: 'ambient.circling-deck-birds',
  title: 'Circling Deck Birds',
  category: 'ambient',
  kind: 'flock',
  objects: ['deck'],
  use: 'Seabirds wheel overhead above a rain-slicked ship or pier deck: play it centred on the deck and stop it when the flock disperses.',
  find: {
    en: [
      'birds circling above wet deck',
      'circling birds',
      'seagulls',
      'gulls',
      'seabirds',
      'wet deck',
      'ship deck',
      'pier deck',
      'flock',
      'coastal birds',
      'harbor',
    ],
    zh: ['湿甲板盘旋海鸟', '盘旋飞鸟', '海鸥', '湿甲板', '甲板', '鸟群', '海鸟', '港口'],
  },
  events: ['weather.rain', 'weather.fog'],
  timing: 'loop',
  duration: PERIOD,
  release: RELEASE,
  attack: 0.3,
  extent: 3.2,
  center: [0, 0.45],
  extentMax: 4.5,
  params: {
    count: { default: 5, min: 3, max: 8, about: 'How many birds circle above the deck, rounded to a whole number.' },
    orbitRadius: { default: 2.0, min: 1.1, max: 2.9, about: 'Horizontal radius of the circling path, in units.' },
    altitude: { default: 1.35, min: 0.75, max: 2.0, about: 'Height of the circling flock above the wet deck, in units.' },
    birdSize: { default: 1.0, min: 0.65, max: 1.45, about: 'Wingspan scale of the circling birds.' },
    flapRate: { default: 3, min: 1, max: 5, about: 'Wingbeats per circling lap, rounded to a whole number: 1 a slow glide, 5 rapid flapping.' },
    bank: { default: 0.45, min: 0.15, max: 0.72, about: 'Perspective tilt of the circling ring: 0.15 a shallow side view, 0.72 a steep overhead view.' },
    wetness: { default: 1.0, min: 0.3, max: 1.8, about: 'Strength of the wet sheen, puddle ripples and reflected glints on the deck.' },
    slipstream: { default: 1.0, min: 0, max: 2.0, about: 'Width of the curving air-stream arcs trailing the circling flock; 0 for none.' },
    spray: { default: 1.0, min: 0, max: 2.2, about: 'Amount of drifting sea mist and drizzle falling over the deck; 0 for none.' },
  },
  variants: {
    harborDawn: {
      about: 'Warm golden sunrise glinting off a calm wet deck with fewer slow-gliding gulls and gentle mist.',
      colors: ['#ffd27d', '#4c6a84', '#fff3cf', '#e88b55'],
      params: { count: 4, flapRate: 1, bank: 0.3, wetness: 1.5, spray: 0.5 },
    },
    squall: {
      about: 'A driving coastal squall: a dense, wide flock flapping fast through heavy sea spray and bright wind arcs.',
      colors: ['#63d2ff', '#1e425e', '#d6f7ff', '#3c8dad'],
      params: { count: 8, orbitRadius: 2.6, flapRate: 5, spray: 2.2, slipstream: 1.8, wetness: 1.6 },
      speed: 1.3,
    },
    harborDusk: {
      about: 'Deep violet twilight with glowing coral-rimmed birds circling low over a mirror-wet deck and no wind arcs.',
      colors: ['#ff7a90', '#3d2c6d', '#ffd1dc', '#8860d0'],
      params: { altitude: 0.85, birdSize: 1.25, wetness: 1.7, flapRate: 2 },
      parts: { slipstream: { off: true } },
    },
    crows: {
      about: 'A brooding omen flock of larger dark-violet birds wheeling steeply overhead in sparse mist.',
      colors: ['#9b4dff', '#2c1e4a', '#ff5277', '#e0c6ff'],
      params: { count: 7, birdSize: 1.35, bank: 0.68, altitude: 1.7, spray: 0.4, slipstream: 0.6 },
    },
    paperPond: {
      about: 'Three ivory origami birds with coral wing folds circle over turquoise ripples.',
      colors: ['#fff4d7', '#357996', '#ff6451', '#f56b52'],
      params: {
        count: 3, altitude: 1.05, orbitRadius: 1.85, birdSize: 1.45, flapRate: 1,
        bank: 0.65, wetness: 1.8, spray: 0, slipstream: 0,
      },
      parts: {
        deck: { off: true },
        ripples: { size: 1.12, colors: ['#99edff', '#1d629a', '#59eaff', '#ddfeff'] },
      },
      glow: 0.28,
      speed: 0.72,
    },
    rooftopMagpies: {
      about: 'Black-and-white magpies bank in a high circle above the roofline of your scene.',
      colors: ['#101724', '#234052', '#ffffff', '#f4fcff'],
      params: {
        count: 4, orbitRadius: 2.3, altitude: 1.5, birdSize: 1.22, flapRate: 5,
        bank: 0.68, spray: 0, slipstream: 0.18,
      },
      parts: { deck: { off: true }, ripples: { off: true } },
      glow: 0.06,
      speed: 0.86,
    },
    paperWingbeats: {
      about: 'Three red origami birds beat their angular wings five times per lap in a continuous loop.',
      colors: ['#ff483d', '#87364e', '#fff8e6', '#fff2d4'],
      params: {
        count: 3, altitude: 0.75, orbitRadius: 2.28, birdSize: 1.31, flapRate: 5,
        bank: 0.72, spray: 0, slipstream: 0,
      },
      parts: { deck: { off: true }, ripples: { off: true } },
      glow: 0,
      speed: 0.86,
    },
    calmCove: {
      about: 'A small quiet cove: three birds gliding in a tight circle above a narrow glistening deck, with no sea spray.',
      params: { count: 3, orbitRadius: 1.3, altitude: 1.0, flapRate: 2, spray: 0, wetness: 1.2 },
      scale: 0.85,
    },
  },
  build(fx) {
    draw(fx, false);
  },
  reduced(fx) {
    draw(fx, true);
  },
});
