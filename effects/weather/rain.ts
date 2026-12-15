import { clamp01, defineEffect, ease, fade, keys, parseColor, ramp } from '../../core/index.ts';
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
  const drift = wind * 2 * top;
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
  const fat = inked ? 1.1 : 1;
  // On a pixel grid a drop keeps its full length: the grid already draws it as a run of solid blocks. The ink at the
  // two ends of an oval stretches with it, so in inked themes a longer drop grows by the square root of `length`:
  // long ovals would otherwise end in dark caps that read as specks.
  const short = inked && !coarse ? 3 : 1;
  const long = inked && !coarse ? Math.sqrt(fx.p.length) : fx.p.length;
  // Soft themes fade a streak's edge, so they get slightly wider streaks to keep the same weight.
  const wide = (1 + 0.3 * fx.look.edge) * fx.p.thickness;
  // Heavy drops are shorter as well as wider, so a thick streak reads as a fat drop and not as a long smear.
  const heavy = Math.sqrt(Math.max(1, fx.p.thickness));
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
    const reach = size[1] * fx.look.chunk * aspect[1] * 0.9;
    const path = Math.max(0, 2 * top + 0.2 - reach) * stretch;
    const went = (s: number, v = v0): number => pull * speed * s + (v - pull * speed) * (1 - Math.exp(-DRAG * s)) / DRAG;
    let t = 0;
    while (t <= d.life && went(t) < path) t += 1 / 240;
    // How much of the way to the floor the slowest drop born above the rain gets in its life: past 1 at full gravity.
    const cover = path > 0 ? went(d.life, d.fall[0] * stretch * pace * pull) / path : 1;
    // Drops born above the rain fill it only while they reach the floor. Under weaker gravity the rest are born all
    // through the rain and the band above it that a drop falls through in its life, so slow rain still fills the
    // area evenly, from top to floor; at gravity 0 every drop is born there and hangs still.
    const fromTop = ease.smooth(clamp01((cover - 0.85) / 0.15));
    const fallV = pull * (speed / stretch) * d.life;
    // How far the game's wind (Styling.wind) carries a drop sideways in its life: those born inside start upwind.
    const sway = (fx.look.wind / DRAG) * (d.life - (1 - Math.exp(-DRAG * d.life)) / DRAG);
    const across = fx.p.area + Math.abs(wind * fallV) + Math.abs(sway);
    // How many more drops are born inside than above, so the rain is as thick as at full gravity: a drop born above
    // is seen for the time it takes to cross the rain; one born inside for the share of its life it spends in the
    // rain and not fading in or out (about 0.7).
    const dense = Math.min(d.life, (2 * top * stretch) / speed) * (2 * top + 0.4 + fallV) / (d.life * 2 * top * 0.7);
    return { d, size, aspect, v0, speed, cover, fromTop, fallV, sway, across, dense, t };
  };
  const plans = drawn.map(plan);
  const inAir = plans.reduce((sum, { d, fromTop, across, dense }) =>
    sum + d.perUnit * amount(d) * pace * d.life * (spawnW * fromTop + across * dense * (1 - fromTop)), 0) * fx.p.density * fx.intensity;
  const k = fx.p.density * fx.intensity * Math.min(1, MOST / Math.max(1e-6, inAir));
  // Past twice the default flow of drops (a downpour, a storm played harder, wide streaks) the streaks get fainter
  // as they get more: full-strength streaks that thick make the whole picture flicker, which WCAG 2.3.1 counts as
  // flashing. Wider streaks also keep the light of a default one, spread over more width: a wide bright streak
  // sweeping past changes a spot's brightness enough to count as a flash on its own.
  const faint = Math.min(1, Math.sqrt(2 / (k * pace * Math.max(1, fx.p.thickness) ** 1.5)));
  const thin = Math.min(1, 1 / Math.sqrt(fx.p.thickness));
  // The top and sides fade over a wide band so the rain has no hard box edge; the bottom is the floor. The sides and
  // the floor are judged at the streak's ends, so long slanted streaks never poke out of the area.
  const side = Math.min(1.4, half * 0.6);
  // The stepped pixel shade: the part's own colour, darkened, unless the game gave the part its colours.
  const shade = (part: string) => {
    const dim = stepped && !fx.recoloured(part) ? DIM : 1;
    return (p: Particle): void => {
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
      const len = p.size * p.aspect * 0.9;
      const y = up * p.y;
      const head = up * (p.y + Math.sin(p.rot) * len);
      const outer = Math.abs(p.x) + Math.abs(Math.cos(p.rot)) * len;
      p.alpha *= ease.smooth(clamp01((top + 0.4 - y) / 1.6)) * clamp01((head + top) / 0.35)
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
    const share = (reaches ? fromTop : 0) + (1 - fromTop) * Math.min(1, (across / spawnW) * dense * fallV / (2 * top + 0.4 + fallV));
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
      alpha: coarse ? 1 : d.alpha * faint * thin, alphaOver: 1, glow: d.glow, close: ending,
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
        from: { shape: 'box', w: across, h: 2 * top + 0.4 + fallV, at: [-(wind * fallV + sway) / 2, up * (0.4 + fallV) / 2] },
        each: clip(d.name, speed, 0, true),
      });
    }
  }

  // Splashes where the drops land: flat spots opening on the floor (a soft flash in neon, an inked blob in toon, a
  // dash in pixel art) and a few droplets hopping off them. A 'ring' mark would be blurred away in soft themes and
  // turn to solid ink in toon at this size. They follow the drops: as many more as the drops have, from the moment
  // the first one lands, and only as many as land.
  const lands = total > 0 ? landing / total : 0;
  const splashRate = 5 * fx.p.area * pace * k * fx.p.splashes * lands;
  const floor = { shape: 'box' as const, w: fx.p.area - side, h: 0.5, at: [0, up * (-top + 0.15)] as const };
  const splash = {
    // View space with a flattened mark: the splash sits where the drops end in every host, top-down or side view.
    name: 'splashes', sprite: 'mote' as const, life: [0.18, 0.25] as const, from: floor,
    size: [0.07 * wide, 0.11 * wide] as const, sizeOver: ramp(0.35, 1, ease.outCubic), aspect: 2.6, rot: 0,
    color: splashed ? 'secondary' as const : onDark && !stepped ? 'core' as const : water, alpha: coarse ? 1 : 0.6, alphaOver: fade(0, 0.7), glow: 0.5, each: shade('splashes'),
  };
  if (splashRate > 0) {
    // A splash already open finishes; none starts after stop() (the 'stop' layer below takes over).
    fx.sprites({ ...splash, at: landAt, rate: splashRate, close: {} });
    fx.sprites({
      name: 'splashes', at: landAt, sprite: 'mote', rate: splashRate / 2, life: [0.2, 0.25], from: floor,
      dir: up * Math.PI / 2, spread: 1.4, speed: [0.8, 1.8], gravity: 10, size: [0.05, 0.075],
      color: splashed ? 'accent' : water, alpha: coarse ? 1 : 0.7, alphaOver: fade(0, 0.5), glow: 0.6, close: {}, each: shade('splashes'),
    });
    // After stop() the drops still in the air keep landing for a moment, so the splashes thin out with them.
    fx.sprites({ ...splash, when: 'stop', count: splashRate * 0.45, emit: 0.45 });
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
      params: { density: 0.55, length: 0.75, thickness: 1, splashes: 0.6 },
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
