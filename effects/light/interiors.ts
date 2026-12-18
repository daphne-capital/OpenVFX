import { defineEffect, ease, keys } from '../../core/index.ts';
import { windowPatch } from '../../shapes/light-interiors.ts';

/** One slide of the patch, in seconds: 4 s is a whole number of drawings in toon (15 a second) and pixel (12 a second). */
const PERIOD = 4;
const RELEASE = 0.8;

export default defineEffect({
  id: 'light.interiors',
  title: 'Window light',
  category: 'light',
  kind: 'lightcast',
  objects: [],
  use: 'A sunlit room: play it in front of an interior wall and floor and it slides a square of window sun from the sill across the boards and up the far wall; stop it when the light moves on.',
  find: {
    en: ['window light', 'sunlight patch', 'sunbeam on floor', 'morning sun', 'interior light', 'window sunlight', 'light through window', 'dust in sunlight', 'room light'],
    zh: ['窗光', '阳光斑', '窗户阳光', '晨光', '室内光', '光斑', '尘埃'],
  },
  events: ['ambient.dust'],
  timing: 'sustained',
  duration: PERIOD,
  release: RELEASE,
  attack: 0.4,
  extent: 4,
  center: [0, 1.8],
  extentMax: 5.6,
  params: {
    sillHeight: { default: 1, min: 0.35, max: 2, about: 'How high above the floor the patch starts, at the window sill, in units.' },
    walkSpeed: { default: 1, min: 0.6, max: 1.5, about: 'How far the patch walks in one slide: 0.6 a short step, 1.5 right across the room.' },
    edgeSoftness: { default: 0.5, min: 0, max: 1, about: 'How blurred the patch\'s edge is on the floor; on the wall it is always sharper. 0 is a hard edge.' },
    size: { default: 1, min: 0.6, max: 1.6, about: 'Size of the patch as a share of the usual.' },
    bars: { default: 0.1, min: 0, max: 0.3, about: 'Thickness of the window bars that cut the patch into panes; 0 for one plain square.' },
    lean: { default: 0.4, min: 0, max: 0.9, about: 'How far light on the floor is leaned over; 0 leaves it square.' },
    dimming: { default: 0.6, min: 0, max: 1, about: 'How much the patch dims as it climbs the wall; 0 keeps it as bright.' },
    dust: { default: 14, min: 0, max: 30, about: 'Specks of dust floating through the light each second; 0 for none.' },
  },
  variants: {
    dawn: {
      about: 'Early sun: a low, long, soft rose patch with a lot of dust.',
      colors: ['#ff9a6b', '#ffd2a8', '#ff6f91', '#fff0e0'], params: { edgeSoftness: 0.9, lean: 0.8, dust: 26, dimming: 0.3 },
    },
    moonlit: {
      about: 'A window of moon: a pale blue patch with crisp bars and few specks.',
      colors: ['#a9c8ff', '#5a74c8', '#7fa0ff', '#eef4ff'], params: { edgeSoftness: 0.15, bars: 0.22, dust: 5, dimming: 0.9 },
    },
    stained: {
      about: 'Light through coloured glass: wide bars and bold colours.',
      colors: ['#ff4f6d', '#3f7cff', '#ffd23f', '#ffffff'], params: { bars: 0.3, size: 1.3, dimming: 0.2 },
    },
    still: {
      about: 'A short, small patch that barely moves, with no dust.',
      params: { walkSpeed: 0.6, size: 0.7, dust: 0 }, parts: { dust: { off: true } },
    },
    morningCreep: {
      about: 'Warm golden morning sunlight without window bars, slowly creeping low across a nest or ground surface with drifting motes.',
      colors: ['#ffcf66', '#ff9b3d', '#ffe799', '#fff9db'],
      speed: 0.5,
      glow: 1.4,
      stretch: [1.25, 0.48],
      params: { sillHeight: 0.35, walkSpeed: 0.7, edgeSoftness: 1, size: 1.15, bars: 0, lean: 0.85, dimming: 1, dust: 16 },
    },
    gateSunbeam: {
      about: 'A crisp, slanted shaft of warm amber sunlight sweeping across the floor through a sliding warehouse gate, thick with glowing dust motes.',
      colors: ['#e8a23c', '#9c581a', '#ffd978', '#fff4d4'],
      speed: 0.85,
      density: 1.8,
      glow: 1.35,
      params: { sillHeight: 0.35, walkSpeed: 1.4, edgeSoftness: 0.4, size: 1.35, bars: 0, lean: 0.9, dimming: 0.25, dust: 30 },
      parts: {
        patch: { stretch: [0.65, 1.3] },
        halo: { stretch: [0.65, 1.3], brightness: 1.2 },
        dust: { size: 1.4, brightness: 1.15 },
      },
    },
    warmSlide: {
      about: 'A square of golden light slides across the floor with a soft amber smear behind it.',
      colors: ['#ffa333', '#ff3905', '#ff5b08', '#ffd783'],
      speed: 1.35,
      params: { sillHeight: 0.35, walkSpeed: 1.2, edgeSoftness: 0.18, size: 0.75, bars: 0, lean: 0, dimming: 0.8, dust: 0 },
      parts: {
        patch: { stretch: [1, 1.75] },
        halo: { stretch: [1, 1.24], size: 1.15, delay: 0.22, offset: [-0.3, 0], brightness: 1.2, colors: ['#ff6a13', '#ff4a08', '#ff8414', '#ffae36'] },
        dust: { off: true }, sun: { off: true },
      },
    },
    floorShadow: {
      about: 'A long, skewed dark window shadow creeping slowly across the floor, with no glow or dust.',
      colors: ['#4f5c78', '#252c3d', '#3a445c', '#6e7c99'],
      blend: 'normal',
      speed: 0.55,
      glow: 0,
      stretch: [1.42, 0.5],
      params: { sillHeight: 0.35, walkSpeed: 0.74, edgeSoftness: 0.38, size: 1.12, bars: 0.25, lean: 0.9, dimming: 0.9, dust: 0 },
      parts: { dust: { off: true }, sun: { off: true } },
    },
    snowSunbeam: {
      about: 'A low stripe of pale gold sunlight slides across snow, catching ice crystals along its blue fringe.',
      colors: ['#ffda86', '#439aff', '#bceaff', '#fff7cc'],
      speed: 0.72,
      stretch: [1, 0.21],
      params: { sillHeight: 0.35, walkSpeed: 1.25, edgeSoftness: 1, size: 1.2, bars: 0, lean: 0.9, dimming: 1, dust: 22 },
      parts: {
        patch: { stretch: [0.82, 1.8], brightness: 0.84 },
        halo: { stretch: [1, 2], brightness: 1.85, colors: ['#bedfff', '#6abaff', '#82d7ff', '#effaff'] },
        dust: { size: 2, offset: [0, -0.8], colors: ['#e4f5ff', '#92ceff', '#bceaff', '#ffffff'] },
        sun: { off: true },
      },
    },
    sandSunbeam: {
      about: 'A low ribbon of golden sunlight slides across sand, picking out fine grains in its amber fringe.',
      colors: ['#ffbd32', '#cf721f', '#ffdc72', '#fff2b0'],
      speed: 0.8,
      stretch: [1, 0.11],
      density: 1.5,
      glow: 0.85,
      params: { sillHeight: 0.35, walkSpeed: 1.25, edgeSoftness: 1, size: 1.3, bars: 0, lean: 0.9, dimming: 1, dust: 28 },
      parts: {
        patch: { stretch: [0.86, 2.65], brightness: 0.72 },
        halo: { stretch: [1, 3.6], brightness: 2 },
        dust: { size: 1.9, offset: [0, -1.25], colors: ['#ffbf4a', '#c0772c', '#ed972a', '#ffdc77'] },
        sun: { off: true },
      },
    },
    slidingPanes: {
      about: 'A translucent cyan pane slides over a trailing sheet of violet light.',
      colors: ['#21daef', '#963fff', '#153864', '#71ffec'],
      speed: 1.15,
      glow: 0.18,
      intensity: 0.75,
      params: { sillHeight: 0.35, walkSpeed: 1.15, edgeSoftness: 0.02, size: 1.28, bars: 0, lean: 0, dimming: 0.12, dust: 0 },
      parts: {
        patch: { stretch: [0.88, 1.35], brightness: 0.62 },
        halo: { stretch: [0.69, 1.05], delay: 0.2, offset: [-0.72, 0.24], brightness: 1.08, colors: ['#af36ff', '#aa27ff', '#f334ff', '#cb59ff'] },
        dust: { off: true }, sun: { off: true },
      },
    },
    warmWindowFade: {
      about: 'Four panes of amber sunlight fade as they climb the wall.',
      colors: ['#ffae4c', '#d55b22', '#ff8538', '#ffe5ab'],
      speed: 0.75,
      params: { sillHeight: 0.55, walkSpeed: 0.6, edgeSoftness: 0.45, size: 1.32, bars: 0.14, lean: 0.18, dimming: 1, dust: 0 },
      parts: { halo: { brightness: 0.45 }, dust: { off: true }, sun: { off: true } },
    },
  },
  build(fx) {
    const { sillHeight: sill, walkSpeed, edgeSoftness: edge, size, bars, lean, dimming } = fx.p;
    const n = fx.intensity;
    const soft = fx.look.edge > 0.2;
    const L = 2.3 * walkSpeed;
    const FLOOR = 0.35;
    const CLIMB = 2.1;
    // The slide: along the floor in the first part of the period, then up the wall. 0 to 1 each.
    const smooth = ease.smooth;
    const along = (u: number): number => smooth(Math.min(1, u / 0.62));
    const up = (u: number): number => smooth(Math.min(1, Math.max(0, (u - 0.5) / 0.42)));
    const settle = (u: number): number => smooth(Math.min(1, u / 0.35));
    // The patch grows in and out at the ends of the period, so the loop closes on nothing.
    const env = (u: number): number => smooth(Math.min(1, u / 0.12)) * smooth(Math.min(1, (1 - u) / 0.12));
    const pos = (u: number): [number, number] => [-L + 1.8 * L * along(u), FLOOR + (sill - FLOOR) * (1 - settle(u)) + CLIMB * up(u)];
    const half = 1.55 * size;
    const squash = (u: number): number => 0.5 + 0.5 * up(u);
    // Soft edges sharpen as the patch climbs.
    const blur = (u: number): number => 0.5 * edge * (1 - 0.8 * up(u));
    const dim = (u: number): number => (soft ? 1 - 0.7 * dimming * up(u) : 1);

    const patch = (name: string, k: number, color: 'gold' | 'secondary', color2: 'core' | 'secondary', alpha: (u: number) => number, p: Record<string, (u: number) => number>) => {
      fx.shape(windowPatch, {
        name, pos, size: [(u) => half * k * env(u), (u) => half * k * env(u) * squash(u)], color, color2, color3: 'accent', alpha,
        glow: soft ? 0.7 : 0, p, close: { size: keys([0, 1], [0.6, 0]) },
      });
    };

    // The halo: light spilling round the patch, a blurred copy in soft themes and a plain fringe in flat ones.
    patch('halo', soft ? 1.3 : 1.28, 'secondary', 'secondary', (u) => (soft ? 0.3 * dim(u) : 1), {
      soft: () => (soft ? 0.5 : 0), skew: (u) => lean * (1 - up(u)), bars: () => 0, boards: () => 4, grain: () => 0,
    });
    patch('patch', 1, 'gold', 'core', dim, {
      soft: blur, skew: (u) => lean * (1 - up(u)), bars: () => bars, boards: (u) => 4 * (1 - 0.5 * up(u)) + 1, grain: (u) => 0.55 - 0.3 * up(u),
    });

    fx.sprites({
      name: 'dust', sprite: 'mote', rate: fx.p.dust * n, life: [1.5, 2],
      from: { shape: 'box', w: 2 * L + 1.6, h: 3.4, at: [0.2 * L, 1.7] }, dir: 0, spread: 6.28, speed: [0.03, 0.12], gravity: 0.05, drag: 0.3,
      size: [0.04, 0.08], sizeOver: keys([0, 0.2], [0.25, 1], [0.75, 1], [1, 0]), color: ['core', 'gold', 'accent'], glow: 1,
      wobble: { amp: 0.07, freq: 0.6 }, close: { size: keys([0, 1], [0.4, 0]) },
    });

    fx.light({ name: 'sun', pos: [0, 1.5], color: 'gold', intensity: (u) => 0.5 * env(u) * (0.6 + 0.4 * dim(u)), radius: 5 });
    fx.sound('sweep', { loop: true, volume: 0.2 });
  },
});
