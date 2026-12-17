import { defineEffect, keys } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { stormShade, stormWall } from '../../shapes/ambient-battle-royale.ts';

type Params = 'width' | 'height' | 'advance' | 'rain' | 'rolls' | 'lean' | 'shade' | 'murk' | 'billows' | 'density';

/** Where the leading face stands at the ground across the wall's quad, as a share of its half-width. */
const FACE = 0.4;
/** How high the wall's crest reaches in its quad, as a share of its height: the rest is room for rolling billows. */
const RISE = 0.78;

/** The standing storm front. `calm` is the reduced-motion version: the cloud holds still and rain stops falling. */
function front(fx: Fx<Params>, calm: boolean): void {
  const w = fx.p.width / 2;
  const hgt = fx.p.height;
  const flow = calm ? 0 : Math.round(fx.p.advance);
  const flat = fx.look.solid > 0;
  const k = Math.sqrt(fx.intensity);
  const wind = Math.max(-1, Math.min(1, fx.look.wind / 40));
  const tall = hgt * 0.5;
  const faceX = w * FACE;

  // Ground shade straddling the wall's foot so it stays anchored in both normal and squashed side views.
  const right = w * (FACE + 0.35 + 0.35 * fx.p.shade);
  const left = -w * 0.94;
  const half = (right - left) / 2;
  const centre = (right + left) / 2;
  const front0 = (faceX - centre) / half;
  if (fx.p.shade > 0) {
    fx.shape(stormShade, {
      name: 'shade', space: 'ground', pos: [centre, -0.05], size: [half, 0.55 + hgt * 0.08],
      color: 'accent', color2: 'secondary', glow: 0.25,
      alpha: flat ? 0.85 : 0.62,
      ...(flat ? { close: { size: keys([0, 1], [0.58, 0]) } } : {}),
      p: { front: front0, reach: Math.min(0.45, 0.22 * fx.p.shade), flow, murk: fx.p.murk },
    });
  }

  // The storm wall: banked thunderhead domes on the left, curling overhanging shelf on the right, and rain curtains.
  fx.shape(stormWall, {
    name: 'wall', pos: [0, tall], size: [w, tall], color: 'primary', color2: 'secondary', color3: 'accent', glow: 0.45,
    ...(flat ? { close: { p: { rise: keys([0, 1], [0.55, 0.02]) }, size: keys([0, 1], [0.52, 1], [0.6, 0]) } } : {}),
    p: {
      edge: FACE, rise: RISE, lean: fx.p.lean, rag: fx.p.rolls, flow,
      rain: calm ? 0.35 * fx.p.rain : fx.p.rain, fall: calm ? 0 : 3,
      murk: fx.p.murk, dense: fx.p.density, slant: 0.22 + wind * 0.25,
    },
  });

  // Slanted falling rain driven purely by gravity so drops angle cleanly from birth and respond to gravity: 0.
  const rate = calm ? 0 : 52 * fx.p.rain * (w / 5) * Math.sqrt(hgt / 4.6) * fx.intensity;
  if (rate > 0) {
    fx.sprites({
      name: 'drops', sprite: 'spark', rate, life: [0.32, 0.5],
      from: { shape: 'box', w: w * 1.25, h: hgt * 0.42, at: [w * 0.02, hgt * 0.44] },
      speed: 0, gravity: [2.8, -18],
      size: [0.055, 0.085], aspect: [5.5, 9],
      alphaOver: keys([0, 0], [0.16, 1], [0.74, 0.9], [1, 0]),
      color: ['core', 'accent', 'primary'], glow: 0.82,
      close: { size: keys([0, 1], [0.28, 0]) },
    });
  }

  // Billows of cloud boiling over the crest and rolling past the overhanging shelf. Max life 1.5 s divides 3 s.
  const roll = fx.p.billows * k * (w / 5) * (calm ? 0.35 : 1);
  if (roll > 0) {
    fx.sprites({
      name: 'billows', sprite: 'puff', rate: roll, life: [1.2, 1.5],
      from: { shape: 'box', w: w * 1.1, h: hgt * 0.14, at: [w * 0.1, hgt * (RISE - 0.03)] },
      dir: calm ? 0 : -0.2, spread: 0.32, speed: calm ? 0 : [0.9, 1.7], gravity: [0, -0.55], drag: 0.55,
      size: [0.56, 1.02], sizeOver: keys([0, 0.45], [0.35, 1], [0.78, 1.05], [1, 0.18]),
      alphaOver: keys([0, 0], [0.2, 1], [0.72, 0.85], [1, 0]), alpha: flat ? 0.88 : 0.68,
      color: ['core', 'accent', 'primary'], glow: 0.4,
      close: { size: keys([0, 1], [0.32, 0]) },
    });
  }

  // Low spray and mist churning along the storm's foot, anchoring wall to ground. Max life 0.75 s divides 3 s.
  const mistRate = (calm ? 2.5 : 8) * (0.45 + 0.55 * fx.p.rain) * (w / 5) * k;
  fx.sprites({
    name: 'mist', sprite: 'puff', rate: mistRate, life: [0.55, 0.75],
    from: { shape: 'line', from: [-w * 0.65, 0.14], to: [w * (FACE + 0.22), 0.14] },
    dir: 0.15, spread: 0.35, speed: calm ? 0 : [0.6, 1.4], gravity: [0, 0.55], drag: 1.2,
    size: [0.36, 0.66], sizeOver: keys([0, 0.4], [0.4, 1], [1, 0.22]),
    alphaOver: keys([0, 0], [0.22, 1], [0.7, 0.75], [1, 0]), alpha: flat ? 0.84 : 0.55,
    color: ['secondary', 'primary', 'core'], glow: 0.28,
    close: { size: keys([0, 1], [0.28, 0]) },
  });

  fx.sound('rain', { loop: true, volume: Math.min(1, 0.3 + 0.3 * fx.p.rain) });
}

