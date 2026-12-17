import { defineEffect, fade, keys, TAU } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { fireSilk, splitQuill } from '../../shapes/feather-ribbons.ts';

type Params = 'count' | 'spread' | 'breadth' | 'length' | 'width' | 'curl' | 'embers';

function fan(fx: Fx<Params>, calm: boolean) {
  const p = fx.p;
  const n = Math.round(p.count);
  const k = Math.sqrt(fx.intensity);
  const start = TAU * fx.rand.next();
  for (let i = 0; i < n; i++) {
    const side = 2 * i / (n - 1) - 1;
    const angle = p.spread * side;
    const phase = start + 2.4 * i;
    const h = k * (1.02 - 0.23 * side ** 2);
    const x = (0.24 + Math.max(0, n - 3) * 0.09) * k * side;
    const dx = h * Math.sin(angle);
    const dy = h * Math.cos(angle);
    const rootX = x + 1.59 * dx;
    const rootY = 1.59 * dy;
    const length = k * p.length * (1 - 0.18 * Math.abs(side));
    fx.shape(fireSilk, {
      name: 'ribbons', pos: [rootX, rootY + 0.9 * length],
      size: [0.955 * length / Math.max(1, Math.sqrt(n / 3)), 1.24 * length],
      color: 'primary', color2: 'secondary', color3: 'accent', glow: 0.64,
      p: {
        phase: u => phase + TAU * (calm ? 1 : 3) * u,
        curl: p.curl * (calm ? 0.38 : 1), width: p.width, lean: side * 0.28,
        pulse: calm ? 0.25 : 1, reach: 1,
      },
      close: {
        p: { reach: keys([0, 1], [0.42, 0]), width: keys([0, 1], [0.42, 0.3]),
          curl: keys([0, 1], [0.4, 0]), lean: keys([0, 1], [0.4, 0]) },
        size: keys([0.42, 1], [0.5, 0]),
      },
    });
    fx.shape(splitQuill, {
      name: 'feathers', pos: [x + 0.95 * dx, 0.95 * dy], rot: -angle,
      size: [0.39 * k, h], color: 'primary', color2: 'secondary',
      color3: 'accent', glow: 0.08, p: { bend: -0.17 * side, breadth: p.breadth },
      close: { size: keys([0, 1], [0.4, 0.97], [0.84, 0]) },
    });
    fx.sprites({
      name: 'embers', sprite: 'spark', rate: p.embers * fx.intensity, life: [0.32, 0.5],
      from: { shape: 'disc', r: 0.18 * k, at: [rootX, rootY + length * 0.4] },
      gravity: calm ? -2.1 : -4.6, speed: [0.36, calm ? 0.66 : 1.65],
      dir: Math.PI / 2 - angle * 0.42, spread: 1.85,
      size: [0.045, 0.078], aspect: [1.3, 2.8], sizeOver: fade(0.15, 0.54),
      color: ['core', 'accent', 'primary'], glow: 0.85,
      close: { size: keys([0, 1], [0.42, 0]) },
    });
  }
  fx.sound('whoosh', { loop: true, volume: 0.29, pitch: 1.26 });
  fx.sound('sparkle', { when: 'stop', volume: 0.23, pitch: 0.86 });
}

export default defineEffect({
  id: 'fire.feather-ribbons',
  title: 'Feather fire ribbons',
  category: 'fire',
  use: 'Place the quill ends on a crest or wing to send curling fire ribbons up from each feather.',
  find: {
    en: ['blue fire ribbons off feathers', 'flaming feather fan', 'burning wing plumage', 'phoenix crest'],
    zh: ['羽毛蓝色火焰飘带', '火羽', '燃烧的翅膀', '凤凰尾羽'],
  },
  events: ['fire.burn'],
  timing: 'loop',
  duration: 2,
  release: 0.58,
  extent: 2.04,
  extentMax: 2.6,
  center: [0, 1.74],
  kind: 'flame',
  objects: ['feathers'],
  elemental: true,
  params: {
    count: { default: 3, min: 2, max: 5, about: 'Number of feathers and matching fire ribbons.' },
    spread: { default: 0.62, min: 0.4, max: 0.95, about: 'Angle in radians from the upright to each outer quill.' },
    breadth: { default: 1, min: 0.7, max: 1.16, about: 'Width of the feather vanes around each shaft.' },
    length: { default: 1.04, min: 0.62, max: 1.36, about: 'Half the length of the central flame in units.' },
    width: { default: 1, min: 0.62, max: 1.42, about: 'Thickness of the flame and its fork.' },
    curl: { default: 1, min: 0.36, max: 1.36, about: 'How far the burning tips curl from side to side.' },
    embers: { default: 10, min: 0, max: 24, about: 'Sparks per second per plume, 0 for none.' },
  },
  variants: {
    blueFire: {
      about: 'Cobalt ribbons with ice-blue cores stream from a crest of three feathers.',
      colors: ['#127aff', '#2020ad', '#58eaff', '#d5faff'], params: { length: 1.27, curl: 1.16 },
    },
    sunbird: {
      about: 'Five golden plumes spread wide under a shower of hot sparks.',
      colors: ['#ff8620', '#b82217', '#ffe758'], params: { count: 5, spread: 0.94, length: 0.78, embers: 21 },
    },
    ghost: {
      about: 'Twin green wisps burn slowly on a narrow pair of plumes.',
      colors: ['#46edb0', '#056572', '#c9fb92'], params: { count: 2, spread: 0.42, width: 0.68, embers: 0 }, speed: 0.66,
    },
  },
  build(fx) { fan(fx, false); },
  reduced(fx) { fan(fx, true); },
});
