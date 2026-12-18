#!/usr/bin/env node
// Bake effects into sprite sheets for engines that play frames: Phaser, Unity, Godot, anything with an atlas.
//   node tools/bake.mjs lightning.strike                  one effect, neon theme, 30 fps, 128 px cells
//   node tools/bake.mjs --all --theme pixel               every bakeable effect in the pixel theme (12 fps)
//   options: --theme neon (an id in themes/index.ts)  --element fire (an id in elements/index.ts)  --backdrop dark|light
//            --fps 30 (smooth themes; stepped themes bake at their own fps)  --cell 128  --padding 2
//            --margin 0.08 (room around the extent)  --seed 1  --intensity 1  --params a=1,b=2  --text "+25"
//            --out .preview/sheets  --software  --lights (include point lights in each frame)
//            --style '{"colors":"#ff2d95","scale":1.5}'  restyle it as a game can (Styling in core/types.ts), as JSON
//            --style-file style.json                     the same, read from a file (easier than quoting on Windows)
//            --variant heavy                             one of the effect's own restyles ({"variant":"heavy"});
//                                                        --variant toxic,mini lays several over one another, in order
//            --unit 48                                   the game's units per effect unit, for a style's floor
//            --picture spark=coin.png,parts.ring=rune.png the game's own pictures (8-bit RGB or RGBA PNG files) in
//                                                        place of a particle kind's mark, or of a part's
//            --combo json | --combo-file path [--name n] a combo (VfxOptions.combos: steps, chain, style) baked as one
//                                                        sheet, in place of effect ids
// Writes, per effect: <base>.json (the sheet: pivot, timing, sections, events, blend), and for each image variant
// (premultiplied, straight, normal + add; and multiply or screen when the style lays the whole effect over the game
// that way) the PNG page(s) and a TexturePacker "JSON Hash" atlas Phaser loads. A styled sheet's base name ends in
// .style-<tag>, a hash of the style, so two styles of one effect never overwrite each other (.variant-<name>[+<name>...]
// when the style is only variants; then .take-<seed>[-<amount>] for a take by number). A combo is named by --name.
// A bake whose drawing touches the cell's edge fails and names the --margin that fits it.
// See docs/SPRITE-SHEETS.md. Exit code 0 on success, 1 when an effect failed to bake, 2 on a usage error.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { compose, sequence } from '../core/compose.ts';
import { createVfx, describeEffect, parseColor } from '../core/index.ts';
import { MARK_SHAPES, MATTER_SLOTS, SOUND_NAMES } from '../core/types.ts';
import { ELEMENTS } from '../elements/index.ts';
import { THEMES } from '../themes/index.ts';
import { planLoop, screenOnly, wrapForSheet } from './stage/bake-plan.ts';
import { resolveParams, resolveStyle, sharedChain, varyOf } from '../core/resolve.ts';
import {
  UPDATE_STEP, artOf, comboPlay, isSheetPicture, partClocks, pictureFiles, playOptions, stageCombo, variantNamesOf, variantsOf, withPictures,
} from './stage/bake-style.ts';
import { previewPaths } from './lib/preview-paths.mjs';
import { openPage } from './lib/browser.mjs';
import { bundle } from './lib/bundle.mjs';
import { ROOT, effectFiles, fileOfEffect } from './lib/effects.mjs';
import {
  atlasJson, composePages, decodePng, dedupeFrames, encodePng, frameAt, layout, planFrames, sampleTimes, sectionsOf, straightError, toSplit, toStraight, validate,
} from './lib/sheet.mjs';
import { parseArgs } from './render.mjs';

export const DEFAULTS = { theme: 'neon', element: null, backdrop: 'dark', fps: null, cell: 128, padding: 2, margin: 0.08, seed: 1, intensity: 1, params: {}, text: '+25', out: join(ROOT, '.preview', 'sheets'), software: false, style: null, unit: null, combo: null };
export const SCHEMA = JSON.parse(readFileSync(join(ROOT, 'schema', 'sheet.schema.json'), 'utf8'));
const EVENT_STEP = 1 / 240;
/** A cell pixel brighter than this (0..255, any channel) on the cell's 2-pixel border means the drawing is cut off. */
const RIM = 8;
const cyclicOf = (def) => def.timing === 'loop' || def.timing === 'sustained' || def.timing === 'reactive';
const round = (n, d = 6) => Number(n.toFixed(d));

