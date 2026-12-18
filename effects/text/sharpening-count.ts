import { clamp01, defineEffect, ease, fall, keys } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { burst } from '../../shapes/basic.ts';
import { honingEdge } from '../../shapes/honing-edge.ts';

type Controls = 'reach' | 'depth' | 'height' | 'gap' | 'interval' | 'sparks' | 'fan' | 'tape';

function sharpen(fx: Fx<Controls>, calm: boolean) {
  const p = fx.p;
  const k = Math.sqrt(fx.intensity);
  const tape = p.tape > 0.5;
  const soft = fx.look.edge > 0.2;
  const span = p.reach;
  const base = -0.21;
  const step = p.interval;
  const start = 0.18;
  const end = start + 2 * step;
  const life = end + 0.51;
  const open = keys([0, 0], [0.1, 1], [1 - 0.33 / life, 1], [1, 0]);
  const slide = (u: number) => clamp01((u * life - start) / (2 * step));
  const track = (s: number) => -0.34 + 1.03 * s;
  const front = (u: number) => track(calm ? 0.52 : slide(u));
  const contact = (x: number) => base + p.depth * (-0.74 + (tape ? 0 : 1.45 * Math.pow(Math.max(0, (x - 0.44) / 0.5), 2.3)));
  const label = fx.label.trim();
  const units = Array.from(label).reduce((n, c) => n + (c.charCodeAt(0) > 255 ? 1.6 : 1), 0);
  const cap = p.height * Math.min(1, 3.25 / Math.max(1, units)) * (0.8 + 0.2 * k);

  fx.shape(honingEdge, {
    name: 'tool', dur: life, pos: [0, base], size: [u => span * open(u), u => p.depth * open(u)],
    color: 'primary', color2: 'secondary', color3: 'core', glow: 0,
    p: { travel: front, tape: p.tape },
  });
  // Two faces of the slanted stone keep their top corner against the curved bevel.
  for (const face of [0, 1]) {
    fx.ribbon({
      name: 'stone', dur: life, segments: 4,
      path: (s, u) => {
        const x = front(u);
        const a = open(u);
        return [(x * span + (s - 0.52) * 1.03 + face * 0.055) * a,
          base + (contact(x) - base - 0.17 + s * 0.17 - face * 0.15) * a];
      },
      width: u => open(u) * (face ? 0.24 : 0.29), taper: () => 1,
      color: face ? 'secondary' : 'accent', glow: 0,
    });
  }
  for (let i = 0; i < 3; i++) {
    const at = start + i * step;
    const t = track(calm ? 0.52 : i / 2);
    const x = t * span;
    const y = contact(t);
    const dur = i === 2 ? 0.47 : step;
    const pop = keys([0, 0.25], [0.15, 1.14], [0.37, 1], [0.66, 0.97], [1, 0]);
    const hold = keys([0, 0.9], [0.8, 0.9], [1, i < 2 ? 0.9 : 0]);
    const size = calm ? hold : pop;
    const cx = Math.min(x, span - cap * Math.max(1, units) * 0.34);
    fx.text({
      name: 'digits', at, dur, text: label || String(i + 1), color: 'accent',
      pos: u => [cx, base + 0.8 * p.depth + p.gap + cap * 0.5 + (calm ? 0 : 0.14 * ease.outCubic(u))],
      size: u => cap * size(u), alpha: soft && !calm ? fall(0.73) : 1,
    });
    fx.shape(burst, {
      name: 'glint', at, dur: 0.3, color: 'core', color2: 'accent',
      pos: u => {
        const clock = (at + 0.3 * u) / life;
        const tip = front(clock);
        return [tip * span * open(clock), base + (contact(tip) - base) * open(clock)];
      },
      size: u => (calm ? 0.22 : 0.53) * k * pop(u), rot: fx.rand.range(-0.22, 0.22),
      glow: 0.86, p: { spikes: 4, sharp: 2.3, inner: 0.22, jitter: 0 },
    });
    fx.sprites({
      name: 'filings', sprite: 'spark', at, from: { shape: 'point', at: [x, y] },
      count: Math.ceil(p.sparks * fx.intensity), life: [0.2, 0.4], dir: 3.42, spread: p.fan,
      speed: calm ? [0.5, 1.2] : [2.4, 5.4], gravity: 6, drag: 3.4, size: [0.048, 0.079],
      aspect: [1.7, 3.5], sizeOver: fall(0.17), color: ['core', 'accent', 'primary'], glow: 0.9,
    });
    fx.sound('pop', { at, volume: 0.36, pitch: 1 + i * 0.2 });
    fx.signal('count', at);
  }
}

export default defineEffect({
  id: 'text.sharpening-count', title: 'Flashing sharpening numbers', category: 'text',
  kind: 'hud', objects: ['tool', 'stone'],
  use: 'Play at the centre of a sharpening station to count three contacts along the blade, or pass text for a custom gain.',
  find: {
    en: ['flashing numbers on sharpening', 'hone blade score', 'knife sharpening count', 'whetstone sparks', 'sharpness upgrade digits'],
    zh: ['磨刀时闪烁数字', '磨刀石火花', '刀刃强化计数', '锐度提升'],
  },
  events: ['score.gain', 'combo'], needs: ['text'], timing: 'once', duration: 1.84,
  extent: 2.4, extentMax: 2.95,
  params: {
    reach: { default: 2.12, min: 1.65, max: 2.5, about: 'Half-length of the tool and its contact run.' },
    depth: { default: 0.39, min: 0.27, max: 0.53, about: 'Depth of the blade or measuring strip.' },
    height: { default: 0.93, min: 0.62, max: 1.2, about: 'Cap height of each number before fitting longer labels.' },
    gap: { default: 0.19, min: 0.06, max: 0.52, about: 'Space between the spine and each number.' },
    interval: { default: 0.46, min: 0.37, max: 0.55, about: 'Seconds between the three touches.' },
    sparks: { default: 9, min: 4, max: 17, about: 'Metal filings thrown on each touch.' },
    fan: { default: 1.05, min: 0.36, max: 1.65, about: 'Spread of the sparks behind the stone in radians.' },
    tape: { default: 0, min: 0, max: 1, about: 'Above halfway replace the knife with a graduated tape and reel.' },
  },
  variants: {
    pulledTape: {
      about: 'Pull a measuring tape from its reel and flash each number above the advancing hook.',
      params: { tape: 1, depth: 0.5, reach: 2.36, interval: 0.52 },
      colors: ['#ffca38', '#364569', '#ff7736', '#fff4bd'], parts: { stone: { off: true }, filings: { off: true } },
    },
    fineHone: {
      about: 'A compact cool finishing pass with small, tightly grouped filings.',
      params: { reach: 1.72, depth: 0.29, height: 0.7, sparks: 4, fan: 0.4, interval: 0.54 },
      colors: ['#80dbff', '#5550ab', '#7affdf'],
    },
    forge: {
      about: 'A deep cleaver edge throws a broad shower of hot filings with oversized numbers.',
      params: { depth: 0.52, sparks: 17, fan: 1.65, height: 1.18, interval: 0.38 },
      colors: ['#ff9321', '#a62a56', '#ffe665'],
    },
  },
  build(fx) { sharpen(fx, false); },
  reduced(fx) { sharpen(fx, true); },
});
