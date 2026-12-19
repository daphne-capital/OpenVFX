import { clamp01, defineEffect } from '../../core/index.ts';
import { braidedMat, curledTabby, fanProjection } from '../../shapes/fan-catnap.ts';

export default defineEffect({
  id: 'shadow.fan-catnap', title: 'Fan shadows over a sleeping cat', category: 'shadow',
  use: 'Center on a sunny resting spot to sweep ceiling fan shadows over a cat curled up on a woven mat.',
  find: {
    en: ['fan shadows cross sleeping cat', 'ceiling fan shade', 'rotating blade shadows', 'tabby asleep on a rug', 'catnap in sunlight'],
    zh: ['吊扇影子掠过睡猫', '旋转的扇叶投影', '猫咪在草席上午睡', '阳光下打盹的猫'],
  },
  timing: 'loop', duration: 4, release: 0.6, events: ['debuff.sleep'],
  extent: 2.1, extentMax: 2.73, kind: 'shadow', objects: ['mat', 'cat'],
  params: {
    radius: { default: 2.1, min: 1.5, max: 2.73, about: 'Half-width of the resting spot in world units.' },
    catSize: { default: 1, min: 0.75, max: 1.1, about: 'Size of the curled tabby relative to its mat.' },
    blades: { default: 3, min: 2, max: 5, about: 'Number of paddles casting shadows.' },
    passes: { default: 4, min: 2, max: 7, about: 'Number of blade passes in one four-second loop.' },
    breadth: { default: 0.15, min: 0.085, max: 0.21, about: 'Half-width of a blade near its tip.' },
    shade: { default: 0.49, min: 0.29, max: 0.63, about: 'Depth of shade at the center of each moving shadow.' },
    hubHeight: { default: 0.44, min: 0.31, max: 0.57, about: 'Height of the projected spindle above the center of the mat.' },
  },
  variants: {
    siesta: { about: 'A slow two-blade fan shades a large ginger cat in afternoon sun.',
      colors: ['#e88735', '#643245', '#ffdc92', '#fff3d6'], params: { blades: 2, breadth: 0.21, passes: 2, catSize: 1.09 } },
    moonlight: { about: 'Five thin shadows glide over a silver kitten on a cool blue rug.',
      colors: ['#aadaf1', '#333260', '#6086ce', '#f2efff'], params: { blades: 5, breadth: 0.09, catSize: 0.79, shade: 0.37, passes: 6 } },
    lowFan: { about: 'A low spindle casts four bold shadows close to the cat’s ears.',
      params: { blades: 4, hubHeight: 0.31, shade: 0.61, breadth: 0.18, passes: 3 } },
  },
  build(fx) {
    const { radius, catSize, blades, passes, breadth, shade, hubHeight } = fx.p as
      Record<'radius' | 'catSize' | 'blades' | 'passes' | 'breadth' | 'shade' | 'hubHeight', number>;
    const count = Math.round(blades);
    const pitch = 2 * Math.PI / count;
    const phase = fx.rand.range(0, pitch);
    const breath = fx.rand.range(0, 2 * Math.PI);
    const calm = fx.reduced;
    const close = { size: (u: number) => 1 - clamp01(u * 1.25) ** 2 * (3 - 2 * clamp01(u * 1.25)) };
    const size = radius * Math.sqrt(fx.intensity);
    fx.shape(braidedMat, { name: 'mat', size, close, color: 'accent', color2: 'secondary', color3: 'core', glow: 0 });
    fx.shape(curledTabby, { name: 'cat', size, close, color: 'primary', color2: 'secondary', color3: 'core', glow: 0,
      p: { zoom: catSize, rise: u => (calm ? 0.004 : 0.016) * Math.sin(4 * Math.PI * u + breath) } });
    // Identical blades line up after each whole blade pitch, even for a partial turn.
    fx.shape(fanProjection, { name: 'shadow', size, close, color: 'secondary', color2: 'dark', glow: 0,
      p: { count, breadth, hub: hubHeight, depth: shade * (calm ? 0.75 : 1),
        angle: u => phase + (calm ? 0.08 * Math.sin(2 * Math.PI * u) : pitch * Math.round(passes) * u) } });
    fx.sound('whoosh', { loop: true, volume: 0.07, pitch: 0.58 });
  },
});
