import { defineEffect, ease, keys } from '../../core/index.ts';
import { pilotFlame } from '../../shapes/pilot-flame.ts';

const smooth = (u: number) => ease.smooth(Math.min(1, Math.max(0, u)));

export default defineEffect({
  id: 'fire.blue-to-yellow',
  title: 'Blue flame growing to yellow',
  category: 'fire',
  use: 'Place at a burner or wick as a blue pilot catches and grows into a tall yellow flame.',
  find: {
    en: ['blue flame growing to yellow', 'pilot light flares up', 'blue fire turning yellow', 'single flame changing colour', 'gas burner ignition'],
    zh: ['蓝色火苗长大变黄', '蓝火变黄火', '引火苗窜起', '燃气灶点火'],
  },
  events: ['charge.release'],
  timing: 'once', duration: 2, center: [0, 1.18], extent: 1.72, extentMax: 2.52,
  kind: 'flame', objects: [], elemental: true,
  params: {
    height: { default: 2.42, min: 1.7, max: 3.05, about: 'Peak height above the burner in units.' },
    width: { default: 1.08, min: 0.72, max: 1.38, about: 'Width of the fully fed flame at its belly.' },
    pilot: { default: 0.36, min: 0.22, max: 0.58, about: 'Starting height as a fraction of the full flame.' },
    ignition: { default: 0.48, min: 0.33, max: 0.61, about: 'Fraction of the play when the colour front crosses the belly.' },
    curl: { default: 0.78, min: 0.24, max: 1.21, about: 'Sideways curl of the rising tip.' },
    flicker: { default: 2.15, min: 1, max: 3.8, about: 'Travelling folds per second.' },
    heart: { default: 0.43, min: 0.26, max: 0.61, about: 'Height of the bright inner cone relative to the mantle.' },
    sparks: { default: 12, min: 4, max: 24, about: 'Number of flecks shed as the flame surges.' },
  },
  variants: {
    blueToYellow: { about: 'Use a cobalt pilot and a bright yellow crown regardless of the scene palette.', colors: ['#1264ff', '#ffda14', '#44dfff', '#fff7bb'], params: { ignition: 0.56, curl: 1.08 } },
    candle: { about: 'A small quiet flame for a candle catching slowly.', scale: 0.73, speed: 0.8, params: { width: 0.74, sparks: 4, flicker: 1.15, curl: 0.26, heart: 0.55 } },
    flareUp: { about: 'A wide, quick flare that sheds a shower of hot flecks.', speed: 1.38, params: { width: 1.36, ignition: 0.34, sparks: 24, pilot: 0.24, flicker: 3.4 } },
  },
  build(fx) {
    const { height, width, pilot, ignition, curl, flicker, heart, sparks } = fx.p as Record<
      'height' | 'width' | 'pilot' | 'ignition' | 'curl' | 'flicker' | 'heart' | 'sparks', number>;
    const k = Math.sqrt(fx.intensity);
    const start = fx.rand.angle();
    const motion = fx.reduced ? 0.2 : 1;
    const phase = (u: number) => start + u * fx.duration * flicker * Math.PI * 2 * motion;
    const heat = (u: number) => smooth((u - ignition + 0.2) / 0.4);
    const burn = (u: number) => smooth(u / 0.105) * (1 - smooth((u - 0.76) / 0.21));
    const feed = (u: number) => pilot + (1 - pilot) * smooth((u - 0.14) / 0.52);
    const tall = (u: number) => height * k * burn(u) * feed(u) * (1 + 0.045 * motion * Math.sin(phase(u))) / 1.68;
    const wide = (u: number) => width * k * burn(u) * Math.sqrt(feed(u));
    const lean = Math.max(-0.32, Math.min(0.32, fx.look.wind * 0.03));
    fx.sprites({
      name: 'sparks', sprite: 'spark', count: sparks * fx.intensity, at: ignition * fx.duration, emit: 0.24,
      from: { shape: 'box', w: width * k * 0.9, h: 0.22 * k, at: [0, height * k * 0.44] },
      speed: [1.4 * k, 2.9 * k], dir: Math.PI / 2, spread: 1.95, gravity: -3.4 * k, drag: 1.4,
      life: [0.23, 0.46], size: [0.052 * k, 0.092 * k], aspect: [1.3, 2.6],
      sizeOver: keys([0, 0], [0.14, 1], [0.56, 0.78], [1, 0]),
      color: ['core', fx.recoloured('sparks') || fx.look.element ? 'secondary' : 'gold', 'accent'], glow: 0.8,
    });
    const custom = fx.recoloured('mantle') || !!fx.look.element;
    const flatPilot = fx.look.solid > 0 && !custom;
    fx.shape(pilotFlame, {
      name: 'mantle', size: [wide, tall], pos: u => [0, 0.84 * tall(u)],
      color: custom ? 'primary' : flatPilot ? 'accent' : 'secondary', color2: custom ? 'secondary' : 'gold', color3: custom ? 'accent' : flatPilot ? 'core' : 'primary',
      glow: 0.32, p: { phase, bend: curl * motion, heat, folds: 1, lean },
    });
    const inner = (u: number) => tall(u) * heart * (1.12 - 0.24 * heat(u));
    const customHeart = fx.recoloured('heart') || !!fx.look.element;
    const flatHeart = !customHeart && fx.look.solid > 0;
    fx.shape(pilotFlame, {
      name: 'heart', size: [u => 0.51 * wide(u), inner], pos: u => [0, 0.9 * inner(u)],
      color: flatHeart ? 'accent' : 'primary', color2: customHeart || flatHeart ? 'secondary' : 'gold', color3: 'core',
      glow: 0.62, p: { phase: u => phase(u) + 1.3, bend: curl * motion * 0.55, heat, folds: 0.66, lean: lean * heart, ridge: 0.95 },
    });
    fx.sound('whoosh', { at: ignition * fx.duration - 0.18, pitch: 1.24, volume: 0.36 });
  },
});
