import { defineEffect } from '../../core/index.ts';
import { stitchedLetter, stitchedLinen } from '../../shapes/stitched-glow.ts';

// Each number is one row of five needle positions, high bit on the left.
const sampler: Record<string, number[]> = {
  A: [14,17,17,31,17,17,17], B: [30,17,17,30,17,17,30], C: [15,16,16,16,16,16,15],
  D: [30,17,17,17,17,17,30], E: [31,16,16,30,16,16,31], F: [31,16,16,30,16,16,16],
  G: [14,17,16,23,17,17,14], H: [17,17,17,31,17,17,17], I: [14,4,4,4,4,4,14],
  J: [7,2,2,2,2,18,12], K: [17,18,20,24,20,18,17], L: [16,16,16,16,16,16,31],
  M: [17,27,21,21,17,17,17], N: [17,25,25,21,19,19,17], O: [14,17,17,17,17,17,14],
  P: [30,17,17,30,16,16,16], Q: [14,17,17,17,21,18,13], R: [30,17,17,30,20,18,17],
  S: [15,16,16,14,1,1,30], T: [31,4,4,4,4,4,4], U: [17,17,17,17,17,17,14],
  V: [17,17,17,17,17,10,4], W: [17,17,17,21,21,27,17], X: [17,17,10,4,10,17,17],
  Y: [17,17,10,4,4,4,4], Z: [31,1,2,4,8,16,31],
  '0': [14,17,19,21,25,17,14], '1': [4,12,4,4,4,4,14], '2': [14,17,1,2,4,8,31],
  '3': [30,1,1,14,1,1,30], '4': [2,6,10,18,31,2,2], '5': [31,16,16,30,1,1,30],
  '6': [14,16,16,30,17,17,14], '7': [31,1,2,4,8,8,8], '8': [14,17,17,14,17,17,14],
  '9': [14,17,17,15,1,1,14], '!': [4,4,4,4,4,0,4], '+': [0,4,4,31,4,4,0],
  '-': [0,0,0,31,0,0,0], ' ': [0,0,0,0,0,0,0],
};

function smooth(x: number) {
  const t = Math.min(1, Math.max(0, x));
  return t * t * (3 - 2 * t);
}

