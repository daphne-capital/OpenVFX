import { clamp01, defineEffect, ease, fade, fall, keys, lerp } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { airfieldGrassStrip, highWingTowPlane, ropeSnapFlick } from '../../shapes/earth-banner-tow-sunset.ts';

type Params =
  | 'ropeSlack'
  | 'snapForce'
  | 'dustCount'
  | 'ropeLength'
  | 'planeScale'
  | 'taxiRoll'
  | 'ropeWidth'
  | 'sunsetGlow';

const DURATION = 1.55;

function stripReveal(u: number, flat: boolean): number {
  if (u < 0.12) {
    const k = ease.outCubic(u / 0.12);
    return flat && k < 0.22 ? 0 : k;
  }
  if (u < 0.83) return 1;
  if (u < 0.94) {
    const k = 1 - ease.inCubic((u - 0.83) / 0.11);
    return flat && k < 0.22 ? 0 : k;
  }
  return 0;
}

function buildTow(fx: Fx<Params>, calm: boolean): void {
  const flat = fx.look.solid > 0;
  const pixel = fx.look.theme.pixel > 0;
  const k = Math.sqrt(fx.intensity);

  const slack = fx.p.ropeSlack;
  const snapF = fx.p.snapForce * (calm ? 0.65 : 1);
  const ropeLen = fx.p.ropeLength;
  const pScale = fx.p.planeScale;
  const rollDist = fx.p.taxiRoll * (calm ? 0.55 : 1);
  const ropeW = fx.p.ropeWidth;
  const glowAmt = fx.p.sunsetGlow;

  // Layout along +x: grass strip with low sunset horizon behind, coiled banner anchor on left, bold high-wing aircraft on right.
  const grassY = -0.34;
  const stripHalfH = 0.86;
  const stripTopY = grassY - 0.18 * stripHalfH; // exact grass horizon line (-0.495)

  const planeHalfH = 0.82 * pScale;
  const planeHalfW = 1.24 * pScale;
  // Landing gear wheel touches the grass strip cleanly at y = stripTopY.
  const planeY = stripTopY + 0.46 * planeHalfH;
  const planeStartX = ropeLen * 0.32;
  const planeEndX = planeStartX + rollDist;
  const anchorX = planeStartX - ropeLen * 0.94;

  // Timing choreography: engine revs -> slack pulls straight with a sharp snap at 0.50 s -> dust jumps -> clean exit by 1.44 s.
  const sceneDur = 1.44;
  const snapAt = 0.48;
  const taxiStart = 0.12;
  const taxiEnd = 1.08;

  const planeXAt = (tSec: number): number => {
    const s = clamp01((tSec - taxiStart) / (taxiEnd - taxiStart));
    // Slow initial taxi, brisk pull-ahead through the rope snap, then steady roll-out.
    return lerp(planeStartX, planeEndX, ease.inOut(s));
  };

  // Tail tow-hook attachment point on the rolling aircraft.
  const tailXAt = (tSec: number): number => planeXAt(tSec) - 0.56 * planeHalfH * (planeHalfW / planeHalfH) * 0.66;
  const tailY = planeY - 0.02 * planeHalfH;

  // 1. Sunset-lit airfield grass strip stretching beneath both the tow rope and rolling aircraft.
  const stripHalfW = (Math.max(Math.abs(anchorX), Math.abs(planeEndX + planeHalfW * 0.72)) + 0.45) / 0.79;
  fx.shape(airfieldGrassStrip, {
    name: 'grassStrip',
    at: 0,
    dur: sceneDur,
    pos: [(anchorX + planeEndX) * 0.18, grassY],
    size: [stripHalfW, stripHalfH],
    color: 'secondary',
    color2: 'accent',
    color3: 'primary',
    glow: 0.24,
    alpha: flat ? 1 : fade(0.08, 0.18),
    p: {
      reveal: (u) => stripReveal(u, flat),
      glow: glowAmt,
      snap: (u) => {
        const tSec = u * sceneDur;
        if (tSec < snapAt - 0.04) return 0;
        const up = clamp01((tSec - (snapAt - 0.04)) / 0.08);
        const dn = 1 - clamp01((tSec - (snapAt + 0.10)) / 0.36);
        return up * dn;
      },
    },
  });

  // 2. Tow rope lying in a clearly visible loose ground curve before whipping dead-straight & taut on the snap!
  const ropeDur = 1.38;
  const baseRopeW = (0.062 + 0.032 * ropeW) * (pixel ? 1.25 : 1);
  fx.ribbon({
    name: 'towRope',
    at: 0.02,
    dur: ropeDur,
    segments: 32,
    path: (s, u) => {
      const tSec = 0.02 + u * ropeDur;
      const tx = tailXAt(tSec);
      const x = lerp(anchorX, tx, s);
      const tautY = lerp(stripTopY + 0.05, tailY, s);

      // Loose, unmistakable S-curve loop lying along the grass before snapAt, then pulling dead-straight!
      const pull = clamp01((tSec - 0.20) / (snapAt - 0.20));
      const slackAmt = (1 - ease.inCubic(pull)) * slack;
      // Positive undulating ground coil visible above the grass surface (never flattened by a hard clamp!).
      const looseCoil = Math.sin(s * Math.PI) * (0.14 + 0.22 * Math.sin(s * Math.PI * 2.2)) * slackAmt;
      const droop = -Math.sin(s * Math.PI) * 0.08 * slackAmt;

      // Sharp upward whip-flick wave travelling along the rope right after it pulls straight!
      const sinceSnap = tSec - snapAt;
      const flick =
        sinceSnap > 0 && sinceSnap < 0.38
          ? Math.sin(s * Math.PI) *
            Math.sin(sinceSnap * 30 - s * 4.2) *
            Math.exp(-sinceSnap * 8.5) *
            0.30 *
            snapF
          : 0;

      const y = Math.max(stripTopY + 0.015, tautY + looseCoil + droop + flick);
      return [x, y];
    },
    head: 1,
    tail: 0,
    width: (u) => {
      const rev = stripReveal(u, flat);
      const tSec = 0.02 + u * ropeDur;
      const snapBoost = tSec > snapAt - 0.03 && tSec < snapAt + 0.18 ? 1.25 : 1;
      const w = baseRopeW * rev * snapBoost;
      return flat && w < 0.03 ? 0 : w;
    },
    taper: (s) => 0.72 + 0.28 * Math.sin(clamp01(s) * Math.PI),
    color: ['secondary', 'accent', 'core'],
    alpha: flat ? 1 : fade(0.08, 0.20),
    glow: 0.78,
  });

  // 3. Small high-wing light aircraft revving its propeller and taxiing forward to pull the tow rope taut.
  fx.shape(highWingTowPlane, {
    name: 'lightAircraft',
    at: 0.01,
    dur: sceneDur - 0.02,
    pos: (u) => [planeXAt(0.01 + u * (sceneDur - 0.02)), planeY],
    size: [planeHalfW, planeHalfH],
    color: 'primary',
    color2: 'secondary',
    color3: 'accent',
    glow: 0.35,
    alpha: flat ? 1 : fade(0.08, 0.18),
    p: {
      reveal: (u) => stripReveal(u, flat),
      propSpin: (u) => (calm ? u * 0.6 : u * (1.2 + 2.2 * u)),
      revGlow: (u) => 0.35 + 0.65 * ease.outCubic(clamp01(u / 0.45)),
    },
  });

  // 4. Crisp horizontal tension flick-flash right along the taut rope at the exact moment of snap!
  const snapMidX = (anchorX + tailXAt(snapAt)) * 0.5;
  const snapMidY = (stripTopY + tailY) * 0.5 + 0.05;
  const flickW = (0.48 + 0.26 * snapF) * (pixel ? 0.95 : 1) * k;
  const flickH = (0.28 + 0.10 * snapF) * k;
  fx.shape(ropeSnapFlick, {
    name: 'snapGlint',
    at: snapAt - 0.02,
    dur: 0.34,
    pos: [snapMidX, snapMidY],
    size: [flickW, flickH],
    color: 'core',
    color2: 'accent',
    color3: 'primary',
    glow: 1,
    alpha: flat ? 1 : fade(0.08, 0.34),
    p: {
      open: (u) => {
        const v = u < 0.22 ? ease.outCubic(u / 0.22) : 1 - ease.in((u - 0.22) / 0.78);
        return flat && v < 0.22 ? 0 : v;
      },
    },
  });

  // 5. Short cloud of dust & sunlit chaff jumping off the ground along the rope's length on the snap!
  const dustTotal = fx.p.dustCount * fx.intensity * (calm ? 0.45 : 1);
  if (dustTotal >= 0.5) {
    const puffCount = Math.max(1, dustTotal * 0.62);
    const chaffCount = Math.max(1, dustTotal * 0.38);
    const tailSnapX = tailXAt(snapAt);
    const puffSize = flat
      ? keys([0, 0.45], [0.22, 1], [0.68, 0.55], [0.681, 0])
      : keys([0, 0.35], [0.22, 1], [1, 0]);
    const chaffSize = flat
      ? keys([0, 0.45], [0.20, 1], [0.66, 0.55], [0.661, 0])
      : keys([0, 0.35], [0.20, 1], [1, 0]);

    // Jumping ground-dust puffs kicked boldly off the grass along the entire length of the rope (real gravity!).
    fx.sprites({
      name: 'groundDust',
      sprite: 'puff',
      at: snapAt,
      emit: 0.16,
      count: puffCount,
      life: [0.40, 0.70],
      from: { shape: 'line', from: [anchorX + 0.08, stripTopY + 0.03], to: [tailSnapX - 0.10, stripTopY + 0.05] },
      dir: Math.PI * 0.54,
      spread: 1.25,
      speed: [1.55 * snapF, 3.35 * snapF],
      drag: 2.8,
      gravity: 4.4,
      size: [0.14, 0.27],
      sizeOver: puffSize,
      color: ['accent', 'secondary', 'primary'],
      alphaOver: flat ? fade(0, 0) : fade(0.08, 0.38),
      glow: 0.45,
    });

    // Sunlit dry grass chaff & dust sparks flinging off the snapping rope and falling back onto the strip.
    fx.sprites({
      name: 'groundDust',
      sprite: 'spark',
      at: snapAt,
      emit: 0.12,
      count: chaffCount,
      life: [0.34, 0.58],
      from: { shape: 'line', from: [anchorX + 0.08, stripTopY + 0.04], to: [tailSnapX - 0.08, stripTopY + 0.07] },
      dir: Math.PI * 0.48,
      spread: 1.65,
      speed: [1.75 * snapF, 3.65 * snapF],
      drag: 2.3,
      gravity: 5.2,
      size: [0.065, 0.11],
      aspect: pixel ? [1, 1.2] : [1.3, 2.2],
      sizeOver: chaffSize,
      color: ['core', 'accent', 'primary'],
      alphaOver: flat ? fade(0, 0) : fall(0.35),
      glow: 0.9,
    });
  }

  // 6. Low sunset airfield lighting, crisp snap feel, and rising engine + rope-flick sound design.
  fx.light({
    name: 'sunsetLight',
    at: 0.08,
    dur: 1.28,
    pos: [snapMidX, stripTopY + 0.35],
    color: 'accent',
    intensity: (u) => (0.95 + 0.55 * glowAmt) * fade(0.18, 0.32)(u),
    radius: 4.8,
  });

  if (!calm) {
    fx.feel({ at: snapAt, shake: 0.08 * snapF, zoom: 0.022 });
  }

  fx.sound('rise', { at: 0.06, pitch: 0.84, volume: 0.32 });
  fx.sound('slash', { at: snapAt, pitch: 1.32, volume: 0.44 });
  fx.sound('whoosh', { at: snapAt + 0.03, pitch: 0.92, volume: 0.30 });
}

