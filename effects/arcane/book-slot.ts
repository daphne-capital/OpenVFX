import { defineEffect } from '../../core/index.ts';
import { slottedTome, tomeLight, tomeSocket } from '../../shapes/book-slot.ts';

function smooth(x: number) {
  const t = Math.max(0, Math.min(1, x));
  return t * t * (3 - 2 * t);
}

export default defineEffect({
  id: 'arcane.book-slot', category: 'arcane', title: 'Book sliding into a glowing slot',
  use: 'Place at the mouth of a magic book return when a player inserts a volume to unlock a passage.',
  find: {
    en: ['book sliding into glowing slot', 'insert spellbook', 'magic library return', 'tome slips into a luminous socket', 'book puzzle solved'],
    zh: ['书滑入发光的插槽', '插入魔法书', '图书归还', '魔典嵌入凹槽', '藏书机关解锁'],
  },
  events: ['ui.confirm'], timing: 'once', duration: 1.6,
  extent: 1.61, extentMax: 2.04, center: [0, 0.91], elemental: true,
  kind: 'glow', objects: ['book', 'socket'],
  params: {
    width: { default: 0.98, min: 0.74, max: 1.21, about: 'Half width of the book drawing and its matching slot.' },
    height: { default: 1.05, min: 0.85, max: 1.2, about: 'Half height of the upright volume.' },
    gap: { default: 0.24, min: 0.05, max: 0.44, about: 'Initial clearance between the page block and the opening.' },
    slide: { default: 0.79, min: 0.59, max: 0.92, about: 'Seconds for the book to slide all the way inside.' },
    seal: { default: 0.34, min: 0.22, max: 0.43, about: 'Size of the compass stamped on the front cover.' },
    depth: { default: 0.34, min: 0.24, max: 0.5, about: 'Depth of the bevel around the opening.' },
    count: { default: 16, min: 6, max: 32, about: 'Number of flecks released by the closing seal.' },
    spread: { default: 0.46, min: 0.22, max: 0.68, about: 'Reach of the light spilling over the front lip.' },
  },
  variants: {
    pocket: { about: 'A slim pocket journal clicks quickly into a narrow opening.', scale: 0.78, params: { width: 0.76, height: 0.9, slide: 0.6, count: 7, depth: 0.24 } },
    royal: { about: 'A broad gilt atlas sinks slowly into an ornate violet lock.', colors: ['#aa56ff', '#391459', '#ffbb46', '#fff2b2'], params: { width: 1.18, height: 1.18, seal: 0.42, slide: 0.92, depth: 0.48 } },
    starlight: { about: 'A silver and blue grimoire releases a shower of star dust.', colors: ['#48dbff', '#233d99', '#d2fff4', '#ffffff'], params: { gap: 0.42, spread: 0.66, count: 32, seal: 0.24 } },
  },
  build(fx) {
    const { width, height, gap, slide, seal, depth, count, spread } = fx.p as Record<
      'width' | 'height' | 'gap' | 'slide' | 'seal' | 'depth' | 'count' | 'spread', number>;
    const calm = fx.reduced;
    const tab = fx.rand.range(0.16, 0.49);
    const lean = calm ? 0 : fx.rand.range(-0.088, 0.088);
    const end = 0.22 + slide;
    const dur = fx.duration;
    const open = (u: number) => smooth(u * dur / 0.19) * (1 - smooth((u * dur - end - 0.08) / (1.52 - end - 0.08)));
    const power = (u: number) => smooth((u * dur - end + 0.25) / 0.25) * (1 - smooth((u * dur - end) / 0.28));
    const span = (u: number) => width * 1.47 * open(u);
    fx.shape(tomeSocket, {
      name: 'socket', dur, size: [span, u => depth * open(u)],
      color: 'primary', color2: 'secondary', color3: 'accent', p: { power },
    });
    // Only shorten the quad once it reaches the aperture. Its UV window tracks the
    // same distance, so the book disappears a row at a time rather than squashing.
    const enter = (u: number) => calm ? 1 : 0.68 + 0.32 * smooth(u * end / 0.19);
    const progress = (u: number) => smooth((u * end - 0.22) / slide);
    const clearance = calm ? -0.27 : gap / (2 * height);
    const remaining = (u: number) => (1 + clearance) * (1 - progress(u));
    const shown = (u: number) => Math.min(1, remaining(u));
    fx.shape(slottedTome, {
      name: 'book', dur: end, color: 'primary', color2: 'secondary', color3: 'accent',
      pos: u => [0, height * enter(u) * (2 * remaining(u) - shown(u))],
      size: [u => width * enter(u), u => 1.12 * height * enter(u) * shown(u)],
      p: { shown, lean: u => lean * (1 - progress(u)), seal, tab, shine: progress },
    });
    fx.shape(tomeLight, {
      name: 'radiance', dur,
      size: [u => 0.91 * span(u), u => open(u) * (0.24 + spread * (0.34 + power(u) * 0.45))],
      color: 'primary', color2: 'core', glow: 0.72, p: { power, spread },
    });
    fx.sprites({
      name: 'flecks', at: end - 0.19, emit: 0.2, life: [0.21, 0.4], count: count * fx.intensity,
      sprite: 'flare', from: { shape: 'line', from: [-width, 0], to: [width, 0] },
      dir: Math.PI / 2, spread: 0.62, speed: calm ? [0.45, 1.1] : [1.3, 3.5], gravity: 2.4, drag: 2.3,
      size: fx.look.theme.pixel > 0 ? [0.06, 0.12] : [0.1, 0.19], sizeOver: u => (1 - u * u) * smooth(u * 6),
      color: ['core', 'accent', 'primary'], glow: 0.68,
    });
    fx.signal('inserted', end);
    fx.sound('hit', { at: end, pitch: 1.3, volume: 0.32 });
  },
});
