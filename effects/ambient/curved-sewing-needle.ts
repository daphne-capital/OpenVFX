import { defineEffect, ease, TAU } from '../../core/index.ts';
import type { Fx, Vec2 } from '../../core/index.ts';

type Controls = 'radius' | 'gauge' | 'reach' | 'slack' | 'threadWidth' | 'stitches' | 'span' | 'press';
const duration = 1.65;
const smooth = (t: number) => ease.smooth(Math.min(1, Math.max(0, t)));

function build(fx: Fx<Controls>) {
  const { radius, gauge, reach, slack, threadWidth, stitches, span, press } = fx.p as Record<Controls, number>;
  const calm = fx.reduced;
  const bend = fx.rand.next() * 0.22 - 0.11;
  const wave = fx.rand.next() * TAU;
  const weight = Math.sqrt(fx.intensity) * (1 + (fx.look.chunk - 1) * 0.18);
  const show = (u: number) => smooth(u / 0.12) * smooth((0.98 - u) / 0.2);
  const release = (u: number) => smooth((0.95 - u) / 0.11);
  const width = (w: number) => (u: number) => w * weight * show(u);
  const push = (u: number) => smooth((u - 0.12) / press);
  // The point and eye travel around a common centre, like a curved upholstery needle.
  const point = (u: number) => calm ? 0.85 + 0.45 * push(u) :
    -1.12 - 0.14 * Math.sin(Math.PI * smooth(u / 0.2)) + (reach + 1.12) * push(u)
    - 0.36 * smooth((u - 0.12 - press) / 0.16) + 0.14 * smooth((u - 0.29 - press) / 0.12);
  const sweep = 3.12;
  const eye = (u: number) => point(u) - sweep;
  const arc = (a: number, dr = 0): Vec2 => [
    (radius + dr) * Math.sin(a), radius * 0.57 - (radius + dr) * Math.cos(a),
  ];
  const cloth = (x: number, u: number) => 0.045 * Math.sin(3.4 * x + wave)
    - 0.09 * Math.sin(Math.PI * push(u)) * Math.exp(-5 * (x + 0.55 * radius) ** 2);
  const anchor = -span * 0.78;
  const stitchWidth = threadWidth * weight;
  const tipWidth = gauge * weight;

  // A loop pays out from the last stitch. Its crown lags the rocking eye.
  const loop = (s: number, u: number): Vec2 => {
    const [x, y] = arc(eye(u));
    const t = 1 - s;
    const bow = slack * (1 - 0.48 * push(u - 0.075)) * (calm ? 0.7 : 1);
    return [anchor * t ** 3 + 3 * t * t * s * (anchor - 0.86 * bow)
      + 3 * t * s * s * (x - 0.74 * bow) + x * s ** 3,
    cloth(anchor, u) * t ** 3 + 3 * t * t * s * (0.85 + bend + bow)
      + 3 * t * s * s * (y + 0.6 * bow) + y * s ** 3];
  };
  fx.ribbon({ alpha: release, name: 'thread', path: loop, segments: 38, width: width(threadWidth),
    taper: () => 1, color: ['accent', 'primary', 'accent'], glow: 0 });
  fx.ribbon({ alpha: release, name: 'thread', path: (s, u) => {
    const [x, y] = loop(s, u);
    const offset = stitchWidth * show(u);
    return [x - 0.23 * offset, y + 0.18 * offset];
  }, width: width(threadWidth * 0.29), taper: s => Math.sin(s * Math.PI), segments: 32,
    color: ['primary', 'core', 'accent'], glow: 0 });

  const steel = (s: number, u: number, dr = 0) => arc(eye(u) + 0.14 + s * (sweep - 0.14), dr);
  const taper = (s: number) => 1 - 0.99 * smooth((s - 0.72) / 0.28);
  fx.ribbon({ alpha: release, name: 'needle', path: (s, u) => steel(s, u), width: width(gauge), taper, segments: 56,
    color: ['secondary', 'primary', 'core', 'primary', 'secondary', 'primary'], glow: 0 });
  fx.ribbon({ alpha: release, name: 'needle', path: (s, u) => steel(s, u, -0.19 * tipWidth * taper(s) * show(u)),
    width: width(gauge * 0.44), taper, segments: 56, color: ['core', 'primary', 'core', 'core'], glow: 0.08 });
  // Leave the centre of the eye open. The thread passes in front of just one lip.
  fx.ribbon({ alpha: release, name: 'needle', segments: 32, width: width(gauge * 0.43), taper: () => 1,
    path: (s, u) => {
      const a = eye(u);
      const [x, y] = arc(a);
      const along = 0.17 * radius * Math.cos(TAU * s);
      const across = 0.82 * gauge * Math.sin(TAU * s);
      return [x + along * Math.cos(a) + across * Math.sin(a), y + along * Math.sin(a) - across * Math.cos(a)];
    }, color: ['primary', 'core', 'primary', 'core', 'primary'], glow: 0 });
  fx.ribbon({ alpha: release, name: 'thread', segments: 10, width: width(threadWidth), taper: s => 1 - s * s,
    path: (s, u) => {
      const [x, y] = arc(eye(u));
      return [x + 0.28 * s, y - 0.23 * s + bend * s * s];
    }, color: 'accent', glow: 0 });

  // The front fold masks the shaft but leaves its underside visible below the hem.
  const fold = (s: number, u: number, dy: number): Vec2 => {
    const x = (2 * s - 1) * span;
    return [x, cloth(x, u) + dy * show(u)];
  };
  const ends = (s: number) => smooth(s * 10) * smooth((1 - s) * 10);
  fx.ribbon({ alpha: release, name: 'fabric', path: (s, u) => fold(s, u, -0.09), segments: 48,
    width: u => 0.29 * show(u), taper: ends, color: ['primary', 'secondary', 'secondary', 'primary'], glow: 0 });
  fx.ribbon({ alpha: release, name: 'fabric', path: (s, u) => fold(s, u, 0.038 * ends(s)), segments: 48,
    width: u => 0.065 * show(u), taper: ends, color: ['secondary', 'primary', 'secondary', 'primary'], glow: 0 });
  const count = Math.round(stitches);
  const pitch = 1.58 * span / count;
  for (let i = 0; i < count; i++) {
    const left = anchor + pitch * i;
    fx.ribbon({ alpha: release, name: 'stitches', segments: 8, width: width(threadWidth * 1.13),
      path: (s, u) => {
        const x = left + pitch * 0.6 * s;
        return [x, cloth(x, u) + (-0.12 + 0.075 * s + 0.026 * Math.sin(s * Math.PI)) * show(u)];
      }, taper: s => 0.68 + 0.32 * Math.sin(Math.PI * s), color: ['accent', 'accent', 'core'], glow: 0 });
  }
  fx.sound('hit', { at: duration * (0.12 + press * 0.53), volume: 0.09, pitch: 1.55 });
}

