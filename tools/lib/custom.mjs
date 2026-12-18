// Gate checks for full customisability (docs/AUTHORING.md, "Every effect is fully customisable"): every drawn layer is a
// named part, an effect declares enough parameters, and the options every effect takes (Styling in core/types.ts:
// colours, parts, opacity, scale, speed) are not defeated by the effect file. Measured on frame data in Node; the
// recolour of the drawn picture itself is measured in the browser (tools/stage/stage.ts recolour, check recolour-seen).
import { invertMaterial, MATERIALS } from '../../core/materials.ts';
import { lchOf } from '../../core/style.ts';
import { cinematic } from '../../themes/cinematic.ts';
import { describeEffect, PICTURE_MARK } from '../../core/index.ts';
import { Builder } from '../../core/layers.ts';
import { resolveLook, resolveParams } from '../../core/player.ts';
import { THEMES } from '../../themes/index.ts';
import { PUSH, TAKES, WIDE_LEVEL, forcesWide } from './wide.mjs';

import { fieldColour, fieldPoints, fieldWeight } from './field.mjs';
import { meshWeight, meshBoxes } from './mesh.mjs';
const MARK = 20;
const VERT = 12;

/** A part name: a short camelCase word, as a game would type it in `parts: { sparks: { off: true } }`. */
export const PART_NAME = /^[a-z][a-zA-Z0-9]{1,23}$/;

/**
 * Limits. `params` and `screenParams` come from the rule (six; four for a whole-screen effect). `recolour` is the
 * share of what is drawn (area x alpha) that must change colour between two recolours: smoke in `dark` and outlines in
 * `ink` legitimately stay, so most, not all. `scale` is how far from exactly twice the reach a scale of 2 may land.
 */
export const CUSTOM = { params: 6, screenParams: 4, recolour: 0.5, scale: 0.05 };

/** The two colours a game might pick, far apart in hue: if the effect follows them, its colours change. */
export const RECOLOURS = ['#00ff66', '#ff00aa'];

/** Everything a frame draws, as one number: particles and shapes by area x alpha, ribbons and screen layers by alpha. */
function drawn(frame) {
  let sum = 0;
  const m = frame.marks;
  for (let i = 0; i < frame.markCount; i += 1) {
    const o = i * MARK;
    sum += Math.hypot(m[o + 4], m[o + 5], m[o + 6]) * Math.hypot(m[o + 8], m[o + 9], m[o + 10]) * 4 * m[o + 15];
  }
  for (let i = 0; i < frame.vertCount; i += 1) sum += frame.verts[i * VERT + 11];
  for (const item of frame.items) {
    if (item.kind === 'shape') sum += item.screen ? item.t[3] : Math.hypot(...item.u) * Math.hypot(...item.v) * 4 * item.t[3];
    else if (item.kind === 'mesh') sum += meshWeight(item);
    else if (item.kind === 'field') sum += fieldWeight(item);
    else if (item.kind === 'text') sum += Math.hypot(...item.u) * Math.hypot(...item.v) * 4 * item.rgba[3];
  }
  return Number.isFinite(sum) ? sum : Infinity;
}

/** What a frame draws and in which colour, item by item in order: [weight, r, g, b] (several colours for a shape). */
export function colours(frame) {
  const out = [];
  const m = frame.marks;
  for (let i = 0; i < frame.markCount; i += 1) {
    const o = i * MARK;
    const w = Math.hypot(m[o + 4], m[o + 5], m[o + 6]) * Math.hypot(m[o + 8], m[o + 9], m[o + 10]) * 4 * m[o + 15];
    out.push([w, [m[o + 12], m[o + 13], m[o + 14]]]);
  }
  const v = frame.verts;
  for (let i = 0; i < frame.vertCount; i += 1) out.push([v[i * VERT + 11], [v[i * VERT + 8], v[i * VERT + 9], v[i * VERT + 10]]]);
  for (const item of frame.items) {
    if (item.kind === 'shape') {
      const w = item.screen ? item.t[3] : Math.hypot(...item.u) * Math.hypot(...item.v) * 4 * item.t[3];
      out.push([w, [item.c[0], item.c[1], item.c[2]], [item.c[4], item.c[5], item.c[6]], [item.c[8], item.c[9], item.c[10]]]);
    } else if (item.kind === 'mesh') out.push([meshWeight(item), ...item.colors]);
    else if (item.kind === 'field') out.push(fieldColour(item));
    else if (item.kind === 'text') out.push([Math.hypot(...item.u) * Math.hypot(...item.v) * 4 * item.rgba[3], item.rgba.slice(0, 3)]);
  }
  return out;
}

/** Widest reach along x and along y from `c`, into `axes`: particle and vertex centres, and shapes and text by their quads. */
function along(frame, c, axes) {
  const m = frame.marks;
  for (let i = 0; i < frame.markCount; i += 1) {
    if (m[i * MARK + 15] <= 0.004) continue;
    axes[0] = Math.max(axes[0], Math.abs(m[i * MARK] - c[0]));
    axes[1] = Math.max(axes[1], Math.abs(m[i * MARK + 1] - c[1]));
  }
  const v = frame.verts;
  for (let i = 0; i < frame.vertCount; i += 1) {
    if (v[i * VERT + 11] <= 0.004) continue;
    axes[0] = Math.max(axes[0], Math.abs(v[i * VERT] - c[0]));
    axes[1] = Math.max(axes[1], Math.abs(v[i * VERT + 1] - c[1]));
  }
  for (const item of frame.items) {
    if (item.kind === 'mesh' && item.alpha > 0.004) for (const b of meshBoxes(item)) {
      axes[0] = Math.max(axes[0], Math.abs(b.x - c[0]) + b.w);
      axes[1] = Math.max(axes[1], Math.abs(b.y - c[1]) + b.h);
    }
    if (item.kind === 'field') for (const p of fieldPoints(item).points) {
      if (p.alpha <= 0.004) continue;
      axes[0] = Math.max(axes[0], Math.abs(p.x - c[0]));
      axes[1] = Math.max(axes[1], Math.abs(p.y - c[1]));
    }
    const alpha = item.kind === 'shape' ? (item.screen ? 0 : item.t[3]) : item.kind === 'text' ? item.rgba[3] : 0;
    if (alpha <= 0.004) continue;
    axes[0] = Math.max(axes[0], Math.abs(item.pos[0] - c[0]) + Math.abs(item.u[0]) + Math.abs(item.v[0]));
    axes[1] = Math.max(axes[1], Math.abs(item.pos[1] - c[1]) + Math.abs(item.u[1]) + Math.abs(item.v[1]));
  }
}

export const apart = (a, b) => Math.max(Math.abs(a[0] - b[0]), Math.abs(a[1] - b[1]), Math.abs(a[2] - b[2]));

