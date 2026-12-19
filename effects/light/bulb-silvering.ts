import { bump, clamp01, defineEffect, ease } from '../../core/index.ts';
import { silveredGlass, silverGlint } from '../../shapes/bulb-silvering.ts';

export default defineEffect({
  id: 'light.bulb-silvering', category: 'light', title: 'Silver flash on bulb glass',
  use: 'Place at the centre of a flashbulb as a bright front plates the inner glass with a silver mirror.',
  find: {
    en: ['silver flash coating bulb glass', 'silvered light bulb', 'flashbulb mirror film', 'glass metallization', 'silvering glass'],
    zh: ['灯泡玻璃镀银闪光', '银镜反应', '玻璃银膜', '灯泡内壁镀银'],
  },
  events: ['ui.ready'], kind: 'sweep', objects: ['glass', 'reflections'],
  timing: 'once', duration: 1.2, extent: 1.65, extentMax: 2.25,
  params: {
    radius: { default: 1.55, min: 1, max: 2.1, about: 'Half-size of the glass and its reflections.' },
    sweep: { default: 0.43, min: 0.26, max: 0.65, about: 'Seconds for the film to spread over the glass.' },
    slope: { default: 0.48, min: -0.9, max: 0.9, about: 'Tilt of the coating front across the glass.' },
    band: { default: 0.079, min: 0.035, max: 0.16, about: 'Thickness of the incandescent edge.' },
    rim: { default: 0.038, min: 0.024, max: 0.066, about: 'Thickness of the glass rim and its reflected arcs.' },
    grain: { default: 0.092, min: 0.01, max: 0.32, about: 'Unevenness of the advancing edge of the film.' },
    count: { default: 3, min: 1, max: 6, about: 'Number of points that catch the light as the film settles.' },
    glint: { default: 0.25, min: 0.13, max: 0.34, about: 'Length of a specular ray relative to the glass.' },
    imprint: { default: 0, min: 0, max: 1, about: 'At half or more, plate a fingerprint on a pane instead of the bulb.' },
  },
  variants: {
    glassImprint: { about: 'A quick scan flashes a silver fingerprint onto a flat pane of glass.',
      params: { imprint: 1, sweep: 0.31, band: 0.13, count: 1, slope: -0.32 }, colors: ['#9fe9ff', '#478eaf', '#d4feff', '#ffffff'] },
    copper: { about: 'A slow, ragged copper deposit crawls in from the opposite side of a large bulb.',
      params: { radius: 1.85, slope: -0.82, grain: 0.29, sweep: 0.63, band: 0.046 }, colors: ['#f8a369', '#702944', '#ffd29e', '#fff5d7'] },
    pinFlash: { about: 'A tiny indicator bulb catches a single broad flash and goes out quickly.',
      params: { radius: 1.04, sweep: 0.27, count: 1, glint: 0.34, band: 0.15, rim: 0.062 }, speed: 1.35 },
  },
  build(fx) {
    const { radius, sweep, slope, band, rim, grain, count, glint, imprint } = fx.p as
      Record<'radius' | 'sweep' | 'slope' | 'band' | 'rim' | 'grain' | 'count' | 'glint' | 'imprint', number>;
    const calm = fx.reduced;
    const span = radius * Math.sqrt(fx.intensity);
    const pane = Math.round(imprint);
    const shift = fx.rand.range(-2.8, 2.8);
    const travel = calm ? 0.62 : sweep;
    const progress = (u: number) => clamp01((u * fx.duration - 0.072) / travel);
    const size = (u: number) => span * (0.78 + 0.22 * ease.outCubic(clamp01(u / 0.1))) *
      (1 - ease.inOut(clamp01((u - 0.68) / 0.27)));
    const surface = {
      slope, band: calm ? band * 0.57 : band, rim, shift, grain, imprint: pane,
      front: (u: number) => -0.84 + 2.14 * progress(u),
      polish: (u: number) => calm ? 0.5 : ease.out(clamp01(u / 0.73)),
    };
    fx.shape(silveredGlass, { name: 'glass', size, dur: fx.duration,
      color: 'primary', color2: 'secondary', color3: fx.recoloured('glass') ? 'accent' : 'core',
      p: { ...surface, layer: 0, tint: fx.recoloured('glass') ? 1 : 0.38 } });
    fx.shape(silveredGlass, { name: 'film', size, dur: fx.duration,
      color: 'primary', color2: 'secondary', color3: fx.recoloured('film') ? 'accent' : 'core',
      p: { ...surface, layer: 1, tint: fx.recoloured('film') ? 1 : 0.14 } });
    fx.shape(silveredGlass, { name: 'flash', size, dur: fx.duration,
      color: 'accent', color2: 'secondary', color3: 'core', glow: calm ? 0.05 : 0.55,
      p: { ...surface, layer: 2, tint: fx.recoloured('flash') ? 1 : 0.17 } });
    fx.shape(silveredGlass, { name: 'reflections', size, dur: fx.duration,
      color: 'primary', color2: 'secondary', color3: 'core',
      p: { ...surface, layer: 3, tint: fx.recoloured('reflections') ? 1 : 0.28 } });
    const points = calm ? 1 : Math.max(1, Math.round(count * fx.intensity));
    for (let i = 0; i < points; i++) {
      const angle = 2.29 - i * 2.4 + fx.rand.range(-0.22, 0.22);
      const r = pane ? 0.41 : 0.56;
      const x = r * Math.cos(angle);
      const y = r * Math.sin(angle) + (pane ? 0 : 0.2);
      const at = 0.072 + travel * clamp01((0.84 + slope * x - y + 0.2 + 0.33 * r * r) / 2.14);
      const ray = span * glint * (i === 0 ? 1 : fx.rand.range(0.45, 0.75));
      fx.shape(silverGlint, { name: 'glints', at, dur: calm ? 0.32 : 0.21,
        pos: [x * span, y * span], rot: fx.rand.range(-0.27, 0.27),
        size: u => ray * bump(0.36)(u) * (calm ? 0.52 : 1),
        color: 'core', color2: 'accent', glow: calm ? 0 : 0.42 });
    }
    fx.sound('sweep', { at: 0.075, volume: 0.32, pitch: 1.42 });
    fx.sound('sparkle', { at: 0.08 + sweep * 0.46, volume: 0.48, pitch: 1.32 });
  },
});
