import { defineEffect, ease, fall, keys, ramp } from '../../core/index.ts';
import type { Fx, Vec2 } from '../../core/index.ts';
import { staticWeave } from '../../shapes/fabric-static.ts';

type Param = 'span' | 'threads' | 'bend' | 'shine' | 'count' | 'gap' | 'weight' | 'linger' | 'grains' | 'hop';

function discharge(fx: Fx<Param>, calm: boolean): void {
  const p = fx.p;
  const k = Math.sqrt(fx.intensity);
  const flat = fx.look.solid > 0;
  const width = p.span;
  const height = 0.51 * width;
  const amount = Math.max(3, Math.round(p.count * k * (calm ? 0.52 : 1)));
  // Invert the drape in the weave shader so each strike starts on a yarn crossing.
  function surface(x: number, row: number): Vec2 {
    const a = x - 0.055 * row;
    return [width * a, height * (row + p.bend * Math.sin(4.2 * a + 0.45) + 0.11 * a)];
  }
  fx.shape(staticWeave, {
    name: 'cloth', dur: 1.08, size: [width, height], color: 'secondary', color2: 'primary', color3: 'accent', glow: 0,
    p: {
      threads: p.threads, bend: p.bend, shine: p.shine,
      reveal: keys([0, 0.03], [0.09, 1], [0.81, 1], [1, -0.05]),
      sweep: calm ? 0.12 : ramp(-1.05, 1.25),
    },
  });

  // Draw all the airborne specks together above the filaments so they share a particle batch.
  const specks: (() => void)[] = [];
  for (let i = 0; i < amount; i++) {
    const phase = (i + fx.rand.range(0.05, 0.95)) / amount;
    const column = calm ? fx.rand.range(-0.66, 0.66) : (phase - 0.5) * 1.27 + fx.rand.range(-0.12, 0.12);
    const row = i % 3 === 0 ? fx.rand.range(-0.46, 0.18) : fx.rand.range(0.39, 0.55);
    const origin = surface((Math.floor(column * p.threads) + 0.5) / p.threads,
      (Math.floor(row * p.threads * 0.51) + 0.5) / (p.threads * 0.51));
    const at = 0.066 + 0.65 * phase;
    const dur = calm ? 0.31 : p.linger * fx.rand.range(0.8, 1.12);
    const side = i % 2 ? -1 : 1;
    const reach = width * p.gap * fx.rand.range(0.62, 1.18);
    const angle = fx.rand.range(-0.85, 0.85);
    const dx = Math.cos(angle) * side * reach;
    const dy = Math.sin(angle) * reach;
    const arch = fx.rand.range(0.24, 0.55);
    const teeth = [0, 0.15, -0.09, 0.13, -0.12, 0.05, 0];
    const path = (s: number, u: number): Vec2 => {
      const q = s * 6;
      const j = Math.min(5, Math.floor(q));
      const tooth = (teeth[j] ?? 0) * (1 - q + j) + (teeth[j + 1] ?? 0) * (q - j);
      const kink = tooth * (calm ? 0.7 : 1.15 - 0.6 * u);
      return [origin[0] + dx * s - dy * kink, origin[1] + dy * s + reach * (kink + arch * 4 * s * (1 - s))];
    };
    const line = p.weight * k * (flat ? 1.15 : 1);
    const taper = (s: number): number => 0.45 + 0.55 * Math.sin(Math.PI * s);
    const snap = keys([0, 0.25], [0.14, 1], [0.4, 0.81], [0.96, 0]);
    const head = (u: number): number => ease.outCubic(Math.min(1, u * 4));
    fx.ribbon({
      name: 'arcs', at, dur, path, head, tail: 0, taper, segments: 12,
      width: u => 1.78 * line * snap(u), glow: 0.65,
      color: fx.recoloured('arcs') ? ['primary', 'accent', 'core', 'primary'] : ['accent', 'core', 'light', 'accent'],
    });
    const radius = (0.095 + 2.8 * p.weight) * k * fx.rand.range(0.77, 1.34);
    const tip = path(1, 0);
    specks.push(() => {
      fx.sprites({
        name: 'contacts', at: at - 0.018, life: dur + 0.025, from: { shape: 'point', at: origin },
        count: 1, sprite: 'flare', size: radius, rot: angle, sizeOver: keys([0, 0], [0.2, 1], [0.47, 0.72], [1, 0]),
        color: ['primary', 'core', 'accent'], glow: 0.85,
      });
      fx.sprites({
        name: 'flecks', at: at + 0.025, from: { shape: 'point', at: tip },
        count: p.grains * fx.intensity, sprite: 'mote', life: [0.17, 0.32],
        dir: Math.PI / 2, spread: 1.45, speed: [0.45 * p.hop, p.hop], gravity: 6.8 * p.hop,
        size: [0.043, 0.081], sizeOver: fall(0.32), color: ['core', 'accent', 'primary'], glow: 0.78,
      });
    });
  }
  for (const draw of specks) draw();
  fx.sound('zap', { at: 0.09 });
}

