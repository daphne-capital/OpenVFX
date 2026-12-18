import { defineEffect, keys, type Fx } from '../../core/index.ts';
import { rolledSnow, snowCowl, snowTwig, woolCap } from '../../shapes/ice-snowman-shake.ts';

type Control = 'sway' | 'girth' | 'scarf' | 'count' | 'size' | 'speed' | 'spread';
const duration = 2.1;

function animate(fx: Fx<Control>, calm: boolean) {
  const p = fx.p;
  const k = Math.sqrt(fx.intensity);
  const grow = keys([0, 0], [0.08, 0.93], [0.13, 1.05], [0.19, 1], [0.79, 1], [0.83, 1.03], [0.96, 0]);
  const scale = (u: number) => grow(u) * k;
  // The shoulders reverse first. The hat and the loose scarf catch up a beat later.
  const beat = keys([0, 0], [0.14, -0.4], [0.25, 1], [0.39, -1], [0.53, 0.81],
    [0.65, -0.46], [0.73, 0.18], [0.81, 0], [1, 0]);
  const sway = (u: number) => p.sway * (calm ? 0.22 : 1) * beat(Math.max(0, u));
  const nod = (u: number) => sway(u - 0.025);
  const high = (u: number) => 1.45 - Math.abs(nod(u)) * 0.26;

  for (const side of [-1, 1]) {
    fx.shape(snowTwig, {
      name: 'arms', dur: duration, size: u => 0.47 * scale(u),
      pos: u => [scale(u) * (side * (0.33 * p.girth + 0.32) + 0.33 * sway(u)), scale(u) * (0.91 - side * sway(u) * 0.46)],
      rot: u => -sway(u), color: 'secondary', glow: 0, p: { side },
    });
  }
  fx.shape(rolledSnow, {
    name: 'body', dur: duration, size: [u => 0.75 * p.girth * scale(u), u => 0.69 * scale(u)],
    pos: u => [0.23 * sway(u) * scale(u), 0.59 * scale(u)],
    color: 'core', color2: 'primary', color3: 'secondary', glow: 0,
    p: { turn: u => sway(u) * 0.55 },
  });
  fx.shape(rolledSnow, {
    name: 'face', dur: duration, size: u => 0.51 * scale(u),
    pos: u => [nod(u) * scale(u), high(u) * scale(u)], rot: u => -nod(u) * 0.42,
    color: 'core', color2: 'primary', color3: 'secondary', glow: 0,
    p: { face: 1, turn: u => nod(u) * 0.56 },
  });
  fx.shape(woolCap, {
    name: 'cap', dur: duration, size: u => 0.52 * scale(u),
    pos: u => [(nod(u) + 0.16 * sway(u - 0.05)) * scale(u), (high(u) + 0.42) * scale(u)],
    rot: u => 0.08 - 0.68 * sway(u - 0.05), color: 'accent', color2: 'secondary', color3: 'core', glow: 0,
  });
  fx.ribbon({
    name: 'nose', dur: duration, alpha: grow, width: u => 0.105 * scale(u), taper: s => 1 - s * 0.96,
    path: (s, u) => [(1.27 * nod(u) + s * 0.23) * scale(u), (high(u) - 0.055 + s * (0.03 - nod(u) * 0.13)) * scale(u)],
    color: ['accent', 'secondary'], glow: 0,
  });
  fx.ribbon({
    name: 'scarf', dur: duration, alpha: grow, width: u => 0.16 * scale(u),
    path: (s, u) => [scale(u) * (0.65 * nod(u) - 0.2 - p.scarf * s * (0.84 + sway(u - s * 0.09))),
      scale(u) * (1.04 - p.scarf * (s * 0.56 + 0.11 * Math.sin(s * 6) + s * sway(u - 0.08)))],
    color: ['secondary', 'accent', 'accent', 'secondary', 'accent'], glow: 0,
  });
  fx.shape(snowCowl, {
    name: 'scarf', dur: duration, size: [u => 0.54 * scale(u), u => 0.227 * scale(u)],
    pos: u => [0.66 * nod(u) * scale(u), 1.07 * scale(u)], rot: u => -0.38 * nod(u),
    color: 'accent', color2: 'secondary', color3: 'primary', glow: 0,
  });

  for (const u of [0.26, 0.40, 0.54]) {
    const side = Math.sign(nod(u));
    const at = duration * u;
    const speed = p.speed * (calm ? 0.52 : 1) * k;
    const grain = p.size * k * (0.93 + 0.93 * fx.look.edge);
    for (const crown of [true, false]) {
      fx.sprites({
        name: crown ? 'powder' : 'clumps', at: at + (crown ? 0.04 : 0), emit: crown ? 0.11 : 0.18,
        from: { shape: 'disc', r: 0.13 * k, at: crown
          ? [(nod(u) + side * 0.29) * k, (high(u) + 0.31) * k]
          : [side * 0.5 * p.girth * k, 0.89 * k] },
        sprite: crown ? 'mote' : 'puff', count: p.count * fx.intensity * (crown ? 1 : 0.46),
        size: crown ? [0.53 * grain, grain] : [0.84 * grain, 1.48 * grain],
        sizeOver: keys([0, 0.44], [0.16, 1], [0.54, 0.78], [1, 0]),
        color: ['core', 'primary', 'secondary'], glow: 0.16,
        dir: side > 0 ? 0.33 : Math.PI - 0.33, spread: p.spread,
        speed: [speed * 0.38, speed], drag: 2.3, gravity: 5.7 * k, life: [0.43, 0.73],
      });
    }
    fx.sound('whoosh', { at, pitch: 1.28 + u, volume: 0.23 });
  }
  fx.sound('pop', { at: 0.08, pitch: 1.12, volume: 0.4 });
}

