import { defineEffect, fall } from '../../core/index.ts';
import { victoryStage } from '../../shapes/victory-stage.ts';

type Builder = Parameters<Parameters<typeof defineEffect>[0]['build']>[0];

function smooth(x: number) {
  const t = Math.min(1, Math.max(0, x));
  return t * t * (3 - 2 * t);
}

function reveal(fx: Builder, calm: boolean) {
  const k = Math.sqrt(fx.intensity);
  const { radius, depth, height, spot, travel, sweep, sparks } = fx.p as Record<'radius' | 'depth' | 'height' | 'spot' | 'travel' | 'sweep' | 'sparks', number>;
  const stageTime = 2.26;
  const land = sweep / stageTime;
  const rise = (u: number) => smooth(u / 0.115) * smooth((1 - u) / 0.18);
  const focus = (u: number) => smooth((u - land + 0.08) / 0.13) * smooth((0.84 - u) / 0.12);
  const aim = (u: number) => {
    const t = smooth((u - 0.055) / (land - 0.055));
    return (calm ? -0.08 : -travel) * (1 - t) + (calm ? 0 : 0.15 * Math.sin(Math.PI * t));
  };
  const open = (u: number) => smooth((u - 0.04) / 0.12) * smooth((0.88 - u) / 0.16)
    * (0.54 + 0.46 * focus(u));
  const common = { dur: stageTime, size: 2.4 * k, glow: 0 };
  const beamHeight = (u: number) => height * smooth((0.88 - u) / 0.15);
  const p = { radius, depth, height: beamHeight, spot, aim, open, focus, rise, flat: fx.look.solid > 0 ? 1 : 0 };
  fx.shape(victoryStage, {
    ...common, name: 'platform', color: 'primary', color2: 'secondary', color3: 'accent', p: { ...p, layer: 0 },
  });
  fx.shape(victoryStage, {
    ...common, name: 'crown', color: 'accent', color2: 'core', p: { ...p, layer: 1 },
  });
  fx.shape(victoryStage, {
    ...common, name: 'beam', color: 'primary', color2: 'accent', color3: 'core', glow: 0.55, p: { ...p, layer: 2 },
  });
  fx.shape(victoryStage, {
    ...common, name: 'pool', color: 'core', color2: 'primary', color3: 'accent', glow: 0.22, p: { ...p, layer: 3 },
  });
  fx.sprites({
    name: 'sparks', sprite: 'flare', count: 2 * sparks * fx.intensity, at: sweep, emit: 0.12,
    dir: Math.PI / 2, spread: Math.PI, drag: 2.3, gravity: 2.8,
    life: [0.42, 0.81], speed: calm ? [0.45, 1.1] : [1.75, 3.65],
    size: [0.072, 0.135], sizeOver: fall(0.31), color: ['core', 'accent', 'primary'], glow: 0.8,
  });
  fx.sound('whoosh', { at: 0.1 });
  fx.sound('chime' as Parameters<typeof fx.sound>[0], { at: sweep });
  fx.signal('lit', sweep);
}

export default defineEffect({
  id: 'light.victory-platform',
  title: 'Victory platform spotlight',
  category: 'light',
  use: 'Play at the middle of the presentation area to sweep a spotlight onto a crowned podium and salute the winner.',
  find: {
    en: ['spotlight sweeps onto victory platform', 'winner podium reveal', 'award ceremony stage light', 'champion follow spot'],
    zh: ['聚光灯扫向领奖台', '胜利平台', '冠军登台', '颁奖舞台追光'],
  },
  events: ['victory'],
  timing: 'once', duration: 2.4, extent: 2.4, extentMax: 2.4,
  kind: 'sweep', objects: ['platform', 'crown'],
  params: {
    radius: { default: 1.36, min: 1.03, max: 1.76, about: 'Half the width of the upper deck.' },
    depth: { default: 0.42, min: 0.31, max: 0.65, about: 'Height of the fluted front of the platform.' },
    height: { default: 2.78, min: 2.05, max: 3.16, about: 'Distance from the deck up to the light source.' },
    spot: { default: 0.95, min: 0.56, max: 1.15, about: 'Radius of the pool at full focus.' },
    travel: { default: 1.59, min: 0.7, max: 1.72, about: 'How far to the left the spotlight begins.' },
    sweep: { default: 0.94, min: 0.62, max: 1.27, about: 'Seconds before the light settles on the winner.' },
    sparks: { default: 9, min: 3, max: 17, about: 'Number of spark pairs that fan out inside the beam.' },
  },
  variants: {
    platform: {
      about: 'A broad low platform without the award crest, lighting or fireworks for a landing point.',
      params: { radius: 1.74, depth: 0.32 }, parts: { beam: { off: true }, pool: { off: true }, sparks: { off: true }, crown: { off: true } },
    },
    gala: {
      about: 'A tall gold and plum podium with a slow, wide pool for an awards ceremony.',
      colors: ['#ffc54b', '#682462', '#fff39a'], params: { depth: 0.63, spot: 1.14, sweep: 1.22, sparks: 16 },
    },
    encore: {
      about: 'A tight pink follow spot snaps onto a small blue stage for a quick encore.',
      colors: ['#e552bc', '#314aa8', '#72faff'], speed: 1.28, params: { radius: 1.05, height: 2.24, spot: 0.59, sweep: 0.65, sparks: 4 },
    },
  },
  build(fx) { reveal(fx, false); },
  reduced(fx) { reveal(fx, true); },
});
