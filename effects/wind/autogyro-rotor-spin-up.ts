import { bump, defineEffect, keys, TAU } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { bladeTipSmear, rotorBlurDisc, rotorHub } from '../../shapes/wind-autogyro-rotor-spin-up.ts';

type Param =
  | 'tipSmearLength'
  | 'spinRampRate'
  | 'blurSoftness'
  | 'rotorRadius'
  | 'bladeCount'
  | 'discTilt'
  | 'tipGlints'
  | 'washRate';

/**
 * Autogyro rotor spin-up: distinct blades stretch into lengthening ghost tip-smear arcs as the
 * rotor head accelerates, merging into a shimmering grey-gold blur disc while sustained and
 * winding down cleanly when stopped. `calm` is the reduced-motion version.
 */
function autogyroRotor(fx: Fx<Param>, calm: boolean): void {
  const k = Math.sqrt(fx.intensity);
  const n = fx.intensity;
  const smear = fx.p.tipSmearLength;
  const rampRate = fx.p.spinRampRate;
  const blur = fx.p.blurSoftness;
  const R = fx.p.rotorRadius * k;
  const blades = Math.round(fx.p.bladeCount);
  const tilt = fx.p.discTilt;
  const rampSec = Math.max(0.60, 2.05 / rampRate);
  const discY = 0.28 * k;
  const flat = fx.look.solid > 0;

  // Clean spin-down closing curves: flat themes close purely by shrinking (zero see-through ghosts),
  // soft themes close by both shrinking and fading well before release (0.65 s) ends.
  const discClose = flat
    ? { size: keys([0, 1], [0.16, 1.04], [0.54, 0], [1, 0]) }
    : { size: keys([0, 1], [0.16, 1.04], [0.54, 0], [1, 0]), alpha: keys([0, 1], [0.30, 0.85], [0.54, 0], [1, 0]) };
  const mastClose = flat
    ? { size: keys([0, 1], [0.20, 1], [0.58, 0], [1, 0]) }
    : { size: keys([0, 1], [0.20, 1], [0.58, 0], [1, 0]), alpha: keys([0, 1], [0.34, 0.8], [0.58, 0], [1, 0]) };
  const ribbonClose = flat
    ? { size: keys([0, 1], [0.44, 0], [1, 0]), alpha: keys([0, 1], [0.44, 1], [0.45, 0], [1, 0]) }
    : { size: keys([0, 1], [0.44, 0], [1, 0]), alpha: keys([0, 1], [0.44, 0], [1, 0]) };

  // 1a. Lower vertical autogyro rotor mast pylon standing clearly beneath the tilted rotor disc.
  fx.shape(rotorHub, {
    name: 'rotorMast',
    pos: [0, discY - R * tilt * 0.62 - 0.26 * k],
    size: [0.46 * k * 1.26, 0.68 * k * 1.26],
    color: 'secondary',
    color2: 'primary',
    color3: 'accent',
    alpha: 1,
    glow: 0.36,
    close: mastClose,
    p: { part: -1, spin: calm ? 0.3 : rampRate, bloom: 0.45 },
  });

  // 2. Tilted 3/4 shimmering grey-gold rotor motion-blur disc building smoothly over T.
  fx.shape(rotorBlurDisc, {
    name: 'rotorDisc',
    pos: [0, discY],
    size: [R * 1.24, R * 1.24],
    color: 'primary',
    color2: 'secondary',
    color3: 'accent',
    alpha: 1,
    glow: 0.56,
    close: discClose,
    p: {
      tilt,
      rampSec,
      blur,
      sheen: calm ? 0.25 : 1.0,
      bloom: 0.62,
    },
  });

  // 3. Accelerating rotor blades stretching into lengthening ghost tip-smear arcs around the rim.
  fx.shape(bladeTipSmear, {
    name: 'bladeSmear',
    pos: [0, discY],
    size: [R * 1.24, R * 1.24],
    color: 'accent',
    color2: 'core',
    color3: 'primary',
    alpha: 1,
    glow: 0.78,
    close: discClose,
    p: {
      blades,
      smear,
      rampSec,
      blur,
      tilt,
      spin: calm ? 0.32 : 0.75 + 0.35 * rampRate,
      bloom: 0.72,
    },
  });

  // 1b. Central machined teetering hub spinner cap seated cleanly ON TOP of the blade roots.
  fx.shape(rotorHub, {
    name: 'rotorMast',
    pos: [0, discY + 0.02 * k],
    size: [0.44 * k * 1.26, 0.36 * k * 1.26],
    color: 'secondary',
    color2: 'primary',
    color3: 'accent',
    alpha: 1,
    glow: 0.48,
    close: mastClose,
    p: { part: 1, spin: calm ? 0.3 : rampRate, bloom: 0.50 },
  });

  // 4. Two crisp outer-rim ghost tip-smear ribbons orbiting in exact integer turns per 2 s period
  // (zero loop seam) plus a subtle warm overhead reflection light.
  const arcLen = Math.min(2.6, 0.75 + 0.95 * smear);
  const turns = calm ? 1 : 2;
  const rSeed = fx.rand.angle();
  for (let i = 0; i < 2; i += 1) {
    const phase = rSeed + i * Math.PI;
    fx.ribbon({
      name: 'tipArcs',
      path: (s, u) => {
        const a = phase + u * TAU * turns - (1 - s) * arcLen;
        return [Math.cos(a) * R * 0.95, discY + Math.sin(a) * R * 0.95 * tilt];
      },
      width: (0.068 + 0.055 * smear) * k * (flat ? 1.1 : 1.0),
      taper: (s) => Math.pow(s, 0.75) * Math.sin(s * Math.PI * 0.92 + 0.08),
      color: ['primary', 'accent', 'core'],
      alpha: 0.92,
      glow: 0.90,
      segments: 20,
      close: ribbonClose,
    });
  }

  fx.light({
    name: 'tipArcs',
    pos: [0, discY],
    color: 'accent',
    intensity: calm ? 0.7 : 1.15,
    radius: R * 2.2,
    close: { alpha: keys([0, 1], [0.50, 0], [1, 0]) },
  });

  // 5. Blade-tip sunlight glints flashing right along the advancing/retreating tilted outer rim edges
  // (longest life = 0.5 s divides 2 s period cleanly, hugging the tilted disc contour).
  if (fx.p.tipGlints >= 1) {
    for (const side of [-1, 1] as const) {
      fx.sprites({
        name: 'tipGlints',
        sprite: 'flare',
        rate: fx.p.tipGlints * 0.5 * n,
        life: [0.25, 0.5],
        from: { shape: 'box', w: R * 0.34, h: R * tilt * 0.58, at: [side * R * 0.82, discY] },
        dir: side > 0 ? Math.PI * 0.55 : -Math.PI * 0.45,
        spread: 0.75,
        speed: calm ? [0.2 * k, 0.5 * k] : [0.45 * k, 1.1 * k],
        drag: 2.2,
        size: [0.085 * k, 0.155 * k],
        sizeOver: bump(0.32),
        alphaOver: bump(0.32),
        spin: calm ? [-0.5, 0.5] : [-2.5, 2.5],
        color: ['core', 'accent', 'primary'],
        glow: 0.95,
        close: { size: keys([0, 1], [0.30, 0], [1, 0]) },
      });
    }
  }

  // 6. Swirling rotor downwash dust & fine air specks stirred beneath the disc under real downward
  // gravity (longest life = 1 s divides 2 s period; Styling.gravity, wind and floor reach them naturally).
  if (fx.p.washRate >= 1) {
    fx.sprites({
      name: 'downwashDust',
      sprite: 'mote',
      rate: fx.p.washRate * n,
      life: [0.5, 1.0],
      from: { shape: 'line', from: [-R * 0.84, discY - R * tilt * 0.45], to: [R * 0.84, discY - R * tilt * 0.45] },
      dir: -Math.PI / 2,
      spread: calm ? 0.9 : 1.65,
      speed: calm ? [0.22 * k, 0.65 * k] : [0.45 * k, 1.35 * k],
      drag: 1.6,
      gravity: (calm ? 1.4 : 2.3) * k,
      size: [0.055 * k, 0.095 * k],
      sizeOver: keys([0, 0.4], [0.25, 1], [0.75, 0.8], [1, 0]),
      wobble: { amp: calm ? 0.03 : 0.08, freq: 2.0 },
      color: ['core', 'primary', 'secondary'],
      alphaOver: bump(0.32),
      glow: 0.72,
      close: { size: keys([0, 1], [0.28, 0], [1, 0]) },
    });

    // Clean spin-down air gust burst on stop(), finishing cleanly by 0.36 s (well inside 0.65 s release).
    fx.sprites({
      name: 'downwashDust',
      when: 'stop',
      at: 0.02,
      sprite: 'puff',
      count: Math.max(4, fx.p.washRate * 0.45) * n,
      life: [0.20, 0.34],
      from: { shape: 'line', from: [-R * 0.82, discY], to: [R * 0.82, discY] },
      dir: -Math.PI / 2,
      spread: 2.6,
      speed: calm ? [0.35 * k, 0.9 * k] : [0.8 * k, 1.9 * k],
      drag: 2.8,
      gravity: (calm ? 1.1 : 1.8) * k,
      size: [0.12 * k, 0.22 * k],
      sizeOver: keys([0, 0.5], [0.3, 1], [1, 0]),
      rot: [0, TAU],
      color: ['accent', 'primary', 'secondary'],
      ...(flat ? {} : { alphaOver: keys([0, 0.85], [0.45, 0.7], [1, 0]) }),
      glow: 0.45,
    });
  }

  // Prerotator spin-up hum (starts at 0 so hold-ends always stops it) + stop spin-down whoosh.
  if (!calm) {
    fx.feel({ at: 0.1, shake: 0.04 });
    fx.feel({ when: 'stop', shake: 0.05 });
  }
  fx.sound('charge', { at: 0, loop: true, pitch: 0.82 + 0.18 * rampRate, volume: 0.42 });
  fx.sound('whoosh', { at: 0.06, pitch: 0.92, volume: 0.50 });
  fx.sound('whoosh', { when: 'stop', pitch: 0.68, volume: 0.55 });
}

