import { clamp01, defineEffect, ease, keys, type Fx, type Vec2 } from '../../core/index.ts';
import { disc, glow } from '../../shapes/basic.ts';
import { aerialRod } from '../../shapes/tech-aerial-pulse.ts';

type Param = 'span' | 'tilt' | 'gauge' | 'slots' | 'depth' | 'travel' | 'tail' | 'bead' | 'radius' | 'count';
const duration = 1.55;

function transmit(fx: Fx<Param>, calm: boolean) {
  const { span, tilt, gauge, slots, depth, travel, tail, bead, radius, count } = fx.p;
  const k = Math.sqrt(fx.intensity);
  const soft = fx.look.solid === 0;
  const dx = Math.sin(tilt), dy = Math.cos(tilt);
  const point = (s: number, side = 0): Vec2 => {
    const along = span * (s - 0.5);
    return [k * (dx * along + dy * side), k * (dy * along - dx * side)];
  };
  const launch = 0.1;
  const arrival = launch + travel;
  const life = arrival + 0.48;
  const hold = keys([0, 0.45], [0.08, 1], [0.72, 1], [0.86, 0.84], [1, 0]);
  const box = span * 0.5 + 0.36;
  fx.shape(aerialRod, {
    name: 'aerial', size: box * k, dur: life, color: 'primary', color2: 'secondary', color3: 'accent',
    alpha: soft ? hold : 1,
    p: { tilt, halfSpan: span * 0.5 / box, gauge: gauge / box, slots: Math.round(slots), depth, live: hold },
  });
  // The swivel socket and the smaller terminal share the exact endpoints with the transmission.
  for (const end of [0, 1]) {
    const cap = (end ? 0.09 : 0.19) + gauge * 0.75;
    fx.shape(disc, {
      name: 'terminals', pos: point(end), dur: life, size: u => k * cap * hold(u),
      color: 'secondary', color2: 'accent', p: { radius: 0.94, hole: -0.1, bloom: 0 },
    });
    if (!end) {
      fx.shape(disc, {
        name: 'terminals', pos: point(0), dur: life, size: u => k * cap * 0.62 * hold(u),
        color: 'primary', color2: 'secondary', p: { radius: 0.9, hole: 0.45, bloom: 0 },
      });
    }
  }

  const packetLife = arrival + 0.28;
  const front = (u: number) => {
    const t = clamp01((u * packetLife - launch) / travel);
    return calm ? 0.84 + 0.16 * ease.smooth(t) : 0.65 * t + 0.35 * ease.smooth(t);
  };
  const atTip = arrival / packetLife;
  const energy = keys([0, 0.12], [0.12, 1], [atTip - 0.11, 0.84], [atTip, 1.25], [atTip + 0.09, 0.7], [1, 0]);
  const pos = (u: number) => point(front(u));
  const phase = fx.rand.range(0, Math.PI * 2);
  for (const sign of [-1, 1]) {
    fx.ribbon({
      name: 'wake', dur: packetLife, segments: 24, color: ['secondary', 'accent', 'primary'],
      width: u => k * bead * 0.33 * energy(u), taper: s => s ** 0.55, glow: 0.65,
      path(s, u) {
        const offset = (1 - s) * Math.min(front(u), tail);
        const lobe = Math.sin(Math.PI * s) * (0.84 + 0.16 * Math.sin(phase + 8 * s));
        return point(front(u) - offset, sign * (gauge + bead * 0.36) * lobe * energy(u));
      },
    });
  }
  const size = (u: number) => k * bead * energy(u);
  if (soft) {
    fx.shape(glow, {
      name: 'pulse', dur: packetLife, pos, size: u => 2.1 * size(u), color: 'accent', color2: 'primary',
      glow: 1, alpha: u => 0.72 * energy(u),
    });
  }
  fx.shape(disc, {
    name: 'pulse', dur: packetLife, pos, size, color: 'primary', color2: 'core', glow: 0.65,
    p: { radius: 0.77, hole: -0.1, bloom: 0.9 },
  });
  fx.ribbon({
    name: 'pulse', dur: packetLife, segments: 12, color: ['accent', 'core', 'accent'],
    path: (s, u) => point(front(u), (s - 0.5) * 3.4 * bead * energy(u)),
    width: u => 0.54 * size(u), taper: s => Math.sin(Math.PI * s), glow: 0.8,
  });

  // Mirrored open wavefronts radiate from the terminal, never from the socket.
  for (let i = 0; i < Math.round(count); i++) {
    const reach = radius * (1 - 0.14 * i);
    const envelope = keys([0, 0], [0.18, 1], [0.56, 0.72], [0.84, 0.42], [0.94, 0]);
    const arc = keys([0, 0.64], [0.24, 1], [0.65, 1], [0.94, 0]);
    for (const side of [-1, 1]) {
      fx.ribbon({
        name: 'waves', at: arrival + i * 0.075, dur: 0.45 - 0.025 * i, segments: 22,
        color: i % 2 ? ['primary', 'accent', 'primary'] : ['accent', 'primary', 'accent'],
        width: u => k * (0.105 + bead * 0.32) * envelope(u), taper: s => 0.48 + 0.52 * Math.sin(Math.PI * s),
        glow: 0.45,
        path(s, u) {
          const r = reach * (calm ? 0.68 + 0.1 * u : 0.14 + 0.86 * ease.out(u));
          const angle = (s - 0.5) * 1.82 * arc(u);
          return point(1 + r * Math.sin(angle) / span, side * r * Math.cos(angle));
        },
      });
    }
  }
  fx.sound('sweep', { at: launch, pitch: 1.35, volume: 0.28 });
  fx.sound('pop', { at: arrival, pitch: 1.85, volume: 0.36 });
}

