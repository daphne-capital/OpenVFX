import { defineEffect } from '../../core/index.ts';
import { tubeGlass, tubeRail, tubeSpill } from '../../shapes/overhead-tube-stutter.ts';

type Builder = Parameters<Parameters<typeof defineEffect>[0]['build']>[0];

function tubes(fx: Builder, calm: boolean) {
  const { length, gauge, drop, flare, hang, outage, stagger, depth } = fx.p as Record<
    'length' | 'gauge' | 'drop' | 'flare' | 'hang' | 'outage' | 'stagger' | 'depth', number
  >;
  const rows = Math.round(fx.p.count!);
  const span = Math.max(length + 0.65, drop - 0.32, 0.8 + rows * gauge * 1.48 + hang);
  const close = { size: (u: number) => Math.max(0, 1 - u * 1.45) ** 2 };
  const size = span * Math.sqrt(fx.intensity);
  const phase = fx.rand.range(0, 0.09);
  // The ballast fails twice in quick succession, catches, then misses a longer beat.
  // A second lamp holds charge a little longer. The long steady tail joins the next cycle.
  const tube = (row: number) => (u: number) => {
    const t = u * 3 - phase - stagger * row;
    if (calm) return 0.81 + 0.09 * Math.cos(t * Math.PI * 2 / 3);
    const dip = (at: number, width: number) => {
      const age = t - at;
      return Math.max(0, Math.min(1, age / 0.035, (width + 0.085 - age) / 0.085));
    };
    return 1 - depth * Math.max(dip(0.21, outage * 0.55), dip(0.64, outage), dip(1.68, outage * 1.65));
  };
  const first = tube(0), second = tube(1), third = tube(2);
  const power = (u: number) => (first(u) + (rows > 1 ? second(u) : 0) + (rows > 2 ? third(u) : 0)) / rows;
  const light = { span, length, drop, flare, power };
  const glass = { span, length, rows, gauge, first, second, third };
  fx.shape(tubeSpill, {
    name: 'downlight', size, close, color: 'primary', color2: 'secondary', color3: 'accent', glow: 0.58, p: light,
  });
  fx.shape(tubeSpill, {
    name: 'bloom', size, close, color: 'accent', color3: 'primary', glow: 0.74, p: { ...light, haloOnly: 1 },
  });
  fx.shape(tubeRail, {
    name: 'fixture', size, close, color: 'primary', color2: 'secondary', color3: 'accent',
    p: { span, length, rows, gauge, hang },
  });
  fx.shape(tubeGlass, {
    name: 'tubes', size, close, color: 'primary', color2: 'secondary', color3: 'core', p: glass,
  });
  fx.shape(tubeGlass, {
    name: 'electrodes', size, close, color: 'accent', color2: 'secondary', color3: 'core',
    p: { ...glass, starter: 1 },
  });
  fx.sound('hum' as Parameters<typeof fx.sound>[0], { loop: true, volume: 0.16, pitch: 0.78 });
}

export default defineEffect({
  id: 'light.overhead-tube-stutter',
  title: 'Stuttering overhead tube lights',
  category: 'light',
  use: 'Place at the centre of a failing ceiling light and its pool of light in a corridor or workshop.',
  find: {
    en: ['overhead tube lights stuttering', 'flickering fluorescent fixture', 'failing ceiling light', 'fluorescent starter flicker'],
    zh: ['头顶灯管断续闪烁', '日光灯接触不良', '荧光灯频闪', '走廊顶灯忽明忽暗'],
  },
  events: [],
  timing: 'loop', duration: 3, release: 0.36,
  extent: 2.1, extentMax: 2.65,
  kind: 'lamprow', objects: ['fixture'],
  params: {
    count: { default: 2, min: 1, max: 3, about: 'Number of independently starting tubes in the reflector.' },
    length: { default: 1.42, min: 0.88, max: 1.85, about: 'Half the length of the fluorescent glass.' },
    gauge: { default: 0.068, min: 0.05, max: 0.105, about: 'Radius of the glass and spacing of the sockets.' },
    hang: { default: 0.56, min: 0.22, max: 0.95, about: 'Length of the two ceiling hangers.' },
    drop: { default: 1.98, min: 1.32, max: 2.68, about: 'Distance from the tubes to the light pool below.' },
    flare: { default: 0.34, min: 0.12, max: 0.62, about: 'Extra width of the light at the floor.' },
    outage: { default: 0.23, min: 0.13, max: 0.32, about: 'Time in seconds the ballast loses power on the second dip.' },
    stagger: { default: 0.085, min: 0.015, max: 0.16, about: 'Delay in seconds between neighbouring tubes going dark.' },
    depth: { default: 0.95, min: 0.42, max: 1, about: 'Fraction of the light lost when the starter cuts out.' },
  },
  variants: {
    whiteHallway: {
      about: 'A lone cool white tube sputters over a narrow hallway.',
      colors: { primary: '#dceafa', secondary: '#435768', accent: '#91aec0', core: '#ffffff' },
      params: { count: 1, gauge: 0.095, hang: 0.23, drop: 2.36, flare: 0.18, depth: 1 },
    },
    workshop: {
      about: 'Three wide amber tubes hang low and falter in sequence over a workbench.',
      colors: ['#ffb344', '#713438', '#ff814a', '#fff4bc'],
      params: { count: 3, length: 1.72, hang: 0.87, drop: 1.42, stagger: 0.145, flare: 0.55 },
    },
    brownout: {
      about: 'A short green emergency fixture struggles through long power cuts.',
      colors: ['#62ffaa', '#17434b', '#c1ec52', '#e7fff0'],
      speed: 0.72, params: { length: 0.96, gauge: 0.084, outage: 0.32, stagger: 0.02, drop: 2.42 },
    },
  },
  build(fx) { tubes(fx, false); },
  reduced(fx) { tubes(fx, true); },
});
