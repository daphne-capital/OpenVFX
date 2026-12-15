import { clamp01, defineEffect, ease, keys } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { disc, glow } from '../../shapes/basic.ts';
import { helmPanel } from '../../shapes/ambient-helm-panel.ts';

type Param =
  | 'sweepSpeed' | 'rebootStagger' | 'panels' | 'panelWidth' | 'panelGap' | 'blackout' | 'courseBend' | 'settle' | 'sparks';

/** The whole play, in seconds. */
const D = 2.7;
/** Seconds the panels take to leave at the end. */
const LEAVE = 0.3;
/** Seconds after the start at which the first panel begins to go dark. */
const DIM = 0.12;
/** Seconds between neighbouring panels going dark, far edge first. */
const OFF_STEP = 0.07;

/**
 * The handover. Panels in a row go dark from the far edge (the right), stay dark through the blackout, then reboot
 * from the near edge in turn: each flashes a bright sweep across itself, then its course line draws in and settles.
 * `calm` is the reduced-motion version: the same panels fade through the same order, with no sweeping bar and no sparks.
 */
function handover(fx: Fx<Param>, calm: boolean): void {
  const p = fx.p;
  const n = Math.round(p.panels);
  const pw = p.panelWidth;
  const ph = pw * 0.95;
  const pitch = 2 * pw + p.panelGap;
  const x0 = -((n - 1) / 2) * pitch;
  const t0 = DIM + (n - 1) * OFF_STEP + 0.2 + p.blackout;
  const sd = 0.28 / p.sweepSpeed;
  const ld = 0.3;
  const stay = (t: number): number => 1 - ease.smooth(clamp01((t - (D - LEAVE)) / LEAVE));

  for (let i = 0; i < n; i++) {
    const off = DIM + (n - 1 - i) * OFF_STEP;
    const on = t0 + i * p.rebootStagger;
    /** 1 lit, then a flicker down to dark at `off`, dark until `on`, lit from `on`. */
    const power = (t: number): number => {
      if (t < off) return 1;
      if (t < off + 0.09) return t - off < 0.03 ? 0.6 : t - off < 0.06 ? 0.9 : 0.4;
      return t < on ? 0 : 1;
    };
    fx.shape(helmPanel, {
      name: 'panels', pos: [x0 + i * pitch, 0], dur: D,
      size: [(u) => pw * (0.9 + 0.1 * ease.outBack(clamp01((u * D - on) / 0.2))) * stay(u * D) + 0.0001, (u) => ph * stay(u * D) + 0.0001],
      color: 'primary', color2: 'core', color3: 'accent', alpha: 1, glow: 0.5,
      p: {
        power: (u) => (calm ? (u * D < on ? 1 - 0.8 * clamp01((u * D - off) / 0.3) : 0.2 + 0.8 * clamp01((u * D - on) / 0.3)) : power(u * D)),
        sweep: (u) => (calm ? -1 : (u * D - on) / sd < 0 ? -1 : Math.min(1.001, (u * D - on) / sd) > 1 ? -1 : (u * D - on) / sd),
        line: (u) => clamp01((u * D - on - sd * 0.75) / ld) * (calm ? 1 : 1),
        bend: p.courseBend,
        wobble: (u) => (calm ? 0 : p.settle * Math.exp(-Math.max(0, u * D - on - sd) * 5) * (u * D > on + sd ? 1 : 0)),
      },
    });
  }

  // The console below the panels: it warms as each one comes back.
  const span = (n * pitch) / 2;
  const soft = fx.look.edge > 0.2;
  const warm = (u: number): number => clamp01((u * D - t0) / (n * p.rebootStagger + sd + 0.2));
  if (soft) {
    fx.shape(glow, {
      name: 'console', pos: [0, -ph - 0.35], size: [(u) => (span + 0.3) * stay(u * D), (u) => 0.7 * stay(u * D)],
      color: 'secondary', color2: 'accent', glow: 1, alpha: (u) => 0.85 * warm(u), p: { power: 1.4 },
    });
  } else {
    // Flat themes: a solid bar under the screens that lengthens as they come back, and shrinks away at the end.
    fx.shape(disc, {
      name: 'console', pos: [0, -ph - 0.3], size: [(u) => (span + 0.1) * warm(u) * stay(u * D) + 0.0001, (u) => 0.16 * Math.min(1, warm(u) * 8) * stay(u * D) + 0.0001],
      color: 'secondary', color2: 'accent', glow: 0.4, p: { radius: 0.9, hole: -1, bloom: 0.3 },
    });
  }

  // Sparks of light lifting off the screens as they come back.
  if (!calm && p.sparks >= 1) {
    fx.sprites({
      name: 'sparks', sprite: 'mote', at: t0, count: p.sparks * fx.intensity, emit: (n - 1) * p.rebootStagger + sd + 0.2, life: [0.4, 0.7],
      from: { shape: 'line', from: [x0 - pw * 0.8, ph * 0.6], to: [-x0 + pw * 0.8, ph * 0.6] }, dir: Math.PI / 2, spread: 0.5,
      speed: [0.6, 1.6], gravity: -0.8, drag: 1.5, size: [0.06, 0.1], sizeOver: keys([0, 0.4], [0.2, 1], [1, 0]),
      alphaOver: keys([0, 0], [0.15, 1], [1, 0]), color: ['accent', 'core', 'secondary'], glow: 1,
    });
  }

  fx.light({
    name: 'light', dur: D, color: 'primary', radius: 5,
    intensity: (u) => (calm ? 0.6 : 1) * (0.3 + 0.7 * clamp01((u * D - t0) / 0.6)) * stay(u * D),
  });
  fx.sound('sweep', { at: 0.1, volume: 0.35, pitch: 0.7 });
  fx.sound('sweep', { at: t0, volume: 0.5, pitch: 1.3 });
  fx.sound('pop', { at: t0 + (n - 1) * p.rebootStagger + sd + 0.1, volume: 0.4, pitch: 1.5 });
}

