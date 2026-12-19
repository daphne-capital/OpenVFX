import { defineEffect, keys } from '../../core/index.ts';
import { glazeProfile } from '../../shapes/clay-glaze.ts';

export default defineEffect({
  id: 'shadow.clay-glaze',
  title: 'Black glaze reveals a clay vase',
  category: 'shadow',
  use: 'Play at the centre of a pottery reward as wet black glaze picks out its silhouette from lip to foot.',
  find: {
    en: ['black glaze reveals clay silhouette', 'glaze a pottery vase', 'wet ceramic coating', 'black lacquer runs down a jar', 'reveal a clay vessel'],
    zh: ['黑釉显出陶器轮廓', '陶瓶上釉', '湿润的釉面反光', '黑釉沿罐身流下', '陶器显形'],
  },
  events: ['achievement', 'chest.open'],
  timing: 'once', duration: 2.4, extent: 1.85, extentMax: 2.5,
  kind: 'sweep', objects: ['clay'],
  params: {
    radius: { default: 1.8, min: 1.2, max: 2.45, about: 'Half-size of the vase and glaze in scene units.' },
    belly: { default: 0.65, min: 0.45, max: 0.83, about: 'Width at the fullest part of the thrown clay.' },
    neck: { default: 0.24, min: 0.14, max: 0.35, about: 'Radius of the neck below the flared lip.' },
    sweep: { default: 1.35, min: 0.8, max: 1.65, about: 'Seconds for the glaze to reach the foot.' },
    runs: { default: 5, min: 2, max: 9, about: 'Number of rivulets across the broadest part of the pot.' },
    depth: { default: 0.2, min: 0.08, max: 0.36, about: 'Length of the tongues of glaze at the wet edge.' },
    gloss: { default: 0.9, min: 0.45, max: 1.55, about: 'Width of the light reflected in the wet surface.' },
  },
  variants: {
    inkBottle: { about: 'A small, narrow ink bottle with a swift black wash.', params: { radius: 1.32, belly: 0.48, neck: 0.15, sweep: 0.86, runs: 3 } },
    celadon: { about: 'A round jade pot with a broad mouth and a smooth, pale green glaze.', colors: ['#b7edce', '#286e67', '#86cbb1', '#edfff6'], params: { belly: 0.8, neck: 0.34, depth: 0.09, gloss: 1.4 } },
    oxblood: { about: 'Deep red glaze forms long streaks over a tall copper earthenware jar.', colors: ['#f49455', '#78172b', '#fbc87d', '#ffedd2'], params: { belly: 0.54, sweep: 1.62, depth: 0.35, runs: 7, gloss: 0.6 } },
  },
  build(fx) {
    const { radius, belly, neck, sweep, runs, depth, gloss } = fx.p as Record<'radius' | 'belly' | 'neck' | 'sweep' | 'runs' | 'depth' | 'gloss', number>;
    const r = radius * Math.sqrt(fx.intensity);
    const phase = fx.rand.angle();
    const size = keys([0, r * 0.92], [0.14, r], [0.77, r], [0.83, r * 0.94], [0.95, 0]);
    const front = keys([0, 1.14], [sweep / 2.4, -0.92], [0.78, -0.96]);
    const common = { belly, neck, phase, front, runs: Math.round(runs), depth, gloss,
      shift: fx.reduced ? 0 : keys([0, -0.16], [0.49, -0.025], [0.74, 0.265], [0.87, 0.28]) };
    fx.shape(glazeProfile, {
      name: 'clay', size, dur: 2.4, glow: 0, color: 'primary', color2: 'secondary', color3: 'accent',
      p: { ...common, layer: 0 },
    });
    fx.shape(glazeProfile, {
      name: 'glaze', size, dur: 2.4, glow: 0, color: 'secondary', color2: 'primary', color3: 'accent',
      p: { ...common, layer: 1, tone: fx.recoloured('glaze') ? 1 : 0.075 },
    });
    fx.shape(glazeProfile, {
      name: 'reflections', size, dur: 2.4, glow: 0, color: 'accent', color2: 'primary', color3: 'core',
      p: { ...common, layer: 2 },
    });
    fx.sound('sweep', { volume: 0.24, pitch: 0.72 });
    fx.sound('hit', { at: sweep, volume: 0.11, pitch: 1.45 });
  },
});
