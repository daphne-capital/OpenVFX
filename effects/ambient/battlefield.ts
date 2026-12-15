import { defineEffect, fade, keys, TAU } from '../../core/index.ts';
import type { Fx, Pen, Role } from '../../core/index.ts';
import { trackWheel } from '../../shapes/ambient-track.ts';

type Params = 'links' | 'drive' | 'sprocket' | 'teeth' | 'thickness' | 'ripple' | 'dust' | 'sparks';

/** One second is a whole number of drawings in every stepped theme (12 and 15 a second), so the loop joins up. */
const PERIOD = 1;
/** Half the thickness of a link plate at thickness 1, before the theme's chunkiness. */
const PLATE = 0.06;
const TONES: readonly Role[] = ['primary', 'secondary'];

/** Both versions share this builder. `calm` is the reduced-motion one: a slow roll with no dust and no sparks. */
function make(fx: Fx<Params>, calm: boolean): void {
  const n = fx.intensity;
  const soft = fx.look.edge > 0.2;
  const chunk = fx.look.chunk;

  const r = fx.p.sprocket;
  const Z = Math.round(fx.p.teeth);
  // The links ride a little outside the wheel, so its teeth reach between them. One link pitch is the distance
  // between two teeth, so a tooth is always between two links.
  const R = 1.08 * r;
  const pitch = (TAU * R) / Z;
  // The track is a long loop round two wheels; with too few links the wheels would touch, so it takes more.
  const N = Math.max(Math.round(fx.p.links), Math.ceil(Z + 1.4 / pitch));
  const D = ((N - Z) * pitch) / 4;
  const P = N * pitch;
  // Links that pass each second. A whole number, so one second returns the track to where it started.
  const k = calm ? 1 : Math.max(1, Math.round(fx.p.drive));
  const hop = fx.p.ripple;
  const reach = Math.min(1, 0.6 * D);

  /** Where the track is at distance s along its loop (the bottom run first, left to right), and which way it points. */
  const at = (s0: number): [number, number] => {
    const s = ((s0 % P) + P) % P;
    const bump = (d: number): number => (d > 0 && d < reach ? hop * Math.pow(Math.sin((Math.PI * d) / reach), 2) : 0);
    if (s < 2 * D) return [-D + s, -R + bump(s) + bump(2 * D - s)];
    if (s < 2 * D + Math.PI * R) {
      const a = -Math.PI / 2 + (s - 2 * D) / R;
      return [D + R * Math.cos(a), R * Math.sin(a)];
    }
    if (s < 4 * D + Math.PI * R) return [D - (s - 2 * D - Math.PI * R), R];
    const a = Math.PI / 2 + (s - 4 * D - Math.PI * R) / R;
    return [-D + R * Math.cos(a), R * Math.sin(a)];
  };

  // The wheels turn the way the track pulls them: each second by k teeth, with a tooth always at a joint between links.
  const turn0 = -Z / 4 + 0.5;
  const Q = r / 0.7;
  const wheel = { teeth: Z, radius: 0.7 };
  const closing = { size: keys([0, 1], [0.5, 1], [0.88, 0]) };
  fx.shape(trackWheel, {
    name: 'wheel', pos: [-D, 0], size: Q, color: 'accent', color2: 'core', color3: 'secondary', glow: 0, close: closing,
    p: { ...wheel, tooth: 0, turn: (u) => turn0 - k * u },
  });
  fx.shape(trackWheel, {
    name: 'sprocket', pos: [D, 0], size: Q, color: 'accent', color2: 'core', color3: 'secondary', glow: 0, close: closing,
    p: { ...wheel, tooth: 0.11, turn: (u) => turn0 - (N - Z) / 2 - k * u },
  });

  const plate = PLATE * fx.p.thickness;
  // Links, in two tones one after the other. Each is a bar along the track at its place, so it lifts, turns over the
  // wheel and lies flat again as the track does.
  fx.sim<object>({
    name: 'links',
    init: () => ({}),
    step: () => {},
    draw: (_state, pen: Pen, t) => {
      for (let i = 0; i < N; i++) {
        const s = i * pitch - k * pitch * t;
        const [x, y] = at(s);
        const [x1, y1] = at(s + 0.02);
        const [x0, y0] = at(s - 0.02);
        pen.mark({
          x, y, size: plate * (soft ? 1.3 : 1), sprite: 'square', color: TONES[i % 2] ?? 'primary', rot: Math.atan2(y1 - y0, x1 - x0),
          aspect: (0.5 * pitch * (soft ? 1.15 : 0.98)) / (plate * (soft ? 1.3 : 1) * chunk), glow: 0.1,
        });
      }
    },
  });
  // The pins between links.
  fx.sim<object>({
    name: 'pins',
    init: () => ({}),
    step: () => {},
    draw: (_state, pen: Pen, t) => {
      for (let i = 0; i < N; i++) {
        const [x, y] = at(i * pitch + 0.5 * pitch - k * pitch * t);
        pen.mark({ x, y, size: 0.045 * fx.p.thickness, sprite: 'disc', color: 'core', glow: 0.3 });
      }
    },
  });

  // Dust thrown back off the ground run, and sparks where the teeth bite the track under the sprocket.
  const dust = calm ? 0 : fx.p.dust * n;
  if (dust > 0) {
    fx.sprites({
      name: 'dust', sprite: 'puff', rate: dust, life: [0.5, 1],
      from: { shape: 'line', from: [-D - R, -R], to: [D + R, -R] }, dir: Math.PI, spread: 0.7, speed: [0.2, 0.5], gravity: -0.35, drag: 0.6,
      size: [0.07, 0.14], sizeOver: keys([0, 0.5], [0.3, 1], [1, 0]), alphaOver: soft ? fade(0.1, 0.6) : undefined,
      color: ['secondary', 'primary'], alpha: soft ? 0.5 : 1, glow: 0.1,
    });
  }
  const sparks = calm ? 0 : fx.p.sparks * n;
  if (sparks > 0) {
    fx.sprites({
      name: 'sparks', sprite: 'spark', rate: sparks, life: [0.2, 0.5],
      from: { shape: 'point', at: [D, -R * 0.95] }, dir: Math.PI * 1.05, spread: 1.2, speed: [1.4, 3], gravity: 7, drag: 0.5,
      size: [0.025, 0.045], aspect: [3, 5], sizeOver: keys([0, 1], [0.7, 0.8], [1, 0]), color: ['core', 'accent'], glow: 1,
    });
  }

  fx.sound('rain', { loop: true, volume: 0.35, pitch: 0.45 });
}