export default defineEffect({
  id: 'ambient.starship-interiors',
  title: 'Helm handover',
  category: 'ambient',
  use: 'A new pilot takes the helm of a ship: play it over the bridge consoles for the moment the panels go dark and reboot one after another.',
  find: {
    en: ['helm handover', 'bridge panels', 'console reboot', 'pilot takes over', 'screens reboot', 'starship bridge', 'boot sequence', 'control handover', 'system restart'],
    zh: ['接管舵位', '控制台重启', '舰桥面板', '飞船驾驶舱', '开机序列', '屏幕重启'],
  },
  events: ['ui.confirm', 'ui.ready'],
  timing: 'once',
  duration: D,
  extent: 3.6,
  extentMax: 6.4,
  needs: ['light'],
  source: 'starship-interiors/helm-handover',
  params: {
    sweepSpeed: { default: 1, min: 0.6, max: 2.5, about: 'How fast the bright bar crosses each screen as it reboots: 0.6 takes half a second, 2.5 a blink.' },
    rebootStagger: { default: 0.12, min: 0.04, max: 0.18, about: 'Seconds between one screen starting to reboot and the next: low is nearly at once, high is a slow ripple.' },
    panels: { default: 4, min: 2, max: 5, about: 'How many screens are in the row. Rounded to a whole number.' },
    panelWidth: { default: 0.75, min: 0.5, max: 1, about: 'Half-width of each screen in units; its height follows.' },
    panelGap: { default: 0.3, min: 0.1, max: 0.6, about: 'Space between neighbouring screens in units.' },
    blackout: { default: 0.2, min: 0, max: 0.4, about: 'Extra seconds every screen stays dark before the first one reboots; 0 reboots right after the last goes dark.' },
    courseBend: { default: 0.55, min: 0.1, max: 1, about: 'How steeply the course line climbs across each screen: low is nearly flat, high a hard climb.' },
    settle: { default: 1, min: 0, max: 2.5, about: 'How much the course line wobbles before it settles; 0 for a line that lands dead still.' },
    sparks: { default: 14, min: 0, max: 36, about: 'How many motes of light lift off the screens as they come back; 0 for none.' },
  },
  variants: {
    amber: {
      about: 'Warm amber screens with a white sweep, like an old freighter.',
      colors: { primary: '#ffb02e', secondary: '#9a4a0a', accent: '#ffe27a', core: '#fff6dc' },
    },
    cascade: {
      about: 'A fast cascade: many screens that wake almost together with a quick sweep and a steep course.',
      params: { panels: 5, rebootStagger: 0.05, sweepSpeed: 2, courseBend: 0.9, panelWidth: 0.55 },
    },
    slow: {
      about: 'A slow, cold handover: a long blackout, a slow sweep and a long ripple between screens.',
      colors: ['#6fb6ff', '#1b3a7a', '#bfe6ff', '#f4fbff'], params: { blackout: 0.4, sweepSpeed: 0.6, rebootStagger: 0.18 },
    },
    bare: {
      about: 'Only the screens: no console glow, no sparks and no light.',
      parts: { console: { off: true }, sparks: { off: true }, light: { off: true } },
    },
  },
  build(fx) {
    handover(fx, false);
  },
  reduced(fx) {
    handover(fx, true);
  },
});
