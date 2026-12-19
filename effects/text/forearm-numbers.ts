import { defineEffect, ease, keys } from '../../core/index.ts';
import { glow } from '../../shapes/basic.ts';
import { markedArm } from '../../shapes/forearm-numbers.ts';

export default defineEffect({
  id: 'text.forearm-numbers', title: 'Faint glowing arm numbers', category: 'text',
  use: 'Place at the centre of an inner forearm to reveal a softly lit serial number, passing text for a specific code.',
  find: {
    en: ['faint glowing arm numbers', 'luminous digits under skin', 'number tattoo on forearm', 'wrist code lights up'],
    zh: ['手臂上微微发光的数字', '皮肤下的发光数字', '前臂数字纹身', '手腕上的编号亮起'],
  },
  events: ['checkpoint'], timing: 'once', duration: 2.6,
  extent: 3.05, extentMax: 3.25, center: [0.56, 0.19],
  kind: 'glyph', objects: ['arm'], needs: ['text'],
  params: {
    breadth: { default: 1, min: 0.85, max: 1.22, about: 'Thickness of the wrist and the palm relative to the length of the arm.' },
    cuff: { default: 0.19, min: 0.12, max: 0.28, about: 'Length of the turned sleeve as a fraction of the arm half length.' },
    tilt: { default: 0.33, min: -0.24, max: 0.75, about: 'Angle of the arm and its inscription in radians.' },
    height: { default: 0.72, min: 0.48, max: 0.86, about: 'Cap height of the numbers in units before fitting the wrist.' },
    spacing: { default: 0.57, min: 0.42, max: 0.72, about: 'Distance between the centres of neighbouring digits before fitting.' },
    bloom: { default: 1, min: 0.59, max: 1.24, about: 'Radius of light diffusing through skin in digit heights.' },
    sweep: { default: 0.57, min: 0.16, max: 0.93, about: 'Seconds from the first lit character to the last.' },
    hold: { default: 0.66, min: 0.38, max: 0.78, about: 'Fraction of each digit’s life spent lit before it fades.' },
  },
  variants: {
    bareMark: { about: 'Only the glowing tattoo appears, ready to lay on an existing character.', parts: { arm: { off: true } }, params: { tilt: 0, bloom: 1.14, spacing: 0.55 } },
    emberBrand: { about: 'A broad amber serial flares briefly on a raised russet arm.', colors: ['#f49059', '#723947', '#ffc765', '#ffedb6'], params: { tilt: 0.7, height: 0.67, breadth: 1.17, sweep: 0.23, hold: 0.44 } },
    coldInk: { about: 'A tight blue inscription slowly emerges near the edge of a long sleeve.', colors: ['#87c7ff', '#374580', '#45ffe3', '#cefffa'], params: { tilt: -0.16, sweep: 0.91, height: 0.5, spacing: 0.42, cuff: 0.27 }, speed: 0.8 },
  },
  build(fx) {
    const { breadth, cuff, tilt, height, spacing, bloom, sweep, hold } = fx.p as Record<
      'breadth' | 'cuff' | 'tilt' | 'height' | 'spacing' | 'bloom' | 'sweep' | 'hold', number>;
    const flat = fx.look.solid > 0;
    const k = 0.8 + 0.2 * Math.sqrt(fx.intensity);
    const angle = tilt + fx.rand.range(-0.034, 0.034);
    const cs = Math.cos(angle), sn = Math.sin(angle);
    const place = (x: number, y: number) => [k * (x * cs - y * sn), k * (x * sn + y * cs)] as const;
    const enter = keys([0, 0], [0.1, 1], [0.81, 1], [0.97, 0]);
    const frame = (u: number) => k * 3 * (flat ? ease.smooth(enter(u)) : 1);
    fx.shape(markedArm, {
      name: 'arm', dur: fx.duration, size: [frame, u => frame(u) * 0.42], pos: place(0.6, 0.012), rot: angle,
      color: 'secondary', color2: 'primary', color3: 'accent', glow: 0, alpha: flat ? 1 : enter,
      p: { breadth, cuff, curl: fx.rand.range(-0.045, 0.075), grain: fx.rand.range(0, 1) },
    });

    const chars = Array.from(fx.label.trim().replace(/^\+(?=\d)/, '') || '0247');
    const wide = chars.some(ch => ch.charCodeAt(0) > 255);
    const pitch = spacing * 0.65 + height * (wide ? 0.69 : 0.30);
    const fit = Math.min(1, 2.38 / (pitch * chars.length));
    const cap = Math.min(height, breadth * 0.79) * fit * (1 + 0.32 * (1 - fit)) * k;
    const delay = fx.reduced ? 0 : sweep;
    for (let i = 0; i < chars.length; ++i) {
      const s = chars.length === 1 ? 0.5 : i / (chars.length - 1);
      const x = (i - (chars.length - 1) * 0.5) * pitch * fit;
      const pos = place(x, -0.041 * x);
      const at = 0.26 + delay * s;
      const dur = 1.73 + (fx.reduced ? 0 : 0.17 * s) - delay * s;
      const lit = keys([0, 0], [0.14, 1], [hold, 1], [1, 0]);
      const warmth = fx.rand.range(0.76, 0.94);
      const light = keys([0, 0], [0.15, 1], [0.32, 0.46], [hold, 0.69], [1, 0]);
      const spread = (u: number) => cap * bloom * (flat ? lit(u) : 1);
      fx.shape(glow, {
        name: 'aura', at: at - 0.075, dur: dur + 0.105, pos, color: 'primary', color2: 'accent',
        size: [spread, u => spread(u) * 0.68], rot: angle, glow: flat ? 0 : 0.86,
        alpha: u => warmth * 0.87 * (fx.reduced ? lit(u) : light(u)), p: { power: 1.12 },
      });
      fx.text({
        name: 'digits', text: chars[i]!, pos, rot: angle - 0.041, at, dur,
        size: u => cap * (flat ? ease.smooth(lit(u)) : 1), color: flat ? 'core' : 'accent',
        alpha: flat ? 1 : u => warmth * lit(u),
      });
    }
    fx.sound('sparkle', { at: 0.25 + delay * 0.5, pitch: 0.84, volume: 0.19 });
  },
});