/** The order is semantic, not a test for orange. Check the roles the layer actually supplied, not the
 * names of its parts. Matter shaders take highlight first even for laws whose axis starts dense. */
export function materialOrder(def, looks, add) {
  const problems = new Set();
  const names = new Set();
  const cases = [...looks, ...looks.filter(l => l.theme === looks[0].theme).map(l => ({ ...l, theme: cinematic }))];
  for (const { theme, element } of cases) for (const backdrop of ['dark', 'light']) for (const reduced of [false, true]) {
    const { layers } = describeEffect(def, theme, { element, backdrop, reduced });
    for (const { material, materialRoles: roles, materialColors: colors, kind, name } of layers) {
      if (!material) continue;
      const law = MATERIALS[material];
      names.add(`${name} (${material})`);
      const reverse = kind === 'shape' && law.bright === 'end';
      const order = reverse ? [...law.order].reverse() : law.order;
      const index = roles.map(role => order.indexOf(role));
      const look = resolveLook(theme, element, backdrop);
      const pale = (reverse || law.bright === 'start') !== invertMaterial(look, material);
      const missingCore = kind === 'shape' && law.bright === 'start' && roles.length > 1 && roles[0] !== order[0];
      const wrong = missingCore || !roles.length || index.some((rank, i) => rank < 0 || (i > 0 && (rank < index[i - 1] ||
        (lchOf(colors[i])[0] - lchOf(colors[i - 1])[0]) * (pale ? 1 : -1) > 0.001)));
      if (wrong) problems.add(`${name} (${material}) in ${theme.id}${element ? '+' + element.id : ''} on ${backdrop}: ${roles.join(' > ') || 'not role paint'}; expected ${order.join(' > ')}`);
    }
  }
  if (names.size) add('material-order', !problems.size, problems.size ? [...problems].slice(0, 3).join('; ')
    : `material colours in order on dark and light: ${[...names].join(', ')}`, 'warn');
}

/**
 * parts-named and params-enough: what the definition and its builds declare. Returns the part names, and for each the
 * first look it is drawn in, so style-kept can switch it off where it exists.
 */
export function declared(def, looks, add, numbers) {
  let materials = false;
  const unnamed = [];
  const malformed = new Set();
  const where = new Map();
  let most = 0;
  for (const look of looks) {
    for (const reduced of [false, true]) {
      const summary = describeEffect(def, look.theme, { element: look.element, reduced });
      most = Math.max(most, summary.layers.length);
      summary.layers.forEach((layer, i) => {
        if (layer.material) materials = true;
        if (typeof layer.name !== 'string') unnamed.push(`${layer.kind} #${i + 1}${reduced ? ' (reduced)' : ''} in ${look.name}`);
        else if (!PART_NAME.test(layer.name)) malformed.add(layer.name);
        else if (!where.has(layer.name)) where.set(layer.name, { theme: look.theme, element: look.element, reduced });
      });
    }
  }
  if (materials) materialOrder(def, looks, add);
  const names = [...where.keys()].sort();
  numbers.parts = names;
  const problems = [];
  if (unnamed.length > 0) problems.push(`${unnamed.length} drawn layer(s) have no name: ${[...new Set(unnamed)].slice(0, 6).join(', ')}`);
  if (malformed.size > 0) problems.push(`not a part name (a camelCase word of 2 to 24 letters and digits): ${[...malformed].slice(0, 4).map((n) => JSON.stringify(n)).join(', ')}`);
  if (most >= 3 && names.length < 2) problems.push(`${most} drawn layers share ${names.length === 1 ? `the one name "${names[0]}"` : 'no name'}: name each main part on its own`);
  add('parts-named', problems.length === 0, problems.length === 0 ? `parts: ${names.join(', ') || 'none drawn'}` : `${problems.join('; ')}. Give every fx.sprites, fx.ribbon, fx.trail, fx.mesh, fx.shape, fx.post, fx.text, fx.light and fx.sim a name, so a game can recolour, resize, fade or switch off that part`);

  const count = Object.keys(def.params).length;
  const screen = describeEffect(def, looks[0].theme).kinds.every((k) => k === 'post');
  const need = screen ? CUSTOM.screenParams : CUSTOM.params;
  add('params-enough', count >= need, count >= need ? `${count} parameters (at least ${need})` : `${count} parameter(s)${count > 0 ? ` (${Object.keys(def.params).join(', ')})` : ''}; a${screen ? ' whole-screen' : 'n'} effect declares at least ${need}: expose how many, how big, how fast, how long and the shape character of each main part`);
  return where;
}

/**
 * style-kept: a play's style (Styling) is not defeated. Two recolours change the colour of most of what is drawn;
 * switching off each part draws less, and every part off draws nothing; opacity 0 draws nothing; scale 2 doubles the
 * reach; speed 2 ends in half the time. `h` holds behave.mjs's stage, seek, measure, span and sample times.
 */
