import { defineEffect } from '../../core/index.ts';
import { chromaGrain, lowExposure, sensorGrain } from '../../shapes/low-light-noise.ts';

export default defineEffect({
  id: 'screen.low-light-noise',
  title: 'Low light camera noise pulses',
  category: 'screen',
  use: 'Play over a dim camera feed while automatic gain keeps hunting for detail in the shadows.',
  find: {
    en: ['low light camera noise pulses', 'pulsing sensor noise', 'high ISO grain', 'underexposed footage', 'night camera grain', 'chroma noise'],
    zh: ['低光相机噪点脉动', '暗光摄影', '感光噪点', '夜间摄像头', '高感光度颗粒', '彩色噪点'],
  },
  events: ['debuff.blind'],
  timing: 'loop', duration: 3, attack: 0.2, release: 0.42, extent: 4,
  kind: 'wash', objects: [],
  params: {
    dim: { default: 0.48, min: 0.12, max: 0.8, about: 'How far the camera underexposes the scene.' },
    grain: { default: 1, min: 0.55, max: 2.6, about: 'Width of individual sensor samples relative to the usual fine grain.' },
    density: { default: 0.68, min: 0.32, max: 0.98, about: 'Fraction of sensor sites picking up noise on each readout.' },
    gain: { default: 0.54, min: 0.24, max: 0.78, about: 'Peak strength of the grain when amplification surges.' },
    pulses: { default: 3, min: 1, max: 5, about: 'Number of gain surges per three seconds, rounded to whole pulses.' },
    chroma: { default: 0.18, min: 0.05, max: 0.52, about: 'Strength of slower patches of colour in the shadows.' },
  },
  variants: {
    nightVision: { about: 'A coarse green viewfinder pumps rapidly as the camera loses light.',
      colors: ['#7eff9c', '#207453', '#d6ffc0'], params: { dim: 0.73, density: 0.92, grain: 1.7, pulses: 5 } },
    silverGrain: { about: 'Slow swells of fine monochrome grain leave more of the picture exposed.',
      colors: ['#c7cbd2', '#8493a5', '#fcfcff'], params: { dim: 0.2, grain: 0.74, pulses: 1, gain: 0.37 }, parts: { colorNoise: { off: true } } },
    failingSensor: { about: 'A badly starved camera produces large coloured speckles in pairs of surges.',
      colors: ['#ff68aa', '#6483ff', '#95ffd5'], params: { grain: 2.3, chroma: 0.5, gain: 0.72, pulses: 2, density: 0.47 } },
  },
  build(fx) {
    const { dim, grain, density, gain, pulses, chroma } = fx.p as Record<'dim' | 'grain' | 'density' | 'gain' | 'pulses' | 'chroma', number>;
    const offset = fx.rand.range(1, 127);
    const phase = fx.rand.range(-0.05, 0.05);
    const pitch = 150 / (grain * Math.sqrt(fx.look.chunk));
    const calm = fx.reduced;
    const amount = Math.sqrt(fx.intensity);
    const count = calm ? 1 : Math.round(pulses);
    const surge = (u: number) => (0.5 - 0.5 * Math.cos(2 * Math.PI * (count * u + phase))) ** 2;
    const strength = (u: number) => amount * (calm ? 0.46 + 0.14 * surge(u) : 0.28 + 0.72 * surge(u));
    // Exposure settles slowly; the colour channel responds a little behind the individual photosites.
    fx.post(lowExposure, {
      name: 'exposure', color: 'primary', color2: 'secondary', color3: 'accent',
      alpha: u => Math.min(0.9, dim * amount * (1 - (calm ? 0.02 : 0.12) * surge(u))),
      p: { pitch, offset, tint: fx.recoloured('exposure') ? 1 : 0.085 },
    });
    fx.post(chromaGrain, {
      name: 'colorNoise', color: 'secondary', color2: 'accent', color3: 'primary',
      alpha: u => Math.min(0.85, chroma * strength(u - 0.025)),
      p: { pitch: pitch * 0.42, offset, clock: u => calm ? 0 : u * 30 },
    });
    fx.post(sensorGrain, {
      name: 'grain', color: 'primary', color2: 'secondary', color3: 'accent',
      alpha: u => Math.min(0.9, gain * strength(u)),
      p: { pitch, offset, density, clock: u => calm ? 0 : u * 72 },
    });
    fx.sound('hit', { volume: 0.07, pitch: 1.6 });
  },
});
