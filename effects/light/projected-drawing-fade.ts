import { defineEffect } from '../../core/index.ts';

// The drawing loses pressure along each stroke before the last light leaves the lens.
function left(u: number, start: number, end: number) {
  const t = Math.max(0, Math.min(1, (u - start) / (end - start)));
  return 1 - t * t * (3 - 2 * t);
}

export default defineEffect({
  id: 'light.projected-drawing-fade',
  title: 'Projected drawing fade',
  category: 'light',
  use: 'Place at the projector when a floating paper plane sketch fades out and the light shuts off.',
  find: {
    en: ['projected drawing fades away', 'vanishing holographic sketch', 'paper airplane line art', 'projector light fading out', 'hologram shutdown'],
    zh: ['投影画渐渐消失', '全息草图淡出', '纸飞机线稿', '投影光束熄灭'],
  },
  events: ['ui.confirm'],
  timing: 'once',
  duration: 1.6,
  center: [0, 1.38],
  extent: 1.65,
  extentMax: 2.15,
  kind: 'lightcast',
  objects: ['sketch', 'folds'],
  params: {
    span: { default: 1.22, min: 0.92, max: 1.52, about: 'Half the width of the paper plane drawing.' },
    height: { default: 1.84, min: 1.55, max: 2.12, about: 'Height of the drawing above the lens.' },
    stroke: { default: 0.077, min: 0.052, max: 0.115, about: 'Weight of the luminous pen strokes.' },
    rays: { default: 7, min: 3, max: 11, about: 'Number of light rays in the projector fan.' },
    spread: { default: 0.74, min: 0.45, max: 0.98, about: 'Width of the fan relative to the drawing.' },
    linger: { default: 0.19, min: 0.04, max: 0.39, about: 'Fraction of the play before the drawing begins to fade.' },
    lens: { default: 0.39, min: 0.24, max: 0.6, about: 'Radius of the light reflected around the emitter.' },
  },
  variants: {
    blueprint: { about: 'Fine blue linework stays visible longer for a planning overlay.', colors: ['#57caff', '#3863ef', '#99ffeb'], params: { stroke: 0.055, rays: 10, linger: 0.37 } },
    pocket: { about: 'A small amber sketch flicks off quickly above a handheld projector.', colors: ['#ffbc42', '#f16535', '#fff396'], scale: 0.72, speed: 1.45, params: { rays: 3, lens: 0.26, height: 1.6 } },
    beacon: { about: 'A high, broad projection with bold folds reads across a large room.', params: { span: 1.5, stroke: 0.11, spread: 0.97, lens: 0.58, height: 2.08 }, speed: 0.8 },
  },
  build(fx) {
    const { span, height, stroke, rays, spread, linger, lens } = fx.p as Record<'span' | 'height' | 'stroke' | 'rays' | 'spread' | 'linger' | 'lens', number>;
    const flat = fx.look.solid > 0;
    const pen = stroke * Math.sqrt(fx.intensity);
    const n = Math.max(2, Math.round(rays * Math.sqrt(fx.intensity)));
    const beam = (u: number) => left(u, linger, 0.81);
    if (!flat) {
      fx.ribbon({ name: 'rays', segments: 8, color: ['core', 'primary', 'secondary'], glow: 0.8,
        path: s => [0, height * s], width: u => 2 * span * spread * beam(u),
        taper: s => 0.05 + 0.95 * s, alpha: u => 0.16 * beam(u) });
    }
    for (let i = 0; i < n; i++) {
      const x = (2 * i / (n - 1) - 1) * spread * span;
      const outside = i === 0 || i === n - 1;
      const reach = height * (outside ? 0.87 : 0.66 + 0.11 * Math.cos(i * 7));
      const length = x < -0.68 * span ? Math.min(reach, height - 0.56 * span) : reach;
      fx.ribbon({ name: 'rays', segments: 8, color: outside ? 'secondary' : 'primary', glow: 0.7,
        path: (s, u) => [x * s * (0.35 + 0.65 * beam(u)), length * s],
        width: u => pen * (outside ? 0.96 : 0.56) * beam(u), taper: s => 1 - 0.7 * s * s,
        head: u => 0.3 + 0.7 * beam(u), alpha: u => flat ? 1 : (outside ? 0.84 : 0.56) * beam(u) });
    }

    // Folded nose, two wings and the small triangular flap beneath the keel.
    const lines: [number, number, number, number, 'sketch' | 'folds', 'primary' | 'secondary' | 'accent'][] = [
      [-1, 0.19, 1, 0.67, 'sketch', 'primary'],
      [-1, 0.19, -0.48, -0.09, 'sketch', 'primary'],
      [-0.48, -0.09, -0.41, -0.51, 'folds', 'secondary'],
      [-0.41, -0.51, -0.15, -0.27, 'folds', 'secondary'],
      [-0.28, -0.18, 0.36, -0.51, 'sketch', 'primary'],
      [0.36, -0.51, 1, 0.67, 'sketch', 'primary'],
      [-0.48, -0.09, 1, 0.67, 'folds', 'accent'],
      [-0.28, -0.18, 1, 0.67, 'folds', 'accent'],
      [-0.41, -0.51, -0.28, -0.18, 'folds', 'accent'],
    ];
    for (let i = 0; i < lines.length; i++) {
      const [ax, ay, bx, by, name, color] = lines[i]!;
      const fade = (u: number) => left(u, linger + 0.02 * (i % 4), 0.72 + 0.055 * (i % 4));
      fx.ribbon({ name, color, segments: 6, glow: 0.58,
        path: s => [span * (ax + s * (bx - ax)), height + span * (ay + s * (by - ay))],
        width: u => pen * (name === 'folds' ? 0.8 : 1.12) * Math.pow(fade(u), flat ? 0.8 : 0.36),
        taper: s => 0.87 + 0.13 * Math.sin(Math.PI * s),
        tail: u => flat ? (1 - fade(u)) ** 3 : 0, alpha: u => flat ? 1 : fade(u) });
    }
    for (let i = 0; i < 3; i++) {
      const fade = (u: number) => left(u, linger * 0.5, 0.5 + i * 0.07);
      fx.ribbon({ name: 'dashes', color: 'accent', glow: 0.6,
        path: s => [span * (-1.09 + 0.28 * s + i * 0.07), height + span * (-0.16 - i * 0.16 + 0.11 * s)],
        width: u => pen * 0.74 * fade(u), taper: s => 0.3 + 0.7 * s, alpha: u => flat ? 1 : fade(u) });
    }

    for (let i = 0; i < 2; i++) {
      const power = (u: number) => left(u, linger + 0.14, i ? 0.96 : 0.88);
      const radius = lens * (i ? 0.53 : 1);
      fx.ribbon({ name: 'lens', color: i ? 'accent' : 'secondary', glow: 0.75, taper: () => 1,
        path: (s, u) => [radius * power(u) * Math.cos(s * 2 * Math.PI), radius * 0.3 * power(u) * Math.sin(s * 2 * Math.PI)],
        width: u => pen * (i ? 1.45 : 0.74) * power(u), alpha: u => flat ? 1 : power(u) });
    }
    fx.sprites({ name: 'dust', sprite: 'mote', count: Math.ceil(n * (flat ? 0.86 : 1.5)),
      from: { shape: 'disc', r: span * 0.35, at: [0, height * 0.54] },
      life: [0.49, 1.03], speed: [0.03, 0.16], gravity: -0.29, size: flat ? [0.022, 0.043] : [0.026, 0.062],
      sizeOver: u => 1 - u * u, color: ['accent', 'core', 'primary'], glow: 0.68 });
    fx.sound('hit', { at: 1.24, volume: 0.12 });
  },
});
