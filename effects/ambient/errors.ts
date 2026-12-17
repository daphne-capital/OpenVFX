import { defineEffect, fall, keys } from '../../core/index.ts';
import type { Role } from '../../core/index.ts';
import { glow } from '../../shapes/basic.ts';
import { caretBar, inputBox } from '../../shapes/ambient-input.ts';

const TAU = Math.PI * 2;
// Seconds the whole refusal lasts: the jolt, the flash fading and the field letting go.
const DURATION = 1;

export default defineEffect({
  id: 'ambient.errors',
  title: 'Errors, Warnings and Empty States',
  category: 'ambient',
  kind: 'jolt',
  objects: ['field', 'caret'],
  use: 'The player submits a form field that is empty or wrong. Play it on the field the moment the entry is refused: the box shakes side to side, its outline flashes red and it settles back where it began.',
  find: {
    en: ['input error', 'field shake', 'form error', 'invalid input', 'rejected entry', 'wrong password', 'empty field', 'validation error', 'jolt on submit', 'error shake'],
    zh: ['输入错误', '输入框抖动', '表单错误', '密码错误', '验证失败', '空输入', '错误提示'],
  },
  events: ['ui.error'],
  timing: 'once',
  duration: DURATION,
  // The field is 3 units wide with its glow, the jolt carries it 0.45 each way, and sparks fly out past the ends.
  extent: 2.7,
  // With the widest and tallest field, the longest jolt and the fastest sparks.
  extentMax: 5,
  params: {
    jolt: { default: 0.45, min: 0.1, max: 1.1, about: 'How far the field is thrown to each side at the first swing, in units.' },
    swings: { default: 3, min: 1, max: 6, about: 'How many times it shakes there and back before it settles. Rounded to a whole number.' },
    settle: { default: 0.6, min: 0.3, max: 0.85, about: 'Seconds the shaking takes to die away: short is a sharp rattle, long a slow wobble.' },
    width: { default: 3, min: 1.5, max: 4.6, about: 'Width of the field in units.' },
    height: { default: 0.8, min: 0.45, max: 1.5, about: 'Height of the field in units.' },
    rim: { default: 1, min: 0.6, max: 2.5, about: 'Thickness of the outline, as a share of the usual: 0.6 a hairline, 2.5 a heavy frame.' },
    rounding: { default: 0.2, min: 0, max: 0.45, about: 'Roundness of the corners in units; 0 for square corners.' },
    flash: { default: 1, min: 0.4, max: 1.6, about: 'How strongly and how long the outline flashes the warning colour; higher also thickens the flash band.' },
    sparks: { default: 8, min: 0, max: 24, about: 'Sparks knocked off the two ends of the field by the first swings; 0 for none.' },
  },
  variants: {
    rattle: {
      about: 'A fast, tight rattle: many short swings of the field, a crisp outline in red and amber and only a few sparks.',
      colors: ['#ff3b30', '#ffb020', '#fff0b0'], params: { jolt: 0.3, swings: 6, settle: 0.4, rim: 1.3, sparks: 3 },
    },
    slam: {
      about: 'A heavy rejection: one long, wide swing of a thick frame, a long red flash and a spray of sparks.',
      scale: 1.15, params: { jolt: 1, swings: 2, settle: 0.8, rim: 2, flash: 1.5, sparks: 18 }, intensity: 1.2,
    },
    warning: {
      about: 'A soft amber caution: a gentle wobble of a rounded field with a broad, warm glow and no sparks.',
      colors: ['#ffb02e', '#ff8a1f', '#fff1b8'], params: { jolt: 0.2, swings: 2, rounding: 0.4, flash: 1.3, sparks: 0 }, parts: { sparks: { off: true } },
    },
    compact: {
      about: 'A small single-line box for a tight form: narrow and short, with a quick shake and no caret.',
      scale: 0.9, params: { width: 2, height: 0.55, settle: 0.45, rim: 1.5, sparks: 4 }, parts: { caret: { off: true } },
    },
    scoreFlash: {
      about: 'A gold frame flashes once around the score box when the player earns points.',
      colors: ['#ffa400', '#ef7900', '#ffcf34'], speed: 1.4,
      params: { width: 3.4, height: 1.15, rounding: 0.12, rim: 1.15, jolt: 0.1, swings: 1, settle: 0.3, flash: 1.2, sparks: 0 },
      parts: { caret: { off: true }, field: { off: true }, sparks: { off: true }, flash: { brightness: 1.25 } },
    },
  },
  source: 'errors/jolt-on-submit',
  build(fx) {
    const flat = fx.look.solid > 0;
    const soft = fx.look.edge > 0.2;
    const pix = fx.look.theme.pixel > 0;
    const chunk = fx.look.chunk;
    const W = fx.p.width;
    const H = fx.p.height;
    const swings = Math.round(fx.p.swings);
    const settle = fx.p.settle;
    const flash = fx.p.flash;
    // The outline's thickness. Flat themes draw lines no thinner than a mark's chunk; pixel art no thinner than two art pixels.
    const rim = Math.max(0.07 * fx.p.rim * Math.sqrt(chunk), pix ? 0.11 : 0);
    const round = Math.min(fx.p.rounding, 0.48 * H);
    // The jolt: sideways, there and back `swings` times, dying away to exactly nothing at `settle` seconds and then
    // holding still at the spot it started from.
    const jolt = (u: number): number => {
      const t = (u * DURATION) / settle;
      if (t >= 1) return 0;
      return fx.p.jolt * Math.sin(TAU * swings * t) * (1 - t) ** 1.5;
    };
    const place = (x: number, y = 0) => (u: number): [number, number] => [x + jolt(u), y];
    // Unrecoloured, the quiet border is the theme's main colour; given colours it takes the second, so a game's list
    // shows the warning colour, the border and the flash's edge.
    const restRole: Role = fx.recoloured() ? 'secondary' : 'primary';
    // The quad is a little larger than the line so its glow has room.
    const room = 0.35;

    // A soft red glow behind the outline, where the theme has light.
    if (soft) {
      fx.shape(glow, {
        name: 'glow', pos: place(0), size: [W / 2 + 0.55, H / 2 + 0.55], color: 'bad', color2: 'secondary', glow: 0.8,
        alpha: keys([0, 0], [0.03, 0.28 * Math.min(1, flash)], [0.15 + 0.1 * flash, 0.2 * Math.min(1, flash)], [0.35 + 0.25 * flash, 0]), p: { power: 1.4 },
      });
    }

    // The field's own border, quiet in its second colour. It is the thing that moves; it ends by thinning away.
    fx.shape(inputBox, {
      name: 'field', pos: place(0), size: [W / 2 + room, H / 2 + room], color: restRole, color2: soft ? restRole : 'secondary', glow: 0.5,
      alpha: keys([0, 0], [0.03, 1], [0.78, 1], [0.88, 0]),
      p: { halfw: W / 2, halfh: H / 2, round, width: rim, bloom: 0.5 },
    });

    // The flash: the same border in the warning colour, a little heavier, there at the first knock and gone before the
    // field has settled, so the field ends in its own colour.
    fx.shape(inputBox, {
      name: 'flash', pos: place(0), size: [W / 2 + room, H / 2 + room], color: 'bad', color2: fx.recoloured() ? 'accent' : 'bad', glow: 1,
      alpha: keys([0, 0], [0.02, Math.min(1, flash)], [0.1 + 0.08 * flash, Math.min(1, flash)], [0.28 + 0.2 * flash, 0]),
      p: { halfw: W / 2, halfh: H / 2, round, width: rim * (1.25 + 0.3 * flash), bloom: 1 },
    });

    // The caret inside the empty box, blinking, riding along with the field and never moving off its place in it.
    const caretH = Math.max(0.28 * H, 0.16);
    fx.shape(caretBar, {
      name: 'caret', pos: place(-W / 2 + 0.35 + 0.1 * round), size: [0.3, caretH / 2 + 0.2], color: 'core', color2: 'accent', glow: 0.5,
      alpha: (u) => (u < 0.84 && Math.floor((u * DURATION) / 0.16) % 2 === 0 ? 1 : 0),
      p: { halfw: 0.05 * Math.sqrt(chunk), halfh: caretH / 2 },
    });

    // Knocked-off sparks from both ends of the field: the first swing throws them out sideways.
    const nSparks = (fx.p.sparks * fx.intensity) / 2;
    for (const side of [-1, 1]) {
      fx.sprites({
        name: 'sparks', sprite: 'spark', count: nSparks, emit: 0.14, life: [0.22, 0.45], from: { shape: 'box', w: 0.1, h: H * 0.7, at: [side * (W / 2), 0] },
        dir: side > 0 ? 0 : Math.PI, spread: 1.3, speed: [2, 5], drag: 3.5, gravity: 5,
        size: [0.05, 0.1], aspect: [2.5, 4], sizeOver: flat ? keys([0, 1], [0.7, 0.6], [0.701, 0]) : fall(0.2),
        color: ['bad', 'accent', 'core'], glow: 1,
      });
    }

    fx.light({ name: 'light', dur: 0.4, color: 'bad', intensity: fall(0, ), radius: 2.5 + W / 2 });
    fx.sound('hit', { pitch: 0.6, volume: 0.6 });
    fx.sound('pop', { at: 0.14, pitch: 0.5, volume: 0.3 });
  },
});
