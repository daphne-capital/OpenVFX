import { defineEffect, keys } from '../../core/index.ts';
import { cockpitGlass } from '../../shapes/cockpit-heat-shimmer.ts';

type Builder = Parameters<Parameters<typeof defineEffect>[0]['build']>[0];

function instruments(fx: Builder, calm: boolean) {
  const p = fx.p;
  const turn = Math.PI * 2;
  const phase = (u: number) => turn*u;
  const sway = calm ? 0.16 : 1;
  const heat = p.heat! * sway * Math.sqrt(fx.intensity);
  const close = { size: keys([0, 1], [0.18, 0.97], [0.52, 0.56], [0.85, 0]) };
  const common = {
    phase, heat, frequency: p.ripples!, weight: p.weight!,
    bank: (u: number) => p.bank! * (0.32 + 0.68*sway*Math.sin(phase(u))),
    pitch: (u: number) => sway*0.074*Math.sin(phase(u)*2 + 0.9),
    level: (u: number) => p.power! + sway*0.12*Math.sin(phase(u)*2),
    bars: Math.round(p.bars!), haze: p.haze! * (calm ? 0.35 : 1),
  };
  const glass = { size: p.radius!, dur: 4, close, glow: 0.34 };
  fx.shape(cockpitGlass, {
    ...glass, name: 'heatWaves', color: 'secondary', color2: 'primary', p: { ...common, part: 5 },
  });
  fx.shape(cockpitGlass, {
    ...glass, name: 'bankScale', color: 'primary', color2: 'accent', color3: 'core', p: { ...common, part: 0 },
  });
  fx.shape(cockpitGlass, {
    ...glass, name: 'horizon', color: 'primary', color2: 'core', color3: 'secondary', p: { ...common, part: 1 },
  });
  fx.shape(cockpitGlass, {
    ...glass, name: 'aircraft', color: 'accent', color2: 'core', p: { ...common, part: 2 },
  });
  fx.shape(cockpitGlass, {
    ...glass, name: 'engineTapes', color: 'primary', color2: 'secondary', color3: 'accent', p: { ...common, part: 3 },
  });
  fx.shape(cockpitGlass, {
    ...glass, name: 'lamps', color: 'accent', color2: 'primary', color3: 'core', p: { ...common, part: 4 },
  });
  fx.sound('hum' as Parameters<typeof fx.sound>[0], { loop: true, volume: 0.13, pitch: 0.85 });
}

export default defineEffect({
  id: 'vehicle.cockpit-heat-shimmer',
  title: 'Cockpit indicators in heat haze',
  category: 'vehicle',
  use: 'Centre on the flight display after a heavy engine hit and stop when the cockpit cools.',
  find: {
    en: ['cockpit indicators shimmering through heat', 'heat haze over flight instruments', 'wavering aircraft HUD', 'overheating dashboard gauges', 'artificial horizon mirage'],
    zh: ['热浪中闪烁的座舱指示灯', '驾驶舱仪表热扭曲', '飞机平视显示器', '高温下晃动的人工地平仪'],
  },
  events: ['hit.heavy'],
  timing: 'loop', duration: 4, release: 0.42,
  extent: 2.25, extentMax: 3,
  kind: 'hud', objects: [],
  params: {
    radius: { default: 2.25, min: 1.5, max: 3, about: 'Half-width of the flight display in world units.' },
    heat: { default: 0.046, min: 0.008, max: 0.084, about: 'How far the rising air bends each illuminated stroke.' },
    ripples: { default: 19, min: 10, max: 31, about: 'Spatial frequency of the thermal waves across the glass.' },
    weight: { default: 0.017, min: 0.012, max: 0.026, about: 'Stroke weight of the flight reference and scale markings.' },
    bank: { default: 0.31, min: 0.06, max: 0.65, about: 'Maximum roll angle of the horizon and its pointer in radians.' },
    power: { default: 0.65, min: 0.39, max: 0.86, about: 'Mean power reading on the right tape, balanced against the left.' },
    bars: { default: 9, min: 5, max: 13, about: 'Number of illuminated segments along each engine tape.' },
    haze: { default: 0.53, min: 0.32, max: 0.86, about: 'Visibility of the travelling heat crests behind the instruments.' },
  },
  variants: {
    redline: { about: 'A hot amber warning display buckles at high engine power.', colors: ['#ffb52c', '#ec531d', '#ff3838', '#fff6ce'], params: { power: 0.86, heat: 0.078, haze: 0.78, bars: 12 }, speed: 1.28 },
    nightFlight: { about: 'Fine green instruments sway gently in the cool night air.', colors: ['#65fba9', '#218e79', '#adff42', '#d6ffea'], params: { heat: 0.019, bank: 0.14, weight: 0.013, bars: 6 }, speed: 0.72 },
    steepTurn: { about: 'A broad bank angle and chunky engine bars keep a hard turn readable.', params: { bank: 0.65, bars: 5, weight: 0.024, ripples: 12 }, parts: { lamps: { off: true } } },
  },
  build(fx) { instruments(fx, false); },
  reduced(fx) { instruments(fx, true); },
});
