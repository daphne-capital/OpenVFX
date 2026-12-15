import { defineEffect, ease } from '../../core/index.ts';
import { plate } from '../../shapes/ambient-plate.ts';

/** Seconds the whole graphic may take. The longest headline at the slowest hold and typing still ends inside it. */
const DURATION = 3.7;
/** Seconds the bar takes to wipe in. */
const WIPE = 0.42;
/** Seconds the headline takes to start typing, so the bar is already under it. */
const TYPE_AT = 0.3;
/** The longest the typing takes, however long the headline: a long one types faster instead. */
const TYPE_MAX = 1.5;
/** Seconds the fold back into the corner takes. */
const FOLD = 0.5;
/** The most text layers a headline is typed in, and again erased in, so a long headline stays a modest build. */
const GROUPS = 24;
/** Used when the game gives no text. */
const FALLBACK = 'TOP STORY';

/** Width of one character as a share of the text's em: narrow letters, wide ones and full-width scripts. */
function advance(ch: string, mono: boolean): number {
  const c = ch.codePointAt(0) ?? 0;
  if (c >= 0x2e80) return 1;
  if (mono) return 0.62;
  if ('ilj.,:;\'!|1 '.includes(ch)) return 0.34;
  if ('frt()[]-/'.includes(ch)) return 0.42;
  if ('mwMW@%'.includes(ch)) return 0.92;
  if (ch >= 'A' && ch <= 'Z') return 0.68;
  return 0.56;
}

