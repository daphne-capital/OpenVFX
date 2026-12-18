import { defineEffect, keys, fall, ease, ramp } from '../../core/index.ts';
import { flutedTin } from '../../shapes/fluted-tin.ts';
import { ring } from '../../shapes/basic.ts';

export default defineEffect({
  id: 'impact.tin-roof-plumes',
  title: 'Falling plumes on a tin roof',
  category: 'impact',
  use: 'Place at the centre of a corrugated roof for a short shower of dusty plumes that slap the metal and fan out.',
  find: {
    en: ['falling plumes hitting tin roof', 'puffs raining down on sheet metal', 'dust splats on corrugated iron', 'rooftop patter'],
    zh: ['烟团落在铁皮屋顶', '波纹铁皮屋顶撞击', '屋顶尘雾飞溅', '成团落灰'],
  },
  events: ['hit.light'],
  timing: 'once', duration: 1.65,
  extent: 2.84, extentMax: 3.29, center: [0, 0.84],
  kind: 'vapour', objects: ['roof'],
  params: {
    count: { default: 4, min: 2, max: 7, about: 'How many separate plumes hit the sheet.' },
    height: { default: 2.17, min: 1.1, max: 2.75, about: 'Distance each head drops before it breaks.' },
    fallTime: { default: 0.48, min: 0.32, max: 0.62, about: 'Seconds from the first tuft to contact.' },
    radius: { default: 0.185, min: 0.12, max: 0.245, about: 'Thickness of the downy heads and their trailing clouds.' },
    fan: { default: 2.5, min: 1.3, max: 3.6, about: 'Sideways speed of dust kicked up along the ridges.' },
    span: { default: 2, min: 1.45, max: 2.45, about: 'Size of the metal sheet and spacing of the impacts.' },
    ribs: { default: 11, min: 6, max: 16, about: 'Number of pressed channels across the sheet.' },
    depth: { default: 0.38, min: 0.24, max: 0.53, about: 'How far the sheet slopes down towards its front lip.' },
  },
  variants: {
    powder: { about: 'A soft pair of broad, slow snow plumes settles on the ridges.', colors: ['#c1edf9', '#587da9', '#f5ffff'], params: { count: 2, fallTime: 0.62, radius: 0.24, fan: 1.4 } },
    cinders: { about: 'A rapid barrage of hot ash scatters across a dark, tightly ribbed roof.', colors: ['#fb7430', '#562943', '#ffcf76'], params: { count: 7, ribs: 16, radius: 0.135, fan: 3.5, fallTime: 0.36 } },
    awning: { about: 'Three low clumps land on a small, steeply pitched awning.', params: { span: 1.5, depth: 0.52, height: 1.2, ribs: 6, count: 3 }, speed: 0.85 },
  },
  build(fx) {
    const { count, height, fallTime, radius, fan, span, ribs, depth } = fx.p;
    const n = Math.round(count);
    const k = Math.sqrt(fx.intensity);
    const r = radius * k * (1 + 0.36 * fx.look.edge) / Math.sqrt(fx.look.chunk);
    const life = 1.6;
    const gap = 0.54 / (n - 1);
    const hits = Array.from({ length: n }, (_, i) => fallTime + gap * i);
    fx.shape(flutedTin, {
      name: 'roof', dur: life, color: 'primary', color2: 'secondary', color3: 'accent', glow: 0,
      size: u => span * Math.min(1, ease.outCubic(Math.min(1, u * 11)), ease.outCubic(Math.min(1, (1 - u) * 5))),
      p: {
        ribs: Math.round(ribs), depth,
        flex: u => {
          let bend = 0;
          for (const hit of hits) {
            const t = u * life - hit;
            if (t >= 0) bend += Math.sin(t * 44) * Math.exp(-16 * t);
          }
          return bend * 0.045 * k;
        },
      },
    });
    for (let i = 0; i < n; i++) {
      const at = hits[i]!;
      const lane = i % 2 === 0 ? i / 2 : n - 1 - (i - 1) / 2;
      const x = (lane / (n - 1) - 0.5) * span * 0.98;
      const y = -depth * span * (i % 3) * 0.11;
      const h = height * (0.86 + 0.14 * Math.cos(i * 2.4));
      // A loose tail of slower tufts stretches out behind the falling head.
      for (let j = 0; j < 3; j++) {
        const delay = j * 0.072;
        const flight = fallTime - delay * 0.38;
        const drop = h - j * 0.035;
        fx.sprites({
          name: 'plumes', at: at - fallTime + delay, sprite: 'puff', count: (j === 0 ? 3 : 2) * fx.intensity,
          from: { shape: 'point', at: [x + Math.sin(i * 3 + j * 1.8) * j * 0.034, y + drop] },
          gravity: 2 * drop / (flight * flight), speed: [0.03, 0.19], life: flight,
          size: [r * (0.98 - j * 0.24), r * (1.32 - j * 0.27)], aspect: [1, 1.4],
          sizeOver: keys([0, 0], [0.22, 0.84], [0.82, 1], [0.96, 0.88], [1, 0]),
          color: j === 0 ? 'primary' : j === 1 ? 'accent' : 'secondary', glow: 0.12,
        });
      }
      fx.shape(ring, {
        name: 'dents', at: at - 0.02, dur: 0.26, pos: [x, y], size: radius * 3.2 * k,
        color: 'accent', color2: 'core', glow: 0.38, alpha: fall(0.4),
        p: { radius: ramp(0.14, 0.88, ease.outCubic), width: ramp(0.22, 0.015, ease.out) },
      });
      for (const side of [-1, 1]) {
        fx.sprites({
          name: 'billows', at: at - 0.018, from: { shape: 'point', at: [x, y] }, sprite: 'puff', count: 5 * fx.intensity,
          dir: side === 1 ? 0.64 : Math.PI - 0.64, spread: 0.78, speed: [0.65 * fan, fan * 1.18], gravity: 2.8,
          drag: 1.8, life: [0.26, 0.42], size: [r * 0.65, r * 1.22],
          sizeOver: keys([0, 0.35], [0.26, 1.15], [0.6, 0.92], [1, 0]),
          color: ['accent', 'primary', 'secondary'], alphaOver: fall(0.34), glow: 0.12,
        });
      }
      fx.sprites({
        name: 'flecks', at, from: { shape: 'point', at: [x, y] }, sprite: 'spark', count: 8 * fx.intensity, life: [0.14, 0.32],
        dir: Math.PI / 2, spread: 2.65, speed: [fan * 0.75, fan * 1.45], gravity: 12, drag: 1.4,
        size: [r * 0.24, r * 0.39], aspect: [1.4, 2.8], sizeOver: fall(0.22), color: ['core', 'accent'], glow: 0.6,
      });
      fx.sound('hit', { at });
    }
  },
});
