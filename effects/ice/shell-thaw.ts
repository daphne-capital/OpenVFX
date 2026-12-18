import { defineEffect, fall, keys } from '../../core/index.ts';
import { thawSurface } from '../../shapes/shell-thaw.ts';

export default defineEffect({
  id: 'ice.shell-thaw',
  title: 'Ice melting on a shell',
  category: 'ice',
  kind: 'creep',
  objects: ['shell'],
  use: 'Center on a frozen shell as its snowy crust recedes and meltwater drips off the ridges.',
  find: {
    en: ['melting white ice on shell', 'scallop shell thaw', 'frost dripping from seashell', 'ice cap dissolves'],
    zh: ['贝壳上的白冰融化', '扇贝解冻', '霜化成水滴'],
  },
  events: ['water.splash'],
  timing: 'once',
  duration: 2.1,
  extent: 1.88,
  extentMax: 2.45,
  elemental: true,
  params: {
    radius: { default: 1.62, min: 1.16, max: 2.1, about: 'Overall size of the shell beneath the ice.' },
    drum: { default: 0, min: 0, max: 1, about: 'Use a scallop at 0 or a drum shell above half.' },
    ribs: { default: 9, min: 5, max: 13, about: 'Number of flutes on the fan or spacing of the drum lugs.' },
    depth: { default: .26, min: .11, max: .44, about: 'How far the ice covers the front at first.' },
    icicle: { default: .32, min: .12, max: .48, about: 'Length of the points on the melting edge.' },
    thaw: { default: 1.43, min: 1, max: 1.59, about: 'Seconds until the last ice melts.' },
    drops: { default: 16, min: 7, max: 32, about: 'Number of meltwater beads shed by the ice.' },
    bead: { default: .101, min: .062, max: .137, about: 'Width of individual drops.' },
  },
  variants: {
    drumShell: {
      about: 'White frost runs down a copper drum shell between the tuning lugs.',
      params: { drum: 1, depth: .13, icicle: .45, drops: 27 },
      colors: ['#84dfff', '#286aba', '#c6f6ff', '#ffffff'],
      parts: { shell: { colors: ['#df7e43', '#482332', '#ffd99b'] } },
    },
    pearl: {
      about: 'Thin pearl frost clears quickly from a small pink scallop.',
      params: { depth: .11, thaw: 1.05, radius: 1.22, icicle: .17, ribs: 7 },
      colors: ['#ffd7b0', '#993a6b', '#ff8094', '#fffcec'],
    },
    glacier: {
      about: 'A thick blue ice jacket sheds large drops in a slow thaw.',
      params: { depth: .4, bead: .11, radius: 1.95, thaw: 1.58, ribs: 13 },
      colors: ['#36c9d4', '#122362', '#86ffeb', '#f1ffff'],
      speed: .76,
    },
    steadyDrip: {
      about: 'Water drops fall one by one from the pointed edge of melting ice.',
      params: { radius: 1.48, depth: .31, icicle: .46, thaw: 1.59, drops: 7, bead: .133 },
      colors: ['#48bdff', '#1c659e', '#89ecff', '#dcfaff'],
      parts: { shell: { off: true }, drops: { size: 1.5, colors: ['#169bef', '#286bb4', '#42c5ff', '#6fdcff'] } },
      glow: 0,
      speed: .56,
    },
  },
  build(fx) {
    const { radius, ribs, drum, depth, thaw, icicle, drops, bead } = fx.p;
    const k = Math.sqrt(fx.intensity);
    const scale = radius * k;
    const phase = fx.rand.range(-.1,.1);
    const line = (u: number) => -depth + (depth + 1.04) * u * u;
    const length = (u: number) => icicle * (1 - u * u);
    const surface = { drum, ribs, phase };
    fx.shape(thawSurface, {
      name: 'shell', dur: 2.02, glow: 0,
      size: keys([0, scale], [.8, scale], [.92, .37 * scale], [1, 0]),
      color: 'primary', color2: 'secondary', color3: 'accent', p: surface,
    });
    fx.shape(thawSurface, {
      name: 'frost', dur: thaw, size: scale, glow: 0,
      color: fx.recoloured('frost', true) ? 'primary' : 'core', color2: 'primary', color3: 'secondary',
      p: { ...surface, frost: 1, line, icicle: length },
    });
    for (let i = 0; i < 7; i++) {
      const u = .09 + .108*i;
      const x = [0,-.29,.29,-.29,0,.29,0][i]!;
      const y = line(u) + .09*Math.sin(12*x + 3*line(u)) + .036*Math.sin(32*x)
        - length(u)*(.72+.28*Math.cos(9*x));
      fx.sprites({
        name: 'drops', at: u * thaw, emit: .083,
        from: { shape: 'point', at: [(x-phase)*scale, y*scale] },
        sprite: 'mote', count: drops * fx.intensity / 7,
        size: [bead*k*.78, bead*k*1.3], aspect: [1.22,1.76], rot: 'velocity',
        life: [.27,.4], gravity: 10*k, speed: [.05,.45], sizeOver: fall(.53),
        color: ['core','primary','accent'], glow: .21,
      });
    }
    fx.sound('sparkle', { volume: .22, pitch: 1.25 });
    fx.sound('pop', { at: .32*thaw, pitch: 1.68, volume: .26 });
    fx.sound('pop', { at: .73*thaw, pitch: 1.3, volume: .19 });
  },
});