export function styleKept(def, where, h, add, numbers) {
  const problems = [];
  const center = def.center ?? [0, 0];
  // With lights on, so a part that is only a light is drawn, and can be seen to go when switched off.
  const run = (o) => {
    const s = h.stage(def, { ...o, lights: true });
    let sum = 0;
    let reach = 0;
    let lights = 0;
    const axes = [0, 0];
    const k = o.style?.scale ?? 1;
    const [sx, sy] = o.style?.stretch ?? [1, 1];
    const c = [center[0] * k * sx, center[1] * k * sy];
    for (const t of h.times) {
      const frame = h.seek(s, def, t);
      sum += drawn(frame);
      lights += frame.lights.length;
      reach = Math.max(reach, h.measure(frame, c).reach);
      along(frame, c, axes);
    }
    return { sum, reach, lights, axes };
  };
  const look = (w) => ({ theme: w.theme, element: w.element, reduced: w.reduced });
  const plain = run({});

  // Recolour, in neon and in a flat theme: the same particles in two colours, compared one by one.
  const shares = [];
  for (const theme of [THEMES.find((t) => t.id === 'neon'), THEMES.find((t) => t.id === 'toon')].filter(Boolean)) {
    const a = h.stage(def, { theme, style: { colors: RECOLOURS[0] } });
    const b = h.stage(def, { theme, style: { colors: RECOLOURS[1] } });
    let all = 0;
    let changed = 0;
    for (const t of h.times) {
      const ca = colours(h.seek(a, def, t));
      const cb = colours(h.seek(b, def, t));
      for (let i = 0; i < Math.min(ca.length, cb.length); i += 1) {
        const [w, ...rgbA] = ca[i];
        const rgbB = cb[i].slice(1);
        all += w;
        if (rgbA.some((c, j) => apart(c, rgbB[j] ?? c) > 0.1)) changed += w;
      }
    }
    shares.push({ theme: theme.id, share: all > 0 ? changed / all : 1 });
  }
  const recolour = Math.min(...shares.map((s) => s.share));
  numbers.recolourShare = Number(recolour.toFixed(3));
  const stops = stopsKept(def, h, numbers);
  if (stops) problems.push(stops);
  if (recolour < CUSTOM.recolour) problems.push(`recoloured ${RECOLOURS.join(' and then ')}, only ${shares.map((s) => `${(s.share * 100).toFixed(0)}% in ${s.theme}`).join(', ')} of what it draws changes colour (needs ${CUSTOM.recolour * 100}%): paint the body with roles (primary, secondary, accent, core), not light, dark, ink or fixed colours`);

  // Parts: each off draws less where it is drawn; all off draws nothing. (A part at density 0 is not tested: the core
  // keeps at least one particle per layer at any density above nothing, core/layers.ts spritesLayer.)
  const names = [...where.keys()];
  for (const name of names) {
    const w = where.get(name);
    try {
      const base = run(look(w));
      const without = run({ ...look(w), style: { parts: { [name]: { off: true } } } });
      if (!(without.sum < base.sum - 1e-9 || without.lights < base.lights)) problems.push(`switching off the part "${name}" draws no less`);
    } catch (error) {
      problems.push(`switching off the part "${name}" throws: ${error instanceof Error ? error.message : String(error)}`);
    }
  }
  if (names.length > 0) {
    const off = Object.fromEntries(names.map((n) => [n, { off: true }]));
    const left = [];
    for (const w of new Map([...where.values()].map((v) => [`${v.theme.id}/${v.element?.id ?? ''}/${v.reduced}`, v])).values()) {
      try {
        const r = run({ ...look(w), style: { parts: off } });
        if (r.sum > 1e-9 || r.lights > 0) left.push(`${w.theme.id}${w.element ? `+${w.element.id}` : ''}${w.reduced ? ' reduced' : ''}`);
      } catch (error) {
        problems.push(`switching off every part throws: ${error instanceof Error ? error.message : String(error)}`);
      }
    }
    if (left.length > 0) problems.push(`with every named part off it still draws (${left.join(', ')}): some layer is unnamed or ignores its part`);
  }

  // Opacity, scale and speed.
  const clear = run({ style: { opacity: 0 } });
  if (clear.sum > 1e-9 || clear.lights > 0) problems.push(`at opacity 0 it still draws${clear.sum > 1e-9 ? '' : ' a light'}`);
  if (plain.reach > 1e-3) {
    const big = run({ style: { scale: 2 } });
    const ratio = big.reach / plain.reach;
    numbers.scaleRatio = Number(ratio.toFixed(3));
    if (!(Math.abs(ratio - 2) <= 2 * CUSTOM.scale)) problems.push(`at scale 2 it reaches ${ratio.toFixed(2)} times as far, not twice`);
    // stretch [2, 1]: twice as wide, as tall as before. An axis it hardly uses is not judged.
    const wide = run({ style: { stretch: [2, 1] } });
    const [px, py] = plain.axes;
    const [wx, wy] = wide.axes;
    const most = Math.max(px, py);
    if (px > most * 0.2 && !(Math.abs(wx / px - 2) <= 2 * CUSTOM.scale)) problems.push(`stretched [2, 1] it is ${(wx / px).toFixed(2)} times as wide, not twice`);
    if (py > most * 0.2 && !(Math.abs(wy / py - 1) <= CUSTOM.scale)) problems.push(`stretched [2, 1] it is ${(wy / py).toFixed(2)} times as tall, not the same`);
  }
  {
    const s = h.stage(def, { style: { speed: 2 }, lights: true });
    const { stopAt } = h.span(def);
    let end;
    if (Number.isFinite(stopAt)) {
      s.vfx.setTime(stopAt / 2);
      s.handle.stop();
      end = stopAt / 2 + (def.release ?? 0.3) / 2 + 0.02;
    } else end = def.duration / 2 + 0.02;
    s.vfx.setTime(end);
    // The frame, not vfx.active: a play is only removed from the active list by update(), not by setTime().
    const f = s.vfx.frame();
    if (f.markCount + f.vertCount + f.items.length + f.lights.length > 0) problems.push(`at speed 2 it is still playing at ${end.toFixed(2)}s, just after half its ${Number.isFinite(stopAt) ? 'release' : 'duration'}`);
  }

  // particleSize 2: every particle twice as wide, none of them moved. The width, because a streak's length also
  // follows its speed.
  let grains = 0;
  {
    const a = h.stage(def, {});
    const b = h.stage(def, { style: { particleSize: 2 } });
    let wa = 0;
    let wb = 0;
    let moved = 0;
    let recount = false;
    for (const t of h.times) {
      const fa = h.seek(a, def, t);
      const fb = h.seek(b, def, t);
      if (fa.markCount !== fb.markCount) {
        recount = true;
        continue;
      }
      for (let i = 0; i < fa.markCount; i += 1) {
        const o = i * MARK;
        const ma = fa.marks;
        const mb = fb.marks;
        wa += Math.hypot(ma[o + 8], ma[o + 9], ma[o + 10]);
        wb += Math.hypot(mb[o + 8], mb[o + 9], mb[o + 10]);
        moved = Math.max(moved, Math.hypot(ma[o] - mb[o], ma[o + 1] - mb[o + 1], ma[o + 2] - mb[o + 2]));
        grains += 1;
      }
    }
    if (recount) problems.push('at particleSize 2 it draws a different number of particles');
    if (grains > 0) {
      const ratio = wb / wa;
      numbers.particleSizeRatio = Number(ratio.toFixed(3));
      if (!(Math.abs(ratio - 2) <= 2 * CUSTOM.scale)) problems.push(`at particleSize 2 its particles are ${ratio.toFixed(2)} times as wide, not twice`);
      if (!(moved <= 1e-3 * Math.max(1, def.extent))) problems.push(`at particleSize 2 a particle moves by ${moved.toFixed(3)} units`);
    }
  }

  // flash 0 leaves out its full-screen flashes and flash 0.5 halves them, read every 60th of a second so a short flash
  // is not missed. Flash layers are found by their shapes; a shape a plain screen layer also uses adds the same amount
  // to each run, so the differences are the flash alone.
  let flashed = false;
  {
    const shapes = new Set(describeEffect(def, THEMES.find((th) => th.id === 'neon') ?? THEMES[0]).layers.filter((l) => l.kind === 'post' && l.flash).map((l) => l.shape));
    if (shapes.size > 0) {
      const light = (style) => {
        let sum = 0;
        stepped(def, h, { style }, (frame) => {
          for (const item of frame.items) if (item.kind === 'shape' && item.screen && shapes.has(item.def.name)) sum += item.t[3];
        });
        return sum;
      };
      const full = light({});
      const none = light({ flash: 0 });
      const half = light({ flash: 0.5 });
      const own = full - none;
      flashed = full > 1e-6;
      if (flashed && !(own > 1e-6)) problems.push('at flash 0 its full-screen flash is still drawn');
      else if (flashed && !(Math.abs(full - half - own / 2) <= own * CUSTOM.scale)) problems.push(`at flash 0.5 its full-screen flash is drawn at ${((1 - (full - half) / own) * 100).toFixed(0)}% of its opacity, not half`);
    }
  }

  add('style-kept', problems.length === 0, problems.length === 0
    ? `two recolours change ${(recolour * 100).toFixed(0)}% of what it draws, and two sets of colour stops ${(numbers.stopsShare * 100).toFixed(0)}%; each of ${names.length} part(s) switches off, and all together leave nothing; opacity 0 draws nothing; ${plain.reach > 1e-3 ? 'scale 2 doubles the reach and stretch [2, 1] the width only' : 'no reach to scale'}; speed 2 ends in half the time; ${grains > 0 ? 'particleSize 2 doubles its particles in place' : 'no particles to size'}; ${flashed ? 'flash 0 leaves its flash out and 0.5 halves it' : 'no full-screen flash'}`
    : problems.slice(0, 5).join('; '));
}

