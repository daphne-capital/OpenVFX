import { defineEffect, keys } from '../../core/index.ts';
import { facePaint } from '../../shapes/face-paint.ts';

export default defineEffect({
  id: 'ambient.face-paint-fade',
  title: 'Face paint fading to grey',
  category: 'ambient',
  use: 'Centre on a portrait when a heavy blow breaks a spell and the colour drains from the painted face as its eyes close.',
  find: {
    en: ['painted face losing color', 'face paint fading to grey', 'portrait draining of colour', 'desaturating mask', 'fading makeup'],
    zh: ['彩绘脸庞褪色', '脸谱变灰', '面部彩绘失去色彩', '肖像褪色', '妆容褪色'],
  },
  events: ['hit.heavy'],
  timing: 'once',
  duration: 2.4,
  extent: 1.55,
  extentMax: 2.05,
  kind: 'sweep',
  objects: ['portrait', 'features'],
  params: {
    radius: { default: 1.5, min: 0.9, max: 2, about: 'Half size of the painted portrait in world units.' },
    breadth: { default: 1, min: 0.78, max: 1.23, about: 'Width of the face from temple to temple relative to its height.' },
    brush: { default: 1, min: 0.68, max: 1.32, about: 'Thickness of the eye paint, cheek strokes and forehead lozenge.' },
    eyes: { default: 1, min: 0.52, max: 1.35, about: 'How wide the eyes open before the colour drains.' },
    slope: { default: 0.38, min: -0.95, max: 0.95, about: 'Slant of the bleaching wave across the face.' },
    roughness: { default: 0.13, min: 0.025, max: 0.33, about: 'Depth of the ragged edge left by the receding paint.' },
    drain: { default: 0.54, min: 0.34, max: 0.66, about: 'Fraction of the play spent draining the colour before the grey portrait holds.' },
  },
  variants: {
    porcelain: { about: 'A slim porcelain face with fine cobalt stripes fades slowly for a quiet farewell.',
      colors: ['#197ebe', '#362885', '#d94b62', '#fff4dc'], speed: 0.8, params: { breadth: 0.83, brush: 0.72, slope: -0.68, drain: 0.65 } },
    wildfire: { about: 'A broad vermilion mask loses its gold flames quickly when a fire charm expires.',
      colors: ['#f23819', '#802042', '#ffbd22', '#ffe6ae'], params: { breadth: 1.17, brush: 1.28, roughness: 0.3, drain: 0.36 } },
    twilight: { about: 'A small violet portrait with sleepy eyes turns to ash for a fading dream.',
      colors: ['#ac58ff', '#502d99', '#69ede1', '#eedfff'], params: { eyes: 0.55, radius: 1.08, slope: -0.12, roughness: 0.04 } },
  },
  build(fx) {
    const { radius, breadth, brush, eyes, slope, roughness, drain } = fx.p;
    const r = radius * Math.sqrt(fx.intensity);
    const size = keys([0, r*0.74], [0.07, r], [0.76, r], [0.82, r*0.91], [0.9, r*0.24], [0.94, 0]);
    const front = keys([0.1, 1.42], [0.1 + drain*0.56, 0.26], [0.1 + drain, -1.42]);
    const grief = keys([0.12, 0], [0.12 + drain*0.55, 0.24], [0.12 + drain*0.86, 1]);
    const shared = { front, grief, tilt: slope, width: breadth, band: brush, rough: roughness, eyes };
    fx.shape(facePaint, {
      name: 'portrait', dur: 2.4, size, color: 'core', color2: 'primary', color3: 'secondary', glow: 0,
      p: { ...shared, pass: 0 },
    });
    fx.shape(facePaint, {
      name: 'pigment', dur: 2.4, size, color: 'secondary', color2: 'primary', color3: 'accent', glow: 0,
      p: { ...shared, pass: 1 },
    });
    fx.shape(facePaint, {
      name: 'features', dur: 2.4, size, color: 'secondary', color2: 'core', color3: 'accent', glow: 0,
      p: { ...shared, pass: 2 },
    });
    fx.sound('whoosh', { at: 2.4 * (0.1 + drain * 0.38), gain: 0.36 });
  },
});
