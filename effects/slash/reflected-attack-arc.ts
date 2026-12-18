import { defineEffect, ease, fall, keys } from '../../core/index.ts';

// Distance from the parry point is measured outwards on both legs. The incoming
// cut runs backwards along its leg; the reflected blade opens above it.
function leg(t: number, reach: number, rise: number, bow: number): [number, number] {
  return [reach * t, rise * t + bow * 4 * t * (1 - t)];
}

export default defineEffect({
  id: 'slash.reflected-attack-arc',
  title: 'Reflected attack arc',
  category: 'slash',
  use: 'Place at the point of a parry, facing the attacker, to turn a low incoming cut back in a high sweeping arc.',
  find: {
    en: ['reflected attack arc', 'deflected slash', 'parry counterattack', 'rebound blade trail', 'return to sender', 'reflect sword strike'],
    zh: ['反弹攻击弧光', '格挡反击', '弹反刀光', '斩击反射', '攻击折返', '反击剑气'],
  },
  events: ['hit.heavy'],
  timing: 'once', duration: 0.74,
  extent: 1.95, extentMax: 2.8, center: [1.1, 0],
  kind: 'sweep', objects: [], elemental: true,
  params: {
    reach: { default: 2.8, min: 1.9, max: 3.6, about: 'Distance from the parry to the tip of the returning strike.' },
    rise: { default: 0.92, min: 0.48, max: 1.4, about: 'Height separating each blade tip from the line of attack.' },
    bow: { default: 0.54, min: 0.2, max: 0.95, about: 'Extra arch at the middle of the returning blade.' },
    width: { default: 0.34, min: 0.2, max: 0.52, about: 'Thickness of the two tapered cuts.' },
    guard: { default: 0.78, min: 0.45, max: 1.15, about: 'Half-height of the bowed guard at contact.' },
    speed: { default: 1, min: 0.8, max: 1.55, about: 'Speed of the reflected edge as it sweeps back.' },
    sparks: { default: 12, min: 4, max: 24, about: 'Number of sparks knocked from the point of reversal.' },
  },
  variants: {
    riposte: { about: 'A swift narrow riposte skims just above the original strike.', params: { speed: 1.55, width: 0.21, rise: 0.52, bow: 0.26, sparks: 5 }, colors: ['#39ded5', '#216bcb', '#dcfff7'] },
    highGuard: { about: 'A tall guard throws the blow overhead in a deep golden curve.', params: { rise: 1.38, guard: 1.12, bow: 0.92, reach: 2.1, speed: 0.85 }, colors: ['#ffbd33', '#c74720', '#ffec89'] },
    shatter: { about: 'A broad violet counter sends a dense fan of splinters back at the attacker.', params: { width: 0.51, sparks: 24, reach: 3.5, guard: 0.56 }, colors: ['#b776ff', '#5930cc', '#ff639b'] },
  },
  build(fx) {
    const { reach, rise, bow, width, guard, speed, sparks } = fx.p as Record<'reach' | 'rise' | 'bow' | 'width' | 'guard' | 'speed' | 'sparks', number>;
    const hit = 0.21;
    const weight = width * Math.sqrt(fx.intensity);
    const tilt = fx.rand.range(-0.13, 0.13);
    const cut = (s: number) => Math.sin(Math.PI * s) ** 0.78 * (0.52 + s);
    const approach = hit + 0.27;
    const inHead = (u: number) => Math.min(1, u * approach / hit);
    const inTail = keys([0, 0], [hit / approach, 0.07], [0.76, 0.36], [1, 1]);
    const inWidth = keys([0, 0.22], [0.29, 1], [0.53, 1], [1, 0]);
    const arrival = (s: number, u: number): [number, number] => {
      const t = 1 - (inTail(u) + s * (inHead(u) - inTail(u)));
      return leg(t, reach * 0.9, -rise, -bow * 0.48);
    };
    for (const bright of [false, true]) {
      fx.ribbon({ name: 'incoming', dur: approach, path: arrival, taper: cut,
        width: u => weight * (bright ? 0.28 : 0.84) * inWidth(u),
        color: bright ? 'accent' : 'secondary', glow: bright ? 0.7 : 0.15 });
    }

    // The guard flexes away from the attacker, then springs back through contact.
    const opening = keys([0, 0.15], [0.32, 1], [0.64, 1.1], [1, 0.78]);
    const recoil = keys([0, 0], [0.32, 0], [0.45, 0.09], [0.68, -0.05], [1, 0]);
    const thickness = keys([0, 0], [0.32, 1], [0.58, 0.85], [1, 0]);
    fx.ribbon({ name: 'guard', at: 0.08, dur: 0.4,
      path: (s, u) => {
        const v = 2 * s - 1;
        const span = guard * opening(u);
        return [-span * (0.39 * v * v + recoil(u)), v * span];
      },
      width: u => weight * 0.61 * thickness(u),
      taper: s => Math.sin(Math.PI * s), color: ['primary', 'core', 'primary'], glow: 0.65 });

    const travel = 0.23 / speed;
    const flight = 0.48;
    const returnPath = (s: number, u: number, offset: number): [number, number] => {
      const end = ease.out(Math.min(1, u * flight / travel));
      const start = Math.max(0, (u - 0.29) / 0.71) ** 1.6;
      const t = start + (end - start) * s;
      const [x, y] = leg(t, reach, rise, bow);
      return [x, y + offset * blade(u) * cut(s)];
    };
    const blade = keys([0, 0], [0.16, 1], [0.44, 1], [0.73, 0.58], [1, 0]);
    fx.ribbon({ name: 'returnArc', at: hit, dur: flight, path: (s, u) => returnPath(s, u, 0),
      width: u => weight * blade(u), taper: cut, color: ['secondary', 'primary', 'primary'], glow: 0.4 });
    fx.ribbon({ name: 'returnArc', at: hit, dur: flight, path: (s, u) => returnPath(s, u, weight * 0.15),
      width: u => weight * 0.3 * blade(u), taper: cut, color: ['accent', 'core'], glow: 0.95 });
    const lag = 0.023 / speed;
    fx.ribbon({ name: 'wake', at: hit + lag, dur: flight - lag, path: (s, u) => returnPath(s, u, -weight * 0.74),
      width: u => weight * 0.21 * blade(u), taper: cut, color: 'accent', glow: 0.55 });

    for (let i = 0; i < 3; i++) {
      const angle = tilt + i * Math.PI / 3;
      const len = guard * (i === 0 ? 0.9 : 0.68);
      fx.ribbon({ name: 'clash', at: hit - 0.015, dur: 0.2,
        path: (s, u) => {
          const r = (2 * s - 1) * len * keys([0, 0], [0.24, 1], [1, 0.1])(u);
          return [r * Math.cos(angle), r * Math.sin(angle)];
        }, width: u => weight * 0.5 * fall(0.24)(u), taper: s => 1 - Math.abs(2 * s - 1), color: 'core', glow: 0.9 });
    }
    fx.sprites({ name: 'sparks', sprite: 'spark', at: hit, count: sparks * fx.intensity,
      dir: tilt, spread: 3.15, speed: [2.5, 7.5], drag: 4.6, gravity: 3.5, life: [0.17, 0.42],
      size: [0.04, 0.075], aspect: [1.8, 3.8], sizeOver: fall(0.12), color: ['core', 'accent', 'primary'], glow: 0.85 });
    fx.signal('reflect', hit);
    fx.feel({ at: hit, shake: 0.12, hitstop: 35 });
    fx.sound('hit', { at: hit });
  },
});