export default defineEffect({
  id: 'ice.snowman-shake',
  title: 'Snowman shaking off powder',
  category: 'ice',
  use: 'Place at ground level when a snowman wakes and shakes loose snow from its cap and shoulders.',
  find: {
    en: ['animated snow figure shedding powder', 'snowman shakes off snow', 'snow golem waking up', 'snowman in a scarf'],
    zh: ['雪人抖落雪粉', '雪人苏醒', '雪人摇摆', '围巾雪人'],
  },
  events: ['level.start'],
  timing: 'once', duration, center: [0, 1], extent: 1.94, extentMax: 2.52,
  kind: 'figure', objects: ['arms', 'body', 'face', 'cap', 'nose', 'scarf'],
  params: {
    sway: { default: 0.25, min: 0.12, max: 0.34, about: 'How far the head swings to either side.' },
    girth: { default: 1, min: 0.81, max: 1.26, about: 'Width of the lower snowball and spacing of the arms.' },
    scarf: { default: 0.62, min: 0.32, max: 0.86, about: 'Length of the loose scarf end.' },
    count: { default: 23, min: 9, max: 39, about: 'Grains tossed from the hat on each shake.' },
    size: { default: 0.071, min: 0.047, max: 0.098, about: 'Radius of the grains and their larger clumps.' },
    speed: { default: 3.55, min: 2.2, max: 4.65, about: 'Launch speed of the loose powder.' },
    spread: { default: 1.24, min: 0.6, max: 1.83, about: 'Angle of the fan of snow in radians.' },
  },
  variants: {
    warmPuff: {
      about: 'Soft peach puffs shake loose a spray of icy white snow.',
      colors: ['#c5ecff', '#709bcc', '#95cee9', '#ffffff'], speed: 1.32, glow: 0.22,
      params: { count: 32, size: 0.082, speed: 3.75, spread: 1.52, girth: 0.81, sway: 0.22 },
      parts: {
        arms: { off: true }, body: { off: true }, face: { off: true }, cap: { off: true },
        nose: { off: true }, scarf: { off: true },
        clumps: { colors: ['#ffb685', '#dc7158', '#ff924a', '#ffe5b8'], size: 2.25, offset: [0, 0.12] },
        powder: { offset: [0, -0.38], delay: 0.065, size: 1.27 },
      },
    },
    featherDust: {
      about: 'Three quick shakes scatter pale powder from the edges of a feathered sprite.',
      colors: ['#e7e8e9', '#b3b6bc', '#dedee2', '#fafafa'], speed: 1.55, glow: 0, density: 1.85,
      params: { count: 38, size: 0.051, speed: 3.95, spread: 1.8, girth: 1, sway: 0.21 },
      parts: {
        arms: { off: true }, body: { off: true }, face: { off: true }, cap: { off: true },
        nose: { off: true }, scarf: { off: true },
        powder: { offset: [0, -0.52] }, clumps: { offset: [0, 0.17], size: 0.97 },
      },
    },
    flurry: { about: 'A wide scatter of fine flakes for a blustery day.', params: { speed: 4.5, count: 39, size: 0.055, sway: 0.33 }, speed: 1.25 },
    sleepy: { about: 'A plump snowman slowly shrugs off a few heavy lumps.', params: { girth: 1.23, count: 10, size: 0.096, sway: 0.13, speed: 2.3 }, speed: 0.74 },
    winterBerry: { about: 'A small figure with berry knitwear for a holiday greeting.', scale: 0.78, colors: ['#a6dcff', '#435494', '#e3425b', '#f1ffff'], params: { scarf: 0.84, girth: 0.87 } },
  },
  build: fx => animate(fx, false),
  reduced: fx => animate(fx, true),
});
