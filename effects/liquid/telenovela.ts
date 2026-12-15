import { defineEffect, ease } from '../../core/index.ts';
import { glow } from '../../shapes/basic.ts';
import { lensEye, lensFrame, lensRays } from '../../shapes/liquid-telenovela.ts';

/**
 * Seconds in all. The longest run (three lunges at their slowest, the longest rest, the longest linger and the frame closing)
 * ends by 2.3 s; the shorter ones leave the rest empty.
 */
const DURATION = 2.4;
/** Seconds before the first lunge. */
const START = 0.15;
/** Seconds the frame takes to shut at the end. */
const SHUT = 0.25;
/** The wide frame's half-width in units at its default size, and its shape: sixteen by nine. */
const WIDE = 4.2;
const SHAPE = 9 / 16;
/** How far past its stop a lunge goes before settling back, shaping ease.outBack down. */
const settle = (x: number): number => ease.outBack(Math.min(1, Math.max(0, x)));

export default defineEffect({
  id: 'liquid.telenovela',
  title: 'Three-lens lunge',
  category: 'liquid',
  use: 'A melodramatic reveal: the picture lunges in on a character in three pushes, wide, waist, bust, and lands on a single trembling eye. Play it at the character\'s face for a shock, a threat or a secret revealed.',
  find: {
    en: ['crash zoom', 'telenovela zoom', 'dramatic zoom', 'soap opera zoom', 'triple zoom', 'camera lunge', 'eye close-up', 'shock reveal', 'dramatic reveal', 'push in'],
    zh: ['电视剧推镜', '戏剧性变焦', '三连推', '眼睛特写', '震惊', '肥皂剧'],
  },
  events: ['enemy.alert', 'death.boss'],
  timing: 'once',
  duration: DURATION,
  extent: 5.1,
  center: [0, 0],
  extentMax: 7,
  params: {
    punches: { default: 3, min: 1, max: 3, about: 'Lunges the frame makes before it lands on the eye: 1 goes straight in, 3 stops at the waist and the bust on the way. Rounded to a whole number.' },
    stop: { default: 1, min: 0.5, max: 1.7, about: 'Half the width of the last frame round the eye, in units.' },
    lunge: { default: 0.1, min: 0.05, max: 0.2, about: 'Seconds each lunge takes: 0.05 a snap, 0.2 a slow push.' },
    rest: { default: 0.28, min: 0.12, max: 0.35, about: 'Seconds the frame holds still between one lunge and the next.' },
    linger: { default: 0.5, min: 0.2, max: 0.6, about: 'Seconds the frame stays on the eye before it shuts.' },
    tremble: { default: 0.5, min: 0, max: 1, about: 'How hard the eye and its frame tremble when the lunges stop; 0 holds still.' },
    frame: { default: 1, min: 0.7, max: 1.3, about: 'Size of the wide frame the lunges start from.' },
    lines: { default: 24, min: 8, max: 48, about: 'Speed lines rushing in on each lunge. Rounded to a whole number.' },
    band: { default: 0.5, min: 0.2, max: 1, about: 'Width of the dark border round the frame, in units.' },
    dim: { default: 0.7, min: 0.3, max: 1, about: 'How dark the border is in glowing styles.' },
    glare: { default: 1, min: 0, max: 1.5, about: 'Strength of the glow that blooms round the frame each time a lunge lands in glowing styles; 0 for none.' },
    iris: { default: 0.6, min: 0.4, max: 0.85, about: 'Size of the iris in the eye, as a share of the eye\'s height.' },
  },
  variants: {
    noir: {
      about: 'Black and white film: two cold lunges, no trembling and a hard monochrome frame.',
      colors: ['#f2f2f2', '#1a1a1a', '#9a9a9a', '#ffffff'], params: { punches: 2, tremble: 0, rest: 0.35, dim: 1 },
    },
    rose: {
      about: 'A rose-pink melodrama: a heavy slow push, a wide trembling eye and a big glare.',
      colors: ['#ff2d6f', '#5a0a2a', '#ffc2d4', '#fff0f5'], params: { lunge: 0.18, stop: 1.2, tremble: 1, glare: 1.5, linger: 0.6 },
    },
    rapid: {
      about: 'A frantic crash zoom: a snap in with a flurry of speed lines and no pause.',
      params: { lunge: 0.05, rest: 0.12, lines: 48, linger: 0.3, glare: 0.4 },
    },
    gold: {
      about: 'A golden prestige reveal: a single slow lunge onto a calm eye in a thick frame.',
      colors: ['#ffc93c', '#4a2c00', '#ffe9a0', '#fff7d6'], params: { punches: 1, lunge: 0.2, band: 0.9, tremble: 0.15, lines: 12 },
    },
  },
  build(fx) {
    const P = Math.round(fx.p.punches);
    const lunge = fx.p.lunge;
    const rest = fx.p.rest;
    const tremble = fx.p.tremble;
    const soft = fx.look.edge > 0.2;
    const W0 = WIDE * fx.p.frame;
    const H0 = W0 * SHAPE;
    const We = fx.p.stop;
    const He = We * 0.5;
    const band = fx.p.band;
    const quadW = W0 + band + 0.4;
    const quadH = H0 + band + 0.4;
    // The window after stop s: the wide frame at 0 and the eye's frame at P, each stop a steady share of the way between.
    const win = (s: number): { w: number; h: number } => ({
      w: W0 * Math.pow(We / W0, s / P),
      h: H0 * Math.pow(He / H0, s / P),
    });
    const startOf = (s: number): number => START + (s - 1) * (lunge + rest);
    const lastEnd = startOf(P) + lunge;
    const shutAt = lastEnd + fx.p.linger;

    /** The window at second t: where the lunges have taken it, with the closing at the end. */
    const at = (t: number): { w: number; h: number; shut: number; into: number } => {
      let s = 0;
      for (let i = 1; i <= P; i++) if (t >= startOf(i)) s = i;
      let w = win(0).w;
      let h = win(0).h;
      if (s > 0) {
        const x = settle((t - startOf(s)) / lunge);
        const a = win(s - 1);
        const b = win(s);
        w = a.w + (b.w - a.w) * x;
        h = a.h + (b.h - a.h) * x;
      }
      const shut = t > shutAt ? Math.max(0, 1 - ease.in((t - shutAt) / SHUT)) : 1;
      const into = Math.min(1, t / 0.12);
      return { w: w * shut, h: h * shut, shut, into };
    };
    // How a trembling eye and frame shake once the lunges have stopped.
    const shake = (t: number, k: number): [number, number] => {
      const on = t > lastEnd ? Math.min(1, (t - lastEnd) / 0.15) : 0;
      const m = tremble * on * k;
      return [m * Math.sin(t * 61), m * Math.sin(t * 83 + 1.3)];
    };
    const sec = (u: number): number => u * DURATION;

    // The glow that blooms round the frame as each lunge lands.
    if (soft) {
      fx.shape(glow, {
        name: 'glare', size: [quadW, quadH], color: 'primary', color2: 'core', glow: 1,
        alpha: (u) => {
          const t = sec(u);
          let g = 0;
          for (let i = 1; i <= P; i++) {
            const dt = t - (startOf(i) + lunge);
            if (dt >= 0) g = Math.max(g, Math.exp(-dt * 7));
          }
          return 0.45 * fx.p.glare * g * at(t).shut;
        },
        p: { radius: 1, power: 2.2 },
      });
    }

    // Lines rushing in on each lunge.
    fx.shape(lensRays, {
      name: 'lines', size: [quadW, quadH], color: 'primary', color2: 'core',
      alpha: (u) => {
        const t = sec(u);
        for (let i = 1; i <= P; i++) {
          const s = startOf(i);
          if (t >= s && t < s + lunge + 0.12) return 1 - ease.in(Math.max(0, (t - s - lunge * 0.6) / (lunge * 0.4 + 0.12)));
        }
        return 0;
      },
      p: {
        w: (u) => at(sec(u)).w, h: (u) => at(sec(u)).h, band: (u) => band * at(sec(u)).shut, count: Math.round(fx.p.lines),
        width: soft ? 0.09 : 0.2, len: 0.5,
        push: (u) => {
          const t = sec(u);
          for (let i = 1; i <= P; i++) {
            const s = startOf(i);
            if (t >= s && t < s + lunge + 0.12) return ease.out(Math.min(1, (t - s) / (lunge + 0.1)));
          }
          return 0;
        },
      },
    });

    // The frame: brackets, hairline and the dark border, lunging in.
    fx.shape(lensFrame, {
      name: 'frame', size: [(u) => at(sec(u)).w + band + 0.4, (u) => at(sec(u)).h + band + 0.4], alpha: (u) => at(sec(u)).shut, pos: (u) => shake(sec(u), 0.03), color: 'accent', color2: 'core', color3: 'secondary', glow: 0.6,
      p: {
        w: (u) => at(sec(u)).w, h: (u) => at(sec(u)).h, round: 0.12,
        line: (u) => 0.06 * at(sec(u)).shut, tick: (u) => 0.35 + 0.4 * at(sec(u)).w * 0.3, band: (u) => band * at(sec(u)).shut * at(sec(u)).into,
        dim: fx.p.dim,
        flash: (u) => {
          const t = sec(u);
          let g = 0;
          for (let i = 1; i <= P; i++) {
            const dt = t - (startOf(i) + lunge);
            if (dt >= 0) g = Math.max(g, Math.exp(-dt * 9));
          }
          return g;
        },
      },
    });

    // The eye the last lunge lands on: it opens as the frame arrives and trembles.
    const eyeW = We * 0.85;
    const eyeH = We * 0.34;
    const opens = (t: number): number => {
      const x = (t - (lastEnd - lunge * 0.3)) / 0.2;
      return x <= 0 ? 0 : ease.outCubic(Math.min(1, x)) * at(t).shut;
    };
    fx.shape(lensEye, {
      name: 'eye', size: [eyeW + 0.2, eyeH + 0.2], alpha: (u) => at(sec(u)).shut, pos: (u) => shake(sec(u), 0.06), color: 'primary', color2: 'accent', color3: 'core', glow: 0.7,
      p: {
        w: eyeW, h: eyeH, open: (u) => opens(sec(u)), iris: fx.p.iris,
        look: (u) => 0.25 * Math.sin(sec(u) * 47) * tremble, lid: 0.045 + 0.03 * We, pupil: (u) => 0.42 + 0.08 * tremble * Math.sin(sec(u) * 29),
      },
    });

    // The camera lunging: a push in on every landing, a last shudder on the eye, and a rush of air for each push.
    for (let i = 1; i <= P; i++) {
      fx.sound('whoosh', { at: startOf(i), volume: 0.45, pitch: 1.3 - 0.1 * i });
      fx.feel({ at: startOf(i) + lunge, zoom: i === P ? 0.07 : 0.04 });
    }
    fx.sound('hit', { at: lastEnd, volume: 0.6, pitch: 0.6 });
    fx.feel({ at: lastEnd, shake: 0.1 * tremble, hitstop: 40 });
  },
});
