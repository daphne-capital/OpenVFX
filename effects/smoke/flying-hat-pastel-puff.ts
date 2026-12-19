import { defineEffect, ease, keys } from '../../core/index.ts';
import { picnicHat, sugarPuff } from '../../shapes/flying-hat-pastel-puff.ts';

export default defineEffect({
  id: 'smoke.flying-hat-pastel-puff',
  title: 'Flying hat pastel puff',
  category: 'smoke',
  use: 'Play at head height when a surprise knocks a ribboned sun hat into the air in a puff of powder.',
  find: {
    en: ['flying hat pastel puff', 'hat blown off', 'sun hat toss', 'cartoon surprise poof', 'hat flies up in a pink cloud'],
    zh: ['帽子飞起', '帽子被吹飞', '遮阳帽腾空', '粉彩烟团', '卡通惊吓飞帽'],
  },
  events: ['hit.light'],
  timing: 'once',
  duration: 1.16,
  center: [0, 0.69],
  extent: 1.72,
  extentMax: 2.34,
  kind: 'vapour',
  objects: ['hat'],
  params: {
    hatSize: { default: 0.88, min: 0.6, max: 1.06, about: 'Scale of the hat from brim to crown.' },
    crown: { default: 0.57, min: 0.42, max: 0.82, about: 'Height of the crown relative to the brim.' },
    height: { default: 1.38, min: 0.86, max: 1.82, about: 'Height of the airborne hat at the crest of its flight.' },
    tilt: { default: 0.46, min: 0.12, max: 0.87, about: 'How far the brim rocks in the breeze, in radians.' },
    radius: { default: 0.62, min: 0.4, max: 0.8, about: 'Size of the scalloped tufts of powder.' },
    spread: { default: 0.95, min: 0.6, max: 1.26, about: 'Distance the outer tufts roll to either side.' },
    life: { default: 0.84, min: 0.6, max: 1.02, about: 'Seconds the central puff hangs in the air.' },
    count: { default: 12, min: 6, max: 23, about: 'Number of loose flecks ejected from the puff.' },
  },
  variants: {
    sherbet: {
      about: 'A wide peach and lilac powder cloud launches a small mint-banded hat.',
      colors: ['#ffbbad', '#aa78ca', '#75dfcc', '#fff4da'],
      params: { hatSize: 0.7, radius: 0.77, spread: 1.18, count: 21 },
    },
    gust: {
      about: 'A quick gust sends the hat high with a sharp tip of its brim.',
      speed: 1.24, params: { height: 1.82, tilt: 0.85, life: 0.63, radius: 0.44 },
    },
    teaParty: {
      about: 'A tall rose hat sways gently over a compact puff of cream powder.',
      colors: ['#ff9ab9', '#a43e77', '#ffcf66', '#fff2cc'],
      speed: 0.83, params: { crown: 0.8, hatSize: 1.02, tilt: 0.2, spread: 0.64, count: 7 },
    },
  },
  build(fx) {
    const { hatSize, crown, height, tilt, radius, spread, life, count } = fx.p as Record<
      'hatSize' | 'crown' | 'height' | 'tilt' | 'radius' | 'spread' | 'life' | 'count', number>;
    const k = Math.sqrt(fx.intensity);
    const sway = fx.reduced ? 0.22 : 1;
    const breeze = Math.cos(fx.rand.angle());
    const side = breeze < 0 ? -1 : 1;
    const lift = height * (fx.reduced ? 0.62 : 1);
    const bloom = keys([0, 0.08], [0.19, 0.95], [0.36, 1.03], [0.56, 0.91], [0.81, 0.46], [1, 0]);

    fx.sprites({
      name: 'flecks', sprite: 'mote', count: count * fx.intensity, at: 0.018, emit: 0.065,
      from: { shape: 'disc', r: 0.24 }, dir: Math.PI / 2, spread: 3.44,
      speed: [3.4 * spread, 6.2 * spread], gravity: 3.6, drag: 3.9, life: [0.48 * life, 0.95 * life],
      size: [0.042, 0.084], sizeOver: keys([0, 0.45], [0.24, 1], [0.56, 0.88], [1, 0]),
      color: ['core', 'accent', 'primary'], glow: 0.24,
    });

    // The shoulders split first, then a smaller tuft peels off each side of the cloud.
    for (const i of [-2, 2, -1, 1, 0]) {
      const n = Math.abs(i);
      const offset = Math.sin(fx.rand.angle());
      const size = radius * k * (1.21 - 0.26 * n + 0.08 * offset);
      const reach = i * spread * 0.5 * (fx.reduced ? 0.72 : 1) * (1 + 0.09 * offset);
      fx.shape(sugarPuff, {
        name: 'powder', at: n * (0.034 + 0.014 * offset), dur: life * (1 - 0.065 * n + 0.04 * offset),
        size: u => size * bloom(u), rot: u => -i * (0.06 + 0.21 * u) * sway,
        pos: u => [reach * ease.outCubic(u), (0.36 - 0.18 * n + 0.085 * offset) * ease.out(u) + 0.14 * u],
        color: n === 1 ? 'accent' : 'primary', color2: 'secondary', color3: 'core',
        p: { curl: u => 0.09 * i * (u - 0.5) },
      });
    }

    // A fast launch into a long float; the brim banks the other way as it drifts off.
    const sizeOver = keys([0, 0.62], [0.12, 1.07], [0.29, 1], [0.63, 0.96], [0.8, 0.7], [0.94, 0.16], [1, 0]);
    fx.shape(picnicHat, {
      name: 'hat', dur: 1.09, size: u => hatSize * k * sizeOver(u),
      pos: u => [sway * (0.57 * breeze * ease.out(u) - 0.22 * side * Math.sin(5.8 * u)),
        lift * (ease.outCubic(Math.min(1, u * 1.85)) - 0.23 * ease.smooth(Math.max(0, (u - 0.51) / 0.49)))],
      rot: u => sway * side * tilt * (Math.sin(7.1 * u - 0.41) + 0.13 * breeze),
      color: 'primary', color2: 'secondary', color3: 'accent', p: { crown },
    });
    fx.sound('hit', { volume: 0.36 });
  },
});
