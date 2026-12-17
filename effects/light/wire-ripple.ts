import { clamp01, defineEffect, fade, TAU, type Fx } from '../../core/index.ts';
import { disc, glow, ring } from '../../shapes/basic.ts';

type Params = 'span' | 'sag' | 'pluck' | 'waves' | 'gauge' | 'streak' | 'travel' | 'flare';

function wire(fx: Fx<Params>, calm: boolean) {
  const { span, sag, pluck, waves, gauge, streak, travel, flare } = fx.p;
  const k = Math.sqrt(fx.intensity) * (1 + 0.48 * fx.look.solid);
  const envelope = fade(0.08, 0.22);
  const show = (u: number) => envelope(clamp01(u / 0.95));
  const phase = (u: number) => clamp01((u - 0.055) / travel);
  const front = (u: number) => calm ? 0.5 : phase(u);
  const shine = (u: number) => show(u) * (1 - clamp01((u - travel - 0.055) / 0.14));
  // A short packet of transverse waves travels between two fixed contacts.
  function path(s: number, u: number): [number, number] {
    const d = s - front(u);
    const settle = 1 - clamp01((u - travel - 0.055) / 0.09);
    const bend = calm ? 0 : pluck * settle * Math.cos(TAU * waves * d) * Math.exp(-27 * d * d);
    return [(s - 0.5) * span, 4 * s * (1 - s) * (bend - sag)];
  }
  const pos = (u: number) => path(front(u), u);
  const cable = { name: 'wire', path, segments: 80, taper: () => 1, alpha: show };
  const lens = { radius: 0.46, hole: -0.2, bloom: 0 };
  fx.ribbon({ ...cable, width: u => gauge * k * show(u), color: 'secondary', glow: 0 });
  fx.ribbon({
    ...cable, path: (s, u) => {
      const [x, y] = path(s, u);
      return [x, y + gauge * k * show(u) * 0.21];
    },
    width: u => gauge * k * show(u) * 0.35, color: 'accent', glow: 0.15,
  });
  for (const side of [-1, 1]) {
    const socket: [number, number] = [side * span * 0.5, 0];
    fx.shape(disc, {
      name: 'contacts', pos: socket, size: u => 2.4 * gauge * k * show(u), p: lens,
      color: 'secondary', color2: 'accent', glow: 0,
    });
    fx.shape(ring, {
      name: 'contacts', pos: socket, size: u => 1.8 * gauge * k * show(u),
      color: 'primary', color2: 'accent', p: { radius: 0.46, width: 0.15, bloom: 0.24 },
    });
  }
  // Place the luminous wake on the very same moving curve as the conductor.
  fx.ribbon({
    name: 'wake', segments: 42, alpha: shine, color: ['secondary', 'primary', 'accent', 'core'],
    path: (s, u) => path(clamp01(front(u) + (s - 0.86) * streak + (calm ? streak * 0.36 : 0)), u),
    taper: s => Math.sin(Math.PI * s) * (0.35 + s), width: u => 0.24 * k * shine(u), glow: 0.6,
  });
  if (!fx.look.solid) fx.shape(glow, {
    name: 'pulse', pos, size: u => flare * k * shine(u) * 2.2,
    color: 'primary', color2: 'accent', glow: 1, alpha: 0.78,
  });
  fx.shape(disc, {
    name: 'pulse', pos, size: u => flare * k * shine(u) * 0.95, p: lens,
    color: 'primary', color2: 'core', glow: 0.45,
  });
  for (const a of [0.2, 0.2 + Math.PI / 2]) {
    fx.shape(disc, {
      name: 'glint', pos, rot: a, p: lens,
      size: [u => flare * k * shine(u) * 1.74, u => flare * k * shine(u) * 0.26],
      color: 'accent', color2: 'core', glow: 0.85,
    });
  }
  fx.sound('sweep', { volume: 0.25 });
  fx.sound('sparkle', { at: (travel + 0.055) * 1.2, volume: 0.28 });
}

export default defineEffect({
  id: 'light.wire-ripple',
  title: 'Light ripple down a wire',
  category: 'light',
  use: 'Centre between two terminals to send a bright ripple along the wire from left to right.',
  find: {
    en: ['light ripple down wire', 'signal pulse on cable', 'vibrating string glint', 'electric wire streak'],
    zh: ['沿电线传播的光波', '电缆脉冲', '振动琴弦闪光'],
  },
  events: ['charge.release'],
  timing: 'once',
  duration: 1.2,
  extent: 3.8,
  extentMax: 4.9,
  kind: 'pathpulse',
  objects: ['wire', 'contacts'],
  params: {
    span: { default: 6, min: 4, max: 7.6, about: 'Distance between the fixed contacts.' },
    sag: { default: 0.46, min: 0, max: 1.3, about: 'Depth of the resting wire, with 0 for a taut string.' },
    pluck: { default: 0.32, min: 0.06, max: 0.64, about: 'Height of the travelling wave at midspan.' },
    waves: { default: 3.6, min: 2, max: 5, about: 'Number of wavelengths across the wire.' },
    gauge: { default: 0.14, min: 0.075, max: 0.21, about: 'Thickness of the conductor and its contacts.' },
    streak: { default: 0.37, min: 0.2, max: 0.6, about: 'Share of the wire lit up by the passing pulse.' },
    travel: { default: 0.69, min: 0.52, max: 0.78, about: 'Fraction of the play spent crossing the wire.' },
    flare: { default: 0.42, min: 0.26, max: 0.58, about: 'Radius of the light at the crest.' },
  },
  variants: {
    bronzePluck: {
      about: 'A taut bronze string springs up under a long golden streak when plucked.',
      colors: { primary: '#ffaf44', secondary: '#a05523', accent: '#ffd98a', core: '#fff9d2' },
      params: { sag: 0, pluck: 0.6, waves: 2.6, streak: 0.58, travel: 0.56 },
    },
    liveCable: {
      about: 'A concentrated blue spark shoots down a heavy hanging cable.',
      colors: '#3abcff', params: { sag: 1.25, gauge: 0.16, pluck: 0.12, streak: 0.22, travel: 0.52 },
    },
    harp: {
      about: 'A soft violet glint rolls slowly across a short, fine harp string.',
      colors: '#af56ff', params: { span: 5, sag: 0.04, gauge: 0.13, waves: 4.7, flare: 0.54 }, speed: 0.76,
    },
  },
  build(fx) { wire(fx, false); },
  reduced(fx) { wire(fx, true); },
});