/** Play it frame by frame at 60 a second through its whole run (stopped where the standard run stops it). */
function stepped(def, h, o, visit) {
  const s = h.stage(def, o);
  const { stopAt, total } = h.span(def);
  let stopped = !Number.isFinite(stopAt);
  while (s.vfx.time < total - 1e-9) {
    s.vfx.update(h.STEP);
    if (!stopped && s.vfx.time >= stopAt) {
      s.handle.stop();
      stopped = true;
    }
    visit(s.vfx.frame());
  }
  return s;
}

/** How coloured an rgb is: its largest channel less its smallest. Ink, greys and near-white cores are near 0. */
export const chroma = (c) => Math.max(c[0], c[1], c[2]) - Math.min(c[0], c[1], c[2]);
/** Under this chroma a colour counts as grey (ink, smoke, white-hot cores): hue and saturation cannot visibly move it. */
export const GREY = 0.2;

/**
 * tone-kept: `hue: 120` and `saturation: 0` change the colour of most of what is drawn in a colour. Only coloured
 * light is judged (chroma GREY or more), since a hue shift or greying leaves ink, smoke and white-hot cores as they are.
 */
export function toneKept(def, h, add, numbers) {
  const results = [];
  for (const [label, style] of [['hue 120', { hue: 120 }], ['saturation 0', { saturation: 0 }]]) {
    const a = h.stage(def, {});
    const b = h.stage(def, { style });
    let all = 0;
    let coloured = 0;
    let changed = 0;
    for (const t of h.times) {
      const ca = colours(h.seek(a, def, t));
      const cb = colours(h.seek(b, def, t));
      for (let i = 0; i < Math.min(ca.length, cb.length); i += 1) {
        const [w, ...rgbA] = ca[i];
        const rgbB = cb[i].slice(1);
        all += w;
        if (!rgbA.some((c) => chroma(c) >= GREY)) continue;
        coloured += w;
        if (rgbA.some((c, j) => chroma(c) >= GREY && apart(c, rgbB[j] ?? c) > 0.1)) changed += w;
      }
    }
    results.push({ label, share: coloured > 0 ? changed / coloured : 1, coloured: all > 0 ? coloured / all : 0 });
  }
  const low = results.reduce((m, r) => (r.share < m.share ? r : m), results[0]);
  numbers.toneShare = Number(low.share.toFixed(3));
  const ok = results.every((r) => r.share >= CUSTOM.recolour);
  const colouredShare = Math.max(...results.map((r) => r.coloured));
  add('tone-kept', ok, ok
    ? (colouredShare > 0 ? `${results.map((r) => `${r.label} changes ${(r.share * 100).toFixed(0)}%`).join(' and ')} of its coloured light` : 'nothing it draws is coloured (ink, smoke or white only)')
    : `${results.map((r) => `at ${r.label} only ${(r.share * 100).toFixed(0)}%`).join(', ')} of its coloured light changes colour (needs ${CUSTOM.recolour * 100}%; ink, greys and near-white cores are not counted): something paints a fixed colour, a paint function or an each() that sets rgb; paint with roles`);
}

/** Whether a sprites spec's gravity pulls at all. */
const pulls = (g) => (typeof g === 'number' ? g !== 0 : Array.isArray(g) ? g.some((x) => x !== 0) : false);

/**
 * forces-kept: `gravity: 0` changes the frames of an effect whose sprites declare gravity (the core applies it, so
 * only an effect that sets positions itself can defeat it: fail) or that has a sim (a sim must multiply its own
 * gravity by io.gravity; one with no fall legitimately ignores it: warn). Which layers fall is read from a build.
 * Then the same rule in every other way a game can play it, and the game's wind, lift and jitter too, are probed by
 * tools/lib/wide.mjs at its own level (WIDE_LEVEL).
 */
export function forcesKept(def, h, add) {
  const neon = THEMES.find((th) => th.id === 'neon') ?? THEMES[0];
  const b = new Builder({
    def, look: resolveLook(neon, null), params: resolveParams(def), intensity: 1, text: '', seed: 1, density: 1,
    reduced: false, inputs: new Map(), aim: { target: null },
  });
  let falls = 0;
  let sims = 0;
  const sprites = b.sprites.bind(b);
  b.sprites = (spec) => {
    if (pulls(spec.gravity)) falls += 1;
    return sprites(spec);
  };
  const sim = b.sim.bind(b);
  b.sim = (spec) => {
    sims += 1;
    return sim(spec);
  };
  def.build(b);
  let base = { ok: true, detail: 'nothing falls at its defaults: no sprites declare gravity and there is no sim', level: 'fail' };
  if (falls > 0 || sims > 0) {
    const a = h.stage(def, {});
    const z = h.stage(def, { style: { gravity: 0 } });
    const changes = h.times.some((t) => h.digest(h.seek(a, def, t)) !== h.digest(h.seek(z, def, t)));
    if (changes) base = { ok: true, detail: `gravity 0 changes its frames (${falls} falling sprite layer(s), ${sims} sim(s))`, level: 'fail' };
    else if (falls > 0) base = { ok: false, detail: `${falls} sprite layer(s) declare gravity, but gravity 0 changes no frame: something sets the particles' places itself (an each() that writes x or y?), so a top-down game cannot switch the fall off`, level: 'fail' };
    else base = { ok: false, detail: 'gravity 0 changes no frame of its sim: if anything in it falls, multiply that by io.gravity (and add io.wind), or a top-down game cannot switch the fall off', level: 'warn' };
  }
  const wide = forcesWide(def, h, base.ok && sims > 0);
  const problems = [...wide.taken, wide.deaf].filter(Boolean);
  const found = problems.join('; ');
  const ways = `${wide.ways} ways to play it (its defaults, each parameter's ends, each variant, ${TAKES.seeds.length * TAKES.amounts.length} takes)`;
  // The defaults' own level, raised to WIDE_LEVEL when an each() also takes the push away somewhere.
  const level = base.level === 'fail' || (wide.taken.length > 0 && WIDE_LEVEL === 'fail') ? 'fail' : 'warn';
  if (!base.ok) add('forces-kept', false, problems.length > 0 ? `${base.detail}. Also, of ${ways}: ${found}` : base.detail, level);
  else if (problems.length > 0) {
    add('forces-kept', false, `${base.detail}; but of ${ways} each pushed by wind ${PUSH.wind}, gravity x ${PUSH.gravity}, lift ${PUSH.lift} and jitter ${PUSH.jitter}: ${found}.${wide.taken.length > 0 ? " Let each() add to a particle's place, not set or scale it, so the game's forces still move it" : ''}`, wide.taken.length > 0 ? WIDE_LEVEL : 'warn');
  } else add('forces-kept', true, `${base.detail}; in all ${ways} every each() keeps the game's wind, gravity, lift and jitter`);
}

