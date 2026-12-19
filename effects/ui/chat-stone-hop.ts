import { clamp01, defineEffect, ease, keys } from '../../core/index.ts';
import { ring } from '../../shapes/basic.ts';
import { crossingStone, skippingMessage } from '../../shapes/ui-chat-stone-hop.ts';

const duration = 3.1;
const launch = 0.24;

export default defineEffect({
  id: 'ui.chat-stone-hop',
  title: 'Chat bubbles hopping across stones',
  category: 'ui',
  use: 'Centre on a message delivery cue to send a conversation bounding left to right across four stepping stones.',
  find: {
    en: ['chat bubbles hopping across stones', 'speech balloons bouncing over stepping stones', 'skipping messages', 'typing dots jumping from rock to rock'],
    zh: ['聊天气泡在石头上跳跃', '对话框跳过踏脚石', '消息气泡接力', '打字气泡跳跃'],
  },
  events: ['ui.confirm', 'ui.select'],
  timing: 'once', duration, extent: 3.35, extentMax: 4.02, center: [0, 0.7],
  kind: 'hud', objects: ['stones'],
  params: {
    count: { default: 3, min: 2, max: 3, about: 'Number of speech balloons crossing in succession.' },
    spacing: { default: 1.52, min: 1.32, max: 1.86, about: 'Distance from one landing to the next.' },
    height: { default: 1.03, min: 0.48, max: 1.55, about: 'Height of a hop above the line between stones.' },
    radius: { default: 0.74, min: 0.53, max: 0.84, about: 'Half size of the leading message, including its tail.' },
    stagger: { default: 1.26, min: 1.08, max: 1.55, about: 'Delay between replies measured in hops.' },
    breadth: { default: 0.62, min: 0.42, max: 0.7, about: 'Half width of each stepping stone.' },
    relief: { default: 0.22, min: 0.06, max: 0.39, about: 'Vertical offset between alternating stones.' },
    dot: { default: 0.127, min: 0.092, max: 0.165, about: 'Radius of each typing dot relative to its balloon.' },
  },
  variants: {
    quickReply: { about: 'Two small replies skim low over closely spaced stones.', speed: 1.24, params: { count: 2, spacing: 1.32, height: 0.49, radius: 0.61 } },
    canyon: { about: 'Large golden messages leap high between distant narrow rocks.', colors: ['#ffbb36', '#845484', '#ff8351'], params: { height: 1.55, spacing: 1.84, radius: 0.83, breadth: 0.46 } },
    quietStream: { about: 'Mint balloons drift over a level crossing without the landing ripples.', colors: ['#7cffe3', '#287ab9', '#d5ff9d'], speed: 0.84, parts: { ripples: { off: true } }, params: { relief: 0.06, stagger: 1.5, height: 0.68 } },
  },
  build(fx) {
    const { count, spacing, height, radius, stagger, breadth, relief, dot } = fx.p as Record<
      'count' | 'spacing' | 'height' | 'radius' | 'stagger' | 'breadth' | 'relief' | 'dot', number>;
    const calm = fx.reduced;
    const n = Math.round(count);
    const beat = 2.22 / (3 + (n - 1) * stagger);
    const x = (i: number) => (i - 1.5) * spacing;
    const levels = Array.from({ length: 4 }, (_, i) => relief * ((i % 2) - 0.5) + (fx.rand.next() - 0.5) * 0.1);
    const landing = (i: number, j: number) => launch + (i + j * stagger) * beat;
    for (let i = 0; i < 4; i++) {
      const y = levels[i]!;
      const width = breadth * (0.91 + 0.16 * fx.rand.next());
      const depth = width * (0.49 + 0.16 * fx.rand.next());
      const open = (u: number) => ease.outCubic(clamp01((u * duration - 0.035 * i) / 0.21))
        * ease.smooth(clamp01((2.79 + i * 0.053 - u * duration) / 0.31));
      const press = (u: number) => {
        let pulse = 0;
        for (let j = 0; j < n; j++) pulse = Math.max(pulse, 1 - Math.abs(u * duration - landing(i, j)) / 0.17);
        return pulse;
      };
      for (let j = 0; j < n; j++) {
        const at = landing(i, j);
        const ripple = (u: number) => width * (1.04 + (calm ? 0.45 : 0.89) * ease.out(u)) * fx.intensity ** 0.25;
        fx.shape(ring, {
          name: 'ripples', at, dur: 0.34, pos: [x(i), y - depth * 0.72],
          size: [ripple, u => ripple(u) * 0.22], color: 'accent', color2: 'core', glow: 0.28,
          p: { radius: 0.69, width: u => 0.18 * (1 - u), bloom: 0.14 }, alpha: u => 1 - u * u,
        });
        if (j === 0 || i === 3) fx.sound('pop', { at, pitch: 0.88 + i * 0.13 + j * 0.08, volume: 0.23 });
      }
      fx.shape(crossingStone, {
        name: 'stones', dur: duration, pos: [x(i), y - 0.38 * depth],
        size: [u => width * open(u), u => depth * open(u) * (1 - (calm ? 0 : 0.14) * press(u))],
        color: 'secondary', color2: 'primary', color3: 'core', glow: 0,
        p: { cut: (fx.rand.next() - 0.5) * 0.31, press },
      });
    }

    for (let j = 0; j < n; j++) {
      const at = landing(0, j) - 0.16;
      const dur = 3 * beat + 0.51;
      const r = Math.min(radius, spacing * 0.52) * (1 - 0.079 * j);
      const lift = height * (calm ? 0.16 : 1) * (0.95 + 0.1 * fx.rand.next());
      const phase = (u: number) => Math.min(3, Math.max(0, (u * dur - 0.16) / beat));
      const stride = (u: number) => clamp01((phase(u) % 1 - 0.08) / 0.84);
      const arc = (u: number) => 4 * stride(u) * (1 - stride(u));
      const scale = keys([0, 0], [0.16 / dur, 1], [1 - 0.23 / dur, 1], [1, 0]);
      const squash = (u: number) => calm ? 0 : 0.19 * (1 - arc(u)) ** 4 - 0.04 * arc(u);
      const halfHeight = (u: number) => r * scale(u) * (1 - squash(u));
      fx.shape(skippingMessage, {
        name: j === 0 ? 'message' : 'replies', at, dur,
        pos: u => {
          const step = Math.min(2, Math.floor(phase(u)));
          const t = phase(u) >= 3 ? 1 : stride(u);
          const f = 0.56 * t + 0.44 * ease.smooth(t);
          const surface = levels[step]! * (1 - f) + levels[step + 1]! * f;
          return [x(step + f), surface + 0.84 * halfHeight(u) + lift * arc(u)];
        },
        size: [u => r * scale(u) * (1 + squash(u) * 0.48), halfHeight],
        rot: u => calm ? 0 : 0.19 * Math.sin(2 * Math.PI * stride(u)),
        color: j === 0 ? 'primary' : j === 1 ? 'accent' : 'core', color2: 'secondary', color3: j === 0 ? 'core' : 'primary', glow: 0.04,
        p: { side: j % 2 ? -1 : 1, dot, wave: u => calm ? 0 : phase(u) * Math.PI * 2 },
      });
    }
    fx.sound('sparkle', { at: landing(3, n - 1), volume: 0.26, pitch: 1.12 });
  },
});
