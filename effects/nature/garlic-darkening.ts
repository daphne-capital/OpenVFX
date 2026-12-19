import { defineEffect, ease } from '../../core/index.ts';
import { agingClove } from '../../shapes/garlic-darkening.ts';

const unit = (v: number) => Math.min(1, Math.max(0, v));

export default defineEffect({
  id: 'nature.garlic-darkening',
  title: 'Garlic cloves darken from the base',
  category: 'nature',
  use: 'Center on a batch of garlic as a dark stain creeps from each cut root to the curled tip.',
  find: {
    en: ['garlic cloves darken from base', 'garlic turning black from the root', 'black garlic fermentation', 'scorched garlic cloves', 'garlic rot spreading upward'],
    zh: ['蒜瓣从根部变黑', '大蒜逐渐发黑', '黑蒜发酵', '蒜瓣烤焦', '蒜瓣根部腐烂'],
  },
  events: ['pickup.item'],
  timing: 'once', duration: 2.6,
  extent: 1.92, extentMax: 2.6,
  kind: 'sweep', objects: ['cloves', 'roots'],
  params: {
    count: { default: 3, min: 1, max: 4, about: 'Number of peeled cloves in the fan.' },
    length: { default: 1.34, min: 1.08, max: 1.55, about: 'Half-height of the largest clove before it shrivels.' },
    breadth: { default: 0.7, min: 0.54, max: 0.82, about: 'Half-width of the plump end of each wedge.' },
    spacing: { default: 0.96, min: 0.79, max: 1.2, about: 'Distance between neighbouring cloves in the fan.' },
    curl: { default: 0.54, min: 0.25, max: 0.72, about: 'Bend of the pointed ends in clove widths.' },
    travel: { default: 1.56, min: 0.94, max: 1.72, about: 'Seconds for the stain to climb a single clove.' },
    depth: { default: 0.82, min: 0.49, max: 0.95, about: 'How much the flesh darkens behind the leading edge.' },
    grain: { default: 0.105, min: 0.025, max: 0.2, about: 'Unevenness of the stain as it follows the fibres.' },
  },
  variants: {
    blackGarlic: {
      about: 'A slow, deep fermentation with bold amber seams on a pair of cloves.',
      params: { count: 2, breadth: 0.81, depth: 0.94, grain: 0.05, travel: 1.7 },
      colors: ['#e3ad68', '#78443a', '#c77942', '#fff1cf'], speed: 0.72,
    },
    singed: {
      about: 'A single curled clove catches quickly and browns at the edges.',
      params: { count: 1, curl: 0.7, length: 1.54, breadth: 0.82, travel: 0.97, depth: 0.62 },
      colors: ['#ffc567', '#ac5424', '#f47832', '#fff3ce'], speed: 1.32,
    },
    blight: {
      about: 'A ragged olive stain spreads through four narrow cloves.',
      params: { count: 4, breadth: 0.57, spacing: 0.81, grain: 0.2, curl: 0.29, travel: 1.28 },
      colors: ['#c8d875', '#473647', '#7da548', '#fffae3'],
    },
  },
  build(fx) {
    const { count, length, breadth, spacing, curl, travel, depth, grain } = fx.p as Record<
      'count' | 'length' | 'breadth' | 'spacing' | 'curl' | 'travel' | 'depth' | 'grain', number>;
    const customSkin = fx.recoloured('cloves');
    const n = Math.round(count);
    const scale = Math.sqrt(fx.intensity);
    const close = (u: number) => 1 - ease.smooth(unit((u - 0.795) / 0.176));
    // Draw the smaller outside wedges behind the full central ones.
    for (let i = 0; i < n; i++) {
      const index = i % 2 === 0 ? i / 2 : n - (i + 1) / 2;
      const slot = index - (n - 1) * 0.5;
      const side = slot / Math.max(1, (n - 1) * 0.5);
      const mass = (1 - 0.19 * Math.abs(side)) * (0.96 + 0.08 * fx.rand.next());
      const tilt = -side * 0.32 + (fx.rand.next() - 0.5) * 0.16;
      const bend = (slot < 0 ? 1 : -1) * curl * (0.85 + 0.15 * fx.rand.next());
      const phase = fx.rand.next() * 6.28;
      const delay = 0.11 + 0.18 * (side + 1) / 2 + 0.036 * fx.rand.next();
      const progress = (u: number) => unit((u * fx.duration - delay) / travel);
      const front = (u: number) => -0.065 + 1.29 * progress(u);
      const k = (u: number) => scale * close(u) * mass * (1 - (fx.reduced ? 0 : 0.085) * progress(u));
      const row = 0.29 * Math.abs(side) - 0.14 + 0.055 * (fx.rand.next() - 0.5);
      const pose = {
        pos: (u: number): [number, number] => [slot * spacing * scale * close(u), row * scale * close(u)],
        size: [(u: number) => breadth * k(u), (u: number) => length * k(u)] as const,
        rot: tilt, glow: 0, dur: fx.duration,
      };
      const material = { bend, phase, front, grain, depth };
      fx.shape(agingClove, {
        ...pose, name: 'cloves', color: customSkin ? 'primary' : 'core',
        color2: customSkin ? 'secondary' : 'primary', color3: customSkin ? 'accent' : 'secondary',
        p: { ...material, pass: 0, panels: customSkin ? 1 : 0 },
      });
      fx.shape(agingClove, { ...pose, name: 'stain', color: 'primary', color2: 'secondary', color3: 'accent', p: { ...material, pass: 1 } });
      fx.shape(agingClove, { ...pose, name: 'roots', color: 'accent', color2: 'secondary', color3: 'primary', p: { ...material, pass: 2 } });
    }
    fx.sound('hit', { at: 0.08, volume: 0.14, pitch: 0.72 });
  },
});
