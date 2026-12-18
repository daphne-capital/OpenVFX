import { defineEffect } from '../../core/index.ts';

type Builder = Parameters<typeof defineEffect>[0]['build'];

// Each disc travels in its own lane. Its painted sector turns in the plane
// of the face, while the front edge stays down against the sliding surface.
function makeBuild(calm: boolean): Builder {
  return function build(fx) {
    const { count, radius, travel, spin, tilt, spacing, streak, rim } = fx.p as Record<
      'count' | 'radius' | 'travel' | 'spin' | 'tilt' | 'spacing' | 'streak' | 'rim', number>;
    const n = Math.round(count);
    const k = Math.sqrt(fx.intensity);
    const run = travel * (calm ? 0.3 : 1) * k;
    for (let i = 0; i < n; i++) {
      const lane = i - (n - 1) / 2;
      const phase = fx.rand.range(0, 1) * 2 * Math.PI;
      const drift = (fx.rand.range(0, 1) - 0.5) * 0.18;
      const lead = 0.32 - Math.abs(lane) * 0.57 + drift;
      const turns = spin * (i % 2 ? -1 : 1) * (calm ? 0.1 : 1) * (0.9 + 0.2 * fx.rand.range(0, 1));
      const r = radius * k * (1 - 0.08 * Math.abs(lane));
      const timing = { at: 0.05 * Math.abs(lane) + i * 0.025, dur: 1.14, space: 'ground' as const };
      const slide = (u: number) => u * (1.65 - 0.65 * u);
      const x = (u: number) => (slide(u) - 0.55) * run + lead * k;
      const y = (u: number) => -lane * spacing * k * (0.84 + 0.26 * slide(u));
      const size = (u: number) => {
        const f = Math.max(0, Math.min(1, u / 0.115, (0.98 - u) / 0.24));
        return r * f * f * (3 - 2 * f);
      };
      const angle = (u: number) => phase + turns * 2 * Math.PI * u * (1.32 - 0.32 * u);
      const round = (s: number) => Math.sqrt(Math.max(0, 4 * s * (1 - s)));

      // Trace both edges back to their earlier positions, tapering as drag slows the glide.
      for (const side of [-1, 1]) {
        fx.ribbon({ ...timing, segments: 8, name: 'skids', color: side < 0 ? 'accent' : 'primary',
          path: (s, u) => {
            const t = Math.max(0, u - (1 - s) * streak * (side < 0 ? 1 : 0.75));
            return [x(t) - 0.58 * size(u), y(t) + size(u) * (side * tilt * 0.54 - rim)];
          },
          width: u => size(u) * 0.21 * (1 - u * u) * (calm ? 0.45 : 1), taper: s => Math.sqrt(s), glow: 0.28,
        });
      }
      fx.ribbon({ ...timing, segments: 24, name: 'edge', color: 'secondary',
        path: (s, u) => [x(u) + (2 * s - 1) * size(u), y(u) - size(u) * rim * 0.5],
        width: u => size(u) * (2 * tilt + rim), taper: round, glow: 0,
      });
      fx.ribbon({ ...timing, segments: 24, name: 'face', color: 'primary',
        path: (s, u) => [x(u) + (2 * s - 1) * size(u), y(u)],
        width: u => 2 * tilt * size(u), taper: round, glow: 0.06,
      });
      for (const short of [false, true]) {
        fx.ribbon({ ...timing, segments: short ? 6 : 12, name: 'stripes', color: short ? 'core' : 'accent',
          path: (s, u) => {
            const a = angle(u) + (short ? Math.PI + 0.85 * s : 2.35 * s);
            const d = size(u) * (short ? 0.69 : 0.61);
            return [x(u) + Math.cos(a) * d, y(u) + Math.sin(a) * d * tilt];
          },
          width: u => size(u) * tilt * (short ? 0.41 : 0.68), taper: s => 0.48 + 0.52 * s, glow: 0.1,
        });
      }
      fx.ribbon({ ...timing, segments: 12, name: 'hub', color: 'secondary',
        path: (s, u) => [x(u) + (2 * s - 1) * size(u) * 0.31, y(u)],
        width: u => 0.62 * size(u) * tilt, taper: round, glow: 0,
      });
      fx.ribbon({ ...timing, segments: 12, name: 'hub', color: 'core',
        path: (s, u) => [x(u) + (2 * s - 1) * size(u) * 0.16, y(u)],
        width: u => 0.32 * size(u) * tilt, taper: round, glow: 0.22,
      });
    }
    fx.sound('hit', { volume: 0.28 });
  };
}

export default defineEffect({
  id: 'projectile.sliding-spinning-discs',
  title: 'Sliding spinning discs',
  category: 'projectile',
  use: 'Place at the middle of a slide to send flat spinning discs skimming forward in a shallow fan.',
  find: {
    en: ['sliding spinning flat discs', 'pucks gliding across the floor', 'rotating disks', 'shuffleboard slide', 'skimming discs'],
    zh: ['滑动旋转的扁平圆盘', '冰球滑行', '旋转飞盘', '圆盘贴地滑动'],
  },
  events: ['projectile.fire'],
  timing: 'once', duration: 1.32, extent: 2.75, extentMax: 3.7,
  kind: 'sweep', objects: [],
  params: {
    count: { default: 3, min: 2, max: 4, about: 'Number of discs sliding in parallel lanes.' },
    radius: { default: 0.61, min: 0.42, max: 0.74, about: 'Radius of the leading disc.' },
    travel: { default: 3.65, min: 2.2, max: 4.65, about: 'Distance the discs skim before stopping.' },
    spin: { default: 2.1, min: 0.55, max: 3.4, about: 'Turns the painted stripes make during the slide.' },
    tilt: { default: 0.51, min: 0.36, max: 0.69, about: 'Apparent depth of each flat circular face.' },
    spacing: { default: 0.93, min: 0.8, max: 1.3, about: 'Gap between the centers of adjacent lanes.' },
    streak: { default: 0.24, min: 0.1, max: 0.39, about: 'Fraction of the slide traced by the longer skid.' },
    rim: { default: 0.18, min: 0.1, max: 0.32, about: 'Thickness of the front lip relative to disc radius.' },
  },
  variants: {
    shuffleboard: { about: 'Two broad, heavy pucks slide slowly and barely turn.', speed: 0.76, params: { count: 2, radius: 0.74, rim: 0.3, spin: 0.65, spacing: 1.15 } },
    rush: { about: 'Four small discs race ahead with long twin skids.', speed: 1.28, params: { count: 4, radius: 0.48, spin: 2.9, travel: 4.5, streak: 0.39 } },
    lowSkim: { about: 'Thin discs seen from low down spread apart over a short slide.', params: { tilt: 0.36, rim: 0.1, travel: 2.3, spacing: 1.28 }, parts: { hub: { off: true } } },
  },
  build: makeBuild(false),
  reduced: makeBuild(true),
});
