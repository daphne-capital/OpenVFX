import { defineEffect, ease, keys } from '../../core/index.ts';
import { asphaltCourse } from '../../shapes/earth-asphalt-slide.ts';

type Controls = 'width' | 'run' | 'slideTime' | 'shear' | 'fracture' | 'paint' | 'count' | 'grit';

export default defineEffect({
  id: 'earth.asphalt-slide', category: 'earth', title: 'Black asphalt sliding down',
  use: 'Place midway down a failing road where the blacktop splits across the lane and slides downhill in slabs.',
  find: {
    en: ['black asphalt sliding down', 'road surface slipping downhill', 'broken tarmac landslide', 'pavement sliding apart', 'road collapse'],
    zh: ['黑色沥青向下滑落', '柏油路面滑坡', '道路塌方', '路面断裂下滑', '沥青碎块滑落'],
  },
  events: ['hit.heavy'], kind: 'debris', objects: [], timing: 'once', duration: 1.8,
  extent: 2.24, extentMax: 2.84,
  params: {
    width: { default: 1.52, min: 1.04, max: 1.98, about: 'Half span of the slipping roadway including its broken shoulders.' },
    run: { default: 1.94, min: 1.14, max: 2.46, about: 'Downhill travel of the leading slab in units.' },
    slideTime: { default: 1.08, min: 0.78, max: 1.22, about: 'Seconds for each course to slip and break away.' },
    shear: { default: 0.25, min: 0.06, max: 0.44, about: 'Sideways slip and twist between neighbouring slabs.' },
    fracture: { default: 1, min: 0.46, max: 1.27, about: 'Depth of the jagged breaks crossing the road.' },
    paint: { default: 0.047, min: 0.026, max: 0.076, about: 'Width of each painted stripe relative to the road half span.' },
    count: { default: 45, min: 21, max: 78, about: 'Number of loose chips shaken from the broken edges.' },
    grit: { default: 0.082, min: 0.052, max: 0.124, about: 'Largest chip radius and coarseness of the embedded aggregate.' },
  },
  variants: {
    subsidence: { about: 'A broad lane settles a short way with barely a twist and only a few chips.',
      params: { width: 1.96, run: 1.18, shear: 0.07, count: 24, slideTime: 1.2 }, speed: 0.8 },
    washout: { about: 'A narrow mountain road breaks sharply and scatters coarse stones down a long slope.',
      params: { width: 1.12, run: 2.4, shear: 0.43, fracture: 1.22, count: 72, grit: 0.114 }, speed: 1.22 },
    concrete: { about: 'Pale concrete panels with broad safety stripes slide apart on shallow seams.',
      colors: ['#969ca6', '#484c59', '#ffbd3c'], params: { paint: 0.073, fracture: 0.48, shear: 0.15, grit: 0.06 } },
  },
  build(fx) {
    const { width, run, slideTime, shear, fracture, paint, count, grit } = fx.p as Record<Controls, number>;
    const k = Math.sqrt(fx.intensity);
    const motion = fx.reduced ? 0.38 : 1;
    const fall = run * motion * fx.look.gravity;
    const direction = fx.rand.next() < 0.5 ? -1 : 1;
    const show = keys([0, 0.92], [0.09, 1], [0.71, 1], [0.84, 0.78], [0.965, 0]);
    const recolour = fx.recoloured('asphalt');
    for (let i = 0; i < 3; i++) {
      const y = 0.25 * motion + i * 0.627 - 0.627 * (1 - motion);
      const start = 0.055 + i * 0.175;
      const side = i === 1 ? -direction : direction;
      const drift = shear * side * motion * (0.58 + 0.42 * fx.rand.next());
      const slip = (u: number) => ease.inOut(Math.max(0, (u * (start + slideTime) - start) / slideTime));
      const distance = fall * (1 - i * 0.082);
      fx.shape(asphaltCourse, {
        name: 'asphalt', dur: start + slideTime, glow: 0,
        color: 'primary', color2: 'secondary', color3: recolour ? 'accent' : 'gold',
        pos: u => [k * drift * slip(u), k * (y - distance * slip(u))],
        rot: u => drift * 0.66 * slip(u),
        size: [u => width * k * show(u), u => 0.56 * k * show(u)],
        p: { row: i, fracture, paint, tint: recolour ? 1 : 0, grit: grit / 0.082 },
      });
      // Two releases per seam: grit from the initial break, then stone scuffed off under load.
      for (let pass = 0; pass < 2; pass++) {
        const name = pass ? 'chips' : 'gravel';
        const tinted = fx.recoloured(name);
        const t = pass ? 0.49 : 0.12;
        const x = k * (drift * ease.inOut(t) + (pass ? side * width * 0.8 : 0));
        const span = width * k * (pass ? 0.11 : 0.84);
        const h = k * (y - distance * ease.inOut(t) - (pass ? 0.1 : 0.31));
        const radius = grit * k * (pass ? 1.33 : 0.95) / Math.sqrt(fx.look.chunk);
        fx.sprites({
          name, at: start + t * slideTime, emit: 0.12, count: count * fx.intensity / 6,
          from: { shape: 'line', from: [x - span, h], to: [x + span, h] },
          sprite: pass ? 'shard' : 'square', life: [0.36, 0.56], speed: [0.28 * k, 1.16 * k],
          dir: side > 0 ? 0 : Math.PI, spread: 2.6,
          gravity: 8.5 * k * motion, rot: [-2, 2], spin: [-5, 5], drag: 0.65,
          size: [radius * 0.54, radius], sizeOver: keys([0, 0.5], [0.12, 1], [0.6, 0.85], [1, 0]),
          color: pass ? 'secondary' : 'accent', glow: 0,
          each(p) {
            if (tinted) return;
            const grey = Math.max(...p.rgb) * (0.29 + p.r[0] * 0.62);
            p.rgb[0] = p.rgb[1] = p.rgb[2] = grey;
          },
        });
      }
    }
    fx.sound('hit', { at: 0.055, volume: 0.54 });
    fx.sound('whoosh', { at: 0.28, volume: 0.34 });
    fx.feel({ shake: 0.11 });
  },
});