export default defineEffect({
  id: 'ambient.battle-royale',
  title: 'Storm front',
  category: 'ambient',
  kind: 'fog',
  objects: [],
  use: 'A closing storm wall, such as the shrinking safe zone of a last-one-standing match: play it at the foot of the wall, stop it when the front has passed.',
  find: {
    en: ['storm front', 'storm wall', 'gray curtain', 'closing circle', 'battle royale', 'rain curtain', 'squall line', 'safe zone', 'weather front', 'oncoming storm'],
    zh: ['风暴墙', '风暴锋面', '灰色雨幕', '缩圈', '吃鸡', '毒圈', '乌云压境', '暴雨墙'],
  },
  events: ['weather.storm'],
  timing: 'sustained',
  duration: 3,
  release: 1.2,
  attack: 1.5,
  extent: 5.8,
  center: [0.2, 1.8],
  // A 20 unit wall, 8 units tall: its shade runs on past the face and its billows rise above the wall.
  extentMax: 14,
  source: 'battle-royale/gray-curtain-front',
  params: {
    width: { default: 10, min: 5.5, max: 20, about: 'Width of the wall in units.' },
    height: { default: 4.6, min: 2.2, max: 8, about: 'Height of the wall in units, from the ground to the top of its cloud.' },
    advance: { default: 1, min: 0, max: 4, about: 'How fast the cloud and its waves roll forward: whole rolls every 3 s, rounded to a whole number; 0 holds them still.' },
    rain: { default: 1, min: 0, max: 3, about: 'How much rain streaks the wall and falls before it; 0 for none.' },
    rolls: { default: 1, min: 0, max: 2, about: 'How tall the waves rolling along the top and the face are; 0 is a smooth wall.' },
    lean: { default: 1, min: 0, max: 2, about: 'How far the leading face leans out over the ground; 0 stands straight up.' },
    shade: { default: 1, min: 0, max: 1.5, about: 'How far the shade runs on across the ground ahead of the wall; 0 for none.' },
    murk: { default: 0.2, min: 0, max: 1, about: 'How grey the storm is: 0 shows its colours at full strength, 1 is a heavy overcast grey.' },
    billows: { default: 5, min: 0, max: 16, about: 'Puffs of cloud rolling over the top of the wall each second; 0 for none.' },
    density: { default: 0.85, min: 0.5, max: 1, about: 'How solid the wall is: 0.5 lets the scene show through it, 1 hides it.' },
  },
  variants: {
    squall: {
      about: 'A short, fast-rolling wall with driving rain and a heavy lean, for a sudden squall.',
      params: { height: 3, advance: 3, rain: 2.2, lean: 1.8, rolls: 1.5 }, speed: 1.2,
    },
    smoke: {
      about: 'A towering wall of dark smoke with no rain, for a burning front or a toxic cloud.',
      colors: ['#6b6258', '#2c2622', '#ff8a3a'], params: { height: 6.4, rain: 0, murk: 0.15, billows: 12, density: 1 },
    },
    toxic: {
      about: 'A green-lit poison wall with thin rain, for a gas zone closing in.',
      colors: ['#8dff5a', '#1f6a2a', '#e9ff7a'], params: { murk: 0.1, rain: 0.6, shade: 1.3 },
    },
    mini: {
      about: 'A small low wall of drizzle for a little cloud or a narrow lane.',
      params: { width: 5.5, height: 2.4, rain: 0.6, billows: 3, shade: 0.5 }, volume: 0.6,
    },
    hush: {
      about: 'A still, pale haze with no rain or billows, for a calm warning at the edge of the map.',
      params: { advance: 0, rain: 0, billows: 0, murk: 0.85, density: 0.55 },
      parts: { mist: { off: true } },
    },
    rainWall: {
      about: 'A tall, sweeping grey wall of heavily slanted rain, for a squall line or monsoon curtain.',
      colors: ['#8d98a4', '#414b56', '#b8c3ce'],
      wind: 20,
      speed: 1.25,
      glow: 0.7,
      params: { width: 12, height: 5.8, advance: 3, rain: 3, rolls: 0.45, lean: 2, shade: 1.2, murk: 0.9, billows: 0, density: 0.82 },
      parts: { drops: { size: 0.95, brightness: 0.85 } },
    },
    seaStorm: {
      about: 'A dark brooding storm wall sweeping over a deep blue-teal sea with churning sea spray and wind-driven rain, for an ocean gale or maritime storm front.',
      colors: ['#263547', '#0a121c', '#7fa6c2'],
      wind: 10,
      speed: 1.15,
      glow: 0.6,
      params: { width: 11.5, height: 5.6, advance: 2, rain: 2.2, rolls: 1.5, lean: 1.6, shade: 1.5, murk: 0.22, billows: 6, density: 0.96 },
      parts: {
        shade: { colors: ['#124f6e', '#061d30', '#1f6f96'], stretch: [1.08, 1.9], offset: [0, -0.15], brightness: 1.18 },
        mist: { colors: ['#b4dfee', '#286c8a', '#e6f7fc'], size: 1.15, offset: [0, -0.05], brightness: 1.1 },
        billows: { brightness: 0.82 },
        drops: { size: 0.9, brightness: 0.85 },
      },
    },
  },
  build(fx) {
    front(fx, false);
  },
  reduced(fx) {
    front(fx, true);
  },
});
