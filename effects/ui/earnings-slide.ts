import { defineEffect, ease } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { payoutCoin, payoutTicket } from '../../shapes/ui-earnings-slide.ts';

type Param = 'size' | 'travel' | 'settle' | 'blur' | 'coin' | 'digits' | 'bevel' | 'ticks';
const duration = 1.65;
const unit = (x: number) => Math.max(0, Math.min(1, x));
const smooth = (x: number) => unit(x) ** 2 * (3 - 2 * unit(x));

function build(fx: Fx<Param>): void {
  const { size, travel, settle, blur, coin, digits, bevel, ticks } = fx.p as Record<Param, number>;
  const calm = fx.reduced;
  const flat = fx.look.solid > 0;
  const S = size * (0.72 + 0.28 * Math.sqrt(fx.intensity));
  const label = fx.label.trim() || '+1,250';
  const length = Array.from(label).reduce((n, c) => n + (/[^\x00-\x7f]/.test(c) ? 1.45 : 1), 0);
  const cap = Math.min(digits, 4.32 / length);
  const paper = fx.look.backdrop === 'light' && !flat;
  const etch = fx.rand.range(-0.12, 0.12);
  const lean = fx.rand.range(-0.08, 0.08);
  const phase = (u: number) => unit(u * duration / settle);
  const haze = (u: number) => (calm ? 0.08 : 1) * (1 - smooth((phase(u) - 0.25) / 0.75));
  const close = (u: number) => 1 - smooth((u - 0.73) / 0.21);
  const scale = (u: number) => S * close(u) * (calm ? 1 : 0.49 + 0.51 * ease.outCubic(phase(u)));
  const base = (u: number) => {
    const t = phase(u);
    const glide = 1 - smooth(t / 0.84);
    const settleBack = 0.044 * Math.sin(Math.PI * unit((t - 0.64) / 0.36));
    return -S * travel * (calm ? 0.06 * (1 - smooth(t)) : glide - settleBack);
  };
  const point = (x: number, y: number) => (u: number): [number, number] =>
    [base(u) + scale(u) * x, scale(u) * (y + lean * haze(u))];
  const alpha = (u: number) => flat ? 1 : smooth(u / 0.07) * close(u);
  const shine = (u: number) => (calm ? etch : 3 * smooth((u * duration - settle + 0.07) / 0.55) - 1.5 + etch);

  fx.shape(payoutTicket, {
    name: 'ticket', pos: point(0, 0), size: [u => 2.2 * scale(u), u => 0.78 * scale(u)],
    color: 'primary', color2: 'secondary', color3: 'accent', alpha, glow: 0,
    p: { haze: flat ? 0 : haze, shine, lip: bevel, paper: paper ? 1 : 0 },
  });
  fx.shape(payoutCoin, {
    name: 'coin', pos: point(-1.58, 0), size: u => coin * scale(u),
    color: fx.recoloured('coin') ? 'accent' : 'gold', color2: 'secondary', color3: 'primary', glow: 0, alpha,
    p: { shine: u => 1.5 * shine(u) + 0.55, haze: flat ? 0 : haze },
  });
  fx.text({ name: 'coin', text: '$', pos: point(-1.58, 0), color: 'core', size: u => 0.86 * coin * scale(u), alpha });

  // During the approach, sample the label on both sides of the flight path.
  // The samples converge to a single typeset amount at the sound cue.
  const amountX = 0.51;
  const textSize = (u: number) => cap * scale(u);
  if (!calm) {
    for (const side of [-1, 1]) {
      for (const step of flat ? [2] : [1, 2, 3]) {
        fx.text({
          name: 'amount', text: label, color: side < 0 ? 'primary' : 'accent', size: textSize,
          pos: u => {
            const d = side * step * blur * haze(u) / 3;
            return [base(u) + scale(u) * (amountX + d), scale(u) * (lean * haze(u) + 0.19 * d)];
          },
          alpha: u => flat ? (haze(u) > 0.2 ? 1 : 0) : alpha(u) * haze(u) * (0.32 - 0.04 * step),
        });
      }
    }
  }
  fx.text({ name: 'amount', text: label, pos: point(amountX, 0), size: textSize, color: 'core',
    alpha: u => flat ? 1 : alpha(u) * (1 - 0.78 * haze(u)) });

  // The lower rule fills from the coin to the trailing edge and catches the reflection.
  const count = Math.round(ticks);
  for (let i = 0; i < count; i++) {
    const x = -0.88 + i * 2.67 / count;
    const weight = fx.rand.range(0.85, 1.15);
    fx.ribbon({
      name: 'tally', color: i === count - 1 ? 'accent' : ['primary', 'accent'],
      path: (s, u) => [base(u) + scale(u) * (x + s * 2.33 / count), scale(u) * (-0.448 + lean * haze(u))],
      width: u => scale(u) * 0.078 * weight * (calm ? 1 : smooth((phase(u) - 0.48 * i / count) * 2))
        * (1 + 0.55 * (1 - unit(Math.abs(shine(u) - x * 0.5) * 5))),
      alpha: close, glow: 0.28,
    });
  }
  fx.signal('focused', settle);
  fx.sound('coin', { at: settle, volume: 0.58, pitch: 1.08 });
}

export default defineEffect({
  id: 'ui.earnings-slide', title: 'Earnings counter slide', category: 'ui',
  use: 'Play at the final HUD position when a payout arrives, passing the formatted earnings as text.',
  find: {
    en: ['earnings counter slides into focus', 'payout display sharpens', 'cash total slide in', 'income notification', 'reward amount motion blur'],
    zh: ['收益计数器滑入聚焦', '收入金额提示', '结算数字由虚变实', '金币奖励滑入'],
  },
  kind: 'hud', objects: [], needs: ['text'], events: ['score.gain', 'pickup.coin'],
  timing: 'once', duration, extent: 3.05, extentMax: 4.6, center: [-0.5, 0],
  params: {
    size: { default: 1, min: 0.74, max: 1.22, about: 'Scale of the whole payout ticket.' },
    travel: { default: 1.83, min: 0.7, max: 2.6, about: 'Slide distance from the left in ticket units.' },
    settle: { default: 0.55, min: 0.34, max: 0.82, about: 'Seconds until the amount comes into focus.' },
    blur: { default: 0.26, min: 0.1, max: 0.42, about: 'Spread of the moving digit impressions.' },
    coin: { default: 0.68, min: 0.52, max: 0.8, about: 'Radius of the currency seal.' },
    digits: { default: 0.92, min: 0.62, max: 1.06, about: 'Cap height of short amounts before fitting the number well.' },
    bevel: { default: 0.095, min: 0.055, max: 0.16, about: 'Width of the reflective ticket edge.' },
    ticks: { default: 7, min: 3, max: 12, about: 'Number of notches in the tally under the sum.' },
  },
  variants: {
    pocket: { about: 'A compact readout for frequent small pickups.', params: { size: 0.75, settle: 0.35, travel: 0.88, ticks: 4 }, speed: 1.24 },
    jackpot: { about: 'A large gold-edged ticket for a major win.', colors: ['#ffb437', '#55244c', '#ffe481', '#fffaed'], params: { size: 1.17, coin: 0.79, ticks: 11, bevel: 0.145, settle: 0.72 } },
    transfer: { about: 'A cool blue deposit with a long soft approach and no tally.', colors: ['#22bcd8', '#173472', '#91ffe2'], params: { travel: 2.5, blur: 0.4, settle: 0.8 }, parts: { tally: { off: true } } },
  },
  build, reduced: build,
});
