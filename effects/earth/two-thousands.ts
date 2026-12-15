import { bump, clamp01, defineEffect, ease, fall, keys, ramp } from '../../core/index.ts';
import { glow, ring } from '../../shapes/basic.ts';
import { earthHandset } from '../../shapes/earth-handset.ts';

const D = 1.6;
/** Where the shape puts the hinge and how long the handset is, in the shape's own half-size units. */
const HX = -0.25;
const HY = -0.3;
const LEN = 0.7;
/** The lid starts to move this long after the effect starts, and the handset pops in just before. */
const T0 = 0.12;

export default defineEffect({
  id: 'earth.two-thousands',
  title: 'Flip phone snap',
  category: 'earth',
  use: 'A flip handset springs open with a click and its screen light spills across the keypad. Play it where an old-style phone is opened, a call comes in or a retro gadget wakes up.',
  find: {
    en: ['flip phone', 'clamshell', 'snap open', 'handset', '2000s', 'retro phone', 'hinge click', 'screen glow'],
    zh: ['翻盖手机', '翻盖', '手机开盖', '千禧年代', '屏幕光', '复古手机'],
  },
  events: ['ui.ready', 'ui.confirm'],
  timing: 'once',
  duration: D,
  extent: 1.6,
  // At handsetSize 2 the quad is 2.9 units across a half, and the glow reaches no further than its edge.
  extentMax: 3,
  params: {
    handsetSize: { default: 1.1, min: 0.6, max: 2, about: 'Length of the handset in units.' },
    lidAngle: { default: 2, min: 1.3, max: 2.6, about: 'How far the lid swings open in radians: 1.3 barely past upright, 2.6 flung right back.' },
    hingeSpeed: { default: 1, min: 0.5, max: 2.5, about: 'How fast the hinge snaps: 0.5 a lazy swing, 2.5 a sharp flick.' },
    bounce: { default: 0.6, min: 0, max: 1, about: 'How far the lid overshoots and springs back; 0 stops dead at its angle.' },
    glowSpill: { default: 1.2, min: 0.6, max: 1.8, about: 'How far the screen light spills, as a multiple of the handset length.' },
    glowPower: { default: 1, min: 0.45, max: 1, about: 'How brightly the screen, the keys and the spill are lit.' },
    thickness: { default: 1, min: 0.6, max: 1.7, about: 'How thick the handset is: 0.6 a razor, 1.7 a brick.' },
    keys: { default: 5, min: 3, max: 8, about: 'How many keys sit on the keypad.' },
    clickSparks: { default: 7, min: 0, max: 16, about: 'How many sparks jump from the hinge at the click; 0 for none.' },
  },
  variants: {
    mint: {
      about: 'A mint-green glow and a thin handset that flicks open fast and stays put.',
      colors: { primary: '#2fd6a0', secondary: '#146b57', accent: '#b6ffe6', core: '#effffa' },
      params: { thickness: 0.65, hingeSpeed: 2, bounce: 0.15 },
    },
    brick: {
      about: 'A fat, heavy handset in red that swings slowly and spills a wide warm glow.',
      colors: ['#e0453a', '#7a1717', '#ffd0a8', '#fff2e0'],
      params: { thickness: 1.6, hingeSpeed: 0.6, bounce: 0.9, glowSpill: 1.7, keys: 8, clickSparks: 14 },
    },
    flung: {
      about: 'Flung wide open past flat, a long handset and a dim, narrow glow with no sparks.',
      params: { lidAngle: 2.55, handsetSize: 1.6, glowSpill: 0.7, glowPower: 0.5, clickSparks: 0 },
    },
    ghost: {
      about: 'A pale ghostly handset with only its screen and its glow, no keypad and no click.',
      colors: ['#bfe4ff', '#5d8bd6', '#ffffff'], parts: { keypad: { off: true }, click: { off: true } },
    },
  },
  build(fx) {
    const k = Math.sqrt(fx.intensity);
    const flat = fx.look.solid > 0;
    const K = (fx.p.handsetSize / LEN) * k;
    const theta = fx.p.lidAngle;
    const tOpen = 0.17 / fx.p.hingeSpeed;
    // The lid's angle as a share of its final one: it snaps open and springs a little past before it settles.
    const spring = (t: number): number => {
      const x = clamp01((t - T0) / tOpen);
      const s = 2.5 * fx.p.bounce;
      return 1 + (s + 1) * (x - 1) ** 3 + s * (x - 1) ** 2;
    };
    const open = (u: number): number => theta * spring(u * D);
    // The handset pops in, and leaves by shrinking in every style; a soft style also fades it.
    const scale = (u: number): number => {
      const t = u * D;
      const enter = 0.7 + 0.3 * ease.outBack(clamp01(t / 0.12));
      const leave = 1 - (flat ? 0.95 : 0.5) * ease.in(clamp01((t - 1.15) / 0.45));
      return enter * leave;
    };
    const size = (u: number): number => K * scale(u);
    const alpha = flat ? 1 : keys([0, 0], [0.06, 1], [0.72, 1], [1, 0]);
    // The screen lights as the lid comes past half of its swing, and the light drains as the handset leaves.
    const lit = (u: number): number => {
      const t = u * D;
      const rise = ease.smooth(clamp01((spring(t) - 0.45) / 0.5));
      return fx.p.glowPower * rise * (1 - ease.smooth(clamp01((t - 1.05) / 0.4)));
    };
    const geometry = {
      hx: HX, hy: HY, len: LEN, tb: 0.09 * fx.p.thickness, tl: 0.1 * fx.p.thickness, reach: fx.p.glowSpill, keys: Math.round(fx.p.keys),
    };
    const base = { dur: D, size, alpha };

    // A soft halo on the screen in styles with soft light; flat styles have the glow wedge alone.
    if (!flat) {
      fx.shape(glow, {
        name: 'glow', dur: D, size: (u) => K * scale(u) * 0.5 * (0.7 + 0.5 * fx.p.glowSpill / 1.2), color: 'accent', color2: 'core', glow: 1,
        alpha: (u) => 0.55 * lit(u),
        pos: (u) => {
          const a = open(u);
          const s = K * scale(u);
          return [(HX + Math.cos(a) * LEN * 0.55 + Math.sin(a) * 0.1) * s, (HY + Math.sin(a) * LEN * 0.55 - Math.cos(a) * 0.1) * s];
        },
        p: { power: 2 },
      });
    }

    fx.shape(earthHandset, {
      name: 'body', ...base, color: 'accent', color2: 'core', color3: 'primary',
      p: { ...geometry, mode: 0, lit, open },
    });
    fx.shape(earthHandset, {
      name: 'lid', ...base, color: 'primary', color2: 'core',
      p: { ...geometry, mode: 1, lit, open },
    });


    fx.shape(earthHandset, {
      name: 'glow', ...base, color: 'secondary', color2: 'accent', glow: 1, alpha,
      p: { ...geometry, mode: 2, lit, open },
    });
    fx.shape(earthHandset, {
      name: 'keypad', ...base, color: 'accent', color2: 'core',
      p: { ...geometry, mode: 3, lit, open },
    });

    // The click: a ring and a few sparks where the hinge meets its stop.
    const tClick = T0 + tOpen * 0.9;
    const hinge: [number, number] = [HX * K, HY * K];
    fx.shape(ring, {
      name: 'click', at: tClick, dur: 0.22, pos: hinge, size: ramp(0.25 * K, 0.5 * K, ease.outCubic), color: 'core', color2: 'primary',
      alpha: fall(0.2, ease.out), glow: 0.9, p: { radius: ramp(0.3, 0.9, ease.outCubic), width: ramp(0.12, 0.03, ease.out) },
    });
    if (fx.p.clickSparks >= 1) {
      fx.sprites({
        name: 'click', sprite: 'spark', at: tClick, count: fx.p.clickSparks * fx.intensity, emit: 0.03, life: [0.2, 0.42],
        from: { shape: 'point', at: hinge }, dir: Math.PI * 0.62, spread: 1.7, speed: [2 * (K / 1.57), 5 * (K / 1.57)], drag: 4, gravity: 5,
        size: [0.05, 0.09], aspect: [2, 4], sizeOver: fall(0.3), color: ['core', 'accent', 'primary'], glow: 1,
      });
    }

    fx.light({ name: 'glow', at: T0, dur: D - T0, color: 'accent', radius: 4 * K, intensity: keys([0, 0], [0.3, 1.2], [0.7, 1], [1, 0]) });
    fx.sound('pop', { at: tClick });
    fx.sound('sparkle', { at: tClick + 0.1, volume: 0.6 });
  },
});
