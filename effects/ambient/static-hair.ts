import { defineEffect, fall } from '../../core/index.ts';

type Builder = Parameters<Parameters<typeof defineEffect>[0]['build']>[0];

function smooth(t: number) {
  const x = Math.max(0, Math.min(1, t));
  return x * x * (3 - 2 * x);
}

function liftHair(fx: Builder, calm: boolean) {
  const p = fx.p;
  const k = Math.sqrt(fx.intensity);
  const n = Math.max(7, Math.round(p.count! * k));
  const dur = 1.5;
  const weight = p.thickness! * k * (1 + 0.12 * fx.look.solid);
  const show = (u: number) => smooth(u / 0.09) * smooth((0.96 - u) / 0.17);
  const crown = (x: number) => -0.23 * x * x;

  // A curved parting of combed locks beneath the individually moving flyaways.
  for (let j = 0; j < 5; j++) {
    const side = j % 2 ? -1 : 1;
    fx.ribbon({
      name: 'roots', dur, segments: 10, head: 1, tail: 0,
      path(s, u) {
        const x = (2 * s - 1) * (1.1 - 0.045 * j) * show(u);
        return [x * p.span!, crown(x) + show(u) * (-j * weight * 0.96 + side * 0.036 * Math.sin(5 * s + j))];
      },
      width: u => weight * 1.8 * show(u), taper: s => Math.sin(Math.PI * s) ** 0.55,
      color: j % 2 ? ['secondary', 'primary', 'secondary'] : ['secondary', 'accent', 'secondary'],
    });
  }

  // The angle opens from a laid-over curl. Discharges sample these same paths,
  // so their ends follow the hairs even while the field is letting go.
  const hairs = Array.from({ length: n }, (_, i) => {
    const x = (2 * i / (n - 1) - 1) * 0.94 + 0.61 / n * Math.sin(i * 10.1);
    const phase = i * 2.4 + 0.6 * Math.sin(i * 1.7);
    const length = p.length! * (0.83 + 0.16 * Math.cos(phase) - 0.14 * x * x);
    const delay = 0.05 + 0.1 * (x + 1) / 2 + 0.022 * Math.sin(phase);
    const side = x + 0.18 * Math.sin(phase) < 0 ? -1 : 1;
    const path = (s: number, u: number): [number, number] => {
      const rise = smooth((u - delay) / p.rise!);
      const charge = rise * smooth((0.87 + 0.04 * x - u) / 0.23);
      const lift = calm ? 0.62 + 0.27 * charge : charge;
      const bend = side * (1.29 + 0.36 * s) * (1 - lift) + p.fan! * x * lift;
      const angle = bend + 0.1 * Math.sin(phase + s * 3) + (calm ? 0 : 0.045 * charge * s * Math.sin(32 * u + phase));
      const reach = length * s * show(u);
      const curl = p.curl! * s * s * Math.sin(phase + 4.8 * s) * lift;
      const root = x * show(u);
      return [root * p.span! + reach * (Math.sin(angle) + curl), crown(root) + reach * Math.cos(angle)];
    };
    fx.ribbon({
      name: i % 3 === 0 ? 'wisps' : 'hairs', dur, path, segments: 12, head: 1, tail: 0,
      width: u => weight * (i % 3 === 0 ? 1.12 : 1.55) * show(u),
      taper: s => 1 - 0.84 * s ** 3,
      color: i % 3 === 0 ? ['secondary', 'accent', 'primary'] : ['secondary', 'primary', 'core'],
    });
    return path;
  });

  const jumps = calm ? 2 : Math.max(3, Math.round(6 * k));
  for (let j = 0; j < jumps; j++) {
    const start = 0.28 + 0.35 * j / (jumps - 1);
    const life = calm ? 0.17 : 0.102;
    const a = Math.floor((n - 4) * ((0.1 + 0.61 * j) % 1));
    const b = a + 2 + j % 2;
    fx.ribbon({
      name: 'arcs', at: start * dur, dur: life * dur, segments: 20, head: 1, tail: 0,
      path(s, age) {
        const u = start + life * age;
        const [ax, ay] = hairs[a]!(1, u);
        const [bx, by] = hairs[b]!(1, u);
        const t = s + 0.06 * Math.sin(2 * Math.PI * s) * Math.cos(j * 4.5);
        const zig = 1 - Math.abs(2 - 4 * ((t * (2 + j % 3 * 0.5) + 0.25) % 1));
        const kick = zig * p.arc! * (0.8 + 0.24 * Math.sin(7 * s + j));
        return [ax + (bx - ax) * s - kick * 0.35, ay + (by - ay) * s + kick + p.arc! * Math.sin(Math.PI * s)];
      },
      width: u => weight * 1.9 * smooth(u / 0.16) * smooth((1 - u) / 0.56),
      color: ['accent', 'core', 'primary'], glow: 0.45,
    });
  }
  fx.sprites({
    name: 'flecks', sprite: 'mote', count: p.flecks! * fx.intensity, emit: 0.62,
    life: [0.42, 0.78], speed: [1.1, 2.35], dir: Math.PI / 2, spread: 2.6, gravity: -1.55,
    size: [0.055, 0.095], sizeOver: fall(0.55), color: ['accent', 'primary', 'core'], glow: 0.5,
  });
  fx.sound('hit', { at: 0.46, volume: 0.16, pitch: 1.7 });
}

