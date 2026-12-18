import { clamp01, defineEffect, ease } from '../../core/index.ts';

const phase = (u: number, start: number, end: number) => ease.smooth(clamp01((u - start) / (end - start)));

// Estimate width in cap heights, allowing extra room for full-width scripts.
function fit(label: string, cap: number, span: number): number {
  let units = 0;
  for (const ch of label) units += /[^\x00-\x7f]/.test(ch) ? 1.45 : /[MW@]/.test(ch) ? 1.25 : /[iIl! .]/.test(ch) ? 0.52 : 0.96;
  return Math.min(cap, 1.32 * span / Math.max(1, units));
}

export default defineEffect({
  id: 'text.string-crossfade', title: 'Text crossfade', category: 'text',
  use: 'Play at the centre of a changing HUD label with text set to old|new, or pass just the new label to replace WAIT.',
  find: {
    en: ['fading string replaced by new', 'text crossfade', 'replace fading text', 'label swap', 'status word change', 'old text fades out new text fades in'],
    zh: ['文字交叉淡化', '新旧文本替换', '字符串淡入淡出', '切换状态文字', '标签更新'],
  },
  events: ['ui.ready', 'ui.select'], needs: ['text'], kind: 'hud', objects: [],
  timing: 'once', duration: 1.8, extent: 2.18, extentMax: 2.94,
  params: {
    cap: { default: 1.14, min: 0.58, max: 1.44, about: 'Maximum height of the letters in effect units.' },
    span: { default: 3.6, min: 2.5, max: 4.9, about: 'Width of the underline and space available to each string.' },
    swap: { default: 0.43, min: 0.31, max: 0.59, about: 'Fraction of the play when the new label takes over.' },
    fade: { default: 0.32, min: 0.18, max: 0.4, about: 'Fraction of the play spent blending the two labels.' },
    travel: { default: 0.84, min: 0.52, max: 1.12, about: 'Vertical travel of each label in cap heights during the swap.' },
    weight: { default: 0.16, min: 0.045, max: 0.23, about: 'Thickness of the two-tone underline.' },
    cursor: { default: 0.17, min: 0.11, max: 0.26, about: 'Radius of the diamond that marks the change.' },
  },
  variants: {
    compact: { about: 'A quick, narrow label for a cycling menu.', speed: 1.5, params: { span: 2.6, cap: 0.58, fade: 0.2, weight: 0.05 } },
    marquee: { about: 'A broad gold and violet announcement with a heavy underline.', colors: ['#ffb734', '#894add', '#62edff'], params: { cap: 1.12, span: 4.8, weight: 0.15, cursor: 0.25 } },
    quiet: { about: 'A slower caption change with no travelling diamond.', speed: 0.8, params: { travel: 0.54, fade: 0.4, weight: 0.05 }, parts: { cursor: { off: true } } },
  },
  build(fx) {
    const { cap, span, swap, fade, travel, weight, cursor } = fx.p as Record<'cap' | 'span' | 'swap' | 'fade' | 'travel' | 'weight' | 'cursor', number>;
    const split = fx.label.indexOf('|');
    const before = (split < 0 ? '' : fx.label.slice(0, split)).trim() || 'WAIT';
    const after = fx.label.slice(split + 1).trim() || 'READY';
    const oldSize = fit(before, cap, span);
    const newSize = fit(after, cap, span);
    const flat = fx.look.solid;
    const calm = fx.reduced;
    const lift = calm ? 0 : Math.max(oldSize, newSize) * travel;
    const roll = (u: number) => phase(u, swap - fade / 2, swap + fade / 2);
    const enter = (u: number) => phase(u, 0, 0.095);
    const leave = (u: number) => 1 - phase(u, 0.78, 0.965);
    const outgoing = (u: number) => enter(u) * (1 - phase(roll(u), 0.04, calm ? 0.5 : 0.75));
    const incoming = (u: number) => leave(u) * phase(roll(u), calm ? 0.5 : 0.25, 0.96);
    const height = (a: number) => Math.sqrt(a) * flat + (1 - flat) * (0.8 + 0.2 * a);
    const opacity = (a: number) => a <= 0.035 * flat ? 0 : a + flat * (1 - a);
    const baseline = (u: number) => -Math.max(oldSize, newSize) * 0.56 - weight - 0.55 * lift * Math.sin(Math.PI * roll(u));
    const reach = span / 2;
    const tip = (cursor + 0.35 * weight) * fx.rand.range(0.88, 1.12) * Math.sqrt(fx.intensity);
    const open = (u: number) => phase(u, 0, 0.14) * (1 - phase(u, 0.79, 0.96));
    const x = (u: number) => calm ? 0 : reach * (2 * roll(u) - 1) * open(u);

    // The two halves meet under the active word, exchanging colour as the cursor crosses.
    for (const side of [-1, 1]) {
      fx.ribbon({ name: 'underline', segments: 8, taper: () => 1,
        path: (s, u) => [x(u) * (1 - s) + side * reach * open(u) * s, baseline(u)],
        width: u => weight * (1 + 0.42 * flat) * open(u), alpha: open, color: side < 0 ? ['accent', 'primary'] : ['accent', 'secondary'],
      });
    }
    fx.ribbon({ name: 'cursor', segments: 8, color: 'accent', alpha: open,
      path: (s, u) => [x(u) + (2 * s - 1) * tip * open(u), baseline(u)],
      width: u => 2 * tip * open(u) * (1 + 0.48 * Math.sin(Math.PI * roll(u))),
      taper: s => 1 - Math.abs(2 * s - 1),
    });
    fx.text({ name: 'oldText', text: before, color: 'secondary',
      pos: u => [0, lift * roll(u)], size: u => oldSize * height(outgoing(u)), alpha: u => opacity(outgoing(u)),
    });
    fx.text({ name: 'newText', text: after, color: 'primary',
      pos: u => [0, -lift * (1 - roll(u))], size: u => newSize * height(incoming(u)), alpha: u => opacity(incoming(u)),
    });
    fx.sound('pop', { at: swap * fx.duration, volume: 0.32, pitch: 1.45 });
  },
});
