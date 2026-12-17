import { bump, clamp01, defineEffect, ease, keys, ramp } from '../../core/index.ts';
import type { Particle, Role } from '../../core/index.ts';
import { brokenTower } from '../../shapes/ambient-wasteland.ts';
import { disc, glow, ring } from '../../shapes/basic.ts';
import { solidRing } from '../../shapes/solid.ts';

// One cycle of the storm. 4 s is a whole number of drawings in the stepped themes, and every particle's life divides it.
const PERIOD = 4;
const RELEASE = 0.8;
// Where the tower's shape puts its edges, in the shape's own units (see shapes/ambient-tower.ts).
const BODY_X = 0.8;
const BODY_Y = 0.92;
const WIN_H = 1.84;

const tri = (x: number): number => Math.abs(x - Math.floor(x) - 0.5) * 2;
const smooth = (a: number, b: number, x: number): number => ease.smooth(clamp01((x - a) / (b - a)));
/** The shape's top edge at x, in its own units. */
const topAt = (top: number, x: number): number => top - 0.3 * tri(x * 1.3 + 0.2) - 0.2 * smooth(-0.2, 0.8, x);

/** The hue of a colour in degrees, 0 to 360, or -1 for a grey. */
function hueOf(c: readonly [number, number, number]): number {
  const max = Math.max(c[0], c[1], c[2]);
  const chroma = max - Math.min(c[0], c[1], c[2]);
  if (chroma < 0.12) return -1;
  const h = max === c[0] ? (c[1] - c[2]) / chroma : max === c[1] ? (c[2] - c[0]) / chroma + 2 : (c[0] - c[1]) / chroma + 4;
  return (((h * 60) % 360) + 360) % 360;
}

const SAND_HUE = 32;
const apart = (h: number): number => (h < 0 ? 180 : Math.min(Math.abs(h - SAND_HUE), 360 - Math.abs(h - SAND_HUE)));

