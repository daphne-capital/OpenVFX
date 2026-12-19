import { clamp01, defineEffect, ease, keys } from '../../core/index.ts';
import { catchNet, knotDew, netMist, pendant } from '../../shapes/water-fog-net.ts';

export default defineEffect({
  id: 'water.fog-net',
  title: 'Fog collecting water on a net',
  category: 'water',
  use: 'Place at the centre of a fog collector when a bank of mist beads on the mesh and drips from the lower rope.',
  find: {
    en: ['fog collecting water on net', 'fog harvesting mesh', 'dew on a net', 'mist condensing into water droplets', 'fog catcher dripping'],
    zh: ['雾水收集网', '雾气在网上凝结成水珠', '集雾取水', '网绳滴水', '网上的露珠'],
  },
  events: ['water.splash'],
  timing: 'once', duration: 3.4, extent: 2.42, extentMax: 2.98,
  kind: 'liquid', objects: ['net'], elemental: true,
  params: {
    span: { default: 2.05, min: 1.62, max: 2.5, about: 'Half span of the collector including the rope ties.' },
    cells: { default: 4, min: 3, max: 6, about: 'Number of full diamond openings across the mesh.' },
    sag: { default: 0.16, min: 0.055, max: 0.26, about: 'Bend of the upper and lower ropes under the water load.' },
    thread: { default: 0.009, min: 0.006, max: 0.014, about: 'Thickness of the woven strands and border ropes.' },
    thickness: { default: 0.76, min: 0.48, max: 1, about: 'Depth of each passing bank of mist.' },
    crossing: { default: 1.6, min: 1.15, max: 1.95, about: 'Seconds for the wet front to cross the net.' },
    bead: { default: 0.057, min: 0.038, max: 0.07, about: 'Size of the water lenses growing at knots and along the hem.' },
    drips: { default: 5, min: 2, max: 8, about: 'Number of drops released from the lower cord.' },
  },
  variants: {
    seaFog: { about: 'A wide fine mesh catches a heavy roll of coastal fog and sheds many drops.',
      params: { span: 2.42, cells: 6, thread: 0.007, drips: 8, thickness: 1, crossing: 1.26 },
      colors: ['#5dcfe6', '#24608c', '#95c4ca', '#f6ffff'] },
    cobweb: { about: 'A small slack web holds large pearls of dew in a thin morning haze.',
      params: { span: 1.7, cells: 3, sag: 0.25, thread: 0.006, thickness: 0.49, bead: 0.07, drips: 2 }, speed: 0.77 },
    taut: { about: 'A taut coarse collector tied with amber cord catches a fast gust of mist.',
      params: { sag: 0.06, thread: 0.013, crossing: 1.15, bead: 0.046 }, speed: 1.2,
      parts: { net: { colors: ['#986144', '#dfa45c', '#ffeabb'] } } },
  },
  build(fx) {
    const { span, cells, sag, thread, thickness, crossing, bead, drips } = fx.p as Record<
      'span' | 'cells' | 'sag' | 'thread' | 'thickness' | 'crossing' | 'bead' | 'drips', number>;
    const k = Math.sqrt(fx.intensity);
    const w = span*k;
    const life = fx.duration;
    const seed = 14*fx.rand.next();
    const motion = fx.reduced ? 0.22 : 1;
    const frame = keys([0, 0.32], [0.08, 1], [0.81, 1], [0.91, 0.6], [0.97, 0]);
    const size = (u: number) => w*frame(u);
    const mesh = { cells: Math.round(cells), sag };
    const clearance = Math.min(1, Math.sqrt(4 / mesh.cells));
    for (let i = 0; i < 3; i++) {
      const phase = seed + i*2.3;
      const y = 0.22 - 0.195*i + 0.11*(fx.rand.next()-0.5);
      const breadth = i === 1 ? 0.91 : 0.69 + 0.12*fx.rand.next();
      const depth = i === 0 ? 0.47 : 0.31 + 0.1*fx.rand.next();
      const swell = keys([0, 0], [0.18, 0.95], [0.48, 1], [0.76, 0.84], [1, 0]);
      fx.shape(netMist, {
        name: 'fog', at: 0.13*i, dur: crossing + 0.56,
        pos: u => [w*0.49*(2*u-1)*motion, w*(y + 0.035*motion*Math.sin(phase + u*5))],
        size: [u => w*breadth*swell(u), u => w*depth*swell(u)],
        color: 'accent', color2: 'core', glow: 0,
        p: { seed: phase, drift: u => u*2.1*motion, thickness },
      });
    }
    fx.shape(catchNet, { name: 'net', dur: life, size, color: 'secondary', color2: 'accent', color3: 'primary',
      glow: 0, p: { ...mesh, thread: thread*clearance } });
    fx.shape(knotDew, {
      name: 'dew', dur: life, size, color: 'primary', color2: 'secondary', color3: 'core', glow: 0.12,
      p: { ...mesh, seed, front: u => -1.15 + 3.45*clamp01((life*u-0.12)/crossing),
        bead: u => bead*clearance*(1 - 0.48*ease.smooth(clamp01((u-0.62)/0.21))) },
    });

    // Each hanging lens grows on the hem. Only the freed water is subject to wind and gravity.
    const count = Math.max(2, Math.round(drips*k));
    const first = 0.49*crossing + 0.47;
    for (let i = 0; i < count; i++) {
      const x = 1.64*((i+0.2+0.6*fx.rand.next())/count-0.5);
      const px = 0.84*x*w;
      const py = -(0.445+sag*(1-x*x))*w;
      const r = w*bead*(0.94+0.45*fx.rand.next());
      const release = first + (2.48-first)*i/(count-1);
      const stretch = keys([0, 0], [0.5, 0.67], [0.88, 1], [1, 1.24]);
      fx.shape(pendant, {
        name: 'pearls', at: release-0.58, dur: 0.58,
        pos: u => [px, py-0.85*r*stretch(u)], size: [u => r*1.32*ease.out(u), u => r*1.46*stretch(u)],
        p: { neck: u => u*u }, color: 'primary', color2: 'accent', color3: 'core', glow: 0.08,
      });
      fx.sprites({
        name: 'drops', at: release, count: 1, sprite: 'drop', from: { shape: 'point', at: [px, py-1.2*r] },
        life: 0.49, gravity: 3.45*w*motion, size: 0.96*r, rot: -Math.PI/2, aspect: 1.26,
        sizeOver: keys([0, 1], [0.59, 0.95], [0.88, 0.43], [1, 0]), color: ['primary', 'core', 'primary'], glow: 0.15,
      });
    }
    fx.sound('rain', { volume: 0.15, pitch: 1.14 });
    fx.sound('pop', { at: first, volume: 0.12, pitch: 1.55 });
  },
});