export default defineEffect({
  id: 'ambient.broadcast',
  title: 'Lower third',
  category: 'ambient',
  use: 'A news-style title plate: a bar wipes in, a headline types out on it, and the bar folds back into its corner. Pass the headline as text and place it where the plate should sit.',
  find: {
    en: ['lower third', 'news bar', 'headline', 'title card', 'caption bar', 'name plate', 'banner', 'broadcast graphic', 'subtitle'],
    zh: ['字幕条', '新闻标题', '标题条', '下三分之一', '横幅', '铭牌', '直播字幕'],
  },
  events: ['level.start', 'checkpoint', 'achievement'],
  timing: 'once',
  duration: DURATION,
  extent: 2.9,
  // A long plate pushed in from a long slide, at its thickest, with the leaning end and the overshoot of the wipe.
  extentMax: 7.4,
  needs: ['text'],
  source: 'broadcast/lower-third-slide',
  params: {
    length: { default: 4, min: 2.5, max: 6, about: 'Length of the bar in units; a headline too long for it is set smaller to fit.' },
    height: { default: 0.8, min: 0.6, max: 1.4, about: 'Thickness of the bar in units, and with it the size of the headline.' },
    slide: { default: 0.8, min: 0, max: 3, about: 'How far in from the left the bar slides while it wipes in, in units; 0 for no slide, only the wipe.' },
    snap: { default: 0.6, min: 0, max: 2, about: 'How far the wipe overshoots the bar\'s length before it settles; 0 stops dead.' },
    type: { default: 18, min: 8, max: 40, about: 'Characters typed a second. A long headline always types within one and a half seconds.' },
    hold: { default: 0.7, min: 0.2, max: 1.2, about: 'Seconds the finished headline stays up before the bar folds back.' },
    slant: { default: 0.22, min: 0, max: 0.6, about: 'How far the right end of the bar leans, as a share of its thickness; 0 is square.' },
    rule: { default: 0.07, min: 0, max: 0.2, about: 'Thickness of the line under the bar, in units; 0 for none.' },
    sheen: { default: 0.5, min: 0, max: 1.4, about: 'Width of the pale stripe that sweeps along the bar once it is in, in units; 0 for none.' },
    sparks: { default: 10, min: 0, max: 24, about: 'Sparks thrown from the bar\'s end as it lands; 0 for none.' },
  },
  variants: {
    breaking: {
      about: 'Breaking news: a red bar with a bright slanted end, a thick rule and quick typing.',
      colors: ['#e0161d', '#7a0008', '#ffd23f'], params: { slant: 0.45, rule: 0.14, sheen: 0.9, type: 30, hold: 0.5, height: 1 },
    },
    quiet: {
      about: 'A quiet caption: a thin square bar with no slide, sparks or sheen.',
      colors: ['#3a4a5a', '#1c2733', '#8fb7d9'], params: { height: 0.6, slant: 0, snap: 0, slide: 0, rule: 0.04 }, parts: { sparks: { off: true }, sheen: { off: true } },
    },
    gold: {
      about: 'A gala title card: a long gold bar that slides in slowly, types gently and holds.',
      colors: ['#ffc93c', '#a86b00', '#fff2b0'], params: { length: 5.2, slide: 2, type: 9, hold: 1.1, snap: 1.2, sheen: 1 },
    },
    snappy: {
      about: 'A fast sports tag: a short bar that is typed and gone in a moment.',
      colors: ['#1ec8ff', '#0b4fd8', '#d8ff3c'], params: { length: 3, type: 30, hold: 0.7, slide: 0.3, snap: 1.6, rule: 0.1, sparks: 18 },
    },
  },
  build(fx) {
    const { length: W, height: H, slide, snap } = fx.p;
    const n = fx.intensity;
    const soft = fx.look.edge > 0.2;
    const pix = fx.look.theme.pixel > 0;
    const chunk = fx.look.chunk;

    const text = fx.label.trim() === '' ? FALLBACK : fx.label.trim();
    const chars = Array.from(text);
    const count = chars.length;

    // ---- the plate's geometry, in units from the middle of the bar
    const xL = -W / 2;
    const tabW = 0.2 + 0.15 * H;
    const lean = fx.p.slant * H;
    const pad = 0.2 + 0.1 * H;
    const inner = Math.max(0.5, W - tabW - 2 * pad - lean);
    const HW = 0.6 * W + lean + 0.2;
    const HH = H / 2 + 0.2;

    // ---- the headline: its characters, their widths, and the size that fits the bar
    // A heavier face sets wider, and a typewriter face sets every character as wide as the next.
    const font = fx.look.theme.font;
    const mono = /mono|courier/i.test(font.family);
    const heavy = 1 + 0.1 * Math.max(0, Math.min(1, (font.weight - 800) / 100));
    const widths = chars.map((ch) => advance(ch, mono) * (mono ? 1 : heavy));
    const total = widths.reduce((a, b) => a + b, 0);
    const want = 0.6 * H;
    // The em of the lettering (a text layer's size is 1.375 of its em); shrunk so that the whole headline fits the bar.
    const em = Math.min(want, inner / Math.max(total, 1e-3));
    const cap = 1.375 * em;
    const textX0 = xL + tabW + pad;

    // ---- the clock, in seconds
    const typing = Math.min(count / fx.p.type, TYPE_MAX);
    const typeEnd = TYPE_AT + typing;
    const foldAt = typeEnd + fx.p.hold;
    const gone = foldAt + FOLD;
    // The layers end with the graphic, not at the longest it could take, so nothing idles to the end of the duration.
    const LD = Math.min(DURATION, gone + 0.05);

    // The wipe's right edge, then the fold's: back toward the corner, to the width of the tab, then the tab shuts.
    const over = snap * 1.70158;
    const wipe = (t: number): number => {
      const x = Math.min(1, Math.max(0, t / WIPE)) - 1;
      return 1 + (over + 1) * x * x * x + over * x * x;
    };
    const q = (t: number): number => Math.min(1, Math.max(0, (t - foldAt) / FOLD));
    const edge = (t: number): number => {
      if (t < foldAt) return xL + tabW + (W - tabW) * wipe(t);
      return xL + tabW + (W - tabW) * (1 - Math.min(1, q(t) / 0.8));
    };
    // The whole plate slides in from the left while it wipes.
    const shift = (t: number): number => -slide * (1 - ease.outCubic(Math.min(1, t / (WIPE * 1.1))));
    const place = (t: number): [number, number] => [shift(t), 0];
    // Flat themes cannot fade: a bar thins to its corner and the corner shrinks shut instead.
    const shut = (t: number): number => (q(t) < 0.8 ? 1 : Math.max(0, 1 - (q(t) - 0.8) / 0.2));
    const body = (t: number): number => (t < 0.06 ? 0 : (H / 2) * shut(t));

    const body0 = soft ? 0.55 : 0;
    fx.shape(plate, {
      name: 'bar', dur: LD, size: [HW, HH], pos: (v) => place(v * LD), color: 'primary', color2: 'secondary', glow: soft ? 0.6 : 0,
      p: {
        x0: xL, x1: (v) => edge(v * LD) - lean * 0.5, h: (v) => body(v * LD), slant: lean, grad: body0, block: soft ? 0 : 0.2 * W,
      },
    });
    // The tab at the corner the bar folds back into: it stays to the end and shuts last.
    fx.shape(plate, {
      name: 'tab', dur: LD, size: [HW, HH], pos: (v) => place(v * LD), color: 'accent', color2: 'accent', glow: soft ? 0.5 : 0,
      p: {
        x0: xL, x1: xL + tabW, h: (v) => {
          const t = v * LD;
          return t < 0.02 ? 0 : (H / 2 + 0.1) * Math.min(1, t / 0.14) * shut(t);
        }, slant: 0, grad: 0,
      },
    });
    // The line under the bar, drawn a beat after it and drawn back with it.
    const ruleH = Math.max(fx.p.rule, pix ? 0.12 : 0.04 * chunk);
    if (fx.p.rule > 0) {
      fx.shape(plate, {
        name: 'rule', dur: LD, size: [HW, HH + ruleH], pos: (v) => [shift(v * LD), -(H / 2 + ruleH / 2 + 0.05)], color: 'secondary', color2: 'accent', glow: 0,
        p: {
          x0: xL, x1: (v) => {
            const t = v * LD;
            if (t < foldAt) return xL + W * wipe(Math.max(0, t - 0.12)) - lean;
            return xL + tabW + (W - tabW) * (1 - Math.min(1, q(t) / 0.7));
          },
          h: (v) => (v * LD < 0.12 ? 0 : (ruleH / 2) * (q(v * LD) >= 0.7 ? 0 : 1)), slant: 0, grad: 0,
        },
      });
    }

    // A pale stripe that sweeps the finished bar once, kept inside the bar's own length.
    if (fx.p.sheen > 0) {
      const sweepAt = WIPE * 0.9;
      const sweepLen = 0.7;
      const band = fx.p.sheen;
      const sx = (t: number): number => xL + tabW - band + (W + band) * ease.inOut(Math.min(1, Math.max(0, (t - sweepAt) / sweepLen)));
      fx.shape(plate, {
        name: 'sheen', dur: LD, size: [HW, HH], pos: (v) => place(v * LD), color: 'core', color2: 'core', glow: 0,
        p: {
          x0: (v) => Math.max(sx(v * LD), xL + tabW),
          x1: (v) => Math.min(sx(v * LD) + band, edge(v * LD) - lean),
          h: (v) => {
            const t = v * LD;
            return t < sweepAt || t > sweepAt + sweepLen || t >= foldAt ? 0 : (H / 2) * 0.96;
          },
          slant: lean, grad: 0,
        },
      });
    }

    // ---- the headline, typed. The text a layer draws is centred, so typing is the text so far: each layer holds the
    // first characters, from the moment the last of them is typed until the next layer takes over, and a layer's place is
    // the middle of those characters on the bar. The whole headline is the last of them and holds still. Folding back
    // erases it the same way, from the right, as the bar's edge passes. A long headline is typed in runs of characters,
    // so at most GROUPS layers are ever made for each way.
    const groups = Math.min(count, GROUPS);
    const cps = count / Math.max(typing, 1e-3);
    const cut = (j: number): number => Math.round((j * count) / groups);
    const reach = (j: number): number => widths.slice(0, cut(j)).reduce((a, b) => a + b, 0) * em;
    const sayAt = (j: number): number => TYPE_AT + (cut(j - 1)) / cps;
    // When the folding edge reaches the end of the first j runs: the moment the text up to there goes.
    const eraseAt = (j: number): number => {
      const share = Math.min(1, Math.max(0, (xL + W - (textX0 + reach(j) + 0.15)) / (W - tabW)));
      return foldAt + FOLD * 0.8 * share;
    };
    const say = (j: number, from: number, to: number): void => {
      const centre = textX0 + reach(j) / 2;
      const dur = Math.max(0.02, to - from + 0.002);
      fx.text({
        name: 'headline', text: chars.slice(0, cut(j)).join(''), at: from, dur, color: 'core',
        pos: (v) => [centre + shift(from + v * dur), 0], size: cap, alpha: 1,
      });
    };
    for (let j = 1; j <= groups; j++) say(j, sayAt(j), j === groups ? eraseAt(groups) : sayAt(j + 1));
    for (let j = groups - 1; j >= 1; j--) say(j, eraseAt(j + 1), eraseAt(j));

    // ---- sparks thrown from the bar's end as it lands
    if (fx.p.sparks > 0) {
      fx.sprites({
        name: 'sparks', sprite: 'spark', at: WIPE * 0.8, count: fx.p.sparks * n, emit: 0.1, life: [0.2, 0.42],
        from: { shape: 'line', from: [xL + W - lean * 0.5 + shift(WIPE), -H / 2], to: [xL + W + lean * 0.5 + shift(WIPE), H / 2] }, dir: 0, spread: 1.1,
        speed: [2, 6], drag: 4, size: [0.045, 0.09], aspect: [2, 4], sizeOver: (v) => 1 - v, color: ['core', 'accent', 'primary'], glow: 1,
      });
    }

    fx.sound('sweep', { volume: 0.7 });
    fx.sound('pop', { at: TYPE_AT, volume: 0.5 });
    fx.sound('sweep', { at: foldAt, volume: 0.4, pitch: 0.8 });
  },
});
