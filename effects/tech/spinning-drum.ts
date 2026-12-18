import { defineEffect, fall, keys } from '../../core/index.ts';
import { drumStand, ribbedDrum } from '../../shapes/spinning-drum.ts';

type DrumBuilder = Parameters<Parameters<typeof defineEffect>[0]['build']>[0];

function spin(fx: DrumBuilder, calm: boolean) {
  const { radius, span, turns, ribs, tickets, count, speed, spread, fleck } = fx.p as Record<'radius' | 'span' | 'turns' | 'ribs' | 'tickets' | 'count' | 'speed' | 'spread' | 'fleck', number>;
  const scale = radius / 0.54 * Math.sqrt(fx.intensity);
  const open = keys([0, 0], [0.09, 1.04], [0.15, 1], [0.77, 1], [0.84, 1.025], [0.96, 0]);
  const size = (u: number) => scale * open(u);
  const turn = (u: number) => (calm ? 0.28 : turns) * 2 * Math.PI * u * u * (3 - 2 * u);
  fx.shape(drumStand, {
    name: 'stand', dur: 1.8, size, color: 'primary', color2: 'secondary', color3: 'accent',
    glow: 0, p: { span },
  });
  fx.shape(ribbedDrum, {
    name: 'drum', dur: 1.8, size, color: 'primary', color2: 'secondary', color3: 'accent',
    glow: 0, p: { span, turn, ribs: Math.round(ribs), tickets: Math.round(tickets) },
  });

  // Short, straight hot streaks anchored to the teeth. Each one clears the lip
  // before the next group fires, without a falling tail.
  for (const side of [-1, 1]) {
    const x = side * (span - 0.06) * scale;
    const y = -side * 0.525 * scale;
    const velocity = speed * scale * (calm ? 0.42 : 1);
    const n = Math.max(3, Math.round(count * fx.intensity * (calm ? 0.46 : 1)));
    for (let i = 0; i < n; ++i) {
      const a = 0.44 + spread * (((i * 0.618 + 0.27) % 1) - 0.5);
      const reach = velocity * (0.105 + 0.086 * ((i * 0.39 + 0.35) % 1));
      const dx = side * reach * Math.cos(a);
      const dy = -side * reach * Math.sin(a);
      const ox = x + scale * 0.16 * (((i * 0.77) % 1) - 0.5);
      for (let j = 0; j < 4; ++j) {
        const at = 0.235 + j * 0.26 + ((i * 0.091 + j * 0.047 + side * 0.03 + 1) % 0.2);
        fx.ribbon({
          name: 'sparks', at, dur: 0.16 + 0.048 * (i % 3) / 2, segments: 3,
          path: (s) => [ox + dx * s, y + dy * s],
          head: (u) => 1 - (1 - u) * (1 - u), tail: (u) => u * u,
          width: keys([0, 0], [0.13, 1.42 * fleck * scale], [0.58, 1.08 * fleck * scale], [1, 0]),
          taper: (s) => 0.45 + 0.55 * s, color: ['accent', 'core', 'primary'], glow: 0.52,
        });
      }
    }
  }
  // Small flecks released through the seam in the centre of the casing.
  fx.sprites({
    name: 'cinders', sprite: 'mote', at: 0.27, emit: 1.02, count: count * 2 * fx.intensity,
    life: [0.14, 0.26], speed: [speed * 0.22 * scale, speed * 0.56 * scale], gravity: 7 * scale,
    drag: 4, size: [fleck * scale * 0.45, fleck * scale * 0.86], sizeOver: fall(0.02),
    color: ['core', 'accent', 'primary'], glow: 0.6,
  });
  fx.sound('whoosh', { at: 0.12, pitch: 0.72, volume: 0.5 });
  fx.sound('hit', { at: 1.42, volume: 0.28 });
}

export default defineEffect({
  id: 'tech.spinning-drum',
  title: 'Spinning drum',
  category: 'tech',
  use: 'Place at the axle of a machine as its drum spins up and throws short sparks from opposite rims.',
  find: {
    en: ['spinning drum throws short sparks', 'sparking roller', 'rotating metal drum', 'grinding cylinder', 'friction sparks'],
    zh: ['旋转滚筒甩出短火花', '金属滚筒', '摩擦火星', '滚轮飞溅火花'],
  },
  events: ['hit.heavy'],
  timing: 'once',
  duration: 1.8,
  extent: 2.35,
  extentMax: 3.7,
  kind: 'spray',
  objects: ['stand', 'drum'],
  params: {
    radius: { default: 0.82, min: 0.58, max: 1.03, about: 'Radius of the rolling barrel in world units.' },
    span: { default: 0.5, min: 0.36, max: 0.57, about: 'Half the length between the two drum ends relative to the housing.' },
    turns: { default: 1.65, min: 0.56, max: 2.6, about: 'Revolutions from start to braking.' },
    ribs: { default: 7, min: 4, max: 10, about: 'Number of raised bars around the cylinder.' },
    tickets: { default: 0, min: 0, max: 8, about: 'Number of paper slips in the cage, 0 for a solid metal drum.' },
    count: { default: 11, min: 4, max: 20, about: 'Sparks tossed off each lip per pulse.' },
    speed: { default: 5.4, min: 3.2, max: 7.3, about: 'Launch speed of the glowing fragments relative to the housing.' },
    spread: { default: 0.92, min: 0.32, max: 1.6, about: 'Angular width of each spark fan in radians.' },
    fleck: { default: 0.057, min: 0.037, max: 0.077, about: 'Thickness of the sparks and cooling embers.' },
  },
  variants: {
    ticketDrum: {
      about: 'A brass raffle drum tumbles bright paper tickets behind widely spaced rails without sparks.',
      colors: ['#ef9345', '#422641', '#fff1a4'], params: { tickets: 8, turns: 1.15, ribs: 4, span: 0.56 },
      parts: { sparks: { off: true }, cinders: { off: true } },
    },
    overdrive: {
      about: 'A fast blue rotor showers broad fans of orange sparks during a motor overload.',
      colors: ['#43c8fa', '#353083', '#ffc54c'], params: { turns: 2.5, speed: 6.7, count: 19, spread: 1.52, ribs: 9 },
    },
    handCrank: {
      about: 'A small slow copper roller gives off only a few coarse sparks at a time.',
      colors: ['#d77754', '#572845', '#ffe696'], params: { radius: 0.62, span: 0.37, turns: 0.72, count: 5, fleck: 0.075, ribs: 5 },
      parts: { cinders: { off: true } },
    },
  },
  build(fx) { spin(fx, false); },
  reduced(fx) { spin(fx, true); },
});
