import { defineEffect } from '../../core/index.ts';
import { ring } from '../../shapes/basic.ts';

const turn = 2 * Math.PI;

export default defineEffect({
  id: 'light.friction-ring',
  title: 'Friction ring cooling down',
  category: 'light',
  use: 'Place at the centre of a stopped rotor or a grinding contact to leave a hot circular wear mark that cools in patches.',
  find: {
    en: ['orange friction ring cooling down', 'brake disc afterglow', 'hot circular wear mark', 'grinding sparks', 'cooling rotor'],
    zh: ['橙色摩擦环逐渐冷却', '刹车盘余辉', '高温磨痕', '打磨火花', '转子降温'],
  },
  events: ['hit.heavy'],
  timing: 'once',
  duration: 1.6,
  extent: 1.95,
  extentMax: 2.65,
  kind: 'rings',
  objects: [],
  elemental: true,
  params: {
    radius: { default: 1.16, min: 0.78, max: 1.6, about: 'Radius of the circular contact track.' },
    width: { default: 0.29, min: 0.18, max: 0.4, about: 'Full width of the rubbed band.' },
    cooling: { default: 1.38, min: 0.86, max: 1.54, about: 'Seconds before the last hot patch goes dark.' },
    slip: { default: 1.32, min: 0.25, max: 2.6, about: 'Radians the hot streaks travel before the rotor stops.' },
    patches: { default: 7, min: 4, max: 11, about: 'Number of independently cooling contact patches.' },
    sparks: { default: 18, min: 6, max: 36, about: 'Number of sparks sheared from the two contact points.' },
    speed: { default: 3.8, min: 2, max: 5.4, about: 'Launch speed of the tangential sparks in units per second.' },
  },
  variants: {
    brakeDisc: { about: 'A broad orange brake track stays hot after a hard stop.', colors: ['#ff801a', '#b72c0d', '#ffcf51', '#fff1ba'], params: { width: 0.38, cooling: 1.53, slip: 0.52, patches: 5 } },
    grinder: { about: 'A small fast grinding wheel throws a dense fan of bright filings.', scale: 0.8, params: { sparks: 35, speed: 5.2, width: 0.19, slip: 2.5, cooling: 0.92 } },
    ceramic: { about: 'A large pale ceramic track bleeds off heat in fine streaks without sparks.', colors: ['#76eaff', '#5361cf', '#cdfaff'], params: { radius: 1.48, patches: 11, width: 0.21 }, parts: { sparks: { off: true } } },
  },
  build(fx) {
    const { radius, width, cooling, slip, patches, sparks, speed } = fx.p as Record<
      'radius' | 'width' | 'cooling' | 'slip' | 'patches' | 'sparks' | 'speed', number>;
    const k = Math.sqrt(fx.intensity);
    const r = radius * k;
    const w = width * k;
    const n = Math.round(patches);
    const start = fx.rand.range(0, 1) * turn;
    const soft = fx.look.solid === 0;
    const drift = (u: number) => slip * (1 - Math.pow(Math.max(0, 1 - u * 2.6), 3));

    // The wear groove stays put; only the bright material slides along it.
    const box = r * 1.32 + w * 0.64;
    fx.shape(ring, {
      name: 'track', space: 'ground', size: box, dur: cooling * 0.68,
      color: 'secondary', color2: 'primary', glow: 0.22,
      alpha: u => soft ? 0.95 * (1 - u * u) : 1,
      p: { radius: r / box, width: u => w / box * Math.pow(1 - u, 0.84) },
    });
    const pitch = turn / n;
    for (let i = 0; i < n; i++) {
      const a = start + pitch * (i + 0.12 * fx.rand.range(0, 1));
      const length = pitch * (0.76 + 0.26 * fx.rand.range(0, 1));
      const life = i === 0 ? 1 : 0.54 + 0.44 * fx.rand.range(0, 1);
      const offset = (fx.rand.range(0, 1) - 0.5) * 0.26;
      const contact = 0.48 + 0.26 * fx.rand.range(0, 1);
      // Wear is deepest at the leading edge. The thin trailing end cools first.
      fx.ribbon({
        name: 'heat', space: 'ground', dur: cooling * life,
        path: (s, u) => {
          const angle = a + length * s + drift(u * life);
          const d = r + w * (offset + 0.13 * (s - 0.5));
          return [d * Math.cos(angle), d * Math.sin(angle)];
        },
        width: u => w * contact * (1 - u * u), taper: s => Math.sin(Math.PI * s) ** 0.38,
        tail: u => u ** 2.4, color: ['secondary', 'primary', 'accent', 'accent'],
        alpha: u => soft ? 1 - u ** 1.5 : 1, glow: 0.64,
      });
      // Only the deepest grooves catch a second line of reflected heat.
      const edge = i % 2 ? -0.36 : 0.36;
      if (i % 3 === 0) fx.ribbon({
        name: 'scoring', space: 'ground', dur: cooling * life * 0.63,
        path: (s, u) => {
          const angle = a + length * (s + 0.21) + drift(u * life * 0.63);
          const d = r + w * edge;
          return [d * Math.cos(angle), d * Math.sin(angle)];
        },
        width: u => w * 0.21 * (1 - u), taper: s => 0.2 + 0.8 * s,
        tail: u => u * u, color: ['primary', 'accent', 'core'], glow: 0.92,
      });
    }
    for (let j = 0; j < 2; j++) {
      const a = start + j * Math.PI;
      fx.sprites({
        name: 'sparks', space: 'ground', sprite: 'spark', count: sparks * fx.intensity * (j ? 0.36 : 0.64),
        from: { shape: 'disc', r: w * 0.35, at: [r * Math.cos(a), r * Math.sin(a)] },
        dir: a + 1.12, spread: 0.86, speed: [0.46 * speed * k, speed * k], drag: 2.6,
        emit: 0.13, life: [0.23, 0.48], size: [0.048 * k, 0.086 * k], aspect: [1.8, 4.2],
        sizeOver: u => 1 - u ** 1.5, color: ['core', 'accent', 'primary', 'secondary'], glow: 0.95,
      });
    }
    fx.sound('hit', { volume: 0.36 });
  },
});