export default defineEffect({
  id: 'wind.autogyro-rotor-spin-up',
  title: 'Autogyro Rotor Spin Up',
  category: 'wind',
  source: 'autogyro-rotor-spin-up/autogyro-blade-tip-smear',
  use: 'Play while an autogyro rotor, wind turbine or hovering gyroplane spins up from distinct turning blades into a shimmering blur disc.',
  find: {
    en: ['autogyro', 'rotor spin up', 'blade blur', 'tip smear', 'gyroplane', 'rotor disc', 'spinning blades'],
    zh: ['旋翼机', '旋翼加速', '桨叶残影', '桨盘微光', '风力旋转', '起飞预旋'],
  },
  events: ['charge.gather', 'buff.speed', 'ambient.dust'],
  timing: 'sustained',
  duration: 2,
  release: 0.65,
  attack: 0.22,
  extent: 2.4,
  extentMax: 3.45,
  center: [0, 0.05],
  elemental: true,
  params: {
    tipSmearLength: {
      default: 1.0,
      min: 0.35,
      max: 1.75,
      about: 'How far each blade stretches into a trailing ghost arc around the rotor rim.',
    },
    spinRampRate: {
      default: 1.0,
      min: 0.45,
      max: 1.9,
      about: 'How rapidly the rotor accelerates from distinct turning blades into a continuous shimmering disc.',
    },
    blurSoftness: {
      default: 0.85,
      min: 0.25,
      max: 1.65,
      about: 'Softness of the radial motion blur as the blades melt into the spinning disc.',
    },
    rotorRadius: {
      default: 1.75,
      min: 1.05,
      max: 2.35,
      about: 'Radius of the autogyro rotor disc in units.',
    },
    bladeCount: {
      default: 2,
      min: 2,
      max: 4,
      about: 'Number of autogyro rotor blades turning around the hub; rounded to a whole number.',
    },
    discTilt: {
      default: 0.56,
      min: 0.36,
      max: 0.82,
      about: 'Vertical perspective tilt of the rotor disc: 0.36 low side angle, 0.82 steep overhead view.',
    },
    tipGlints: {
      default: 10,
      min: 0,
      max: 24,
      about: 'Rate of metallic sunlight glints flashing off the spinning blade tips per second; 0 for none.',
    },
    washRate: {
      default: 14,
      min: 0,
      max: 32,
      about: 'Rate of downwash air specks and dust stirred beneath the rotor per second; 0 for none.',
    },
  },
  variants: {
    greyGold: {
      about: 'Classic sunlit grey-gold autogyro rotor: warm brass-gold blur disc with pale silver tip-smear arcs.',
      colors: ['#d4be7a', '#6e6a61', '#fff0b3', '#ffffff'],
      params: { tipSmearLength: 1.35, blurSoftness: 1.15, spinRampRate: 1.15, washRate: 18 },
    },
    threeBlade: {
      about: 'A heavy three-blade gyroplane head spinning up briskly with wide steel-blue ghost arcs and bright tip glints.',
      colors: ['#8cc4e8', '#3c546e', '#7df9ff', '#f2fcff'],
      params: { bladeCount: 3, rotorRadius: 2.1, spinRampRate: 1.55, tipSmearLength: 1.45, tipGlints: 18 },
    },
    slowPreSpin: {
      about: 'Early prerotator crawl: distinct twin blades with short crisp ghost arcs, low tilt and minimal downwash.',
      colors: ['#e8a85a', '#70492e', '#ffd98a', '#fff8e6'],
      params: { spinRampRate: 0.5, tipSmearLength: 0.45, blurSoftness: 0.35, discTilt: 0.42, washRate: 6 },
    },
    highOverhead: {
      about: 'Compact steep overhead rotor view with four rapid blades, tight blur disc and no dust wash.',
      scale: 0.85,
      params: { bladeCount: 4, discTilt: 0.78, rotorRadius: 1.3, blurSoftness: 1.4, washRate: 0, tipGlints: 14 },
      parts: { downwashDust: { off: true } },
    },
  },
  build(fx) {
    autogyroRotor(fx, false);
  },
  reduced(fx) {
    autogyroRotor(fx, true);
  },
});
