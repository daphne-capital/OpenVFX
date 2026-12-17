import { defineEffect, ease, fade, keys } from '../../core/index.ts';
import type { Role } from '../../core/index.ts';
import { disc, ring } from '../../shapes/basic.ts';
import { solidRing } from '../../shapes/solid.ts';

const UP = Math.PI / 2;
/** One loop. 3 s is a whole number of drawings at 12 fps (pixel) and 15 fps (toon), so stepped themes join up exactly. */
const PERIOD = 3;
const RELEASE = 0.5;
/** Rising lights are laid down at this many places along the ring's path, so the floor lights up behind it. */
const STAGES = 4;
/** The quad of a ring is this much wider than the ring's reach, so its glow is never cut off flat at the edge. */
const ROOM = 1.25;

const smooth = (a: number, b: number, x: number): number => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

export default defineEffect({
  id: 'ambient.healing',
  title: 'Healing pulse',
  category: 'ambient',
  kind: 'rings',
  objects: ['palm'],
  use: 'A healer sends restoring light across the floor: play it at the healer, as a loop, while a room or a group is being tended, and stop it when the healing ends.',
  find: {
    en: ['healing pulse', 'heal wave', 'healing ring', 'restoration', 'group heal', 'warm pulse', 'amber ring', 'healing hall', 'regeneration wave'],
    zh: ['治疗脉冲', '治疗波', '群体治疗', '治愈光环', '温暖光波', '恢复'],
  },
  events: ['heal', 'buff.regen'],
  timing: 'loop',
  duration: PERIOD,
  release: RELEASE,
  extent: 4.6,
  center: [0, 0.4],
  // Reach 6 puts the ring at 7.5 units; the lights it leaves rise 2 more with rise at its largest.
  extentMax: 9.2,
  params: {
    reach: { default: 3.5, min: 1.5, max: 6, about: 'How far the ring rolls from the healer before it dissolves, in units.' },
    pulses: { default: 1, min: 1, max: 3, about: 'Rings sent out in each loop: 1 a slow roll, 3 a quick throb. Rounded to a whole number.' },
    sweep: { default: 0.8, min: 0.5, max: 0.95, about: 'Share of each ring\'s time spent travelling out: low is a quick dash then a rest, high is a slow roll.' },
    rimWidth: { default: 1, min: 0.5, max: 2.2, about: 'Width of the ring\'s band, as a share of the usual width.' },
    wash: { default: 1, min: 0.3, max: 2, about: 'How strongly the floor behind the ring is lit: a soft pool in light themes, a trailing echo ring in flat ones.' },
    lit: { default: 26, min: 0, max: 40, about: 'Lights that rise from the floor where the ring passes, per ring; 0 for none.' },
    rise: { default: 1, min: 0.5, max: 2, about: 'How high the lights rise before they go out, as a share of the usual height.' },
    litSize: { default: 1, min: 0.6, max: 2, about: 'Size of the rising lights.' },
  },
  variants: {
    holy: {
      about: 'A white-gold blessing: three quick rings, a broad band and many tall, bright lights.',
      colors: ['#fff0b8', '#ffd466', '#ffe9a0'], params: { pulses: 3, rimWidth: 1.5, lit: 26, rise: 1.5 },
    },
    toxic: {
      about: 'A creeping sickly green: one slow ring with big bubbles that barely rise.',
      colors: ['#a6e22e', '#6fb800', '#d8ff4a'], shapes: { mote: 'disc' },
      params: { sweep: 0.93, wash: 1.6, lit: 12, rise: 0.55, litSize: 1.8 }, sounds: { heal: 'whoosh' },
    },
    frost: {
      about: 'A cool restoring wave: a thin pale-blue ring over a faint wash, with fine sparks.',
      colors: ['#7fd8ff', '#3f9dff', '#e4f6ff'], params: { rimWidth: 0.6, wash: 0.5, lit: 30, litSize: 0.7 },
    },
    grand: {
      about: 'A hall-wide heal: the ring rolls far and slowly, trailing a strong glow.',
      params: { reach: 6, sweep: 0.92, wash: 1.5, lit: 40, rise: 1.3 }, speed: 0.8,
    },
    quiet: {
      about: 'A bare pulse for a background heal: just the thin ring, no lights and no wash.',
      params: { rimWidth: 0.6, lit: 0 }, parts: { wash: { off: true }, palm: { off: true } },
    },
    fireRing: {
      about: 'A warm pulsing ring of fires: thick orange-red flame rings pulsing over a warm glowing floor with dense rising embers.',
      colors: ['#ff5e14', '#d91f00', '#ffb326'],
      params: { reach: 3, pulses: 3, sweep: 0.95, rimWidth: 2.2, wash: 1.5, lit: 40, rise: 0.78, litSize: 2 },
      parts: { palm: { off: true }, wash: { colors: '#ff5510' } },
      sounds: { heal: 'whoosh' },
      density: 1.5,
      intensity: 1.2,
      glow: 1.25,
      speed: 0.95,
    },
  },
  build(fx) {
    const reach = fx.p.reach;
    const n = Math.max(1, Math.round(fx.p.pulses));
    const sweep = fx.p.sweep;
    const rim = fx.p.rimWidth;
    const rise = fx.p.rise;
    const k = fx.intensity;
    const soft = fx.look.edge > 0.2;
    const flat = fx.look.solid > 0;
    const pix = fx.look.theme.pixel > 0;
    const chunk = fx.look.chunk;
    const Q = reach * ROOM;
    // The highlight: hot core over dark, the colour itself over light (where core turns to ink).
    const hot: Role = fx.look.backdrop === 'light' ? 'gold' : 'core';
    // Unrecoloured, the pulse is amber, as its meaning asks. Given colours, each part takes its own role so every
    // colour of a list shows.
    const own = (part: string, role: Role): Role => (fx.recoloured(part) ? role : 'gold');
    const wavePaint = own('wave', 'primary');
    const washPaint = own('wash', 'accent');
    // The band's outer edge (soft) or inner half (flat) takes the second colour.
    const edgePaint: Role = fx.recoloured('wave') ? 'secondary' : 'gold';
    const palmPaint = own('palm', 'primary');
    // The lights alternate between the third colour and the second along the ring's path, so both show.
    const litPaint = (i: number): Role | readonly Role[] => {
      const c = own('lit', i % 2 === 0 ? 'accent' : 'secondary');
      return hot === 'gold' ? c : [hot, c, c, c];
    };

    // Where a ring is, along its life: s runs 0..1 over its travel and stays at 1 for the rest of its time.
    const phase = (u: number): number => (u * n) % 1;
    const travel = (u: number): number => Math.min(1, phase(u) / sweep);
    const radius = (s: number): number => reach * ease.out(s);
    // A ring is born small and thin at the palm, is full in the middle of its roll and thins away at the far wall.
    const body = (s: number): number => smooth(0, 0.07, s) * (1 - smooth(0.55, 1, s));
    // Pixel art breaks a line thinner than two art pixels into dashes.
    const minW = pix ? 0.11 : 0;
    const bandUnits = (s: number): number => Math.max(0.22 * rim * chunk * body(s), body(s) > 0.02 ? minW * body(s) + 0.001 : 0);

    // ---- the ring that rolls across the floor, `pulses` times in each loop
    const closeFlat = { size: keys([0, 1], [0.7, 0]) };
    if (flat) {
      fx.shape(solidRing, {
        name: 'wave', space: 'ground', size: Q, color: wavePaint, color2: edgePaint, glow: 0,
        p: { radius: (u) => radius(travel(u)) / Q, width: (u) => bandUnits(travel(u)) / Q },
        close: closeFlat,
      });
    } else {
      fx.shape(ring, {
        name: 'wave', space: 'ground', size: Q, color: wavePaint, color2: edgePaint, glow: 0.9,
        alpha: (u) => Math.min(1, 1.6 * body(travel(u))),
        p: { radius: (u) => radius(travel(u)) / Q, width: (u) => 0.34 * rim * body(travel(u)) / Q, bloom: 0.9 },
        close: { size: keys([0, 1], [0.7, 0]) },
      });
      // A soft band is paler than its colour at this width, so a bright thin line runs down its middle.
      fx.shape(ring, {
        name: 'wave', space: 'ground', size: Q, color: hot, color2: edgePaint, glow: 1,
        alpha: (u) => 0.9 * body(travel(u)),
        p: { radius: (u) => radius(travel(u)) / Q, width: (u) => 0.1 * rim * body(travel(u)) / Q, bloom: 0.4 },
        close: { size: keys([0, 1], [0.7, 0]) },
      });
    }

    // ---- the floor lit behind the ring: a soft pool, or in flat themes a thinner echo ring that follows
    if (flat) {
      fx.shape(solidRing, {
        name: 'wash', space: 'ground', size: Q, color: washPaint, color2: washPaint, glow: 0,
        p: {
          radius: (u) => 0.72 * radius(travel(u)) / Q,
          width: (u) => 0.5 * fx.p.wash * bandUnits(travel(u)) / Q,
        },
        close: closeFlat,
      });
    } else {
      fx.shape(disc, {
        name: 'wash', space: 'ground', size: Q, color: washPaint, color2: washPaint, glow: 1,
        alpha: (u) => 0.3 * fx.p.wash * smooth(0, 0.1, travel(u)) * (1 - smooth(0.3, 0.85, travel(u))),
        p: { radius: (u) => radius(travel(u)) / Q, hole: -1, bloom: 0.6 },
        close: { size: keys([0, 1], [0.7, 0]) },
      });
    }

    // ---- the palm: a glow where each ring leaves, and a warm light for the room
    fx.shape(disc, {
      name: 'palm', size: (u) => 0.3 + 0.5 * smooth(0, 0.06, phase(u)) * (1 - smooth(0.06, 0.3, phase(u))), pos: [0, 0.15],
      color: palmPaint, color2: hot, glow: 1,
      alpha: (u) => (soft ? 0.9 * smooth(0, 0.06, phase(u)) * (1 - smooth(0.06, 0.3, phase(u))) : 1),
      p: { radius: 0.7, hole: -1, bloom: 1 }, close: { size: keys([0, 1], [0.5, 0]) },
    });
    fx.light({
      name: 'palm', pos: [0, 0.4], color: palmPaint, radius: reach * 1.4 + 1,
      intensity: (u) => 0.35 + 0.5 * (1 - smooth(0, 0.5, phase(u))),
    });

    // ---- the lights left behind: wherever the ring has crossed, small lights rise from the floor, one set of
    // bursts for each place along its path, timed to the moment the ring is there.
    const stage = (i: number): number => ((i + 1) / (STAGES + 1)) * 1.1;
    let total = 0;
    for (let i = 0; i < STAGES; i++) total += radius(stage(i));
    const shrinkOut = { size: keys([0, 1], [0.35, 0]) };
    const lifeSize = pix ? keys([0, 0.3], [0.2, 1], [0.7, 0.9], [1, 0]) : keys([0, 0.3], [0.2, 1], [0.7, 0.8], [1, 0.1]);
    for (let j = 0; j < n; j++) {
      for (let i = 0; i < STAGES; i++) {
        const s = stage(i);
        const r = radius(s);
        const at = ((j + sweep * s) / n) * PERIOD;
        const count = fx.p.lit * (r / total) * k;
        if (count > 0) {
          fx.sprites({
            name: 'lit', at, sprite: 'mote', count, emit: 0.16, life: [0.9, 1.4],
            from: { shape: 'ring', r, at: [0, 0] }, dir: UP, spread: 0.3, speed: [0.8 * rise, 1.6 * rise], gravity: -0.6 * rise, drag: 0.5,
            size: [0.1 * fx.p.litSize, 0.19 * fx.p.litSize], sizeOver: lifeSize, alphaOver: pix ? undefined : fade(0.12, 0.45),
            wobble: { amp: 0.06, freq: 1.2 }, color: litPaint(i), glow: 1, close: shrinkOut,
          });
        }
      }
    }

    fx.sound('heal', { volume: 0.5 });
  },
});
