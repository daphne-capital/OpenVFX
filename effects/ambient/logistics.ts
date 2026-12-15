import { defineEffect, ease, fade, keys } from '../../core/index.ts';
import type { Vec2 } from '../../core/index.ts';
import { disc } from '../../shapes/basic.ts';
import { beltStrip, parcelBox } from '../../shapes/ambient-diverter.ts';

/** Seconds the whole play lasts. */
const DURATION = 2.7;
/** The moment the parcel reaches the diverter, and when the scene starts to close. */
const CONTACT = 1.0;
const CLOSE = 2.45;
/** Half-length of the belt in units, and how many slats it has end to end. */
const HALF = 3.5;
const SLATS = 14;
/** Where the parcel meets the arm, along the belt. */
const CONTACT_X = -0.4;

const clamp01 = (v: number): number => Math.min(1, Math.max(0, v));

export default defineEffect({
  id: 'ambient.logistics',
  title: 'Diverter flip',
  category: 'ambient',
  use: 'A parcel rides a conveyor belt, a pneumatic diverter arm snaps across it, and the parcel is shunted sideways onto a chute. Play it in a warehouse, factory or sorting-line scene, with the middle of the belt at the spot.',
  find: {
    en: ['diverter', 'conveyor belt', 'parcel sorting', 'warehouse', 'logistics', 'package sorter', 'sorting gate', 'factory line'],
    zh: ['分拣', '传送带', '仓库', '物流', '包裹分流', '转向臂'],
  },
  events: ['item.drop', 'checkpoint', 'ui.confirm'],
  timing: 'once',
  duration: DURATION,
  extent: 3.9,
  center: [0, -0.5],
  // A wide lane, a steep gate and a long chute carry the parcel down to about four units below the belt.
  extentMax: 4.5,
  params: {
    gateAngle: { default: 40, min: 20, max: 60, about: 'Angle the diverter arm swings to, in degrees from the belt: low is a shallow deflection, high a hard turn.' },
    flip: { default: 0.18, min: 0.08, max: 0.5, about: 'Seconds the arm takes to snap across: low is a hard pneumatic slap, high a lazy swing.' },
    shadow: { default: 0.8, min: 0, max: 1.6, about: 'How far the arm\'s shadow is thrown across the belt; 0 hides it under the arm.' },
    beltSpeed: { default: 1.4, min: 0.7, max: 2.2, about: 'How fast the belt rolls, in units a second, so how far back the parcel starts.' },
    parcel: { default: 1, min: 0.6, max: 1.5, about: 'Size of the parcel, as a share of the usual size.' },
    slide: { default: 1, min: 0.6, max: 1.8, about: 'How fast the parcel slides off down the chute, as a share of the usual speed.' },
    lane: { default: 1.2, min: 0.8, max: 1.6, about: 'Width of the belt lane in units; the arm and chute widen with it.' },
    chute: { default: 2, min: 1.2, max: 3, about: 'Length of the side chute in units.' },
    puffs: { default: 6, min: 2, max: 14, about: 'Puffs of air blown from the diverter\'s piston and kicked up where the parcel is struck.' },
  },
  variants: {
    heavy: {
      about: 'A heavy crate on a slow belt: a big parcel, a lazy swing and a long dark shadow.',
      params: { parcel: 1.45, flip: 0.4, slide: 0.65, beltSpeed: 0.8, shadow: 1.4, lane: 1.5 },
    },
    rapid: {
      about: 'A fast sorting line: a quick belt, a hard slap of an arm and a parcel that shoots off.',
      params: { beltSpeed: 2.1, flip: 0.09, slide: 1.7, puffs: 12, gateAngle: 48 }, speed: 1.25,
    },
    golden: {
      about: 'Warm late-shift light: amber belt and arm, a long low shadow.',
      colors: ['#ffb347', '#8a4b14', '#ffe3a8', '#ff7a1a'], params: { shadow: 1.6 },
    },
    bare: {
      about: 'Just the belt, arm and parcel: no shadow, puffs or signal lamp.',
      parts: { shadow: { off: true }, puffs: { off: true }, lamp: { off: true } },
    },
  },
  build(fx) {
    const n = fx.intensity;
    const flat = fx.look.solid > 0;
    const chunk = fx.look.chunk;
    const pix = fx.look.theme.pixel > 0;
    const a = (fx.p.gateAngle * Math.PI) / 180;
    const bw = fx.p.lane;
    const lc = fx.p.chute;
    const pz = fx.p.parcel;
    const v = fx.p.beltSpeed;
    const flip = fx.p.flip;
    const sinA = Math.sin(a);
    const cosA = Math.cos(a);
    const dir: Vec2 = [cosA, -sinA];
    const halfLane = bw / 2;
    // The arm's pivot sits on the upstream top rail so the arm, swung to the gate angle, passes over the parcel's line.
    const pivot: Vec2 = [CONTACT_X - halfLane / Math.tan(a) - 0.25, halfLane + 0.05];
    const armLen = Math.min(bw / sinA + 0.15, 3);
    // The parcel is shunted along the arm, off the lower rail and down the chute.
    const toRail = halfLane / sinA;
    const slideLen = toRail + lc - 0.3;
    const slideTime = Math.min(1.4, Math.max(0.5, slideLen / (3.4 * fx.p.slide)));
    const tEnd = CONTACT + slideTime;
    const tFlip = CONTACT - 0.75 * flip;
    const tBack = CONTACT + Math.min(0.9, slideTime * 0.7);
    const armAt = (t: number): number => a * (ease.outBack(clamp01((t - tFlip) / flip)) - ease.inOut(clamp01((t - tBack) / 0.35)));

    // The scene opens and closes by growing and shrinking, solid, so a flat style shows no ghost.
    const grow = (u: number): number => {
      const t = u * DURATION;
      if (t < 0.12) return 0.6 + 0.4 * ease.outBack(t / 0.12);
      return t > CLOSE ? Math.max(0, 1 - ease.in((t - CLOSE) / (DURATION - CLOSE - 0.04))) : 1;
    };

    // The belt: a lane the width of the belt, slats rolling +x.
    const laneHalf = halfLane / 0.84;
    fx.shape(beltStrip, {
      name: 'belt', size: [(u) => (HALF + 0.14 * laneHalf) * grow(u), (u) => laneHalf * grow(u)], color: 'primary', color2: 'secondary', color3: 'accent', glow: 0,
      p: { scroll: (u) => (-v * u * DURATION) / (2 * HALF / SLATS), slats: SLATS, rail: 0.22, gap: 0.14 },
    });

    // The chute: the same slats on a lane that runs away down the gate direction, from the belt's lower rail.
    const chuteStart: Vec2 = [CONTACT_X + dir[0] * toRail, -halfLane];
    const chuteMid: Vec2 = [chuteStart[0] + dir[0] * lc / 2, chuteStart[1] + dir[1] * lc / 2];
    fx.shape(beltStrip, {
      name: 'chute', pos: chuteMid, rot: -a, size: [(u) => (lc / 2 + 0.07 * bw) * grow(u), (u) => 0.5 * bw * grow(u)], color: 'primary', color2: 'secondary', color3: 'accent', glow: 0,
      p: { scroll: (u) => (-v * 1.3 * u * DURATION) / (lc / 4), slats: 6, rail: 0.22, gap: 0.14 },
    });

    // The arm's shadow, thrown across the belt and swinging with the arm. A flat style draws it as a thin dark band.
    const armPoint = (s: number, u: number): Vec2 => {
      const ang = armAt(u * DURATION);
      return [pivot[0] + Math.cos(ang) * armLen * s, pivot[1] - Math.sin(ang) * armLen * s];
    };
    fx.ribbon({
      name: 'shadow', path: (s, u) => {
        const p = armPoint(s, u);
        const k = fx.p.shadow * (0.3 + 0.7 * s);
        return [p[0] + 0.35 * k, p[1] - 0.45 * k];
      },
      width: (u) => 0.42 * grow(u), taper: () => 1, color: 'dark', alpha: (u) => (flat ? 0.6 : 0.4) * Math.min(1, 4 * grow(u)), glow: 0,
    });

    // The parcel rides the belt, is struck at the contact moment and slides off down the chute, turning a little.
    const start = CONTACT_X - v * (CONTACT - 0.1);
    const parcelPos = (u: number): Vec2 => {
      const t = u * DURATION;
      if (t < CONTACT) return [start + (CONTACT_X - start) * clamp01((t - 0.1) / (CONTACT - 0.1)), 0];
      const s = slideLen * ease.out(clamp01((t - CONTACT) / slideTime));
      return [CONTACT_X + dir[0] * s, dir[1] * s];
    };
    fx.shape(parcelBox, {
      name: 'parcel', size: (u) => {
        const t = u * DURATION;
        const appear = ease.outBack(clamp01((t - 0.1) / 0.14));
        const leave = 1 - ease.in(clamp01((t - (tEnd - 0.25)) / 0.25));
        return 0.5 * pz * appear * leave;
      },
      pos: parcelPos, rot: (u) => -a * 0.35 * ease.out(clamp01((u * DURATION - CONTACT) / 0.25)),
      color: 'core', color2: 'accent', color3: 'primary', glow: 0, p: { tape: 0.2, corner: 0.16 },
    });

    // The diverter: a housing at the pivot and the arm, which snaps across and settles back.
    fx.ribbon({
      name: 'arm', path: armPoint, width: (u) => 0.3 * grow(u) * Math.sqrt(chunk), taper: () => 1, color: ['accent', 'accent'], alpha: (u) => Math.min(1, 4 * grow(u)), glow: 0.1,
    });
    fx.shape(disc, {
      name: 'arm', pos: pivot, size: (u) => 0.3 * grow(u), color: 'secondary', color2: 'core', glow: 0, p: { radius: 0.8, hole: 0, bloom: 0 },
    });

    // A signal lamp beside the pivot that flashes as the arm fires; it swells instead of fading in a flat style.
    fx.shape(disc, {
      name: 'lamp', pos: [pivot[0] - 0.35, pivot[1] + 0.45], size: (u) => {
        const t = u * DURATION;
        const fired = t > tFlip - 0.15 && t < tBack;
        return 0.18 * grow(u) * (fired ? 1.5 : 1);
      },
      color: 'primary', color2: 'core', glow: 0.9, p: { radius: 0.55, hole: 0, bloom: 1 },
    });
    fx.light({
      name: 'light', pos: [pivot[0] - 0.35, pivot[1] + 0.45], color: 'primary', radius: 2.2,
      intensity: (u) => (u * DURATION > tFlip - 0.15 && u * DURATION < tBack ? 0.9 : 0.25) * grow(u),
    });

    // Puffs of air from the piston as the arm fires, and dust kicked up where the parcel is struck.
    fx.sprites({
      name: 'puffs', sprite: 'puff', count: fx.p.puffs * n, at: tFlip, emit: 0.05, life: [0.35, 0.65],
      from: { shape: 'point', at: [pivot[0] + dir[0] * 0.3, pivot[1] + dir[1] * 0.3] }, dir: Math.atan2(dir[1], dir[0]), spread: 1.3, speed: [1, 2.6], drag: 3.2,
      size: [0.1, 0.2], sizeOver: keys([0, 0.5], [0.3, 1], [1, pix ? 0 : 0.6]), alphaOver: pix ? undefined : fade(0.05, 0.6), color: ['core', 'secondary'], glow: 0,
    });
    fx.sprites({
      name: 'puffs', sprite: 'puff', count: fx.p.puffs * 0.7 * n, at: CONTACT, emit: 0.05, life: [0.3, 0.55],
      from: { shape: 'disc', r: 0.15, at: [CONTACT_X, 0] }, spread: 6.3, speed: [0.8, 2.2], drag: 3.5,
      size: [0.08, 0.17], sizeOver: keys([0, 0.5], [0.3, 1], [1, pix ? 0 : 0.5]), alphaOver: pix ? undefined : fade(0.05, 0.6), color: ['core', 'accent'], glow: 0,
    });

    fx.feel({ at: CONTACT, shake: 0.08 });
    fx.sound('hit', { at: CONTACT - 0.02, volume: 0.6 });
    fx.sound('whoosh', { at: tFlip, volume: 0.5 });
  },
});
