import { defineEffect, keys } from '../../core/index.ts';
import { snowSlope } from '../../shapes/snow-slope.ts';

type Context = Parameters<Parameters<typeof defineEffect>[0]['build']>[0];

function thaw(fx: Context, calm: boolean) {
  const p = fx.p;
  const scale = p.radius! * Math.sqrt(fx.intensity);
  const envelope = keys([0, 0], [0.09, 1], [0.81, 1], [0.97, 0]);
  const size = (u: number) => {
    const a = envelope(u);
    return scale * a*a*(3-2*a);
  };
  const level = (u: number) => {
    const t = Math.max(0, Math.min(1, (u - 0.07) / p.thawTime!));
    const climb = t*t*(3-2*t);
    return -0.57 + p.rise! * (calm ? 0.24 + 0.5*climb : climb);
  };
  const profile = {
    relief: p.relief!, slope: p.slope!, roughness: p.roughness!, level,
    count: Math.round(p.count!), radius: p.glintSize!, clock: (u: number) => u * (calm ? 0.42 : 2.7),
  };
  fx.shape(snowSlope, {
    name: 'mountain', dur: 3, size, color: 'secondary', color2: 'accent', color3: 'primary',
    glow: 0, p: { ...profile, pass: 0 },
  });
  fx.shape(snowSlope, {
    name: 'snow', dur: 3, size, color: 'core', color2: 'primary', color3: 'secondary',
    glow: 0, p: { ...profile, pass: 1 },
  });
  fx.shape(snowSlope, {
    name: 'meltwater', dur: 3, size, color: 'primary', color2: 'accent',
    glow: 0.08, p: { ...profile, pass: 2 },
  });
  fx.shape(snowSlope, {
    name: 'glints', dur: 3, size, color: 'core', color2: 'primary',
    glow: 0.28, p: { ...profile, pass: 3, focus: p.focus! },
  });
  fx.sound('chime' as Parameters<typeof fx.sound>[0], { at: 0.31 });
}

export default defineEffect({
  id: 'ice.retreating-snowline',
  title: 'Melting snow line moving uphill',
  category: 'ice',
  use: 'Centre on a mountain to show the spring thaw climbing from the foothills to the last snow on the summit.',
  find: {
    en: ['melting snow line moving uphill', 'retreating alpine snowline', 'spring snowmelt', 'mountain thaw', 'receding snow cover'],
    zh: ['雪线向山顶上移', '山坡积雪消融', '春季融雪', '高山雪线退缩'],
  },
  events: ['achievement'],
  timing: 'once', duration: 3, extent: 2.5, extentMax: 3.25,
  kind: 'sweep', objects: ['mountain'],
  params: {
    radius: { default: 2.5, min: 1.7, max: 3.25, about: 'Half the width of the alpine vista.' },
    relief: { default: 0.98, min: 0.65, max: 1.14, about: 'Vertical scale of the slopes and the snow cover.' },
    rise: { default: 1.02, min: 0.52, max: 1.14, about: 'Distance the snow line climbs up the mountain face.' },
    thawTime: { default: 0.73, min: 0.43, max: 0.85, about: 'Fraction of the play spent uncovering rock.' },
    slope: { default: 0.07, min: -0.32, max: 0.32, about: 'Tilt of the snow line from the west slope to the east.' },
    roughness: { default: 1, min: 0, max: 1.45, about: 'Depth of the scalloped drifts, with 0 for a straight edge.' },
    focus: { default: 1, min: 0, max: 1, about: 'How closely the glints converge on the peak, with 0 for a free line.' },
    count: { default: 10, min: 5, max: 15, about: 'Number of reflections strung along the thaw front.' },
    glintSize: { default: 0.034, min: 0.02, max: 0.077, about: 'Width of each glint relative to the mountain.' },
  },
  variants: {
    warmLights: {
      about: 'A moving line of warm lights sweeps upward on its own for a passing procession.',
      parts: { mountain: { off: true }, snow: { off: true }, meltwater: { off: true } },
      colors: { primary: '#ff851f', core: '#ffeb91' },
      params: { focus: 0, slope: 0, roughness: 0, count: 7, glintSize: 0.077, rise: 0.64, relief: 0.7 },
    },
    blueHour: {
      about: 'Low violet ridges keep a deep blanket of blue snow during a slow evening thaw.',
      colors: ['#8ac9ff', '#282355', '#684085', '#edf8ff'], speed: 0.74,
      params: { relief: 0.7, rise: 0.65, slope: -0.27, count: 6, roughness: 1.35 },
    },
    sunward: {
      about: 'A fast diagonal melt exposes tall copper peaks on the sunny side of the pass.',
      colors: ['#89d9e6', '#813d36', '#eb954c', '#fff9e9'], speed: 1.32,
      params: { relief: 1.14, slope: 0.3, thawTime: 0.49, rise: 1.1, count: 13 },
    },
  },
  build(fx) { thaw(fx, false); },
  reduced(fx) { thaw(fx, true); },
});
