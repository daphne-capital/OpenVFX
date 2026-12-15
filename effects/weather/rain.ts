import { clamp01, defineEffect, ease, fade, hash01, keys, parseColor } from '../../core/index.ts';
import type { Fx, Particle, Rgb, Role } from '../../core/index.ts';

type Params = 'density' | 'wind' | 'area' | 'height' | 'length' | 'thickness' | 'far' | 'splashes';

/**
 * Half the height of the rain at the default size, in units: drops enter at +top and land at -top. Wider rain is
 * at least 9/16 of its width tall, so the widest area covers a whole 24 by 13.5 unit view with its soft top and side
 * edges outside it.
 */
const TOP = 4;

/**
 * Most streaks in the air at once, so a whole-view downpour stays within twice the library's particle budget (the
 * allowance a play at intensity 3 gets). The default size never comes near it.
 */
const MOST = 2000;

/**
 * Drag on the drops. Each is pulled by a gravity of DRAG x its depth's speed, so it falls at that speed, as a raindrop
 * at its terminal speed does, and is born already falling at it. The game's gravity (Styling.gravity) scales both the
 * pull and the speed a drop is born with: weaker, and the rain falls slower; 0 (a top-down game), and the drops hang
 * still all through the rain; reversed, and the rain falls upward.
 */
const DRAG = 4;

/** One depth of falling streaks. Drop lives divide the 1 s period, so a baked loop repeats exactly. */
interface Depth {
  /** The part's name. */
  name: string;
  /** Drops per second for each unit of width, at density 1. */
  perUnit: number;
  /** Fall speed in units per second. */
  fall: readonly [number, number];
  life: number;
  size: readonly [number, number];
  aspect: readonly [number, number];
  alpha: number;
  glow: number;
  /** The far rain: painted a second shade of water, so a game's second colour reaches it. */
  deep: boolean;
}

const FAR: Depth = { name: 'farDrops', perUnit: 14, fall: [10, 11.5], life: 1, size: [0.045, 0.06], aspect: [8, 11], alpha: 0.55, glow: 0.5, deep: true };
const NEAR: Depth = { name: 'drops', perUnit: 13, fall: [18, 20], life: 0.5, size: [0.07, 0.1], aspect: [9, 13], alpha: 0.95, glow: 0.7, deep: false };

/**
 * In pixel themes that step, how bright a drop in the theme's own colours is drawn: one dim shade, so drops jumping
 * about do not flicker. A game's own colours are drawn as given.
 */
const DIM = 0.7;

/** The hue of water, in degrees: the blue a theme's watery colour sits nearest. */
const WATER_HUE = 205;

/** How far a colour is from reading as water: its hue's distance from WATER_HUE in degrees, 180 for a grey. */
function dry(c: Rgb): number {
  const max = Math.max(c[0], c[1], c[2]);
  const chroma = max - Math.min(c[0], c[1], c[2]);
  if (chroma < 0.15) return 180;
  const h = max === c[0] ? (c[1] - c[2]) / chroma : max === c[1] ? (c[2] - c[0]) / chroma + 2 : (c[0] - c[1]) / chroma + 4;
  const d = Math.abs((((h * 60) % 360) + 360) % 360 - WATER_HUE);
  return Math.min(d, 360 - d);
}

