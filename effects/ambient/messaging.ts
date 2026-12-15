import { clamp01, defineEffect, ease, keys } from '../../core/index.ts';
import { chatBubble } from '../../shapes/ambient-messaging.ts';
import { disc, glow, ring } from '../../shapes/basic.ts';
import { solidRing } from '../../shapes/solid.ts';

// One slow round of the dots. 2 s is a whole number of drawings in the stepped themes and every particle's life divides it.
const PERIOD = 2;
const RELEASE = 0.5;
// A dot's hop takes this share of one beat; the rest it rests.
const HOP = 0.5;

/** How high a dot is at beat phase `phase` (0..1 over a beat), 0 to 1: a smooth hop, then rest. */
const hop = (phase: number): number => {
  const k = clamp01(phase / HOP);
  return Math.sin(Math.PI * k) ** 2;
};

export default defineEffect({
  id: 'ambient.messaging',
  title: 'Chat, Messaging and Presence',
  category: 'ambient',
  use: 'Someone on the other end is typing: play it beside a chat line or a character\'s head and stop it when their message arrives.',
  find: {
    en: ['typing indicator', 'typing', 'three dots', 'chat bubble', 'messaging', 'is typing', 'waiting for reply', 'presence', 'online', 'chat'],
    zh: ['正在输入', '输入中', '三个点', '聊天气泡', '消息', '在线'],
  },
  events: ['charge.gather'],
  timing: 'loop',
  duration: PERIOD,
  release: RELEASE,
  extent: 1.9,
  // The widest bubble with the largest ring and the tallest hops.
  extentMax: 4,
  source: 'messaging/three-dot-heartbeat',
  params: {
    dotGap: { default: 0.55, min: 0.3, max: 0.9, about: 'Distance between the three dots, in units; the bubble widens with it.' },
    bounce: { default: 0.4, min: 0.15, max: 0.7, about: 'How high the dots hop, in units; the bubble grows taller with it.' },
    beats: { default: 1, min: 1, max: 3, about: 'Times the three dots run through their hop in each loop, rounded to a whole number: 1 is unhurried, 3 is busy typing.' },
    dotSize: { default: 0.18, min: 0.08, max: 0.28, about: 'Size of each dot, in units.' },
    stagger: { default: 0.18, min: 0.08, max: 0.3, about: 'How long after one dot starts its hop the next begins, as a share of a beat.' },
    lift: { default: 0.4, min: 0, max: 0.8, about: 'How much higher each dot hops than the one before it; 0 hops all three the same height.' },
    pad: { default: 0.4, min: 0.2, max: 0.7, about: 'Room round the dots inside the bubble, in units.' },
    pulse: { default: 1, min: 0.6, max: 1.6, about: 'Reach of the ring of presence that swells out of the bubble once a loop, as a share of the usual size.' },
    motes: { default: 1, min: 0.2, max: 3, about: 'How many tiny sparks drift up off the bubble.' },
  },
  variants: {
    busy: {
      about: 'Typing fast: three quick rounds of tall hops and a lively ring.',
      params: { beats: 3, bounce: 0.5, stagger: 0.12, pulse: 1.3, motes: 2 },
    },
    calm: {
      about: 'A sleepy, patient reply: small slow hops in a soft pastel bubble with hardly any sparks.',
      colors: ['#cfe0ff', '#9db8f0', '#fff3d6'], params: { bounce: 0.18, lift: 0.2, motes: 0.3, pulse: 0.8 }, speed: 0.7,
    },
    mint: {
      about: 'A fresh green bubble with big dots and a wide ring, for a friendly presence.',
      colors: ['#38d6a0', '#1b8f73', '#d6ffe9'], params: { dotSize: 0.24, pad: 0.55, pulse: 1.5 },
    },
    plain: {
      about: 'Only the bubble and its three dots: no ring and no sparks.',
      parts: { pulse: { off: true }, motes: { off: true } },
    },
  },
  build(fx) {
    const n = fx.intensity;
    const { dotGap, bounce, dotSize, stagger, lift, pad } = fx.p;
    const beats = Math.max(1, Math.round(fx.p.beats));
    const flat = fx.look.solid > 0;
    const soft = fx.look.edge > 0.2;
    const chunk = fx.look.chunk;

    // The bubble is centred on the origin. The highest dot's hop sets how tall it must be.
    const factor = (i: number): number => 1 + lift * (i - 1);
    const top = Math.max(factor(0), factor(1), factor(2));
    const reach = (bounce * top) / 2;
    const hw = dotGap + dotSize + pad;
    const hh = reach + dotSize + pad * 0.6;
    const quadW = hw + 0.3;
    const quadH = hh + 0.6;


    // Pale glow behind the bubble in soft themes (flat themes keep to clean shapes).
    if (soft) {
      fx.shape(glow, {
        name: 'glow', pos: [0, 0], size: [hw * 1.5 + 0.3, hh * 1.7 + 0.3], color: 'primary', color2: 'core', glow: 1,
        alpha: (u) => 0.18 + 0.08 * Math.sin(Math.PI * 2 * u), p: { power: 1.8 },
        close: { alpha: ease.out },
      });
    }

    // The bubble: a capsule with a little thought-dot tail, breathing very slightly with the beat.
    fx.shape(chatBubble, {
      name: 'bubble', pos: [0, 0], size: [quadW, quadH], color: 'secondary', color2: 'primary', color3: 'accent',
      glow: 0.3, alpha: 1,
      p: { asp: quadW / quadH, hw: hw / quadH, hh: hh / quadH, unit: 1 / quadH, tail: 1, rim: 0.6 },
      close: { size: (e) => 1 - ease.in(e) },
    });

    // The three dots, one after another: each hops a little higher than the one before, then sinks back.
    const paint = ['core', 'primary', 'accent'] as const;
    for (let i = 0; i < 3; i++) {
      const rest = -reach;
      fx.shape(disc, {
        name: 'dots',
        pos: (u) => {
          const phase = (((u * beats - i * stagger) % 1) + 1) % 1;
          return [(i - 1) * dotGap, rest + bounce * factor(i) * hop(phase)];
        },
        size: (u) => {
          const phase = (((u * beats - i * stagger) % 1) + 1) % 1;
          return dotSize * (1.15 + 0.35 * hop(phase)) * Math.max(1, 0.9 * Math.sqrt(chunk));
        },
        color: paint[i] ?? 'core', color2: i === 0 ? 'primary' : 'core', glow: 0.8,
        p: { radius: 0.8, hole: 0, bloom: 0.5 },
        close: { size: (e) => 1 - ease.in(e) },
      });
    }

    // Presence: a ring swells out of the bubble once a loop and thins away.
    const reachRing = hw + 0.2 + 0.6 * fx.p.pulse;
    const from = (hw + 0.05) / reachRing;
    if (flat) {
      fx.shape(solidRing, {
        name: 'pulse', pos: [0, 0], size: reachRing, color: 'primary', color2: 'accent', color3: 'core',
        p: {
          radius: (u) => from + (0.97 - from) * ease.outCubic(clamp01(u / 0.7)),
          width: (u) => (u < 0.7 ? 0.065 * chunk * (1 - ease.in(clamp01(u / 0.7))) : 0),
        },
      });
    } else {
      fx.shape(ring, {
        name: 'pulse', pos: [0, 0], size: reachRing * 1.15, color: 'primary', color2: 'accent', color3: 'core', glow: 0.8,
        alpha: keys([0, 0], [0.08, 0.7], [0.7, 0], [1, 0]),
        p: { radius: (u) => (from + (0.97 - from) * ease.outCubic(clamp01(u / 0.7))) / 1.15, width: (u) => (0.09 * (1 - clamp01(u / 0.7)) + 0.015) / 1.15, bloom: 0.8 },
      });
    }

    // Tiny sparks drift up off the top of the bubble.
    fx.sprites({
      name: 'motes', sprite: 'mote', rate: 3 * fx.p.motes * n, life: [0.7, 1],
      from: { shape: 'box', w: hw * 1.6, h: 0.1, at: [0, hh - 0.05] }, dir: Math.PI / 2, spread: 0.7, speed: [0.3, 0.8], gravity: -0.5, drag: 0.4,
      size: [0.05, 0.09], sizeOver: keys([0, 0.3], [0.2, 1], [1, 0]), color: ['accent', 'core', 'primary'], glow: 0.9,
      close: { size: (e) => 1 - ease.in(e) },
    });

    fx.sound('pop', { volume: 0.25, pitch: 1.3 });
  },
});
