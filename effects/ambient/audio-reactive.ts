import { clamp01, defineEffect, fall, keys } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { disc, glow, ring } from '../../shapes/basic.ts';
import { solidRing } from '../../shapes/solid.ts';

type Params = 'ringCount' | 'reach' | 'snap' | 'width' | 'punch' | 'echo' | 'fade' | 'sparks' | 'coreSize';

/** Seconds one full cycle of kicks takes: every ring is alive for the whole cycle, a new one born every cycle / rings. */
const CYCLE = 3;
/** Share of the quad the ring's outer edge reaches at its widest: the rest is room for its glow. */
const ROOM = 0.8;
/** Share of a ring's life it takes to thin to nothing at the end. */
const LEAVE = 0.22;
/** Where a ring is born, as a share of its full radius. */
const BIRTH = 0.04;

export default defineEffect({
  id: 'ambient.audio-reactive',
  title: 'Kick drum ripple',
  category: 'ambient',
  kind: 'rings',
  objects: [],
  use: 'A beat or music hit: every kick sends a pale ring out from the centre of a dark screen, and the rings stack into a slowly widening target. Set the live number "level" to follow loudness.',
  find: {
    en: ['kick drum', 'ripple', 'beat', 'music visualizer', 'audio reactive', 'bass pulse', 'sound rings', 'rhythm', 'concentric rings', 'sonar'],
    zh: ['鼓点', '涟漪', '节拍', '音乐可视化', '音频响应', '低音脉冲', '同心圆', '声波'],
  },
  events: ['ui.target', 'world.quake'],
  timing: 'reactive',
  duration: CYCLE,
  release: 0.6,
  attack: 0.35,
  extent: 4,
  extentMax: 7.6,
  params: {
    ringCount: { default: 5, min: 2, max: 7, about: 'Kicks, and so rings, in every 3 second cycle: 2 is a slow thump, 7 a fast drum roll of tightly stacked rings. Rounded to a whole number.' },
    reach: { default: 3.2, min: 1.2, max: 6, about: 'Radius in units the oldest ring has widened to before it fades away.' },
    snap: { default: 1.8, min: 1, max: 4, about: 'How fast a ring leaves the centre: 1 widens at an even pace, 4 jumps out on the kick and then creeps.' },
    width: { default: 0.15, min: 0.04, max: 0.4, about: 'Thickness in units of a ring once the kick has settled: 0.04 is a hairline, 0.4 a heavy band.' },
    punch: { default: 1.2, min: 0, max: 3, about: 'How much thicker a ring is at the instant of the kick before it thins to its settled width: 0 for no punch at all.' },
    echo: { default: 0.6, min: 0, max: 1, about: 'Strength of the thin second line trailing behind each ring: 0 for none, 1 as strong as the ring itself.' },
    fade: { default: 0.4, min: 0, max: 1, about: 'How much older rings dim and thin compared with the newest: 0 keeps every ring as strong, 1 lets the oldest almost vanish.' },
    sparks: { default: 8, min: 0, max: 24, about: 'Sparks flung out of the centre by every kick: 0 for none.' },
    coreSize: { default: 0.55, min: 0.2, max: 1.4, about: 'Radius in units of the pulse of light at the centre that every kick lights.' },
  },
  variants: {
    sonar: {
      about: 'A slow green sonar sweep: few, hairline rings that widen far and gently with no sparks.',
      colors: ['#5dff9a', '#1d9a62', '#d9ffe9'],
      params: { ringCount: 3, width: 0.06, punch: 0.4, snap: 1.2, sparks: 0, reach: 4.6 }, speed: 0.8,
    },
    doubleBass: {
      about: 'A fast heavy drum roll: tightly stacked, thick rings with a hard punch and a burst of sparks on every kick.',
      colors: ['#ff4a8d', '#7a2bff', '#ffd23b'],
      params: { ringCount: 7, width: 0.24, punch: 2.4, snap: 3, sparks: 18, coreSize: 0.9 }, shake: 1.5,
    },
    mini: {
      about: 'A small tight target for a button or a badge: little rings close round a small core.',
      params: { reach: 1.4, ringCount: 4, width: 0.07, sparks: 3, coreSize: 0.3 }, scale: 0.8,
    },
    pond: {
      about: 'Calm water rings: thin echoed ripples that dim with age and have no centre light or sparks.',
      colors: ['#8fd8ff', '#2d7fd1', '#eaf8ff'],
      params: { width: 0.07, punch: 0.3, echo: 1, fade: 0.9, snap: 1.5, sparks: 0 }, parts: { core: { off: true } },
    },
    rainbowBass: {
      about: 'Broad rainbow bands pulse out from the centre on each bass kick.',
      colors: [
        { at: 0, color: '#ff1548' }, { at: 0.16, color: '#ff8700' }, { at: 0.32, color: '#ffed00' },
        { at: 0.48, color: '#00ff65' }, { at: 0.64, color: '#00ceff' }, { at: 0.8, color: '#3945ff' },
        { at: 1, color: '#e415ff' },
      ],
      speed: 1.05, glow: 1.1,
      params: { ringCount: 7, reach: 3.6, snap: 1.04, width: 0.155, punch: 1.6, echo: 0, fade: 0.06, sparks: 4, coreSize: 0.47 },
      parts: { echo: { off: true }, rings: { brightness: 1.35, saturation: 1.4 } },
    },
    chalkTarget: {
      about: 'Pulsing matte off-white chalk target rings: crisp evenly spaced bullseye bands with dusty chalk specks and low glow.',
      colors: ['#faf9f5', '#dedcd5', '#ffffff'],
      glow: 0.4,
      speed: 0.85,
      shake: 0,
      params: { ringCount: 4, reach: 3.6, snap: 1.2, width: 0.09, punch: 1.3, echo: 0, fade: 0.08, sparks: 12, coreSize: 0.32 },
      parts: {
        echo: { off: true },
        rings: { brightness: 1.4 },
        core: { brightness: 0.85 },
      },
    },
  },
  source: 'audio-reactive/kick-drum-ripple',
  build(fx: Fx<Params>) {
    const { reach, snap, punch, echo, fade: dim, coreSize } = fx.p;
    const rings = Math.round(fx.p.ringCount);
    const beat = CYCLE / rings;
    const chunk = fx.look.chunk;
    const flat = fx.look.solid > 0;
    const quad = reach / ROOM;
    const minimum = fx.look.theme.pixel > 0 ? 0.3 : 0.2;
    // The game's live loudness, 0 to 1.5: it thickens and brightens the rings as it rises.
    const level = (): number => Math.min(1.5, Math.max(0, fx.input('level', 1)));
    // Roles the rings take in turn, so the stack reads as a target of two or three colours.
    const roles = ['primary', 'accent', 'secondary'] as const;

    // ---- the rings: one layer for each kick of the cycle. They all loop with the cycle, and ring i is born at
    // i / rings of it, so its age is a wrapped number and the stack closes seamlessly. Every ring is alive for the
    // whole cycle: the oldest thins away at the edge just as the next kick is born in the centre.
    for (let i = 0; i < rings; i++) {
      const age = (u: number): number => (u + 1 - i / rings) % 1;
      const out = (a: number): number => BIRTH + (1 - BIRTH) * (1 - (1 - a) ** snap);
      // Settled width, thickened by the kick and thinned away at the end of the ring's life.
      const body = (a: number, lag: number): number => {
        const b = Math.max(0, a - lag);
        const age01 = clamp01((1 - b) / LEAVE);
        // Flat themes cannot draw a line thinner than about one and a half of their pixels, so their rings keep a floor.
        const settled = flat ? Math.max(fx.p.width * chunk, minimum) * (1 - 0.3 * dim * b) : fx.p.width * (1 - 0.65 * dim * b);
        return (settled / quad) * (1 + punch * Math.exp(-b * 9)) * age01 * Math.min(1.4, 0.4 + level() * 0.6);
      };
      const role = roles[i % roles.length] ?? 'primary';
      const next = roles[(i + 1) % roles.length] ?? 'accent';
      const alpha = (u: number): number => (flat ? 1 : Math.min(1, (0.5 + 0.5 * level()) * (1 - dim * 0.8 * age(u))));
      const radius = (lag: number) => (u: number): number => out(Math.max(0, age(u) - lag)) * (reach / quad);
      // Flat themes have no see-through paint: the ring thins away to nothing and stays solid.
      const shape = flat ? solidRing : ring;
      const close = { alpha: keys([0, 1], [0.5, 0]), p: { width: keys([0, 1], [0.4, 0]) } };
      fx.shape(shape, {
        name: 'rings', size: quad, color: role, color2: next, alpha, glow: 1,
        p: { radius: radius(0), width: (u) => body(age(u), 0), ...(flat ? {} : { bloom: 0.9 }) }, close,
      });
      // The echo: a thin line riding a little behind the ring, in the deep colour.
      {
        fx.shape(shape, {
          name: 'echo', size: quad, color: 'secondary', color2: 'accent', alpha: (u) => alpha(u) * 0.75, glow: 0.5,
          p: { radius: radius(0.07), width: (u) => body(age(u), 0.07) * 0.45 * echo, ...(flat ? {} : { bloom: 0.9 }) }, close,
        });
      }
    }

    // ---- the pulse at the centre: lit by every kick and gone before the next. Flat themes shrink a disc away
    // instead of fading a glow.
    const pulseClose = { size: keys([0, 1], [0.3, 0]) };
    if (flat) {
      fx.shape(disc, {
        name: 'core', loop: true, dur: beat, size: (u) => coreSize * (1 - u) ** 1.4 * (0.5 + 0.5 * Math.min(1.5, level())), color: 'core', color2: 'primary',
        glow: 0, p: { radius: 0.8, bloom: 0 }, close: pulseClose,
      });
    } else {
      fx.shape(glow, {
        name: 'core', loop: true, dur: beat, size: (u) => coreSize * 1.9 * (1 - 0.35 * u), color: 'primary', color2: 'core', glow: 1,
        alpha: (u) => (1 - u) ** 1.6 * Math.min(1, 0.4 + level() * 0.6), p: { power: 1.2 }, close: { alpha: keys([0, 1], [0.4, 0]) },
      });
    }

    // ---- the sparks the kick throws out, riding out toward the ring that is being born.
    fx.sprites({
      name: 'sparks', sprite: 'mote', count: fx.p.sparks * fx.intensity, life: [0.3, 0.5], loop: true, dur: beat,
      from: { shape: 'disc', r: 0.15 }, speed: [reach * 0.8, reach * 1.8], drag: 4,
      size: [0.05, 0.1], sizeOver: fall(0.2), color: ['core', 'accent', 'primary'], glow: 1, close: { size: keys([0, 1], [0.3, 0]) },
    });

    fx.sound('hit', { volume: 0.6, pitch: 0.7 });
    fx.feel({ shake: 0.03 });
  },
});