export default defineEffect({
  id: 'ambient.static-hair',
  title: 'Static electricity lifting fine hairs',
  category: 'ambient',
  use: 'Place at the hairline when a static charge makes loose strands stand on end, crackle and settle.',
  find: {
    en: ['static electricity lifting fine hairs', 'hair standing on end', 'charged flyaway hair', 'electrostatic hair lift'],
    zh: ['静电让汗毛竖起', '头发带电飘起', '毛发直立', '静电炸毛'],
  },
  events: ['hit.light'],
  timing: 'once', duration: 1.6, center: [0, 0.56], extent: 2.15, extentMax: 2.85,
  kind: 'cord', objects: ['roots'],
  params: {
    count: { default: 19, min: 11, max: 27, about: 'Number of individual flyaway hairs.' },
    length: { default: 1.54, min: 0.95, max: 1.95, about: 'Length of the longest raised hair.' },
    span: { default: 1.08, min: 0.68, max: 1.38, about: 'Half width of the hairline.' },
    thickness: { default: 0.071, min: 0.048, max: 0.092, about: 'Width of a hair at its root.' },
    rise: { default: 0.235, min: 0.13, max: 0.39, about: 'Fraction of the play taken to stand up.' },
    fan: { default: 0.48, min: 0.16, max: 0.82, about: 'Angle in radians that the outer strands lean out.' },
    curl: { default: 0.105, min: 0.03, max: 0.19, about: 'Sideways curl of charged tips.' },
    arc: { default: 0.105, min: 0.055, max: 0.2, about: 'Height of the kinks in each jumping spark.' },
    flecks: { default: 11, min: 4, max: 40, about: 'Number of loose specks swept up by the charge.' },
  },
  variants: {
    staticSnow: {
      about: 'A snowy rush of cold white flecks lifts long, pale blue flyaways.',
      colors: ['#95dcff', '#4652ab', '#ecfaff'], params: { flecks: 40, rise: 0.34, length: 1.8 },
      particleSize: 1.6, speed: 0.82,
    },
    bristle: {
      about: 'Short dense copper bristles snap upright after a sharp shock.',
      colors: ['#f58a41', '#963333', '#ffcf58'], params: { count: 26, length: 0.98, fan: 0.21, rise: 0.14 }, speed: 1.35,
    },
    wispy: {
      about: 'A few curling strands drift apart in a gentle lingering charge.',
      params: { count: 12, length: 1.86, curl: 0.18, fan: 0.72, span: 0.76, rise: 0.38 },
      parts: { flecks: { off: true } }, speed: 0.73,
    },
  },
  build(fx) { liftHair(fx, false); },
  reduced(fx) { liftHair(fx, true); },
});
