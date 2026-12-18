import { defineEffect, keys } from '../../core/index.ts';
import { climateWorld, climateSun, climateBank } from '../../shapes/climate-globe.ts';

type Painter = Parameters<Parameters<typeof defineEffect>[0]['build']>[0];

function paint(fx: Painter, calm: boolean) {
  const { radius, ice, tilt, sun, rays, cloud, rain, swing } = fx.p as Record<'radius' | 'ice' | 'tilt' | 'sun' | 'rays' | 'cloud' | 'rain' | 'swing', number>;
  const k = radius * Math.sqrt(fx.intensity);
  const tau = 2 * Math.PI;
  const year = (u: number) => Math.sin(u * tau);
  const season = (u: number) => year(u) * swing * (calm ? 0.16 : 1);
  const close = { size: keys([0, 1], [0.18, 0.94], [0.68, 0], [1, 0]) };
  const dur = 6;

  fx.shape(climateSun, {
    name: 'sun', dur, close, color: 'accent', color2: 'core', glow: 0.12,
    size: 1.67*k,
    p: { radius: u => sun*(1 + season(u)*0.85), rays: Math.round(rays), angle: u => calm ? 0 : u*tau/Math.round(rays)*2,
      reach: u => 0.81 + 0.38*season(u) },
  });
  fx.shape(climateWorld, {
    name: 'planet', dur, close, size: k, color: 'primary', color2: 'secondary', color3: 'core', glow: 0,
    p: { ice, tilt, turn: u => calm ? 0 : tau*u, season },
  });

  // The drops spread under the bank before gravity bends their paths down.
  for (let i = -2; i <= 2; i++) {
    const drift = (0.53 + i*0.68)*cloud*k;
    fx.sprites({
      name: 'showers', sprite: 'spark', rate: rain * fx.intensity / 5,
      dir: drift < 0 ? Math.PI : 0, spread: 0.06,
      speed: [0.86*Math.abs(drift), 1.14*Math.abs(drift)],
      life: [0.42, 0.5], gravity: (calm ? 5.6 : 9.2)*k,
      size: [0.041*k, 0.058*k], aspect: [1.7, 2.35],
      color: ['core', 'accent', 'primary'], glow: 0.18,
      sizeOver: keys([0, 0], [0.4, 1], [0.79, 0.95], [1, 0]),
      close: { size: keys([0, 1], [0.31, 0], [1, 0]) },
    });
  }
  fx.shape(climateBank, {
    name: 'cloud', dur, close, size: 1.2*k, color: 'core', color2: 'secondary', color3: 'accent', glow: 0,
    p: { breadth: cloud, front: u => 0.28*cloud - 0.55*season(u), billow: u => 0.49 - 0.66*season(u) },
  });
  fx.sound('rain', { loop: true, volume: 0.28 });
}

export default defineEffect({
  id: 'weather.climate-globe',
  title: 'Climate globe',
  category: 'weather',
  use: 'Center this cycling globe on a world map or planet card to show the changing balance of sunshine, rainfall and polar ice.',
  find: {
    en: ['climate', 'global climate', 'climate zones', 'seasonal climate cycle', 'planetary weather', 'sun and rain globe', 'polar ice caps'],
    zh: ['气候', '全球气候', '气候带', '季节变化', '日照降雨', '极地冰盖', '气候地球仪'],
  },
  events: ['weather.rain'],
  timing: 'loop', duration: 6, release: 0.55,
  extent: 2.4, extentMax: 3.65,
  kind: 'sky', objects: ['planet'],
  params: {
    radius: { default: 1.55, min: 1, max: 2.05, about: 'Scale of the world and its weather system in world units.' },
    ice: { default: 0.21, min: 0.09, max: 0.45, about: 'How far the ice sheets extend from the poles toward the equator.' },
    tilt: { default: 0.3, min: -0.58, max: 0.65, about: 'Inclination of the planet axis in radians.' },
    sun: { default: 0.59, min: 0.41, max: 0.78, about: 'Size of the sun relative to the globe.' },
    rays: { default: 9, min: 5, max: 13, about: 'Number of spokes around the sun.' },
    cloud: { default: 0.7, min: 0.48, max: 0.93, about: 'Breadth of the cloud bank and its curtain of rain.' },
    rain: { default: 32, min: 12, max: 64, about: 'Number of raindrops shed per second.' },
    swing: { default: 0.11, min: 0.03, max: 0.18, about: 'Seasonal swing of the snow line, sun size and storm front.' },
  },
  variants: {
    monsoon: { about: 'A wide storm front pours rain over a warm tropical ocean.', colors: ['#48c99c', '#2056ac', '#ffbc4a', '#e5faff'], params: { cloud: 0.93, rain: 64, sun: 0.44, ice: 0.1 } },
    polar: { about: 'Large ice sheets spread across a slowly turning cold world.', colors: ['#5fc6dd', '#334781', '#ff96af', '#e4ffff'], speed: 0.65, params: { ice: 0.45, tilt: -0.4, cloud: 0.5, rain: 14 } },
    arid: { about: 'A broad blazing sun presides over a dry world with little cloud cover.', colors: ['#f4c369', '#a74a31', '#ff8826', '#fff1ba'], params: { sun: 0.78, rays: 12, ice: 0.09, cloud: 0.48 }, parts: { showers: { off: true } } },
  },
  build(fx) { paint(fx, false); },
  reduced(fx) { paint(fx, true); },
});
