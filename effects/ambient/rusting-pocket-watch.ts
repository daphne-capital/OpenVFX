import { defineEffect, ease } from '../../core/index.ts';
import { pocketWatch } from '../../shapes/rusting-pocket-watch.ts';

export default defineEffect({
  id: 'ambient.rusting-pocket-watch',
  title: 'Rusting pocket watch',
  category: 'ambient',
  use: 'Place at the centre of a time curse as the watch buckles, its hands seize and rust eats across the dial.',
  find: {
    en: ['creeping rust on sagging timepiece', 'rusting pocket watch', 'melting clock face', 'time decay', 'corrosion spreading across a warped dial'],
    zh: ['生锈的怀表', '锈迹蔓延', '下垂的钟面', '融化的时钟', '时间腐蚀'],
  },
  events: ['spell.cast'],
  timing: 'once', duration: 3.6, extent: 2.02, extentMax: 2.62,
  kind: 'creep', objects: ['dial', 'hands'],
  params: {
    radius: { default: 1.12, min: 0.78, max: 1.45, about: 'Radius of the case before it sags.' },
    sag: { default: 0.54, min: 0.18, max: 0.69, about: 'Extra depth of the softened lower lip in dial radii.' },
    tilt: { default: -0.2, min: -0.65, max: 0.48, about: 'Resting tilt of the winding loop in radians.' },
    rim: { default: 0.15, min: 0.09, max: 0.24, about: 'Width of the rolled metal bezel in dial radii.' },
    spread: { default: 1.35, min: 0.78, max: 1.8, about: 'Distance the oxide travels from the damaged edge.' },
    grain: { default: 7, min: 3, max: 14, about: 'Number of corrosion clusters per dial radius.' },
    sweep: { default: 1.45, min: 0.45, max: 2.35, about: 'Radians travelled by the minute hand before it jams.' },
  },
  variants: {
    verdigris: {
      about: 'Broad green copper blooms consume a heavy brass bezel.',
      params: { rim: 0.23, grain: 3.5, spread: 1.65 },
      colors: ['#cc9142', '#38221b', '#42cead', '#ffedca'],
      parts: { rust: { colors: ['#329880', '#082e32', '#99f2cf'] } },
    },
    frozen: {
      about: 'Fine blue pits gather on a stiff silver watch with almost motionless hands.',
      params: { tilt: 0.35, sag: 0.18, grain: 13, sweep: 0.5, spread: 0.94 },
      colors: ['#6eafde', '#172552', '#aceeff', '#eefaff'],
    },
    timeRot: {
      about: 'A scarlet stain races across a deeply drooping, wildly tilted dial.',
      params: { sag: 0.68, tilt: -0.6, spread: 1.78, sweep: 2.3, rim: 0.1 },
      colors: ['#cf3423', '#381028', '#ff9145', '#ffdbb3'], speed: 1.35,
    },
  },
  build(fx) {
    const { radius, sag, tilt, rim, spread, grain, sweep } = fx.p as Record<
      'radius' | 'sag' | 'tilt' | 'rim' | 'spread' | 'grain' | 'sweep', number>;
    const seed = fx.rand.range(1, 23);
    const dent = fx.rand.range(-0.48, -0.22);
    const calm = fx.reduced;
    const phase = (u: number, start: number, span: number) => Math.min(1, Math.max(0, (u - start) / span));
    const size = (u: number) => radius * 1.8 * Math.sqrt(fx.intensity)
      * ease.outCubic(phase(u, 0, 0.13)) * (1 - ease.smooth(phase(u, 0.8, 0.18)));
    const common = {
      seed, dent, rim, grain,
      sag: (u: number) => sag * (calm ? 0.72 : 0.15 + 0.85 * ease.smooth(phase(u, 0.12, 0.62))),
      front: (u: number) => spread * ease.smooth(phase(u, 0.04, 0.76)),
      turn: (u: number) => sweep * (calm ? 0.2 : ease.out(phase(u, 0.08, 0.52))),
    };
    const body = { dur: fx.duration, size, glow: 0 };
    const enamel = fx.recoloured('dial');
    fx.shape(pocketWatch, { ...body, name: 'dial', color: enamel ? 'secondary' : 'core', color2: enamel ? 'primary' : 'secondary',
      color3: enamel ? 'accent' : 'gold', p: { ...common, tilt, pass: 0 } });
    const tinted = fx.recoloured('rust');
    fx.shape(pocketWatch, { ...body, name: 'rust', color: tinted ? 'primary' : 'bad',
      color2: 'secondary', color3: tinted ? 'accent' : 'gold', p: { ...common, tilt, pass: 1 } });
    fx.shape(pocketWatch, { ...body, name: 'hands', color: 'accent', color2: 'secondary',
      color3: 'primary', p: { ...common, tilt, pass: 2 } });
    fx.sound('hit', { at: 0.27, pitch: 1.7, volume: 0.11 });
    fx.sound('hit', { at: 1.06, pitch: 1.5, volume: 0.09 });
    fx.sound('hit', { at: 2.16, pitch: 0.72, volume: 0.2 });
  },
});
