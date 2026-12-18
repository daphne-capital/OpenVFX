import { defineEffect, fall, keys } from '../../core/index.ts';

type Builder = Parameters<Parameters<typeof defineEffect>[0]['build']>[0];
const cycle = 2;
const turn = 2 * Math.PI;

function hang(fx: Builder, calm: boolean) {
  const p = fx.p;
  const close = { size: keys([0, 1], [0.28, 0.76], [0.68, 0], [1, 0]), alpha: keys([0, 1], [0.45, 1], [0.7, 0], [1, 0]) };
  const gauge = p.gauge! * Math.sqrt(fx.intensity);
  const swing = p.swing! * (calm ? 0.14 : 1);
  const flat = fx.look.solid > 0;
  const count = Math.round(p.count!);
  // The centre lead reaches the origin twice a cycle. Shorter leads trail behind it.
  for (let i = count - 1; i >= 0; --i) {
    const side = Math.ceil(i / 2) * (i % 2 === 1 ? -1 : 1);
    const anchor = side * p.spacing!;
    const length = p.length! * (i === 0 ? 1 : 0.76 - 0.055 * i);
    const phase = side * p.lag!;
    const w = gauge * (i === 0 ? 1 : 0.83);
    const tint = i % 2 === 0 ? 'primary' : 'accent';
    // Integrate a linearly changing tangent. The free end bends behind the mount
    // as the lead reverses, without stretching the cable at either extreme.
    function point(s: number, u: number, across = 0): [number, number] {
      const t = turn * (u - 0.25) + phase;
      const angle = swing * Math.sin(t) / (1 + 0.16 * Math.abs(side));
      const bend = p.bend! * (calm ? 0.25 : 1) * Math.sin(t) * Math.cos(t + 0.6);
      const half = bend * s * 0.5;
      const chord = length * s * (Math.abs(half) < 0.0001 ? 1 : Math.sin(half) / half);
      const a = angle + half;
      return [anchor + chord * Math.sin(a) + across * Math.cos(a + half),
        p.length! - chord * Math.cos(a) + across * Math.sin(a + half)];
    }
    const path = (s: number, u: number) => point(s, u);
    const base = { dur: cycle, close, path, tail: 0, head: 0.94, segments: 12 };
    if (!flat) fx.ribbon({ ...base, name: 'current', width: w * 2.35, color: tint, alpha: 0.18, glow: 1 });
    fx.ribbon({ ...base, name: 'insulation', width: w, color: 'secondary', glow: 0 });
    fx.ribbon({ ...base, name: 'current', width: w * 0.54, color: tint, glow: 0.55 });
    fx.ribbon({ ...base, name: 'current', width: w * 0.15, color: 'core', glow: 0.8,
      path: (s, u) => point(s, u, -w * 0.1) });
    const start = fx.rand.next() * 0.5;
    for (let j = 0; j < 2; ++j) {
      const front = (u: number) => ((u * (calm ? 1 : 2) + start + j * 0.5) % 1) * (1 + p.packet!);
      fx.ribbon({ ...base, name: 'pulses', width: w * 0.8, color: 'core', glow: 1,
        head: u => 0.84 * Math.min(1, front(u)), tail: u => 0.84 * Math.max(0, front(u) - p.packet!),
        taper: s => 0.4 + 0.6 * s });
    }
    // Ribbed strain relief, a locking collar and paired exposed contacts.
    const sleeve = (a: number, b: number, width: number, color: 'primary' | 'secondary' | 'core' | 'accent') => {
      fx.ribbon({ ...base, name: 'plugs', segments: 3, tail: a, head: b, width: w * width, color, glow: 0 });
    };
    sleeve(0, 0.085, 1.85, 'secondary');
    sleeve(0.038, 0.065, 1.95, 'accent');
    sleeve(0.82, 0.945, 1.55, 'secondary');
    sleeve(0.85, 0.875, 1.68, tint);
    sleeve(0.9, 0.94, 1.85, 'accent');
    for (const sign of [-1, 1]) {
      fx.ribbon({ ...base, name: 'plugs', segments: 3, tail: 0.94, head: 1, width: w * 0.36, color: 'core', glow: 0.4,
        path: (s, u) => point(s, u, sign * w * 0.44) });
    }
  }
  for (const at of [0.5, 1.5]) {
    fx.sprites({ name: 'spray', at, count: p.drops! * fx.intensity, sprite: 'spark',
      dir: Math.PI / 2, spread: 1.32, speed: calm ? [0.7, 1.5] : [1.7, 3.9 + p.splash!], gravity: 12,
      life: [0.18, 0.42], size: [0.04, 0.08], aspect: [1.2, 2.4], sizeOver: fall(0.35),
      color: ['core', 'accent', 'primary'], glow: 0.65, close });
    if (p.splash! > 0) {
      const progress = (u: number) => Math.min(1, Math.max(0, (u * cycle - at) / 0.46));
      fx.ribbon({ name: 'spray', dur: cycle, close, head: 1, tail: 0, color: 'accent',
        width: u => 0.055 * p.splash! * Math.sin(Math.PI * Math.sqrt(progress(u))), glow: 0.32,
        path: (s, u) => {
          const v = progress(u);
          const radius = p.splash! * (0.09 + v * (2 - v));
          return [radius * Math.cos(turn * s), 0.15 * radius * Math.sin(turn * s)];
        } });
    }
  }
  fx.sound('charge', { loop: true });
}

