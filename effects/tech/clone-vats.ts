import { clamp01, defineEffect, keys } from '../../core/index.ts';
import { cloneChamber, cloneLight, cloneSuit, cloneAir } from '../../shapes/clone-vats.ts';

const duration = 2.8;

export default defineEffect({
  id: 'tech.clone-vats', category: 'tech', title: 'Clones lighting up in vats',
  use: 'Centre on a laboratory tank bank when its lamps switch on to reveal identical suspended figures.',
  find: {
    en: ['clones lighting up in vats', 'cloning tanks powering up', 'bodies revealed in bubbling stasis pods', 'lab incubation chamber lights'],
    zh: ['克隆人培养舱依次亮起', '培养罐中浮现相同人影', '实验室休眠舱通电', '气泡中的复制人'],
  },
  events: ['ui.ready', 'charge.release'], kind: 'lamprow', objects: ['vats', 'clones'],
  timing: 'once', duration, extent: 3.12, extentMax: 4.76, elemental: true,
  params: {
    count: { default: 3, min: 2, max: 4, about: 'Number of occupied vats in the row.' },
    spacing: { default: 2.05, min: 1.8, max: 2.35, about: 'Distance between the centres of adjacent vats.' },
    width: { default: 0.94, min: 0.78, max: 1.02, about: 'Width of each housing as a share of the spacing.' },
    height: { default: 2.56, min: 2.12, max: 2.98, about: 'Half height of the tank including its end caps.' },
    stature: { default: 0.96, min: 0.8, max: 1.06, about: 'Size of each suspended clone inside the glass.' },
    cascade: { default: 0.78, min: 0.25, max: 1.18, about: 'Seconds from the first lamp to the last.' },
    flood: { default: 0.5, min: 0.32, max: 0.72, about: 'Seconds for the light to flood each tank from below.' },
    bubbles: { default: 5, min: 2, max: 8, about: 'Bubbles in each column along the inner wall.' },
  },
  variants: {
    twins: { about: 'Two tall chambers reveal a matched pair in cool blue light.', colors: ['#61e4fc', '#28469e', '#95ffe0', '#eeffff'], params: { count: 2, height: 2.94, width: 1, cascade: 0.33 } },
    biohazard: { about: 'A crowded rack glows acid green as its aerators kick in.', colors: ['#a0fa48', '#135c52', '#edff70', '#f8ffdd'], params: { count: 4, spacing: 1.82, bubbles: 8, flood: 0.35 } },
    standby: { about: 'Amber emergency lamps slowly reveal smaller figures in quiet fluid.', colors: ['#ffab46', '#853453', '#ff6444', '#fff5bc'], params: { cascade: 1.16, stature: 0.82, bubbles: 2, flood: 0.7 } },
  },
  build(fx) {
    const { count, spacing, width, height, stature, cascade, flood, bubbles } = fx.p as Record<
      'count' | 'spacing' | 'width' | 'height' | 'stature' | 'cascade' | 'flood' | 'bubbles', number>;
    const n = Math.round(count);
    const pitch = spacing * Math.sqrt(fx.intensity);
    const w = pitch * width / 2, h = height * Math.sqrt(fx.intensity);
    const calm = fx.reduced ? 1 : 0;
    const open = keys([0, 0], [0.065, 1], [0.82, 1], [0.95, 0]);
    const seal = keys([0, 0.68], [0.08, 1], [0.85, 1], [0.95, 0]);
    for (let i = 0; i < n; i++) {
      const x = (i - (n - 1) / 2) * pitch;
      const at = 0.21 + cascade * i / (n - 1);
      const phase = fx.rand.angle();
      const charge = (u: number) => clamp01((duration * u - at) / flood);
      const lamp = (u: number) => clamp01((duration * u - at) / 0.16);
      const frame = {
        dur: duration, pos: [x, 0] as const,
        size: [(u: number) => w * open(u), (u: number) => h * seal(u)] as const,
      };
      fx.shape(cloneChamber, { ...frame, name: 'vats', color: 'secondary', color2: 'accent', color3: 'core', glow: 0, p: { lamp } });
      fx.shape(cloneLight, { ...frame, name: 'backlight', color: 'primary', color2: 'accent', color3: 'core', glow: 0.15,
        p: { charge, phase, calm } });
      fx.shape(cloneSuit, { ...frame, name: 'clones', color: 'secondary', color2: 'primary', color3: 'core', glow: 0,
        p: { charge, phase, calm, stature } });
      fx.shape(cloneAir, { ...frame, name: 'bubbles', color: 'core', color2: 'primary', glow: 0.2,
        p: { phase, calm, bubbles: Math.round(bubbles), charge } });
      fx.sound('pop', { at, pitch: 0.62 + 0.13 * i, volume: 0.34 });
    }
  },
});
