import { bump, defineEffect, ease, fade, fall, keys, lerp } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import {
  brassSlotPlate,
  copperCoin,
  slotChimeWaves,
  slotRimGlint,
} from '../../shapes/ambient-gumball-machine-crank.ts';

type Params =
  | 'chimePitch'
  | 'coinGlint'
  | 'slotEcho'
  | 'dropSpeed'
  | 'coinSize'
  | 'plateScale'
  | 'sparks'
  | 'dust';

const UP = Math.PI / 2;
const DURATION = 1.65;

/** Shared builder for full and reduced-motion versions (`calm` softens tilt, sway and camera punch). */
function make(fx: Fx<Params>, calm: boolean): void {
  const chimePitch = fx.p.chimePitch;
  const coinGlint = fx.p.coinGlint;
  const slotEcho = fx.p.slotEcho;
  const dropSpeed = fx.p.dropSpeed;
  const C = fx.p.coinSize;
  const P = fx.p.plateScale;
  const k = Math.sqrt(fx.intensity);

  const soft = fx.look.edge > 0.2;
  const flat = fx.look.solid > 0;
  const pix = fx.look.theme.pixel > 0;
  const chunk = fx.look.chunk;

  // Vertical layout: the machined brass escutcheon stands just below origin, while the round copper coin
  // drops from above and slips cleanly into the narrow vertical slot throat.
  const plateY = -0.16;
  const plateHalfW = 0.92 * P;
  const plateHalfH = 1.26 * P;
  // Exact world height of the narrow brass slot lip where the coin slides inside.
  const slotLipY = plateY + 0.24 * P;

  // Timing scaled by dropSpeed: every value in [0.6, 1.75] completes the drop, chime, rim glint and clean exit before 1.65 s.
  const coinStart = 0.02;
  const coinDur = 0.44 / dropSpeed + 0.14;
  // Moment the coin passes halfway into the slot lip and triggers the bright brass chime.
  const chimeAt = coinStart + coinDur * 0.66;

  // ---- 1. Machined brass coin-slot escutcheon plate (`slotPlate`): opens crisply, catches the click flash, closes cleanly.
  const plateDur = 1.44;
  const plateScaleCurve = (u: number): number => {
    const t = u * plateDur;
    if (t < 0.08) return 0.35 + 0.65 * ease.outBack(t / 0.08);
    if (t > 1.24) {
      const e = Math.min(1, (t - 1.24) / (plateDur - 1.24));
      const s = 1 - ease.in(e);
      return flat && s < 0.22 ? 0 : s;
    }
    return 1;
  };
  const plateFlash = (u: number): number => {
    const t = u * plateDur;
    const dt = t - chimeAt;
    if (dt < 0) return 0;
    return Math.exp(-dt * 8.5);
  };
  fx.shape(brassSlotPlate, {
    name: 'slotPlate',
    at: 0,
    dur: plateDur,
    pos: [0, plateY],
    size: [(u) => plateHalfW * plateScaleCurve(u), (u) => plateHalfH * plateScaleCurve(u)],
    color: 'secondary',
    color2: 'primary',
    color3: 'core',
    glow: soft ? Math.min(0.45, 0.20 * coinGlint) : 0.05,
    alpha: 1,
    p: {
      flash: plateFlash,
      glint: coinGlint,
      solid: flat ? 1 : 0,
      chunk,
    },
  });

  // ---- 2. Acoustic chime echo waves (`chimeRings`): concentric metallic ripples radiating out from the brass slot.
  // Higher chimePitch makes tighter, brisker rings; larger slotEcho widens the reach and lights up trailing echoes.
  const chimeMaxDur = Math.max(0.45, 1.46 - chimeAt);
  const chimeDur = Math.min(chimeMaxDur, (0.62 + 0.24 / chimePitch) * (0.82 + 0.18 * Math.min(slotEcho, 1.6)));
  const chimeSize = (1.18 + 0.68 * slotEcho) * (0.76 + 0.24 * P);
  fx.shape(slotChimeWaves, {
    name: 'chimeRings',
    at: chimeAt,
    dur: chimeDur,
    pos: [0, plateY + 0.04 * P],
    size: chimeSize,
    color: 'accent',
    color2: 'core',
    color3: 'primary',
    glow: soft ? Math.min(1, 0.78 * coinGlint) : 0.25,
    alpha: 1,
    p: {
      progress: (u) => u,
      pitch: chimePitch,
      echo: slotEcho,
      solid: flat ? 1 : 0,
      chunk,
    },
  });

  // ---- 3. Dropping round copper coin (`coin`): descends from upper-left showing its full round face and diagonal
  // lamp glint, then turns smoothly edge-on to align with and slip cleanly inside the narrow vertical brass slot.
  const coinQuad = 0.62 * C;
  const coinStartY = slotLipY + 0.88 * C + 0.34 * P;
  const coinEndY = slotLipY - 0.80 * coinQuad;
  const coinY = (u: number): number => {
    const dropU = ease.in(u) * 0.55 + u * 0.45;
    return lerp(coinStartY, coinEndY, dropU);
  };
  const coinX = (u: number): number => (calm ? 0 : lerp(-0.22 * P, 0, ease.outCubic(Math.min(1, u / 0.68))));
  const coinClipY = (u: number): number => (slotLipY - coinY(u)) / coinQuad;
  const coinTurn = (u: number): number => {
    if (calm) return lerp(0.88, 0.34, ease.inOut(u));
    // Hold wide round face while catching lamp light, then pivot edge-on right as it slips into the vertical slot.
    return lerp(0.95, 0.26, ease.in(Math.min(1, u / 0.88)));
  };
  const coinGlintPos = (u: number): number => lerp(-1.15, 1.05, ease.out(u));
  fx.shape(copperCoin, {
    name: 'coin',
    at: coinStart,
    dur: coinDur,
    pos: (u) => [coinX(u), coinY(u)],
    size: coinQuad,
    color: 'primary',
    color2: 'secondary',
    color3: 'core',
    glow: soft ? Math.min(0.65, 0.32 * coinGlint) : 0.08,
    alpha: flat ? 1 : fade(0.08, 0),
    p: {
      turn: coinTurn,
      clipY: coinClipY,
      glintPos: coinGlintPos,
      glintStr: coinGlint,
      solid: flat ? 1 : 0,
      chunk,
    },
  });

  // ---- 4. Travelling slot-rim glint (`rimGlint`): a sharp specular star & metallic edge streak running down
  // the brass slot's rim right after the coin drops in, then tapering cleanly away.
  const glintAt = chimeAt + 0.04;
  const glintDur = Math.min(0.72, Math.max(0.36, 1.44 - glintAt));
  fx.shape(slotRimGlint, {
    name: 'rimGlint',
    at: glintAt,
    dur: glintDur,
    pos: [0.068 * P, plateY],
    size: [0.76 * P * (0.78 + 0.22 * coinGlint), 1.12 * P],
    color: 'accent',
    color2: 'core',
    color3: 'primary',
    glow: soft ? 1 : 0.35,
    alpha: 1,
    p: {
      travel: (u) => ease.inOut(u),
      strength: (u) => coinGlint * bump(0.26)(u),
      solid: flat ? 1 : 0,
      chunk,
    },
  });

  // ---- 5. Metallic lip sparks (`sparks`): tiny glint flecks popped from the brass lip as the coin clicks home,
  // falling under real downward gravity so a game's gravity, wind and floor options move and bounce them.
  fx.sprites({
    name: 'sparks',
    sprite: 'spark',
    at: chimeAt,
    count: fx.p.sparks * k,
    emit: 0.12,
    life: [0.32, 0.56],
    from: { shape: 'line', from: [0, slotLipY - 0.16 * P], to: [0, slotLipY + 0.14 * P] },
    dir: UP,
    spread: calm ? 0.9 : 2.35,
    speed: calm ? [0.95, 1.75] : [1.8, 3.6],
    gravity: 5.0,
    drag: 2.0,
    size: [0.068, 0.11],
    aspect: pix ? [1.25, 1.9] : [2.1, 3.8],
    rot: 'velocity',
    sizeOver: pix ? keys([0, 0.5], [0.18, 1], [0.75, 0.65], [1, 0]) : fall(0.32),
    alphaOver: pix ? undefined : fade(0.05, 0.42),
    color: ['core', 'accent', 'primary'],
    glow: soft ? 1 : 0.45,
  });

  // ---- 6. Warm lamp dust motes (`dust`): delicate specks stirred out of the slot throat, lifting gently on buoyant negative gravity.
  fx.sprites({
    name: 'dust',
    sprite: 'mote',
    at: Math.max(0.05, chimeAt - 0.04),
    count: fx.p.dust * k,
    emit: 0.24,
    life: [0.42, 0.72],
    from: { shape: 'box', w: 0.52 * P, h: 0.55 * P, at: [0, plateY + 0.08 * P] },
    dir: UP,
    spread: calm ? 0.25 : 0.85,
    speed: calm ? [0.4, 0.85] : [0.65, 1.4],
    gravity: -1.25,
    drag: 0.95,
    size: [0.068, 0.11],
    sizeOver: pix ? keys([0, 0.35], [0.18, 1], [0.72, 0.65], [1, 0]) : bump(0.30),
    alphaOver: pix ? undefined : fade(0.12, 0.42),
    wobble: calm ? undefined : { amp: 0.08, freq: 1.6 },
    color: ['core', 'primary', 'secondary'],
    glow: soft ? 0.9 : 0.35,
  });

  // ---- 7. Dynamic lamp reflection light pulsing as the coin catches the light and rings the brass slot.
  fx.light({
    name: 'light',
    at: 0,
    dur: 1.52,
    pos: [0, plateY + 0.1 * P],
    color: 'primary',
    intensity: keys(
      [0, 0],
      [Math.min(0.22, chimeAt / 1.52 - 0.05), 0.55 * coinGlint],
      [Math.min(0.65, chimeAt / 1.52), 1.35 * coinGlint],
      [0.82, 0.45 * coinGlint],
      [1, 0],
    ),
    radius: 2.2 * P + 1.2,
  });

  // ---- Sound & subtle mechanical tactile feedback.
  fx.sound('coin', { at: chimeAt, pitch: chimePitch, volume: 0.9 });
  fx.sound('sparkle', {
    at: chimeAt + 0.08,
    pitch: 0.96 * chimePitch,
    volume: Math.min(0.85, 0.36 * slotEcho),
  });
  if (!calm) {
    fx.feel({ at: chimeAt, shake: 0.055, zoom: 0.012 });
  }
}

