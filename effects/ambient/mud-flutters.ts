import { defineEffect, keys, TAU } from '../../core/index.ts';
import type { Fx, Vec2 } from '../../core/index.ts';
import { bankMoth, mudBank } from '../../shapes/mud-flutters.ts';

type Params = 'count' | 'size' | 'spread' | 'height' | 'flutter' | 'grain' | 'weave' | 'shine';

function fluttering(fx: Fx<Params>, calm: boolean) {
  const { count, size, spread, height, flutter, grain, weave, shine } = fx.p;
  const close = { size: keys([0, 1], [0.33, 0], [1, 0]) };
  fx.shape(mudBank, {
    name: 'ground', space: 'ground', size: 2.2, glow: 0,
    close: { size: keys([0, 1], [0.21, 0.95], [0.73, 0], [1, 0]) },
    color: fx.recoloured('ground') ? 'primary' : 'gold', color2: 'secondary', color3: 'accent',
    p: { grain, weave, earth: fx.recoloured('ground') ? 0 : 1 },
  });

  const total = Math.max(1, Math.round(count * Math.sqrt(fx.intensity)));
  const turn = fx.rand.angle();
  const insects: (() => void)[] = [];
  for (let i = 0; i < total; i++) {
    const phase = fx.rand.angle();
    const angle = turn + i * 2.4;
    const radius = spread * Math.sqrt((i + 0.25) / total);
    const scale = size * (0.78 + fx.rand.next() * 0.32);
    const beats = calm ? 2 : Math.round(flutter * (0.8 + fx.rand.next() * 0.4));
    const beat = (u: number) => 0.72 + (calm ? 0.07 : 0.28) * Math.sin(TAU * beats * u + phase);
    const drift = calm ? 0.045 : 0.23;
    const path = (u: number): Vec2 => [
      radius * Math.cos(angle) + drift * Math.sin(2 * TAU * u + phase),
      radius * Math.sin(angle) * 0.78 + drift * 0.73 * Math.sin(3 * TAU * u + phase),
    ];
    const lift = (u: number) => height * (0.65 + (calm ? 0.08 : 0.35) * Math.sin(TAU * u + phase));
    const rot = (u: number) => angle + 0.8 + drift * 3.2 * Math.cos(TAU * u + phase);
    const shadow = fx.recoloured('shadows') ? 'secondary' : 'dark';
    fx.shape(bankMoth, {
      name: 'shadows', space: 'ground', pos: path, size: u => scale * (1.2 + 0.35 * lift(u)), rot,
      color: shadow, color2: shadow, color3: shadow, glow: 0, p: { span: beat }, close,
    });
    insects.push(() => fx.shape(bankMoth, {
      name: 'insects', pos: u => {
        const [x, y] = path(u);
        return [x - 0.41 * lift(u), y + lift(u)];
      },
      rot, size: scale, color: 'primary', color2: 'accent', color3: 'core', glow: shine,
      p: { span: beat, light: shine }, close,
    }));
  }
  for (const draw of insects) draw();
  fx.sound('charge', { loop: true, pitch: 1.6, volume: 0.1 });
}

export default defineEffect({
  id: 'ambient.mud-flutters',
  title: 'Fluttering insect shadows on mud',
  category: 'ambient',
  use: 'Place on damp ground to show moths bobbing above the shifting shadows of their wings.',
  find: {
    en: ['fluttering insect shadows on mud', 'moths over wet soil', 'bugs casting shadows'],
    zh: ['泥地上的昆虫翅影', '飞蛾振翅', '虫影'],
  },
  events: ['ambient.fireflies'],
  timing: 'loop', duration: 3, release: 0.6, extent: 2.2, extentMax: 2.55,
  kind: 'flock', objects: ['ground'],
  params: {
    count: { default: 5, min: 2, max: 7, about: 'Number of insects casting shadows.' },
    size: { default: 0.34, min: 0.21, max: 0.41, about: 'Half span of the open wings.' },
    spread: { default: 1.18, min: 0.65, max: 1.35, about: 'Radius of the feeding group.' },
    height: { default: 0.67, min: 0.28, max: 0.95, about: 'Peak separation between insects and their shadows.' },
    flutter: { default: 12, min: 5, max: 17, about: 'Wing beats in each flight cycle.' },
    grain: { default: 4, min: 2, max: 9, about: 'Number of muddy ridges or checks across half the ground.' },
    weave: { default: 0, min: 0, max: 1, about: 'Blend from plain mud at zero to woven fabric at one.' },
    shine: { default: 0.22, min: 0, max: 1, about: 'Glow around the wings, with 0 for none.' },
  },
  variants: {
    glowingCloth: {
      about: 'Luminous moths lift away from folds of indigo fabric.',
      params: { weave: 1, height: 0.95, shine: 1, grain: 7 },
      parts: { ground: { colors: ['#5c559e', '#252044', '#8174ab'] }, insects: { colors: ['#fff669', '#96ff7c', '#ffffff'] } },
    },
    dusk: {
      about: 'Three broad moths beat their wings slowly above red clay at dusk.',
      params: { count: 3, size: 0.34, flutter: 6 }, colors: ['#ed965a', '#663231', '#ffdba1'],
    },
    shadowsOnly: {
      about: 'A crowd of tiny shadows crosses the bank below unseen insects.',
      params: { count: 7, size: 0.28 }, parts: { insects: { off: true } },
    },
  },
  build: fx => fluttering(fx, false),
  reduced: fx => fluttering(fx, true),
});
