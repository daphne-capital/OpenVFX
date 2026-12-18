import { defineEffect, fade, keys, TAU } from '../../core/index.ts';
import { crispyRice, riceDish } from '../../shapes/steaming-crispy-rice.ts';

export default defineEffect({
  id: 'ambient.steaming-crispy-rice',
  title: 'Steaming crispy rice',
  category: 'ambient',
  use: 'Mark a hot rice order ready for collection at the serving counter and stop when it is picked up.',
  find: {
    en: ['steaming crispy rice', 'hot toasted rice crust', 'sizzling rice cake', 'steam over a rice bowl', 'scorched rice'],
    zh: ['热气腾腾的锅巴', '香脆锅巴饭', '刚出锅的米饭', '饭碗冒热气', '焦香米饼'],
  },
  events: ['objective'],
  timing: 'loop',
  duration: 2,
  release: 0.55,
  extent: 1.73,
  extentMax: 2.24,
  center: [0, 0.38],
  kind: 'vapour',
  objects: ['dish', 'rice'],
  params: {
    radius: { default: 1.35, min: 0.95, max: 1.62, about: 'Half-width of the serving and spacing of the steam vents.' },
    thickness: { default: 1, min: 0.74, max: 1.24, about: 'Height of the pressed rice above the dish.' },
    grain: { default: 1, min: 0.7, max: 1.45, about: 'Size of the individual toasted grains.' },
    toast: { default: 0.55, min: 0.12, max: 0.98, about: 'How much of the pale rice has browned into a crust.' },
    count: { default: 3, min: 2, max: 5, about: 'Number of steam curls spread across the rice.' },
    height: { default: 1.37, min: 0.8, max: 1.72, about: 'How high each plume unfurls above the rice.' },
    curl: { default: 0.13, min: 0.045, max: 0.24, about: 'Sideways bend of the rising steam.' },
    width: { default: 0.115, min: 0.07, max: 0.18, about: 'Thickness of each steam ribbon.' },
    rate: { default: 8, min: 4, max: 18, about: 'Little puffs lifting off the crust each second.' },
  },
  variants: {
    tahdig: { about: 'A broad, deeply toasted saffron crust on a blue serving dish.', colors: ['#ffae32', '#843a1c', '#287d91', '#fff1bc'], params: { radius: 1.6, thickness: 0.78, toast: 0.93, grain: 0.82, count: 4 } },
    snack: { about: 'A small crisp rice bite with two short wisps and no plate.', scale: 0.78, parts: { dish: { off: true } }, params: { radius: 1.04, count: 2, height: 0.85, grain: 1.32 } },
    pipingHot: { about: 'Fresh from the pan with five tall plumes of lively steam.', params: { count: 5, height: 1.7, curl: 0.17, rate: 16, width: 0.15 }, speed: 1.25 },
  },
  build(fx) {
    const { radius, thickness, grain, toast, count, height, curl, width, rate } = fx.p as Record<
      'radius' | 'thickness' | 'grain' | 'toast' | 'count' | 'height' | 'curl' | 'width' | 'rate', number>;
    const shrink = { size: keys([0, 1], [0.18, 1], [0.62, 0.27], [0.8, 0]) };
    const disperse = { size: keys([0, 1], [0.34, 0]) };
    const warm = fx.recoloured('rice') ? 'primary' : 'gold';
    fx.shape(riceDish, {
      name: 'dish', size: radius, glow: 0, color: 'accent', color2: 'secondary', color3: 'core', close: shrink,
    });
    fx.shape(crispyRice, {
      name: 'rice', size: radius, glow: 0, color: warm, color2: 'secondary', color3: 'core', close: shrink,
      p: { grain, toast, thickness, seed: fx.rand.next() * 53 },
    });

    const vents = Math.round(count);
    const base = radius * (0.36 * thickness - 0.12);
    const bendScale = curl * radius / (1 + 0.31 * (vents - 2));
    const k = Math.sqrt(fx.intensity);
    const drift = fx.rand.next() * TAU;
    for (let i = 0; i < vents; i++) {
      const x = i * 2 / (vents - 1) - 1;
      const phase = drift + 1.24 * x + 0.23 * fx.rand.next();
      const length = height * (1 - 0.21 * Math.abs(x) + 0.08 * fx.rand.next());
      fx.ribbon({
        name: 'steam', segments: 30, close: { ...disperse, alpha: keys([0, 1], [0.14, 0.92], [0.34, 0]) },
        path: (s, u) => {
          const a = phase + TAU * (u - s * 1.21);
          const bend = bendScale * s * (Math.sin(a) + 0.72 * x);
          return [x * radius * 0.36 + bend, base + s * length * (0.94 + 0.06 * Math.cos(phase + TAU * u))];
        },
        width: u => width * k * (1 + 0.24 * Math.sin(TAU * u + phase)),
        taper: s => Math.sin(Math.PI * s) ** 0.72 * (1.27 - 0.55 * s),
        color: ['primary', 'core', 'core', 'accent'], glow: 0.25, alpha: fx.look.solid > 0 ? 1 : 0.72,
      });
    }
    fx.sprites({
      name: 'puffs', sprite: 'puff', rate: rate * fx.intensity, life: [0.68, 1],
      from: { shape: 'line', from: [-radius * 0.44, base], to: [radius * 0.44, base] },
      speed: [0.04, 0.18], gravity: -height * 1.72, size: [0.06, 0.14], sizeOver: u => 0.45 + u,
      alphaOver: fade(0.2, 0.63), alpha: 0.54, color: ['primary', 'core', 'accent'], close: disperse,
    });
    fx.sound('hit', { volume: 0.09, pitch: 1.55 });
  },
});
