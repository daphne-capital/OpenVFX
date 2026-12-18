import { defineEffect, ease, fall, keys } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { glow } from '../../shapes/basic.ts';

type Controls = 'radius' | 'width' | 'depth' | 'lockTime' | 'bladeWidth' | 'sparks' | 'lean';
const duration = 1.25;
const unit = (t: number) => Math.max(0, Math.min(1, t));

// Keep the closing beat and the contact point identical in the quieter version.
function binding(motion: number) {
  return function build(fx: Fx<Controls>) {
    const { radius, width, depth, lockTime, bladeWidth, sparks, lean } = fx.p as Record<Controls, number>;
    const k = Math.sqrt(fx.intensity);
    const soft = fx.look.edge > 0.2;
    const dur = 1.1;
    const lock = lockTime / dur;
    const phase = fx.rand.next() * Math.PI * 2;
    const close = (u: number) => ease.smooth(unit((u - 0.1) / (lock - 0.1)));
    const open = (u: number) => 1 - close(u);
    const snug = bladeWidth * 0.5 + 0.025;
    const steel = keys([0, 0], [0.075, 1], [0.78, 1], [1, 0]);
    const span = (u: number) => snug * steel(u) + (radius - snug) * motion * open(u);
    const pulse = (u: number) => Math.max(0, 1 - Math.abs(u - lock) / 0.105);
    const show = keys([0, 0], [0.1, 1], [0.78, 1], [0.99, 0]);
    const weight = (u: number) => width * show(u) * (0.78 + 0.22 * k + 0.32 * pulse(u));
    const orbit = (a: number, u: number): [number, number] => {
      const r = span(u);
      const y = r * Math.sin(a);
      return [y * lean + Math.cos(a) * (r * depth + 0.035), y];
    };

    // The far half disappears behind the steel. A narrow filament rides each face.
    const half = (side: number) => {
      const path = (s: number, u: number) => orbit((s - 0.5) * Math.PI + (side < 0 ? Math.PI : 0), u);
      const arc = { dur, path, segments: 36, head: 1, tail: 0, taper: () => 1 };
      if (soft) fx.ribbon({ ...arc, name: 'band', width: u => weight(u) * 2.2,
        color: 'primary', alpha: 0.2, glow: 1 });
      fx.ribbon({ ...arc, name: 'band', width: weight, color: side < 0 ? 'secondary' : ['accent', 'primary', 'accent'], glow: 0.32 });
      fx.ribbon({ ...arc, name: 'filament', width: u => weight(u) * 0.32,
        color: side < 0 ? 'primary' : 'core', glow: 0.86 });
    };
    half(-1);

    // A removable short sword, with a bevel, swept quillons and a wrapped grip.
    const length = (u: number) => u < 0.1 ? ease.out(steel(u)) : steel(u);
    const point = (s: number) => Math.min(1, (1 - s) * 4.5);
    fx.ribbon({ name: 'weapon', dur, path: (s, u) => [(-0.78 + 2.42 * s) * length(u), 0], head: 1, tail: 0,
      width: u => bladeWidth * steel(u), taper: point, color: 'secondary', glow: 0, segments: 24 });
    fx.ribbon({ name: 'weapon', dur, path: (s, u) => [(-0.78 + 2.42 * s) * length(u), bladeWidth * 0.23 * steel(u) * point(s)],
      head: 1, tail: 0, width: u => bladeWidth * 0.46 * steel(u), taper: point,
      color: ['primary', 'accent', 'core'], glow: 0.08, segments: 24 });
    fx.ribbon({ name: 'weapon', dur, path: (s, u) => [(-1.49 + s * 0.72) * length(u), 0], head: 1, tail: 0,
      width: u => 0.16 * steel(u), taper: () => 1, color: 'secondary', glow: 0, segments: 3 });
    for (let i = 0; i < 4; i++) {
      fx.ribbon({ name: 'weapon', dur, path: (s, u) => [(-1.38 + i * 0.135 + 0.065 * s) * length(u), (s - 0.5) * 0.16 * steel(u)],
        head: 1, tail: 0, width: u => 0.047 * steel(u), taper: () => 1, color: 'primary', segments: 2 });
    }
    fx.ribbon({ name: 'weapon', dur, path: (s, u) => [(-1.68 + s * 0.3) * length(u), 0], head: 1, tail: 0,
      width: u => 0.32 * steel(u), taper: s => 1 - Math.abs(2 * s - 1), color: 'accent', segments: 4 });
    fx.ribbon({ name: 'weapon', dur, path: (s, u) => [(-0.78 + 0.18 * (2 * s - 1) ** 2) * length(u), (s - 0.5) * 1.04 * steel(u)],
      head: 1, tail: 0, width: u => 0.2 * steel(u), taper: s => 1 - Math.abs(2 * s - 1) ** 3,
      color: ['primary', 'accent', 'primary'], segments: 16 });
    half(1);

    // Glints travel around the loose band and sink into it as the slack runs out.
    for (let i = 0; i < 5; i++) {
      const angle = (u: number) => phase + i * Math.PI * 0.4 + motion * (2.6 * u + close(u));
      fx.ribbon({ name: 'studs', dur, segments: 4, head: 1, tail: 0, taper: s => 1 - Math.abs(2 * s - 1),
        path: (s, u) => {
          const a = angle(u);
          const [x, y] = orbit(a, u);
          const d = (s - 0.5) * 1.85 * weight(u) * open(u);
          return [x + d * Math.cos(a), y + d * Math.sin(a)];
        }, width: u => 0.86 * weight(u) * open(u), color: 'accent', glow: 0.8 });
    }
    if (soft) fx.shape(glow, { name: 'clasp', at: lockTime - 0.14, dur: 0.38,
      size: u => (0.55 + width) * Math.sin(Math.PI * u), color: 'primary', color2: 'core', glow: 0.9 });
    for (const axis of [0, Math.PI / 2]) {
      const reach = (u: number) => (axis === 0 ? 0.67 : 0.49) * (0.8 + width) * keysFlare(u);
      fx.ribbon({ name: 'clasp', at: lockTime - 0.045, dur: 0.3, head: 1, tail: 0, segments: 8,
        path: (s, u) => [(2 * s - 1) * reach(u) * Math.cos(axis), (2 * s - 1) * reach(u) * Math.sin(axis)],
        width: u => width * 0.91 * keysFlare(u), taper: s => (1 - Math.abs(2 * s - 1)) ** 2,
        color: ['accent', 'core', 'accent'], glow: 0.9 });
    }
    const fleck = 1 / Math.sqrt(fx.look.chunk);
    fx.sprites({ name: 'sparks', at: lockTime, sprite: 'spark', count: sparks * fx.intensity, emit: 0.055,
      from: { shape: 'ring', r: snug + 0.5 * width }, life: [0.18, 0.34], speed: [2.4 * motion, 5.3 * motion], drag: 3,
      gravity: 2.2, size: [0.046 * fleck, 0.076 * fleck], aspect: [1.4, 2.6], sizeOver: fall(0.13),
      color: ['core', 'accent', 'primary'], glow: 0.85 });
    fx.sound('charge', { volume: 0.43, pitch: 1.15 });
    fx.sound('sparkle', { at: lockTime, volume: 0.57 });
    fx.signal('locked', lockTime);
  };
}