export default defineEffect({
  id: 'tech.aerial-pulse', title: 'Radio pulse along an aerial', category: 'tech',
  use: 'Centre on a radio aerial when a transmission climbs the rod and broadcasts from its tip.',
  find: {
    en: ['radio pulse travels along aerial', 'antenna signal climbing mast', 'transmit radio waves', 'wireless uplink pulse'],
    zh: ['无线电脉冲沿天线传输', '天线发射信号', '无线电波扩散'],
  },
  events: ['ui.confirm', 'ui.ready'], timing: 'once', duration, extent: 2.55, extentMax: 3.25,
  kind: 'pathpulse', objects: ['aerial', 'terminals'],
  params: {
    span: { default: 3.1, min: 2.2, max: 3.7, about: 'Distance from swivel socket to transmitter tip.' },
    tilt: { default: 0.42, min: -0.65, max: 1.571, about: 'Clockwise angle of the aerial from upright in radians.' },
    gauge: { default: 0.14, min: 0.085, max: 0.23, about: 'Half-width of the lowest section of the conductor.' },
    slots: { default: 5, min: 3, max: 11, about: 'Number of machined grooves along the aerial.' },
    depth: { default: 0.34, min: 0.14, max: 0.72, about: 'Fraction of the radius cut away at each notch.' },
    travel: { default: 0.69, min: 0.45, max: 0.83, about: 'Time in seconds for the signal to reach the tip.' },
    tail: { default: 0.32, min: 0.15, max: 0.62, about: 'Fraction of the rod spanned by the twin trails.' },
    bead: { default: 0.29, min: 0.19, max: 0.43, about: 'Radius of the travelling light and scale of its cross flare.' },
    radius: { default: 1.08, min: 0.65, max: 1.4, about: 'Reach of the first radio wave from the terminal.' },
    count: { default: 3, min: 1, max: 4, about: 'Number of paired radio waves sent out by the tip.' },
  },
  variants: {
    notchPulse: {
      about: 'A bright amber pulse runs across a horizontal notched rail without a broadcast.',
      colors: ['#ffa430', '#522d60', '#ffed70'], parts: { waves: { off: true }, terminals: { off: true } },
      params: { tilt: 1.571, slots: 8, depth: 0.56, gauge: 0.23, bead: 0.38, span: 3.7, tail: 0.19 },
    },
    distress: {
      about: 'A tall upright aerial sends four wide red waves for an emergency call.',
      colors: ['#ff4456', '#9f275e', '#ffb139'], params: { tilt: 0, radius: 1.38, count: 4, bead: 0.38, tail: 0.57 },
    },
    shortRange: {
      about: 'A compact left-leaning green antenna sends one quick local ping.',
      colors: ['#49f59b', '#1d6592', '#caff5a'], speed: 1.25,
      params: { span: 2.3, tilt: -0.56, count: 1, travel: 0.47, radius: 0.78, slots: 3 },
    },
  },
  build(fx) { transmit(fx, false); },
  reduced(fx) { transmit(fx, true); },
});
