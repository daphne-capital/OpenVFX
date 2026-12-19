import { defineEffect } from '../../core/index.ts';
import { glassReflections, pocketDisplay, screenSpill, viewerFace } from '../../shapes/screen-lit-face.ts';

function smooth(t: number) {
  const x = Math.max(0, Math.min(1, t));
  return x * x * (3 - 2 * x);
}

export default defineEffect({
  id: 'light.screen-lit-face',
  title: 'Screen-lit face',
  category: 'light',
  use: 'Centre on a reader as a small display wakes and washes their chin, cheeks and downcast eyes with light.',
  find: {
    en: ['small screens lighting faces', 'phone light on face', 'screen reflection in eyes', 'reading a glowing display', 'face lit from below'],
    zh: ['小屏幕照亮人脸', '手机屏幕映在脸上', '眼中的屏幕反光', '低头看手机', '屏幕补光'],
  },
  events: ['ui.confirm'],
  timing: 'once',
  duration: 2.4,
  extent: 1.65,
  extentMax: 1.95,
  kind: 'glow',
  objects: ['face', 'display'],
  params: {
    radius: { default: 1.6, min: 1.2, max: 1.9, about: 'Half-size of the portrait and its light pool.' },
    span: { default: 0.265, min: 0.17, max: 0.4, about: 'Half-width of the handheld screen relative to the portrait.' },
    shift: { default: 0.066, min: -0.24, max: 0.24, about: 'Horizontal position of the display and its reflection.' },
    spread: { default: 0.55, min: 0.22, max: 0.79, about: 'How wide the light fans out below the cheekbones.' },
    brightness: { default: 1, min: 0.53, max: 1.32, about: 'Strength of the glow reflected from the glass.' },
    wake: { default: 0.22, min: 0.09, max: 0.45, about: 'Fraction of the play before the screen reaches full light.' },
    rows: { default: 3, min: 1, max: 6, about: 'Number of lines of text on the bright pane.' },
    noise: { default: 0, min: 0, max: 1, about: 'Amount of static freezing the portrait into a video frame, 0 for clear glass.' },
  },
  variants: {
    frozenStatic: { about: 'A frozen face outline remains on a lost video feed under shifting television snow.',
      colors: ['#a3defc', '#576da7', '#efffff'], params: { noise: 1, shift: 0, wake: 0.1 },
      parts: { display: { off: true }, reflections: { off: true } } },
    nightReader: { about: 'A dim amber pocket screen casts a narrow beam from the left for late-night reading.',
      colors: ['#ff9735', '#a74471', '#ffe194'], speed: 0.75,
      params: { span: 0.18, brightness: 0.73, spread: 0.25, shift: -0.2, rows: 4, wake: 0.38 } },
    tablet: { about: 'A wide mint tablet lights both cheeks at once as a long message arrives.',
      colors: ['#42ffd5', '#5358da', '#cbffec'], params: { span: 0.4, shift: 0, rows: 6, brightness: 1.24, spread: 0.77, wake: 0.12 } },
  },
  build(fx) {
    const { radius, span, shift, spread, brightness, wake, rows, noise } = fx.p as Record<
      'radius' | 'span' | 'shift' | 'spread' | 'brightness' | 'wake' | 'rows' | 'noise', number>;
    const reach = radius * Math.sqrt(fx.intensity);
    const fringe = fx.rand.range(-1.2, 1.2);
    const phase = fx.rand.range(0, 6.28);
    const side = shift + fx.rand.range(-0.035, 0.035);
    const calm = !!fx.reduced;
    const size = (u: number) => reach * (calm ? 1 : 0.77 + 0.23 * smooth(u / 0.12)) * smooth((0.97 - u) / 0.17);
    const power = (u: number) => brightness * (0.21 + 0.79 * smooth(u / wake) * smooth((0.9 - u) / 0.16))
      * (calm ? 1 : 0.88 + 0.12 * Math.cos(phase + 15 * u));
    const openEye = (u: number) => 1 - (calm ? 0 : (1 - noise) * 0.96 * smooth(1 - Math.abs(u - 0.53) / 0.049));
    const frame = (u: number) => Math.floor(phase * 8 + (calm ? 0 : u * 22));
    fx.shape(screenSpill, { name: 'spill', size, color: 'primary', color2: 'secondary', color3: 'accent',
      p: { shift: side, span, spread, power, noise, frame }, glow: 0.45 * (1 - noise) });
    fx.shape(viewerFace, { name: 'face', size, color: 'secondary', color2: 'primary', color3: 'accent',
      p: { shift: side, power, openEye, noise, frame, fringe }, glow: 0 });
    fx.shape(glassReflections, { name: 'reflections', size, color: 'accent', color2: 'primary', color3: 'core',
      p: { shift: side, power, openEye, spread, noise }, glow: 0.62 });
    fx.shape(pocketDisplay, { name: 'display', size, color: 'accent', color2: 'secondary', color3: 'core',
      p: { shift: side, span, rows: Math.round(rows), power, scroll: u => calm ? 0 : -smooth((u - 0.35) / 0.27) }, glow: 0.19 });
    fx.light({ name: 'spill', color: 'primary', pos: [side * reach, -0.55 * reach], radius: reach * spread,
      intensity: u => 0.48 * power(u) * smooth((0.9 - u) / 0.13) * (1 - noise) });
    fx.sound('hit', { at: 0.035, pitch: 1.92, volume: 0.12 });
  },
});
