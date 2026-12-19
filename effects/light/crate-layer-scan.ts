import { clamp01, defineEffect, ease } from '../../core/index.ts';
import { cargoReader, cargoSlices, freightCase } from '../../shapes/crate-layer-scan.ts';

export default defineEffect({
  id: 'light.crate-layer-scan',
  title: 'Crate scanned in layers',
  category: 'light',
  use: 'Play at the centre of a cargo crate when a scanner checks its contents one layer at a time.',
  find: {
    en: ['crate scanned in layers', 'cargo x-ray scan', 'box scanner', 'layer by layer inspection', 'shipping crate scan beam'],
    zh: ['分层扫描货箱', '木箱逐层扫描', '货物安检', '箱子扫描光束'],
  },
  events: ['ui.confirm'],
  timing: 'once', duration: 1.8, extent: 1.8, extentMax: 2.4,
  kind: 'sweep', objects: ['crate'],
  params: {
    radius: { default: 1.8, min: 1.25, max: 2.4, about: 'Half-size of the inspection field in game units.' },
    layers: { default: 5, min: 3, max: 8, about: 'Number of cross sections registered on the gauges.' },
    width: { default: 0.052, min: 0.039, max: 0.078, about: 'Thickness of the scanning blade relative to the field.' },
    overhang: { default: 0.115, min: 0.065, max: 0.18, about: 'Distance the two reader heads stand out from the crate.' },
    brace: { default: 0.075, min: 0.04, max: 0.125, about: 'Width of the crossed battens on each panel.' },
    sweep: { default: 1.08, min: 0.72, max: 1.25, about: 'Seconds for the reader to reach the lowest layer.' },
  },
  variants: {
    express: { about: 'Check a small parcel with three broad passes.', params: { radius: 1.35, layers: 3, width: 0.073, sweep: 0.74 }, speed: 1.3 },
    fine: { about: 'Resolve a dense stack of fine slices for detailed inspection.', params: { layers: 8, width: 0.039, sweep: 1.23, overhang: 0.08 }, colors: ['#42dabd', '#18517e', '#ffe58e'] },
    quarantine: { about: 'Flag suspect freight with a wide amber scan and reinforced panels.', params: { brace: 0.12, overhang: 0.17, width: 0.07 }, colors: ['#ff8a32', '#692947', '#ffdb58'] },
  },
  build(fx) {
    const { radius, layers, width, overhang, brace, sweep } = fx.p as Record<'radius' | 'layers' | 'width' | 'overhang' | 'brace' | 'sweep', number>;
    const count = Math.round(layers);
    const grain = fx.rand.range(0.1, 8);
    const reach = radius * Math.sqrt(fx.intensity);
    const start = 0.17;
    const dur = fx.duration;
    const size = (u: number) => reach * ease.outCubic(clamp01(u / 0.12)) * ease.smooth(clamp01((0.94 - u) / 0.15));
    // Dwell briefly at each plane, then move to the next without jumping.
    const progress = (u: number) => {
      const t = clamp01((u * dur - start) / sweep);
      return fx.reduced ? t : t + 0.105 * Math.sin(t * count * 2 * Math.PI) / count;
    };
    fx.shape(freightCase, {
      name: 'crate', size, dur, color: 'primary', color2: 'secondary', color3: 'accent',
      p: { brace, grain, scan: progress },
    });
    fx.shape(cargoSlices, {
      name: 'slices', size, dur, color: 'secondary', color2: 'accent', color3: 'core',
      p: { scan: progress, layers: count, overhang, line: width },
    });
    fx.shape(cargoReader, {
      name: 'reader', size, dur, color: 'primary', color2: 'core', color3: 'accent',
      glow: fx.reduced ? 0.1 : 0.48,
      p: { scan: progress, line: width, overhang, soft: fx.reduced ? 0 : fx.look.edge },
    });
    fx.sound('sweep', { at: start, volume: 0.38 });
    fx.sound('hit', { at: start + sweep, volume: 0.16 });
  },
});
