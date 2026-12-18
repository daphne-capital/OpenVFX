import { clamp01, defineEffect, ease } from '../../core/index.ts';
import { prismCounter, prismCrest, prismScale, prismTime } from '../../shapes/rainbow-shield-hud-timer.ts';

const digits = [63, 6, 91, 79, 102, 109] as const;
const duration = 5.5;
const start = 0.15;
const remaining = (u: number) => clamp01(1 - (u * duration - start) / 5);

export default defineEffect({
  id: 'ui.rainbow-shield-hud-timer',
  title: 'Rainbow shield HUD timer',
  category: 'ui',
  use: 'Place on the HUD at level start to count down five seconds of spawn protection with a draining rainbow shield dial.',
  find: {
    en: ['rainbow shield hud timer', 'prismatic shield duration', 'invulnerability countdown', 'defense buff clock', 'shield expiry indicator'],
    zh: ['彩虹护盾倒计时', '护盾剩余时间', '无敌计时器', '防御增益图标', '彩色环形计时条'],
  },
  events: ['level.start'],
  timing: 'once', duration, extent: 1.55, extentMax: 2.05,
  kind: 'hud', objects: ['shield'],
  params: {
    radius: { default: 1.5, min: 1.1, max: 2, about: 'Half size of the dial including its second marks.' },
    divisions: { default: 4, min: 2, max: 8, about: 'Number of clock divisions in each second.' },
    band: { default: 0.14, min: 0.08, max: 0.2, about: 'Width of the remaining time arc relative to the dial.' },
    crest: { default: 0.64, min: 0.54, max: 0.69, about: 'Size of the shield and its number inside the dial.' },
    rim: { default: 0.135, min: 0.08, max: 0.19, about: 'Width of the rainbow bevel on the shield.' },
    digit: { default: 0.52, min: 0.4, max: 0.59, about: 'Height of the numeral relative to the shield.' },
    gem: { default: 0.103, min: 0.067, max: 0.14, about: 'Size of the diamond at the moving end of the arc.' },
    sweep: { default: 0.36, min: 0.08, max: 1, about: 'Number of spectrum turns during the countdown.' },
  },
  variants: {
    quickGuard: { about: 'A short, bold guard with broad clock divisions for a brief parry window.', speed: 2, params: { divisions: 2, band: 0.2, gem: 0.14, crest: 0.56 } },
    iceWard: { about: 'A slender frost blue dial for a longer magic barrier.', speed: 0.5, colors: ['#37c3ff', '#3443a6', '#acfff1'], params: { divisions: 7, band: 0.085, rim: 0.09 } },
    badge: { about: 'A compact shield with a large digit and no tick marks for crowded status bars.', scale: 0.75, parts: { scaleMarks: { off: true } }, params: { crest: 0.69, digit: 0.59, rim: 0.17 } },
  },
  build(fx) {
    const { radius, divisions, band, crest, rim, digit, gem, sweep } = fx.p as Record<'radius' | 'divisions' | 'band' | 'crest' | 'rim' | 'digit' | 'gem' | 'sweep', number>;
    const size = radius * Math.sqrt(fx.intensity);
    const phase = (u: number) => (1 - remaining(u)) * sweep;
    const dial = (u: number) => {
      const close = clamp01((5.43 - u * duration) / 0.28);
      return size * ease.outCubic(clamp01(u * duration / start)) * close * close * (3 - 2 * close);
    };
    const badge = (u: number) => crest * dial(u);
    fx.shape(prismScale, {
      name: 'scaleMarks', size: dial, color: 'secondary', color2: 'primary', color3: 'accent',
      p: { divisions: 5 * Math.round(divisions) },
    });
    fx.shape(prismTime, {
      name: 'countdown', size: dial, color: 'primary', color2: 'secondary', color3: 'core', glow: 0.13,
      p: { left: remaining, band, gem, phase, custom: Number(fx.recoloured('countdown')) },
    });
    fx.shape(prismCrest, {
      name: 'shield', size: badge, color: 'primary', color2: 'secondary', color3: 'accent',
      p: { rim, phase, custom: Number(fx.recoloured('shield')) },
    });
    fx.shape(prismCounter, {
      name: 'number', size: u => badge(u) * digit, color: fx.recoloured('number', true) ? 'primary' : 'core', color2: 'accent', color3: 'primary',
      p: { mask: u => digits[Math.ceil(remaining(u) * 5)]! },
    });
    fx.sound('sparkle', { volume: 0.48, pitch: 1.12 });
    for (let i = 1; i <= 4; i++) fx.sound('pop', { at: start + i, pitch: 0.9 + i * 0.1, volume: 0.23 });
    fx.sound('zap', { at: start + 5, volume: 0.34, pitch: 0.86 });
    fx.signal('expired', start + 5);
  },
});
