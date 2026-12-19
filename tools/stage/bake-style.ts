// Shared by tools/bake.mjs (in Node) and tools/stage/bake-stage.ts (in the browser): how a sprite sheet hands a style
// (Styling in core/types.ts) to play(), so the sheet and the live reference it is checked against play exactly what a
// game playing that style plays.
//
// The style goes to play() as a game gives it: the variants it names stay names for the player to find and lay under
// it, in order (core/resolve.ts), and the command line's --intensity and --params join the style's own as one set of
// play options joins them. Nothing of a variant is folded here, so the player does every merge itself. The sheet JSON
// records the results (`play`: the final intensity and params), which tools/bake.mjs works out with the core's own
// resolveStyle.
//
// What a sheet's stage needs besides: a theme given by id (JSON cannot hold a Theme) is turned into the theme, a
// picture given as a PNG file is made into a Picture, and a floor (Styling.floor), measured in the game's units, is
// brought into the stage's units. A combo (VfxOptions.combos) is handed over the same way, every style in it.
import { styledTheme } from '../../core/style.ts';
import type { Style } from '../../core/style.ts';
import { resolveStyle } from '../../core/resolve.ts';
import type { Combo, EffectDef, Picture, PlayOptions, Step, Styling, Theme, Variant } from '../../core/types.ts';
import { THEMES } from '../../themes/index.ts';

/** A style as JSON carries it (tools/bake.mjs --style): `theme` is a theme id there, and a picture a PNG file. */
export type SheetStyle = Omit<Styling, 'theme'> & { theme?: string | Theme };

/**
 * A chain starts its next step in update(), as a game's frame loop calls it, and a combo's timing is only as fine as
 * those calls. A sheet plays every combo with 240 updates a second, in the stage and in Node alike, so a chain moves on
 * at the same moment in both (in a game, up to one of its frames later).
 */
export const UPDATE_STEP = 1 / 240;

/** A picture of the game's own as a sheet's JSON gives it (tools/bake.mjs --picture): a PNG file in place of `image`. */
export interface SheetPicture {
  file: string;
  region?: readonly [number, number, number, number];
  aspect?: number;
  tint?: boolean;
  upright?: boolean;
  matter?: boolean;
  grid?: { columns: number; rows: number };
  frames?: number;
  loop?: boolean;
  randomStart?: boolean;
  sixWay?: string;
}

export const isSheetPicture = (v: unknown): v is SheetPicture => typeof v === 'object' && v !== null && typeof (v as { file?: unknown }).file === 'string';

/**
 * The style with each picture given by file (in `shapes`, or as a part's `sprite`) made into a Picture, its image
 * from `image(file)`: a canvas in the stage, a stand-in with the picture's width and height in Node.
 */
export function withPictures(style: SheetStyle | null | undefined, image: (file: string) => unknown): SheetStyle | null | undefined {
  if (!style) return style;
  const made = (p: SheetPicture): Picture => {
    const { file, sixWay, ...rest } = p;
    return { ...rest, image: image(file), ...(sixWay && { sixWay: { image: image(sixWay) } }) };
  };
  let out: SheetStyle = style;
  const shapes = style.shapes as Readonly<Record<string, unknown>> | undefined;
  if (shapes && Object.values(shapes).some(isSheetPicture)) {
    out = { ...out, shapes: Object.fromEntries(Object.entries(shapes).map(([k, v]) => [k, isSheetPicture(v) ? made(v) : v])) as Styling['shapes'] };
  }
  const parts = style.parts as Readonly<Record<string, { sprite?: unknown } | undefined>> | undefined;
  if (parts && Object.values(parts).some((p) => isSheetPicture(p?.sprite))) {
    out = { ...out, parts: Object.fromEntries(Object.entries(parts).map(([k, p]) => [k, p && isSheetPicture(p.sprite) ? { ...p, sprite: made(p.sprite) } : p])) as Styling['parts'] };
  }
  return out;
}