export const idOfFile = (file) => file.replace(/^effects\//, '').replace(/\.ts$/, '').replace('/', '.');

/** Read the command line into bake options. Throws on a value that makes no sense. */
export function optionsFrom(args) {
  const o = { ...DEFAULTS, params: {} };
  if (args.theme) o.theme = String(args.theme);
  if (args.element) o.element = String(args.element);
  if (args.backdrop) o.backdrop = String(args.backdrop);
  for (const key of ['fps', 'cell', 'padding', 'margin', 'seed', 'intensity']) {
    if (args[key] === undefined) continue;
    const n = Number(args[key]);
    if (!Number.isFinite(n)) throw new Error(`--${key} needs a number, got "${args[key]}"`);
    o[key] = n;
  }
  if (args.unit !== undefined) {
    const n = Number(args.unit);
    if (!(Number.isFinite(n) && n > 0)) throw new Error(`--unit needs your game's units per effect unit, a number above 0 (VfxOptions.unit), got "${args.unit}"`);
    o.unit = n;
  }
  if (args.text !== undefined) o.text = args.text === true ? '' : String(args.text);
  if (args.out) o.out = String(args.out);
  o.software = args.software === true;
  o.lights = args.lights === true;
  if (args['standard-events'] === true) o.standardEvents = true;
  o.params = Object.fromEntries(String(args.params ?? '').split(',').filter(Boolean).map((pair) => {
    const [name, value] = pair.split('=');
    return [name, Number(value)];
  }));
  if (args.style !== undefined && args['style-file'] !== undefined) throw new Error('Give --style or --style-file, not both.');
  if (args.style !== undefined) o.style = checkStyle(parseStyle(args.style === true ? '' : String(args.style), '--style'), '--style');
  if (args['style-file'] !== undefined) {
    if (args['style-file'] === true) throw new Error('--style-file needs the path of a JSON file.');
    const path = resolve(String(args['style-file']));
    if (!existsSync(path)) throw new Error(`--style-file: no file ${path}`);
    o.style = checkStyle(parseStyle(readFileSync(path, 'utf8'), `--style-file ${path}`), `--style-file ${path}`);
  }
  // --variant name is {"variant": name}, and --variant a,b is {"variant": ["a", "b"]}, added to a --style when both
  // are given.
  if (args.variant !== undefined) {
    const names = args.variant === true ? [] : String(args.variant).split(',').map((n) => n.trim()).filter(Boolean);
    if (names.length === 0) throw new Error('--variant needs the name of one of the effect\'s variants, or several separated by commas.');
    const had = variantNamesOf(o.style);
    if (had.length > 0 && had.join(',') !== names.join(',')) throw new Error(`--variant ${names.join(',')} and the style's variant ${JSON.stringify(o.style.variant)} disagree: give one.`);
    o.style = checkStyle({ ...(o.style ?? {}), variant: names.length === 1 ? names[0] : names }, '--variant');
  }
  // --picture kind=file.png is {"shapes": {kind: {"file": "file.png"}}}, parts.name=file.png that part's sprite.
  if (args.picture !== undefined) {
    const pairs = args.picture === true ? [] : String(args.picture).split(',').map((p) => p.trim()).filter(Boolean);
    if (pairs.length === 0) throw new Error('--picture needs kind=file.png (a particle kind) or parts.name=file.png (a part), several separated by commas.');
    const style = { ...(o.style ?? {}) };
    for (const pair of pairs) {
      const at = pair.indexOf('=');
      const key = at > 0 ? pair.slice(0, at) : '';
      const file = at > 0 ? pair.slice(at + 1) : '';
      if (!key || !file) throw new Error(`--picture: "${pair}" needs kind=file.png or parts.name=file.png`);
      if (key.startsWith('parts.')) {
        const name = key.slice(6);
        style.parts = { ...(style.parts ?? {}), [name]: { ...(style.parts?.[name] ?? {}), sprite: { file } } };
      } else style.shapes = { ...(style.shapes ?? {}), [key]: { file } };
    }
    o.style = checkStyle(style, '--picture');
  }
  if (o.style?.floor && o.unit === null) throw new Error(floorWhy(args['style-file'] !== undefined ? '--style-file' : '--style'));
  // --combo json or --combo-file path: a combo baked as one sheet, named by --name (or the file, or a hash of it).
  if (args.combo !== undefined && args['combo-file'] !== undefined) throw new Error('Give --combo or --combo-file, not both.');
  if (args.combo !== undefined || args['combo-file'] !== undefined) {
    let combo;
    let name;
    if (args.combo !== undefined) {
      combo = checkCombo(parseStyle(args.combo === true ? '' : String(args.combo), '--combo'), '--combo');
    } else {
      if (args['combo-file'] === true) throw new Error('--combo-file needs the path of a JSON file.');
      const file = resolve(String(args['combo-file']));
      if (!existsSync(file)) throw new Error(`--combo-file: no file ${file}`);
      combo = checkCombo(parseStyle(readFileSync(file, 'utf8'), `--combo-file ${file}`), `--combo-file ${file}`);
      name = file.replace(/^.*[\\/]/, '').replace(/\.json$/i, '');
    }
    if (args.name !== undefined && args.name !== true) name = String(args.name);
    name ??= `combo-${styleTag(combo)}`;
    if (!/^[\w-]+$/.test(name)) throw new Error(`--name: "${name}" may hold only letters, digits, _ and -`);
    if (o.style?.variant !== undefined || Object.keys(o.params).length > 0) throw new Error('A combo takes no --variant or --params: give each effect its own in its step.');
    o.combo = { name, combo };
  }
  if (!THEMES.some((t) => t.id === o.theme)) throw new Error(`Unknown theme "${o.theme}". Themes: ${THEMES.map((t) => t.id).join(', ')}`);
  if (o.element && !ELEMENTS.some((e) => e.id === o.element)) throw new Error(`Unknown element "${o.element}". Elements: ${ELEMENTS.map((e) => e.id).join(', ')}`);
  if (o.backdrop !== 'dark' && o.backdrop !== 'light') throw new Error('--backdrop is dark or light');
  if (!(o.cell >= 16 && o.cell <= 4096) || !Number.isInteger(o.cell)) throw new Error('--cell is a whole number of pixels, 16 to 4096');
  if (!(o.padding >= 0) || !Number.isInteger(o.padding)) throw new Error('--padding is a whole number of pixels');
  if (o.fps !== null && !(o.fps > 0 && o.fps <= 120)) throw new Error('--fps is above 0 and at most 120');
  if (args.layer !== undefined) {
    if (!/^\d+$/.test(String(args.layer))) throw new Error('--layer needs a zero-based layer index');
    o.layer = Number(args.layer);
  }
  if (args.portable === true) o.portable = true;
  if (o.combo && (o.portable || o.layer !== undefined)) throw new Error('--portable and --layer take individual effects, not combos');
  if (o.portable && o.layer !== undefined) throw new Error('Give --portable or --layer, not both');
  if (o.portable || o.layer !== undefined) o.lights = true;
  return o;
}

function parseStyle(text, from) {
  try {
    // A file saved by PowerShell starts with a byte-order mark, which JSON.parse refuses.
    return JSON.parse(text.replace(/^\uFEFF/, ''));
  } catch {
    throw new Error(`${from} needs JSON, for example {"colors":"#ff2d95","scale":1.5}.`);
  }
}

/** Play options that are not a style, so a sheet cannot take them in one: why, and what to do instead. */
const PLACE = 'it is where or how the effect is placed in the game: place, turn and scale the sprite there yourself (the pivot is the effect\'s origin, and the sheet points along +x)';
const PLAY_ONLY = {
  follow: 'it moves a playing effect after something that moves, and it is a function, which a JSON file cannot hold: move the sprite with that thing in your engine',
  onEnd: 'it is a function, which a JSON file cannot hold: a sheet has ended when its last animation completes',
  onSignal: 'it is a function, which a JSON file cannot hold: the sheet lists its signals in "events", each on the frame it happens',
  x: PLACE, y: PLACE, z: PLACE, rotation: PLACE, direction: PLACE,
  target: 'it is an aim point in the game\'s coordinates, which a sheet does not know',
  seed: 'give --seed', text: 'give --text', element: 'give --element',
  offset: 'start the sheet\'s animation that far in',
  hold: 'a looping sheet is held by repeating its loop section, and ended with its outro',
  shared: 'lay its options into the style itself',
};

/** Why a multiply or screen blend on one part is not baked. */
export const partBlendWhy = (name, blend, from) => `${from}: parts.${name}.blend "${blend}" cannot be baked into one sheet. That part must be laid over the game's picture with ${blend} while the rest is laid over it the plain way, and one image is laid over a game one way only. Bake that part as a sheet of its own (the other parts off), this sheet with that part off, and lay the two sprites at one place. A part's "normal" or "add" bakes exactly, and so does "multiply" or "screen" for the whole effect.`;
/** Why a picture given as an image (or by URL) is not baked. */
const pictureWhy = (where, from) => `${from}: ${where} is a picture the baker cannot read: a JSON style cannot hold an image. Give it as a PNG file, {"file": "coin.png"} (or --picture), or use one of the built-in marks (${MARK_SHAPES.join(', ')}).`;
/** The largest picture of the game's own a bake takes, in pixels each way: it travels to the stage as raw pixels. */
const PICTURE_MAX = 1024;

/** A picture given by file, checked: only its known keys, and a PNG the baker reads, no larger than PICTURE_MAX. */
function checkPicture(p, where, from) {
  const keys = ['file', 'region', 'aspect', 'tint', 'upright', 'matter', 'grid', 'frames', 'loop', 'randomStart', 'sixWay'];
  for (const key of Object.keys(p)) if (!keys.includes(key)) throw new Error(`${from}: ${where}.${key}: a picture by file takes ${keys.join(', ')}`);
  const file = resolve(p.file);
  if (!existsSync(file)) throw new Error(`${from}: ${where}.file: no file ${file}`);
  let png;
  try {
    png = decodePng(readFileSync(file));
  } catch (error) {
    throw new Error(`${from}: ${where}.file ${p.file}: ${error instanceof Error ? error.message : String(error)} (save it as an 8-bit RGB or RGBA PNG, not interlaced)`);
  }
  if (png.width > PICTURE_MAX || png.height > PICTURE_MAX) throw new Error(`${from}: ${where}.file ${p.file} is ${png.width}x${png.height}: a bake takes pictures up to ${PICTURE_MAX}x${PICTURE_MAX} px`);
  if (p.sixWay !== undefined) {
    if (!p.matter || !p.grid || typeof p.sixWay !== 'string') throw new Error(from + ': sixWay needs matter, grid and a panel PNG path');
    const { columns, rows } = p.grid;
    const panel = checkPicture({ file: p.sixWay }, where + '.sixWay', from);
    if (panel.width !== columns * 64 || panel.height !== rows * 128 || png.width % columns || png.height % rows || p.frames > columns * rows) {
      throw new Error(from + ': mismatched six-way grid for ' + where);
    }
  }
  return png;
}

/**
 * A combo a sheet can show, checked (Combo in core/options.ts): steps, each an effect by id with its own style and
 * `after` (chains), `delay`, `seed` and `text`; `chain`; and one `style` over them all. Throws on what one sheet
 * cannot hold, with the reason. Whether each effect exists and plays once is checked when it is loaded (planCombo).
 */
export function checkCombo(value, from = 'combo') {
  if (value === null || typeof value !== 'object' || Array.isArray(value)) throw new Error(`${from} needs a JSON object, for example {"steps":[{"effect":"lightning.strike"},{"effect":"explosion.blast"}],"chain":true}.`);
  for (const key of Object.keys(value)) if (!['steps', 'chain', 'style'].includes(key)) throw new Error(`${from}: "${key}" is not part of a combo, which has steps, chain and style`);
  if (!Array.isArray(value.steps) || value.steps.length === 0 || value.steps.length > 16) throw new Error(`${from}: "steps" needs a list of 1 to 16 steps, each {"effect": "<effect id>", ...its own style}`);
  if (value.chain !== undefined && typeof value.chain !== 'boolean') throw new Error(`${from}: "chain" is true (one after another) or false (all together)`);
  const chain = value.chain === true;
  const style = checkStyle(value.style ?? null, `${from}.style`);
  const steps = value.steps.map((step, i) => {
    const at = `${from}.steps[${i}]`;
    if (step === null || typeof step !== 'object' || Array.isArray(step)) throw new Error(`${at} needs {"effect": "<effect id>", ...its own style}`);
    const { effect, event, after, delay, seed, text, ...rest } = step;
    if (event !== undefined) throw new Error(`${at}: "event" plays what the game bound to that event, which a sheet does not know: name the effect`);
    if (typeof effect !== 'string' || effect === '') throw new Error(`${at}: "effect" needs an effect id, such as "explosion.blast"`);
    if (after !== undefined) {
      if (!chain) throw new Error(`${at}: "after" is for a chain ("chain": true); all together, every step starts at once`);
      if (!(after === 'end' || (typeof after === 'number' && Number.isFinite(after) && after >= 0) || (typeof after === 'string' && after !== ''))) throw new Error(`${at}: "after" is "end", a number of seconds (0 or more) or a signal name`);
    }
    if (delay !== undefined && !(typeof delay === 'number' && Number.isFinite(delay) && delay >= 0)) throw new Error(`${at}: "delay" needs seconds, 0 or more: how long after the combo starts (or, in a chain, after its turn comes) this step starts`);
    if (seed !== undefined && !(typeof seed === 'number' && Number.isFinite(seed))) throw new Error(`${at}: "seed" needs a number`);
    if (text !== undefined && typeof text !== 'string') throw new Error(`${at}: "text" needs a string`);
    const own = checkStyle(rest, at);
    return { effect, ...(after !== undefined ? { after } : {}), ...(delay !== undefined && delay !== 0 ? { delay } : {}), ...(seed !== undefined ? { seed } : {}), ...(text !== undefined ? { text } : {}), ...(own ?? {}) };
  });
  return { steps, ...(value.chain !== undefined ? { chain } : {}), ...(style ? { style } : {}) };
}
/** Why a floor needs --unit. */
export const floorWhy = (from) => `${from}: "floor" is measured in your game's units, which a sheet does not know: give --unit with your game's units per effect unit (VfxOptions.unit; about 48 in a pixel-space 2D game, 1 in 3D), so the floor lies as far below the effect as in your game.`;

/**
 * A style a sheet can show, checked: the Styling of core/types.ts, as $defs.style in schema/sheet.schema.json says.
 * Returns it (null for none or {}; a `delay` of 0 and a `clip` of null are dropped). Throws on anything the player
 * would quietly ignore (a misspelt option, a value of the wrong kind, an unknown sound or mark) and on what a sheet
 * cannot show, each with the reason: a delay, a clip, play options, functions, pictures not given as PNG files, a
 * multiply or screen blend on one part.
 */
export function checkStyle(value, from = 'style') {
  if (value === null || value === undefined) return null;
  if (typeof value !== 'object' || Array.isArray(value)) throw new Error(`${from} needs a JSON object, for example {"colors":"#ff2d95","scale":1.5}.`);
  for (const [key, why] of Object.entries(PLAY_ONLY)) if (Object.hasOwn(value, key)) throw new Error(`${from}: "${key}" is a play option, not a style a sheet can hold: ${why}.`);
  const style = { ...value };
  if (Object.hasOwn(style, 'delay')) {
    if (style.delay !== 0) {
      throw new Error(`${from}: "delay" cannot be baked. A sheet is a recording that starts on its first frame; wait before playing the sprite in your game instead.`);
    }
    delete style.delay;
  }
  if (Object.hasOwn(style, 'clip')) {
    if (style.clip !== null) {
      throw new Error(`${from}: "clip" cannot be baked. It is an area in the game's coordinates (where on the game's screen the effect may draw), and a sheet does not know where your game puts it. Clip the sprite in your engine instead (a mask or a scissor rectangle).`);
    }
    delete style.clip;
  }
  if (Object.keys(style).length === 0) return null;
  // What JSON cannot carry, or the renderers cannot draw yet, each with its own reason, before the schema's.
  const isObject = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
  for (const [kind, shape] of Object.entries(isObject(style.shapes) ? style.shapes : {})) {
    if (isSheetPicture(shape)) checkPicture(shape, `shapes.${kind}`, from);
    else if (isObject(shape)) throw new Error(pictureWhy(`shapes.${kind}`, from));
  }
  for (const [name, to] of Object.entries(isObject(style.sounds) ? style.sounds : {})) {
    if (typeof to === 'function') throw new Error(`${from}: sounds.${name} is a callback: a sheet is a file, and a function cannot be written into one. Play your own sound on the sheet's "${name}" sound events, or give {"url": "..."} to have that URL in them.`);
    if (isObject(to) && to.buffer !== undefined) throw new Error(`${from}: sounds.${name}.buffer: audio data cannot be written into the sheet's JSON. Give {"url": "..."}: each of those sound events in the sheet then carries it.`);
  }
  for (const [name, part] of Object.entries(isObject(style.parts) ? style.parts : {})) {
    if (!isObject(part)) continue;
    if (isSheetPicture(part.sprite)) checkPicture(part.sprite, `parts.${name}.sprite`, from);
    else if (isObject(part.sprite)) throw new Error(pictureWhy(`parts.${name}.sprite`, from));
    if (part.blend === 'multiply' || part.blend === 'screen') throw new Error(partBlendWhy(name, part.blend, from));
  }
  const errors = validate({ $ref: '#/$defs/style' }, style, SCHEMA);
  if (errors.length > 0) {
    throw new Error(`${from}: ${errors.slice(0, 4).map((e) => e.replace(/^\$/, 'style')).join('; ')}. A style may set ${Object.keys(SCHEMA.$defs.style.properties).join(', ')} (Styling in core/types.ts; colours are "#rrggbb", "#rgb", "rgb(r, g, b)", a number like 16723349, or stops [{"at":0,"color":"#fff"}, ...]; theme is a theme id).`);
  }
  // Names and values the schema leaves open, checked against the core's own lists and parser.
  if (style.theme !== undefined && !THEMES.some((th) => th.id === style.theme)) throw new Error(`${from}: theme "${style.theme}" is not a theme. Themes: ${THEMES.map((th) => th.id).join(', ')}.`);
  const colours = (c, where) => {
    // Colour stops: [{ at, color }, ...], `at` 0 at the start of a life, 1 at its end.
    if (Array.isArray(c) && c.every(isObject)) {
      c.forEach((s, i) => {
        if (parseColor(s.color) === null) throw new Error(`${from}: ${where}[${i}].color: ${JSON.stringify(s.color)} is not a colour the player reads.`);
      });
      return;
    }
    const list = Array.isArray(c) ? c : isObject(c) ? Object.values(c) : [c];
    for (const one of list) if (parseColor(one) === null) throw new Error(`${from}: ${where}: ${JSON.stringify(one)} is not a colour the player reads ("#rrggbb", "#rgb", "rgb(r, g, b)" or a number).`);
  };
  if (style.colors !== undefined) colours(style.colors, 'colors');
  for (const [name, part] of Object.entries(style.parts ?? {})) if (part.colors !== undefined) colours(part.colors, `parts.${name}.colors`);
  const sprites = Object.keys(THEMES[0].sprites);
  for (const [name, to] of Object.entries(style.sounds ?? {})) {
    if (!SOUND_NAMES.includes(name)) throw new Error(`${from}: sounds.${name}: no sound has that name. Sounds: ${SOUND_NAMES.join(', ')}.`);
    if (to !== false && !isObject(to) && !SOUND_NAMES.includes(to)) throw new Error(`${from}: sounds.${name}: "${to}" is not a sound. Use one of ${SOUND_NAMES.join(', ')}, false for none, or {"url": "..."} for your own.`);
  }
  for (const [kind, shape] of Object.entries(style.shapes ?? {})) {
    if (MATTER_SLOTS.includes(kind) && isSheetPicture(shape)) continue;
    if (!sprites.includes(kind)) throw new Error(`${from}: shapes.${kind}: the themed particle kinds are ${sprites.join(', ')}.`);
    if (!isSheetPicture(shape) && !MARK_SHAPES.includes(shape)) throw new Error(`${from}: shapes.${kind}: "${shape}" is not a mark. Marks: ${MARK_SHAPES.join(', ')}, or a picture {"file": "coin.png"}.`);
  }
  for (const [name, part] of Object.entries(style.parts ?? {})) {
    if (part.sprite !== undefined && !isSheetPicture(part.sprite) && !MARK_SHAPES.includes(part.sprite)) throw new Error(`${from}: parts.${name}.sprite: "${part.sprite}" is not a mark. Marks: ${MARK_SHAPES.join(', ')}, or a picture {"file": "rune.png"}.`);
  }
  return style;
}

/** The style as one string whatever the order of its keys, so one style always gets one tag. */
const canonical = (v) => (Array.isArray(v)
  ? `[${v.map(canonical).join(',')}]`
  : v !== null && typeof v === 'object'
    ? `{${Object.keys(v).sort().map((k) => `${JSON.stringify(k)}:${canonical(v[k])}`).join(',')}}`
    : JSON.stringify(v));

/** A short stable tag for a style, for file names (FNV-1a of the canonical JSON, as tools/render.mjs tags previews). */
export function styleTag(style) {
  const text = canonical(style);
  let h = 2166136261;
  for (let i = 0; i < text.length; i += 1) h = Math.imul(h ^ text.charCodeAt(i), 16777619) >>> 0;
  return h.toString(16).padStart(8, '0');
}

/** Ranges the player holds style numbers to (core/style.ts mergeStyles). A held value is baked as held, and noted. */
const HELD = {
  speed: [0.1, 10], opacity: [0, 1], glow: [0, 4], density: [0, 2], volume: [0, 4], pitch: [0.25, 4], shake: [0, 4], light: [0, 4], jitter: [0, 1],
  particleSize: [0.1, 8], gravity: [-4, 4], wind: [-200, 200], spin: [-60, 60], zoom: [0, 4], hitstop: [0, 4], flash: [0, 1], saturation: [0, 4],
  brightness: [0, 4], edge: [0, 1], outline: [0, 0.5], pixel: [0, 16], fps: [0, 120], chunk: [0.25, 4], solid: [0, 1],
};
const PART_HELD = { size: [0, 8], opacity: [0, 1], glow: [0, 4], density: [0, 2], saturation: [0, 4], brightness: [0, 4], delay: [-10, 10], speed: [0.1, 10] };

/** What the sheet's notes say about a style: values the player holds, parts the effect does not have. */
function styleNotes(def, theme, element, style, play) {
  const notes = [];
  const held = (what, v, [lo, hi]) => {
    if (v < lo || v > hi) notes.push(`${what} ${v} is held to ${Math.min(hi, Math.max(lo, v))}, as the player holds it (${lo} to ${hi})`);
  };
  for (const [key, range] of Object.entries(HELD)) if (typeof style[key] === 'number') held(`style.${key}`, style[key], range);
  if (style.stretch) style.stretch.forEach((v, i) => held(`style.stretch[${i}]`, v, [0.1, 10]));
  if (typeof style.font?.weight === 'number') held('style.font.weight', style.font.weight, [100, 900]);
  if (typeof style.font?.outline === 'number') held('style.font.outline', style.font.outline, [0, 1]);
  // What a sheet holds one effect's pixels for, but cannot carry for the game.
  if (style.order !== undefined) notes.push(`style.order ${style.order} is not in the pixels: a sheet holds one effect, so draw the sprite in that order among your own sprites`);
  if (style.reduced === true) notes.push('style.reduced: baked in reduced motion (the effect\'s calmer build, with no flash and no scene warp), as the player plays it');
  if (style.parts) {
    const parts = describeEffect(def, theme, { element, intensity: play.intensity, params: play.params, text: play.text, seed: play.seed }).parts;
    for (const [name, part] of Object.entries(style.parts)) {
      if (!parts.includes(name)) notes.push(`style part "${name}" ignored: ${def.id} has no part of that name (its parts: ${parts.join(', ') || 'none named yet'})`);
      for (const [key, range] of Object.entries(PART_HELD)) if (typeof part[key] === 'number') held(`style.parts.${name}.${key}`, part[key], range);
      if (part.stretch) part.stretch.forEach((v, i) => held(`style.parts.${name}.stretch[${i}]`, v, [0.1, 10]));
    }
  }
  return notes;
}

/**
 * The effect as a game builds it, with each layer's part name collected in the order the layers are made: the same
 * order in which tools/stage/bake-plan.ts records them, so names[i] belongs to record[i] (undefined: no name, or not
 * a layer).
 */
function namingLayers(def, names) {
  const nameAt = { sprites: 0, field: 0, ribbon: 0, trail: 0, mesh: 0, text: 0, light: 0, sim: 0, shape: 1, post: 1, motion: -1 };
  const spy = (fx) => new Proxy(fx, {
    get(target, key) {
      const value = Reflect.get(target, key);
      if (typeof key !== 'string' || !Object.hasOwn(nameAt, key) || typeof value !== 'function') return value;
      return (...args) => {
        names.push(nameAt[key] < 0 ? undefined : args[nameAt[key]]?.name);
        return value.apply(target, args);
      };
    },
  });
  const named = { ...def, build: (fx) => def.build(spy(fx)) };
  if (def.reduced) named.reduced = (fx) => def.reduced(spy(fx));
  return named;
}

export async function loadDef(id) {
  const file = fileOfEffect(id);
  if (!existsSync(join(ROOT, file))) throw new Error(`No file ${file} for effect "${id}".`);
  const { default: def } = await import(pathToFileURL(join(ROOT, file)).href);
  return def;
}

/**
 * Everything decided before any pixel is drawn: whether the effect can be a sprite, its frames, framing and pivot,
 * and its events. Runs in Node in a few milliseconds.
 */
export function planSheet(def, o) {
  const theme = THEMES.find((t) => t.id === o.theme);
  const element = def.elemental && o.element ? ELEMENTS.find((e) => e.id === o.element) : null;
  const notes = [];
  if (o.element && !def.elemental) notes.push(`element "${o.element}" ignored: ${def.id} does not take an element`);
  // The style, given to play() as a game gives it (tools/stage/bake-style.ts playOptions): the variants it names stay
  // names, laid under it in order by the player, and --intensity and --params join its own. An unknown variant throws,
  // listing the effect's.
  const style = checkStyle(o.style ?? null);
  const variants = variantsOf(def, style);
  const variantNames = variantNamesOf(style);
  for (const [name, value] of Object.entries(o.params)) {
    if (style?.params && Object.hasOwn(style.params, name) && style.params[name] !== value) throw new Error(`parameter "${name}" is given twice, by --params (${value}) and by the style (${style.params[name]}): give it once`);
  }
  // The game's pictures named by file: read here, made into canvases in the stage. Node plays with stand-ins of the
  // same size (a picture's proportions are its own).
  const pictures = picturesFor([style]);
  const options = playOptions(def, withPictures(style, standIn(pictures)), { seed: o.seed, intensity: o.intensity, params: o.params, text: o.text }, false, o.unit ? { game: o.unit, host: 1 } : null);
  // The play's style as the player merges it (core/resolve.ts): the numbers it holds, the speed, the art style, the
  // framing, a take by number. The final intensity and params are recorded in `play`.
  const st = resolveStyle(def, [options], () => undefined);
  // What the variants bring that a sheet cannot hold (the style's own was refused by checkStyle).
  for (const [name, part] of Object.entries(st.parts ?? {})) {
    if (part.blend === 'multiply' || part.blend === 'screen') throw new Error(partBlendWhy(name, part.blend, `variant ${variantNames.join(', ')}`));
  }
  if (st.clip) throw new Error(`variant ${variantNames.join(', ')}: its "clip" is an area in the game's coordinates, which a sheet does not know`);
  if (st.floor && o.unit === null) throw new Error(floorWhy(`variant ${variantNames.join(', ')}`));
  const play = { seed: o.seed, intensity: st.intensity, params: resolveParams(def, st.params), text: o.text, ...(st.floor ? { unit: o.unit } : {}) };
  const given = { ...Object.assign({}, ...variants.map((v) => v.params ?? {})), ...(style?.params ?? {}), ...o.params };
  for (const name of Object.keys(given)) if (!(name in def.params)) notes.push(`parameter "${name}" ignored: ${def.id} has no such parameter`);
  const factors = [
    ...(o.intensity !== 1 ? [`--intensity ${o.intensity}`] : []),
    ...variants.flatMap((v, i) => (typeof v.intensity === 'number' ? [`variant ${variantNames[i]}'s ${v.intensity}`] : [])),
    ...(typeof style?.intensity === 'number' ? [`the style's ${style.intensity}`] : []),
  ];
  const product = factors.length > 0 ? o.intensity * (style?.intensity ?? 1) * variants.reduce((n, v) => n * (v.intensity ?? 1), 1) : 1;
  if (factors.length > 1 || Math.abs(product - play.intensity) > 1e-12) {
    notes.push(`intensity ${play.intensity}: ${factors.join(' times ')}${Math.abs(product - play.intensity) > 1e-12 ? ', held to 0.25 to 3' : ''}, as the player multiplies them`);
  }
  variants.forEach((v, i) => notes.push(`variant "${variantNames[i]}" of ${def.id}${v.about ? ` (${v.about})` : ''}: laid ${i > 0 ? `over "${variantNames[i - 1]}" and ` : ''}under the rest of the style, as the player lays it`));
  // The floor reaches the play in the host's units (here 1 to an effect unit): playOptions converted it from the game's.
  if (st.floor) notes.push(`floor at y ${round(st.floor.y * o.unit, 4)} in your game's units, at --unit ${o.unit} of them to an effect unit: ${round(-st.floor.y / (st.scale * (st.stretch?.[1] ?? 1)), 4)} effect units below the effect`);
  if (st.blend === 'add') notes.push('blend "add": everything is drawn as added light, so the premultiplied image has no alpha and its blend (ONE, ONE_MINUS_SRC_ALPHA) adds it exactly as the live play does. The split image is recommended: its "add" page holds all of it, drawn with (ONE, ONE), and its "normal" page is empty. Engines that divide colour by alpha when they draw (Phaser 4.2.1\'s sprite shader does) draw nothing from an image whose alpha is 0.');
  if (st.blend === 'normal') notes.push('blend "normal": everything is drawn as plain paint, with no added light');
  if (st.blend === 'multiply' || st.blend === 'screen') notes.push(BLEND_NOTE[st.blend]);
  const take = varyOf(style?.vary);
  if (take) notes.push(`take ${take.seed} of ${def.id} (Styling.vary, amount ${take.amount}): every parameter moved ${take.amount} of the way to a point of its range that ${take.seed} picks, as the player moves it; parameters the style or --params name win. play.params holds the results`);
  for (const file of Object.keys(pictures)) notes.push(`picture ${file} (${pictures[file].width}x${pictures[file].height}) drawn as the game's own: a game playing this style gives { image } of that file in place of { file }`);
  if (style) notes.push(...styleNotes(def, theme, element, style, play));

  // Play the wrapped effect once in Node to learn its layers, and the part name of each. Parts on their own clock
  // (PartStyle.delay, speed) are recorded on it.
  const record = [];
  const names = [];
  const clock = { age: 0, stopAge: Infinity };
  const parts = partClocks(st);
  if (parts) clock.parts = parts;
  const wrapped = wrapForSheet(namingLayers(def, names), clock, record);
  createVfx({ theme, element, effects: [wrapped], unit: 1, backdrop: o.backdrop }).play(wrapped, { ...options });
  const cyclic = cyclicOf(def);
  // A sheet of only variants is named for them; any other style by a hash of it.
  const base = {
    def, theme, element, notes, play, style, variants, st, options, record, names, cyclic, speed: st.speed, pictures, blend: st.blend ?? null,
    name: `${def.id}.${theme.id}${element ? `.${element.id}` : ''}${o.backdrop === 'light' ? '.light' : ''}${styleSuffix(style)}`,
  };
  if (o.layer !== undefined) {
    const layer = record.filter(r => r.kind !== 'motion')[o.layer];
    if (!layer) throw new Error(`${def.id} has no layer ${o.layer}`);
    base.name += `.layer-${o.layer}`;
    base.screen = layer.kind === 'post' && !layer.warp;
    notes.push(`Only layer ${o.layer} (${layer.kind}); ${base.screen ? 'map the complete cell across the screen' : 'place at the effect pivot'}. Events belong to the whole effect.`);
  }
  if (!o.portable && o.layer === undefined && (def.timing === 'transition' || screenOnly(record))) {
    return { ...base, bakeable: false, reason: def.timing === 'transition'
      ? 'a transition covers the whole screen (it is drawn in screen space, not around a point), so a square cell cannot hold it; play it with the library, or fade the game\'s own screen on its "covered" signal'
      : 'everything it draws is a whole-screen layer, which a cell cannot hold' };
  }
  // Time. Every time in a sheet is the game's: a style's speed plays the effect's own seconds `speed` times as fast,
  // so the timeline is planned on the effect's times divided by it. Stepped themes hold a drawing for 1/fps of the
  // effect's own time (core/player.ts), so at speed 2 their drawings come twice as often.
  // The art style the play draws in (the stage's theme, or the style's theme, fps, pixel, ...) sets whether drawings
  // are held: its fps is drawings per second of the effect's own time, so the sheet's frame rate is that times speed.
  const speed = st.speed;
  const art = artOf(theme, st);
  const stepped = art.fps > 0;
  const fps = stepped ? art.fps * speed : (o.fps ?? 30);
  const artName = st.fps !== null ? `the style's fps ${art.fps}` : `the ${art.id} theme`;
  if (stepped && o.fps !== null && o.fps !== fps) notes.push(`--fps ${o.fps} ignored: ${artName} holds each drawing for 1/${art.fps} s of the effect's time, so it bakes at ${round(fps, 4)} fps (more would only repeat frames)`);
  if (st.fps !== null || st.theme !== null) {
    notes.push(stepped
      ? `the style draws in the ${art.id} theme's art at ${art.fps} drawings per second of the effect's time${st.fps !== null ? ` (the style's fps)` : ''}: the sheet's frames are those drawings, ${round(fps, 4)} a second${speed !== 1 ? ` at speed ${speed}` : ''}`
      : `the style draws smoothly (${artName}, fps 0): the sheet samples it at ${fps} fps${o.fps === null ? ' (the default; set it with --fps)' : ''}`);
  }
  if (speed !== 1) {
    notes.push(`speed ${speed}: every time in this sheet is game time, the effect's own time divided by ${speed}${stepped ? `; ${artName}'s ${art.fps} drawings per second of the effect come ${round(fps, 4)} times a second` : ''}`);
  }
  const loop = cyclic ? planLoop(def, record, o.lights) : null;
  // An effectively permanent one-shot layer (e.g. dur: 900) must not produce minutes of intro atlases.
  if (loop && (o.portable || o.layer !== undefined) && loop.start > Math.max(10, 2 * def.duration)) {
    loop.start = Math.max(def.attack ?? 0.2, 2 * def.duration);
    loop.periodic = false;
    loop.reasons.push('a long intro does not fit the portable take; sampled through two periods');
  }
  if (cyclic && st.spin !== 0) notes.push(`style.spin ${st.spin} turns the effect ${round(Math.abs(st.spin) * def.duration / (2 * Math.PI), 3)} times a loop: the loop repeats exactly only when that is a whole number`);
  const period = def.duration / speed;
  const timeline = planFrames({ timing: def.timing, duration: period, release: (def.release ?? 0.3) / speed, loopStart: (loop?.start ?? 0) / speed, fps, stepped });
  if (timeline.resampled) notes.push(`the ${period} s period is ${(period * fps).toFixed(2)} frames at ${round(fps, 4)} fps: the loop is resampled to ${timeline.sections.loop.count} equal frames of ${(period / timeline.sections.loop.count * 1000).toFixed(2)} ms`);
  if (loop && !loop.periodic) notes.push(`the loop cannot repeat exactly: ${loop.reasons.filter((r) => /never|does not|moves/.test(r)).join('; ')}`);

  const { boxes, reach } = styledBoxes(def, st, names, notes);
  const { framed, cell, unit, pivot } = frameCells(boxes, st.spin !== 0 ? reach : null, def.extent, o, notes);
  if (record.some((r) => r.kind === 'motion')) notes.push('built-in travel is baked in: the effect moves inside the cell over time; the pivot is where play() would put it');
  if (record.some((r) => r.kind === 'text')) notes.push(`text layer baked with the label "${o.text}" (change it with --text)`);
  return { ...base, bakeable: true, stepped, fps, loop, timeline, cell, unit, pivot, framed };
}

/** What the notes say of a sheet baked with a whole-effect multiply or screen blend. */
const BLEND_NOTE = {
  multiply: 'blend "multiply": laid over a game, the effect darkens the game\'s picture by what it draws. images.multiply is exact over any picture: what the effect multiplies white by, drawn with (DST_COLOR, ZERO); it is recommended. The premultiplied, straight and split images are the play as drawn on a transparent overlay (black at alpha a x (1 - luma)), exact for grey colours only.',
  screen: 'blend "screen": laid over a game, the effect lightens the game\'s picture by what it draws. images.screen is exact over any picture: the colour it builds over black, drawn with (ONE, ONE_MINUS_SRC_COLOR); it is recommended. The premultiplied, straight and split images are the play as drawn on a transparent overlay (its colour at alpha a x luma), exact for grey colours only.',
};

/**
 * What one effect draws under a style, as boxes around its origin in units (core/frame.ts): its declared square,
 * and that square moved, turned and stretched with each part the style moves (PartStyle.offset, rotation, stretch),
 * all scaled, stretched and mirrored as the style says. `reach`: the radius of the disc every turn of them sweeps.
 */
function styledBoxes(def, st, names, notes) {
  const sx = st.stretch?.[0] ?? 1;
  const sy = st.stretch?.[1] ?? 1;
  const declared = def.center ?? [0, 0];
  const E = def.extent;
  const named = new Set(names.filter((n) => n !== undefined));
  const boxes = [{ c: declared, h: [E, E] }];
  for (const [name, p] of Object.entries(st.parts ?? {})) {
    if (p.off || !named.has(name) || (p.dx === 0 && p.dy === 0 && p.rot === 0 && p.sx === 1 && p.sy === 1)) continue;
    // core/frame.ts shift(): the part's own frame is turned by rot and stretched by (sx, sy), then moved by (dx, dy).
    const c = Math.cos(p.rot);
    const s = Math.sin(p.rot);
    const pts = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([u, v]) => {
      const x = (declared[0] + u * E) * p.sx;
      const y = (declared[1] + v * E) * p.sy;
      return [p.dx + x * c - y * s, p.dy + x * s + y * c];
    });
    const xs = pts.map((q) => q[0]);
    const ys = pts.map((q) => q[1]);
    boxes.push({ c: [(Math.min(...xs) + Math.max(...xs)) / 2, (Math.min(...ys) + Math.max(...ys)) / 2], h: [(Math.max(...xs) - Math.min(...xs)) / 2, (Math.max(...ys) - Math.min(...ys)) / 2] });
    notes.push(`style part "${name}" is moved, turned or stretched: the cell holds it where it is drawn`);
  }
  // Into the style's frame: scaled, stretched, mirrored (true: across the forward axis; 'x': left to right).
  const mx = st.mirror === 'x' ? -1 : 1;
  const my = st.mirror === true ? -1 : 1;
  const inStyle = boxes.map((b) => ({ c: [b.c[0] * sx * st.scale * mx, b.c[1] * sy * st.scale * my], h: [b.h[0] * sx * st.scale, b.h[1] * sy * st.scale] }));
  return { boxes: inStyle, reach: Math.max(...inStyle.map((b) => Math.hypot(...b.c) + Math.hypot(...b.h))) };
}

/**
 * The cell for boxes in units around the origin (styledBoxes): the effect's declared square plus a margin fills the
 * cell, as in the gallery, and the cell grows to hold every box, so the pixels per unit stay those of a plain sheet
 * of `extent` and an engine drawing the sheet at its recorded size shows the effect at its styled size. The origin is
 * rounded to a whole pixel so a game that places the pivot on a whole pixel gets crisp, unresampled cells. `spun`
 * (the reach of a spinning effect) makes it hold the disc around the origin that every turn sweeps.
 */
function frameCells(boxes, spun, extent, o, notes) {
  const lo = [Math.min(...boxes.map((b) => b.c[0] - b.h[0])), Math.min(...boxes.map((b) => b.c[1] - b.h[1]))];
  const hi = [Math.max(...boxes.map((b) => b.c[0] + b.h[0])), Math.max(...boxes.map((b) => b.c[1] + b.h[1]))];
  const styled = { center: [(lo[0] + hi[0]) / 2, (lo[1] + hi[1]) / 2], half: [(hi[0] - lo[0]) / 2, (hi[1] - lo[1]) / 2] };
  const framed = spun !== null ? { center: [0, 0], half: [spun, spun] } : styled;
  if (spun !== null) notes.push(`style.spin turns the effect about its origin: the cell holds the disc it sweeps (radius ${round(spun, 3)} units), with the pivot in the middle`);
  const grow = Math.max(...framed.half) / extent;
  // Even, when grown: Phaser 3.90 draws cells of an odd size a pixel off (measured in tools/bake-check.mjs).
  const cell = grow === 1 ? o.cell : Math.max(16, 2 * Math.round(o.cell * grow / 2));
  if (cell > 4096) throw new Error(`the style makes what the effect draws reach ${round(grow, 3)} times its declared extent, so a cell would be ${cell} px (--cell ${o.cell} times ${round(grow, 3)}); the limit is 4096: bake with --cell ${Math.floor(4096 / grow)} or less`);
  const unit = cell / 2 / (extent * grow * (1 + o.margin));
  const pivot = { x: Math.round(cell / 2 - framed.center[0] * unit), y: Math.round(cell / 2 + framed.center[1] * unit) };
  if (grow !== 1) notes.push(`the style makes what the effect draws reach ${round(grow, 4)} times its declared extent (its size, stretch, spin or moved parts): cells are ${cell} px (--cell ${o.cell} times ${round(grow, 4)}, to an even number), so the pixels per unit stay those of the plain sheet`);
  return { framed, cell, unit, pivot };
}

/** The part of a sheet's base name that says which style it shows: its variants by name and its take by number, else a hash. */
export function styleSuffix(style) {
  if (!style) return '';
  const names = variantNamesOf(style);
  const take = varyOf(style.vary);
  const tag = take ? `.take-${take.seed}${take.amount !== 0.5 ? `-${take.amount}` : ''}` : '';
  const others = Object.keys(style).some((k) => k !== 'variant' && k !== 'vary');
  if (!others && names.every((n) => /^[\w-]+$/.test(n))) return `${names.length > 0 ? `.variant-${names.join('+')}` : ''}${tag}`;
  return `.style-${styleTag(style)}${tag}`;
}

/** The pictures a list of styles names by file, each PNG read once: its size and straight RGBA pixels, base64. */
function picturesFor(styles) {
  const out = {};
  for (const s of styles) {
    for (const file of pictureFiles(s)) {
      if (Object.hasOwn(out, file)) continue;
      const png = decodePng(readFileSync(resolve(file)));
      out[file] = { width: png.width, height: png.height, data: Buffer.from(png.data).toString('base64') };
    }
  }
  return out;
}
/** In Node a picture's image is a stand-in with its width and height: Node draws nothing, but the proportions count. */
const standIn = (pictures) => (file) => ({ width: pictures[file].width, height: pictures[file].height });

/** The steps of a combo and every style in it, as one list (for the pictures they name). */
const comboStyles = (combo) => [combo.style ?? null, ...combo.steps];

/** Load a combo's effects: { name, combo, defs } with every step's effect, or a throw naming the one that is missing. */
export async function loadCombo(c) {
  const defs = new Map();
  for (const step of c.combo.steps) if (!defs.has(step.effect)) defs.set(step.effect, await loadDef(step.effect));
  return { ...c, defs };
}

/**
 * Everything decided before any pixel of a combo is drawn (VfxOptions.combos): when each of its effects starts and
 * with which style, its frames, framing and pivot. It is played in Node as the player plays it: the combo's steps
 * through core/compose.ts (together, or in turn), each laid over the combo's style and the play's own options, the
 * player stepped 240 times a second. Its effects must each play once; a combo that holds one that loops, or that
 * draws in ways one set of frames cannot show together, is refused with the reason.
 */
export function planCombo(c, o) {
  const { name, combo, defs } = c;
  const theme = THEMES.find((th) => th.id === o.theme);
  const notes = [];
  const element = [...defs.values()].some((d) => d.elemental) && o.element ? (ELEMENTS.find((e) => e.id === o.element) ?? null) : null;
  for (const def of defs.values()) {
    if (def.timing !== 'once') throw new Error(`combo ${name}: ${def.id} is a ${def.timing} effect, which plays until the game stops it; a combo on one sheet holds effects that play once. Bake ${def.id} as its own sheet.`);
  }
  const style = checkStyle(o.style ?? null);
  const pictures = picturesFor([style, ...comboStyles(combo)]);
  const units = o.unit ? { game: o.unit, host: 1 } : null;
  const own = comboPlay(style, { seed: o.seed, intensity: o.intensity, params: {}, text: o.text }, standIn(pictures), units, false);
  const given = stageCombo(combo, standIn(pictures), units, false);
  // Each effect wrapped for the sheet (its layers recorded, with their part names), registered under its own id.
  const records = new Map();
  const wrapped = [...defs.values()].map((def) => {
    const r = { record: [], names: [] };
    records.set(def.id, r);
    return wrapForSheet(namingLayers(def, r.names), { age: Infinity, stopAge: Infinity }, r.record);
  });
  const sim = createVfx({ theme, element, effects: wrapped, unit: 1, seed: 7, backdrop: o.backdrop });
  // The plays, as the steps start them: core/compose.ts with a Plays that notes each one. The combo's style, then the
  // play's own options, are laid as core/compose.ts Groups.play lays them (no game style, no event binding).
  const members = [];
  const plays = {
    play(effect, po) {
      const def = defs.get(effect);
      const r = records.get(effect);
      const from = { record: r.record.length, names: r.names.length };
      const handle = sim.play(effect, po);
      // The player's own merge for this play: its options over the shared style chain (core/player.ts play).
      const st = resolveStyle(def, [...sharedChain(po.shared), po], () => undefined);
      members.push({ def, st, options: po, played: sim.time, start: sim.time + st.delay, speed: st.speed, record: r.record.slice(from.record), names: r.names.slice(from.names) });
      return handle;
    },
    cue: () => ({ id: 0, alive: false, stop() {}, kill() {}, moveTo() {}, aim() {}, set() {}, style() {} }),
  };
  let shared = {};
  for (const s of [given.style, undefined, {}, own]) if (typeof s === 'object' && s !== null) shared = { ...s, shared };
  const group = (given.chain === true ? sequence : compose)(plays, given.steps, shared);
  let steps = 0;
  while (group.alive && steps < 60 / UPDATE_STEP) {
    steps += 1;
    sim.update(steps * UPDATE_STEP - sim.time);
  }
  if (group.alive) throw new Error(`combo ${name} has not ended after 60 s: one sheet cannot hold it`);
  // What one sheet cannot hold, per effect: as for a single effect's style.
  for (const m of members) {
    const from = `combo ${name}, ${m.def.id}`;
    for (const [part, p] of Object.entries(m.st.parts ?? {})) if (p.blend === 'multiply' || p.blend === 'screen') throw new Error(partBlendWhy(part, p.blend, from));
    if (m.st.clip) throw new Error(`${from}: its "clip" is an area in the game's coordinates, which a sheet does not know`);
    if (m.st.floor && o.unit === null) throw new Error(floorWhy(from));
    if (m.def.timing === 'transition' || screenOnly(m.record)) throw new Error(`${from}: everything it draws covers the whole screen, which a cell cannot hold`);
  }
  // One sheet is laid over the game one way: every effect must be blended alike when any multiplies or screens.
  const blends = [...new Set(members.map((m) => m.st.blend ?? null))];
  if (blends.some((b) => b === 'multiply' || b === 'screen') && blends.length > 1) {
    throw new Error(`combo ${name}: its effects are laid over the game in different ways (${blends.map((b) => b ?? 'the theme\'s own').join(', ')}), and one image is laid over a game one way only: give them one blend, or bake them as sheets of their own`);
  }
  const blend = blends.length === 1 ? blends[0] : null;
  // Time: every effect's drawings at one rate, or the frames could not show each at its own moments.
  const rates = members.map((m) => artOf(theme, m.st).fps * m.speed);
  if (new Set(rates).size > 1) {
    throw new Error(`combo ${name}: its effects change drawing at different rates (${members.map((m, i) => `${m.def.id} ${round(rates[i], 3)} a second`).join(', ')}), which one set of frames cannot show each at its own moment: give them one speed and one art style`);
  }
  const stepped = rates[0] > 0;
  const fps = stepped ? rates[0] : (o.fps ?? 30);
  if (stepped && o.fps !== null && o.fps !== fps) notes.push(`--fps ${o.fps} ignored: the combo's effects hold each drawing for 1/${round(fps, 4)} s, so it bakes at ${round(fps, 4)} fps`);
  for (const m of members) {
    const off = (m.start * fps) % 1;
    if (stepped && Math.min(off, 1 - off) > 1e-6) notes.push(`${m.def.id} starts at ${round(m.start, 4)} s, between two of the sheet's drawings: its own drawings change up to ${round(1 / fps, 4)} s apart from the sheet's frames`);
  }
  const length = Math.max(...members.map((m) => m.start + m.def.duration / m.speed));
  const timeline = planFrames({ timing: 'once', duration: length, release: 0.3, loopStart: 0, fps, stepped });
  // Framing: every effect at the one origin, each as its style draws it.
  const boxes = [];
  let reach = null;
  for (const m of members) {
    const b = styledBoxes(m.def, m.st, m.names, notes);
    boxes.push(...b.boxes);
    if (m.st.spin !== 0) reach = Math.max(reach ?? 0, ...members.map((n) => styledBoxes(n.def, n.st, n.names, []).reach));
  }
  const extent = Math.max(...members.map((m) => m.def.extent));
  const { framed, cell, unit, pivot } = frameCells(boxes, reach, extent, o, notes);
  members.forEach((m) => notes.push(`${m.def.id} starts at ${round(m.start, 4)} s${m.played !== m.start ? ` (played at ${round(m.played, 4)} s with a delay)` : ''} and plays ${round(m.def.duration / m.speed, 4)} s`));
  if (combo.chain === true && combo.steps.slice(1).some((s) => s.after === undefined || typeof s.after === 'string')) {
    notes.push('a chain\'s next step starts in the update after the step before it ends or sends its signal: the sheet steps 240 times a second, and a game moves on at its own next frame, up to one of its frames later');
  }
  if (members.some((m) => m.record.some((r) => r.kind === 'motion'))) notes.push('built-in travel is baked in: an effect moves inside the cell over time; the pivot is where play() would put the combo');
  const ids = members.map((m) => m.def.id);
  const def = { id: name, title: `${name}: ${ids.join(combo.chain === true ? ' then ' : ' with ')}`, category: 'combo', timing: 'once', duration: length, extent, params: {} };
  return {
    def, theme, element, notes, members, combo, comboName: name, style, variants: [], st: members[0].st, blend, pictures,
    play: { seed: o.seed, intensity: Math.min(3, Math.max(0.25, o.intensity * (style?.intensity ?? 1))), params: {}, text: o.text, ...(units ? { unit: o.unit } : {}) },
    record: [], names: [], cyclic: false, speed: 1, bakeable: true, stepped, fps, loop: null, timeline, cell, unit, pivot, framed,
    name: `${name}.${theme.id}${element ? `.${element.id}` : ''}${o.backdrop === 'light' ? '.light' : ''}${styleSuffix(style)}`,
  };
}

// Separate from the declaration check: these carry exact player times, even when an authored signal has the same name.
function standardSignals(out) {
  return ({ name, time }) => out.push({ type: 'signal', standard: true, name, time });
}

/**
 * A combo's events: those its effects declare (describeEffect), each at its effect's start plus its own time over its
 * speed, and those a played combo fires, stepped 240 times a second like the stage.
 */
export function comboEvents(plan, o) {
  const { theme, element, members } = plan;
  const declared = members.flatMap((m) => {
    const params = resolveParams(m.def, m.st.params);
    const summary = describeEffect(m.def, artOf(theme, m.st), { element, intensity: m.st.intensity, params, text: m.options.text ?? o.text, seed: m.options.seed ?? o.seed, reduced: m.st.reduced });
    const at = (s) => m.start + s / m.speed;
    return [
      ...summary.sounds.flatMap((s) => {
        const name = soundAs(m.st, s.name);
        return name === null || s.when === 'stop' ? [] : [{ type: 'sound', name, time: at(s.at), when: 'start' }];
      }),
      ...(m.st.shake > 0 || m.st.zoom > 0 || m.st.hitstop > 0 ? summary.feel.filter((f) => f.when !== 'stop').map((f) => ({ type: 'feel', time: at(f.at), when: 'start' })) : []),
      ...summary.signals.map((s) => ({ type: 'signal', name: s.name, time: at(s.at), when: 'start' })),
    ];
  }).filter((e) => Number.isFinite(e.time)).sort((a, b) => a.time - b.time);
  const fired = [];
  const standard = [];
  const units = o.unit ? { game: o.unit, host: 1 } : null;
  const image = standIn(plan.pictures);
  const vfx = createVfx({
    theme, element, effects: [...new Map(members.map((m) => [m.def.id, m.def])).values()], combos: { [plan.comboName]: stageCombo(plan.combo, image, units, false) },
    unit: 1, seed: 7, backdrop: o.backdrop,
    onStandard: o.standardEvents ? standardSignals(standard) : undefined,
    on: {
      sound: (e) => fired.push({ type: 'sound', name: e.name, time: vfx.time, pitch: round(e.pitch, 4), volume: round(e.volume, 4), loop: e.loop, ...(e.asset?.url ? { asset: { url: e.asset.url } } : {}) }),
      soundStop: () => fired.push({ type: 'sound-stop', time: vfx.time }),
      feel: (e) => fired.push({ type: 'feel', time: vfx.time, shake: round(e.shake, 4), hitstop: e.hitstop, zoom: round(e.zoom, 4) }),
      signal: (e) => fired.push({ type: 'signal', name: e.name, time: vfx.time }),
    },
  });
  vfx.play(plan.comboName, comboPlay(plan.style, { seed: o.seed, intensity: o.intensity, params: {}, text: o.text }, image, units, false));
  const end = plan.timeline.length + 0.05;
  for (let n = 1; n * UPDATE_STEP <= end + 1e-9; n += 1) vfx.update(n * UPDATE_STEP - vfx.time);
  return { declared, fired, firedByStop: null, standard };
}

/**
 * The sound a style makes of one the effect declares (core/player.ts fire): another name, or null for silence (the
 * style's volume at 0, or the sound switched off by name). The game's own audio ({ url }) keeps the name and carries
 * the asset.
 */
const soundAs = (st, name) => {
  const swap = st.sounds?.[name];
  if (st.volume <= 0 || swap === false) return null;
  return typeof swap === 'string' ? swap : name;
};

/**
 * Events, two ways: as describeEffect declares them (with the style's sound and shake rules and speed applied, as
 * the player applies them), and as a played Vfx, given the style, fires them through the sheet's timeline.
 */
export function sheetEvents(plan, o) {
  const { def, theme, element, play, st, speed } = plan;
  const stopAt = plan.timeline?.stopAt ?? null;
  const summary = describeEffect(def, artOf(theme, st), { element, intensity: play.intensity, params: play.params, text: play.text, seed: play.seed, reduced: st.reduced });
  // Declared times are the effect's own; the sheet's are the game's (divided by the speed).
  const timeOf = (at, when) => (when === 'stop' ? (stopAt ?? Infinity) + at / speed : at / speed);
  const declared = [
    ...summary.sounds.flatMap((s) => {
      const name = soundAs(st, s.name);
      return name === null ? [] : [{ type: 'sound', name, time: timeOf(s.at, s.when), when: s.when }];
    }),
    // Styling.shake, zoom and hitstop all at 0: the play asks the camera for nothing.
    ...(st.shake > 0 || st.zoom > 0 || st.hitstop > 0 ? summary.feel.map((f) => ({ type: 'feel', time: timeOf(f.at, f.when), when: f.when })) : []),
    ...summary.signals.map((s) => ({ type: 'signal', name: s.name, time: s.at / speed, when: 'start' })),
  ].filter((e) => Number.isFinite(e.time)).sort((a, b) => a.time - b.time);
  // The sheet's own timeline stops by itself at stopAt, which is play({ hold: stopAt }). The game calling
  // handle.stop() between updates is the other way to end; both are run, and the sheet's events come from the first.
  const standard = [];
  const run = (byHold) => {
    const fired = [];
    const vfx = createVfx({
      theme, element, effects: [def], unit: 1, seed: 7, backdrop: o.backdrop,
      onStandard: o.standardEvents && byHold ? standardSignals(standard) : undefined,
      on: {
        sound: (e) => fired.push({ type: 'sound', name: e.name, time: vfx.time, pitch: round(e.pitch, 4), volume: round(e.volume, 4), loop: e.loop, ...(e.asset?.url ? { asset: { url: e.asset.url } } : {}) }),
        soundStop: () => fired.push({ type: 'sound-stop', time: vfx.time }),
        feel: (e) => fired.push({ type: 'feel', time: vfx.time, shake: round(e.shake, 4), hitstop: e.hitstop, zoom: round(e.zoom, 4) }),
        signal: (e) => fired.push({ type: 'signal', name: e.name, time: vfx.time }),
      },
    });
    const handle = vfx.play(def, byHold && stopAt !== null ? { ...plan.options, hold: stopAt } : { ...plan.options });
    const end = (plan.timeline?.length ?? def.duration / speed) + 0.05;
    let t = 0;
    while (t < end) {
      const next = stopAt !== null && t < stopAt - 1e-9 ? Math.min(t + EVENT_STEP, stopAt) : t + EVENT_STEP;
      vfx.update(next - t);
      t = next;
      if (!byHold && stopAt !== null && Math.abs(t - stopAt) < 1e-9) handle.stop();
    }
    return fired;
  };
  return { declared, fired: run(true), firedByStop: stopAt === null ? null : run(false), standard };
}

/** Render, export and write one effect. `page` is an open bake-stage page. Returns a summary for printing and checks. */
export async function bakeOne(page, given, o) {
  const started = performance.now();
  // `given` is an effect, or a loaded combo (loadCombo) when o.combo is set.
  const plan = o.combo ? planCombo(given, o) : planSheet(given, o);
  const def = plan.def;
  mkdirSync(o.out, { recursive: true });
  const { declared, fired, firedByStop, standard } = plan.members ? comboEvents(plan, o) : sheetEvents(plan, o);
  const effect = {
    id: def.id, title: def.title, category: def.category, timing: def.timing, duration: round(def.duration),
    release: plan.cyclic ? (def.release ?? 0.3) : null, attack: plan.cyclic ? (def.attack ?? 0.2) : null, extent: def.extent, center: def.center ? [...def.center] : null,
  };
  const head = {
    format: 'openvfx-sheet', version: 1, generator: 'tools/bake.mjs', effect,
    look: { theme: plan.theme.id, element: plan.element?.id ?? null, backdrop: o.backdrop }, play: plan.play,
    // The style this sheet shows, as given: a game passing it to play() sees the same effect.
    ...(plan.style ? { style: plan.style } : {}),
    // How the whole effect is laid over the game (Styling.blend), when the style sets it.
    ...(plan.blend ? { blend: plan.blend } : {}),
    // A combo: as given, and when each of its effects starts, with what it plays.
    ...(plan.members ? {
      combo: {
        name: plan.comboName, ...plan.combo,
        members: plan.members.map((m) => ({ effect: m.def.id, start: round(m.start), duration: round(m.def.duration / m.speed), intensity: round(m.st.intensity, 4), params: resolveParams(m.def, m.st.params) })),
      },
    } : {}),
  };
  if (!plan.bakeable) {
    const sheet = { ...head, bakeable: false, reason: plan.reason, events: declared.map((e) => ({ type: e.type, ...(e.name ? { name: e.name } : {}), time: round(e.time) })), notes: plan.notes };
    addStandard(sheet.events, standard);
    writeFileSync(join(o.out, `${plan.name}.json`), `${JSON.stringify(sheet, null, 2)}\n`);
    return { plan, sheet, files: [`${plan.name}.json`], ms: performance.now() - started };
  }

  const records = plan.members ? plan.members.flatMap(m => m.record) : plan.record;
  const paths = records.filter(r => r.kind !== 'motion').flatMap((r, i) => r.path && (o.layer === undefined || o.layer === i) ? [r.path] : []);
  if (paths.length) await previewPaths(page, paths);
  // Draw every planned moment into a cell-sized canvas with the origin on the pivot.
  const job = {
    // The play as a game gives it: the style, and the command line's own intensity and params (bake-style.ts).
    effect: def.id, theme: plan.theme.id, element: plan.element?.id ?? null, backdrop: o.backdrop, seed: plan.play.seed,
    intensity: o.intensity, params: o.params, text: plan.play.text, size: plan.cell, originX: plan.pivot.x,
    originY: plan.pivot.y, unit: plan.unit, style: plan.style, gameUnit: o.unit, stopAt: plan.timeline.stopAt, seamless: plan.cyclic,
    ...(o.layer !== undefined ? { layer: o.layer } : {}),
    ...(plan.members ? { combo: { name: plan.comboName, combo: plan.combo } } : {}),
    ...(Object.keys(plan.pictures).length > 0 ? { pictures: plan.pictures } : {}),
  };
  const samples = sampleTimes(plan.timeline.frames, plan.stepped);
  const lights = o.lights ? [] : null;
  const cells = await renderAt(page, job, samples, lights);
  // A multiply or screen sheet also gets the image laid over the game with that blend: the play drawn over white (the
  // factor it multiplies the picture under it by) or over black (the colour it screens onto it). Both are exact:
  // multiplying is the same whatever is under it, and screening onto black leaves exactly what screens.
  const special = plan.blend === 'multiply' || plan.blend === 'screen' ? plan.blend : null;
  const over = special ? await renderAt(page, { ...job, background: special === 'multiply' ? [1, 1, 1] : [0, 0, 0] }, samples) : null;
  const renderMs = performance.now() - started;
  // Nothing may be cut off: a drawing that reaches the cell's edge fails the bake, with the margin that fits it.
  const touching = cells.map((px, i) => (rimOf(px, plan.cell) > RIM ? i : -1)).filter((i) => i >= 0);
  // Screen passes deliberately cover the viewport, including its outermost pixels.
  if (!plan.screen && touching.length > 0) {
    const details = {};
    const message = await clippedMessage(page, plan, job, samples, touching, o, details);
    throw Object.assign(new Error(message), details);
  }
  // A loop whose frames repeat inside it: recorded and noted (loopRepeat).
  const repeat = plan.cyclic ? loopRepeat(plan, cells) : null;
  // A changing light needs its own frame even when the sprite pixels stay still.
  const sampled = lights ? plan.timeline.frames.map((f, i) => ({ ...f, lights: lights[i] })) : plan.timeline.frames;
  const merged = dedupeFrames(sampled, over ? cells.map((px, i) => joined(px, over[i])) : cells);
  if (over) {
    merged.over = merged.pixels.map((px) => px.slice(px.length / 2));
    merged.pixels = merged.pixels.map((px) => px.slice(0, px.length / 2));
  }
  const frames = merged.frames;
  const sections = sectionsOf(frames, plan.timeline.sections);
  const lay = layout(frames.length, plan.cell, o.padding);
  if (lay.split) console.log(`  ${def.id}: ${frames.length} cells of ${plan.cell} px do not fit one ${4096} px page; split into ${lay.pages.length} pages (lower --fps or --cell for one page)`);
  // A multiply image is white where nothing is drawn (a factor of 1), a screen image black (nothing added), gutters too.
  const opaque = special ? { [special]: merged.over } : {};
  const names = frames.map((_, i) => `${def.id}/${String(i).padStart(4, '0')}`);

  // The image variants. Each gets its own pages and atlas so it loads with this.load.atlas on its own.
  const straight = merged.pixels.map(toStraight);
  const split = merged.pixels.map(toSplit);
  const variants = {
    premultiplied: merged.pixels,
    straight,
    normal: split.map((s) => s.normal),
    add: split.map((s) => s.add),
    ...opaque,
  };
  const files = [];
  const images = {};
  const sizes = {};
  for (const [variant, list] of Object.entries(variants)) {
    const pages = variant === special ? opaquePages(lay, list, plan.cell, special === 'multiply' ? 255 : 0) : composePages(lay, list, plan.cell);
    images[variant] = [];
    sizes[variant] = 0;
    pages.forEach((data, p) => {
      const suffix = lay.pages.length > 1 ? `.${p}` : '';
      const image = `${plan.name}.${variant}${suffix}.png`;
      const atlas = `${plan.name}.${variant}${suffix}.atlas.json`;
      const png = encodePng(lay.pages[p].width, lay.pages[p].height, data);
      writeFileSync(join(o.out, image), png);
      const onPage = frames.map((_, i) => ({ name: names[i], ...lay.place[i] })).filter((f) => f.page === p);
      writeFileSync(join(o.out, atlas), `${JSON.stringify(atlasJson({ image, width: lay.pages[p].width, height: lay.pages[p].height, cell: plan.cell, frames: onPage, pivot: pivotOf(plan) }), null, 2)}\n`);
      images[variant].push({ image, atlas, width: lay.pages[p].width, height: lay.pages[p].height, bytes: png.length });
      sizes[variant] += png.length;
      files.push(image, atlas);
    });
  }

  // How far the straight export is from the truth, over the three backgrounds, worst frame.
  const err = { dark: { mad: 0, max: 0, p99: 0 }, mid: { mad: 0, max: 0, p99: 0 }, light: { mad: 0, max: 0, p99: 0 } };
  for (const px of merged.pixels) {
    for (const [bg, s] of Object.entries(straightError(px))) {
      err[bg] = { mad: round(Math.max(err[bg].mad, s.mad), 3), max: Math.max(err[bg].max, s.max), p99: Math.max(err[bg].p99, s.p99) };
    }
  }

  // `t` is the effect's own age the frame draws: the sample's game time times the speed.
  const sheetFrames = frames.map((f, i) => ({
    name: names[i], page: lay.place[i].page, x: lay.place[i].x, y: lay.place[i].y, section: f.section,
    t: round(f.t * plan.speed), start: round(f.start), duration: round(f.duration), grid: f.grid, ...(f.held ? { held: f.held } : {}),
    ...(lights ? { lights: f.lights } : {}),
  }));
  const events = eventsOf(declared, fired, sheetFrames);
  addStandard(events, standard, sheetFrames);
  const sheet = {
    ...head,
    bakeable: true,
    fps: plan.fps,
    stepped: plan.stepped,
    frameCount: frames.length,
    length: round(plan.timeline.length),
    ...(plan.cyclic ? { stopAt: round(plan.timeline.stopAt), loop: { period: def.duration / plan.speed, resampled: plan.timeline.resampled, periodic: plan.loop.periodic, plan: plan.loop.reasons, ...(repeat ? { repeats: round(repeat.seconds) } : {}) } } : {}),
    cell: { width: plan.cell, height: plan.cell },
    padding: o.padding,
    columns: lay.cols,
    rows: lay.rows,
    pivot: pivotOf(plan),
    pixelsPerUnit: round(plan.unit),
    unitsPerCell: round(plan.cell / plan.unit),
    framing: {
      extent: def.extent, center: def.center ? [...def.center] : null, margin: o.margin,
      // The declared square as the style draws it (scaled, stretched, mirrored), in the game's units around the pivot.
      ...(plan.style ? { styled: { center: plan.framed.center.map((n) => round(n)), half: plan.framed.half.map((n) => round(n)) } } : {}),
    },
    // A sheet of only added light recommends the split: its "add" page holds it all, and an engine that divides colour
    // by alpha when it draws would draw nothing from the premultiplied image, whose alpha is 0 (Phaser 4.2.1 does).
    recommended: special ?? (plan.blend === 'add' ? 'split' : 'premultiplied'),
    images: {
      premultiplied: {
        pages: images.premultiplied, alpha: 'premultiplied', exact: true,
        blend: { src: 'ONE', dst: 'ONE_MINUS_SRC_ALPHA' },
        import: 'Use the bytes as they are: do not premultiply on import and do not let the engine fill or "fix" colour under transparent pixels (the glow lives there).',
      },
      straight: {
        pages: images.straight, alpha: 'straight', exact: false,
        blend: { src: 'SRC_ALPHA', dst: 'ONE_MINUS_SRC_ALPHA' },
        import: 'An ordinary straight-alpha PNG; any engine plays it.',
        error: err,
      },
      split: {
        alpha: 'straight', exact: true,
        normal: { pages: images.normal, blend: { src: 'SRC_ALPHA', dst: 'ONE_MINUS_SRC_ALPHA' } },
        add: { pages: images.add, blend: { src: 'ONE', dst: 'ONE' } },
        import: 'Two sprites at the same place, same frame: "normal" with normal alpha blending, then "add" (opaque, black means nothing) on top with an additive blend.',
      },
      ...(special === 'multiply' ? {
        multiply: {
          pages: images.multiply, alpha: 'opaque', exact: true, blend: { src: 'DST_COLOR', dst: 'ZERO' },
          import: 'The factor the effect multiplies the picture under it by: white is no change. Draw it with (DST_COLOR, ZERO), or a multiply blend whose source factor is DST_COLOR (the image is opaque, so Phaser\'s MULTIPLY gives the same). Use the bytes as they are.',
        },
      } : {}),
      ...(special === 'screen' ? {
        screen: {
          pages: images.screen, alpha: 'opaque', exact: true, blend: { src: 'ONE', dst: 'ONE_MINUS_SRC_COLOR' },
          import: 'The colour the effect screens onto the picture under it: black is no change. Draw it with (ONE, ONE_MINUS_SRC_COLOR) (Phaser\'s SCREEN). Use the bytes as they are.',
        },
      } : {}),
    },
    sections,
    frames: sheetFrames,
    events,
    omitted: o.layer === undefined ? omittedOf(plan, o.lights) : [],
    notes: [
      ...plan.notes,
      ...(repeat ? [repeatNote(repeat)] : []),
      ...(merged.merged > 0 ? [`${merged.merged} frame(s) identical to the one before were merged into longer holds`] : []),
    ],
  };
  writeFileSync(join(o.out, `${plan.name}.json`), `${JSON.stringify(sheet, null, 2)}\n`);
  files.unshift(`${plan.name}.json`);
  // The unrounded sample times: the JSON keeps 6 decimals, but a sample can sit exactly on a simulation step (a 30 fps
  // mid-frame is a whole 60 Hz step), where the rounded time lands on the other side of the step.
  const exact = frames.map((f) => ({ t: f.t, start: f.start, end: f.start + f.duration }));
  return { plan, sheet, files, sizes, ms: performance.now() - started, renderMs, merged: merged.merged, declared, fired, firedByStop, exact, job };
}

/**
 * The shortest shift, in frames, by which a loop's frames repeat inside it: the smallest s, a whole part of the count,
 * with every frame the same bytes as the one s later. Null when they repeat only with the whole loop (or there is
 * one frame).
 */
export function repeatWithin(cells) {
  const n = cells.length;
  const same = (a, b) => {
    if (a.length !== b.length) return false;
    for (let i = 0; i < a.length; i += 1) if (a[i] !== b[i]) return false;
    return true;
  };
  for (let s = 1; s < n; s += 1) {
    if (n % s !== 0) continue;
    let all = true;
    for (let i = 0; i + s < n && all; i += 1) all = same(cells[i], cells[i + s]);
    if (all) return s;
  }
  return null;
}

/**
 * Whether a looping sheet's loop repeats inside itself, from its drawn cells (one per planned frame): { frames, count,
 * seconds, runs }, or null. It does when every layer it draws repeats sooner than the effect's period in the player's
 * seamless mode, which draws each particle stream's generations alike, so the stream repeats with its longest life
 * (core/layers.ts): weather.rain in a pixel theme draws only its near drops (life 0.5 s), so its 1 s loop is two
 * identical halves.
 */
function loopRepeat(plan, cells) {
  const at = plan.timeline.frames.map((f, i) => (f.section === 'loop' ? i : -1)).filter((i) => i >= 0);
  const shift = repeatWithin(at.map((i) => cells[i]));
  if (shift === null) return null;
  const period = plan.def.duration / plan.speed;
  return { frames: shift, count: at.length, seconds: (period * shift) / at.length, runs: at.length / shift };
}

/** The note for a loop that repeats inside itself. */
export const repeatNote = (r) => `the loop's ${r.count} frames are ${r.runs} identical runs of ${r.frames} (${round(r.seconds, 4)} s each, loop.repeats): every layer drawn repeats that soon in the player's seamless mode, which sheets of loops are drawn in, where each particle stream repeats with its longest life. Live, the effect does not repeat. Playing only the first run of the loop looks the same.`;

/** Two cells of one frame as one buffer, so frames are merged only when both are the same. */
function joined(a, b) {
  const out = new Uint8Array(a.length + b.length);
  out.set(a, 0);
  out.set(b, a.length);
  return out;
}

/** Pages of an opaque image: every pixel `fill` (255 white, 0 black) at alpha 255, the cells laid on it. */
function opaquePages(lay, cells, cell, fill) {
  return lay.pages.map((pg, p) => {
    const out = new Uint8Array(pg.width * pg.height * 4);
    for (let i = 0; i < out.length; i += 4) { out[i] = fill; out[i + 1] = fill; out[i + 2] = fill; out[i + 3] = 255; }
    lay.place.forEach((at, i) => {
      if (at.page !== p) return;
      for (let y = 0; y < cell; y += 1) out.set(cells[i].subarray(y * cell * 4, (y + 1) * cell * 4), ((at.y + y) * pg.width + at.x) * 4);
    });
    return out;
  });
}

function pivotOf(plan) {
  return { x: plan.pivot.x, y: plan.pivot.y, u: round(plan.pivot.x / plan.cell), v: round(plan.pivot.y / plan.cell) };
}

/** Draw each sample (game time) in a bake-stage session for `job`. Returns premultiplied RGBA cells, top row first. */
async function renderAt(page, job, samples, lights = null) {
  if (lights) job = { ...job, lights: true };
  const real = await page.evaluate((j) => window.__bake.open(j), { ...job, stepped: true });
  const smooth = samples.some((x) => x.smooth) ? await page.evaluate((j) => window.__bake.open(j), { ...job, stepped: false }) : null;
  const cells = [];
  try {
    for (const { smooth: off, raw } of samples) {
      const session = off ? smooth : real;
      const result = await page.evaluate(([s, t, lit]) => lit ? window.__bake.frameWithLights(s, t) : window.__bake.frame(s, t), [session, raw, !!lights]);
      if (lights) lights.push(result.lights);
      cells.push(new Uint8Array(Buffer.from(lights ? result.pixels : result, 'base64')));
    }
  } finally {
    await page.evaluate((s) => window.__bake.close(s), real);
    if (smooth !== null) await page.evaluate((s) => window.__bake.close(s), smooth);
  }
  return cells;
}

/** The brightest value (any channel) on a cell's 2-pixel border: the rule of the not-clipped check in tools/lib/sheet.mjs. */
function rimOf(px, cell) {
  let here = 0;
  for (let y = 0; y < cell; y += 1) {
    for (let x = 0; x < cell; x += 1) {
      if (x > 1 && y > 1 && x < cell - 2 && y < cell - 2) continue;
      const o = (y * cell + x) * 4;
      here = Math.max(here, px[o], px[o + 1], px[o + 2], px[o + 3]);
    }
  }
  return here;
}

/**
 * Why a bake is refused for clipping, with the --margin that fits: every frame is drawn again in a canvas three cells
 * wide around the same pivot (not only those touching the edge: a drawing can be wholly outside the cell in a frame),
 * and how far the drawing reaches from the cell's centre is measured.
 */
async function clippedMessage(page, plan, job, samples, touching, o, details) {
  const { def, cell } = plan;
  const size = Math.min(4096, cell * 3);
  const off = Math.floor((size - cell) / 2);
  const wide = await renderAt(page, { ...job, size, originX: job.originX + off, originY: job.originY + off }, samples);
  let x0 = Infinity; let y0 = Infinity; let x1 = -Infinity; let y1 = -Infinity;
  for (const px of wide) {
    for (let y = 0; y < size; y += 1) {
      for (let x = 0; x < size; x += 1) {
        const p = (y * size + x) * 4;
        if (Math.max(px[p], px[p + 1], px[p + 2], px[p + 3]) <= RIM) continue;
        if (x < x0) x0 = x;
        if (x > x1) x1 = x;
        if (y < y0) y0 = y;
        if (y > y1) y1 = y;
      }
    }
  }
  const mid = off + cell / 2;
  const reach = Math.max(mid - x0, x1 + 1 - mid, mid - y0, y1 + 1 - mid);
  const beyond = x0 <= 0 || y0 <= 0 || x1 >= size - 1 || y1 >= size - 1;
  // A larger margin keeps the cell and draws the effect smaller in it by (1 + margin) / (1 + new margin). Keep the
  // drawing 2 pixels inside the border rule, plus 2 for the pivot's rounding, and round up to a twentieth.
  const margin = round(Math.max(o.margin + 0.05, Math.ceil(((1 + o.margin) * reach / (cell / 2 - 4) - 1) * 20) / 20), 2);
  details.margin = margin;
  // What can carry an effect past the square it declares.
  const causes = [];
  if (plan.members) {
    return `the drawing reaches the edge of the ${cell} px cell in ${touching.length} of ${samples.length} frames, so the sheet would be clipped; nothing was written. Bake again with --margin ${margin}${beyond ? ' or more' : ''}: at --margin ${o.margin} it reaches ${(reach / (cell / 2)).toFixed(2)} times the cell's half-width. The cell holds the declared square of each of the combo's effects (${plan.members.map((m) => `${m.def.id} extent ${m.def.extent}`).join(', ')}) as its style draws it.`;
  }
  const given = Object.assign({}, ...plan.variants, plan.style ?? {});
  for (const key of ['lift', 'jitter', 'wind', 'gravity', 'particleSize', 'theme', 'pixel', 'outline']) {
    if (given[key] !== undefined) causes.push(`style.${key}${plan.style?.[key] === undefined ? ` (variant ${variantNamesOf(plan.style).join(', ')})` : ''}`);
  }
  for (const [name, part] of Object.entries(plan.st.parts ?? {})) if ((part.size ?? 1) > 1) causes.push(`style.parts.${name}.size`);
  if (plan.st.floor) causes.push('style.floor (particles bounce and slide along it)');
  for (const [name, spec] of Object.entries(def.params)) if (plan.play.params[name] !== spec.default) causes.push(`parameter ${name}=${plan.play.params[name]}`);
  if (plan.play.intensity > 1) causes.push(`intensity ${plan.play.intensity}`);
  const why = causes.length > 0
    ? ` ${causes.join(', ')} can carry it past the square it declares (extent ${def.extent}${def.extentMax ? `, ${def.extentMax} at its largest parameters` : ''}).`
    : ` It draws past the square it declares (extent ${def.extent}${def.center ? ` around [${def.center.join(', ')}]` : ''}); that is the effect's to fix, a margin works around it.`;
  const first = plan.timeline.frames[touching[0]];
  return `the drawing reaches the edge of the ${cell} px cell in ${touching.length} of ${samples.length} frames (first at ${first.start.toFixed(3)} s), so the sheet would be clipped; nothing was written. `
    + `Bake again with --margin ${margin}${beyond ? ' or more (it reaches past the measuring canvas too)' : ''}: at --margin ${o.margin} it reaches ${(reach / (cell / 2)).toFixed(2)} times the cell's half-width from the cell's centre.${why}`;
}

/** Events with their sheet time and the frame on screen at that time. Fired values carry the theme's pitch and the intensity. */
export function sheetTimelineEvents(plan, o) {
  const { declared, fired, standard } = sheetEvents(plan, o);
  const events = eventsOf(declared, fired, plan.timeline.frames);
  addStandard(events, standard, plan.timeline.frames);
  return events;
}

function eventsOf(declared, fired, frames) {
  return fired.map((e) => {
    const time = declaredTime(declared, e);
    const frame = frameAt(frames, time);
    return { ...e, time: round(time), frame, section: frames[frame].section };
  });
}

function addStandard(events, standard, frames) {
  if (!standard.length) return;
  for (const e of standard) {
    const frame = frames ? frameAt(frames, e.time) : null;
    events.push({ ...e, time: round(e.time), ...(frames ? { frame, section: frames[frame].section } : {}) });
  }
  events.sort((a, b) => a.time - b.time);
}

/** The declared time of a fired event (fired times are late by up to one update step). */
function declaredTime(declared, e) {
  const d = declared.find((x) => x.type === e.type && (x.name ?? '') === (e.name ?? '') && e.time >= x.time - 1e-6 && e.time <= x.time + EVENT_STEP + 1e-6);
  return d ? d.time : e.time;
}

/**
 * What the cell leaves out, at the game's times (the effect's own, divided by the style's speed).
 * With a style, a layer whose part it switches off is not listed (the live play does not draw it either), a light
 * carries `gain`: what the style multiplies its brightness by (light, opacity and its part's opacity), and a screen
 * layer carries `opacity` (opacity, its part's opacity and, for a flash, Styling.flash); one the style turns to 0 is
 * not listed. In reduced motion the player draws no flash and no scene warp, so neither is listed.
 */
function omittedOf(plan, lights) {
  const styled = (plan.style !== null && plan.style !== undefined) || plan.members !== undefined;
  const members = plan.members ?? [{ def: plan.def, record: plan.record, names: plan.names, st: plan.st, speed: plan.speed, start: 0 }];
  const out = [];
  for (const m of members) out.push(...omittedOfOne(m, plan.members ? m.def.id : null, styled, lights));
  return plan.members ? out.sort((a, b) => a.at - b.at) : out;
}

/** What one effect's cell cannot hold, at its start (`m.start`) in the sheet's time; `effect` names it in a combo. */
function omittedOfOne(m, effect, style, lights) {
  const { record, names, st, speed, start } = m;
  const tag = effect ? { effect } : {};
  const out = [];
  record.forEach((r, i) => {
    const name = names[i];
    const part = style && st.parts && name !== undefined && Object.hasOwn(st.parts, name) ? st.parts[name] : undefined;
    if (part?.off) return;
    if (st.reduced && r.kind === 'post' && (r.flash === true || r.warp)) return;
    if (r.kind === 'post' && !r.warp) {
      const opacity = st.opacity * (part?.opacity ?? 1) * (r.flash === true ? st.flash : 1);
      if (style && opacity <= 0) return;
      out.push({ ...tag, kind: 'screen', shape: r.shape, when: r.when, at: round(start + r.at / speed), duration: round(r.dur / speed), flash: r.flash === true, color: r.color, ...(style ? { opacity: round(opacity, 4) } : {}),
        why: 'A whole-screen layer (tint, flash or wipe) cannot live in a cell. Draw it over the game screen yourself at this time if you want it.' });
    } else if (r.kind === 'post' && r.warp) {
      out.push({ ...tag, kind: 'warp', shape: r.shape, when: r.when, at: round(start + r.at / speed), duration: round(r.dur / speed), why: 'A scene warp needs the game\'s rendered scene; the sheet holds its declared fallback shape instead.' });
    } else if (r.kind === 'light') {
      const gain = st.light * st.opacity * (part?.opacity ?? 1);
      if (style && gain <= 0) return;
      out.push({ ...tag, kind: 'light', when: r.when, at: round(start + r.at / speed), duration: round(r.dur / speed), color: r.color, radius: r.radius, ...(style ? { gain: round(gain, 4) } : {}),
        why: lights ? 'The PNGs contain no dynamic lighting. Use frames[].lights to light the scene.'
          : 'The canvas host draws no lights. A game with dynamic lights can add one here.' });
    }
  });
  return out;
}

/** Bake a list of effect ids with one browser. Returns one result (or error) per id. */
export async function bakeMany(ids, o, { page: given } = {}) {
  const defs = [];
  // A combo is baked as one sheet, in place of effect ids.
  if (o.combo) defs.push(await loadCombo(o.combo));
  else for (const id of ids) defs.push(await loadDef(id));
  const bundled = o.combo ? [...defs[0].defs.keys()] : ids;
  let page = given;
  let close = null;
  if (!page) {
    const script = await bundle('tools/stage/bake-stage.ts', { only: bundled.map(fileOfEffect) });
    const opened = await openPage({ script, software: o.software });
    page = opened.page;
    close = opened.close;
  }
  const results = [];
  try {
    for (const def of defs) {
      try {
        results.push({ id: def.id ?? def.name, ...(await bakeOne(page, def, o)) });
      } catch (error) {
        results.push({ id: def.id ?? def.name, error: error instanceof Error ? error.message : String(error) });
      }
    }
  } finally {
    if (close) await close();
  }
  return results;
}

export function describeResult(r, o) {
  if (r.error) return `${r.id}: FAILED: ${r.error}`;
  const s = r.sheet;
  if (!s.bakeable) return `${r.id} [${s.look.theme}]: not bakeable as a sprite: ${s.reason}`;
  const kb = (n) => `${(n / 1024).toFixed(0)} KB`;
  const pages = s.images.premultiplied.pages;
  const secs = Object.entries(s.sections).map(([k, v]) => `${k} ${v.count}`).join(', ');
  return [
    `${r.id} [${s.look.theme}${s.look.element ? `+${s.look.element}` : ''}${s.style ? ` ${r.plan.name.split('.').pop()} ${JSON.stringify(s.style)}` : ''}]: ${s.frameCount} frames (${secs}) at ${s.fps} fps${s.stepped ? ' (stepped theme)' : ''}, ${s.columns}x${s.rows} cells of ${s.cell.width} px, ${pages.length} page(s) ${pages.map((p) => `${p.width}x${p.height}`).join(', ')}`,
    `  pivot (${s.pivot.x}, ${s.pivot.y}) px = (${s.pivot.u}, ${s.pivot.v}); ${s.pixelsPerUnit.toFixed(2)} px per unit; ${s.events.length} event(s); baked in ${(r.ms / 1000).toFixed(2)} s`,
    `  files: premultiplied ${kb(r.sizes.premultiplied)}, straight ${kb(r.sizes.straight)}, normal ${kb(r.sizes.normal)} + add ${kb(r.sizes.add)}${r.sizes.multiply ? `, multiply ${kb(r.sizes.multiply)}` : ''}${r.sizes.screen ? `, screen ${kb(r.sizes.screen)}` : ''} in ${relative(ROOT, o.out).replaceAll('\\', '/') || '.'}/${r.plan.name}...`,
    `  straight-alpha error (worst frame, mean/largest levels): dark ${s.images.straight.error.dark.mad}/${s.images.straight.error.dark.max}, mid ${s.images.straight.error.mid.mad}/${s.images.straight.error.mid.max}, light ${s.images.straight.error.light.mad}/${s.images.straight.error.light.max}`,
    ...s.notes.map((n) => `  note: ${n}`),
    ...s.omitted.map((m) => `  omitted: ${m.kind}${m.shape ? ` ${m.shape}` : ''} at ${m.when === 'stop' ? 'stop+' : ''}${m.at}s for ${m.duration}s`),
  ].join('\n');
}

if (import.meta.filename === process.argv[1]) main();

async function main() {
  // parseArgs otherwise consumes the next effect id as a flag's value.
  const argv = process.argv.slice(2);
  const SWITCHES = ['--lights', '--standard-events', '--portable'];
  const args = parseArgs(argv.filter((a) => !SWITCHES.includes(a)));
  args.lights = argv.includes('--lights');
  args.portable = argv.includes('--portable');
  if (argv.includes('--standard-events')) args['standard-events'] = true;
  let o;
  try {
    o = optionsFrom(args);
  } catch (error) {
    console.error(error instanceof Error ? error.message : String(error));
    process.exit(2);
  }
  const ids = args.all ? effectFiles().map(idOfFile) : args._;
  if (o.combo && ids.length > 0) {
    console.error('Give effect ids or --combo, not both: a combo names its effects in its steps.');
    process.exit(2);
  }
  if (ids.length === 0 && !o.combo) {
    console.error('Usage: node tools/bake.mjs <effect id>... | --all | --combo json | --combo-file path [--name n] [--theme neon] [--element fire] [--fps 30] [--cell 128] [--seed 1] [--intensity 1] [--params a=1,b=2] [--style json | --style-file path] [--variant name[,name]] [--picture kind=file.png] [--unit n] [--portable | --layer index] [--lights] [--out dir] [--software] [--standard-events]');
    process.exit(2);
  }
  for (const id of ids) {
    if (!existsSync(join(ROOT, fileOfEffect(id)))) {
      console.error(`No file ${fileOfEffect(id)} for effect "${id}".`);
      process.exit(2);
    }
  }
  if (o.portable) {
    const { exportMany } = await import('./lib/portable-effect.mjs');
    await exportMany(ids, o);
    process.exit(process.exitCode ?? 0);
  }
  const t0 = performance.now();
  const results = await bakeMany(ids, o);
  for (const r of results) console.log(describeResult(r, o));
  const failed = results.filter((r) => r.error);
  console.log(`${results.length - failed.length} of ${results.length} baked in ${((performance.now() - t0) / 1000).toFixed(1)} s into ${o.out}`);
  process.exit(failed.length > 0 ? 1 : 0);
}
