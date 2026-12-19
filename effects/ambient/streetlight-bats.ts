import { defineEffect, keys, TAU, type Fx } from '../../core/index.ts';
import { streetBat, streetLantern, streetSpill } from '../../shapes/streetlight-bats.ts';

type Knob = 'count' | 'wingspan' | 'swoop' | 'beat' | 'spacing' | 'radius' | 'flicker' | 'spread';

function build(fx: Fx<Knob>): void {
  const { count, wingspan, swoop, beat, spacing, radius, flicker, spread } = fx.p as Record<Knob, number>;
  const calm = fx.reduced;
  const close = { size: keys([0, 1], [0.13, 0.86], [0.55, 0]) };
  const phase = fx.rand.next();
  const lamps = [-1, 1].map(side => {
    const x = side * spacing;
    const height = side < 0 ? 1.98 : 1.69;
    const y = -2.16 + height;
    const glass = y + height * 0.51;
    const offset = phase + side * 0.18;
    const power = (u: number): number => {
      const t = TAU * (u + offset);
      const dip = Math.pow(0.5 + 0.5 * Math.cos(3 * t + 0.55 * Math.sin(t)), 14);
      const echo = Math.pow(0.5 + 0.5 * Math.cos(3 * t - 1.03 + 0.55 * Math.sin(t)), 24);
      return 1 - flicker * (calm ? 0.08 * (1 + Math.cos(t)) : 0.88 * dip + 0.47 * echo);
    };
    return { x, y, height, glass, power };
  });

  for (const { x, glass, power } of lamps) {
    fx.shape(streetSpill, {
      name: 'lamplight', pos: [x, glass - 0.28 * radius * 1.22], size: [radius, radius * 1.22],
      color: fx.recoloured('lamplight') ? 'primary' : 'gold', color2: 'secondary',
      color3: fx.recoloured('lamplight') ? 'accent' : 'gold',
      p: { power, spread }, glow: 0.32, close,
    });
  }
  for (const { x, y, height, power } of lamps) {
    fx.shape(streetLantern, {
      name: 'streetlamps', pos: [x, y], size: [height * 0.34, height],
      color: 'secondary', color2: fx.recoloured('streetlamps') ? 'primary' : 'gold', color3: 'core',
      p: { power }, glow: 0, close,
    });
  }

  // Stagger the wrap in empty space, not over the lamps. Each bat dives through a different pane.
  const total = Math.max(2, Math.round(count * Math.sqrt(fx.intensity) * (calm ? 0.67 : 1)));
  const reach = spacing + 1.45;
  for (let i = 0; i < total; i++) {
    const start = (i + 0.28 * fx.rand.next()) / total;
    const jitter = TAU * fx.rand.next();
    const lane = (i % 3 - 1) * 0.72 + 0.18 * (fx.rand.next() - 0.5);
    const half = wingspan * (0.39 + 0.2 * fx.rand.next());
    const travel = (u: number): number => (u + start) % 1;
    const xAt = (u: number): number => calm ? (start - 0.43) * spacing * 2.9 + 0.18 * Math.sin(TAU * u + jitter)
      : reach * (2 * travel(u) - 1);
    const flap = (u: number): number => calm ? 0.3 + 0.15 * Math.sin(TAU * u + jitter)
      : Math.sin(TAU * (Math.round(beat) + i % 3) * u + jitter + 0.6 * Math.sin(TAU * u));
    const yAt = (u: number): number => 0.47 + lane - 0.15 * xAt(u)
      + swoop * (calm ? 0.16 : 1) * Math.sin(2 * TAU * u + jitter) - 0.07 * flap(u);
    fx.shape(streetBat, {
      name: 'bats', pos: u => [xAt(u), yAt(u)],
      size: u => half * (calm ? 1 : Math.min(1, 7 * Math.min(travel(u), 1 - travel(u)))),
      rot: u => -0.15 + (calm ? 0.06 : 0.32) * Math.cos(2 * TAU * u + jitter),
      color: 'secondary', color2: fx.recoloured('bats', true) ? 'primary' : 'accent', glow: 0,
      p: { beat: flap, rim: u => 0.34 + 0.54 * Math.exp(-2 * (Math.abs(xAt(u)) - spacing) ** 2) }, close,
    });
  }
  fx.sound('rain', { loop: true, volume: 0.045, pitch: 1.55 });
}

export default defineEffect({
  id: 'ambient.streetlight-bats', title: 'Bats crossing flickering streetlights', category: 'ambient',
  use: 'Place between two streetlamps on a dark road for a stream of bats sweeping across their faltering amber light.',
  find: {
    en: ['bats crossing flickering amber streetlights', 'bat silhouettes flying past lampposts', 'night street bat flock', 'bats swooping through pools of light'],
    zh: ['蝙蝠飞过闪烁的琥珀色路灯', '路灯下掠过的蝙蝠剪影', '夜街蝙蝠群'],
  },
  events: ['ambient.dust'], timing: 'loop', duration: 4, release: 0.6,
  extent: 2.92, extentMax: 3.6, kind: 'flock', objects: ['streetlamps'],
  params: {
    count: { default: 7, min: 3, max: 11, about: 'Number of bats spread along the crossing.' },
    wingspan: { default: 1.41, min: 0.91, max: 1.75, about: 'Typical tip to tip span in units.' },
    swoop: { default: 0.34, min: 0.09, max: 0.64, about: 'Vertical excursion as the bats dip through the light.' },
    beat: { default: 11, min: 6, max: 15, about: 'Wingbeats of the slowest bat per crossing.' },
    spacing: { default: 1.17, min: 0.87, max: 1.56, about: 'Distance from the centre to each streetlamp.' },
    radius: { default: 1.62, min: 1.15, max: 1.96, about: 'Reach of the mist lit by each lamp.' },
    flicker: { default: 0.84, min: 0.18, max: 1, about: 'Depth of each double dip in lamp brightness.' },
    spread: { default: 0.52, min: 0.21, max: 0.72, about: 'How far the light fans out below the glass.' },
  },
  variants: {
    swarm: { about: 'Small bats race in a dense stream across the road.', params: { count: 11, wingspan: 0.94, swoop: 0.56 }, speed: 1.22 },
    sentries: { about: 'Three large bats glide low past widely spaced lanterns.', params: { count: 3, wingspan: 1.71, spacing: 1.54, beat: 6, swoop: 0.14 }, speed: 0.76 },
    coldFog: { about: 'Cool light spreads through fog over a narrow street.', colors: ['#78d8ff', '#312866', '#b4fbff'], params: { radius: 1.94, spread: 0.7, spacing: 0.94, flicker: 0.34 } },
  },
  build, reduced: build,
});
