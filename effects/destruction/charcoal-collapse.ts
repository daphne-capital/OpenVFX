import { defineEffect, ease, keys } from '../../core/index.ts';
import { charcoal } from '../../shapes/charcoal-collapse.ts';

type Control = 'sticks' | 'length' | 'width' | 'stagger' | 'scatter' | 'flakes' | 'flakeSize' | 'heat';
const unit = (t: number) => Math.max(0, Math.min(1, t));

export default defineEffect({
  id: 'destruction.charcoal-collapse',
  title: 'Charcoal sticks collapsing with flakes',
  category: 'destruction',
  use: 'Place at the foot of a spent fire as the charred sticks snap, fold into a heap and shed ash flakes.',
  find: {
    en: ['charcoal sticks collapsing with flakes', 'crumbling charcoal', 'burnt sticks snapping', 'campfire collapse', 'flaking coals', 'cinder pile'],
    zh: ['木炭条碎裂倒塌', '炭火塌落', '炭屑飞散', '焦木折断', '篝火余烬'],
  },
  events: ['hit.heavy'],
  timing: 'once', duration: 1.65, extent: 2.15, extentMax: 2.95, center: [0, 0.85],
  kind: 'debris', objects: ['sticks'], elemental: true,
  params: {
    sticks: { default: 5, min: 3, max: 7, about: 'Number of brittle sticks propped against one another.' },
    length: { default: 2.25, min: 1.55, max: 2.85, about: 'Length of the tallest stick before the break.' },
    width: { default: 0.35, min: 0.24, max: 0.48, about: 'Thickness of each stick across its grain.' },
    stagger: { default: 0.23, min: 0.06, max: 0.38, about: 'Seconds between the first and last snap.' },
    scatter: { default: 1, min: 0.55, max: 1.35, about: 'How far the halves roll apart and the flakes fly.' },
    flakes: { default: 32, min: 14, max: 58, about: 'Total ash flakes shed along the breaks.' },
    flakeSize: { default: 0.08, min: 0.048, max: 0.12, about: 'Half width of the broadest flake.' },
    heat: { default: 0.82, min: 0.12, max: 1, about: 'Light caught in the grain and freshly split ends.' },
  },
  variants: {
    coldAsh: { about: 'Spent grey charcoal falls slowly in broad flakes.', colors: ['#abb6be', '#424655', '#e3dace'], speed: 0.82,
      params: { heat: 0.13, flakeSize: 0.115, scatter: 0.7, stagger: 0.36 } },
    kiln: { about: 'A close stack of hot coals breaks into a spray of bright cinders.', colors: ['#eb5927', '#4f2630', '#ffcf72'],
      params: { sticks: 7, flakes: 56, heat: 1, scatter: 1.29, stagger: 0.09 } },
    kindling: { about: 'A few long, thin sticks drop quickly with a sparse dusting of chips.', speed: 1.28,
      params: { length: 2.76, width: 0.25, sticks: 3, flakes: 15, flakeSize: 0.056 } },
  },
  build(fx) {
    const { sticks, length, width, stagger, scatter, flakes, flakeSize, heat } = fx.p as Record<Control, number>;
    const n = Math.round(sticks);
    const calm = fx.reduced;
    const motion = calm ? 0.54 : 1;
    const force = fx.look.gravity;
    const gravity = Math.sqrt(Math.abs(force));
    const tint = fx.recoloured('sticks') ? 1 : 0;
    const spacing = Math.min(0.46, width * 1.16 + 0.045);
    const flake = flakeSize * (fx.look.edge > 0.2 ? 1.75 : fx.look.theme.pixel > 0 ? 1 : 1.26);
    const travel = scatter * motion;
    const impact = 0.14 + stagger * 0.5 + 0.4;
    fx.sound('hit', { at: 0.14, pitch: 1.24, volume: 0.42 });
    fx.sound('hit', { at: impact, pitch: 0.68, volume: 0.54 });
    fx.feel({ at: impact, shake: 0.065 });

    const breaks: { seamX: number; seamY: number; foot: number; direction: number; snap: number; fold: number; thick: number }[] = [];
    for (let i = 0; i < n; i++) {
      // Work from the outer sticks towards the one resting on top in front.
      const index = i % 2 ? n - 1 - Math.floor(i / 2) : i / 2;
      const lane = index - (n - 1) / 2;
      const foot = lane * spacing;
      const direction = lane === 0 ? fx.rand.sign() : Math.sign(lane);
      const lean = foot * 0.42 + fx.rand.range(-0.16, 0.16);
      const half = length * 0.25 * fx.rand.range(0.79, 1.04);
      const thick = width * fx.rand.range(0.9, 1.1);
      const seamX = foot - 2 * half * Math.sin(lean);
      const seamY = 2 * half * Math.cos(lean) + 0.045;
      const grain = fx.rand.range(0, 17);
      const snap = 0.14 + stagger * i / (n - 1);
      const fold = fx.rand.range(0.33, 0.41) * (calm ? 1.25 : 1);
      for (const side of [-1, 1]) {
        const x = seamX - side * half * Math.sin(lean);
        const y = seamY + side * half * Math.cos(lean);
        const roll = direction * (side > 0 ? -1 : 1);
        const endX = foot * 0.84 + roll * travel * fx.rand.range(0.26, 0.48);
        const endY = thick * 0.46 + (side > 0 ? thick * 0.64 : 0) + (n-i-1)*0.037;
        const endAngle = -roll * Math.PI * 0.5 + fx.rand.range(-0.21, 0.21);
        const delay = snap + (side > 0 ? 0.055 : 0);
        const duration = 1.3 + fx.rand.range(0, 0.22);
        const light = keys([0, 0.12], [(snap-0.07)/duration, 0.18], [snap/duration, 1], [0.64, 0.52], [1, 0]);
        const progress = (u: number) => unit((u*duration-delay) * gravity / fold);
        const erode = (u: number) => 1 - ease.smooth(unit((u-0.69)/0.305));
        fx.shape(charcoal, {
          name: 'sticks', dur: duration,
          pos: u => {
            const t = progress(u);
            const slide = ease.out(t);
            const drop = calm ? ease.smooth(t) : t*t;
            const drift = Math.max(0, u*duration-delay);
            const hop = unit((drift*gravity-fold)/0.19);
            return [x + (endX-x)*slide + fx.look.wind * drift*drift * 0.05,
              y + Math.sign(force)*((endY-y)*drop + motion*0.11*Math.sin(Math.PI*hop)) - endY*(1-erode(u))*t];
          },
          rot: u => lean + (endAngle-lean)*ease.smooth(progress(u)),
          size: [u => thick*0.64*erode(u), u => half*1.31*erode(u)],
          color: 'primary', color2: 'secondary', color3: 'accent',
          p: { grain, side, tint, heat: u => heat * light(u) },
        });
      }
      breaks.push({ seamX, seamY, foot, direction, snap, fold, thick });
    }
    // Keep the light debris in a single foreground batch, clear of the falling sticks.
    for (const { seamX, seamY, foot, direction, snap, fold, thick } of breaks) {
      fx.sprites({
        name: 'flakes', at: snap, emit: 0.13, count: flakes * fx.intensity / n,
        from: { shape: 'point', at: [seamX, seamY] }, sprite: 'shard',
        dir: Math.PI/2 - direction*0.91, spread: 1.95, speed: [2.3*travel, 4.75*travel],
        gravity: 10.6, drag: 1.95, life: [0.45, 0.77], rot: [0, 6.28], spin: [-9*motion, 9*motion],
        size: [flake*0.65, flake], aspect: [1.24, 1.86], sizeOver: keys([0, 0.4], [0.12, 1], [0.58, 0.93], [1, 0]),
        color: ['accent', 'core', 'primary', 'secondary'], glow: 0.13*heat,
      });
      fx.sprites({
        name: 'chips', at: snap + fold, emit: 0.065, sprite: 'shard',
        from: { shape: 'point', at: [foot * 0.84, thick * 0.45] },
        count: Math.max(3, flakes * 0.67 / n) * fx.intensity, life: [0.26, 0.47],
        dir: Math.PI / 2 - direction * 0.72, spread: 1.32, speed: [1.7 * travel, 3.7 * travel],
        gravity: 12, drag: 1.8, spin: [-11 * motion, 11 * motion], rot: [0, 6.28],
        size: [flakeSize * 0.42, flakeSize * 0.92], aspect: [1.3, 1.95],
        sizeOver: keys([0, 1], [0.47, 0.82], [1, 0]), color: ['accent', 'primary', 'secondary'],
      });
    }
  },
});
