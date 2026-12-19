import { defineEffect, ease, fall, keys } from '../../core/index.ts';
import { frozenPane, sightPosts, thawLip } from '../../shapes/crosshair-thaw.ts';

export default defineEffect({
  id: 'ice.crosshair-thaw',
  title: 'Crosshair melts a circle in ice',
  category: 'ice',
  use: 'Play at the aim point when a heated sight clears a round window through a frozen lens.',
  find: {
    en: ['crosshair melts circle in ice', 'heated reticle', 'defrost scope', 'thaw a circular sight hole', 'clear frozen lens', 'ice melting around aim point'],
    zh: ['准星融化冰层', '冰面融出圆孔', '瞄准镜除霜', '准心周围冰雪消融'],
  },
  events: ['debuff.clear', 'ui.ready'],
  timing: 'once', duration: 1.75, extent: 2.25, extentMax: 3.15,
  kind: 'hud', objects: ['crosshair'], elemental: true,
  params: {
    radius: { default: 2.2, min: 1.45, max: 3.1, about: 'Half-size of the frozen patch in units.' },
    aperture: { default: 0.56, min: 0.39, max: 0.69, about: 'Radius of the clear window as a share of the patch radius.' },
    thaw: { default: 0.72, min: 0.39, max: 0.96, about: 'Seconds from first contact to a clear sight picture.' },
    crystals: { default: 3.8, min: 2.2, max: 6, about: 'Frost crystals per radius of glass.' },
    lip: { default: 0.055, min: 0.028, max: 0.092, about: 'Width of the wet bevel relative to the ice radius.' },
    sight: { default: 0.32, min: 0.23, max: 0.43, about: 'Reach of the four crosshair arms relative to the patch radius.' },
    gap: { default: 0.26, min: 0.17, max: 0.38, about: 'Clearance between the aiming dot and each post in sight radii.' },
    beads: { default: 12, min: 4, max: 24, about: 'Number of meltwater beads shed from the upper lip.' },
  },
  variants: {
    sniper: {
      about: 'A fine reticle holds on a narrow opening while thick glacier ice slowly gives way.',
      params: { aperture: 0.41, sight: 0.23, gap: 0.38, thaw: 0.94, crystals: 2.4, beads: 6 },
      colors: ['#8cdbff', '#245b92', '#dcfaff', '#ffffff'],
    },
    thermal: {
      about: 'A hot amber sight cuts a broad window in a hurry and sheds a heavy shower of water.',
      params: { aperture: 0.67, sight: 0.4, thaw: 0.42, beads: 22, lip: 0.085 },
      parts: { crosshair: { colors: '#ff6b19' }, meltEdge: { colors: ['#ffbb45', '#ff6020', '#fff3ba'] } },
    },
    visor: {
      about: 'A wide patch of fine frost clears over the game’s own visor markings.',
      params: { radius: 2.85, crystals: 5.8, lip: 0.032, aperture: 0.64 }, parts: { crosshair: { off: true } },
    },
  },
  build(fx) {
    const { radius, aperture, thaw, crystals, lip, sight, gap, beads } = fx.p as Record<
      'radius' | 'aperture' | 'thaw' | 'crystals' | 'lip' | 'sight' | 'gap' | 'beads', number>;
    const size = radius * Math.sqrt(fx.intensity);
    const turn = fx.rand.angle();
    const dur = 1.6;
    const phase = (t: number) => Math.min(1, Math.max(0, (t - 0.1) / thaw));
    const hole = (t: number) => 0.025 + (aperture - 0.025) * ease.out(phase(t));
    const drain = (u: number) => ease.inOut(Math.max(0, (u - 0.69) / 0.31));
    const open = (u: number) => hole(u * dur) + (1.02 - aperture) * drain(u);
    const appear = (u: number) => size * (0.82 + 0.18 * ease.out(Math.min(1, u * 9)));
    const coolGlass = fx.look.solid > 0 && !fx.recoloured('ice');
    fx.shape(frozenPane, {
      name: 'ice', size: appear, dur, glow: 0,
      color: coolGlass ? 'accent' : 'primary', color2: 'secondary', color3: coolGlass ? 'primary' : 'accent',
      p: { turn, open, grain: crystals, shade: coolGlass ? 0.58 : 1 },
    });
    fx.shape(thawLip, {
      name: 'meltEdge', size: appear, dur, color: 'primary', color2: 'secondary', color3: 'core', glow: 0.35,
      p: { turn, open, lip, strength: u => (0.45 + 0.55 * Math.min(1, u * 5)) * (1 - drain(u)) },
    });

    // Emit from the current upper arc, not the final hole. Gravity takes the
    // beads into the clear area; each cohort starts after the preceding one.
    for (let i = 0; i < 4; i += 1) {
      const at = 0.1 + thaw * (0.38 + i * 0.19);
      fx.sprites({
        name: 'meltwater', sprite: 'mote', at, emit: 0.075, count: Math.round(beads * fx.intensity / 4),
        from: { shape: 'arc', r: size * hole(at), a0: 0.52, a1: Math.PI - 0.52 },
        life: [0.27, 0.47], speed: 0, gravity: size * 5.5, velocityStretch: 0.25,
        size: [size * 0.018, size * 0.038], sizeOver: fall(0.5), color: ['core', 'primary', 'secondary'], glow: 0.22,
      });
    }
    const focus = fx.reduced ? keys([0, 1], [0.8, 1], [1, 0])
      : keys([0, 0.65], [0.08, 1.12], [0.17, 1], [0.8, 1], [0.94, 0.22], [1, 0]);
    fx.shape(sightPosts, {
      name: 'crosshair', size: u => size * sight * focus(u), dur: 1.66, glow: 0,
      color: 'core', color2: 'accent', color3: 'ink', p: { gap: u => gap + 0.09 * (1 - phase(u * 1.66)), weight: 0.095 },
    });
    fx.sound('hit', { at: 0.1, pitch: 1.65, volume: 0.18 });
  },
});
