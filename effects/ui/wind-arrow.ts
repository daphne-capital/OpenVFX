import { defineEffect } from '../../core/index.ts';

const unit = (t: number) => Math.min(1, Math.max(0, t));
function smooth(t: number) {
  const x = unit(t);
  return x * x * (3 - 2 * x);
}

// A straight wind streak rolls into a tightening eddy with a horizontal tangent at the join.
function eddy(s: number, x: number, run: number, y: number, radius: number, side: number): [number, number] {
  if (s < 0.56) return [x + run * s / 0.56, side * y];
  const t = (s - 0.56) / 0.44;
  const angle = t * Math.PI * 1.72;
  const r = radius * (1 - 0.58 * t * t);
  return [x + run + r * Math.sin(angle), side * (y + radius - r * Math.cos(angle))];
}

function indicator(calm: boolean): Parameters<typeof defineEffect>[0]['build'] {
  return fx => {
    const { length, width, headSize, growth, curl, ticks, spacing } = fx.p as Record<
      'length' | 'width' | 'headSize' | 'growth' | 'curl' | 'ticks' | 'spacing', number>;
    const k = Math.sqrt(fx.intensity);
    const rise = (u: number) => smooth(u / growth);
    const shut = (u: number) => 1 - smooth((u - 0.71) / 0.21);
    const alpha = (u: number) => 1 - smooth((u - 0.8) / 0.12);
    const open = (u: number) => smooth(u / 0.13) * shut(u);
    const power = (u: number) => calm ? 0.84 + 0.16 * rise(u) : 0.21 + 0.79 * rise(u);
    const tip = (u: number) => k * length * power(u) * (calm ? 1 : shut(u));
    const head = (u: number) => k * headSize * Math.sqrt(power(u)) * open(u);
    const shaft = (u: number) => k * width * (0.65 + 0.35 * power(u)) * open(u);
    const base = (u: number) => tip(u) - head(u) * 0.86;
    const hub = (u: number) => k * width * 0.93 * open(u);

    fx.ribbon({ alpha, name: 'shaft', path: (s, u) => [base(u) * s, 0],
      width: shaft, taper: () => 1, color: ['secondary', 'primary', 'primary'], glow: 0.16 });
    fx.ribbon({ alpha, name: 'point', path: (s, u) => [tip(u) - head(u) * (1 - s), 0],
      width: u => 1.46 * head(u), taper: s => 1 - s, color: ['primary', 'accent'], glow: 0.18 });
    fx.ribbon({ alpha, name: 'pivot', path: (s, u) => [hub(u) * Math.cos(2 * Math.PI * s), hub(u) * Math.sin(2 * Math.PI * s)],
      width: u => 0.46 * hub(u), taper: () => 1, color: 'secondary' });
    fx.ribbon({ alpha, name: 'pivot', path: (s, u) => [hub(u) * (s - 0.5), 0],
      width: hub, taper: s => Math.sqrt(Math.max(0, 4 * s * (1 - s))), color: 'accent' });

    // The scale lights one notch at a time as the pointer crosses it.
    const count = Math.round(ticks);
    for (let i = 0; i < count; i++) {
      const f = (i + 1) / (count + 1);
      const x = k * (width + (length - headSize - width) * f);
      const mark = (u: number) => shaft(u) * smooth((base(u) - x) / (width * k * 0.65));
      fx.ribbon({ alpha, name: 'scaleMarks', path: (s, u) => [x + (s - 0.5) * mark(u) * 0.31, (s - 0.5) * mark(u) * 0.85],
        width: u => mark(u) * 0.3, taper: () => 1, color: 'core' });
    }

    for (const side of [1, -1]) {
      const upper = side > 0;
      const delay = (upper ? 0.02 : 0.11) + fx.rand.range(0, 0.035);
      const run = length * (upper ? 0.51 : 0.35) * fx.rand.range(0.94, 1.06);
      const radius = curl * (upper ? 1 : 0.74);
      const draw = (u: number) => calm ? 1 : smooth((u - delay) / (0.74 * growth + 0.065));
      const clear = (u: number) => calm ? 0 : smooth((u - 0.64 - 0.35 * delay) / 0.19);
      fx.ribbon({ alpha, name: 'gusts',
        path: (s, u) => {
          const start = -0.36 + (calm ? 0.15 : 0.32 * u) + (upper ? 0 : 0.27);
          return eddy(s, start * k, run * k, spacing * k, radius * k, side);
        },
        head: draw, tail: clear, width: u => k * width * 0.53 * open(u),
        taper: s => 0.21 + 0.79 * Math.sin(Math.PI * s) ** 0.48,
        color: upper ? ['secondary', 'accent', 'accent'] : ['accent', 'secondary', 'secondary'], glow: 0.22 });
    }
    fx.sound('hit', { volume: 0.16, pitch: 1.4 });
  };
}

export default defineEffect({
  id: 'ui.wind-arrow',
  title: 'Growing wind arrow',
  category: 'ui',
  use: 'Place the pivot at the aiming origin and point it downwind to show a gust building to the indicated strength.',
  find: {
    en: ['growing wind arrow indicator', 'wind direction arrow', 'wind strength gauge', 'gust meter', 'crosswind aiming aid'],
    zh: ['渐长的风向箭头', '风力指示器', '风向标', '侧风瞄准提示', '阵风强度'],
  },
  events: ['attack.shoot'],
  timing: 'once', duration: 1.6,
  center: [1.26, 0], extent: 1.94, extentMax: 2.78,
  kind: 'hud', objects: [],
  params: {
    length: { default: 3, min: 2.2, max: 3.85, about: 'Distance from the pivot to the fully extended arrow tip.' },
    width: { default: 0.26, min: 0.18, max: 0.34, about: 'Thickness of the shaft and its matching gauge strokes.' },
    headSize: { default: 0.71, min: 0.51, max: 0.92, about: 'Length of the triangular pointer at full strength.' },
    growth: { default: 0.52, min: 0.3, max: 0.65, about: 'Share of the play spent building to full wind strength.' },
    curl: { default: 0.28, min: 0.17, max: 0.44, about: 'Radius of the roll at the end of each wind streak.' },
    ticks: { default: 4, min: 2, max: 6, about: 'Number of strength marks revealed along the shaft.' },
    spacing: { default: 0.48, min: 0.34, max: 0.74, about: 'Distance from the shaft axis to the two wind streaks.' },
  },
  variants: {
    breeze: { about: 'A short, fine pointer with two ticks for a light breeze.', colors: ['#56dbbd', '#17889d', '#91f6c3'], params: { length: 2.24, width: 0.19, headSize: 0.54, ticks: 2, curl: 0.18, growth: 0.63 } },
    gale: { about: 'A long amber arrow fills quickly as a strong gust rolls in.', colors: ['#ffab36', '#dc482f', '#ffdc65'], params: { length: 3.72, width: 0.33, headSize: 0.9, ticks: 6, curl: 0.41, growth: 0.32 } },
    compass: { about: 'A broad blue pointer without scale marks for a direction-only readout.', colors: ['#5198fa', '#6643c8', '#5cfcff'], parts: { scaleMarks: { off: true } }, params: { headSize: 0.91, spacing: 0.64, length: 2.55, width: 0.21 } },
  },
  build: indicator(false),
  reduced: indicator(true),
});
