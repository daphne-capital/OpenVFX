import { defineEffect, keys } from '../../core/index.ts';
import { chipSheen } from '../../shapes/chip-sheen.ts';

const duration = 1.6;

function sweep(fx: Parameters<Parameters<typeof defineEffect>[0]['build']>[0], calm: boolean) {
  const { count, arch, hole, span, slant, cut, reach, glide } = fx.p as Record<'count' | 'arch' | 'hole' | 'span' | 'slant' | 'cut' | 'reach' | 'glide', number>;
  const radius = reach * Math.sqrt(fx.intensity);
  const size = keys([0, 0], [0.12, radius], [0.78, radius], [0.96, 0]);
  const travel = (u: number) => {
    const t = Math.min(1, Math.max(0, (u - 0.45) / glide + 0.5));
    return (2 * t - 1) * (calm ? 0.14 : 1.18 + span * 0.72);
  };
  const p = { count: Math.round(count), arch, hole: hole - 0.02, span, slant, cut: Math.round(cut), travel };
  fx.shape(chipSheen, {
    name: 'counters', dur: duration, size, color: 'primary', color2: 'secondary', color3: 'accent',
    glow: 0, p: { ...p, pass: 0 },
  });
  fx.shape(chipSheen, {
    name: 'sheen', dur: duration, size, color: fx.recoloured('sheen', true) ? 'primary' : 'core',
    color2: 'accent', glow: 0.12, p: { ...p, pass: 1 },
  });
  fx.shape(chipSheen, {
    name: 'rimLight', dur: duration, size, color: fx.recoloured('rimLight', true) ? 'primary' : 'core',
    color2: 'primary', glow: 0.65, p: { ...p, pass: 2, span: span * 1.36 },
  });
  fx.sound('coin', { at: duration * 0.45 });
}

export default defineEffect({
  id: 'ui.chip-sheen',
  title: 'Soft sheen sliding over chips',
  category: 'ui',
  use: 'Center this on a wager or reward row to slide a soft reflection across the chips.',
  find: {
    en: ['soft sheen sliding over chips', 'poker chip shine', 'token gloss sweep', 'casino counter shimmer'],
    zh: ['筹码柔光扫过', '筹码反光', '代币光泽', '筹码高光滑过'],
  },
  events: ['pickup.coin'],
  timing: 'once', duration, extent: 2, extentMax: 2.6,
  kind: 'sweep', objects: ['counters'],
  params: {
    count: { default: 3, min: 2, max: 5, about: 'Number of counters sharing the reflection.' },
    arch: { default: 0.21, min: -0.36, max: 0.42, about: 'How far the outside chips lift above the middle.' },
    hole: { default: 0, min: 0, max: 0.72, about: 'Inside radius of the metal rings, 0 for solid chips.' },
    span: { default: 0.32, min: 0.17, max: 0.55, about: 'Half-width of the reflected light.' },
    slant: { default: 0.38, min: -0.8, max: 0.9, about: 'Sideways lean of the passing highlight.' },
    cut: { default: 8, min: 4, max: 12, about: 'Number of contrasting inlays around a chip.' },
    reach: { default: 2, min: 1.35, max: 2.6, about: 'Half-width of the row in world units.' },
    glide: { default: 0.72, min: 0.4, max: 0.86, about: 'Fraction of the play spent crossing the row.' },
  },
  variants: {
    silverRings: {
      about: 'A silver sheen travels across open metal rings for a jewellery reward.',
      colors: ['#aebed1', '#3f506a', '#e1edf7', '#ffffff'], params: { hole: 0.64, span: 0.43, arch: -0.22 },
    },
    doubleStake: {
      about: 'Two large ruby chips catch a narrow stripe when the wager doubles.',
      colors: ['#e13458', '#680a34', '#ffbd8b', '#fffade'], params: { count: 2, cut: 6, span: 0.2, slant: -0.58 },
    },
    jackpot: {
      about: 'A broad golden reflection sweeps over five chips for a big payout.',
      colors: ['#ffb627', '#a44415', '#fff099', '#fffbe3'], params: { count: 5, arch: 0.38, span: 0.51, glide: 0.82 },
    },
  },
  build(fx) { sweep(fx, false); },
  reduced(fx) { sweep(fx, true); },
});