/** The files of every picture a style gives by file, in `shapes` and as parts' sprites. */
export function pictureFiles(style: SheetStyle | null | undefined): string[] {
  const out: string[] = [];
  const add = (v: SheetPicture) => { out.push(v.file); if (v.sixWay) out.push(v.sixWay); };
  for (const v of Object.values((style?.shapes ?? {}) as Record<string, unknown>)) if (isSheetPicture(v)) add(v);
  for (const p of Object.values((style?.parts ?? {}) as Record<string, { sprite?: unknown } | undefined>)) if (isSheetPicture(p?.sprite)) add(p.sprite);
  return out;
}

/** One step of a combo as JSON gives it: an effect by id, its own style, and when it starts. */
export type SheetStep = SheetStyle & { effect: string; after?: 'end' | number | string; delay?: number; seed?: number; text?: string };

/** A combo as JSON gives it (Combo in core/options.ts, with styles as SheetStyle). */
export interface SheetCombo {
  steps: readonly SheetStep[];
  chain?: boolean;
  style?: SheetStyle;
}

/**
 * One style of a play on a sheet's stage: a theme id turned into the theme, pictures made, a floor given in the game's
 * units (`units`, see playOptions) brought into the host's, and with `smooth`, drawn at exactly the age asked (fps 0).
 */
export function stageStyle(style: SheetStyle | null | undefined, image: (file: string) => unknown, units: { game: number; host: number } | null, smooth: boolean): Styling {
  let out = withTheme(withPictures(style, image));
  if (units && out.floor) out = { ...out, floor: { ...out.floor, y: out.floor.y * (units.host / units.game) } };
  if (smooth) out = { ...out, fps: 0 };
  return out;
}

/**
 * The combo as the player takes it (VfxOptions.combos), every style in it made ready by stageStyle. With `smooth` each
 * step draws at fps 0: a step's own options are laid over everything else of its play, so that is where it must go.
 */
export function stageCombo(combo: SheetCombo, image: (file: string) => unknown, units: { game: number; host: number } | null, smooth: boolean): Combo {
  return {
    steps: combo.steps.map((s) => stageStyle(s, image, units, smooth) as Step),
    ...(combo.chain !== undefined ? { chain: combo.chain } : {}),
    ...(combo.style ? { style: stageStyle(combo.style, image, units, false) } : {}),
  };
}

/** What a game gives vfx.play(name) for a combo: the play's own style, the seed and text, and --intensity joined to it. */
export function comboPlay(style: SheetStyle | null | undefined, play: SheetPlay, image: (file: string) => unknown, units: { game: number; host: number } | null, smooth: boolean): PlayOptions {
  const own = stageStyle(style, image, units, smooth);
  const options: PlayOptions = { ...own, seed: play.seed, text: play.text };
  if (play.intensity !== 1) options.intensity = (own.intensity ?? 1) * play.intensity;
  return options;
}

/**
 * What a sheet plays besides the style: the seed and text, and the command line's own intensity and params (not yet
 * multiplied by the style's and its variants': the player does that).
 */
export interface SheetPlay {
  seed: number;
  intensity: number;
  params: Record<string, number>;
  text: string;
}

/** The style with a theme id turned into the theme (the core takes a Theme object). Throws on an unknown id. */
export function withTheme(style: SheetStyle | null | undefined): Styling {
  if (!style) return {};
  if (typeof style.theme !== 'string') return style as Styling;
  const theme = THEMES.find((t) => t.id === style.theme);
  if (!theme) throw new Error(`style.theme: no theme "${style.theme}" (themes: ${THEMES.map((t) => t.id).join(', ')})`);
  return { ...style, theme };
}

/** The variant names a style gives (one name, or several laid over one another), in order. */
export function variantNamesOf(style: SheetStyle | null | undefined): string[] {
  const named = style?.variant;
  const names = typeof named === 'string' ? [named] : Array.isArray(named) ? (named as readonly string[]) : [];
  return names.filter((name) => name !== '');
}