export default defineEffect({
  id: 'ambient.wasteland',
  title: 'Wastelands and Survival',
  category: 'ambient',
  kind: 'fog',
  objects: ['tower', 'window'],
  use: 'A dust storm rolls over a ruined tower in the scene: play it at the tower\'s foot while the storm lasts, and drive `veil` and `glow` live with handle.set to thicken the storm or light the windows.',
  find: {
    en: ['sand storm', 'dust storm', 'sand veil', 'wasteland', 'ruined tower', 'ruins', 'dust', 'survival', 'storm front', 'post apocalyptic', 'haze'],
    zh: ['沙尘暴', '沙暴', '废土', '废墟', '尘土', '末日', '风沙'],
  },
  events: ['weather.fog', 'ambient.dust'],
  timing: 'reactive',
  duration: PERIOD,
  release: RELEASE,
  extent: 5.4,
  // The square holds the tower and the veil above it: centred half way up the default tower.
  center: [0, 2.3],
  // The tallest tower (6.5 units) with the widest storm, and the grit it flings, still inside.
  extentMax: 8,
  source: 'wasteland/sand-veil-over-a-tower',
  params: {
    veil: { default: 1, min: 0.3, max: 2, about: 'How thick the storm front is: how many dust clouds roll over the tower. The game can also drive its strength live with handle.set("veil", n), 0 to 1.5.' },
    gust: { default: 2, min: 0.8, max: 4.5, about: 'How fast the wind carries the dust along, in units per second.' },
    glow: { default: 0.7, min: 0.2, max: 1.2, about: 'How brightly the tower\'s lit windows glow. The game can also drive it live with handle.set("glow", n).' },
    height: { default: 4.5, min: 3, max: 6.5, about: 'Height of the ruined tower, in units; the veil rises with it to swallow its top floors.' },
    width: { default: 2.4, min: 1.6, max: 3.6, about: 'Width of the tower, in units.' },
    grit: { default: 1, min: 0.2, max: 3, about: 'How much fast, stinging grit the wind flings ahead of the clouds.' },
    coin: { default: 1, min: 0.5, max: 1.7, about: 'Size of the bright window that shows through the gap, as a share of the usual size.' },
    gap: { default: 1, min: 0.5, max: 1.8, about: 'How wide the pocket of clear air is where the wind has torn the veil open round the window.' },
    cloud: { default: 1, min: 0.6, max: 1.7, about: 'Size of each dust cloud, as a share of the usual size.' },
  },
  variants: {
    duststorm: {
      about: 'A howling storm: thick clouds, fast wind and a spray of grit, with only a thin window of light.',
      params: { veil: 1.9, gust: 4, grit: 2.6, glow: 0.4, gap: 0.6 },
    },
    snow: {
      about: 'A whiteout over a dead tower: pale snow clouds drifting slowly, a cold window glowing through.',
      colors: ['#dcecff', '#7da6d8', '#fff7c2'], params: { gust: 1, veil: 1.3, grit: 0.4, cloud: 1.3 }, parts: { grit: { sprite: 'disc' } },
    },
    ember: {
      about: 'A fire storm: red-orange clouds and a tower whose every window glows.',
      colors: ['#ff6a2a', '#8f1d0f', '#ffcf6a'], params: { glow: 1.2, veil: 1.4, gust: 2.8, grit: 1.8 },
    },
    clearing: {
      about: 'The storm is breaking up: a few thin clouds, a wide gap and a big bright window.',
      params: { veil: 0.4, gap: 1.8, coin: 1.5, grit: 0.3, gust: 1.2 },
    },
    snowPowder: {
      about: 'Fine white snow powder and pale drifting puffs swept sideways by a brisk wind.',
      colors: ['#f5faff', '#c4dffa', '#ffffff'],
      params: { veil: 1.35, gust: 3.8, grit: 3, cloud: 1.1, gap: 0.5, width: 1.6, height: 3.2 },
      parts: {
        tower: { off: true },
        window: { off: true },
        haze: { off: true },
        veil: { stretch: [1.35, 0.72] },
        grit: { sprite: 'disc', size: 1.7 },
      },
    },
    goldDust: {
      about: 'A billowing cloud of warm gold dust and shimmering motes carried sideways on the wind.',
      colors: ['#ffd038', '#b87d14', '#fff2a6'],
      glow: 1.15,
      params: { veil: 1.65, gust: 2.4, grit: 2.2, cloud: 1.35, gap: 0.5, width: 2.0, height: 3.4 },
      parts: {
        tower: { off: true },
        window: { off: true },
        haze: { off: true },
        veil: { stretch: [1.2, 0.9] },
        grit: { sprite: 'mote', size: 1.6, brightness: 1.15 },
      },
    },
    sinkingGrit: {
      about: 'A tan veil of fine sand and sinking grit drifting steadily downward like a curtain.',
      colors: ['#d4b483', '#8f6f47', '#f0dec0'],
      params: { veil: 1.35, gust: 1.1, grit: 2.8, cloud: 0.95, gap: 0.5, width: 1.6, height: 4.2 },
      parts: {
        tower: { off: true },
        window: { off: true },
        haze: { off: true },
        veil: { rotation: -1.5708, offset: [-2.2, 2.3], opacity: 0.8 },
        grit: { rotation: -1.5708, offset: [-2.2, 2.3], sprite: 'mote', size: 1.5 },
      },
    },
  },
  build(fx) {
    const n = fx.intensity;
    const { veil, gust, height, width, grit } = fx.p;
    const flat = fx.look.solid > 0;
    const pix = fx.look.theme.pixel > 0;
    const soft = fx.look.edge > 0.2;
    const chunk = fx.look.chunk;

    // ---- the tower, set on the ground at the origin
    const quadW = width / 2 / BODY_X;
    const quadH = height / 2 / BODY_Y;
    const cols = Math.max(2, Math.round(width / 0.6));
    const rows = Math.max(4, Math.round(height / 0.55));
    const TOP = 0.9;
    // The lit window the sun finds: the second column from the right, the second floor from the top where the body is
    // still standing.
    const winCol = cols - 2;
    const winUvX = -BODY_X + ((winCol + 0.5) * 2 * BODY_X) / cols;
    const limit = topAt(TOP, winUvX) - 0.12 - 0.3 * (WIN_H / rows);
    let winRow = rows - 1;
    while (winRow > 0 && -BODY_Y + ((winRow + 0.5) * WIN_H) / rows > limit) winRow -= 1;
    winRow = Math.max(0, winRow - 1);
    const winUvY = -BODY_Y + ((winRow + 0.5) * WIN_H) / rows;
    const winX = winUvX * quadW;
    const winY = height / 2 + winUvY * quadH;

    // ---- colours
    // A storm is sand-coloured: the role of the theme nearest to a brown (hue about 30 degrees), unless the game gave
    // the part its colours, which land on primary. Roles are chosen by looking at the theme's own colours.
    const sandRole = (['gold', 'bad', 'primary', 'secondary', 'accent'] as const)
      .map((r) => ({ r, d: apart(hueOf(fx.look.rgb[r])) }))
      .sort((a, b) => a.d - b.d)[0]?.r ?? 'primary';
    const sand = (part: string): Role => (fx.recoloured(part) || fx.recoloured() ? 'primary' : sandRole);
    // A cloud mixes the sand with the deeper shade in its shadow; a list of colours reaches secondary and accent too.
    const cloudPaint = (part: string): readonly Role[] => [sand(part), 'secondary', sand(part), 'accent'];

    fx.shape(brokenTower, {
      name: 'tower', pos: [0, height / 2], size: [quadW, quadH], color: 'secondary', color2: 'accent', color3: 'core',
      glow: 0,
      p: { cols, rows, lit: 0.38, glow: () => fx.input('glow', fx.p.glow), top: TOP, darkCol: winCol, darkRow: winRow, shade: 0.55 },
      close: { size: keys([0, 1], [0.7, 1], [1, 0]) },
    });

    // ---- the light of the lit windows, hanging in the dust round the tower
    if (soft) {
      fx.shape(glow, {
        name: 'haze', pos: [0, height * 0.62], size: [width * 1.2, height * 0.7], color: 'accent', color2: 'core', glow: 1,
        alpha: () => 0.1 + 0.18 * clamp01(fx.input('glow', fx.p.glow) / 1.2), p: { power: 1.7 },
      });
    }
    fx.light({ name: 'haze', pos: [winX, winY], color: 'accent', intensity: () => 0.4 + 0.9 * fx.input('glow', fx.p.glow), radius: 2.5 + width });

    // ---- the storm
    // The veil sits over the tower's top floors and is torn open round the sunlit window. Cloud centres fade in and
    // out across the field, and are cleared from the pocket of air round the window.
    const field = width * 0.8 + 2.4;
    const pocket = 0.9 * fx.p.gap + 0.1 * width;
    const clearing = (p: Particle): void => {
      const dx = p.x - winX;
      const dy = p.y - winY;
      const edge = smooth(field, field - 1.8, Math.abs(p.x));
      const clear = smooth(pocket * 0.55, pocket * 1.25, Math.hypot(dx, dy * 1.2));
      const live = clamp01(fx.input('veil', 1));
      p.alpha *= edge * clear * live;
      p.size *= 0.35 + 0.65 * edge * (0.5 + 0.5 * clear);
    };
    const cloudSize = fx.p.cloud;
    // Flat themes draw every mark solid and enlarged: smaller clouds there keep the tower and its window readable.
    const calm = flat ? 0.65 : 1.5;
    const seeOut = pix ? undefined : keys([0, 0], [0.16, 1], [0.8, 1], [1, 0]);
    fx.sprites({
      name: 'veil', sprite: soft ? 'glow' : 'smoke', rate: 11 * veil * n, life: [PERIOD / 2, PERIOD],
      from: { shape: 'box', w: 2 * field, h: height * 0.55, at: [0, height * 0.78] }, dir: 0, spread: 0.12, speed: [0.75 * gust, 1.1 * gust], drag: 0.05,
      size: [0.7 * cloudSize * calm, 1.3 * cloudSize * calm], sizeOver: keys([0, 0.4], [0.3, 1], [0.8, 1], [1, 0.6]), aspect: [1, 1.5], rot: [-0.3, 0.3], spin: [-0.15, 0.15],
      alpha: pix ? 1 : 0.8, alphaOver: seeOut, color: cloudPaint('veil'), glow: 0, wobble: { amp: 0.25, freq: 0.5 },
      each: clearing, close: { size: ramp(1, 0, ease.in) },
    });
    // A lower, thinner fog keeps the foot of the tower in the storm too.
    fx.sprites({
      name: 'veil', sprite: soft ? 'glow' : 'smoke', rate: 5 * veil * n, life: [PERIOD / 2, PERIOD],
      from: { shape: 'box', w: 2 * field, h: height * 0.3, at: [0, height * 0.18] }, dir: 0, spread: 0.1, speed: [0.5 * gust, 0.9 * gust], drag: 0.05,
      size: [0.5 * cloudSize * calm, 1 * cloudSize * calm], sizeOver: keys([0, 0.4], [0.3, 1], [0.8, 1], [1, 0.6]), aspect: [1, 1.6], rot: [-0.2, 0.2],
      alpha: pix ? 1 : 0.6, alphaOver: seeOut, color: cloudPaint('veil'), glow: 0,
      each: clearing, close: { size: ramp(1, 0, ease.in) },
    });

    // Grit: fast stinging streaks that run ahead of the clouds and sag a little under gravity.
    const gritCover = (p: Particle): void => {
      p.alpha *= smooth(field, field - 1.5, Math.abs(p.x)) * clamp01(fx.input('veil', 1));
    };
    fx.sprites({
      name: 'grit', sprite: flat ? 'mote' : 'streak', rate: 9 * grit * veil * n, life: [PERIOD / 4, PERIOD / 2],
      from: { shape: 'box', w: 2 * field, h: height * 1.1, at: [0, height * 0.55] }, dir: -0.05, spread: 0.12, speed: [3.2 * gust, 4.6 * gust], gravity: 0.5, drag: 0.1,
      size: flat ? [0.05 * chunk, 0.08 * chunk] : [0.025, 0.04], aspect: flat ? 1 : [6, 11], rot: flat ? undefined : 'velocity',
      alpha: pix ? 1 : 0.7, alphaOver: seeOut, color: ['core', sand('grit'), 'secondary'], glow: soft ? 0.5 : 0,
      each: gritCover, close: { size: ramp(1, 0, ease.in) },
    });

    // ---- the window: where the wind tears a gap the sunlit window shows like a bright coin, once a cycle
    const coinR = 0.32 * fx.p.coin;
    const coinOn = keys([0, 0], [0.18, 1.15], [0.26, 1], [0.7, 1], [0.88, 0]);
    if (soft) {
      fx.shape(glow, {
        name: 'window', pos: [winX, winY], size: coinR * 5, color: 'accent', color2: 'core', glow: 1,
        alpha: (u) => 0.55 * coinOn(u), p: { power: 1.5 },
      });
    }
    const flare = coinR * 3;
    fx.shape(disc, {
      name: 'window', pos: [winX, winY], size: (u) => flare * 0.5 * coinOn(u), color: 'accent', color2: 'core', glow: 0.9,
      p: { radius: 0.6, hole: 0, bloom: 0.6 },
      close: { size: ramp(1, 0, ease.in) },
    });
    // The glint that runs over the coin as the gap opens: a ring that swells out and thins.
    if (flat) {
      fx.shape(solidRing, {
        name: 'window', pos: [winX, winY], size: flare, color: 'core', color2: 'accent', color3: 'primary',
        p: { radius: (u) => 0.45 + 0.5 * ease.outCubic(clamp01((u - 0.15) / 0.3)), width: (u) => 0.1 * chunk * (1 - ease.in(clamp01((u - 0.15) / 0.3))) * (u > 0.15 && u < 0.45 ? 1 : 0) },
      });
    } else {
      fx.shape(ring, {
        name: 'window', pos: [winX, winY], size: flare * 1.2, color: 'core', color2: 'accent', color3: 'primary', glow: 0.8,
        alpha: (u) => 0.8 * bump(0.3)(clamp01((u - 0.12) / 0.4)),
        p: { radius: (u) => (0.35 + 0.6 * ease.outCubic(clamp01((u - 0.15) / 0.4))) / 1.2, width: (u) => 0.08 * (1 - clamp01((u - 0.15) / 0.4)) + 0.015, bloom: 0.8 },
      });
    }

    fx.sound('rain', { loop: true, volume: 0.25, pitch: 0.6 });
    fx.sound('whoosh', { when: 'stop', volume: 0.35 });
  },
});
