import { defineEffect, ease, TAU } from '../../core/index.ts';
import { buntingCord, lanternSpill, paperLantern, silkPennant } from '../../shapes/lantern-lit-pennants.ts';

export default defineEffect({
  id: 'light.lantern-lit-pennants',
  title: 'Lantern-lit pennants',
  category: 'light',
  use: 'Place across a festival street or market stall to shine paper lanterns through fluttering bunting.',
  find: {
    en: ['colorful pennants backlit by lanterns', 'lantern-lit bunting', 'festival flags glowing from behind', 'paper lantern garland', 'string of triangular flags'],
    zh: ['灯笼映亮的彩旗', '节庆三角旗', '灯笼串', '彩旗背光', '夜市彩旗飘动'],
  },
  events: ['ambient.fireflies'],
  timing: 'loop', duration: 3, release: 0.52,
  extent: 3.05, extentMax: 4.2,
  kind: 'glow', objects: ['cord', 'lanterns', 'pennants'],
  params: {
    count: { default: 5, min: 3, max: 8, about: 'Number of flags, with a lamp in each gap.' },
    span: { default: 5.6, min: 4.2, max: 7.5, about: 'Distance between the two tied ends.' },
    sag: { default: 0.88, min: 0.22, max: 1.35, about: 'How far the cord dips in the middle.' },
    length: { default: 1.28, min: 0.86, max: 1.62, about: 'Length of the cloth relative to one space on the cord.' },
    radius: { default: 0.34, min: 0.24, max: 0.42, about: 'Paper globe radius as a fraction of the flag spacing.' },
    drop: { default: 0.64, min: 0.48, max: 0.92, about: 'Distance down to each lantern centre in flag spacings.' },
    spill: { default: 0.83, min: 0.52, max: 1.1, about: 'Reach of the light around the lamps and through the cloth.' },
    flutter: { default: 0.22, min: 0.04, max: 0.4, about: 'Sideways travel of the flag tips in the breeze.' },
    pulse: { default: 0.16, min: 0.04, max: 0.32, about: 'Depth of the slow changes in lantern light.' },
    hem: { default: 0.065, min: 0.03, max: 0.14, about: 'Distance of the contrasting trim from each fabric edge.' },
  },
  variants: {
    nightMarket: { about: 'A low swoop of jewel-coloured flags and broad amber lamps for a night market.',
      colors: ['#eb4261', '#3259ba', '#ffad31', '#fff3ac'], params: { sag: 1.3, radius: 0.41, drop: 0.87, spill: 1.08 } },
    parade: { about: 'A long taut line of short, briskly fluttering parade flags.',
      speed: 1.35, params: { count: 8, span: 7.4, length: 0.94, sag: 0.28, flutter: 0.38 } },
    courtyard: { about: 'Three long silk pennants with a quiet glow for a small courtyard entrance.',
      speed: 0.72, params: { count: 3, length: 1.54, span: 4.25, flutter: 0.07, spill: 0.6, hem: 0.12 } },
  },
  build(fx) {
    const { count, span, sag, length, radius, drop, spill, flutter, pulse, hem } = fx.p as
      Record<'count' | 'span' | 'sag' | 'length' | 'radius' | 'drop' | 'spill' | 'flutter' | 'pulse' | 'hem', number>;
    const n = Math.round(count);
    const step = span / n;
    const k = Math.sqrt(fx.intensity);
    const pitch = k * step;
    const breeze = fx.reduced ? 0.08 : 1;
    const phase = fx.rand.range(0, TAU);
    const cordY = 0.49 * Math.min(1.6, step * length);
    const heightAt = (s: number) => cordY + sag * ((2 * s / n - 1) ** 2 - 0.5);
    const close = { size: (e: number) => 1 - ease.smooth(Math.min(1, e / 0.84)) };
    const lights = Array.from({ length: n - 1 }, (_, i) => {
      const a = phase + fx.rand.range(-0.7, 0.7) + 1.56 * i;
      const depth = drop * fx.rand.range(0.93, 1.07);
      const drift = (u: number) => 0.19 * flutter * breeze * Math.sin(TAU * u + a);
      const heat = (u: number) => 1 + pulse * breeze * (0.72 * Math.sin(TAU * u + a) + 0.28 * Math.sin(3 * TAU * u - a));
      const x = (i + 1 - n / 2) * pitch;
      const y = heightAt(i + 1) - depth * step;
      return { x, y, depth, drift, heat };
    });

    // Keep the glow behind the whole row, even where two batches overlap.
    const spread = fx.look.solid > 0 ? Math.min(1.07, spill * 1.24) : spill * 1.35;
    const rows = [];
    for (let i = 0; i < lights.length; i += 3) {
      const lamps = lights.slice(i, i + 3);
      const first = lamps[0]!;
      const second = lamps[1] ?? first;
      const third = lamps[2] ?? second;
      const ys = lamps.map(lamp => lamp.y);
      const y = (Math.min(...ys) + Math.max(...ys)) / 2;
      const x = (first.x + third.x) / 2;
      const rise = (Math.max(...ys) - y) / step;
      const run = (lamps.length - 1) / 2;
      const common = {
        count: lamps.length, y0: (first.y - y) / step, y1: (second.y - y) / step, y2: (third.y - y) / step,
        drift0: first.drift, drift1: second.drift, drift2: third.drift,
        heat0: first.heat, heat1: second.heat, heat2: third.heat,
      };
      const halfWidth = run + spread + 0.08;
      const halfHeight = rise + spread;
      fx.shape(lanternSpill, {
        name: 'backlight', pos: [x, y * k], size: [pitch * halfWidth, pitch * halfHeight],
        color: 'accent', color2: 'primary', glow: fx.look.edge > 0.2 ? 0.86 : 0,
        p: { ...common, halfWidth, halfHeight, spread }, close: { size: e => 1 - ease.out(Math.min(1, e / 0.7)) },
      });
      rows.push({ x, y, common, run, rise, drop0: first.depth, drop1: second.depth, drop2: third.depth });
    }
    for (const { x, y, common, run, rise, drop0, drop1, drop2 } of rows) {
      const halfWidth = run + 0.55;
      const halfHeight = rise + 1.04;
      fx.shape(paperLantern, {
        name: 'lanterns', pos: [x, y * k], size: [pitch * halfWidth, pitch * halfHeight],
        color: 'accent', color2: 'core', color3: 'secondary', glow: 0.1,
        p: { ...common, halfWidth, halfHeight, radius, drop0, drop1, drop2 }, close,
      });
    }
    const dyes = ['primary', 'secondary', 'accent'] as const;
    for (let i = 0; i < n; i++) {
      const center = i + 0.5;
      const top = heightAt(center);
      const left = lights[i - 1];
      const right = lights[i];
      const height = length * fx.rand.range(0.92, 1.06);
      const a = phase - i * 0.87 + fx.rand.range(-0.23, 0.23);
      fx.shape(silkPennant, {
        name: 'pennants', pos: [(center - n / 2) * pitch, top * k - height * pitch / 2],
        size: [pitch * 0.68, pitch * (height * 0.5 + 0.56)],
        color: dyes[i % 3]!, color2: dyes[(i + 2) % 3]!, color3: 'core', glow: 0,
        p: {
          height, slope: 4 * sag * (2 * center / n - 1) / span, bend: 4 * sag / (n * span),
          gust: u => breeze * flutter * (0.74 * Math.sin(TAU * u + a) + 0.26 * Math.sin(2 * TAU * u + a)),
          fold: u => breeze * Math.cos(TAU * u + a + 0.6), hem,
          left: left ? (top - left.y) / step : -4, right: right ? (top - right.y) / step : -4,
          leftX: u => -0.5 + (left?.drift(u) ?? 0), rightX: u => 0.5 + (right?.drift(u) ?? 0),
          spread: spill, heat: u => ((left?.heat(u) ?? 1) + (right?.heat(u) ?? 1)) / 2,
        }, close,
      });
    }
    fx.shape(buntingCord, {
      name: 'cord', pos: [0, cordY * k], size: [span * k * 0.52, k],
      color: 'secondary', color2: 'primary', p: { sag, thickness: 0.036 },
      close: { p: { thickness: e => 1 - ease.out(Math.min(1, e / 0.26)) },
        size: e => 1 - ease.smooth(Math.min(1, Math.max(0, (e - 0.17) / 0.07))) },
    });
    fx.sound('sparkle', { volume: 0.24, pitch: 0.83 });
  },
});
