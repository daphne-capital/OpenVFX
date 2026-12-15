import { clamp01, defineEffect, ease, fall, keys, lerp } from '../../core/index.ts';
import type { Role } from '../../core/index.ts';
import { burst, disc, glow, ring } from '../../shapes/basic.ts';
import { solidRing } from '../../shapes/solid.ts';

/** One bar of the downbeat, in seconds: 1 s is a whole number of drawings in both stepped themes (12 and 15 a second). */
const PERIOD = 1;
/** Seconds after the effect starts that the baton reaches the bottom of its stroke, and everything flashes. */
const HIT = 0.2;
/** Seconds the effect takes to end once the game stops it. */
const RELEASE = 0.4;
/** Quads that hold a ring are this much bigger than the ring, so its soft glow is never cut off flat at the quad's edge. */
const ROOM = 1.2;

/** Share (0..1) of the way through a window that starts at `a` and ends at `b`, for a layer that runs the whole bar: `u` is the bar's own time. */
const within = (a: number, b: number) => (u: number): number => clamp01((u - a) / (b - a));

export default defineEffect({
  id: 'ambient.orchestral',
  title: 'Downbeat flash',
  category: 'ambient',
  use: 'A conductor or a rhythm game keeps time: play it at the podium and the baton drops, flashes and sends a wide ring over the desks in front; set "force" live for a softer beat.',
  find: {
    en: ['downbeat', 'conductor', 'baton', 'orchestra', 'classical concert', 'beat flash', 'tempo', 'rhythm', 'metronome', 'music pulse'],
    zh: ['指挥', '下拍', '指挥棒', '交响乐', '音乐会', '节拍闪光', '节奏'],
  },
  events: ['charge.gather', 'objective'],
  timing: 'reactive',
  duration: PERIOD,
  release: RELEASE,
  attack: 0.1,
  extent: 3,
  center: [0, 0.2],
  extentMax: 6.4,
  params: {
    flashWidth: { default: 1, min: 0.5, max: 2, about: 'Size of the flash where the baton bottoms out: 0.5 a pin-prick, 2 a broad burst of light.' },
    fadeTime: { default: 1, min: 0.5, max: 1.5, about: 'How long the glow and the ring take to die away after the stroke, as a share of the usual time: 0.5 snaps shut, 1.5 lingers nearly to the next beat.' },
    reach: { default: 2.4, min: 1.2, max: 4.5, about: 'Half-width in units the ring spreads to across the front desks.' },
    depth: { default: 0.5, min: 0.2, max: 1, about: 'How much the ring is flattened: 0.2 a thin sliver of light, 1 a round ring.' },
    rim: { default: 1, min: 0.5, max: 2.2, about: 'Thickness of the ring, as a share of the usual line: 0.5 a fine thread, 2.2 a broad band.' },
    stroke: { default: 1.3, min: 0.7, max: 2.4, about: 'Length of the baton\'s arc in units, from where it starts high on the left to the bottom of the stroke.' },
    sheen: { default: 8, min: 0, max: 20, about: 'Glints that catch along the ring as it passes the desks; 0 for none.' },
    dust: { default: 9, min: 0, max: 24, about: 'Specks of light the flash throws up, lifting through the air; 0 for none.' },
  },
  variants: {
    forte: {
      about: 'A loud fortissimo: a wide, brilliant flash and a broad ring that rolls right across the hall, lingering a beat.',
      params: { flashWidth: 1.7, reach: 3.8, rim: 1.6, fadeTime: 1.3, sheen: 16, dust: 18 }, scale: 1.1,
    },
    piano: {
      about: 'A soft piano beat: a small, quiet flash and a thin, narrow ring that is gone in a breath.',
      params: { flashWidth: 0.75, reach: 1.9, rim: 0.8, fadeTime: 0.85, sheen: 3, dust: 3 }, intensity: 0.8,
    },
    golden: {
      about: 'A golden hall: warm gold light with a rich amber ring, as in an old opera house.',
      colors: ['#ffc94a', '#ff8a1f', '#fff1b0', '#ffe28a'],
    },
    stage: {
      about: 'A moody spotlight on the pit: a deep blue ring with a cold white flash and no rising dust.',
      colors: ['#5aa8ff', '#2b3dff', '#e9f4ff', '#9bd0ff'], parts: { dust: { off: true } }, params: { depth: 0.35 },
    },
    brisk: {
      about: 'A tight, brisk beat: quicker, with a narrow ring and no glints or dust.',
      speed: 1.25, params: { reach: 1.8, rim: 0.7, fadeTime: 0.8 }, parts: { sheen: { off: true }, dust: { off: true } },
    },
  },
  source: 'orchestral/downbeat-flash',
  build(fx) {
    const { flashWidth, fadeTime, reach, depth, rim, stroke } = fx.p;
    const n = fx.intensity;
    const soft = fx.look.edge > 0.2;
    const flat = fx.look.solid > 0;
    const pix = fx.look.theme.pixel > 0;
    const chunk = fx.look.chunk;
    // How firmly the beat is struck, 0..1, set live by the game (`handle.set('force', n)`): 1 is the full downbeat.
    const force = (): number => Math.min(1, Math.max(0.25, fx.input('force', 1)));
    // Over a light backdrop every theme turns `core` deep, ink on paper, which suits a flash: it stays visible.
    const hot: Role = 'core';

    // ---- the stroke. The baton's tip drops along a circle arc: it starts high on the left and bottoms out at the
    // origin at HIT, tail trailing behind. The band runs to nothing as the tip lands, so nothing is left to see.
    const radius = stroke * 1.15;
    const sweep = 1.15 + 0.35 * stroke;
    const hitU = HIT / PERIOD;
    const swing = within(0, hitU);
    const dropPath = (s: number): [number, number] => {
      // s 0 is the tail (high on the left), s 1 the head (the bottom of the arc, at the origin).
      const a = -Math.PI / 2 - sweep * (1 - s);
      return [radius * Math.cos(a), radius * (1 + Math.sin(a))];
    };
    fx.ribbon({
      name: 'baton', path: (s) => dropPath(s),
      head: (u) => (u < hitU ? ease.in(swing(u)) ** 0.8 : 1), tail: (u) => (u < hitU ? Math.max(0, ease.in(swing(u)) ** 0.8 - 0.6) : 1),
      width: (u) => (u < hitU ? (0.16 + 0.1 * stroke) * (0.5 + 0.5 * swing(u)) : 0),
      color: soft ? ['secondary', 'primary', hot] : ['primary', 'primary', 'accent'], alpha: 1, glow: 0.9, segments: 24,
      close: { size: fall(0), alpha: fall(0) },
    });

    // ---- the flash at the bottom of the stroke: a hot disc with a star of rays, and in soft light a pool of glow.
    const flashAt = (u: number): number => within(hitU - 0.01, hitU + 0.2 * fadeTime)(u);
    const flashLive = (u: number): boolean => u >= hitU - 0.01 && u < hitU + 0.2 * fadeTime;
    const burstSize = (u: number): number => (flashLive(u) ? flashWidth * force() * (0.5 + 0.9 * ease.outCubic(flashAt(u))) * (1 - 0.55 * ease.in(flashAt(u))) : 0);
    fx.shape(burst, {
      name: 'flash', size: (u) => 1.25 * burstSize(u), color: 'secondary', color2: hot, glow: 1,
      alpha: (u) => (flashLive(u) ? 1 - 0.5 * ease.in(flashAt(u)) : 0),
      p: { radius: 0.92, spikes: 8, sharp: 2.2, inner: 0.12, jitter: 0.1 },
      close: { size: fall(0), alpha: fall(0) },
    });
    fx.shape(disc, {
      name: 'flash', size: (u) => 0.55 * burstSize(u), color: 'accent', color2: hot, glow: 1,
      alpha: (u) => (flashLive(u) ? 1 : 0), p: { radius: 0.82, hole: -1 },
      close: { size: fall(0), alpha: fall(0) },
    });
    if (soft) {
      fx.shape(glow, {
        name: 'halo', pos: [0, 0.05], size: (u) => (u >= hitU - 0.01 ? (1.4 + 1.6 * flashWidth) * force() * (0.6 + 0.6 * ease.out(within(hitU, hitU + 0.5 * fadeTime)(u))) : 0),
        color: 'primary', color2: 'accent', glow: 1,
        alpha: (u) => (u >= hitU - 0.01 && u < hitU + 0.5 * fadeTime ? 0.55 * (1 - ease.out(within(hitU, hitU + 0.5 * fadeTime)(u))) : 0),
        p: { power: 1.8 }, close: { alpha: fall(0) },
      });
    }

    // ---- the ring: the glow flattens into a wide ring on the floor that spreads across the front desks and dies.
    // Flat themes cannot fade, so there the ring thins away instead of fading; the second ring follows a beat behind.
    const W = reach * ROOM * Math.max(0.5, force());
    const H = W * depth;
    const ringLife = 0.55 * fadeTime;
    const span = (u: number, at: number, life: number): number => within(hitU + at, hitU + at + life)(u);
    const ringEnd = (at: number, life: number) => (u: number): number => (u >= hitU + at && u < hitU + at + life ? 1 : 0);
    const rimW = 0.14 * rim;
    for (const echo of flat ? [false] : [false, true]) {
      const at = echo ? 0.07 : 0;
      const life = ringLife * (echo ? 0.82 : 1);
      const live = ringEnd(at, life);
      const q = echo ? 0.8 : 1;
      if (flat) {
        fx.shape(solidRing, {
          name: 'ring', space: 'ground', size: [(u) => (live(u) ? W * q : 0.001), (u) => (live(u) ? H * q : 0.001)],
          color: 'primary', color2: 'secondary', glow: 0,
          p: { radius: (u) => lerp(0.15, 0.92, ease.outCubic(span(u, at, life))), width: (u) => (live(u) ? rimW * chunk * 0.8 * (1 - ease.in(span(u, at, life))) : 0) },
          close: { size: fall(0) },
        });
      } else {
        fx.shape(ring, {
          name: 'ring', space: 'ground', size: [W * q, H * q],
          color: echo ? 'accent' : 'primary', color2: echo ? hot : 'secondary', color3: 'accent', glow: 0.8,
          alpha: (u) => (live(u) ? (echo ? 0.7 : 1) * (1 - ease.in(span(u, at, life))) : 0),
          p: { radius: (u) => lerp(0.1, 0.9, ease.outCubic(span(u, at, life))) / ROOM, width: (u) => rimW * (1 - 0.7 * span(u, at, life)) / ROOM, bloom: 0.7 },
          close: { alpha: fall(0) },
        });
      }
    }

    // ---- glints catching along the front of the ring, and specks of light lifting off the flash.
    fx.sprites({
      name: 'sheen', sprite: 'flare', count: fx.p.sheen * n, at: HIT + 0.03, emit: 0.2 * fadeTime, life: [0.18 * fadeTime, 0.3 * fadeTime],
      from: { shape: 'line', from: [-0.75 * reach, -0.35 * reach * depth], to: [0.75 * reach, -0.35 * reach * depth] }, dir: Math.PI / 2, spread: 1.2, speed: [0.3, 1], drag: 2,
      size: [0.1, 0.18], sizeOver: keys([0, 0.3], [0.25, 1], [1, 0]), color: ['accent', 'primary', 'secondary'], glow: 0.9,
      close: { size: fall(0) },
    });
    fx.sprites({
      name: 'dust', sprite: 'mote', count: fx.p.dust * n, at: HIT, emit: 0.06, life: [0.3, 0.6],
      from: { shape: 'disc', r: 0.3 }, dir: Math.PI / 2, spread: 2.2, speed: [1.2, 3], gravity: -0.6, drag: 1.5,
      size: flat ? [0.04, 0.07] : [0.05, 0.1], sizeOver: fall(0.15), color: ['secondary', 'primary', 'accent'], glow: 1,
      close: { size: fall(0) },
    });

    fx.light({ name: 'flash', pos: [0, 0.4], color: 'primary', intensity: (u) => (u >= hitU && u < hitU + 0.4 * fadeTime ? 1.8 * force() * (1 - ease.out(within(hitU, hitU + 0.4 * fadeTime)(u))) : 0), radius: reach * 1.6 + 1 });
    fx.feel({ at: HIT, shake: 0.04 * force() });
    fx.sound('sweep', { volume: 0.5 });
    fx.sound('sparkle', { at: HIT, volume: 0.6 });
  },
});
