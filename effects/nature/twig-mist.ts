import { defineEffect, fade, keys } from '../../core/index.ts';
import { twigBreath } from '../../shapes/twig-breath.ts';

export default defineEffect({
  id: 'nature.twig-mist', category: 'nature', title: 'Cold mist rising from twigs',
  kind: 'vapour', objects: ['twigs'],
  use: 'Place at the base of a cluster of frozen twigs to let a separate thread of mist rise from each tip.',
  find: {
    en: ['cold mist rising from twigs', 'frosty branches steaming', 'winter breath on bare sticks', 'wisps of fog curling off twig tips'],
    zh: ['细枝上升起的冷雾', '枯枝冒寒气', '树枝上的霜雾', '枝头飘起的薄雾'],
  },
  events: ['weather.fog'], elemental: true,
  timing: 'loop', duration: 4, release: 0.85,
  center: [0, 1.16], extent: 2, extentMax: 2.72,
  params: {
    span: { default: 1.38, min: 1, max: 1.8, about: 'Half the span of the outer twigs in units.' },
    bark: { default: 0.105, min: 0.065, max: 0.16, about: 'Thickness of the wood before it forks.' },
    height: { default: 1.68, min: 1.05, max: 2.18, about: 'Height of the tallest trail of mist above its tip.' },
    radius: { default: 0.49, min: 0.32, max: 0.67, about: 'Width scale of each unfurling fold of vapour.' },
    curl: { default: 1, min: 0.3, max: 1.45, about: 'Depth of the sideways bends in each thread.' },
    rate: { default: 7, min: 3, max: 13, about: 'Loose tufts released by each tip per second.' },
    buoyancy: { default: 0.91, min: 0.48, max: 1.19, about: 'Strength of the upward pull on the detached mist.' },
  },
  variants: {
    hoarfrost: { about: 'Broad silver curls hang low on thick frost-coated sticks.',
      colors: ['#8ed7f2', '#386092', '#cef5ff', '#ffffff'], params: { height: 1.16, radius: 0.66, bark: 0.15, rate: 12, buoyancy: 0.5 } },
    moonlit: { about: 'Long blue wisps rise slowly from slender, widely spaced twigs.',
      colors: ['#a6aaff', '#505797', '#72e6ff', '#edfcff'], speed: 0.7, params: { height: 2.12, span: 1.73, radius: 0.35, bark: 0.075, rate: 4 } },
    bogBreath: { about: 'Thick green vapour twists out of a tight knot of marsh brush.',
      colors: ['#79e0ac', '#245354', '#d4f899', '#f6ffda'], params: { span: 1.06, curl: 1.43, rate: 11, buoyancy: 1.15 }, speed: 1.18 },
  },
  build(fx) {
    const { span, bark, height, radius, curl, rate, buoyancy } = fx.p as Record<
      'span' | 'bark' | 'height' | 'radius' | 'curl' | 'rate' | 'buoyancy', number>;
    const k = Math.sqrt(fx.intensity);
    const calm = fx.reduced;
    const close = { size: keys([0, 1], [0.48, 0.36], [0.82, 0]), alpha: keys([0, 1], [0.46, 1], [0.8, 0]) };
    const thin = keys([0, 1], [0.34, 0.33], [0.7, 0]);
    // Stagger the tips so the air between neighbouring plumes stays visible.
    const tips = [[-1, 0.58, 0.73], [-0.65, 1.15, 0.82], [-0.12, 0.88, 0.94], [0.33, 1.28, 1], [1, 0.72, 0.76]] as const;
    for (const [side, level, reach] of tips) {
      const x = span * (side + 0.08 * (fx.rand.next() - 0.5));
      const y = level + (fx.rand.next() - 0.5) * 0.13;
      const phase = fx.rand.next();
      const tall = height * reach * (calm ? 0.83 : 1);
      const wide = radius * k * (0.86 + 0.22 * fx.rand.next());
      const sway = (u: number) => (calm ? 0.009 : 0.045) * Math.sin(2 * Math.PI * (phase + u));
      fx.shape(twigBreath, {
        name: 'wisps', pos: u => [x + y * sway(u), y + tall * 0.47], size: [wide, tall * 0.5],
        color: 'core', color2: 'accent', color3: 'primary', material: 'steam', glow: 0,
        p: { phase, curl: curl * (calm ? 0.55 : 1), lean: 0.15 * side, cycles: calm ? 0 : 2, weight: 1 },
        close: { alpha: thin, p: { weight: thin } },
      });
      fx.sprites({
        name: 'mist', sprite: 'puff', from: { shape: 'point', at: [x, y] },
        rate: rate * fx.intensity, life: [0.76, 1], gravity: -3.4 * buoyancy * reach * (calm ? 0.42 : 1),
        dir: 0, speed: [-0.12 * curl, 0.14 * curl], spread: 0,
        size: [wide * 0.21, wide * 0.41], sizeOver: keys([0, 0.05], [0.38, 0.46], [0.75, 1.1], [1, 0]),
        aspect: [1.1, 1.65], rot: [-0.6, 0.6], spin: [-0.6, 0.6],
        color: ['primary', 'accent', 'core'], material: 'steam', alpha: fx.look.solid > 0 ? 0.26 : 0.49,
        alphaOver: fade(0.43, 0.42), glow: 0, close: { size: thin },
      });
      const sign = side < -0.1 ? -1 : 1;
      const root = span * (side * 0.57 - 0.05 * sign);
      const knee = root + (x - root) * 0.48 + (phase - 0.5) * 0.27;
      const joint = y * 0.44;
      const limb = (ax: number, ay: number, bx: number, by: number, cx: number, cy: number, width: number) => {
        fx.ribbon({
          name: 'twigs', segments: 8, width: width * bark * 1.24, taper: s => 1 - 0.59 * s, head: 1, tail: 0,
          path: (s, u) => {
            const t = s < 0.5 ? 2 * s : 2 * s - 1;
            const px = s < 0.5 ? ax + (bx - ax) * t : bx + (cx - bx) * t;
            const py = s < 0.5 ? ay + (by - ay) * t : by + (cy - by) * t;
            return [px + py * sway(u), py];
          },
          color: ['secondary', 'secondary', 'primary', 'accent'], glow: 0, close,
        });
      };
      limb(root, 0, knee, joint, x, y, 1);
      limb(knee, joint, knee - sign * 0.05, joint + 0.19, knee - sign * 0.21, joint + 0.34, 0.54);
      limb((x + knee) / 2, (y + joint) / 2, (x + knee) / 2 + sign * 0.16, (y + joint) / 2 + 0.045,
        (x + knee) / 2 + sign * 0.29, (y + joint) / 2 + 0.16, 0.42);
    }
    fx.sound('whoosh', { loop: true, volume: 0.085 });
  },
});
