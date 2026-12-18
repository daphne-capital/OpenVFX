import { defineEffect, ease, fall, keys, ramp } from '../../core/index.ts';
import { ring } from '../../shapes/basic.ts';
import { gearCasting } from '../../shapes/gear-casting.ts';

const duration = 1.35;
type Builder = Parameters<Parameters<typeof defineEffect>[0]['build']>[0];

function assemble(fx: Builder, calm: boolean) {
  const { radius, pieces, travel, twist, seat, tooth, sparks, bore } = fx.p as Record<'radius' | 'pieces' | 'travel' | 'twist' | 'seat' | 'tooth' | 'sparks' | 'bore', number>;
  const clock = seat / duration;
  const move = calm ? 0.22 : 1;
  const close = (u: number) => Math.max(0, 1 - Math.pow(u / clock, 3));
  const gap = (u: number) => move * travel * (close(u) + 0.045 * Math.max(0, 1 - Math.abs(u - clock - 0.04) / 0.04));
  const turn = (u: number) => move * twist * (Math.min(1, u / clock) ** 2 +
    0.34 * ease.outCubic(Math.max(0, Math.min(1, (u - clock) / 0.38))));
  const scale = keys([0, 0.36], [0.09, 1], [clock, 1], [clock + 0.04, 1.05],
    [clock + 0.11, 1], [0.72, 1], [0.8, 0.91], [0.93, 0], [1, 0]);
  const polish = keys([0, -1.5], [clock, -1.3], [clock + 0.27, 1.35], [1, 1.5]);

  fx.shape(ring, {
    name: 'shock', at: seat, dur: 0.32, size: radius * 1.51, glow: 0.35,
    color: fx.recoloured('shock') ? 'accent' : 'gold', color2: 'core',
    p: { radius: ramp(0.46, 0.94, ease.outCubic), width: ramp(0.08, 0, ease.out) },
  });
  for (const name of ['segments', 'hub']) {
    const hub = name === 'hub';
    const dyed = fx.recoloured(name);
    fx.shape(gearCasting, {
      name, dur: duration, size: u => radius * scale(u) * (hub ? 0.328 : 1 + gap(u)),
      color: dyed ? 'primary' : 'gold', color2: dyed ? 'secondary' : 'gold', color3: dyed ? 'accent' : 'core',
      glow: 0,
      p: { pieces: Math.round(pieces), turn, gap: hub ? 0 : gap, tooth, collar: hub ? 1 : 0, bore, polish, aged: dyed ? 0 : 1 },
    });
  }
  fx.sprites({
    name: 'sparks', at: seat, sprite: 'spark', count: sparks * fx.intensity, life: [0.16, 0.38],
    dir: 0, spread: Math.PI * 2, speed: [5.2 * radius * move, 8.3 * radius * move], drag: 4, gravity: 4,
    size: [0.045, 0.078], aspect: [1.8, 3.7], sizeOver: fall(0.22),
    color: fx.recoloured('sparks') ? ['accent', 'primary', 'secondary'] : ['core', 'gold'], glow: 0.65,
  });
  fx.sound('hit', { at: seat });
  fx.feel({ at: seat, shake: 0.09, hitstop: 22 });
  fx.signal('locked', seat);
}

export default defineEffect({
  id: 'tech.bronze-gear-snap', title: 'Bronze gear pieces snap together', category: 'tech',
  use: 'Play at the axle of a repaired mechanism as its toothed sections lock onto the hub.',
  find: {
    en: ['bronze gear pieces snap together', 'cogwheel assembly', 'clockwork repair', 'mechanical crafting', 'gear fragments click into place'],
    zh: ['青铜齿轮碎片拼合', '齿轮组装', '机械修复', '齿轮咔哒扣合'],
  },
  events: ['hit.heavy'], timing: 'once', duration, extent: 2.05, extentMax: 2.85,
  kind: 'figure', objects: ['segments', 'hub'],
  params: {
    radius: { default: 1.16, min: 0.82, max: 1.45, about: 'Size of the assembled wheel in world units.' },
    pieces: { default: 6, min: 4, max: 8, about: 'Number of castings, each bearing two teeth.' },
    travel: { default: 0.56, min: 0.26, max: 0.85, about: 'Starting separation in wheel radii.' },
    twist: { default: 0.74, min: 0.12, max: 1.6, about: 'Radians of rotation on the way into the lock.' },
    seat: { default: 0.49, min: 0.33, max: 0.68, about: 'Seconds before the castings strike the hub.' },
    tooth: { default: 0.16, min: 0.1, max: 0.22, about: 'Depth of the gaps between teeth.' },
    sparks: { default: 20, min: 7, max: 36, about: 'Number of sparks thrown off by the lock.' },
    bore: { default: 0.32, min: 0.18, max: 0.45, about: 'Axle opening as a fraction of the collar size.' },
  },
  variants: {
    pocketWatch: { about: 'A small fine-toothed wheel for delicate repairs.', scale: 0.72, speed: 1.3, params: { pieces: 8, sparks: 8, tooth: 0.11 } },
    ironworks: { about: 'A heavy steel cog seats slowly in a shower of sparks.', colors: ['#91a3ba', '#344869', '#ffcb73'], params: { pieces: 4, seat: 0.65, sparks: 34, tooth: 0.21 } },
    verdigris: { about: 'A weathered copper mechanism winds into place with a long turn.', colors: ['#c57c47', '#346964', '#9dfad5'], params: { travel: 0.8, twist: 1.5, pieces: 5 } },
  },
  build(fx) { assemble(fx, false); },
  reduced(fx) { assemble(fx, true); },
});