/** The rain itself, shared by the full and the reduced-motion version. */
function rain(fx: Fx<Params>, depths: readonly Depth[]): void {
  const half = fx.p.area / 2;
  const top = Math.max(fx.p.height / 2, fx.p.area * (9 / 32));
  // Taller rain falls faster by the same share, so every drop still crosses it within its life (lives must divide
  // the period), and starts more drops by that share, so it stays as thick per unit of area. Both are 1 at the
  // default size.
  const pace = top / TOP;
  // Which way the rain falls: down, or up when the game turns gravity round. `pull` is how strongly it falls.
  const up = fx.look.gravity < 0 ? -1 : 1;
  const pull = Math.abs(fx.look.gravity);
  const wind = fx.p.wind;
  const dir = Math.atan2(-up, wind);
  const stretch = Math.hypot(1, wind);
  // Drops are born beyond the top edge, shifted upwind by how far the wind carries them on the way down, and are
  // clipped softly to the area: they fade in at the top, out at the sides, and vanish where they land.
  // A raised game floor shortens the falling column. Use the same landing
  // plane for emission, streak clipping and the time of the first splash.
  const bottom = up > 0 ? Math.max(-top, fx.look.floor?.y ?? -top) : -top;
  const height = Math.max(0, top - bottom);
  const drift = wind * height;
  const spawnW = fx.p.area + Math.abs(drift);
  // Pixel themes draw a see-through mark as a dither, which breaks a thin far streak into loose dots: there only the
  // nearest depth is drawn (depths are listed far to near), solid. Where such a theme also steps, every drop jumps
  // to a fresh spot on each drawing, and bright blocks doing that all over the rain read as flicker: there the
  // drops and their splashes take one dim shade of 'accent' (a steel blue in a pixel palette), so one drop changes
  // the picture little.
  const coarse = fx.look.theme.pixel > 0;
  const stepped = coarse && fx.look.theme.fps > 0;
  const drawn = coarse ? depths.slice(-1) : depths;
  // The far rain's own amount; the near rain (the last depth) is always drawn at full.
  const amount = (d: Depth): number => (d === drawn[drawn.length - 1] ? 1 : fx.p.far);
  // Inked themes outline every mark by a share of its width, so a long streak's hair-thin tail is all ink and reads
  // as dark specks: there each drop is a short inked oval. Not a teardrop: its point is narrower than two outlines, so
  // it is drawn all ink and leaves a dark speck at the top of every drop at game size.
  const inked = fx.look.outline > 0;
  // Compensate for the theme's size boost on small marks. A rain streak
  // already spans several art cells, unlike an individual spark.
  const fat = inked ? 1.2 / Math.sqrt(fx.look.chunk) : 1;
  // On a pixel grid a drop keeps its full length: the grid already draws it as a run of solid blocks. The ink at the
  // two ends of an oval stretches with it, so in inked themes a longer drop grows by the square root of `length`:
  // long ovals would otherwise end in dark caps that read as specks.
  const short = inked && !coarse ? 3 : stepped ? 1.75 : 1;
  const long = inked && !coarse ? Math.sqrt(fx.p.length) : fx.p.length;
  // Soft themes fade a streak's edge, so they get slightly wider streaks to keep the same weight.
  const wide = (1 + 0.3 * fx.look.edge) * fx.p.thickness / (coarse ? Math.sqrt(fx.look.chunk) : 1);
  // Heavy drops are shorter as well as wider, so a thick streak reads as a fat drop and not as a long smear.
  const heavy = Math.sqrt(Math.max(1, fx.p.thickness));
  // Limit the projected streak before clipping. Leave space to travel through the
  // side fade even when the full sheet is narrower than a long slanting drop.
  const fit = (length: number, x: number, y: number): number =>
    Math.min(length, half * 0.38 / Math.max(0.001, Math.abs(x)), height * 0.23 / Math.max(0.001, Math.abs(y)));
  // How each depth falls under the game's gravity, and where its drops are born.
  const plan = (d: Depth) => {
    // On a pixel grid a streak thinner than the near rain breaks into steps with gaps, so none is drawn thinner.
    const size = coarse
      ? [Math.max(d.size[0], NEAR.size[0]) * wide, Math.max(d.size[1], NEAR.size[1]) * wide] as const
      : [d.size[0] * wide * fat, d.size[1] * wide * fat] as const;
    const aspect = [d.aspect[0] * long / (short * heavy), d.aspect[1] * long / (short * heavy)] as const;
    // The fastest a drop is born, and the speed the pull holds them at, both scaled by the game's gravity.
    const v0 = d.fall[1] * stretch * pace * pull;
    const speed = ((d.fall[0] + d.fall[1]) / 2) * stretch * pace;
    // When the fastest drop reaches the floor, along its slanted path, under the game's gravity.
    const reach = fit(size[1] * fx.look.chunk * aspect[1] * 0.9, Math.cos(dir), Math.sin(dir)) / stretch;
    const path = Math.max(0, height + 0.2 - reach) * stretch;
    const terminal = pull * speed - up * fx.look.lift * stretch / DRAG;
    const went = (s: number, v = v0): number => terminal * s + (v - terminal) * (1 - Math.exp(-DRAG * s)) / DRAG;
    let t = 0;
    while (t <= d.life && went(t) < path) t += 1 / 240;
    // How much of the way to the floor the slowest drop born above the rain gets in its life: past 1 at full gravity.
    const cover = path > 0 ? went(d.life, d.fall[0] * stretch * pace * pull) / path : 1;
    // Drops born above the rain fill it only while they reach the floor. Under weaker gravity the rest are born all
    // through the rain and the band above it that a drop falls through in its life, so slow rain still fills the
    // area evenly, from top to floor; at gravity 0 every drop is born there and hangs still.
    const fromTop = ease.smooth(clamp01((cover - 0.85) / 0.15));
    const fallV = Math.max(0, went(d.life, pull * speed) / stretch);
    // How far the game's wind (Styling.wind) carries a drop sideways in its life: those born inside start upwind.
    const sway = (fx.look.wind / DRAG) * (d.life - (1 - Math.exp(-DRAG * d.life)) / DRAG);
    const across = fx.p.area + Math.abs(wind * fallV) + Math.abs(sway);
    // How many more drops are born inside than above, so the rain is as thick as at full gravity: a drop born above
    // is seen for the time it takes to cross the rain; one born inside for the share of its life it spends in the
    // rain and not fading in or out (about 0.7).
    const dense = Math.min(d.life, (height * stretch) / speed) * (height + 0.4 + fallV) / (d.life * Math.max(0.1, height) * 0.7);
    return { d, size, aspect, v0, speed, cover, fromTop, fallV, sway, across, dense, t };
  };
  const plans = drawn.map(plan);
  const inAir = plans.reduce((sum, { d, fromTop, across, dense }) =>
    sum + d.perUnit * amount(d) * pace * d.life * (spawnW * fromTop + across * dense * (1 - fromTop)), 0) * fx.p.density * fx.intensity;
  // In stepped styles a falling streak jumps to a fresh position each
  // frame. Leave more open sky around the much wider blocks and inked ovals,
  // especially where a dark silhouette crosses a light background.
  const spacing = stepped ? (fx.look.backdrop === 'light' ? 0.7 : 0.76) : inked ? 0.83 : 1;
  const k = fx.p.density * fx.intensity * Math.min(spacing, MOST / Math.max(1e-6, inAir));
  // Past twice the default flow of drops (a downpour, a storm played harder, wide streaks) the streaks get fainter
  // as they get more: full-strength streaks that thick make the whole picture flicker, which WCAG 2.3.1 counts as
  // flashing. Wider streaks also keep the light of a default one, spread over more width: a wide bright streak
  // sweeping past changes a spot's brightness enough to count as a flash on its own.
  const faint = Math.min(1, Math.sqrt(2 / (k * pace * Math.max(1, fx.p.thickness) ** 1.5)));
  // Leave room for overlapping sheets. A white, additive foreground
  // streak crossing another used to pulse much brighter than the rain.
  const wetGlass = 1 - 0.22 * fx.look.edge;
  const thin = Math.min(1, 1 / Math.sqrt(fx.p.thickness));
  // The top and sides fade over a wide band so the rain has no hard box edge; the bottom is the floor. The sides and
  // the floor are judged at the streak's ends, so long slanted streaks never poke out of the area.
  const side = Math.min(1.4, half * 0.6);
  // On dark backdrops the stepped pixel shade is darkened, unless the game gave the part its colours.
  const shade = (part: string) => {
    const dim = stepped && fx.look.backdrop !== 'light' && !fx.recoloured(part) ? DIM : 1;
    const glass = stepped && fx.look.backdrop === 'light' && !fx.recoloured(part);
    return (p: Particle): void => {
      // Simulate transmitted light without dithering each moving pixel.
      // Retain the game's blend, including a completely unlit palette.
      if (glass) p.glow = Math.min(0.32, 1.95 * Math.sqrt(p.glow));
      p.rgb[0] *= dim; p.rgb[1] *= dim; p.rgb[2] *= dim;
    };
  };
  // `early`: how far short of the floor drops born above the rain end their life (0 when every drop lands): weak
  // gravity. Those drops then fade out over the end of their life, so the rain thins out in the air instead of
  // stopping at a hard line. `inside`: drops born inside the rain, which fade in and out over their life.
  const clip = (part: string, speed: number, early: number, inside: boolean) => {
    const dim = shade(part);
    const fadeOut = clamp01(early * 4);
    const fx0 = Math.cos(dir) * 0.05 * speed;
    const fy0 = Math.sin(dir) * 0.05 * speed;
    return (p: Particle): void => {
      dim(p);
      const left = 1 - p.age / p.life;
      if (fadeOut > 0) p.alpha *= 1 - fadeOut * (1 - ease.smooth(clamp01(left / 0.4)));
      if (inside) p.alpha *= ease.smooth(clamp01(p.age / p.life / 0.3)) * ease.smooth(clamp01(left / 0.3));
      // A slow drop is a short one, as a streak is motion, and a little rounder, so it keeps some of its weight; one
      // that does not move at all is a round drop hanging in the air, pointing the way the rain falls.
      const moving = Math.hypot(p.vx, p.vy);
      const was = p.aspect;
      p.aspect = Math.max(Math.min(was, 1.2), was * clamp01(moving / (0.8 * speed)));
      p.size *= (was / p.aspect) ** 0.35;
      if (moving < 0.25 * speed) p.rot = Math.atan2(p.vy + fy0, p.vx + fx0);
      const len = fit(p.size * p.aspect * 0.9, Math.cos(p.rot), Math.sin(p.rot));
      p.aspect = len / Math.max(1e-6, p.size * 0.9);
      const y = up * p.y;
      const head = up * (p.y + Math.sin(p.rot) * len);
      const outer = Math.abs(p.x) + Math.abs(Math.cos(p.rot)) * len;
      p.alpha *= ease.smooth(clamp01((top + 0.4 - y) / 1.6)) * clamp01((head - bottom) / 0.35)
        * ease.smooth(clamp01((half - outer) / side));
    };
  };
  // Colours. Every one is a role a recolour reaches, on every backdrop, so a game's colours for the whole rain or
  // for one part reach all of it. Left to the theme, rain is painted with the theme's most watery colour (by hue,
  // from the theme's own palette, so a game's hue shift still turns it) and the far rain with its second most
  // watery one where it has one; over a dark backdrop each drop starts as the near-white 'core' of it. A theme with
  // nothing within 90 degrees of water's hue (no blue at all) gets neutral rain instead of the nearest hue: its
  // near-white 'core' over a dark backdrop, its 'dark' over a light one. Given
  // colours, the near rain is the game's main colour turning to its third as it lands, the far rain and the splash
  // spots its second, and the droplets hopping off them its third. Pixel themes draw no far rain, so there the near
  // rain starts in the second colour: each colour of a list has a real share in every theme.
  const onDark = fx.look.backdrop !== 'light';
  const own = (r: Role): Rgb => parseColor((onDark ? undefined : fx.look.theme.onLight?.[r]) ?? fx.look.theme.roles[r]) ?? fx.look.rgb[r];
  const wet = (['primary', 'secondary', 'accent'] as const).map((r) => ({ r, d: dry(own(r)) })).sort((a, b) => a.d - b.d);
  const water: Role = wet[0] && wet[0].d <= 90 ? wet[0].r : onDark ? 'core' : 'dark';
  const deeper: Role = water === wet[0]?.r && wet[1] && wet[1].d <= 60 ? wet[1].r : water;
  const paint = (d: Depth): readonly Role[] => {
    const given = fx.recoloured(d.name);
    if (d.deep) return [given ? 'secondary' : deeper];
    if (given) return coarse ? ['secondary', 'primary', 'accent'] : !onDark ? ['primary', 'primary', 'accent'] : ['core', 'primary', 'accent'];
    return stepped || !onDark ? [water] : ['core', water, water];
  };
  const splashed = fx.recoloured('splashes');
  // Splashes start when the first drop can have landed, and are as many as the drops that reach the floor: none when
  // the drops hang still (gravity 0).
  let landAt = Infinity;
  let landing = 0;
  let total = 0;
  // After stop() no new drops start; those in the air fall on, and the last of them fade out over the release.
  const ending = { alpha: keys([0, 1], [0.6, 1], [1, 0]) };

  for (const { d, size, aspect, v0, speed, cover, fromTop, fallV, sway, across, dense, t } of plans) {
    const reaches = t <= d.life;
    // Drops born inside the rain reach the floor in proportion to how far they fall in their life.
    const share = (reaches ? fromTop : 0) + (1 - fromTop) * Math.min(1, (across / spawnW) * dense * fallV / (height + 0.4 + fallV));
    if (reaches && fromTop > 0) landAt = Math.min(landAt, t);
    if (fromTop < 1 && fallV > 0) landAt = Math.min(landAt, 0.15 * d.life);
    landing += d.perUnit * amount(d) * share;
    total += d.perUnit * amount(d);
    const rate = d.perUnit * amount(d) * pace * k;
    const drops = {
      name: d.name, sprite: inked ? 'disc' as const : 'streak' as const, life: d.life,
      dir, spread: 0.03, speed: [d.fall[0] * stretch * pace * pull, v0] as const,
      drag: DRAG, gravity: [Math.cos(dir) * speed * DRAG * up, Math.sin(dir) * speed * DRAG * up] as const,
      size, aspect, rot: 'velocity' as const, color: paint(d),
      // Full strength for the whole life: clip() does all the fading, by position.
      alpha: coarse ? 1 : d.alpha * faint * thin * wetGlass, alphaOver: 1, glow: d.glow * wetGlass, close: ending,
    };
    if (fromTop > 0) {
      fx.sprites({
        ...drops, rate: rate * spawnW * fromTop, from: { shape: 'box', w: spawnW, h: 0.6, at: [-drift / 2, up * (top + 0.5)] },
        each: clip(d.name, speed, 1 - cover, false),
      });
    }
    if (fromTop < 1) {
      fx.sprites({
        ...drops, rate: rate * across * dense * (1 - fromTop),
        from: { shape: 'box', w: across, h: height + 0.4 + fallV, at: [-(wind * fallV + sway) / 2, up * (top + bottom + 0.4 + fallV) / 2] },
        each: clip(d.name, speed, 0, true),
      });
    }
  }

  // Splashes where the drops land: flat spots opening on the floor (a soft flash in neon, an inked blob in toon, a
  // dash in pixel art) and a few droplets hopping off them. A 'ring' mark would be blurred away in soft themes and
  // turn to solid ink in toon at this size. They follow the drops: as many more as the drops have, from the moment
  // the first one lands, and only as many as land.
  const lands = height > 0 && total > 0 ? landing / total : 0;
  const splashRate = 5 * fx.p.area * pace * k * fx.p.splashes * lands;
  const floor = { shape: 'box' as const, w: fx.p.area - side, h: 0.3, at: [0, up * (bottom + 0.15)] as const };
  if (splashRate > 0) {
    // A wet patch belongs to the floor. Schedule a repeating set of contacts
    // from the first possible landing. After stop the last falling drops can
    // still arrive, but a short shower never splashes ahead of them.
    const seed = fx.rand.int(0x7fffffff);
    const fadeSpot = fade(0, 0.7);
    const tone = splashed ? 'secondary' : onDark && !stepped ? 'core' : water;
    const glow = stepped && !onDark && !splashed ? 0.32 : 0.5;
    fx.sim<null>({
      name: 'splashes', at: landAt,
      init: () => null,
      step() {},
      draw(_s, pen, t, io) {
        const count = io.density > 0 ? Math.max(1, Math.round(splashRate * io.density)) : 0;
        const last = io.stopped ? t - io.sinceStop + Math.min(landAt, 0.3) : t;
        for (let i = 0; i < count; ++i) {
          const phase = (i + hash01(seed, i, 0)) / count;
          const contact = Math.floor(t - phase) + phase;
          const u = (t - contact) / (0.18 + 0.07 * hash01(seed, i, 1));
          if (contact >= 0 && contact <= last && u < 1) {
            const open = 0.35 + 0.65 * ease.outCubic(u);
            const fadeOut = fadeSpot(u);
            const base = (0.07 + 0.04 * hash01(seed, i, 2)) * wide * (stepped && onDark && !splashed ? 0.8 : 1);
            const size = base * open * (fx.look.solid > 0 ? Math.sqrt(fadeOut) : 1);
            const room = Math.min(floor.w * 0.5, Math.max(0, half - 2.6 * base * fx.look.chunk));
            pen.mark({
              x: (hash01(seed, i, 3) * 2 - 1) * room, y: up * (bottom + 0.09),
              sprite: 'mote', aspect: 2.6, size, color: tone, glow,
              alpha: fx.look.solid > 0 ? 1 : 0.6 * fadeOut,
            });
          }
        }
      },
    });
    // Free spray springs off the same plane and takes the game's forces.
    fx.sprites({
      name: 'splashes', at: landAt, sprite: 'mote', rate: splashRate / 2, life: [0.2, 0.25], from: floor,
      dir: up * Math.PI / 2, spread: 1.4, speed: [0.8, 1.8], gravity: 10, size: [0.05, 0.075],
      color: splashed ? 'accent' : water, alpha: coarse ? 1 : 0.7, alphaOver: fade(0, 0.5), glow: 0.6, close: {}, each: shade('splashes'),
    });
  }

  fx.sound('rain', { loop: true, volume: Math.min(1, 0.45 + 0.35 * fx.p.density) });
}

