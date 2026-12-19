import { defineEffect, ease, keys } from '../../core/index.ts';
import { bevelStar, lever } from '../../shapes/brass-handle-glint.ts';

export default defineEffect({
  id: 'light.brass-handle-glint',
  title: 'Brass handle catching light',
  category: 'light',
  use: 'Place at the centre of a door handle when a passing reflection draws attention to an unlocked door.',
  find: {
    en: ['brass handle catching light', 'door lever glint', 'sunbeam on polished door hardware', 'shining brass door handle', 'keyhole plate reflection'],
    zh: ['黄铜把手反光', '门把手闪光', '阳光掠过铜门柄', '锁孔面板亮光'],
  },
  events: ['pickup.item'],
  timing: 'once', duration: 1.5, extent: 1.65, extentMax: 2.28,
  kind: 'glints', objects: ['handle'],
  params: {
    radius: { default: 1.58, min: 1.1, max: 1.95, about: 'Overall scale of the door fitting and its glints.' },
    plate: { default: 0.33, min: 0.26, max: 0.42, about: 'Half-width of the oval keyhole plate relative to the fitting.' },
    grip: { default: 0.122, min: 0.085, max: 0.16, about: 'Thickness of the turned brass grip.' },
    curl: { default: 0.115, min: 0.025, max: 0.25, about: 'Upturn at the end of the lever.' },
    ribs: { default: 4, min: 2, max: 7, about: 'Number of grooves on the cuff beside the spindle.' },
    beam: { default: 0.2, min: 0.11, max: 0.32, about: 'Width of the passing window reflection.' },
    sweep: { default: 0.84, min: 0.62, max: 1.04, about: 'Seconds for the reflection to cross the handle.' },
    flare: { default: 0.43, min: 0.23, max: 0.58, about: 'Length of the rays on the polished edges.' },
  },
  variants: {
    antique: { about: 'A slender curved lever with a slow amber reflection on aged brass.', colors: ['#c78a34', '#763f21', '#ffe39b', '#fffbe6'], params: { curl: 0.24, grip: 0.09, plate: 0.4, sweep: 1.02, flare: 0.3 } },
    chrome: { about: 'A narrow white streak flashes across a straight chrome handle.', colors: ['#8da9c1', '#314b66', '#d6faff', '#ffffff'], params: { curl: 0.03, beam: 0.12, sweep: 0.64, ribs: 2, flare: 0.56 } },
    copper: { about: 'A broad rosy highlight rolls over a heavy copper grip with a finely ribbed cuff.', colors: ['#df7048', '#773229', '#ffc497', '#fff2ce'], params: { grip: 0.157, ribs: 7, beam: 0.31, plate: 0.28 } },
  },
  build(fx) {
    const { radius, plate, grip, curl, ribs, beam, sweep, flare } = fx.p as Record<'radius' | 'plate' | 'grip' | 'curl' | 'ribs' | 'beam' | 'sweep' | 'flare', number>;
    const size = radius * Math.sqrt(fx.intensity);
    const p = { plate, grip, curl, ribs: Math.round(ribs), phase: fx.rand.next() * 6.28, beam };
    const fit = keys([0, 0], [0.115, 1], [0.81, 1], [0.96, 0]);
    const toned = fx.recoloured('handle');
    fx.shape(lever, {
      name: 'handle', dur: fx.duration, size: u => size * ease.smooth(fit(u)), glow: 0,
      color: toned ? 'primary' : 'gold', color2: 'secondary', color3: toned ? 'accent' : 'core', p: { ...p, tinted: toned ? 1 : 0 },
    });
    const start = 0.18;
    const tint = fx.recoloured('reflection');
    fx.shape(lever, {
      name: 'reflection', at: start, dur: sweep, size, glow: 0.48,
      color: tint ? 'primary' : 'gold', color2: tint ? 'accent' : 'gold', color3: tint ? 'core' : 'light',
      p: { ...p, polish: fx.reduced ? 2 : 1, travel: u => fx.reduced ? 0.12 : -1.47 + 2.94 * u },
    });
    // Solve the oblique sweep at each nick so each sparkle stays on the metal.
    const tilt = fx.rand.next() * 0.32 - 0.16;
    const catches = [
      [-0.5 - 0.62 * plate, 0.375, 0.65], [-0.49, 0.32, 0.46],
      [0.16, 0.135 - 0.36 * curl + 0.72 * grip, 1], [0.73, 0.135 + curl + 0.72 * grip, 0.69],
    ] as const;
    for (const [x, y, strength] of fx.reduced ? [catches[2]] : catches) {
      const peak = start + sweep * (0.5 + (x - 0.26 * y) / 2.94);
      const life = sweep * (0.22 + strength * 0.23);
      const spark = size * flare * strength * (fx.reduced ? 0.52 : 1);
      fx.shape(bevelStar, {
        name: 'glints', pos: [x * size, y * size], at: peak - life * 0.42, dur: life,
        size: keys([0, 0], [0.42, spark], [0.55, spark * 0.82], [1, 0]), rot: u => tilt + (fx.reduced ? 0 : 0.31 * u),
        color: fx.recoloured('glints') ? 'primary' : 'gold', color2: fx.recoloured('glints') ? 'accent' : 'gold',
        color3: fx.recoloured('glints') ? 'core' : 'light', glow: 0.75,
      });
    }
    fx.sound('chime', { at: start + sweep * 0.54, volume: 0.2, pitch: 1.45 });
  },
});