export default defineEffect({
  id: 'ambient.gumball-machine-crank',
  title: 'Gumball Machine Crank',
  category: 'ambient',
  source: 'gumball-machine-crank/brass-slot-chime-drop',
  use: 'A round copper coin drops into a narrow brass slot catching lamp light, rings a bright chime echo, and sends a small glint down the slot rim.',
  find: {
    en: [
      'gumball machine',
      'coin slot',
      'brass slot',
      'coin drop',
      'token insert',
      'slot chime',
      'arcade coin',
      'gumball machine crank',
    ],
    zh: ['扭蛋机', '投币口', '铜币投币', '投币声光', '黄铜币槽'],
  },
  events: ['pickup.coin', 'ui.confirm', 'pickup.item'],
  timing: 'once',
  duration: DURATION,
  extent: 2.35,
  center: [0, 0.25],
  // At max plateScale 1.55, coinSize 1.55 and slotEcho 1.9, chime rings reach ~3.15 units below center and coin ~2.45 above.
  extentMax: 3.5,
  elemental: true,
  params: {
    chimePitch: {
      default: 1.0,
      min: 0.65,
      max: 1.65,
      about: 'Pitch of the brass coin chime sound and the speed and spacing of the concentric acoustic waves.',
    },
    coinGlint: {
      default: 1.0,
      min: 0.35,
      max: 1.9,
      about: 'Brightness and width of the lamp-light reflection across the copper coin and the travelling slot rim glint.',
    },
    slotEcho: {
      default: 1.0,
      min: 0.35,
      max: 1.9,
      about: 'Reach and visibility of the trailing chime echo rings radiating outward from the brass slot.',
    },
    dropSpeed: {
      default: 1.0,
      min: 0.6,
      max: 1.75,
      about: 'How quickly the copper coin drops down and slips inside the narrow brass slot.',
    },
    coinSize: {
      default: 1.0,
      min: 0.6,
      max: 1.55,
      about: 'Size of the round copper coin relative to the brass escutcheon plate.',
    },
    plateScale: {
      default: 1.0,
      min: 0.65,
      max: 1.55,
      about: 'Scale of the machined vertical brass coin-slot plate and slot opening.',
    },
    sparks: {
      default: 12,
      min: 0,
      max: 30,
      about: 'Tiny metallic glint sparks flicked from the brass lip when the coin clicks in; 0 for none.',
    },
    dust: {
      default: 10,
      min: 0,
      max: 26,
      about: 'Warm lamp-lit dust motes lifted gently out of the coin slot throat; 0 for none.',
    },
  },
  variants: {
    copperPenny: {
      about: 'A warm burnished copper penny dropping into an antique brass slot with golden lamp sheen and mellow chime.',
      colors: ['#e8874a', '#9c5a2b', '#ffd87a', '#fff6d6'],
      params: { chimePitch: 0.9, coinGlint: 1.35, slotEcho: 1.25 },
      pitch: 0.92,
    },
    arcadeToken: {
      about: 'A brisk brass arcade token snapping into the slot with bright electric cyan chime echoes and lively sparks.',
      colors: ['#f5c542', '#7a5820', '#4cf2ff', '#ffffff'],
      params: { dropSpeed: 1.55, chimePitch: 1.45, slotEcho: 1.65, sparks: 22 },
      pitch: 1.28,
    },
    silverDime: {
      about: 'A slim silver coin slipping swiftly into a compact slot with a razor-bright glint and high bell ring.',
      colors: ['#d4e4f2', '#687d96', '#9ae8ff', '#ffffff'],
      params: { coinSize: 0.72, plateScale: 0.85, chimePitch: 1.55, coinGlint: 1.65, dust: 6 },
      pitch: 1.38,
    },
    goldDoubloon: {
      about: 'A heavy oversized gold coin dropping slowly with deep resonant echo rings and rich metallic sparks.',
      colors: ['#ffcf33', '#9e6212', '#fff08a', '#fffbe6'],
      params: { coinSize: 1.4, plateScale: 1.3, dropSpeed: 0.72, chimePitch: 0.72, slotEcho: 1.6, sparks: 26 },
      pitch: 0.76,
      shake: 1.4,
    },
    quietSlot: {
      about: 'A restrained everyday coin drop with subtle echo and no lip sparks, for gentle shop background ambience.',
      params: { slotEcho: 0.5, coinGlint: 0.7, dust: 8 },
      parts: { sparks: { off: true } },
      volume: 0.55,
      shake: 0,
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
