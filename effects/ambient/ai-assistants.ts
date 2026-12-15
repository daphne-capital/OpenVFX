import { defineEffect, fade, keys } from '../../core/index.ts';
import { bubble } from '../../shapes/ambient-bubble.ts';
import { disc, glow } from '../../shapes/basic.ts';

/** One loop. 2 s is a whole number of drawings at 12 and 15 a second, and every beat count divides it, so the loop joins up. */
const PERIOD = 2;
/** Seconds the ending takes after stop(). */
const RELEASE = 0.4;
/** A disc's radius parameter at the default quad, so the dot fills about this share of its quad. */
const FILL = 0.8;

export default defineEffect({
  id: 'ambient.ai-assistants',
  title: 'Typing dots',
  category: 'ambient',
  use: 'A chat or assistant is composing a reply: a small bubble of dots that rise and brighten in turn, played where the reply will appear until the text arrives.',
  find: {
    en: ['typing dots', 'typing indicator', 'three dots', 'thinking', 'loading dots', 'assistant is typing', 'chat bubble', 'waiting for reply', 'ellipsis'],
    zh: ['输入中', '三个点', '正在输入', '加载点', '思考中', '等待回复', '聊天气泡'],
  },
  events: ['ui.target'],
  timing: 'loop',
  duration: PERIOD,
  release: RELEASE,
  extent: 1.4,
  // Five wide-set dots in the widest bubble, bouncing at their highest.
  extentMax: 2.9,
  source: 'ai-assistants/three-dot-breath',
  params: {
    pulseRate: { default: 2, min: 1, max: 4, about: 'Beats of the dots every 2 seconds: 1 slow and calm, 4 quick and busy. Rounded to a whole number so the loop has no jump.' },
    dotSpacing: { default: 0.6, min: 0.35, max: 0.9, about: 'Distance between neighbouring dots, in units.' },
    fadeDepth: { default: 0.7, min: 0.15, max: 0.95, about: 'How far a resting dot dims and shrinks before its turn: 0.15 barely, 0.95 nearly gone.' },
    dotSize: { default: 0.17, min: 0.1, max: 0.26, about: 'Radius of each dot, in units.' },
    bounce: { default: 0.2, min: 0, max: 0.4, about: 'How far each dot rises when it brightens, in units; 0 keeps them level.' },
    dots: { default: 3, min: 2, max: 5, about: 'How many dots there are. Rounded to a whole number.' },
    bubblePad: { default: 0.2, min: 0.1, max: 0.6, about: 'Room between the dots and the edge of the bubble, in units.' },
    motes: { default: 3, min: 0, max: 10, about: 'Small motes per second that drift up off the dots; 0 for none.' },
  },
  variants: {
    slow: {
      about: 'A slow, calm breath of two beats\' worth of time stretched to one: for a long, careful answer.',
      params: { pulseRate: 1, fadeDepth: 0.85, bounce: 0.3, motes: 2 }, speed: 0.9,
    },
    busy: {
      about: 'A quick, shallow flutter of four beats with tight dots and many motes: for a fast, working reply.',
      params: { pulseRate: 4, dotSpacing: 0.42, fadeDepth: 0.45, bounce: 0.12, motes: 9 },
    },
    wide: {
      about: 'Five wide-set dots in a long bubble, for a longer thought.',
      params: { dots: 5, dotSpacing: 0.7, bubblePad: 0.35, dotSize: 0.12 },
    },
    bare: {
      about: 'Only the dots and their halos: no bubble and no motes, to sit on the game\'s own panel.',
      parts: { bubble: { off: true }, motes: { off: true } },
    },
    mint: {
      about: 'A fresh green bubble with bigger dots and a deeper bounce, for a friendly helper.',
      colors: ['#4cf0b0', '#1c8f74', '#d8fff0', '#fff'], params: { dotSize: 0.18, bounce: 0.32, dotSpacing: 0.65 },
    },
  },
  build(fx) {
    const n = fx.intensity;
    const soft = fx.look.edge > 0.2;
    const flat = fx.look.solid > 0;
    // Hard-edged themes draw small marks bigger, and so do these dots, so they stay whole dots.
    const sz = fx.p.dotSize * (flat ? fx.look.chunk : 1);
    const count = Math.round(fx.p.dots);
    const beats = Math.round(fx.p.pulseRate);
    const gap = fx.p.dotSpacing;
    const depth = fx.p.fadeDepth;
    const lift = fx.p.bounce;
    const x0 = -((count - 1) / 2) * gap;

    // How lit dot i is, 0..1: a wave that passes along the dots once a beat, each rising as the one before falls.
    const lit = (i: number) => (u: number): number => {
      const c = 0.5 + 0.5 * Math.cos(Math.PI * 2 * (beats * u - i / count));
      return c * c * (3 - 2 * c);
    };
    // Flat themes have no see-through paint: a resting dot is smaller instead of fainter.
    const shrinkAll = { size: keys([0, 1], [0.5, 0]) };
    // The bubble holds on a little longer, so the dots go first and never hang outside it.
    const shrinkBubble = { size: keys([0, 1], [0.78, 0]) };

    // ---- the bubble the dots sit in
    const halfW = Math.max(0.6, (count - 1) / 2 * gap + 1.3 * sz + fx.p.bubblePad);
    const halfH = 1.2 * sz + 0.5 * lift + 0.6 * fx.p.bubblePad;
    fx.shape(bubble, {
      name: 'bubble', size: [halfW, halfH], color: 'primary', color2: 'accent', color3: 'secondary', alpha: soft ? 0.55 : 1, glow: 0.4,
      p: { round: 1, rim: 0.16 }, close: shrinkBubble,
    });

    // ---- a soft pool of light behind each dot as it brightens
    if (soft) {
      for (let i = 0; i < count; i++) {
        const b = lit(i);
        fx.shape(glow, {
          name: 'halo', pos: (u) => [x0 + i * gap, lift * (b(u) - 0.5)], size: (u) => 3.2 * sz * (0.5 + 0.5 * b(u)),
          color: 'secondary', color2: 'core', glow: 1, alpha: (u) => 0.5 * b(u), p: { power: 1.8 }, close: shrinkAll,
        });
      }
    }

    // ---- the dots: each rises, brightens and swells on its turn
    for (let i = 0; i < count; i++) {
      const b = lit(i);
      fx.shape(disc, {
        name: 'dots', pos: (u) => [x0 + i * gap, lift * (b(u) - 0.5)],
        size: (u) => (sz / FILL) * (1 - 0.65 * depth * (1 - b(u))),
        color: 'core', color2: 'secondary', glow: 0.8, alpha: soft ? (u) => 1 - 0.85 * depth * (1 - b(u)) : 1,
        p: { radius: FILL, bloom: 0.5 }, close: shrinkAll,
      });
    }

    // ---- motes drifting up off the dots: a stream, lives short enough to divide the period
    fx.sprites({
      name: 'motes', sprite: 'mote', rate: fx.p.motes * n, life: [0.5, 1],
      from: { shape: 'line', from: [x0, 0.05], to: [-x0, 0.05] }, dir: Math.PI / 2, spread: 0.6, speed: [0.3, 0.8], gravity: -0.5, drag: 0.8,
      size: [0.05, 0.09], sizeOver: keys([0, 0.3], [0.2, 1], [1, 0]), alphaOver: flat ? undefined : fade(0.15, 0.5), color: ['accent', 'secondary', 'core'], glow: 1,
      close: { size: keys([0, 1], [0.35, 0]) },
    });

    fx.sound('pop', { volume: 0.25 });
  },
});