/**
 * play-equals-game: a theme or reduced motion asked for one play draws what a whole game in that theme, or in reduced
 * motion, draws. Compared on frame data (marks, ribbons, shape params and colours); an item of a play in another art
 * style also carries `art`, which the digest leaves out.
 */
export function playEqualsGame(def, h, add) {
  const problems = [];
  const neon = THEMES.find((th) => th.id === 'neon') ?? THEMES[0];
  const when = (list) => list.slice(0, 3).map((t) => `${t.toFixed(2)}s`).join(', ');
  for (const th of THEMES.filter((x) => x !== neon)) {
    const one = h.stage(def, { theme: neon, style: { theme: th } });
    const game = h.stage(def, { theme: th });
    const bad = h.times.filter((t) => h.digest(h.seek(one, def, t)) !== h.digest(h.seek(game, def, t)));
    if (bad.length > 0) problems.push(`played in ${th.id} in a neon game it draws other frames than in a ${th.id} game, at ${when(bad)}`);
  }
  const one = h.stage(def, { style: { reduced: true } });
  const game = h.stage(def, { reduced: true });
  const bad = h.times.filter((t) => h.digest(h.seek(one, def, t)) !== h.digest(h.seek(game, def, t)));
  const events = (s) => JSON.stringify([s.log.sounds, s.log.feel, s.log.signals]);
  if (bad.length > 0) problems.push(`played reduced in a full-motion game it draws other frames than in a reduced-motion game, at ${when(bad)}`);
  else if (events(one) !== events(game)) problems.push('played reduced in a full-motion game its sounds, feel or signals differ from a reduced-motion game');
  add('play-equals-game', problems.length === 0, problems.length === 0 ? `a theme (${THEMES.filter((x) => x !== neon).map((x) => x.id).join(', ')}) or reduced motion for one play draws what the whole game in it draws, at ${h.times.length} moments` : `${problems.join('; ')}. The effect file must not read anything the play cannot change`);
}

// ---------------------------------------------------------------- the richer options (core/options.ts)

/** Colour stops a game might give, unlike each other all along a life: green to cyan, and pink to orange. */
export const STOPS = [
  [{ at: 0, color: '#00ff66' }, { at: 1, color: '#00e5ff' }],
  [{ at: 0, color: '#ff00aa' }, { at: 1, color: '#ff7a00' }],
];

/** The themed particle kinds a game can draw as other marks or as its own pictures (Styling.shapes). */
const KINDS = ['spark', 'mote', 'puff', 'shard', 'flare'];

const neonTheme = () => THEMES.find((th) => th.id === 'neon') ?? THEMES[0];
const fault = (error) => (error instanceof Error ? error.message : String(error));

/** Where a frame places what it draws, in order: marks, ribbon vertices, placed shapes, text, then lights. */
function places(frame) {
  const out = [];
  const m = frame.marks;
  for (let i = 0; i < frame.markCount; i += 1) out.push([m[i * MARK], m[i * MARK + 1]]);
  const v = frame.verts;
  for (let i = 0; i < frame.vertCount; i += 1) out.push([v[i * VERT], v[i * VERT + 1]]);
  for (const item of frame.items) if ((item.kind === 'shape' && !item.screen) || item.kind === 'text') out.push([item.pos[0], item.pos[1]]);
  for (const item of frame.items) if (item.kind === 'mesh') for (const b of meshBoxes(item)) out.push([b.x, b.y]);
  for (const item of frame.items) if (item.kind === 'field') for (const p of fieldPoints(item).points) out.push([p.x, p.y]);
  for (const l of frame.lights) out.push([l.x, l.y]);
  return out;
}

/** Share of what two plays draw that differs in colour, item by item; with `coloured`, of their coloured light only. */
function colourShare(def, h, a, b, times, coloured) {
  let all = 0;
  let changed = 0;
  for (const t of times) {
    const ca = colours(h.seek(a, def, t));
    const cb = colours(h.seek(b, def, t));
    for (let i = 0; i < Math.min(ca.length, cb.length); i += 1) {
      const [w, ...rgbA] = ca[i];
      const rgbB = cb[i].slice(1);
      const judged = coloured ? rgbA.map((c) => chroma(c) >= GREY) : rgbA.map(() => true);
      if (!judged.some(Boolean)) continue;
      all += w;
      if (rgbA.some((c, j) => judged[j] && apart(c, rgbB[j] ?? c) > 0.1)) changed += w;
    }
  }
  return { share: all > 0 ? changed / all : 1, weight: all };
}

/**
 * Colour stops (Styling.colors as [{ at, color }, ...]) recolour it as a plain colour does: of what it draws, most
 * changes colour between two sets of stops unlike each other at every point of a life. Reported inside style-kept.
 */
export function stopsKept(def, h, numbers) {
  const theme = neonTheme();
  const r = colourShare(def, h, h.stage(def, { theme, style: { colors: STOPS[0] } }), h.stage(def, { theme, style: { colors: STOPS[1] } }), h.times, false);
  numbers.stopsShare = Number(r.share.toFixed(3));
  return r.share >= CUSTOM.recolour ? '' : `given colour stops (${STOPS.map((s) => s.map((x) => x.color).join(' to ')).join(', then ')}), only ${(r.share * 100).toFixed(0)}% of what it draws changes colour (needs ${CUSTOM.recolour * 100}%)`;
}

