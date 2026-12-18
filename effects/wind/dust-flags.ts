import { defineEffect, fade, keys } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { dustStandard } from '../../shapes/dust-standard.ts';

type Knob = 'length' | 'depth' | 'snap' | 'fork' | 'dust' | 'speed' | 'grit' | 'height';

function standards(calm: boolean) {
  return function build(fx: Fx<Knob>) {
    const { length, depth, snap, fork, dust, speed, grit, height } = fx.p;
    const pace = speed * (calm ? 0.22 : 1);
    const settle = { size: keys([0, 1], [0.35, 0], [1, 0]) };
    const furl = {
      p: { raised: keys([0, 1], [0.2, 0.96], [0.72, 0], [1, 0]) },
      size: keys([0, 1], [0.72, 1], [0.82, 0], [1, 0]),
    };
    const flat = fx.look.solid > 0;
    const earth = fx.recoloured('dust');
    const breeze = fade(0.23, 0.34);
    // Farther billows blow through behind the cloth. The shorter eddies cross the feet in front.
    for (const near of [false, true]) {
      if (near) {
        for (const [mast, h, base, offset] of [[1.08, 1.04, 0.23, 2.3], [-2.19, 1.21, 0.16, 0.9], [-0.69, 1.78, 0, 0]] as const) {
          const w = h * 0.79;
          fx.shape(dustStandard, {
            name: 'flags', dur: 2, pos: [mast + 0.86 * w, base + 0.93 * h], size: [w, h],
            color: 'primary', color2: 'secondary', color3: 'accent', glow: 0, close: furl,
            p: { raised: 1, length, depth, fork, snap: snap * (calm ? 0.24 : 1), phase: offset, beats: calm ? 1 : 5 },
          });
        }
      }
      const drift = pace * (near ? 1 : 0.7);
      fx.sprites({
        name: 'dust', sprite: 'puff', rate: dust * fx.intensity * (near ? 0.58 : 1), life: [0.72, 1],
        from: { shape: 'box', at: [-drift * 0.45, near ? 0.32 : 0.47 * height], w: 3.3, h: near ? 0.42 : height },
        dir: 0, spread: 0.22, speed: [drift * 0.84, drift * 1.06], gravity: -0.38,
        size: flat ? (near ? [0.11, 0.24] : [0.14, 0.31]) : (near ? [0.2, 0.4] : [0.36, 0.6]),
        aspect: [1.45, 2.1], rot: [-0.13, 0.13],
        color: earth ? ['primary', 'secondary', 'accent'] : 'gold',
        alpha: flat ? 0.5 : near ? 0.75 : 0.58, alphaOver: breeze, glow: 0, close: settle,
        each(p) {
          if (!earth) {
            const shade = (near ? 0.49 : 0.35) + 0.35 * p.r[0];
            p.rgb[0] *= shade;
            p.rgb[1] *= shade * 0.76;
            p.rgb[2] *= shade * 0.59;
          }
        },
      });
    }
    fx.sprites({
      name: 'grit', sprite: 'spark', rate: grit * fx.intensity, life: [0.36, 0.5],
      from: { shape: 'box', at: [-pace * 0.38, 0.55 * height], w: 3.7, h: height },
      dir: 0, spread: 0.17, speed: [pace * 1.32, pace * 1.76], gravity: 1.5,
      size: [0.021, 0.052], aspect: [1.6, 4.8], rot: 'velocity', alphaOver: breeze,
      color: fx.recoloured('grit') ? ['accent', 'primary', 'secondary'] : ['gold', 'gold', 'accent'],
      glow: 0.08, close: settle,
    });
    fx.sound('whoosh', { loop: true, pitch: 0.65 + speed * 0.06, volume: 0.35 });
  };
}

export default defineEffect({
  id: 'wind.dust-flags',
  title: 'Flags whipping in brown dust',
  category: 'wind',
  use: 'Place on the ground at a desert outpost for three forked flags snapping above a rolling crosswind of dirt.',
  find: {
    en: ['flags whipped in brown dust', 'sandstorm flags', 'windblown banners', 'desert outpost', 'pennants snapping in a dust storm'],
    zh: ['沙尘中飘扬的旗帜', '狂风卷起黄沙', '风沙中的战旗', '沙漠哨站', '燕尾旗迎风猎猎'],
  },
  events: ['weather.storm'],
  timing: 'loop', duration: 2, attack: 0.14, release: 0.6,
  center: [0, 1.52], extent: 3.45, extentMax: 4.1,
  kind: 'strips', objects: ['flags'],
  params: {
    length: { default: 1.52, min: 1.04, max: 1.7, about: 'Length of the cloth from the pole to the tips.' },
    depth: { default: 0.248, min: 0.16, max: 0.295, about: 'Depth of fabric at each hoist.' },
    snap: { default: 0.129, min: 0.045, max: 0.183, about: 'Amplitude of the travelling folds at the loose ends.' },
    fork: { default: 0.205, min: 0.02, max: 0.39, about: 'Depth of the swallowtail cut in each flag.' },
    dust: { default: 39, min: 16, max: 72, about: 'Number of drifting dust billows per second.' },
    speed: { default: 3.1, min: 1.6, max: 4.1, about: 'Crosswind speed carrying the dirt past the poles.' },
    grit: { default: 112, min: 45, max: 185, about: 'Number of coarse windblown grains per second.' },
    height: { default: 2.3, min: 1.2, max: 3.2, about: 'Height of the blowing sand above the ground.' },
  },
  variants: {
    dustStorm: {
      about: 'Crimson standards lash through a thick wall of brown desert dust.',
      colors: ['#ca3424', '#601e21', '#ffd78f'], parts: { dust: { colors: ['#98512b', '#be8046', '#6b3824'] }, grit: { colors: '#f2c17c' } },
      params: { dust: 72, speed: 4, snap: 0.18, height: 3.1, grit: 172 },
    },
    seaBreeze: {
      about: 'Long blue pennants flutter over a low bank of pale beach sand.',
      colors: ['#216aa5', '#132f60', '#c5f8ff'], parts: { dust: { colors: '#dcb77f' }, grit: { colors: '#ffe4b4' } },
      params: { length: 1.7, depth: 0.17, fork: 0.35, dust: 17, height: 1.3, snap: 0.07 }, speed: 0.74,
    },
    ashField: {
      about: 'Stubby black and gold flags mark a pass swept by grey volcanic ash.',
      colors: ['#45394e', '#251c33', '#ffb946'], parts: { dust: { colors: '#98899b' }, grit: { colors: '#ff803a' } },
      params: { length: 1.1, fork: 0.03, depth: 0.28, speed: 2.1, dust: 55, grit: 60 },
    },
  },
  build: standards(false),
  reduced: standards(true),
});