export default defineEffect({
  id: 'text.stitched-glow', title: 'Glowing stitched lettering', category: 'text',
  use: 'Center a glowing cloth badge over a reward, with up to eight letters or digits in cross stitch and longer messages in the game font.',
  find: {
    en: ['stitched cloth lettering glowing', 'glowing embroidered text', 'cross stitch letters', 'luminous thread badge'],
    zh: ['发光刺绣文字', '十字绣字母', '发亮的布贴', '发光缝线字'],
  },
  events: ['reward.big', 'ui.confirm', 'score.gain'], needs: ['text'], elemental: true,
  timing: 'once', duration: 2.4, extent: 3.15, extentMax: 4.05,
  kind: 'glyph', objects: ['fabric', 'hem'],
  params: {
    width: { default: 2.95, min: 2.2, max: 3.85, about: 'Half width of the embroidered patch.' },
    height: { default: 1.36, min: 1.12, max: 1.7, about: 'Half height of the patch and its lettering area.' },
    thread: { default: 0.17, min: 0.12, max: 0.22, about: 'Thickness of each strand in a cross.' },
    stitch: { default: 0.34, min: 0.25, max: 0.41, about: 'Reach of each diagonal stitch from the crossing.' },
    weave: { default: 19, min: 10, max: 28, about: 'Number of woven rows per half height.' },
    edging: { default: 5, min: 3, max: 8, about: 'Running stitches per unit of hem height.' },
    sweep: { default: 0.33, min: 0.12, max: 0.42, about: 'Fraction of the play for the light to cross the word.' },
    fade: { default: 0.26, min: 0.16, max: 0.49, about: 'Fraction of the play spent dimming the thread.' },
    radiance: { default: 0.72, min: 0.25, max: 1, about: 'Strength of light leaking through the weave.' },
  },
  variants: {
    fading: { about: 'Pale golden stitched letters flare together and slowly fade to rose.',
      colors: ['#ff9863', '#502153', '#ffd986', '#fffde1'], speed: 0.81, params: { sweep: 0.13, fade: 0.49, radiance: 1 } },
    denim: { about: 'Heavy ivory crosses shine on a tall indigo patch with coarse edging.',
      colors: ['#ffe5af', '#21449d', '#73caff', '#fffcec'], params: { height: 1.62, edging: 3, weave: 12, thread: 0.22, stitch: 0.38 } },
    silk: { about: 'Fine mint thread glimmers across a narrow silk label without a border seam.',
      colors: ['#66ffc1', '#145764', '#d9ff88'], parts: { hem: { off: true } }, params: { height: 1.13, weave: 27, thread: 0.13, sweep: 0.41 } },
  },
  build(fx) {
    const { width, height, thread, stitch, weave, edging, sweep, fade, radiance } = fx.p as Record<
      'width' | 'height' | 'thread' | 'stitch' | 'weave' | 'edging' | 'sweep' | 'fade' | 'radiance', number>;
    const seed = fx.rand.next() * 6;
    const message = fx.label.trim() || 'GLOW';
    const label = /^[+-]\d{1,3}$/.test(message) ? `XP${message}` : message;
    const letters = Array.from(label.toUpperCase());
    const sewn = letters.length <= 8 && letters.every(ch => sampler[ch]);
    const k = Math.sqrt(fx.intensity);
    const w = width * k, h = height * k;
    const flat = fx.look.solid > 0;
    const show = (u: number) => smooth(u / 0.11) * smooth(((flat ? 0.94 : 0.97) - u) / (flat ? 0.18 : 0.24));
    const fit = (u: number) => flat ? show(u) : 0.92 + 0.08 * show(u);
    const paper = { size: [(u: number) => w * fit(u), (u: number) => h * fit(u)] as const,
      alpha: flat ? 1 : show, p: { aspect: w / h, weave, count: edging, seed, shine: (u: number) => Math.sin(u * Math.PI) } };
    fx.shape(stitchedLinen, { ...paper, name: 'fabric', color: 'secondary', color2: 'primary', color3: 'accent' });
    fx.shape(stitchedLinen, { ...paper, name: 'hem', color: 'accent', color2: 'primary', p: { ...paper.p, hem: 1 } });

    const pitch = Math.min(w * 1.66 / (6 * letters.length - 1), h * 1.21 / 7);
    const travel = fx.reduced ? 0 : sweep;
    const start = 0.055;
    const light = (u: number) => smooth((u - start) / 0.13) * smooth((0.92 - u) / fade);
    if (sewn) {
      letters.forEach((ch, i) => {
        if (ch === ' ') return;
        const rows = sampler[ch]!;
        const x = (i - (letters.length - 1) / 2) * 6 * pitch;
        const at = start + travel * (i + 0.5) / letters.length;
        const shine = (u: number) => 0.27 + 0.72 * Math.exp(-(((u - at - 0.13) / 0.115) ** 2));
        const lit = (u: number) => smooth((u - at) / 0.105) * smooth((0.92 - u) / fade);
        const size = (u: number) => pitch * fit(u) * (flat ? Math.sqrt(lit(u)) : 1);
        const glyph = {
          pos: (u: number) => [x * fit(u), 0] as const,
          size: [(u: number) => size(u) * 3, (u: number) => size(u) * 4] as const,
          p: { a: rows[0]!, b: rows[1]!, c: rows[2]!, d: rows[3]!, e: rows[4]!, f: rows[5]!, g: rows[6]!,
            reach: stitch, thread, seed: seed + i, shine },
        };
        fx.shape(stitchedLetter, { ...glyph, name: 'aura', color: 'primary', color2: 'accent', glow: 1,
          alpha: flat ? 1 : u => lit(u) * radiance, p: { ...glyph.p, aura: 1 } });
        fx.shape(stitchedLetter, { ...glyph, name: 'letters', color: 'primary', color2: 'accent', color3: 'core',
          alpha: flat ? 1 : lit, glow: radiance * 0.55 });
      });
    } else {
      const cap = Math.min(h * 0.94, w * 1.42 / Math.max(1, letters.length));
      const fontSize = (u: number) => cap * fit(u) * (flat ? light(u) : 1);
      fx.text({ name: 'aura', text: label, color: 'accent', size: u => fontSize(u) * 1.06, alpha: flat ? 1 : u => light(u) * radiance });
      fx.text({ name: 'letters', text: label, color: 'primary', size: fontSize, alpha: flat ? 1 : light });
    }
    fx.sound('pop', { at: 0.16, volume: 0.38 });
  },
});