/** Step a staged play to `until` at 60 a second, stopping it where the standard run stops it, and give its frame. */
function stepTo(s, h, def, until) {
  const { stopAt } = h.span(def);
  while (s.vfx.time < until - 1e-9) {
    s.vfx.update(h.STEP);
    if (!s.stopped && s.vfx.time >= stopAt) {
      s.handle.stop();
      s.stopped = true;
    }
  }
  return s.vfx.frame();
}

/**
 * restyle-live: a play restyled while it runs (Handle.style) draws from then on exactly what a play started with that
 * style draws: the frame data are equal at the moment of the restyle and at two later moments, both stepped alike. So
 * nothing an effect draws may depend on anything but its age and its style, and state kept outside its layers shows
 * here. A sim goes on from where it is instead, so an effect with one must only take the restyle without an error or
 * a warning and still draw when a play started with that style draws.
 */
export function restyleLive(def, h, names, add) {
  const sims = describeEffect(def, neonTheme()).kinds.includes('sim');
  const { stopAt, total } = h.span(def);
  const at = [0.3, 0.55, 0.8].map((f) => total * f);
  if (Number.isFinite(stopAt)) at[0] = Math.min(at[0], stopAt * 0.5);
  const changes = [['a recolour', { colors: RECOLOURS[0] }], ['scale 1.5', { scale: 1.5 }], ['intensity 2', { intensity: 2 }]];
  if (names.length > 0) changes.push([`its part ${names[0]} off`, { parts: { [names[0]]: { off: true } } }]);
  const problems = [];
  for (const [label, change] of changes) {
    const live = h.stage(def, { lights: true });
    const fresh = h.stage(def, { style: change, lights: true });
    try {
      stepTo(live, h, def, at[0]);
      stepTo(fresh, h, def, at[0]);
      live.handle.style(change);
      for (const t of at) {
        const a = stepTo(live, h, def, t);
        const da = h.digest(a);
        const shown = drawn(a) > 0 || a.lights.length > 0;
        const b = stepTo(fresh, h, def, t);
        if (sims ? !shown && (drawn(b) > 0 || b.lights.length > 0) : da !== h.digest(b)) {
          problems.push(`given ${label} at ${at[0].toFixed(2)}s, at ${t.toFixed(2)}s it ${sims ? 'draws nothing' : 'draws other frames than a play started with it'}`);
          break;
        }
      }
    } catch (error) {
      problems.push(`given ${label} at ${at[0].toFixed(2)}s it throws: ${fault(error)}`);
    }
    if (live.log.warnings.length > fresh.log.warnings.length) problems.push(`given ${label} while it plays it warns "${live.log.warnings.at(-1)}"`);
  }
  const what = changes.map(([label]) => label).join(', ');
  add('restyle-live', problems.length === 0, problems.length === 0
    ? (sims ? `it has a sim, which goes on from where it is: restyled with ${what} while it plays, it takes each without a warning and still draws` : `restyled with ${what} while it plays, it draws exactly what a play started with each draws, at ${at.length} moments`)
    : `${problems.slice(0, 4).join('; ')}. What it draws must follow only from its age and its style: keep no state outside its layers`);
}

/** Changes that switch off every named part but one, with `own` for that one (Styling.parts). */
export const alone = (names, name, own = {}) => ({ ...Object.fromEntries(names.filter((n) => n !== name).map((n) => [n, { off: true }])), [name]: own });

/**
 * blend-kept: a blend asked for (Styling.blend) reaches everything drawn. With 'add' every mark, ribbon vertex and
 * placed shape is all added light, with 'normal' none of it; with 'multiply' and 'screen' every item carries the blend
 * and no mark is added light. The core sets a particle's glow back after its layer's each() (core/layers.ts), so an
 * each() that writes it cannot undo the blend; tools/lib/custom.test.mjs proves the gate fails a core that loses that.
 */
export function blendKept(def, h, names, add) {
  const near = (x, want) => Math.abs(x - want) <= 1e-6;
  const count = (mode, o = {}) => {
    const s = h.stage(def, { ...o, style: { ...(o.style ?? {}), blend: mode } });
    const off = { marks: 0, verts: 0, shapes: 0, items: 0 };
    const want = mode === 'add' ? 1 : 0;
    for (const t of h.times) {
      const f = h.seek(s, def, t);
      for (let i = 0; i < f.markCount; i += 1) if (!near(f.marks[i * MARK + 16], want)) off.marks += 1;
      if (mode === 'add' || mode === 'normal') {
        for (let i = 0; i < f.vertCount; i += 1) if (!near(f.verts[i * VERT + 3], want)) off.verts += 1;
        for (const item of f.items) if ((item.kind === 'mesh' || (item.kind === 'shape' && !item.screen)) && !near(item.add, want)) off.shapes += 1;
      } else for (const item of f.items) if (item.blend !== mode) off.items += 1;
    }
    return off;
  };
  const say = (off) => [off.marks ? `${off.marks} mark(s)` : '', off.verts ? `${off.verts} ribbon vertices` : '', off.shapes ? `${off.shapes} shape(s)` : '', off.items ? `${off.items} item(s) without the blend` : ''].filter(Boolean).join(', ');
  const problems = [];
  for (const mode of ['add', 'normal', 'multiply', 'screen']) {
    const off = count(mode);
    if (say(off) === '') continue;
    // Which parts: each drawn alone.
    const parts = names.filter((name) => say(count(mode, { style: { parts: alone(names, name) } })) !== '');
    problems.push(`with blend '${mode}', ${say(off)} at ${h.times.length} moments ${mode === 'add' || mode === 'normal' ? `are not ${mode === 'add' ? 'all' : 'no'} added light` : ''}${parts.length > 0 ? ` (part${parts.length > 1 ? 's' : ''} ${parts.join(', ')})` : ''}`);
  }
  add('blend-kept', problems.length === 0, problems.length === 0 ? "blend 'add', 'normal', 'multiply' and 'screen' each reach every mark, ribbon vertex, shape and item it draws"
    : `${problems.join('; ')}. The core puts the play's blend back after each(), so writing a particle's glow there is not the cause: something is drawn where the blend does not reach (report it with the effect as a core defect)`);
}

/**
 * parts-placed: what a game asks of one named part reaches that part. Drawn alone, its offset moves everything it
 * places by exactly that much; drawn with the rest, nothing of the other parts moves; a delay starts it that much
 * later and a speed of 2 changes its frames; a hue shift and greying change the colour of most of its coloured light.
 */
