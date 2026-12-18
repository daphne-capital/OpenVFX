import { defineEffect, ease, fade } from '../../core/index.ts';

export default defineEffect({
  id: 'light.amber-embrace',
  title: 'Amber embrace shoulder light',
  category: 'light',
  use: 'Place between the shoulders when a hug or a comforting heal wraps a character in warm light.',
  find: {
    en: ['amber embrace shoulder light', 'golden hug', 'warm shoulder glow', 'comforting arms of light', 'heart over a healing embrace'],
    zh: ['琥珀色拥抱肩光', '肩头暖光', '金色拥抱', '治愈爱心', '环抱光带'],
  },
  events: ['pickup.health'],
  timing: 'once',
  duration: 1.8,
  extent: 1.05,
  extentMax: 1.42,
  kind: 'glow',
  objects: [],
  params: {
    span: { default: 0.74, min: 0.54, max: 0.99, about: 'Distance from the centre to either shoulder.' },
    depth: { default: 0.47, min: 0.31, max: 0.65, about: 'How far the arms drape below the shoulder line.' },
    width: { default: 0.16, min: 0.1, max: 0.23, about: 'Thickness of the two bands of light.' },
    clasp: { default: 0.32, min: 0.17, max: 0.47, about: 'How far each tip hugs across the chest.' },
    wrapTime: { default: 0.56, min: 0.38, max: 0.78, about: 'Seconds for the warm bands to meet.' },
    heart: { default: 0.19, min: 0.12, max: 0.26, about: 'Half-width of the heart that blooms at the clasp.' },
    count: { default: 14, min: 6, max: 26, about: 'Number of floating flecks shed by the shoulders.' },
  },
  variants: {
    reassurance: { about: 'A close, slow hug with a fine edge and just a few flecks for a quiet reassurance.', params: { span: 0.56, width: 0.1, count: 6, wrapTime: 0.76 }, speed: 0.83 },
    reunion: { about: 'Broad rose light crosses quickly under a large heart for a joyful reunion.', colors: ['#ff6788', '#bf285e', '#ffc570', '#fff4dc'], params: { span: 0.92, heart: 0.25, clasp: 0.44, count: 24, wrapTime: 0.4 } },
    sanctuary: { about: 'Deep blue folds cup the shoulders without a heart for a protective blessing.', colors: ['#63dbff', '#5258bf', '#95ffdd'], params: { depth: 0.62, width: 0.22 }, parts: { heart: { off: true } } },
  },
  build(fx) {
    const { span, depth, width, clasp, wrapTime, heart, count } = fx.p;
    const k = Math.sqrt(fx.intensity);
    const soft = fx.look.edge > 0.2;
    const pi = Math.PI;
    const breathe = (u: number) => 1 + 0.055 * Math.sin(pi * 2 * u);
    const envelope = fade(0.18, 0.62);
    const warm = (part: string) => fx.recoloured(part) ? 'primary' as const : 'gold' as const;
    for (const side of [-1, 1]) {
      const at = side === 1 ? 0.085 : 0;
      const dur = 1.56;
      // Two linked curves: crest the shoulder, then turn under and reach across the chest.
      const arm = (s: number, u: number): [number, number] => {
        const turn = Math.min(1, s / 0.41);
        const reach = Math.max(0, (s - 0.41) / 0.59);
        const angle = pi * 0.5 * turn;
        const x = span * (0.24 + 0.76 * Math.sin(angle)) - (span + clasp) * reach * reach;
        const y = 0.27 * Math.cos(angle) * (0.55 + 0.58 * Math.sin(angle))
          - depth * Math.sin(pi * 0.74 * reach) + side * 0.05 * reach;
        return [side * k * x * breathe(u), k * (y + 0.055 * Math.cos(pi * u * 2))];
      };
      const head = (u: number) => ease.outCubic(Math.min(1, u * dur / wrapTime));
      const tail = (u: number) => ease.in(Math.min(1, Math.max(0, (u - 0.56) / 0.37)));
      const taper = (s: number) => Math.pow(Math.max(0, Math.sin(pi * s)), 0.66);
      const band = { at, dur, path: arm, head, tail, taper, segments: 52 };
      if (soft) fx.ribbon({ ...band, name: 'aura', color: warm('aura'),
        path: (s, u) => {
          const [x, y] = arm(s, u);
          return [x * (1 - 0.12 * taper(s)), y * 0.9];
        },
        width: u => width * k * 1.65 * envelope(u), alpha: 0.3, glow: 1 });
      fx.ribbon({ ...band, name: 'embrace', color: fx.recoloured('embrace') ? ['secondary', 'primary', 'accent'] : ['gold', 'gold', 'core'],
        width: u => width * k * envelope(u), glow: 0.38 });
      fx.ribbon({ ...band, name: 'rim', color: [warm('rim'), 'core', warm('rim')],
        path: (s, u) => {
          const [x, y] = arm(s, u);
          return [x + side * width * k * 0.24 * Math.sin(pi * s * 2), y + width * k * 0.28 * Math.cos(pi * s * 2)];
        }, width: u => width * k * 0.29 * envelope(u), glow: 0.75 });
      fx.sprites({ name: 'flecks', at: at + 0.12, emit: 0.78, count: count * fx.intensity * 0.5,
        from: { shape: 'line', from: [side * span * k * 0.48, 0.21 * k], to: [side * span * k, 0.075 * k] },
        sprite: 'flare', life: [0.38, 0.73], speed: [0.15, 0.43], gravity: -1.55 * k, drag: 1.2, size: [0.05, 0.095],
        sizeOver: fade(0.23, 0.46), color: ['core', warm('flecks'), warm('flecks')], glow: 0.82 });
    }
    // The lobes open together from the notch and join just above the crossed tips.
    for (const side of [-1, 1]) {
      const open = fade(0.21, 0.65);
      fx.ribbon({ name: 'heart', at: wrapTime * 0.72, dur: 1.73 - wrapTime * 0.72, segments: 36,
        path: (s, u) => {
          const a = pi * s;
          const h = heart * k * open(u) * (1 + 0.09 * Math.sin(u * 4 * pi));
          return [side * h * Math.sin(a) ** 3, h * (13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)) / 16 + 0.015 * k];
        },
        width: u => heart * k * 0.37 * open(u), color: [warm('heart'), 'core', warm('heart')], glow: 0.64,
      });
    }
    fx.sound('heal', { at: wrapTime * 0.72 });
  },
});
