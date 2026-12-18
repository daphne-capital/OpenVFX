import { clamp01, defineEffect, ease } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { floatingGlass } from '../../shapes/floating-glass-panel.ts';

const duration = 2;
const smooth = (t: number) => {
  const x = clamp01(t);
  return x * x * (3 - 2 * x);
};

export default defineEffect({
  id: 'text.floating-glass-panel',
  title: 'Floating translucent text panel',
  category: 'text',
  use: 'Play above a pickup or interaction point to float a short message on a tinted pane of glass.',
  find: {
    en: ['floating translucent text panel', 'glass tooltip', 'hovering message box', 'transparent HUD label', 'floating nameplate'],
    zh: ['悬浮半透明文字面板', '玻璃提示框', '浮动消息框', '透明文字标签', '悬浮名牌'],
  },
  events: ['pickup.coin'],
  timing: 'once', duration, extent: 2.85, extentMax: 4,
  center: [0, 1.25], kind: 'glyph', objects: [], needs: ['text'],
  params: {
    width: { default: 5, min: 3.6, max: 7, about: 'Full width of the glass in units.' },
    height: { default: 1.58, min: 1.24, max: 2.2, about: 'Full height of the glass in units.' },
    letters: { default: 0.62, min: 0.34, max: 0.72, about: 'Letter size as a fraction of the pane height, fitted down for long labels.' },
    rise: { default: 0.68, min: 0.15, max: 1.45, about: 'Distance the pane lifts above its starting point.' },
    tint: { default: 0.43, min: 0.18, max: 0.72, about: 'Opacity of the glass, or tint strength in solid styles.' },
    bevel: { default: 0.32, min: 0.11, max: 0.64, about: 'Depth of each clipped corner in half-heights.' },
    border: { default: 0.082, min: 0.045, max: 0.16, about: 'Width of the polished rim in half-heights.' },
    openTime: { default: 0.27, min: 0.14, max: 0.55, about: 'Seconds for the panel to unfold to its full size.' },
  },
  variants: {
    whisper: { about: 'A compact pale blue hint with little travel and no pointer.', scale: 0.8, colors: ['#7cdbfa', '#244783', '#bdeeff'], params: { width: 4, height: 1.32, tint: 0.23, rise: 0.22 }, parts: { pointer: { off: true } } },
    warning: { about: 'A thick amber caution plate that snaps into view.', colors: ['#ff962d', '#922637', '#ffe651'], params: { bevel: 0.6, border: 0.15, tint: 0.6, openTime: 0.15, height: 1.85 } },
    banner: { about: 'A wide, slow violet notification for longer announcements.', colors: ['#a483ff', '#4f3592', '#74ffdf'], speed: 0.78, params: { width: 6.8, height: 1.48, rise: 1.23, bevel: 0.14, openTime: 0.48 } },
  },
  build: panel(false),
  reduced: panel(true),
});

function panel(calm: boolean) {
  return (fx: Fx<'width' | 'height' | 'letters' | 'rise' | 'tint' | 'bevel' | 'border' | 'openTime'>) => {
    const { width, height, letters, rise, tint, bevel, border, openTime } = fx.p as Record<
      'width' | 'height' | 'letters' | 'rise' | 'tint' | 'bevel' | 'border' | 'openTime', number>;
    const k = 0.8 + 0.2 * Math.sqrt(fx.intensity);
    const w = width * k * 0.5, h = height * k * 0.5;
    const phase = fx.rand.next() * Math.PI * 2;
    const direction = fx.rand.sign();
    const flat = fx.look.solid > 0;
    const open = (u: number) => ease.outCubic(clamp01(u * duration / openTime));
    const close = (u: number) => smooth((0.93 - u) / 0.16);
    const scale = (u: number) => open(u) * close(u);
    const y = (u: number) => calm ? h + 0.18 + rise * 0.8 : h + 0.18 + rise * ease.outCubic(clamp01(u / 0.52))
      + h * 0.1 * Math.sin(phase + u * Math.PI * 2.8);
    const paneWidth = (u: number) => w * scale(u);
    const paneHeight = (u: number) => h * scale(u);
    const shine = (u: number) => direction * (calm ? 0.46 : 2 * smooth((u - 0.06) / 0.69) - 1);
    const pane = { dur: duration, pos: (u: number) => [0, y(u)] as const, size: [paneWidth, paneHeight] as const };
    fx.shape(floatingGlass, {
      ...pane, name: 'glass', color: 'secondary', color2: 'primary', color3: 'core',
      p: { ratio: w / h, tint, cut: bevel, shine },
    });
    fx.shape(floatingGlass, {
      ...pane, name: 'rim', color: 'accent', color2: 'primary', glow: flat ? 0 : 0.24,
      p: { ratio: w / h, cut: bevel, rim: border },
    });

    // A detached chevron marks the point below the pane, leaving a sliver of visible air.
    for (const side of [-1, 1]) {
      fx.ribbon({
        name: 'pointer', dur: duration, color: ['accent', 'primary'], taper: () => 1,
        width: u => h * 0.14 * scale(u), alpha: u => flat ? (scale(u) > 0.06 ? 1 : 0) : scale(u),
        path: (s, u) => [side * h * 0.34 * s * scale(u), y(u) - paneHeight(u) * (1.33 - 0.24 * s)],
      });
    }

    const units = Array.from(fx.label).reduce((sum, ch) => {
      if (/[^\x00-\x7f]|[MW@]/.test(ch)) return sum + 1.18;
      return sum + (/[0-9il .]/.test(ch) ? 0.65 : 0.85);
    }, 0);
    const cap = Math.min(height * k * letters, (2 * w - h * 0.98) / Math.max(1, units));
    const reveal = (u: number) => smooth((u * duration / openTime - 0.14) / 0.75) * smooth((0.91 - u) / 0.13);
    fx.text({
      name: 'message', dur: duration, pos: u => [0, y(u)], color: fx.recoloured('message', true) ? 'primary' : 'core',
      size: u => cap * reveal(u), alpha: u => flat ? (reveal(u) > 0.04 ? 1 : 0) : reveal(u),
    });
    fx.sound('pop', { at: openTime * 0.32, volume: 0.22, pitch: 1.24 });
  };
}
