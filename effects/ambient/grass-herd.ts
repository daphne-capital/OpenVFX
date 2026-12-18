import { defineEffect } from '../../core/index.ts';
import { grassHerdMeadow, grassHerdProfile, grassHerdSun } from '../../shapes/grass-herd.ts';

const duration = 3.6;
function rise(a: number, b: number, u: number) {
  const t = Math.max(0, Math.min(1, (u - a) / (b - a)));
  return t * t * (3 - 2 * t);
}

function meadow(fx: Parameters<Parameters<typeof defineEffect>[0]['build']>[0], calm: boolean) {
  const p = fx.p;
  const size = 2.45 * Math.sqrt(fx.intensity);
  const sway = calm ? 0.12 : p.sway!;
  const phase = (u: number) => u * p.cycles! * 2 * Math.PI;
  const span = (u: number) => size * (1 - rise(.83, .97, u));
  fx.shape(grassHerdSun, {
    name: 'sun', dur: duration, size: (u) => u >= .88 ? 0 : size, color: 'primary', color2: 'accent', glow: 0,
    p: {
      radius: (u) => p.sunSize! * rise(0, .16, u) * (1 - rise(.63, .88, u)),
      level: (u) => .20 - .36 * rise(.44, .86, u),
    },
  });
  for (let row = 0; row < 2; row++) {
    if (row === 1) {
      for (let i = 0; i < 2; i++) {
        const offset = i * .055;
        const vanish = (u: number) => rise(p.hideAt! - offset, .808 - offset, u);
        fx.shape(grassHerdProfile, {
          name: 'herd', dur: duration, size: span, color: 'secondary', color2: 'primary', glow: 0,
          alpha: fx.look.solid > 0 ? 1 : (u) => rise(.01, .17, u) * (1 - vanish(u)),
          p: {
            root: (u) => (i ? -.39 : .135) + (calm ? 0 : .07 * rise(.12, .63, u)),
            height: (u) => p.stature! * (i ? .76 : 1) * (.68 + .32 * rise(0, .17, u)) * (1 - .84 * vanish(u)),
            lean: (u) => sway * .128 * Math.sin(phase(u) + 2.1 * i),
            stride: (u) => .032 * sway * Math.sin(2 * phase(u) + i),
            gone: (u) => vanish(u) ** 4 + 1 - rise(.015, .16, u),
            shade: fx.recoloured('herd') ? 1 : .39 + i * .13,
          },
        });
      }
    }
    fx.shape(grassHerdMeadow, {
      name: row ? 'grass' : 'reeds', dur: duration, size: (u) => u < .96 ? size : 0,
      color: row ? 'secondary' : 'primary', color2: row ? 'primary' : 'accent', color3: 'accent', glow: 0,
      p: {
        count: Math.round(p.count! * (row ? 1 : .78)), row, spread: row ? .86 : .79,
        bend: (u) => sway * Math.sin(phase(u) + row * .78), breadth: p.breadth!,
        closeIn: (u) => rise(.785, .95, u),
        height: (u) => p.grassHeight! * (row ? .76 : 1) * rise(0, .2, u)
          * (1 + .5 * rise(.34, .71, u)) * (1 - rise(.79, .955, u)),
      },
    });
  }
  fx.sprites({
    name: 'seeds', sprite: 'mote', count: Math.round(p.count! * .42 * fx.intensity),
    at: .64, emit: 1.65, life: [.44, .86], speed: [.22, .58], dir: 0, spread: 1.5,
    gravity: calm ? -.25 : -1.45, size: [.032, .065], aspect: 1.5,
    color: ['primary', 'accent'], alphaOver: (u) => Math.sin(Math.PI * u), glow: .15,
  });
  fx.sound('whoosh', { volume: .18 });
}

export default defineEffect({
  id: 'ambient.grass-herd',
  title: 'Silhouettes fading into tall grass',
  category: 'ambient',
  use: 'Place the centre of a sunset vignette over a meadow as a pair of giraffes slip out of sight.',
  find: {
    en: ['silhouettes fading into tall grass', 'giraffes disappearing into reeds', 'savanna herd at sunset', 'animals hiding in long grass'],
    zh: ['消失在高草中的剪影', '长颈鹿躲入草丛', '日落草原兽群', '草丛掩映的动物'],
  },
  events: ['teleport.out'],
  timing: 'once', duration, extent: 2.45,
  kind: 'figure', objects: ['herd', 'sun'],
  params: {
    stature: { default: 1, min: .83, max: 1.1, about: 'Height of the taller animal relative to the meadow.' },
    hideAt: { default: .33, min: .21, max: .61, about: 'Fraction of the scene before the animals begin to fade.' },
    sway: { default: .66, min: .1, max: 1.25, about: 'Sideways swing of the long necks and grass tips.' },
    cycles: { default: 1.7, min: .65, max: 3.1, about: 'Number of sways over the whole sunset.' },
    sunSize: { default: .72, min: .36, max: .78, about: 'Radius of the banded sun behind the animals.' },
    grassHeight: { default: .58, min: .39, max: .8, about: 'Height of the rear stand of reeds before the herd hides.' },
    count: { default: 32, min: 20, max: 46, about: 'Number of foreground grass blades.' },
    breadth: { default: 1.04, min: .72, max: 1.45, about: 'Thickness of the grass blades and seed heads.' },
  },
  variants: {
    swayingGiants: {
      about: 'Tall animal silhouettes sway above low grass for a lingering wildlife sighting.',
      params: { sway: 1.25, cycles: 2.8, hideAt: .61, stature: 1.1, grassHeight: .4, sunSize: .75 },
      colors: ['#ee7956', '#37244b', '#ffda74'], speed: .82,
    },
    moonrise: {
      about: 'A small pale moon lights a sparse patch of silver grass for a quiet night crossing.',
      colors: ['#85bcd2', '#242456', '#e5faff'], params: { sunSize: .37, count: 21, sway: .22, cycles: .8 },
    },
    cover: {
      about: 'A thick bank of grass quickly hides the herd with no sun behind it.',
      parts: { sun: { off: true } }, params: { grassHeight: .77, count: 44, hideAt: .22, breadth: 1.3 }, speed: 1.3,
    },
  },
  build(fx) { meadow(fx, false); },
  reduced(fx) { meadow(fx, true); },
});