/**
 * The effect's variants the style names (one name, or several laid over one another), in that order; none when it
 * names none. Throws, listing the effect's variants, on an unknown name.
 */
export function variantsOf(def: EffectDef, style: SheetStyle | null | undefined): Variant[] {
  const have = Object.keys(def.variants ?? {});
  const out: Variant[] = [];
  for (const name of variantNamesOf(style)) {
    const variant = def.variants && Object.hasOwn(def.variants, name) ? def.variants[name] : undefined;
    if (!variant) throw new Error(`${def.id} has no variant "${name}"; ${have.length > 0 ? `its variants: ${have.join(', ')}` : 'it declares no variants yet'}`);
    out.push(variant);
  }
  return out;
}

/** The first variant the style names, or undefined for none: see variantsOf for a style that names several. */
export function variantOf(def: EffectDef, style: SheetStyle | null | undefined): Variant | undefined {
  return variantsOf(def, style)[0];
}

/**
 * The play's merged style, as the player merges it (core/resolve.ts resolveStyle): the variants in order, then the
 * style laid over them. An unknown variant throws here (the player would only warn and leave it out).
 */
export function mergedStyle(def: EffectDef, style: SheetStyle | null | undefined): Style {
  variantsOf(def, style);
  return resolveStyle(def, [withTheme(style)], () => undefined);
}

/**
 * The art style a play draws in on a stage of theme `stage`: the style's theme (or the stage's) with the style's own
 * edge, outline, pixel, fps, chunk, solid and font. Its `fps` is the drawing's own frame rate (0: smooth).
 */
export function artOf(stage: Theme, st: Style): Theme {
  return styledTheme(stage, st);
}

/**
 * What a game gives play() for this style: the style itself (a theme id turned into the theme, the variants left as
 * names for the player to find), the seed and the text, and the command line's intensity and params joined to the
 * style's as one set of play options joins them. `smooth` asks for the drawing at exactly the age given (fps 0),
 * whatever art style the style picks.
 *
 * `units`: a floor (Styling.floor) is measured in the game's units, `game` of them to an effect unit (tools/bake.mjs
 * --unit); the host this play is given to has `host` of its own units to an effect unit. Its height is brought from
 * the one to the other, so the floor lies as many effect units below the effect as it would in the game.
 */
export function playOptions(
  def: EffectDef, style: SheetStyle | null | undefined, play: SheetPlay, smooth = false, units: { game: number; host: number } | null = null,
): PlayOptions {
  const own = withTheme(style);
  const options: PlayOptions = { ...own, seed: play.seed, text: play.text };
  if (play.intensity !== 1) options.intensity = (own.intensity ?? 1) * play.intensity;
  if (Object.keys(play.params).length > 0) options.params = { ...(own.params ?? {}), ...play.params };
  const st = units || smooth ? mergedStyle(def, style) : null;
  // The floor as the play merges it (the style's, or a variant's), given again at the nearest level in host units.
  if (st?.floor && units) options.floor = { y: st.floor.y * (units.host / units.game), bounce: st.floor.bounce, friction: st.floor.friction };
  if (smooth && st && (st.fps !== null || st.theme !== null)) options.fps = 0;
  return options;
}

/**
 * The parts a merged style puts on their own clock (PartStyle.delay, speed), by name, for the sheet wrapper
 * (bake-plan.ts SheetClock.parts); undefined when none does.
 */
export function partClocks(st: Style): Record<string, { delay: number; rate: number }> | undefined {
  let out: Record<string, { delay: number; rate: number }> | undefined;
  for (const [name, part] of Object.entries(st.parts ?? {})) {
    if (part.delay !== 0 || part.speed !== 1) (out ??= {})[name] = { delay: part.delay, rate: part.speed };
  }
  return out;
}