export default defineEffect({
  id: 'ambient.fabric-static', title: 'Tiny static sparks on fabric', category: 'ambient',
  use: 'Place at the centre of a rubbed sleeve or blanket to send little snaps of electricity across the weave.',
  find: {
    en: ['tiny static sparks on fabric', 'cloth static discharge', 'electric lint', 'sweater sparks', 'blanket crackle'],
    zh: ['织物静电火花', '衣物摩擦静电', '毛衣放电', '毯子噼啪声'],
  },
  events: ['hit.light'], timing: 'once', duration: 1.2, extent: 2.25, extentMax: 3.4,
  kind: 'branch', objects: ['cloth'],
  params: {
    span: { default: 1.95, min: 1.25, max: 2.55, about: 'Half-width of the field of charged threads.' },
    threads: { default: 17, min: 10, max: 24, about: 'Number of yarn crossings per half-width.' },
    bend: { default: 0.17, min: 0.04, max: 0.26, about: 'Depth of the undulation along the cloth.' },
    shine: { default: 0.48, min: 0.12, max: 0.95, about: 'Strength of the sheen moving over the yarn.' },
    count: { default: 17, min: 8, max: 26, about: 'Number of contact points that discharge in succession.' },
    gap: { default: 0.21, min: 0.12, max: 0.31, about: 'Distance a spark jumps as a share of the field width.' },
    weight: { default: 0.038, min: 0.024, max: 0.058, about: 'Thickness of a live filament and size of its contact star.' },
    linger: { default: 0.19, min: 0.13, max: 0.27, about: 'Seconds a filament stays charged before it dwindles.' },
    grains: { default: 3, min: 1, max: 9, about: 'Loose specks kicked up by each snap.' },
    hop: { default: 1.9, min: 0.8, max: 4.2, about: 'Launch speed of loose fibres or grains.' },
  },
  variants: {
    shimmer: {
      about: 'A bright ripple of fine violet sparks skims closely woven silk.',
      colors: ['#8757ea', '#402174', '#62faff'], params: { shine: 0.93, threads: 23, count: 24, linger: 0.25, bend: 0.24 },
    },
    silkClimb: {
      about: 'Shimmering pearl zigzags climb a sleeve of finely woven blue silk.',
      colors: ['#698eed', '#30215f', '#a2fff5'], speed: 0.76,
      parts: {
        cloth: { rotation: Math.PI / 2 }, arcs: { rotation: Math.PI / 2 },
        flecks: { off: true }, contacts: { rotation: Math.PI / 2, size: 0.46 },
      },
      params: { span: 2.3, threads: 24, bend: 0.09, shine: 0.69, count: 16, gap: 0.31, weight: 0.055, linger: 0.27 },
    },
    jumpingSand: {
      about: 'Amber grains hop above a sandy surface as short static arcs strike between them.',
      particleSize: 1.8,
      parts: { cloth: { off: true }, flecks: { colors: ['#a74e16', '#e68d25', '#ffdc76'], blend: 'normal' } },
      colors: ['#ffc059', '#cc651e', '#fff1a2'], params: { grains: 9, hop: 4.1, gap: 0.23, bend: 0.05, count: 23, weight: 0.052 },
    },
    wool: {
      about: 'Sparse, thick blue snaps leap across the coarse yarn of a wool blanket.',
      colors: ['#4879a8', '#17265a', '#84eaff'], params: { threads: 10, weight: 0.056, count: 9, gap: 0.29, shine: 0.22 },
    },
  },
  build: fx => discharge(fx, false),
  reduced: fx => discharge(fx, true),
});