export default defineEffect({
  id: 'ambient.battlefield',
  title: 'Track links turning',
  category: 'ambient',
  use: 'The tracks of a tank or tracked vehicle rolling: steel links lift, bend over the drive sprocket and lie flat again. Play it at the vehicle, start it when it moves and stop it when it stops.',
  find: {
    en: ['tank tracks', 'track links', 'caterpillar', 'tread', 'sprocket', 'tracked vehicle', 'armor', 'tank wheel', 'bulldozer'],
    zh: ['坦克履带', '履带', '链轨', '驱动轮', '装甲车', '推土机'],
  },
  events: ['buff.speed', 'slide'],
  timing: 'loop',
  duration: PERIOD,
  release: 0.5,
  attack: 0.2,
  // At the default setting the wheels sit 2.4 apart and the dust drifts back about 0.6 further.
  extent: 2.1,
  // With 30 links, the fewest teeth and the largest sprocket the wheels sit about 3.4 apart and the dust drifts back past them.
  extentMax: 3,
  params: {
    links: { default: 24, min: 14, max: 30, about: 'How many links the track is made of: more links make a longer track with the wheels further apart. A short track takes more links when its wheels would touch. Rounded to a whole number.' },
    drive: { default: 6, min: 2, max: 14, about: 'How fast the track runs, in links a second. Rounded to a whole number so the loop joins up.' },
    sprocket: { default: 0.45, min: 0.3, max: 0.5, about: 'Radius of the wheels in units; the links grow with it.' },
    teeth: { default: 11, min: 10, max: 14, about: 'Teeth on the drive sprocket, so how long each link is. Rounded to a whole number.' },
    thickness: { default: 1, min: 0.6, max: 1.8, about: 'How thick the link plates and their pins are.' },
    ripple: { default: 0.12, min: 0, max: 0.25, about: 'How high each link lifts off the ground as it comes to a wheel; 0 for none.' },
    dust: { default: 10, min: 0, max: 24, about: 'Puffs of dust a second thrown back off the ground run; 0 for none.' },
    sparks: { default: 6, min: 0, max: 16, about: 'Sparks a second where the sprocket bites the track; 0 for none.' },
  },
  variants: {
    desert: {
      about: 'A sand-coloured track throwing up a lot of dust, for a tank crossing open ground.',
      colors: ['#c8a15a', '#8a6a35', '#f0d9a0', '#fff3d0'], params: { dust: 22, sparks: 2 },
    },
    crawler: {
      about: 'A slow, heavy crawler: thick plates, big wheels and a low, plodding drive.',
      params: { drive: 2, sprocket: 0.5, thickness: 1.6, links: 22, ripple: 0.2, sparks: 3 },
    },
    sprint: {
      about: 'A light, fast tracked carrier: thin plates and small wheels at a high drive, in a cloud of dust.',
      params: { drive: 13, sprocket: 0.32, thickness: 0.7, dust: 20, sparks: 10 },
    },
    quiet: {
      about: 'Only the turning track and its wheels: no dust and no sparks, for a clean menu or a diagram.',
      parts: { dust: { off: true }, sparks: { off: true } }, volume: 0.5,
    },
  },
  source: 'battlefield/track-links-turning',
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