export function partsPlaced(def, h, where, add) {
  const names = [...where.keys()];
  const [dx, dy] = [0.5 * def.extent, -0.3 * def.extent];
  const tol = 1e-4 * Math.max(1, def.extent);
  const times = h.times.filter((_, i) => i % 2 === 0);
  const delay = Math.min(0.25, def.duration * 0.2);
  const shows = (f) => drawn(f) > 0 || f.lights.length > 0;
  // When it first draws anything, stepped at 60 a second through the whole run.
  const firstShown = (o) => {
    const s = h.stage(def, { ...o, lights: true });
    const { total } = h.span(def);
    while (s.vfx.time < total - 1e-9) if (shows(stepTo(s, h, def, s.vfx.time + h.STEP))) return s.vfx.time;
    return Infinity;
  };
  const problems = [];
  for (const name of names) {
    const w = where.get(name);
    const look = { theme: w.theme, element: w.element, reduced: w.reduced, lights: true };
    const solo = (own) => h.stage(def, { ...look, style: { parts: alone(names, name, own) } });
    try {
      // Offset, alone and among the rest.
      const a = solo({});
      const b = solo({ offset: [dx, dy] });
      const all = h.stage(def, look);
      const moved = h.stage(def, { ...look, style: { parts: { [name]: { offset: [dx, dy] } } } });
      let wrong = 0;
      let placesSeen = 0;
      let others = 0;
      for (const t of times) {
        const pa = places(h.seek(a, def, t));
        const pb = places(h.seek(b, def, t));
        const qa = places(h.seek(all, def, t));
        const qb = places(h.seek(moved, def, t));
        if (pa.length !== pb.length || qa.length !== qb.length) {
          wrong += 1;
          continue;
        }
        for (let i = 0; i < pa.length; i += 1) {
          placesSeen += 1;
          if (!(Math.abs(pb[i][0] - pa[i][0] - dx) <= tol && Math.abs(pb[i][1] - pa[i][1] - dy) <= tol)) wrong += 1;
        }
        let shifted = 0;
        for (let i = 0; i < qa.length; i += 1) {
          const ex = qb[i][0] - qa[i][0];
          const ey = qb[i][1] - qa[i][1];
          if (Math.abs(ex - dx) <= tol && Math.abs(ey - dy) <= tol) shifted += 1;
          else if (Math.abs(ex) > tol || Math.abs(ey) > tol) others += 1;
        }
        if (shifted !== pa.length) others += Math.abs(pa.length - shifted);
      }
      if (wrong > 0) problems.push(`${name}: offset [${dx.toFixed(2)}, ${dy.toFixed(2)}] does not move ${wrong} of the ${placesSeen} places it draws by that much`);
      if (others > 0) problems.push(`${name}: its offset moves ${others} place(s) of other parts`);
      // Delay: it shows that much later. Speed: its frames change.
      const first = firstShown({ ...look, style: { parts: alone(names, name) } });
      if (Number.isFinite(first)) {
        const late = firstShown({ ...look, style: { parts: alone(names, name, { delay }) } });
        // Half the delay at least: a loop's fade-in runs on the effect's clock, so a delayed part can skip some of it.
        if (!(late >= first + delay / 2)) problems.push(`${name}: with a delay of ${delay.toFixed(2)}s it first shows at ${Number.isFinite(late) ? `${late.toFixed(2)}s` : 'no time'}, where it first shows at ${first.toFixed(2)}s without one`);
        const fast = solo({ speed: 2 });
        const again = solo({});
        if (!times.some((t) => h.digest(h.seek(fast, def, t)) !== h.digest(h.seek(again, def, t)))) problems.push(`${name}: at speed 2 its frames do not change`);
      }
      // Tone: a hue shift and greying reach its coloured light.
      for (const [label, own] of [['hue 120', { hue: 120 }], ['saturation 0', { saturation: 0 }]]) {
        const r = colourShare(def, h, solo({}), solo(own), times, true);
        if (r.weight > 0 && r.share < CUSTOM.recolour) problems.push(`${name}: at ${label} only ${(r.share * 100).toFixed(0)}% of its coloured light changes colour`);
      }
    } catch (error) {
      problems.push(`${name}: restyling it alone throws: ${fault(error)}`);
    }
  }
  add('parts-placed', problems.length === 0, problems.length === 0
    ? (names.length > 0 ? `each of ${names.length} part(s) moves by its offset alone, starts later by its delay, plays at its own speed and takes its own hue and greying` : 'no named parts')
    : `${problems.slice(0, 5).join('; ')}. A part's offset, delay, speed and tone must reach everything it draws`);
}

/**
 * pictures-kept: a picture of the game's own given for every themed particle kind (Styling.shapes) draws each mark
 * of those kinds as a picture mark, in an item that carries the picture. Which marks are of a themed kind is found by
 * giving every kind two other marks in turn: those marks follow.
 */
export function picturesKept(def, h, add) {
  const image = { width: 32, height: 16 };
  const every = (v) => ({ shapes: Object.fromEntries(KINDS.map((k) => [k, v])) });
  const a = h.stage(def, { style: every('cross') });
  const b = h.stage(def, { style: every('triangle') });
  const p = h.stage(def, { style: every({ image }) });
  let themed = 0;
  let missed = 0;
  let stray = 0;
  let bare = 0;
  let recount = 0;
  for (const t of h.times) {
    const fa = h.seek(a, def, t);
    const fb = h.seek(b, def, t);
    const fp = h.seek(p, def, t);
    if (fa.markCount !== fp.markCount || fb.markCount !== fp.markCount) {
      recount += 1;
      continue;
    }
    const covered = new Set();
    for (const item of fp.items) {
      if (item.kind !== 'marks') continue;
      for (let i = item.first; i < item.first + item.count; i += 1) if (item.tex?.image === image) covered.add(i);
    }
    for (let i = 0; i < fp.markCount; i += 1) {
      const pic = fp.marks[i * MARK + 3] === PICTURE_MARK;
      if (fa.marks[i * MARK + 3] !== fb.marks[i * MARK + 3]) {
        themed += 1;
        if (!pic) missed += 1;
        else if (!covered.has(i)) bare += 1;
      } else if (pic) stray += 1;
    }
  }
  const problems = [];
  if (recount > 0) problems.push(`given pictures it draws a different number of marks at ${recount} moment(s)`);
  if (missed > 0) problems.push(`${missed} of ${themed} marks of a themed kind are not drawn as the picture`);
  if (bare > 0) problems.push(`${bare} picture mark(s) are in an item that does not carry the picture`);
  if (stray > 0) problems.push(`${stray} mark(s) not of a themed kind became pictures`);
  add('pictures-kept', problems.length === 0, problems.length === 0
    ? (themed > 0 ? `given a picture for each themed particle kind, all ${themed} of its themed marks at ${h.times.length} moments are drawn as the picture` : 'it draws no marks of a themed particle kind (spark, mote, puff, shard, flare)')
    : `${problems.join('; ')}`);
}

