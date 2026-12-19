import { defineEffect, keys } from '../../core/index.ts';
import { billow } from '../../shapes/matter.ts';
import { shudderBoards } from '../../shapes/deck-shudder.ts';

export default defineEffect({
  id: 'impact.deck-shudder',
  title: 'Deck shudder with dust ripple',
  category: 'impact',
  use: 'Play at the centre of a deck after a heavy landing to lift the boards in sequence and shake powder out of their seams.',
  find: {
    en: ['deck shudder with dust ripple', 'shaking bridge planks', 'deck tremor', 'dust wave across floorboards', 'platform shaking off dust'],
    zh: ['甲板震动扬起尘浪', '木桥颤动', '地板震荡', '尘土沿木板扩散', '平台扬尘'],
  },
  events: ['hit.heavy'],
  timing: 'once', duration: 1.35, extent: 2.85, extentMax: 3.85,
  kind: 'vapour', objects: ['deck'],
  params: {
    span: { default: 2.3, min: 1.65, max: 3.1, about: 'Half the length of the deck in units.' },
    depth: { default: 0.85, min: 0.58, max: 1.15, about: 'Apparent depth of the plank tops.' },
    travel: { default: 0.43, min: 0.27, max: 0.59, about: 'Seconds for the disturbance to reach the outer boards.' },
    kick: { default: 0.36, min: 0.12, max: 0.52, about: 'Strength of the first upward buck of each plank.' },
    count: { default: 8, min: 4, max: 14, about: 'Powder clumps shaken out of each joint.' },
    puffSize: { default: 0.24, min: 0.15, max: 0.34, about: 'Radius of the largest dust clumps.' },
    loft: { default: 2.7, min: 1.7, max: 3.75, about: 'Speed at which loose dirt leaves the boards.' },
  },
  variants: {
    gangplank: {
      about: 'A narrow wooden walkway gives a sharp kick and sheds dry sawdust.',
      colors: ['#c58a4e', '#623a2d', '#ffdd94'], params: { depth: 0.6, travel: 0.28, kick: 0.49, count: 5, puffSize: 0.18 },
    },
    freightDeck: {
      about: 'Heavy steel plates heave slowly under a dense grey powder wave.',
      colors: ['#8198ad', '#364051', '#d6e0dd'], params: { span: 2.95, depth: 1.1, travel: 0.58, count: 13, puffSize: 0.32 }, speed: 0.84,
    },
    flourTrail: {
      about: 'A low pale ripple of flour runs across an existing floor without drawing new boards.',
      parts: { deck: { off: true }, grit: { off: true } }, colors: ['#dec99e', '#bc9373', '#fff9da'],
      params: { loft: 1.8, count: 14, puffSize: 0.3, travel: 0.54 },
    },
  },
  build(fx) {
    const { span, depth, travel, kick, count, puffSize, loft } = fx.p as Record<
      'span' | 'depth' | 'travel' | 'kick' | 'count' | 'puffSize' | 'loft', number>;
    const k = Math.sqrt(fx.intensity);
    const calm = fx.reduced ? 0.32 : 1;
    const step = span * k / 5.5;
    const phase = fx.rand.angle();
    const settle = keys([0, 0.85], [0.06, 1], [0.66, 1], [0.87, 0.45], [1, 0]);
    fx.shape(shudderBoards, {
      name: 'deck', dur: 1.23, size: [6 * step, u => depth * k * settle(u)], color: 'primary', color2: 'secondary', color3: 'accent', glow: 0,
      p: { travel, kick: kick * calm, phase, reveal: u => 0.8 + 0.2 * settle(u) },
    });

    // Wake each seam just as the adjacent board kicks; the short, broad puffs form two moving crests.
    const radius = puffSize * k * (1 - 0.32 * fx.look.solid);
    const jet = loft * k * (fx.reduced ? 0.55 : 1);
    const seams = Array.from({ length: 11 }, (_, index) => {
      const i = index - 5;
      const side = Math.sign(i);
      const at = travel * Math.abs(i) / 5 + 0.025;
      const x = (i - side * 0.38) * step;
      const y = depth * k * (0.025 + 0.11 * Math.sin(phase + i * 2.4));
      return { side, at, x, y };
    });
    const crest = puffSize * k * (2.35 - fx.look.solid * 0.52);
    for (const { side, at, x, y } of seams) {
      fx.shape(billow, {
        name: 'crest', at, dur: 0.44, glow: 0,
        pos: u => [x + side * step * u, y + depth * k * 0.22 + jet * 0.19 * u],
        size: u => crest * (0.46 + 0.78 * u), color: 'core', color2: 'accent', color3: 'primary',
        p: { age: u => u, light: u => 1.6 * (1 - u) }, alpha: u => 1 - u * u,
      });
    }
    // Keep the loose particles in one batch above all the rolling crests.
    for (const { side, at, x, y } of seams) {
      fx.sprites({
        name: 'dust', at, count: count * fx.intensity, emit: 0.075, sprite: 'puff',
        from: { shape: 'box', at: [x, y], w: step * 0.6, h: depth * k * 0.55 },
        dir: Math.PI / 2 - side * 0.51, spread: 1.12, speed: [jet * 0.42, jet], drag: 4.2, gravity: -0.6 * k,
        life: [0.32, 0.58], size: [radius * 0.48, radius], aspect: [1, 1.35], rot: [0, 3.14],
        sizeOver: keys([0, 0.12], [0.32, 1], [0.55, 0.91], [1, 0]),
        color: ['core', 'accent', 'primary'], alphaOver: u => 0.87 * (1 - u * u), glow: 0,
      });
      fx.sprites({
        name: 'grit', at, count: 0.62 * count * fx.intensity, sprite: 'mote',
        from: { shape: 'box', at: [x, y], w: step, h: depth * k * 0.33 },
        dir: Math.PI / 2 - side * 0.18, spread: 0.92, speed: [jet * 0.78, jet * 1.35],
        gravity: 11.5 * k, drag: 0.65, life: [0.27, 0.54], size: [0.035 * k, 0.067 * k],
        sizeOver: u => 1 - u * u, color: ['accent', 'core', 'secondary'], glow: 0.07,
      });
    }
    fx.feel({ shake: kick * 0.65 });
    fx.sound('hit', { volume: 0.65 });
    fx.sound('hit', { at: travel * 0.63, volume: 0.23 });
  },
});
