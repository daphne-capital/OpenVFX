import { defineEffect } from '../../core/index.ts';
import { billow } from '../../shapes/matter.ts';

// Integrate two pulses of speed. The head never reverses, even at the deepest lull.
function travel(t: number, surge: number) {
  const u = Math.max(0, Math.min(1, t));
  return u - surge * Math.sin(4 * Math.PI * u) / (4 * Math.PI);
}

function arch(s: number, span: number, height: number, bend: number, lane: number): [number, number] {
  const a = (s - 0.5) * 2.65;
  const crest = Math.cos(a) - Math.cos(1.325);
  return [span * Math.sin(a) + bend * crest, height * crest - lane * 0.12];
}

export default defineEffect({
  id: 'smoke.surging-arcs',
  title: 'Surging smoke arcs',
  category: 'smoke',
  use: 'Center on a heavy impact to sweep curved plumes through two rushes of speed with a lull at the crest.',
  find: {
    en: ['smoke arcs speeding and slowing', 'accelerating smoke trails', 'curved smoke wisps', 'pulsing smoke arches', 'billowing vapor sweep'],
    zh: ['时快时慢的弧形烟雾', '烟雾弧线', '变速烟迹', '翻滚的烟带'],
  },
  events: ['hit.heavy'],
  timing: 'once',
  duration: 2,
  extent: 2.65,
  extentMax: 3.5,
  center: [0, 0.78],
  elemental: true,
  kind: 'vapour',
  objects: [],
  params: {
    count: { default: 2, min: 1, max: 4, about: 'Number of nested smoke arcs.' },
    span: { default: 2, min: 1.35, max: 2.65, about: 'Half the distance swept from left to right.' },
    height: { default: 2.55, min: 1.7, max: 3.3, about: 'Height of the outer arch before the inner trails step down.' },
    width: { default: 0.3, min: 0.18, max: 0.44, about: 'Thickness of the rolling smoke at the front.' },
    surge: { default: 0.91, min: 0.25, max: 1, about: 'Depth of the pause between the two surges.' },
    persistence: { default: 0.52, min: 0.33, max: 0.66, about: 'Seconds the trailing smoke takes to disperse.' },
    curl: { default: 0.11, min: 0.035, max: 0.2, about: 'Size of the eddies peeling away from each arc.' },
  },
  variants: {
    aftershock: { about: 'Four fine orange wakes chase a fast blast.', colors: ['#ffac65', '#a4484e', '#ffe2b5'], speed: 1.32, params: { count: 4, width: 0.2, persistence: 0.36 } },
    fogBank: { about: 'Broad cool banks gather slowly into a low arch.', colors: ['#b5cbd5', '#50697e', '#e2f0ed'], speed: 0.72, params: { height: 1.75, width: 0.44, persistence: 0.65, surge: 0.45 } },
    incense: { about: 'Slender violet curls climb a narrow high arc before hanging in the air.', colors: ['#b67adf', '#664992', '#efb5ff'], params: { span: 1.4, height: 3.2, width: 0.21, curl: 0.18, surge: 1 } },
  },
  build(fx) {
    const { count, span, height, width, surge, persistence, curl } = fx.p as Record<'count' | 'span' | 'height' | 'width' | 'surge' | 'persistence' | 'curl', number>;
    const n = Math.round(count);
    const k = Math.sqrt(fx.intensity);
    const flat = fx.look.solid > 0;
    const flight = 1.14;
    const puffs: [number, number, number, number][] = [];
    for (let i = 0; i < n; i++) {
      const lane = i / Math.max(1, n - 1);
      const phase = fx.rand.range(0, 6.28);
      const bend = fx.rand.range(-0.22, 0.22);
      const start = lane * 0.16;
      const size = width * (1 - 0.22 * lane) * k / Math.sqrt(Math.max(1, n / 2));
      const point = (t: number) => arch(travel(t, surge), span * (1 - lane * 0.21), height * (1 - lane * 0.39), bend, lane);
      const dur = flight + persistence * 0.78;
      // Sample the history in time, not distance: the tail stretches in a rush and bunches up at the crest.
      for (let j = 0; j < 2; j++) {
        fx.ribbon({
          name: j ? 'eddies' : 'wake', at: start, dur,
          path: (s, u) => {
            const now = dur * u;
            const from = Math.max(0, now - persistence * (j ? 0.68 : 0.78));
            const t = (from + s * (Math.min(flight, now) - from)) / flight;
            const [x, y] = point(t);
            const turn = phase + t * 24 + 4 * u;
            const wobble = curl * (j ? 1.25 : 0.48) * (1 - 0.72 * s);
            return [x + wobble * Math.cos(turn), y + wobble * Math.sin(turn) + (j ? size * 0.32 : 0)];
          },
          width: u => size * (j ? 0.36 : 1.14) * Math.min(1, u * 10, (1 - u) * 4) ** 1.3,
          taper: s => Math.sin(Math.PI * s) ** 0.6 * (0.7 + 0.56 * s + 0.16 * Math.cos(18 * s + phase)),
          color: j ? ['primary', 'accent', 'primary'] : ['secondary', 'primary', 'secondary'],
          alpha: flat ? 1 : j ? 0.56 : 0.68,
        });
      }
      for (let m = 0; m <= 16; m++) {
        const t = m / 16;
        const at = start + t * flight;
        const [x, y] = point(t);
        const r = size * fx.rand.range(0.72, 1.14) * (1 - 0.32 * t ** 6);
        puffs.push([at, x, y, r]);
        // Smoke pools at the slow points. In sparse sweeps it can roll up mid-flight too.
        if (m === 1 || m === 8 || m === 15 || (n <= 2 && (m === 4 || m === 12))) {
          fx.shape(billow, {
            name: 'clouds', at, dur: persistence * (n <= 2 ? 1 : 0.72), pos: [x, y],
            size: u => r * (0.65 + 1.65 * Math.sin(Math.PI * u)) * (1 - u ** 3),
            color: 'accent', color2: 'primary', color3: 'secondary',
            p: { age: u => u * 0.91, light: u => 1.3 * (1 - u) },
            alpha: u => Math.min(1, u * 9) * (1 - u * u),
          });
        }
      }
    }
    // Keep the loose smoke contiguous so the renderer can batch the puffs.
    for (const [at, x, y, r] of puffs) {
      fx.sprites({
        name: 'billows', at, count: 4 * fx.intensity, sprite: 'puff',
        from: { shape: 'disc', at: [x, y], r: r * 0.34 },
        life: [persistence * 0.64, persistence], speed: [curl * 0.5, curl * 2.4], gravity: -1.15,
        size: [r * 0.48, r * 1.12], sizeOver: u => (0.46 + 1.14 * Math.sin(Math.PI * u)) * (1 - u * u),
        color: ['accent', 'primary', 'secondary'], alpha: flat ? 0.56 : 0.6,
        alphaOver: u => Math.min(1, u * 9) * (1 - u * u),
      });
    }
    fx.sound('hit', { volume: 0.22 });
  },
  reduced(fx) {
    const { span, height, width, count } = fx.p as Record<'span' | 'height' | 'width' | 'count', number>;
    const n = Math.round(count);
    for (let i = 0; i < n; i++) {
      const lane = i / Math.max(1, n - 1);
      const bend = fx.rand.range(-0.22, 0.22);
      fx.ribbon({
        name: 'wake', dur: 1.84,
        path: (s, u) => arch(0.05 + 0.86 * s + 0.06 * u, span * (1 - lane * 0.21), height * (1 - lane * 0.39), bend, lane),
        width: u => width * Math.sqrt(fx.intensity) * Math.sin(Math.PI * u),
        taper: s => Math.sin(Math.PI * s) ** 0.7 * (0.88 + 0.12 * Math.sin(28 * s)),
        color: ['secondary', 'primary', 'accent', 'secondary'],
      });
    }
    fx.sound('hit', { volume: 0.22 });
  },
});