export default defineEffect({
  id: 'earth.banner-tow-sunset',
  title: 'Banner Tow at Sunset',
  category: 'earth',
  kind: 'cord',
  objects: ['grassStrip', 'lightAircraft'],
  use: 'A loose tow rope on a sunset grass strip whips straight behind a revving light aircraft, kicking a cloud of dust off the turf.',
  find: {
    en: ['banner tow', 'tow rope snap', 'sunset airfield', 'light aircraft', 'grass strip dust', 'rope slack', 'takeoff dust'],
    zh: ['落日拖曳横幅', '拖绳绷直', '草坪起飞扬尘', '轻型飞机', '夕阳机场'],
  },
  events: ['dash', 'jump', 'footstep'],
  timing: 'once',
  duration: DURATION,
  extent: 2.65,
  extentMax: 4.45,
  source: 'banner-tow-sunset/tow-rope-slack-snap',
  params: {
    ropeSlack: { default: 1, min: 0.35, max: 1.85, about: 'Depth of the loose curve the tow rope lies in on the grass before pulling straight.' },
    snapForce: { default: 1, min: 0.55, max: 1.75, about: 'Sharpness of the rope whip-flick and how high the ground dust jumps on the snap.' },
    dustCount: { default: 22, min: 0, max: 44, about: 'How many dust puffs and backlit chaff specks jump off the grass along the rope; 0 for none.' },
    ropeLength: { default: 2.2, min: 1.4, max: 3.1, about: 'Length of the tow rope lying behind the high-wing aircraft on the grass strip, in units.' },
    planeScale: { default: 1, min: 0.68, max: 1.45, about: 'Size of the small high-wing light aircraft rolling forward on the right.' },
    taxiRoll: { default: 0.55, min: 0.2, max: 1.0, about: 'How far the aircraft rolls forward along the grass strip as the engine revs up, in units.' },
    ropeWidth: { default: 1, min: 0.6, max: 1.8, about: 'Thickness of the tow rope and its sunlit tension gleam.' },
    sunsetGlow: { default: 1, min: 0.35, max: 1.8, about: 'Warmth of the low sunset rim grazing the grass strip and snapping rope.' },
  },
  variants: {
    goldenStrip: {
      about: 'Warm amber-orange sunset across a deep meadow strip with a heavy loose rope and tall golden dust plume.',
      colors: ['#ffbe5c', '#4a5c32', '#ffe89e', '#fffaf0'],
      params: { ropeSlack: 1.45, snapForce: 1.35, dustCount: 36, sunsetGlow: 1.55 },
      glow: 1.15,
    },
    duskCrimson: {
      about: 'Deep magenta-red twilight horizon with a long taut launch rope and brisk high-energy snap.',
      colors: ['#ff6e7f', '#3c2e54', '#ffc078', '#fff5eb'],
      params: { ropeLength: 2.9, snapForce: 1.6, taxiRoll: 0.85, dustCount: 30 },
      speed: 1.18,
    },
    dawnDew: {
      about: 'Cool morning silver-blue grass strip with a slow gentle engine rev and softer low dust lift.',
      colors: ['#8ed8ff', '#2b5248', '#d9f4ff', '#ffffff'],
      params: { ropeSlack: 0.75, snapForce: 0.68, dustCount: 14, sunsetGlow: 0.65 },
      speed: 0.78,
    },
    cleanTakeoff: {
      about: 'Compact, brisk tow-line snap with a tight rope and no kicked-up ground dust for crisp launch cues.',
      colors: ['#ffd966', '#3d4f5c', '#9ee6ff', '#ffffff'],
      params: { ropeLength: 1.6, ropeSlack: 0.55, planeScale: 0.85, dustCount: 0 },
      parts: { groundDust: { off: true } },
      speed: 1.3,
      volume: 0.7,
    },
    sandWhip: {
      about: 'A loose rope whips across pale sand, kicking up a spray of grains as it snaps straight.',
      colors: ['#dfa55e', '#c68c48', '#ffda91', '#fff2ca'],
      params: { ropeLength: 3.1, ropeSlack: 1.85, planeScale: 0.68, taxiRoll: 1, ropeWidth: 1.8, snapForce: 1.55, dustCount: 30, sunsetGlow: 0.35 },
      parts: {
        lightAircraft: { off: true },
        sunsetLight: { off: true },
        grassStrip: { size: 0.87 },
        towRope: { colors: ['#ac3e1c', '#d84b1e', '#f16a31', '#ff9851'], size: 1.3 },
        groundDust: { size: 0.85 },
        snapGlint: { size: 0.55 },
      },
      glow: 0.24,
      speed: 1.18,
    },
    cableShimmer: {
      about: 'A slack steel cable pulls tight with a blue-white glint at the point of tension.',
      colors: ['#407fbb', '#587fa3', '#85d9ff', '#f4fcff'],
      params: { ropeLength: 3.1, ropeSlack: 1.8, planeScale: 0.68, taxiRoll: 1, ropeWidth: 1.65, snapForce: 0.65, dustCount: 0 },
      parts: {
        lightAircraft: { off: true },
        grassStrip: { off: true },
        sunsetLight: { off: true },
        groundDust: { off: true },
        towRope: { colors: ['#315779', '#305780', '#358ac0', '#69bbde'], size: 1.65 },
        snapGlint: { size: 1.35 },
      },
      glow: 1.1,
      speed: 1.1,
    },
  },
  build(fx) {
    buildTow(fx, false);
  },
  reduced(fx) {
    buildTow(fx, true);
  },
});
