import { defineEffect, keys } from '../../core/index.ts';
import { potBelly, potLip, potRipples, potShadow, potWater } from '../../shapes/swaying-pot.ts';

export default defineEffect({
  id: 'water.swaying-pot',
  title: 'Swaying water in a pot',
  category: 'water',
  use: 'Place at the centre of a glazed pot to show the water rocking and sending ripples across its mouth.',
  find: {
    en: ['swaying water ripples in pot', 'sloshing water in pottery', 'water rocking in a bowl', 'ripples in a cooking pot'],
    zh: ['锅里晃动的水波', '陶罐水面涟漪', '盆中水荡漾'],
  },
  events: ['water.splash'],
  timing: 'loop', duration: 3, release: 0.48,
  extent: 1.94, extentMax: 2.5,
  kind: 'rings', objects: ['pot', 'rim', 'shadow'],
  params: {
    radius: { default: 2, min: 1.45, max: 2.42, about: 'Scale of the vessel and its water together.' },
    sway: { default: 1, min: 0.25, max: 1.35, about: 'Strength of the side to side slosh.' },
    opening: { default: 0.37, min: 0.27, max: 0.43, about: 'Depth of the oval mouth as seen from above.' },
    depth: { default: 1, min: 0.85, max: 1.12, about: 'Depth of the rounded ceramic belly.' },
    count: { default: 3, min: 2, max: 4, about: 'Number of concentric waves per surface radius.' },
    width: { default: 1, min: 0.65, max: 1.6, about: 'Thickness of the bright water crests.' },
    shadowWidth: { default: 1, min: 0.7, max: 1.33, about: 'Width of the oval shadow below each pot.' },
    pots: { default: 1, min: 1, max: 2, about: 'One resting bowl or two smaller pots hanging from cords.' },
  },
  variants: {
    hangingShadows: {
      about: 'Two suspended pots swing out of step and cast moving oval shadows below the cords.',
      params: { pots: 2, sway: 1.22, opening: 0.29, shadowWidth: 1.27, count: 2 },
      colors: ['#54bbce', '#793e41', '#f5ad57', '#fff6ce'],
    },
    jadeBasin: {
      about: 'A wide shallow jade basin holds slow, broad ripples for a quiet courtyard.',
      speed: 0.68, params: { count: 2, opening: 0.43, depth: 0.85, sway: 0.5, width: 1.4 },
      colors: ['#47e4ca', '#104358', '#3c9f87', '#edffdb'],
    },
    bubblingBrew: {
      about: 'Closely spaced purple eddies race around a small deep potion pot.',
      speed: 1.42, params: { radius: 1.56, count: 4, sway: 1.3, width: 0.78, depth: 1.1 },
      colors: ['#d878fa', '#4b285e', '#e48741', '#fff1ca'],
    },
  },
  build(fx) { draw(fx, false); },
  reduced(fx) { draw(fx, true); },
});

function draw(fx: Parameters<Parameters<typeof defineEffect>[0]['build']>[0], calm: boolean) {
  const a = fx.p;
  const pair = Math.round(a.pots!) - 1;
  const p = {
    pair, hang: pair, opening: a.opening!, depth: a.depth!, rings: a.count!,
    sway: a.sway! * (calm ? 0.16 : 1), drift: calm ? 0 : 1,
  };
  const layer = {
    dur: 3, size: a.radius! * Math.sqrt(fx.intensity), glow: 0,
    close: { size: keys([0, 1], [0.16, 0.93], [0.68, 0.08], [0.8, 0]) },
  };
  fx.shape(potShadow, { ...layer, name: 'shadow', color: 'dark', p: { ...p, width: a.shadowWidth! } });
  fx.shape(potBelly, { ...layer, name: 'pot', color: 'accent', color2: 'secondary', color3: 'primary', p });
  fx.shape(potLip, { ...layer, name: 'rim', color: 'secondary', color2: 'accent', color3: 'core', p });
  fx.shape(potWater, { ...layer, name: 'water', color: 'primary', color2: 'secondary', color3: 'core', p });
  fx.shape(potRipples, { ...layer, name: 'ripples', color: 'core', color2: 'secondary', color3: 'primary', p: { ...p, width: a.width! } });
  fx.sound('water' as Parameters<typeof fx.sound>[0], { loop: true, volume: 0.18 });
}
