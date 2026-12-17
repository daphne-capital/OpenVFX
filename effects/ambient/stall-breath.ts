import { bump, defineEffect, fade, keys, type Fx } from '../../core/index.ts';
import { disc, glow } from '../../shapes/basic.ts';
import { stallHorse } from '../../shapes/stall-breath.ts';

type Controls = 'count' | 'reach' | 'billow' | 'rise' | 'gap' | 'radius' | 'frost';

function breathe(fx: Fx<Controls>, quiet: boolean) {
  const p = fx.p;
  const flat = fx.look.solid > 0;
  const weight = Math.sqrt(fx.intensity);
  const breath = quiet ? 0.68 : 1;
  const second = 0.24 + p.gap;
  const pulse = (t: number) => Math.max(0, 1 - Math.abs(t - 0.32) * 2.8);
  fx.shape(stallHorse, {
    name: 'stall', pos: [-1.35, 0], size: 1.8, dur: fx.duration,
    color: 'primary', color2: 'secondary', color3: 'accent', glow: 0,
    alpha: keys([0, 0], [.053, 1], [.81, 1], [.96, 0], [1, 0]),
    p: { flare: u => pulse(u * fx.duration - .24) + pulse(u * fx.duration - second) },
  });

  for (const at of [.24, second]) {
    const short = at === second;
    const scale = short ? .79 : 1;
    const force = breath * scale * p.reach;
    const radius = p.radius * scale * weight;
    const swell = bump(.36);
    fx.shape(flat ? disc : glow, {
      name: 'aura', at, dur: 1.46, pos: [.28, .04],
      size: radius * (flat ? .52 : 1.4), color: 'secondary', color2: 'primary',
      alpha: u => (flat ? 1 : .73) * swell(u) ** 2,
      p: flat ? { hole: -.1, radius: .67 } : { power: 1.75 },
    });
    fx.shape(disc, {
      name: 'pulse', at, dur: 1.1, pos: [.28, .04],
      size: u => radius * .49 * swell(u), color: 'accent', color2: 'core',
      alpha: fade(.12, .43), p: { hole: -.24, radius: .51, bloom: 0 }, glow: .63,
    });
    fx.light({ name: 'pulse', at, dur: 1.46, pos: [.28, .04], radius: radius * 2.1,
      color: 'primary', intensity: u => swell(u) * weight });

    // The first rush spreads and slows, leaving a finer trailing puff in the cold air.
    for (const trailing of [false, true]) {
      const size = p.billow * scale * weight * (trailing ? .77 : 1) * (flat ? 1 : 1.38);
      const v = force * (trailing ? 2.4 : 3.7);
      fx.sprites({
        name: trailing ? 'wisps' : 'breath', at: at + (trailing ? .18 : 0),
        sprite: 'puff', count: p.count * fx.intensity * (trailing ? .53 : 1), emit: .34,
        dir: -.08, spread: trailing ? .48 : .32, speed: [.57*v, v], drag: 1.42,
        gravity: -p.rise * breath, life: [1.02, 1.64],
        size: [.53*size, size], sizeOver: keys([0,.16],[.42,1],[.74,1.25],[1,flat ? .1 : 1.43]),
        alpha: flat ? 1 : .73, alphaOver: fade(.14, .55),
        color: trailing ? ['accent', 'core', 'primary'] : flat
          ? ['core', 'accent', 'accent', 'secondary']
          : ['core', 'primary', 'primary', 'secondary'], glow: .15,
      });
    }
    fx.sprites({
      name: 'ice', sprite: 'flare', count: p.frost * fx.intensity, emit: .42, at: at + .11,
      from: { shape: 'disc', r: .16 }, dir: 0, spread: 1.35, speed: [force, 2.6*force],
      drag: 1.3, gravity: -.55*p.rise*breath, life: [.69, 1.5],
      size: [.046, .115], sizeOver: bump(.54), alphaOver: fade(.21, .35),
      color: ['accent','core','primary'], glow: .72,
    });
    fx.sound('whoosh', { at, pitch: short ? .94 : .73, volume: short ? .18 : .28 });
  }
}

export default defineEffect({
  id: 'ambient.stall-breath',
  title: 'Cold breath in a barn',
  category: 'ambient',
  kind: 'vapour',
  objects: ['stall'],
  use: 'Place at a horse’s nostril for two pulses of frosty breath drifting right over a barn stall door.',
  find: {
    en: ['cold breath pulsing in barn', 'horse breathing', 'stable in winter', 'double snort', 'steaming muzzle', 'frosty exhalations'],
    zh: ['马厩里的白气', '马鼻息', '冬日呼气', '寒气', '呼出白雾'],
  },
  events: ['spawn', 'enemy.alert'],
  timing: 'once',
  duration: 4.2,
  extent: 3.35,
  extentMax: 4.4,
  params: {
    count: { default: 14, min: 6, max: 24, about: 'Number of billows in each exhalation.' },
    reach: { default: 1, min: .52, max: 1.32, about: 'Forward speed of the vapour and ice.' },
    billow: { default: .48, min: .27, max: .68, about: 'Radius of the largest puff before it disperses.' },
    rise: { default: 1.22, min: .35, max: 2.3, about: 'Buoyancy of the cloud as it leaves the muzzle.' },
    gap: { default: 1.22, min: .73, max: 1.49, about: 'Seconds between the first huff and the shorter second one.' },
    radius: { default: .86, min: .45, max: 1.8, about: 'Size of the light pulsing through the mist.' },
    frost: { default: 12, min: 4, max: 25, about: 'How many ice crystals catch the light each time.' },
  },
  variants: {
    coldLight: {
      about: 'An icy light pulses twice in the dark with a dusting of crystals.',
      colors: ['#77dfff', '#2958bb', '#cdffff'], params: { radius: 1.8, reach: .55, frost: 19 },
      parts: { stall: { off: true }, breath: { off: true }, wisps: { off: true } },
    },
    pony: {
      about: 'A chestnut pony gives two small, quick huffs.',
      speed: 1.22, params: { gap: .81, count: 8, reach: .65, billow: .31 },
      parts: { stall: { colors: ['#d97b45', '#643939', '#ffe6b0'] } },
    },
    snowstorm: {
      about: 'A long blue plume hangs in the air for a mount out in the snow.',
      colors: ['#96d5ff', '#4377bc', '#c3fbff'], parts: { stall: { off: true } },
      params: { reach: 1.28, billow: .65, count: 22, frost: 25, rise: 1.7 },
    },
  },
  build(fx) { breathe(fx, false); },
  reduced(fx) { breathe(fx, true); },
});
