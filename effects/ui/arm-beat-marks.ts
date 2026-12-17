import { defineEffect, ease } from '../../core/index.ts';

export default defineEffect({
  id: 'ui.arm-beat-marks',
  title: 'Fading arm beat marks',
  category: 'ui',
  use: 'Play at chest height on a dance beat to snap two fans of ticks out beside the arms and let them fade.',
  find: {
    en: ['fading beat marks by arms', 'arm rhythm accents', 'dance gesture lines', 'paired beat ticks', 'hand motion marks'],
    zh: ['手臂两侧的节拍线', '舞蹈节奏提示', '手势强调线', '渐隐节拍标记'],
  },
  events: ['ui.confirm'],
  timing: 'once',
  duration: 0.76,
  extent: 1.67,
  extentMax: 2.3,
  kind: 'glyph',
  objects: [],
  params: {
    gap: { default: 0.56, min: 0.34, max: 0.82, about: 'Distance from the chest to the inside of each fan.' },
    length: { default: 0.69, min: 0.38, max: 0.9, about: 'Length of the leading beat stroke.' },
    width: { default: 0.215, min: 0.13, max: 0.28, about: 'Thickness of the broad end of a tick.' },
    spread: { default: 0.61, min: 0.32, max: 0.92, about: 'Opening angle from the middle tick to either outer tick in radians.' },
    travel: { default: 0.22, min: 0, max: 0.36, about: 'Outward slide after the beat, or 0 for stationary marks.' },
    life: { default: 0.58, min: 0.36, max: 0.66, about: 'Seconds for the beat to taper away.' },
    roughness: { default: 0.08, min: 0, max: 1, about: 'Uneven placement and broken brush edges, or 0 for clean strokes.' },
    count: { default: 3, min: 3, max: 5, about: 'Number of ticks in each fan.' },
  },
  variants: {
    doubleTime: { about: 'Five fine, fast mint ticks for a quick flourish.', colors: ['#44ffbf', '#179eae', '#fff78a'], speed: 1.45, params: { count: 5, width: 0.13, spread: 0.88 } },
    downbeat: { about: 'A heavy, tightly grouped orange accent for a strong downbeat.', colors: ['#ff7338', '#d43959', '#ffd94e'], params: { width: 0.23, spread: 0.4, length: 0.87, travel: 0.12 }, speed: 0.8 },
    dirtScuffs: { about: 'Short ochre dirt marks fade in place after a skid.', colors: ['#976240', '#67412e', '#c1905f'], blend: 'normal', stretch: [1, 0.78], speed: 0.6, params: { gap: 0.34, length: 0.6, width: 0.24, travel: 0, count: 4, spread: 0.32, roughness: 1 } },
  },
  build(fx) {
    const { gap, length, width, spread, travel, life, count } = fx.p;
    const n = Math.round(count);
    const strength = Math.sqrt(fx.intensity);
    const flat = fx.look.solid > 0;
    for (const side of [-1, 1]) {
      for (let i = 0; i < n; i++) {
        const rank = i * 2 / (n - 1) - 1;
        const outer = Math.abs(rank);
        const grit = fx.p.roughness;
        const offset = grit * fx.rand.range(-0.19, 0.13);
        const height = grit * fx.rand.range(-0.12, 0.12);
        const phase = fx.rand.range(0, 6.28);
        const angle = rank * spread + 0.1 + grit * fx.rand.range(-0.24, 0.24);
        const dx = Math.cos(angle), dy = Math.sin(angle);
        const reach = length * (1 - 0.36 * outer) * fx.rand.range(0.94, 1.06);
        const weight = width * (1 - 0.14 * outer) * strength;
        const start = 0.035 * outer;
        const main = i === Math.floor(n / 2);
        fx.ribbon({
          name: main ? 'downbeats' : rank > 0 ? 'upperTicks' : 'lowerTicks',
          at: start, dur: life * (1 - 0.12 * outer),
          color: main ? 'primary' : rank > 0 ? 'accent' : 'secondary',
          path(s, u) {
            const advance = travel * ease.outCubic(u);
            const distance = advance + s * reach;
            return [side * (gap + offset + dx * distance), rank * 0.23 + height + dy * distance];
          },
          head: u => ease.outCubic(Math.min(1, u / 0.24)),
          tail: u => Math.pow(Math.max(0, (u - 0.17) / 0.83), 1.6),
          taper: s => (0.24 + 0.76 * Math.sqrt(s)) * Math.sqrt(Math.max(0, 1 - Math.pow(s, 10)))
            * (1 - grit * (0.35 + 0.28 * Math.sin(31 * s + phase) + 0.16 * Math.sin(48 * s))),
          width: u => weight * (1 - Math.pow(u, flat ? 2.2 : 3)),
          alpha: flat ? 1 : u => 1 - Math.pow(Math.max(0, (u - 0.26) / 0.74), 1.15),
          glow: 0.35,
        });
      }
    }
    fx.sound('hit');
  },
});
