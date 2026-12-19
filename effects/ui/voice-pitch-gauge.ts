import { defineEffect, TAU } from '../../core/index.ts';

export default defineEffect({
  id: 'ui.voice-pitch-gauge',
  title: 'Curved voice pitch gauge',
  category: 'ui',
  use: 'Place over a singer or in a karaoke HUD and set pitch from 0 (low) to 1 (high) to replace the sample melody.',
  find: {
    en: ['curved voice pitch gauge', 'vocal pitch meter', 'singing pitch tracker', 'karaoke tuner arc', 'microphone pitch dial', 'voice intonation indicator'],
    zh: ['弧形人声音高表', '歌唱音高指示器', '麦克风音准仪', '卡拉OK音高跟踪', '语调仪表盘'],
  },
  events: ['ui.target'],
  timing: 'reactive', duration: 3, release: 0.36,
  extent: 2.25, extentMax: 3,
  kind: 'hud', objects: [],
  params: {
    radius: { default: 1.9, min: 1.4, max: 2.45, about: 'Radius of the pitch scale in effect units.' },
    sweep: { default: 2.96, min: 2.4, max: 3.5, about: 'Angle from the lowest to highest pitch in radians.' },
    divisions: { default: 12, min: 8, max: 20, about: 'Number of pitch intervals along the arc.' },
    thickness: { default: 0.09, min: 0.055, max: 0.13, about: 'Width of the track as a fraction of its radius.' },
    cursor: { default: 0.105, min: 0.075, max: 0.145, about: 'Radius of the moving pitch bead relative to the dial.' },
    microphone: { default: 1, min: 0.75, max: 1.2, about: 'Size of the microphone symbol and its stand.' },
    waves: { default: 0.18, min: 0.08, max: 0.26, about: 'Height of the voice waveform on either side of the microphone.' },
    phrasing: { default: 1, min: 0.35, max: 1.25, about: 'Pitch excursion of the sample melody before live input arrives.' },
  },
  variants: {
    octave: { about: 'A fine two-register tuning scale with a small pointer and narrow track.', params: { divisions: 20, sweep: 3.48, cursor: 0.08, thickness: 0.06, waves: 0.1 } },
    solo: { about: 'A wide vocal waveform and large mic with a bold scale for the lead singer.', params: { microphone: 1.18, thickness: 0.125, waves: 0.26, divisions: 8, cursor: 0.14 }, hue: 65 },
    compact: { about: 'A short, quiet pitch arc without the waveform for a small overhead marker.', scale: 0.78, params: { sweep: 2.4, divisions: 8, phrasing: 0.55 }, parts: { voice: { off: true } } },
  },
  build(fx) {
    const { radius, sweep, divisions, thickness, cursor, microphone, waves, phrasing } = fx.p as Record<
      'radius' | 'sweep' | 'divisions' | 'thickness' | 'cursor' | 'microphone' | 'waves' | 'phrasing', number>;
    const r = radius * Math.sqrt(fx.intensity);
    const phase = fx.rand.range(0, TAU);
    const calm = fx.reduced;
    const close = { size: (e: number) => Math.max(0, 1 - e * 1.55) ** 2,
      alpha: (e: number) => Math.max(0, 1 - e * 1.45) };
    const pulse = (u: number) => 1 + (calm ? 0.015 : 0.09) * Math.sin(3 * TAU * u + phase);
    const stroke = { taper: () => 1, head: 1, alpha: 1 };
    const pitch = (u: number) => {
      const t = u * TAU;
      const melody = calm ? 0.06 * Math.sin(t + phase) :
        0.25 * Math.sin(t - 1.2) + 0.11 * Math.sin(3 * t + phase) + 0.024 * Math.sin(15 * t + phase);
      return Math.max(0, Math.min(1, fx.input('pitch', 0.5 + phrasing * melody)));
    };
    const point = (s: number, distance = 1): [number, number] => {
      const a = (s - 0.5) * sweep;
      return [r * distance * Math.sin(a), r * (distance * Math.cos(a) - 0.39)];
    };

    // A filled rail and an independent bead keep the reading clear even with a single colour.
    fx.ribbon({ ...stroke, name: 'track', path: s => point(s), segments: 54, width: u => r * thickness * pulse(u), color: 'secondary', close });
    fx.ribbon({ ...stroke, name: 'reading', path: s => point(s), segments: 54, head: pitch,
      width: r * thickness * 0.86, color: 'primary', glow: 0.32, close });
    const n = Math.round(divisions);
    for (let i = 0; i <= n; i++) {
      const major = i === 0 || i === n || i === Math.round(n / 2) || i === Math.round(n / 4) || i === n - Math.round(n / 4);
      fx.ribbon({ ...stroke, name: 'ticks', segments: 2, path: (s, u) => {
        const proximity = Math.max(0, 1 - Math.abs(pitch(u) - i / n) * n);
        return point(i / n, 0.895 - s * ((major ? 0.15 : 0.092) + 0.07 * proximity));
      }, width: r * (major ? 0.048 : 0.034), color: major ? 'accent' : 'secondary', close });
    }
    // Two rounded strokes make a bullseye with space for its centre even at the ends of the scale.
    for (const outer of [true, false]) {
      const size = r * cursor * (outer ? 1 : 0.52);
      fx.ribbon({ ...stroke, name: 'cursor', segments: 24, path: (s, u) => {
        const [x, y] = point(pitch(u));
        return [x, y + size * (2 * s - 1)];
      }, width: 2 * size, taper: s => 2 * Math.sqrt(s * (1 - s)),
      color: outer ? 'accent' : 'core', glow: outer ? 0 : 0.3, close });
    }

    // Capsule microphone, suspended in a U-shaped cradle above a short foot.
    const m = microphone * r;
    const mic = (x: number, y: number): [number, number] => [x * m, y * m - 0.22 * r];
    fx.ribbon({ ...stroke, name: 'mic', segments: 24, path: s => mic(0, (s - 0.5) * 0.43),
      taper: s => Math.sqrt(Math.max(0, 1 - Math.max(0, Math.abs(s - 0.5) * 4 - 1) ** 2)),
      width: u => m * 0.22 * pulse(u), color: 'primary', close });
    fx.ribbon({ ...stroke, name: 'stand', segments: 28, path: s => {
      const a = (s - 0.5) * Math.PI;
      return mic(0.19 * Math.sin(a), -0.09 - 0.19 * Math.cos(a));
    }, width: u => m * 0.048 * pulse(u), color: 'accent', close });
    fx.ribbon({ ...stroke, name: 'stand', segments: 2, path: s => mic(0, -0.28 - 0.12 * s), width: m * 0.052, color: 'accent', close });
    fx.ribbon({ ...stroke, name: 'stand', segments: 2, path: s => mic(0.27 * (s - 0.5), -0.4), width: m * 0.05, color: 'accent', close });
    for (let i = -1; i <= 1; i++) {
      fx.ribbon({ ...stroke, name: 'mic', segments: 2, path: s => mic((s - 0.5) * 0.118, 0.045 + i * 0.065),
        width: m * 0.026, color: 'secondary', close });
    }
    for (const sign of [-1, 1]) {
      for (let i = 0; i < 5; i++) {
        const x = sign * (0.2 * microphone + 0.09 + 0.074 * i);
        const offset = fx.rand.range(0, TAU);
        fx.ribbon({ ...stroke, name: 'voice', segments: 2, path: (s, u) => {
          const beat = calm ? 0.6 : 0.58 + 0.42 * Math.sin(TAU * u * 5 + offset + pitch(u) * 4);
          const h = waves * (0.28 + beat) * (1 - 0.15 * i);
          return [x * r, (-0.25 + (2 * s - 1) * h) * r];
        }, width: r * 0.043, color: i % 2 ? 'accent' : 'primary', close });
      }
    }
    fx.sound('tick', { volume: 0.24 });
  },
});
