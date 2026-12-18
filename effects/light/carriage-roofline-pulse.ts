import { clamp01, defineEffect, keys } from '../../core/index.ts';
import { disc, glow } from '../../shapes/basic.ts';

// A shallow clerestory with rolled shoulders and a little kick at the eaves.
function profile(x: number, rise: number): number {
  const t = Math.abs(x);
  return rise * (0.42 - 0.24 * t * t - 0.76 * smooth((t - 0.61) / 0.35) + 0.12 * smooth((t - 0.96) / 0.04));
}

function smooth(t: number): number {
  const x = clamp01(t);
  return x * x * (3 - 2 * x);
}

function beat(u: number, start: number, length: number): number {
  const t = (u - start) / length;
  return smooth(t / 0.28) * smooth((1 - t) / 0.72);
}

export default defineEffect({
  id: 'light.carriage-roofline-pulse',
  title: 'Warm carriage roofline pulse',
  category: 'light',
  use: 'Place at the middle of a coach roof to send a warm pulse along its curved trim and out to the corner lamps.',
  find: {
    en: ['warm carriage roofline pulse', 'coach roof lights', 'carriage lantern ripple', 'golden eaves glow', 'train carriage roof trim', 'arched marquee lights'],
    zh: ['车厢顶沿暖光脉冲', '马车车顶灯光', '车厢轮廓流光', '暖黄灯串', '屋檐灯光波纹'],
  },
  events: ['spawn'],
  timing: 'once', duration: 1.4, extent: 2.65, extentMax: 3.55,
  kind: 'glow', objects: [],
  params: {
    span: { default: 2.12, min: 1.4, max: 2.8, about: 'Distance from the crown to each end of the trim.' },
    rise: { default: 0.53, min: 0.2, max: 0.92, about: 'Height of the arch above the dipped eaves.' },
    width: { default: 0.13, min: 0.08, max: 0.21, about: 'Thickness of the illuminated moulding.' },
    pairs: { default: 3, min: 1, max: 4, about: 'Pairs of lights flanking the centre lamp.' },
    radius: { default: 0.16, min: 0.1, max: 0.24, about: 'Size of each lamp as the pulse reaches it.' },
    travel: { default: 0.38, min: 0.16, max: 0.5, about: 'Fraction of the cue spent carrying light to the corners.' },
    spill: { default: 0.44, min: 0.24, max: 0.68, about: 'Reach of the soft pools and the height of the corner glints.' },
  },
  variants: {
    nightTrain: { about: 'A long low row of close blue lamps for a sleeper train.', colors: ['#65baff', '#3d4392', '#91ffef'], params: { span: 2.75, pairs: 4, rise: 0.23, radius: 0.12 } },
    royalCoach: { about: 'High shoulders and large rose-gold lights for a ceremonial coach.', colors: ['#ffb54c', '#b43845', '#ffe9bd'], params: { rise: 0.88, pairs: 2, radius: 0.23, width: 0.18 }, speed: 0.8 },
    quickBoarding: { about: 'A compact fast signal over the door of a waiting carriage.', params: { span: 1.45, pairs: 3, travel: 0.18, spill: 0.27 }, speed: 1.45, parts: { glints: { off: true } } },
  },
  build(fx) {
    const { span, rise, width, pairs, radius, travel, spill } = fx.p as Record<'span' | 'rise' | 'width' | 'pairs' | 'radius' | 'travel' | 'spill', number>;
    const n = Math.round(pairs);
    const flat = fx.look.solid > 0;
    const k = Math.sqrt(fx.intensity);
    const arc = (s: number): [number, number] => [span * s, profile(s, rise)];
    const lit = keys([0, 0], [0.11, 1], [travel + 0.13, 0.88], [0.78, 0.46], [0.94, 0], [1, 0]);
    const heat = fx.recoloured('lamps', true) ? 'primary' : 'gold';
    const tint = fx.recoloured('trim') ? 'primary' : 'gold';
    const edge = fx.recoloured('fillet') ? 'accent' : 'gold';
    const count = 2 * n + 1;
    const lights = Array.from({ length: count }, (_, i) => {
      const s = (i - n) / n;
      const corner = Math.abs(s) === 1;
      const r = Math.min(radius, span / n * 0.45) * k * (0.91 + 0.18 * fx.rand.next()) * (corner || !s ? 1.24 : 1);
      const start = 0.025 + Math.abs(s) * travel;
      const pulse = (u: number) => beat(u, start, 0.43);
      return { s, r, pos: arc(s), pulse, start };
    });

    // Light falls behind the trim first; flat looks get a solid stepped rim instead.
    const beacons = lights.filter(({ s }) => s === 0 || Math.abs(s) === 1);
    for (const { pos, pulse, r } of beacons) {
      if (!flat) {
        fx.shape(glow, { dur: fx.duration * 0.93, name: 'spill', pos, size: u => (spill + r) * (0.42 * lit(u) + 0.54 * pulse(u)),
          color: 'gold', color2: 'gold', alpha: u => 0.38 * lit(u) + 0.54 * pulse(u), glow: 0.65 });
      } else {
        fx.shape(disc, { dur: fx.duration * 0.93, name: 'spill', pos, size: u => (r + 0.18 * spill) * (0.64 * lit(u) + 1.06 * pulse(u)),
          color: 'secondary', color2: 'gold', p: { hole: -0.1, radius: 0.65, bloom: 0 } });
      }
    }
    // The lower fillet meets the two eaves but leaves a sliver of air below the crown.
    fx.ribbon({ dur: fx.duration * 0.93, name: 'fillet', path: (s, u) => {
      const t = (2 * s - 1) * smooth((0.82 - u) / 0.24);
      return [span * t, profile(t, rise) - (width + 0.24 * rise) * (1 - t ** 6)];
    }, segments: 64, width: u => width * k * 0.77 * smooth((u - 0.045) / 0.18) * smooth((0.82 - u) / 0.085),
      taper: s => 0.5 + 0.5 * Math.sin(s * Math.PI), color: ['secondary', edge, edge, 'secondary'], glow: 0.26 });
    const path = (s: number) => arc(2 * s - 1);
    fx.ribbon({ dur: fx.duration * 0.93, name: 'trim', path, segments: 64, width: u => width * k * 1.32 * lit(u),
      taper: () => 1, color: ['secondary', tint, 'secondary'], glow: 0.08 });
    fx.ribbon({ dur: fx.duration * 0.93, name: 'trim', path, segments: 64, width: u => width * k * 0.69 * lit(u),
      taper: () => 1, color: tint, glow: 0.4 });
    for (const side of [-1, 1]) {
      fx.ribbon({ dur: fx.duration * 0.93, name: 'wave', segments: 32, path: (s, u) => arc(side * clamp01((u - 0.22 * (1 - s)) / travel)),
        width: u => width * k * 0.78 * beat(u, 0, travel + 0.23), taper: s => Math.sin(s * Math.PI),
        color: ['gold', 'core', 'gold'], glow: 0.85 });
    }
    for (const { pos, pulse, r } of lights) {
      fx.shape(flat ? disc : glow, { dur: fx.duration * 0.93, name: 'lamps', pos,
        size: u => r * (flat ? 0.76 * lit(u) + 1.14 * pulse(u) : 1.08 + 1.05 * pulse(u)),
        alpha: flat ? 1 : u => Math.min(1, lit(u) + pulse(u)),
        color: heat, color2: 'core', p: flat ? { radius: 0.56, hole: -0.35, bloom: 0 } : { radius: 0.95, power: 0.82 }, glow: 0.38 });
    }
    for (const { pos, r, s, start } of lights) {
      if (s === 0 || Math.abs(s) === 1) {
        for (const vertical of [true, false]) {
          const ray = (u: number) => spill * k * (vertical ? 1 : 0.55) * beat(u, start + 0.045, 0.36);
          fx.ribbon({ dur: fx.duration * 0.93, name: 'glints', path: (v, u) => [pos[0] + (vertical ? 0 : ray(u) * (2 * v - 1)), pos[1] + (vertical ? ray(u) * (2 * v - 1) : 0)],
            width: u => r * 0.58 * beat(u, start + 0.045, 0.36), segments: 8,
            taper: v => 1 - Math.abs(2 * v - 1), color: ['gold', 'core', 'gold'], glow: 0.8 });
        }
      }
    }
    fx.sound('sparkle', { at: travel * fx.duration, volume: 0.23, pitch: 0.86 });
  },
  reduced(fx) {
    const { span, rise, width, pairs, radius, travel, spill } = fx.p as Record<'span' | 'rise' | 'width' | 'pairs' | 'radius' | 'travel' | 'spill', number>;
    const n = Math.round(pairs);
    const k = Math.sqrt(fx.intensity);
    const breath = (u: number) => beat(u, 0, 0.96);
    fx.ribbon({ dur: fx.duration * 0.93, name: 'trim', path: s => [span * (2 * s - 1), profile(2 * s - 1, rise)], segments: 64,
      width: u => width * k * breath(u), taper: () => 1, color: ['secondary', 'gold', 'secondary'] });
    for (let i = -n; i <= n; i++) {
      const r = Math.min(radius, 0.45 * span / n) * k * (0.85 + 0.18 * fx.rand.next());
      fx.shape(disc, { dur: fx.duration * 0.93, name: 'lamps', pos: [i * span / n, profile(i / n, rise)],
        size: u => (r + 0.06 * spill) * 1.4 * breath(u), color: fx.recoloured('lamps') ? 'accent' : 'gold', color2: 'core', p: { hole: -0.35, radius: 0.56, bloom: 0.4 } });
    }
    fx.sound('sparkle', { at: travel * fx.duration, volume: 0.23, pitch: 0.86 });
  },
});
