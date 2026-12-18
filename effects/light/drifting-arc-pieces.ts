import { defineEffect, ease, fade } from '../../core/index.ts';

// Each piece turns around the middle of its own bow, not around the play origin.
function drift(calm: boolean): Parameters<typeof defineEffect>[0]['build'] {
  return function build(fx) {
    const { count, radius, span, thickness, spread, travel, turn, flecks } = fx.p as Record<'count' | 'radius' | 'span' | 'thickness' | 'spread' | 'travel' | 'turn' | 'flecks', number>;
    const k = Math.sqrt(fx.intensity);
    const flat = fx.look.solid > 0;
    const motion = calm ? 0.18 : 1;
    const n = Math.max(3, Math.round(count * k));
    const tau = 2 * Math.PI;
    for (let i = 0; i < n; i++) {
      const phase = i * 2.39996 + 0.38;
      const depth = 0.5 + 0.5 * Math.cos(3.8 * i);
      const bearing = phase + 1.85 * Math.sin(i * 4.1 + 0.55);
      const start = spread * Math.sqrt((i + 0.6) / n);
      const r = radius * (0.73 + 0.4 * depth);
      const angle = span * (0.84 + 0.16 * Math.sin(i * 1.7 + 1));
      const w = thickness * (0.72 + 0.36 * depth) * k;
      const at = 0.035 + 0.21 * (1 - depth);
      const dur = 1.67 + 0.42 * depth;
      const spin = turn * motion * (i % 2 ? -1 : 1) * (0.7 + 0.3 * depth);
      const open = fade(0.14, 0.38);
      const path = (s: number, u: number): [number, number] => {
        const t = ease.outCubic(u * 0.65);
        const distance = start + travel * motion * t * (0.56 + 0.44 * depth);
        const sway = motion * travel * 0.18 * Math.sin(tau * u + phase);
        const a = bearing + spin * (u - 0.15);
        const b = a + (s - 0.5) * angle;
        return [
          k * (distance * Math.cos(phase) - sway * Math.sin(phase) + r * (Math.cos(b) - Math.cos(a))),
          k * (distance * Math.sin(phase) + sway * Math.cos(phase) + r * (Math.sin(b) - Math.sin(a))),
        ];
      };
      const head = (u: number) => 0.5 + 0.5 * (flat ? open(u) : Math.sqrt(open(u)));
      const tail = (u: number) => 1 - head(u);
      const taper = (s: number) => 0.28 + 0.72 * Math.sin(Math.PI * s) ** 0.65;
      const arc = { at, dur, path, head, tail, taper, segments: 12 };
      fx.ribbon({ ...arc, name: 'crescents', color: i % 3 ? ['secondary', 'primary', 'accent'] : ['primary', 'accent', 'secondary'],
        width: u => w * 1.35 * open(u), glow: flat ? 0 : 0.68 });
      fx.ribbon({ ...arc, name: 'glints', color: ['primary', 'core', 'primary'],
        tail: u => 0.5 - 0.29 * open(u) + 0.15 * motion * Math.sin(5 * u + phase),
        head: u => 0.5 + 0.29 * open(u) + 0.15 * motion * Math.sin(5 * u + phase),
        width: u => w * 0.38 * open(u) ** 2, glow: 0.88 });
    }
    fx.sprites({ name: 'dust', sprite: 'mote', count: flecks * fx.intensity, emit: 0.72,
      from: { shape: 'disc', r: spread * k }, life: [0.65, 1.42], speed: [0.12 * motion, 0.62 * motion],
      drag: 0.65, gravity: -0.24 * motion, size: [0.035, 0.071], sizeOver: fade(0.22, 0.48),
      color: ['accent', 'core', 'primary'], glow: 0.8 });
    fx.sound('chime' as Parameters<typeof fx.sound>[0]);
  };
}

export default defineEffect({
  id: 'light.drifting-arc-pieces',
  title: 'Glowing arc pieces drifting',
  category: 'light',
  use: 'Play at a dissolving ward to leave curved fragments of its light turning slowly apart.',
  find: {
    en: ['glowing arc pieces drifting', 'floating luminous crescents', 'broken halo drifting apart', 'curved light fragments'],
    zh: ['漂浮的发光弧段', '光环碎片飘散', '弧形光片', '月牙光屑'],
  },
  kind: 'rings', objects: [], elemental: true,
  events: ['shield.break'], timing: 'once', duration: 2.3, extent: 2.45, extentMax: 3.55,
  params: {
    count: { default: 9, min: 5, max: 14, about: 'Number of independently drifting arc pieces.' },
    radius: { default: 0.52, min: 0.39, max: 0.72, about: 'Radius of the circle each arc was cut from.' },
    span: { default: 1.85, min: 1.3, max: 2.55, about: 'Angle swept along each piece in radians.' },
    thickness: { default: 0.145, min: 0.09, max: 0.19, about: 'Width through the middle of a glowing arc.' },
    spread: { default: 1.05, min: 0.68, max: 1.48, about: 'Radius of the initial cloud of fragments.' },
    travel: { default: 0.94, min: 0.35, max: 1.4, about: 'Distance the fastest pieces drift outward.' },
    turn: { default: 1.7, min: 0.35, max: 3.6, about: 'How far a loose piece turns in radians.' },
    flecks: { default: 21, min: 6, max: 42, about: 'Number of small glowing flecks between arcs.' },
  },
  variants: {
    moonSlivers: { about: 'A few long silver crescents hang in the air after a lunar spell.',
      colors: ['#94baff', '#5767c5', '#effaff'], speed: 0.7, params: { count: 5, radius: 0.7, span: 2.45, turn: 0.54 } },
    cinders: { about: 'A dense shower of short amber curves spins away from a broken fire ward.',
      colors: ['#ff941c', '#dc3510', '#ffe881'], speed: 1.28, params: { count: 14, span: 1.3, turn: 3.4, flecks: 40 } },
    closeOrbit: { about: 'Thick luminous pieces stay close together for a small buff expiring.',
      scale: 0.9, params: { spread: 0.8, travel: 0.47, thickness: 0.18, radius: 0.5, span: 2.2, count: 11 }, parts: { dust: { off: true } } },
  },
  build: drift(false), reduced: drift(true),
});