const keysFlare = keys([0, 0], [0.18, 1], [0.48, 0.55], [1, 0]);

export default defineEffect({
  id: 'buff.tightening-weapon-band',
  title: 'Tightening weapon band',
  category: 'buff',
  use: 'Play at the binding point on a blade pointing right when an attack enchantment locks into place.',
  find: {
    en: ['tightening glowing weapon band', 'cinching light around a sword', 'weapon binding ring', 'blade enchantment lock'],
    zh: ['收紧的武器光带', '剑身光环收束', '武器附魔锁定', '发光束带'],
  },
  events: ['pickup.powerup'], timing: 'once', duration, extent: 1.9, extentMax: 2.24,
  kind: 'orbit', objects: ['weapon'], elemental: true,
  params: {
    radius: { default: 1.28, min: 0.78, max: 1.72, about: 'Radius of the loose loop before the pull.' },
    width: { default: 0.2, min: 0.13, max: 0.29, about: 'Thickness of the luminous binding.' },
    depth: { default: 0.43, min: 0.28, max: 0.61, about: 'Foreshortening of the loop along the blade.' },
    lockTime: { default: 0.68, min: 0.48, max: 0.8, about: 'Seconds until the clasp snaps shut and sparks fly.' },
    bladeWidth: { default: 0.35, min: 0.24, max: 0.5, about: 'Width of the blade the band closes around.' },
    sparks: { default: 15, min: 5, max: 28, about: 'Number of sparks released as the band locks.' },
    lean: { default: 0.22, min: -0.36, max: 0.42, about: 'Sideways slope of the wrap across the steel.' },
  },
  variants: {
    quickLatch: { about: 'A thin, quick binding for a light weapon.', speed: 1.25, params: { width: 0.13, radius: 0.85, bladeWidth: 0.25, sparks: 6, lockTime: 0.49 } },
    forgeSeal: { about: 'A heavy amber binding showers a broad blade with sparks.', colors: ['#ff962a', '#ac351b', '#ffdc52'], params: { width: 0.28, bladeWidth: 0.49, sparks: 27, lockTime: 0.79 } },
    moonLoop: { about: 'A wide, reverse-slanted silver blue loop for a slow ritual.', colors: ['#75ccff', '#514bcd', '#bcfaff'], speed: 0.8, params: { lean: -0.33, radius: 1.58, depth: 0.56 }, parts: { studs: { off: true } } },
  },
  build: binding(1), reduced: binding(0.36),
});
