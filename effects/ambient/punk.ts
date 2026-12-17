import { clamp01, defineEffect, ease, TAU } from '../../core/index.ts';
import type { Role } from '../../core/index.ts';
import { scrap } from '../../shapes/ambient-scrap.ts';

type Param = 'letters' | 'size' | 'pace' | 'tilt' | 'drop' | 'flutter' | 'curl' | 'glue' | 'tear' | 'confetti';

/** The whole play, in seconds: the last letter lands by about 1.7 s, the sheet is peeled away from 1.95 s. */
const TOTAL = 2.5;
/** How long one scrap takes to flutter down. */
const FLIGHT = 0.38;
/** When the peeling starts, and how long each scrap takes to go. */
const PEEL = 1.95;
const GONE = 0.33;
/** What the scraps spell when the game gives no text. */
const WORD = 'PUNKROCK';

/** The paper of each scrap in turn, and the colour of its underside. */
const PAPERS: readonly (readonly [Role, Role])[] = [
  ['primary', 'secondary'], ['accent', 'secondary'], ['secondary', 'primary'], ['accent', 'primary'],
];

export default defineEffect({
  id: 'ambient.punk',
  title: 'Cut-and-paste lettering',
  category: 'ambient',
  kind: 'glyph',
  objects: ['sheet'],
  use: 'A ransom-note headline assembles itself: letters cut from mismatched paper flutter down one by one and are glued in a row. Play it where a title or a word should appear; pass the word as the text.',
  find: {
    en: ['punk', 'zine', 'ransom note', 'cut-out letters', 'collage', 'paste up', 'glue', 'scrap paper', 'cut and paste', 'headline'],
    zh: ['朋克', '拼贴', '剪贴字', '勒索信', '纸片', '胶水', '手工杂志'],
  },
  events: ['level.start', 'achievement', 'checkpoint'],
  timing: 'once',
  duration: TOTAL,
  extent: 2.6,
  // Seven large scraps in a row, falling from the greatest height.
  extentMax: 6,
  needs: ['text'],
  source: 'punk/scrap-alphabet-assembly',
  params: {
    letters: { default: 4, min: 3, max: 7, about: 'How many letters are pasted down: the first of the text, or of PUNKROCK when the game gives none. Rounded to a whole number.' },
    size: { default: 1, min: 0.6, max: 1.6, about: 'Size of the scraps and their letters.' },
    pace: { default: 0.17, min: 0.08, max: 0.2, about: 'Seconds between one scrap starting to fall and the next: low is a rattle of letters, high a patient pasting.' },
    tilt: { default: 0.18, min: 0, max: 0.5, about: 'How crookedly each scrap is pasted, in radians; 0 sets them dead straight.' },
    drop: { default: 1.2, min: 0.5, max: 2.5, about: 'How high above the sheet the scraps start, in units.' },
    flutter: { default: 1, min: 0, max: 1.6, about: 'How much each scrap sways and turns as it falls; 0 drops them straight.' },
    curl: { default: 0.6, min: 0, max: 1, about: 'How far a corner of each scrap curls up as it lands, before the glue flattens it; 0 for none.' },
    glue: { default: 0.7, min: 0, max: 1.2, about: 'The dab of glue that spreads past each scrap\'s corner as it lands; 0 for none.' },
    tear: { default: 0.5, min: 0, max: 1, about: 'How ragged the torn edges are; 0 is a clean cut.' },
    confetti: { default: 12, min: 0, max: 30, about: 'Little bits of paper flicked off as the scraps land; 0 for none.' },
  },
  variants: {
    xerox: {
      about: 'A photocopied flyer: stiff straight scraps with clean edges, no curl and a tight, rattling rhythm.',
      colors: ['#f2f2f2', '#6d6d6d', '#222222', '#ffffff'], params: { tilt: 0.05, tear: 0, curl: 0, pace: 0.1, glue: 0.3 },
    },
    riot: {
      about: 'A riot of colour: huge crooked scraps in acid pink, yellow and green, thrown down from high above.',
      colors: ['#ff2d95', '#b4ff1a', '#ffe600', '#ffffff'], params: { size: 1.4, tilt: 0.45, drop: 2.2, flutter: 1.5, confetti: 26 },
    },
    tiny: {
      about: 'A small, quick headline: little tidy scraps that pop into place with almost no flutter.',
      scale: 0.65, speed: 1.3, params: { flutter: 0.2, drop: 0.6, confetti: 4, glue: 0.3 },
    },
    glued: {
      about: 'A messy glue job: fat shiny dabs of glue and curling corners, with no loose paper bits.',
      params: { glue: 1.2, curl: 1, tear: 0.8 }, parts: { confetti: { off: true } },
    },
    slow: {
      about: 'A careful, patient assembly: scraps drift down slowly and are pasted one at a time.',
      speed: 0.6, params: { pace: 0.2, flutter: 1.4 },
    },
    greenBadge: {
      about: 'A green badge where dark ink letters stamp into place one by one without cutout scraps or confetti.',
      colors: ['#22dd55', '#157a35', '#86f7a4', '#22dd55'],
      params: { drop: 0.5, flutter: 0, tilt: 0, pace: 0.14, tear: 0, curl: 0, glue: 0, confetti: 0 },
      parts: {
        sheet: { stretch: [1.08, 1.2] },
        letters: { offset: [0, 0.05] },
        scraps: { off: true },
        confetti: { off: true },
      },
    },
    glowingBanners: {
      about: 'A row of glowing cut paper banners fluttering along a bright hanging line without lettering.',
      colors: ['#ff2d7a', '#18e0cf', '#ffaa14', '#fff2b2'],
      glow: 2,
      speed: 0.85,
      params: { letters: 6, size: 0.88, pace: 0.11, tilt: 0.1, drop: 0.55, flutter: 0.7, curl: 0.45, glue: 0, tear: 1, confetti: 24 },
      parts: {
        sheet: { stretch: [0.92, 0.05], offset: [0, 0.64], blend: 'add', colors: ['#fff0b2', '#ffaa22', '#ffe066'] },
        scraps: { stretch: [0.76, 1.25], brightness: 1.2, saturation: 1.2 },
        letters: { off: true },
        confetti: { blend: 'add', size: 1.6, colors: ['#ffe670', '#ff5599', '#66ffee'] },
      },
    },
  },
  build(fx) {
    const flat = fx.look.solid > 0;
    const N = Math.round(fx.p.letters);
    const S = fx.p.size;
    const gap = Math.min(fx.p.pace, 1.1 / (N - 1));
    const typed = Array.from((fx.label || '').replace(/\s+/g, ''));
    const word = typed.length > 0 ? typed : Array.from(WORD);
    const pitch = 1.0 * S;
    const x0 = -((N - 1) * pitch) / 2;
    const half = 0.5 * S;

    // The sheet the letters are pasted on: a plain board with a rough edge that opens as the first scrap lands.
    const sw = (N - 1) * pitch * 0.5 + 0.75 * S;
    const sh = 0.8 * S;
    const sheetOpen = (full: number) => (u: number): number => {
      const t = u * TOTAL;
      const grow = ease.outCubic(clamp01(t / 0.22));
      const peel = 1 - ease.in(clamp01((t - PEEL) / 0.45));
      return full * grow * peel;
    };
    fx.shape(scrap, {
      name: 'sheet', dur: TOTAL, size: [sheetOpen(sw), sheetOpen(sh)], pos: [0, 0], color: 'core', color2: 'secondary', color3: 'accent',
      glow: 0, rot: -0.02, p: { w: 0.9, h: 0.88, tear: 0.35, curl: 0, glue: 0, stripe: 0 },
    });

    for (let k = 0; k < N; k += 1) {
      const a = 0.12 + k * gap;
      const dur = TOTAL - a;
      const jitter = fx.rand.range(0.88, 1.15);
      const tilt = fx.p.tilt * fx.rand.range(-1, 1);
      const x = x0 + k * pitch + fx.rand.range(-0.06, 0.06) * S;
      const y = fx.rand.range(-0.08, 0.08) * S;
      const swayAmp = fx.rand.range(0.5, 1) * fx.rand.sign();
      const ph = fx.rand.range(0, TAU);
      const [paper, under] = PAPERS[k % PAPERS.length]!;
      const peelAt = PEEL + k * 0.02 - a;
      const t = (u: number): number => u * dur;
      const f = (u: number): number => clamp01(t(u) / FLIGHT);
      const land = (u: number): number => clamp01((t(u) - FLIGHT) / 0.3);
      const peel = (u: number): number => clamp01((t(u) - peelAt) / GONE);
      // Born small, nearer the viewer while it falls, a small squash as it lands, then shrinking away when peeled.
      const scale = (u: number): number => {
        const fl = f(u);
        const lt = Math.max(0, t(u) - FLIGHT);
        const pop = 1 + 0.1 * Math.exp(-lt * 14) * Math.sin(lt * 40);
        return Math.min(1, t(u) / 0.06) * (1 + 0.4 * (1 - ease.out(fl))) * pop * (1 - ease.in(peel(u)));
      };
      const turn = (u: number): number => {
        const fl = f(u);
        return tilt + fx.p.flutter * swayAmp * 1.1 * Math.sin(fl * TAU * 1.3 + ph) * (1 - fl) * (1 - fl) + peel(u) * 0.9 * swayAmp;
      };
      const pos = (u: number): [number, number] => {
        const fl = f(u);
        const sway = fx.p.flutter * swayAmp * 0.45 * Math.sin(fl * TAU * 1.6 + ph + 1) * (1 - fl);
        return [x + sway * S, y + fx.p.drop * (1 - fl) ** 1.6 + ease.in(peel(u)) * 0.5];
      };
      fx.shape(scrap, {
        name: 'scraps', at: a, dur, pos, size: (u) => 0.72 * S * jitter * scale(u), rot: turn, color: paper, color2: under, color3: 'accent', glow: 0,
        p: {
          w: 0.7, h: 0.8, tear: fx.p.tear, stripe: 0.4 + 0.5 * (k % 3) / 2,
          curl: (u) => fx.p.curl * (1 - 0.4 * f(u)) * (1 - ease.out(land(u))),
          glue: (u) => fx.p.glue * ease.outCubic(land(u)) * (1 - ease.in(peel(u))),
        },
      });
      fx.text({
        name: 'letters', text: word[k % word.length]!, at: a, dur, pos: (u) => { const q = pos(u); return [q[0], q[1] - 0.05 * S]; },
        size: (u) => 1.05 * half * 1.6 * jitter * scale(u), rot: turn, color: flat ? 'ink' : 'ink', alpha: 1,
      });
      fx.sound('pop', { at: a + FLIGHT, volume: 0.35, pitch: 0.8 + 0.4 * ((k * 0.37) % 1) });
    }

    // Little bits of paper flicked off as the scraps land.
    if (fx.p.confetti > 0) {
      fx.sprites({
        name: 'confetti', sprite: 'shard', at: 0.25, count: fx.p.confetti * fx.intensity, emit: 1.3, life: [0.35, 0.6],
        from: { shape: 'box', w: Math.max(0.5, (N - 1) * pitch), h: 0.5 * S }, dir: Math.PI / 2, spread: 2.4, speed: [0.8, 2.4], gravity: 5, drag: 1.5,
        size: [0.05, 0.1], sizeOver: (u) => 1 - u * u, rot: [0, TAU], spin: [-8, 8], color: ['primary', 'accent', 'core', 'secondary'], glow: 0.1,
      });
    }
    fx.sound('sweep', { volume: 0.3 });
  },
});