export default defineEffect({
  id: 'tech.swinging-power-cables', title: 'Swinging glowing power cables', category: 'tech',
  use: 'Place at the lowest point of a live cable swinging from a damaged ceiling until power is cut.',
  find: {
    en: ['swinging glowing power cables', 'dangling live wires', 'swaying neon cords', 'loose electrical leads'],
    zh: ['摆动的发光电缆', '摇晃的带电电线', '悬垂电源线'],
  },
  events: [], kind: 'cord', objects: ['insulation', 'plugs'], elemental: true,
  timing: 'loop', duration: cycle, release: 0.52, center: [0, 1.65], extent: 2.55, extentMax: 4.45,
  params: {
    count: { default: 3, min: 1, max: 4, about: 'Number of hanging leads including the long central cable.' },
    length: { default: 3.4, min: 2.6, max: 4.2, about: 'Height of the overhead mounts above the contact point.' },
    spacing: { default: 0.95, min: 0.65, max: 1.25, about: 'Horizontal gap between adjacent sockets.' },
    gauge: { default: 0.23, min: 0.13, max: 0.3, about: 'Thickness of the insulated cable and its plug.' },
    swing: { default: 0.55, min: 0.22, max: 0.78, about: 'Maximum deflection of the lead from vertical in radians.' },
    bend: { default: 0.56, min: 0.15, max: 0.95, about: 'Flex in the cable as the tip follows the socket.' },
    lag: { default: 0.53, min: 0.18, max: 1.12, about: 'Phase difference in radians between neighbouring swings.' },
    packet: { default: 0.15, min: 0.06, max: 0.28, about: 'Share of the cable lit by each passing surge.' },
    drops: { default: 6, min: 2, max: 32, about: 'Number of sparks or droplets scattered at each low pass.' },
    splash: { default: 0, min: 0, max: 1.35, about: 'Radius of the water ripple at contact, 0 for none.' },
  },
  variants: {
    splash: { about: 'A single bright cable skims water and throws up a fan of blue droplets.',
      colors: ['#36dcff', '#2756bc', '#8bf9ff'], params: { count: 1, drops: 32, splash: 1.3, gauge: 0.23, swing: 0.73 } },
    overload: { about: 'A bundle of heavy orange leads swings hard with broad surges of current.',
      colors: ['#ff662b', '#a31b43', '#ffc24c'], params: { count: 4, gauge: 0.22, packet: 0.26, lag: 0.82 }, speed: 1.28 },
    standby: { about: 'Two fine violet cords rock gently on a quiet backup supply.',
      colors: ['#b385ff', '#52389f', '#ed8aff'], params: { count: 2, swing: 0.24, gauge: 0.13, drops: 2 }, speed: 0.65 },
  },
  build(fx) { hang(fx, false); },
  reduced(fx) { hang(fx, true); },
});
