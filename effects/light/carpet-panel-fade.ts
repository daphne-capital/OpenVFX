import { defineEffect } from '../../core/index.ts';
import { carpetPanel } from '../../shapes/light-carpet-panel-fade.ts';

export default defineEffect({
  id: 'light.carpet-panel-fade',
  title: 'Dimming panel light on carpet',
  category: 'light',
  use: 'Place on the floor below a glowing panel as it powers down and its last light leaves the carpet fibres.',
  find: {
    en: ['dimming panel light on carpet', 'rectangle of light fading on a rug', 'screen glow dying on carpet pile', 'overhead panel dims on soft flooring'],
    zh: ['地毯上的面板灯光渐暗', '地毯绒毛上的矩形光斑消退', '屏幕映在地毯上的光熄灭'],
  },
  events: ['scene.change'],
  timing: 'once', duration: 1.6, extent: 2.55, extentMax: 3.35,
  kind: 'glow', objects: ['pile'], elemental: true,
  params: {
    span: { default: 3.2, min: 2.1, max: 4.2, about: 'Width in units across the middle of the panel projection.' },
    depth: { default: 0.43, min: 0.24, max: 0.66, about: 'Front to back reach of the light relative to the projection box.' },
    skew: { default: 0.085, min: -0.13, max: 0.13, about: 'Sideways offset of the far edge from the centre line.' },
    feather: { default: 0.12, min: 0.045, max: 0.19, about: 'Width of diffuse light spilling past the panel edges.' },
    grain: { default: 18, min: 10, max: 28, about: 'Number of carpet tufts per half width of the projection box.' },
    nap: { default: 1, min: 0.62, max: 1.3, about: 'Length of the hooked tips that catch the light.' },
    hold: { default: 0.07, min: 0.01, max: 0.32, about: 'Fraction of the play at full brightness before dimming starts.' },
    falloff: { default: 1.15, min: 0.72, max: 2.1, about: 'How quickly the panel loses brightness after the hold.' },
  },
  variants: {
    nightScreen: {
      about: 'A narrow blue bedside screen reflection sinks quickly into fine pile.',
      params: { span: 2.5, depth: 0.25, grain: 26, skew: -0.11, falloff: 1.9 },
      colors: ['#5191f5', '#383293', '#acdfff'], speed: 1.24,
    },
    readingLamp: {
      about: 'A broad warm rectangle lingers over the long loops of a thick rug.',
      params: { depth: 0.6, nap: 1.28, grain: 11, feather: 0.18, hold: 0.23 },
      colors: ['#ffb341', '#934335', '#fff4bb'], speed: 0.77,
    },
    stripPanel: {
      about: 'A long, sharply focused overhead strip cuts out over a hallway runner.',
      params: { span: 4.15, depth: 0.24, feather: 0.05, skew: 0.02, falloff: 2 }, speed: 1.6,
    },
  },
  build(fx) {
    const { span, depth, skew, feather, grain, nap, hold, falloff } = fx.p as Record<
      'span' | 'depth' | 'skew' | 'feather' | 'grain' | 'nap' | 'hold' | 'falloff', number>;
    const size = span / 1.28 * Math.sqrt(fx.intensity);
    const power = (u: number) => {
      const t = Math.max(0, Math.min(1, (u - hold) / (0.94 - hold)));
      return Math.pow(1 - t * t * (3 - 2 * t), falloff);
    };
    const projection = { depth, skew, feather, grain, nap, salt: fx.rand.range(1, 42), power };
    const ground = { space: 'ground' as const, size, dur: 1.6 };
    const solid = fx.look.solid > 0;
    // Flat styles lose coverage at the edges rather than rescaling the weave.
    const lastLight = (u: number) => Math.min(1, power(u) * 12);
    fx.shape(carpetPanel, {
      ...ground, name: 'spill', color: 'secondary', color2: 'primary', glow: 0.52,
      alpha: solid ? lastLight : u => Math.pow(power(u), 1.6), p: { ...projection, pass: 0 },
    });
    fx.shape(carpetPanel, {
      ...ground, name: 'panel', color: 'primary', color2: 'secondary', color3: 'accent', glow: 0.34,
      alpha: solid ? lastLight : power, p: { ...projection, pass: 1 },
    });
    fx.shape(carpetPanel, {
      ...ground, name: 'pile', color: 'accent', color2: 'secondary', color3: 'core', glow: 0.08,
      alpha: solid ? lastLight : u => Math.pow(power(u), 0.84), p: { ...projection, pass: 2 },
    });
    fx.sound('hit', { volume: 0.09 });
  },
});