export default defineEffect({
  id: 'ambient.curved-sewing-needle', title: 'Curved sewing needle', category: 'ambient',
  use: 'Play at the edge of a fabric repair as a curved needle rocks through the hem and draws its thread tight.',
  find: {
    en: ['curved sewing needle motion', 'rocking needle through fabric', 'upholstery needle', 'hand sewing', 'threaded needle', 'mending a hem'],
    zh: ['弯针缝纫动作', '弧形缝衣针', '穿针引线', '手工缝补', '缝合布料'],
  },
  events: ['ui.confirm'], timing: 'once', duration, extent: 2.18, extentMax: 2.72, center: [0, 0.75],
  kind: 'sweep', objects: ['fabric', 'stitches'],
  params: {
    radius: { default: 1.12, min: 0.88, max: 1.32, about: 'Bend radius of the steel needle.' },
    gauge: { default: 0.135, min: 0.09, max: 0.19, about: 'Thickness of the shank and width of the eye.' },
    reach: { default: 1.86, min: 1.45, max: 2.04, about: 'Angle in radians reached by the point beyond the bottom of its arc.' },
    slack: { default: 0.85, min: 0.35, max: 1.28, about: 'Extra thread paid out above and to the left of the stitch.' },
    threadWidth: { default: 0.078, min: 0.052, max: 0.115, about: 'Diameter of the running thread and hem stitches.' },
    stitches: { default: 8, min: 4, max: 12, about: 'Number of visible stitches along the folded edge.' },
    span: { default: 1.95, min: 1.58, max: 2.32, about: 'Half the length of the fabric edge.' },
    press: { default: 0.47, min: 0.32, max: 0.58, about: 'Fraction of the motion spent pushing through the cloth before rocking back.' },
  },
  variants: {
    silk: { about: 'Fine silk follows a quick, shallow pass through a close hem.',
      params: { stitches: 12, gauge: 0.095, radius: 0.93, threadWidth: 0.054, press: 0.34, slack: 0.45 }, speed: 1.2 },
    leather: { about: 'A heavy curved awl presses slowly through a few broad saddle stitches.',
      params: { stitches: 5, gauge: 0.19, radius: 1.3, threadWidth: 0.11, press: 0.57 },
      colors: ['#ba754b', '#643331', '#ffbe52', '#fff1cf'] },
    embroidery: { about: 'A generous loop of bright floss sweeps across a deep blue fold.',
      params: { slack: 1.26, reach: 2, threadWidth: 0.105, stitches: 6 },
      colors: ['#4ba3c4', '#34316c', '#ff6179', '#ffe9af'] },
  },
  build, reduced: build,
});
