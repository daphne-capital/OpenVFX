import { defineEffect, ease } from '../../core/index.ts';
import { ring } from '../../shapes/basic.ts';
import { drumCanopy, ropeDrum } from '../../shapes/dimming-drum-dome.ts';

const duration = 1.6;

export default defineEffect({
  id: 'light.dimming-drum-dome',
  title: 'Dimming light dome on drum',
  category: 'light',
  use: 'Place at the centre of a drumhead as the light from a drumbeat dies away, hiding the drum if the scene already draws it.',
  find: {
    en: ['dimming light dome on drum', 'drumhead glow fading', 'light hemisphere on a drum', 'drumbeat afterglow'],
    zh: ['鼓面上渐暗的光罩', '鼓面半球光效', '鼓声余辉', '鼓面光芒消退'],
  },
  events: ['hit.light'],
  timing: 'once', duration, extent: 1.85, extentMax: 2.55,
  kind: 'glow', objects: ['drum'], elemental: true,
  params: {
    radius: { default: 1.12, min: 0.74, max: 1.5, about: 'Radius of the drumhead in units.' },
    depth: { default: 0.52, min: 0.33, max: 0.69, about: 'Depth of the drum shell relative to its frame.' },
    cords: { default: 5, min: 3, max: 8, about: 'Number of V-shaped cord pairs across the front hoop.' },
    crown: { default: 0.68, min: 0.4, max: 0.77, about: 'Height of the dome as a fraction of its light field.' },
    rim: { default: 0.044, min: 0.018, max: 0.095, about: 'Thickness of the luminous edge of the canopy.' },
    decay: { default: 1.45, min: 0.65, max: 2.8, about: 'How quickly the dome loses its light after the beat.' },
    spread: { default: 0.85, min: 0.58, max: 0.96, about: 'Fraction of the skin covered by the dome at its brightest.' },
  },
  variants: {
    kettle: { about: 'A deep, tightly laced drum holds a tall amber light for a slow beat.',
      colors: ['#ff9229', '#812b42', '#ffd468'], params: { depth: 0.68, cords: 7, crown: 0.77, decay: 0.76 }, speed: 0.8 },
    rimTap: { about: 'A low, narrow blue cap goes out quickly on a shallow drum.',
      colors: ['#4fcaff', '#37338c', '#81ffce'], params: { depth: 0.34, crown: 0.42, spread: 0.65, decay: 2.55 }, speed: 1.3 },
    fullBeat: { about: 'A broad rose dome with a heavy rim lights the whole drumhead.',
      colors: ['#ff5086', '#622e99', '#ffb658'], params: { radius: 1.36, rim: 0.085, spread: 0.96, cords: 3 } },
  },
  build(fx) {
    const { radius, depth, cords, crown, rim, decay, spread } = fx.p as Record<
      'radius' | 'depth' | 'cords' | 'crown' | 'rim' | 'decay' | 'spread', number>;
    const phase = fx.rand.next();
    const flat = fx.look.solid > 0;
    const R = radius * Math.sqrt(fx.intensity);
    const heat = (u: number) => Math.pow(1 - u, decay);
    const close = (u: number) => 1 - ease.smooth(Math.min(1, Math.max(0, (u - 0.7) / 0.28)));
    const lightTime = duration * 0.82;
    const vault = (u: number) => R * spread / 0.68 * (0.82 + 0.18 * heat(u)) * close(u);

    fx.shape(ropeDrum, {
      name: 'drum', dur: duration, size: u => R / 0.8 * close(u),
      color: 'secondary', color2: 'primary', color3: 'accent', glow: 0,
      p: { depth, cords: Math.round(cords), phase, heat: u => heat(Math.min(1, u / 0.82)) },
      alpha: u => flat ? 1 : close(u),
    });
    // The reflected line travels to the hoop while the cap cools, then thins in place.
    const echo = (u: number) => R * (0.54 * spread + (0.97 - 0.54 * spread) * ease.outCubic(u));
    // Reserve room around the hoop for the soft edge, including at maximum rim width.
    const ringRadius = 0.62;
    fx.shape(ring, {
      name: 'resonance', at: 0.045, dur: duration * 0.68,
      size: [u => echo(u) / ringRadius, u => echo(u) * 0.268 / ringRadius], color: 'accent', color2: 'core',
      p: { radius: ringRadius, width: u => (0.1 + rim) * (1 - u) * ringRadius / 0.8, bloom: 0.45 }, glow: 0.55,
      alpha: u => flat ? close(u) : heat(u),
    });
    fx.shape(drumCanopy, {
      name: 'dome', dur: lightTime, size: vault, glow: 0.58,
      color: 'primary', color2: 'secondary', color3: 'core',
      p: { heat, crown: u => crown * (0.73 + 0.27 * heat(u)), rim, phase: 0.35 + 0.29 * phase, flat: flat ? 1 : 0 },
      alpha: u => flat ? 1 : Math.sqrt(heat(u)),
    });
    fx.light({ name: 'dome', dur: lightTime, color: 'primary', radius: R * 1.5, intensity: u => 1.2 * heat(u) });
    fx.sound('hit', { volume: 0.38, pitch: 0.74 });
  },
});
