import { defineEffect, ease, fall } from '../../core/index.ts';

type Builder = Parameters<Parameters<typeof defineEffect>[0]['build']>[0];

function scrape(fx: Builder, calm: boolean) {
  const p = fx.p;
  const k = Math.sqrt(fx.intensity);
  const c = Math.cos(p.tilt!), d = Math.sin(p.tilt!);
  const plane = (x: number, y: number): [number, number] => [k * (x * c - y * d), k * (x * d + y * c)];
  const weight = k * p.width!;
  const phase = p.tilt! * 2;
  const taper = (s: number) => Math.sin(Math.PI * s) ** 0.65;

  // The two shoulders meet at the crown, then bow in to a point below the scrape.
  for (const side of [-1, 1]) {
    for (const inset of [1, 0.82]) {
      fx.ribbon({
        name: 'shield', dur: 0.65, color: inset === 1 ? ['accent', 'primary', 'secondary'] : 'secondary',
        taper: () => 1,
        width: u => weight * (inset === 1 ? 1.15 : 0.42) * fall(0.5)(u),
        path: (s, u) => {
          const t = Math.max(0, (s - 0.25) / 0.75);
          const x = s < 0.25 ? 4 * s : 1 - t ** 3.5;
          const y = s < 0.25 ? 1 - 0.22 * Math.sin(2 * Math.PI * s) : 0.78 - 1.95 * t;
          const recoil = calm ? 0 : 0.075 * Math.sin(Math.PI * ease.outCubic(u));
          return plane(-0.62 + side * x * inset * 0.65 - recoil, y * inset);
        },
      });
    }
    fx.ribbon({
      name: 'shield', dur: 0.52, color: ['primary', 'accent', 'primary'],
      width: u => 1.6 * weight * fall(0.26)(u), taper,
      path: s => plane(-0.62 + side * 0.21 * (1 - Math.abs(2 * s - 1)), 0.52 - 1.09 * s),
    });
  }

  // The contact slides up the bevel. Each wave remembers where it broke free.
  const count = Math.round(p.count!);
  for (let i = 0; i < count; i++) {
    const order = i / (count - 1);
    const launch = order * p.slide!;
    const offset = (order - 0.5) * (calm ? 0.16 : 0.7);
    const crest = (s: number, u: number, lip: number): [number, number] => {
      const travel = calm ? 0.46 + 0.15 * u - order * 0.29 : 1 - (1 - u) ** 1.65;
      const radius = 0.12 + p.radius! * travel - lip;
      const sweep = calm ? 0 : p.swing! * Math.sin(5.4 * (u + launch) - 0.7);
      const span = (0.65 + 0.35 * ease.outCubic(u)) * fall(0.66)(u);
      const angle = (s - 0.5) * p.spread! * span + sweep;
      const r = radius * (1 + 0.018 * Math.sin(9 * s + phase + i - 4 * u));
      return plane(r * Math.cos(angle), offset + r * Math.sin(angle));
    };
    const swell = (u: number) => p.width! * (0.45 + 0.85 * ease.outCubic(Math.min(1, u * 4))) * fall(0.44)(u);
    fx.ribbon({
      name: 'ripples', at: launch, dur: 0.58, color: ['secondary', i % 2 ? 'accent' : 'primary', 'secondary'],
      path: (s, u) => crest(s, u, 0), width: u => k * swell(u), taper,
    });
    fx.ribbon({
      name: 'crests', at: launch, dur: 0.58, color: ['primary', 'core', 'accent'],
      path: (s, u) => crest(0.13 + 0.51 * s + 0.22 * u, u, 0.84 * swell(u)),
      width: u => 0.41 * k * swell(u), taper,
    });
  }

  for (const side of [-1, 1]) {
    fx.ribbon({
      name: 'gouge', dur: p.slide! + 0.16, color: ['accent', 'core', 'primary'], taper,
      width: u => weight * (side === 1 ? 1.7 : 0.7) * fall(0.48)(u),
      path: (s, u) => plane(0.09 * side + (s - 0.5) * 0.27, (s - 0.5) * 1.55 + (calm ? 0 : 0.68 * (u - 0.5))),
    });
  }
  fx.sprites({
    name: 'sparks', sprite: 'spark', count: p.sparks! * fx.intensity, emit: p.slide! * 0.75,
    dir: p.tilt! + 1.47, spread: 1.24, speed: calm ? [0.6, 1.7] : [4.5, 8.6], gravity: 5, drag: 2.8,
    size: [0.065, 0.105], aspect: [1.9, 3.9], life: [0.21, 0.44], sizeOver: fall(0.22),
    color: ['core', 'accent', 'secondary'], glow: 0.75,
  });
  fx.feel({ shake: 0.09 });
  fx.sound('hit');
}

export default defineEffect({
  id: 'shield.scrape-fan',
  title: 'Shield scrape ripple fan',
  category: 'shield',
  use: 'Place at the glancing contact on a tilted shield to send a fan of ripples out from the scraped rim.',
  find: {
    en: ['tilted shield scrape ripple fan', 'glancing shield block', 'barrier scrape', 'parry wave fan'],
    zh: ['倾斜盾牌擦击波纹扇', '盾沿擦击', '格挡扇形涟漪'],
  },
  events: ['hit.heavy'],
  timing: 'once', duration: 1,
  extent: 2.45, extentMax: 3.25, center: [0.3, 0],
  kind: 'rings', objects: ['shield'], elemental: true,
  params: {
    count: { default: 4, min: 3, max: 6, about: 'Number of wave fronts shed by the scrape.' },
    radius: { default: 2.32, min: 1.6, max: 2.85, about: 'Distance a ripple travels from the rim.' },
    width: { default: 0.14, min: 0.09, max: 0.18, about: 'Thickness of the waves and shield trim.' },
    tilt: { default: -0.36, min: -0.68, max: 0.38, about: 'Angle of the shield normal in radians.' },
    spread: { default: 1.7, min: 1.1, max: 2.35, about: 'Full opening of the fan in radians.' },
    swing: { default: 0.19, min: 0, max: 0.62, about: 'Sideways sweep in radians, 0 for straight travel.' },
    slide: { default: 0.32, min: 0.23, max: 0.4, about: 'Seconds taken to slide along the rim and release all waves.' },
    sparks: { default: 13, min: 4, max: 23, about: 'Number of sparks kicked up along the bevel.' },
  },
  variants: {
    waterFan: {
      about: 'A broad fan of swinging water ripples without the metal or sparks for a swishing wake.',
      colors: ['#29b6ec', '#1664b7', '#68f4de', '#e0ffff'], speed: 0.74,
      params: { tilt: 0, spread: 2.12, swing: 0.61, slide: 0.4, count: 5 },
      parts: { shield: { off: true }, sparks: { off: true }, gouge: { off: true } },
      shake: 0,
    },
    glancing: {
      about: 'A quick shallow scrape throws a narrow spray up past the shield.',
      params: { tilt: 0.32, count: 3, spread: 1.1, width: 0.1, sparks: 20 }, speed: 1.3,
    },
    tower: {
      about: 'A heavy gold guard sends thick, slow waves across a broad arc.',
      colors: ['#ffb239', '#c65229', '#ffe580'], speed: 0.82,
      params: { spread: 2.28, radius: 2.77, width: 0.18, tilt: -0.12, sparks: 6 },
    },
  },
  build(fx) { scrape(fx, false); },
  reduced(fx) { scrape(fx, true); },
});
