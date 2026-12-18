import { defineEffect } from '../../core/index.ts';
import { ring } from '../../shapes/basic.ts';

function smooth(t: number) {
  const x = Math.max(0, Math.min(t, 1));
  return x * x * (3 - 2 * x);
}

export default defineEffect({
  id: 'destruction.tether-rift',
  title: 'Tether pulling a crack open',
  category: 'destruction',
  use: 'Place the origin on a fracture and point it toward the winch as a cable pulls one lip away from the other.',
  find: {
    en: ['taut line pulling crack wider', 'rope tears a fissure open', 'cable prying a split apart', 'tethered fracture'],
    zh: ['绷紧的绳索拉宽裂缝', '钢缆拉开裂口', '牵引撕裂', '绳索绷直'],
  },
  events: ['hit.heavy', 'attack.heavy'],
  timing: 'once',
  duration: 1.25,
  kind: 'branch',
  objects: ['cable', 'eyelet'],
  elemental: true,
  center: [0.55, 0],
  extent: 1.82,
  extentMax: 2.32,
  params: {
    length: { default: 1.62, min: 1.15, max: 2.12, about: 'Half the length of the split from the eyelet to each tip.' },
    gap: { default: 0.84, min: 0.48, max: 1.18, about: 'How far the cable pulls the lips apart at the middle.' },
    reach: { default: 2.18, min: 1.75, max: 2.72, about: 'Distance from the original fracture to the far end of the cable.' },
    gauge: { default: 0.105, min: 0.065, max: 0.16, about: 'Thickness of the cable and its fastening ring.' },
    tooth: { default: 0.19, min: 0.095, max: 0.28, about: 'Depth of the interlocking teeth along the split.' },
    pull: { default: 0.38, min: 0.22, max: 0.51, about: 'Fraction of the play spent hauling after the cable draws tight.' },
    count: { default: 11, min: 4, max: 22, about: 'Number of chips knocked loose as the lips separate.' },
  },
  variants: {
    winch: { about: 'A heavy copper hawser opens a broad gap with a slow pull.', colors: ['#ff9639', '#8d3e34', '#ffe288'], params: { gauge: 0.16, gap: 1.13, pull: 0.51, count: 18 } },
    filament: { about: 'A thin icy wire makes a quick, shallow split in a brittle surface.', colors: ['#6fdbff', '#4557b4', '#a6ffec'], speed: 1.32, params: { gauge: 0.07, tooth: 0.11, gap: 0.52, length: 1.27, pull: 0.24 } },
    fault: { about: 'A long serrated fault sheds a shower of chips under tension.', params: { tooth: 0.27, length: 2.1, reach: 1.81, count: 22 }, speed: 0.8, hue: 105 },
  },
  build(fx) {
    const { length, gap, reach, gauge, tooth, pull, count } = fx.p as Record<'length' | 'gap' | 'reach' | 'gauge' | 'tooth' | 'pull' | 'count', number>;
    const k = Math.sqrt(fx.intensity);
    const dur = fx.duration;
    const teeth = [0.35, -0.45, 0.92, -0.25, 0.3, -0.93, 0, -0.6, 0.71, -0.33, 0.84, 0.17, 0.53]
      .map((x, i) => i === 6 ? 0 : tooth * (x + 0.48 * (fx.rand.next() - 0.5)));
    const tension = (u: number) => smooth((u - 0.04) / 0.19);
    const load = (u: number) => smooth((u - 0.2) / pull);
    const weight = (u: number) => smooth(u / 0.105) * (1 - smooth((u - 0.73) / 0.24));
    const wire = (u: number) => smooth(u / 0.075) * (1 - smooth((u - 0.67) / 0.18));
    // Both lips share the same broken contour. The hauled lip takes most of the travel.
    function edge(s: number, u: number, side: number): [number, number] {
      const t = s * 12;
      const i = Math.min(11, Math.floor(t));
      const x = teeth[i]! + (teeth[i + 1]! - teeth[i]!) * (t - i);
      const aperture = Math.pow(1 - Math.abs(2 * s - 1), 0.82);
      const shift = (side > 0 ? 0.84 : -0.16) * gap * load(u) + side * 0.034;
      return [k * (x + shift * aperture), k * length * (2 * s - 1)];
    }
    const width = (s: number) => Math.pow(Math.max(0, Math.sin(Math.PI * s)), 0.52);
    const retreat = (u: number) => 1 - smooth((u - 0.81) / 0.15);
    const head = (u: number) => 0.5 + 0.5 * (0.38 + 0.62 * smooth(u / 0.4)) * retreat(u);
    for (const side of [-1, 1]) {
      for (const j of (side === 1 ? [2, 8, 10] : [3, 5, 9])) {
        const span = (0.31 + 0.37 * fx.rand.next()) * k;
        const rise = (j > 6 ? 1 : -1) * span * (0.48 + fx.rand.next() * 0.42);
        const start = 0.19 + pull * Math.abs(j - 6) / 7;
        fx.ribbon({ name: 'forks', dur, segments: 9,
          path: (s, u) => {
            const [x, y] = edge(j / 12, u, side);
            const jog = s < 1 / 3 ? s : s < 2 / 3 ? 1 - 2 * s : s - 1;
            return [x + side * span * s, y + rise * (s + jog * 0.86)];
          },
          head: u => smooth((u - start) / 0.18) * (1 - smooth((u - 0.72) / 0.12)), tail: 0,
          width: u => 0.072 * k * weight(u), taper: s => 1 - s,
          color: ['secondary', 'primary', 'accent'], glow: 0.25,
        });
      }
    }
    for (const side of [-1, 1]) {
      const lip = { dur, segments: 48, head, tail: (u: number) => 1 - head(u),
        path: (s: number, u: number) => edge(s, u, side), taper: width };
      fx.ribbon({ ...lip, name: 'fracture', color: 'secondary', width: u => k * 0.18 * weight(u), glow: 0 });
      fx.ribbon({ ...lip, name: 'rims', color: side > 0 ? 'primary' : 'accent',
        width: u => k * 0.094 * weight(u), glow: 0.36 });
    }
    const radius = 0.085 + gauge * 0.67;
    const eye = (u: number): [number, number] => [edge(0.5, u, 1)[0] + k * radius * 0.44 * wire(u), 0];
    const cable = {
      name: 'cable', dur, segments: 24, head: (u: number) => 1 - smooth((u - 0.67) / 0.16), tail: 0, taper: () => 1,
      path: (s: number, u: number): [number, number] => {
        const start = eye(u)[0] + k * radius * 0.65 * wire(u);
        const end = k * (reach - 0.45 * (1 - tension(u)) - 0.31 * (1 - load(u)));
        const sag = (1 - tension(u)) * 0.37 * Math.sin(Math.PI * s);
        return [start + (end - start) * s, k * (0.14 * s - sag)];
      },
    };
    fx.ribbon({ ...cable, width: u => k * gauge * 1.28 * wire(u), color: 'secondary', glow: 0 });
    fx.ribbon({ ...cable, width: u => k * gauge * 0.73 * wire(u), color: ['accent', 'core', 'accent'], glow: 0.4 });
    fx.shape(ring, { name: 'eyelet', dur, pos: eye, size: u => radius * 2.08 * k * wire(u),
      color: 'accent', color2: 'primary', p: { radius: 0.45, width: 0.285 }, glow: 0.26 });
    fx.sprites({ name: 'chips', sprite: 'shard', at: dur * (0.2 + 0.46 * pull), emit: dur * 0.12,
      from: { shape: 'disc', r: 0.16 * k }, count: count * fx.intensity, life: [0.23, 0.43],
      speed: [1.1 * k, 3.4 * k], drag: 2.9, gravity: 4.6 * k, size: [0.038 * k, 0.082 * k],
      aspect: [1.2, 2.2], sizeOver: u => 1 - u * u, color: ['accent', 'primary', 'secondary'], glow: 0.22 });
    fx.sound('hit', { at: dur * 0.2, pitch: 1.54, volume: 0.35 });
    fx.sound('hit', { at: dur * (0.2 + 0.46 * pull), pitch: 0.68, volume: 0.72 });
    fx.feel({ at: dur * (0.2 + 0.46 * pull), shake: 0.11 });
  },
});
