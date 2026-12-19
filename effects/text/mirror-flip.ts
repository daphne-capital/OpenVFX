import { defineEffect, ease } from '../../core/index.ts';
import { mirrorOpen } from '../../shapes/mirror-open.ts';

const duration = 2.1;
const smooth = (t: number) => ease.smooth(Math.max(0, Math.min(1, t)));

export default defineEffect({
  id: 'text.mirror-flip', title: 'Backwards writing flips in a reflection', category: 'text',
  use: 'Place the waterline at a mirror puzzle as the backwards inscription turns to read OPEN.',
  find: {
    en: ['backwards writing reflection flips', 'mirror writing', 'reversed word turns readable', 'OPEN inscription', 'flipping letters in water'],
    zh: ['镜像文字翻转', '反写的字在倒影中翻正', '镜中谜题', '水面文字倒影', '开门提示'],
  },
  kind: 'glyph', objects: [], events: ['spell.cast'], timing: 'once', duration,
  extent: 2.55, extentMax: 3.35,
  params: {
    span: { default: 2.4, min: 1.75, max: 3.2, about: 'Half-width of the turning inscription and its margin.' },
    height: { default: 1, min: 0.7, max: 1.34, about: 'Height of the lettering above the mirror line.' },
    weight: { default: 0.112, min: 0.076, max: 0.144, about: 'Radius of each pen stroke relative to letter height.' },
    turn: { default: 0.45, min: 0.32, max: 0.58, about: 'Fraction of the play when the writing turns edge-on.' },
    depth: { default: 0.67, min: 0.36, max: 0.96, about: 'Vertical scale of the reflected letters.' },
    ripple: { default: 0.067, min: 0.012, max: 0.14, about: 'Horizontal displacement of ink in the reflected word.' },
    streaks: { default: 5, min: 2, max: 9, about: 'Number of separate glints skimming the mirror line.' },
  },
  variants: {
    stillGlass: { about: 'Tall fine letters turn slowly over a nearly perfect silver reflection.',
      colors: ['#92e7ff', '#4c78c7', '#e0fbff'], speed: 0.76, params: { height: 1.25, weight: 0.082, depth: 0.95, ripple: 0.013, streaks: 2 } },
    moltenSeal: { about: 'A heavy brass seal snaps open above a short choppy gold reflection.',
      colors: ['#ffb237', '#bd3422', '#fff29b'], speed: 1.25, params: { weight: 0.14, turn: 0.33, ripple: 0.13, depth: 0.43, streaks: 9 } },
    narrowDoor: { about: 'A narrow violet inscription stays reversed until the last moment.',
      colors: ['#cda1fc', '#803bd4', '#ff85bf'], params: { span: 1.76, height: 1.3, turn: 0.57, streaks: 3 } },
  },
  build(fx) {
    const { span, height, weight, turn, depth, ripple, streaks } = fx.p as Record<
      'span' | 'height' | 'weight' | 'turn' | 'depth' | 'ripple' | 'streaks', number>;
    const calm = fx.reduced;
    const k = Math.sqrt(fx.intensity);
    const phase = fx.rand.range(0, Math.PI * 2);
    const envelope = (u: number) => smooth(u / 0.135) * smooth((0.975 - u) / 0.21);
    const angle = (u: number) => Math.PI * smooth(0.5 + (u - turn) / 0.4);
    const face = (u: number) => calm ? (u < turn ? -1 : 1) : -Math.cos(angle(u));
    const shine = (u: number) => calm ? -1.5 : 2.4 * smooth((u - turn + 0.025) / 0.29) - 1.2;
    for (const reflected of [true, false]) {
      const h = height * k * (reflected ? depth : 1);
      const y = (reflected ? -1 : 1) * (h * 0.8 + 0.075 * k);
      // The reflection catches up to the inscription just after the turn.
      const lag = reflected && !calm ? 0.041 : 0;
      const open = envelope;
      fx.shape(mirrorOpen, {
        name: reflected ? 'reflection' : 'writing', dur: duration,
        pos: u => [0, y * open(u)], size: [u => k * span * open(u), u => h * open(u)],
        color: reflected ? 'secondary' : 'primary', color2: reflected ? 'primary' : 'accent', color3: 'core',
        glow: reflected ? 0.08 : 0.22,
        alpha: fx.look.solid > 0 ? 1 : u => open(u) * (reflected ? 0.72 : 1),
        p: {
          face: u => face(u - lag), depth: u => calm ? 0 : Math.sin(angle(u - lag)), weight,
          reflection: reflected ? 1 : 0, wave: ripple, phase: u => phase + (calm ? 0 : 9 * u), shine,
        },
      });
    }
    fx.ribbon({ name: 'waterline', dur: duration, alpha: envelope, color: ['secondary', 'accent', 'core', 'accent', 'secondary'],
      path: (s, u) => [(s - 0.5) * 1.94 * k * span * envelope(u), 0], segments: 32,
      taper: s => Math.sin(Math.PI * s) ** 0.65, width: u => k * envelope(u) * (0.044 + weight * (0.52 + (calm ? 0 : 0.55 * Math.sin(angle(u))))), glow: 0.24 });
    const count = Math.round(streaks);
    for (let i = 0; i < count; i++) {
      const x = (i + fx.rand.range(0.25, 0.75)) / count - 0.5;
      const offset = fx.rand.range(0.04, 0.15);
      const start = fx.rand.range(0, Math.PI * 2);
      const length = fx.rand.range(0.08, 0.19);
      const pulse = (u: number) => 0.7 + 0.3 * Math.cos(start + (calm ? 0 : 13 * u));
      fx.ribbon({ name: 'glints', dur: duration, alpha: envelope, segments: 8, color: ['accent', 'core', 'primary'], glow: 0.5,
        path: (s, u) => [k * span * envelope(u) * (1.68 * x + (s - 0.5) * length * pulse(u)), -offset * k * envelope(u)],
        width: u => k * weight * 0.47 * pulse(u) * envelope(u), taper: s => Math.sin(Math.PI * s) });
    }
    fx.sound('chime', { at: duration * (turn + 0.13), volume: 0.62 });
  },
});
