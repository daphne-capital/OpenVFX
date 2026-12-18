import { defineEffect, ease } from '../../core/index.ts';
import { calmDepth, calmShafts, calmSurface } from '../../shapes/underwater-calm-fade.ts';

function fadeAt(u: number, hold: number): number {
  const fadeTime = (1 - hold) / 2;
  return ease.inOut(Math.min(1, Math.max(0, (Math.min(u, 1 - u) - 0.04) / (fadeTime - 0.04))));
}

export default defineEffect({
  id: 'transition.underwater-calm-fade',
  title: 'Calm underwater fade',
  category: 'transition',
  use: 'Fade the whole screen beneath a rippling sea, swap scenes on covered and emerge into the new view.',
  find: {
    en: ['deep teal underwater calm fade', 'underwater scene transition', 'gentle ocean dissolve', 'submerged sunlight fade', 'diving screen fade'],
    zh: ['深青色水下淡入淡出', '宁静海底转场', '潜水场景切换', '水下光束渐隐'],
  },
  events: ['scene.change', 'level.start', 'level.complete'],
  timing: 'transition',
  duration: 2.6,
  extent: 4,
  kind: 'transition',
  objects: [],
  elemental: true,
  params: {
    hold: { default: 0.18, min: 0.08, max: 0.44, about: 'Fraction of the transition spent fully submerged between the two fades.' },
    depth: { default: 1.5, min: 0.5, max: 3.8, about: 'How quickly daylight falls away beneath the surface.' },
    beams: { default: 6, min: 2, max: 12, about: 'Density of the sunbeams across the water.' },
    tilt: { default: 0.36, min: -0.9, max: 0.9, about: 'Sideways lean of the refracted light as it reaches deeper water.' },
    ripple: { default: 0.24, min: 0.1, max: 0.48, about: 'Share of the screen height reached by the shimmering surface.' },
    daylight: { default: 0.85, min: 0.32, max: 1.4, about: 'Strength of the sunlight entering the water.' },
  },
  variants: {
    deepTeal: { about: 'A quiet descent into deep teal with broad shafts of turquoise light.', colors: ['#026362', '#032739', '#3eb7ab'], params: { depth: 2.1, beams: 4, hold: 0.26 }, speed: 0.84 },
    lagoon: { about: 'Shallow jade water with a wide canopy of sunlit ripples for a quick swim.', colors: ['#14cfbe', '#106e8b', '#fff5ae'], params: { daylight: 1.32, ripple: 0.44, depth: 0.7, tilt: -0.5 }, speed: 1.24 },
    moonlit: { about: 'A long midnight blue fade with narrow shafts of silver moonlight.', colors: ['#545fb8', '#121035', '#b1dfff'], params: { beams: 10, daylight: 0.48, depth: 3.2, hold: 0.36 }, speed: 0.73 },
  },
  build(fx) {
    const { hold, depth, beams, tilt, ripple, daylight } = fx.p;
    const cover = (u: number) => fadeAt(u, hold);
    const sun = Math.min(1.5, daylight * Math.sqrt(fx.intensity));
    fx.post(calmDepth, {
      name: 'water', color: 'primary', color2: 'secondary', color3: 'accent', alpha: cover,
      p: { depth, light: sun, palette: fx.recoloured('water') ? 1 : 0 },
    });
    fx.post(calmShafts, {
      name: 'sunbeams', color: 'accent', color2: 'primary',
      alpha: u => 0.58 * sun * cover(u) ** 1.4,
      p: { count: beams, tilt, drift: 1.1, depth },
    });
    fx.post(calmSurface, {
      name: 'ripples', color: 'accent', color2: 'core',
      alpha: u => 0.63 * sun * cover(u) ** 2,
      p: { spread: ripple, drift: 0.72 },
    });
    fx.signal('covered', fx.duration / 2);
    fx.sound('sweep', { pitch: 0.55, volume: 0.26 });
  },
  reduced(fx) {
    const { hold, depth, daylight } = fx.p;
    fx.post(calmDepth, {
      name: 'water', color: 'primary', color2: 'secondary', color3: 'accent', alpha: u => fadeAt(u, hold),
      p: { depth, light: daylight, brightness: 0.68, palette: fx.recoloured('water') ? 1 : 0 },
    });
    fx.signal('covered', fx.duration / 2);
    fx.sound('sweep', { pitch: 0.55, volume: 0.26 });
  },
});