export default defineEffect({
  id: 'weather.rain',
  title: 'Rain',
  category: 'weather',
  use: 'It is raining over part of the scene or the whole view: play it centred on the area and stop it when the rain ends.',
  find: {
    en: ['rain', 'raining', 'rainfall', 'shower', 'downpour', 'storm', 'drizzle', 'weather', 'rain drops'],
    zh: ['下雨', '雨', '雨滴', '暴雨', '阵雨', '天气'],
  },
  events: ['weather.rain', 'weather.storm'],
  timing: 'loop',
  duration: 1,
  release: 0.6,
  extent: 6.5,
  // At area 28, the whole view and its soft edges.
  extentMax: 13.9,
  params: {
    density: { default: 1, min: 0.2, max: 3, about: 'How hard it rains: 0.3 is a drizzle, 1 steady rain, 3 a downpour.' },
    wind: { default: 0.25, min: -1, max: 1, about: 'Slant of the rain: sideways units per unit of fall; negative blows to the left.' },
    area: { default: 12, min: 2, max: 28, about: 'Width of the rain in units. 28 covers a whole 24 by 13.5 unit view at full strength, its soft edges outside it.' },
    height: { default: 8, min: 3, max: 14, about: 'Height of the rain in units, from where the drops appear to the floor they land on; a wide area makes it at least 9/16 of its width.' },
    length: { default: 1, min: 0.4, max: 2.5, about: 'Length of each streak: 0.4 short dashes, 2.5 long lines.' },
    thickness: { default: 1, min: 0.5, max: 2.5, about: 'Width of each streak and splash: 0.5 hairlines, 2.5 heavy drops.' },
    far: { default: 1, min: 0, max: 2, about: 'How much fainter, slower rain falls behind the near rain, for depth; 0 leaves it out.' },
    splashes: { default: 1, min: 0, max: 3, about: 'How many splashes open on the floor where the drops land; 0 for none.' },
  },
  variants: {
    drizzle: {
      about: 'A light drizzle: sparse, short drops and few splashes.',
      params: { density: 0.72, length: 0.86, thickness: 1, splashes: 0.6 },
    },
    storm: {
      about: 'A driving storm: dense, long streaks slanting hard in the wind.',
      params: { density: 2.5, wind: 0.7, length: 1.4 }, volume: 1.3,
    },
    acid: {
      about: 'Glowing green acid rain for a toxic or alien world.',
      colors: ['#8dff3a', '#2f9f2a', '#e6ff9a'], glow: 1.5,
    },
    sleet: {
      about: 'Cold sleet: short, thick, pale drops with no far rain behind them.',
      colors: ['#d8ecff', '#8fb4d8', '#ffffff'], params: { length: 0.45, thickness: 1.6, far: 0 },
    },
    fullScreen: {
      about: 'Rain over the whole 24 by 13.5 unit screen: play it at the centre of the view.',
      params: { area: 28 },
    },
  },
  build(fx) {
    rain(fx, [FAR, NEAR]);
  },
  // Reduced motion: one depth at the slower far speed, so no parallax between layers, and fewer drops.
  reduced(fx) {
    rain(fx, [{ ...FAR, name: 'drops', perUnit: 14, alpha: 0.85, size: [0.055, 0.075], deep: false }]);
  },
});
