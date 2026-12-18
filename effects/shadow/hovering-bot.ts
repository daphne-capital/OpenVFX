import { defineEffect } from '../../core/index.ts';
import { patrolBot, patrolShadow, patrolWash } from '../../shapes/hovering-bot.ts';

const patrol = (calm: boolean): NonNullable<Parameters<typeof defineEffect>[0]['build']> => fx => {
  const { radius, depth, altitude, bob, hull, footprint, wash, beats } = fx.p as Record<
    'radius' | 'depth' | 'altitude' | 'bob' | 'hull' | 'footprint' | 'wash' | 'beats', number>;
  const tau = 2 * Math.PI;
  const phase = fx.rand.range(0, tau);
  const travel = calm ? 0.12 : 1;
  const angle = (u: number) => tau * u + phase;
  const sweep = (u: number) => Math.sin(angle(u)) * travel;
  const cycle = (u: number) => Math.cos(angle(u)) * travel;
  const heave = (u: number) => Math.sin(Math.round(beats) * tau * u + phase) * travel;
  const span = Math.max(radius + 1.17 * hull * footprint * wash, altitude + depth + bob + 0.84 * hull);
  const k = Math.sqrt(fx.intensity);
  const close = { size: (u: number) => Math.max(0, 1 - u * 1.35) ** 2 };
  const x = (u: number) => radius * sweep(u) / span;
  const y = (u: number) => depth * cycle(u) / span;
  const unit = (u: number) => hull * (1 - 0.09 * cycle(u)) / span;
  const cast = (u: number) => unit(u) * footprint * (1 - 0.1 * heave(u));
  const floor = { x, y, depth: 0.56, skew: (u: number) => 0.16 * cycle(u) };

  fx.shape(patrolShadow, {
    name: 'shadow', space: 'ground', size: span * k, close, color: 'dark', color2: 'secondary', glow: 0,
    p: { ...floor, unit: cast, lift: u => 0.5 + 0.5 * heave(u) },
  });
  fx.shape(patrolWash, {
    name: 'downwash', space: 'ground', size: span * k, close, color: 'primary', color2: 'accent', glow: 0.35,
    p: { ...floor, unit: u => cast(u) * wash, turn: u => calm ? 0.35 : angle(u) * 2 },
  });
  fx.shape(patrolBot, {
    name: 'bot', size: span * k, close, color: 'primary', color2: 'secondary', color3: 'accent', glow: 0,
    p: {
      x, y: u => y(u) + (altitude + bob * heave(u)) / span, unit,
      bank: u => -0.16 * cycle(u), look: cycle,
      blink: u => calm ? 1 : 1 - 0.83 * Math.max(0, Math.cos(angle(u) - 1.4)) ** 64,
      thrust: u => 1.18 + 0.43 * heave(u) + 0.22 * travel * Math.sin(8 * tau * u),
    },
  });
  fx.sound('hit', { volume: 0.12, pitch: 1.6 });
};

export default defineEffect({
  id: 'shadow.hovering-bot',
  title: 'Hovering bot with circling shadow',
  category: 'shadow',
  kind: 'shadow',
  objects: ['bot'],
  use: 'Place at the centre of a patrol to send a small hovering robot around it with a matching shadow on the floor.',
  find: {
    en: ['hovering bot circling floor shadow', 'hover drone patrol', 'orbiting robot ground shadow', 'floating scout companion', 'drone downwash'],
    zh: ['悬浮机器人绕圈投影', '无人机巡逻', '地面阴影', '环绕飞行的机械伙伴', '悬停气流'],
  },
  events: ['spawn.enemy'],
  timing: 'loop', duration: 4, release: 0.48,
  extent: 2.14, extentMax: 2.95,
  params: {
    radius: { default: 0.86, min: 0.28, max: 1.24, about: 'Sideways reach of the patrol from its centre.' },
    depth: { default: 0.31, min: 0.13, max: 0.48, about: 'How far the patrol goes upstage and downstage.' },
    altitude: { default: 1.09, min: 0.88, max: 1.42, about: 'Height of the scout above its shadow.' },
    bob: { default: 0.13, min: 0.04, max: 0.21, about: 'How far the scout rises on each engine beat.' },
    hull: { default: 0.72, min: 0.5, max: 0.88, about: 'Size of the bot including its twin engines.' },
    footprint: { default: 0.96, min: 0.73, max: 1.12, about: 'Size of the projected shadow relative to the hull.' },
    wash: { default: 1.1, min: 0.9, max: 1.32, about: 'Spread of the reflected engine light around the shadow.' },
    beats: { default: 3, min: 1, max: 5, about: 'Number of gentle climbs per circuit, rounded to a whole beat.' },
  },
  variants: {
    sentry: { about: 'A heavy amber guard keeps close to its post.', colors: ['#ffad36', '#903717', '#fff5ac'], params: { hull: 0.86, radius: 0.32, beats: 1, bob: 0.06 } },
    courier: { about: 'A small mint courier flies a quick wide circuit.', colors: ['#37f0be', '#2251a6', '#fcffdc'], speed: 1.45, params: { radius: 1.22, hull: 0.54, altitude: 0.96 } },
    nightWatch: { about: 'A high violet lookout patrols without throwing light on the floor.', colors: ['#aa86ff', '#482885', '#ffe481'], parts: { downwash: { off: true } }, params: { altitude: 1.36, footprint: 0.78, depth: 0.19 } },
  },
  build: patrol(false),
  reduced: patrol(true),
});