/** clip-kept: a clip area (Styling.clip) reaches every item it draws, so a renderer can hold it to that area. */
export function clipKept(def, h, add) {
  const e = def.extent;
  const s = h.stage(def, { style: { clip: { box: [-2 * e, -2 * e, 4 * e, 4 * e] } } });
  let items = 0;
  const bare = new Set();
  let unclipped = 0;
  for (const t of h.times) {
    for (const item of h.seek(s, def, t).items) {
      items += 1;
      if (!item.clip) {
        unclipped += 1;
        bare.add(item.kind === 'shape' && item.screen ? 'screen layer' : item.kind);
      }
    }
  }
  add('clip-kept', unclipped === 0, unclipped === 0 ? `every one of ${items} items at ${h.times.length} moments carries the clip area` : `${unclipped} of ${items} items (${[...bare].join(', ')}) do not carry the clip area, so a renderer would draw them outside it`);
}


/** How low a sprite layer's particles can start (its Origin), in effect units. */
function lowestStart(from) {
  if (!from) return 0;
  if (from.shape === 'line') return Math.min(from.from[1], from.to[1]);
  const y = from.at?.[1] ?? 0;
  if (from.shape === 'box') return y - Math.abs(from.h) / 2;
  return from.shape === 'point' ? y : y - Math.abs(from.r);
}

/** Whether the core gives a sprite layer a floor: it flies freely in the effect's upright plane (core/layers.ts). */
const flies = (spec) => spec.space !== 'ground' && spec.orbit === undefined && !spec.pull;

/** The blue floor-kept paints a free-flying particle with, so its mark is told from every other in the drawn frame. */
const TAG = Math.fround(0.0421337);

/**
 * floor-kept: with a floor (Styling.floor) under where every particle of its free-flying sprite layers (not on the
 * ground, not orbiting, not pulled) starts, none of their marks is drawn under it, whatever the layer's each() wrote.
 * The core holds them there after each() (core/layers.ts), so only a broken core fails this; it is proven by mutation
 * (tools/lib/custom.test.mjs). What an effect can still get wrong is its sims: the core hands them io.floor and they
 * must bounce what falls on it. A sim that never reads io.floor and draws under the floor is warned about, not
 * failed: a sim's marks have no start the gate can see, so a mark under the floor may have started there.
 */
export function floorKept(def, h, add) {
  const e = def.extent;
  // Where its particles start, read from a build in the theme it is played in.
  const b = new Builder({
    def, look: resolveLook(neonTheme(), null), params: resolveParams(def), intensity: 1, text: '', seed: 1, density: 1,
    reduced: false, inputs: new Map(), aim: { target: null },
  });
  let low = Infinity;
  const sprites = b.sprites.bind(b);
  b.sprites = (spec) => {
    if (flies(spec)) low = Math.min(low, lowestStart(spec.from));
    return sprites(spec);
  };
  try {
    def.build(b);
  } catch (error) {
    add('floor-kept', false, `it throws while built: ${fault(error)}`);
    return;
  }
  const y = Math.min(-0.1 * e, low - 0.05 * e);
  const tol = 1e-4 * e;
  const sim = { all: new Set(), read: new Set(), under: new Map() };
  const seen = (name, io) => new Proxy(io, {
    get(target, key) {
      if (key === 'floor') sim.read.add(name);
      const v = Reflect.get(target, key, target);
      return typeof v === 'function' ? v.bind(target) : v;
    },
  });
  const watchSim = (spec, index) => {
    if (spec.space === 'ground') return spec;
    const name = spec.name ?? `sim ${index}`;
    sim.all.add(name);
    const pen = (own) => ({
      mark(m) {
        if ((m.alpha ?? 1) > 0.003 && m.y < y - tol) {
          sim.under.set(name, (sim.under.get(name) ?? 0) + 1);
        }
        own.mark(m);
      },
    });
    return { ...spec, step: (s, dt, t, rng, io) => spec.step(s, dt, t, rng, seen(name, io)), draw: (s, own, t, io) => spec.draw(s, pen(own), t, seen(name, io)) };
  };
  // Tagged after the layer's own each(): the core's hold at the floor comes after that, and leaves the colour alone.
  const tag = (spec) => (flies(spec) ? { ...spec, each(p) { if (spec.each) spec.each(p); p.rgb[2] = TAG; } } : spec);
  const watched = {
    ...def,
    build(fx) {
      let n = 0;
      def.build(new Proxy(fx, {
        get(target, key) {
          if (key === 'sprites') return (spec) => target.sprites(tag(spec));
          if (key === 'sim') return (spec) => target.sim(watchSim(spec, n++));
          const v = Reflect.get(target, key, target);
          return typeof v === 'function' ? v.bind(target) : v;
        },
      }));
    },
  };
  const count = { marks: 0, under: 0, lowest: Infinity };
  try {
    stepped(watched, h, { style: { floor: { y } } }, (frame) => {
      const m = frame.marks;
      for (let i = 0; i < frame.markCount; i += 1) {
        const o = i * MARK;
        if (m[o + 14] !== TAG) continue;
        count.marks += 1;
        count.lowest = Math.min(count.lowest, m[o + 1]);
        if (m[o + 1] < y - tol) count.under += 1;
      }
    });
  } catch (error) {
    add('floor-kept', false, `with a floor ${(-y).toFixed(2)} under it, it throws: ${fault(error)}`);
    return;
  }
  const where = `with a floor ${(-y).toFixed(2)} under it, below where any of its particles starts`;
  if (count.under > 0) {
    add('floor-kept', false, `${where}, ${count.under} of ${count.marks} marks of its free-flying particles are drawn under it, down to ${(-count.lowest).toFixed(2)} below the effect: the core must bounce them on the floor and hold them at it whatever each() wrote (core/layers.ts), so this is a core defect, not the effect's`);
    return;
  }
  const deaf = [...sim.under.keys()].filter((name) => !sim.read.has(name));
  const sprites0 = count.marks > 0 ? `none of ${count.marks} marks of its free-flying particles is drawn under it` : 'it draws no free-flying particle';
  if (deaf.length > 0) {
    add('floor-kept', false, `${where}, ${sprites0}, but its sim(s) ${deaf.join(', ')} never read io.floor and draw ${deaf.reduce((sum, name) => sum + (sim.under.get(name) ?? 0), 0)} mark(s) under it over its run at 60 frames a second: if anything in a sim falls, bounce it on io.floor (y, bounce, friction), or a game's floor does not stop it`, 'warn');
    return;
  }
  add('floor-kept', true, `${where}, ${sprites0}${sim.all.size === 0 ? '' : sim.under.size === 0 ? '; its sims draw nothing under it' : `; its sims that draw under it read io.floor (${[...sim.under.keys()].join(', ')})`}`);
}
