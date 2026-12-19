// Gate checks at the ends of each parameter's range. A parameter that switches off a whole named part at one end of
// its range, with nothing in its description to say so, leaves a game a value at which the effect is quietly missing
// what its name and its preview promise (a spark trail whose marks never land). Measured on frame data in Node, part
// by part: each drawn layer is wrapped while the effect builds, so what it draws is counted under its part's name.
import { fieldWeight } from './field.mjs';
import { meshWeight } from './mesh.mjs';
const MARK = 20;
const VERT = 12;

/** What the drawing calls between two counts of a frame drew: the light of its marks, ribbons, shapes, text and lights. */
function drawnSince(f, marks, verts, items, lights) {
  let sum = 0;
  const m = f.marks;
  for (let i = marks; i < f.markCount; i += 1) {
    const o = i * MARK;
    sum += Math.hypot(m[o + 4], m[o + 5], m[o + 6]) * Math.hypot(m[o + 8], m[o + 9], m[o + 10]) * 4 * m[o + 15];
  }
  for (let i = verts; i < f.vertCount; i += 1) sum += f.verts[i * VERT + 11];
  for (let i = items; i < f.items.length; i += 1) {
    const item = f.items[i];
    if (item.kind === 'shape') sum += item.screen ? item.t[3] : Math.hypot(...item.u) * Math.hypot(...item.v) * 4 * item.t[3];
    else if (item.kind === 'mesh') sum += meshWeight(item);
    else if (item.kind === 'field') sum += fieldWeight(item);
    else if (item.kind === 'text') sum += Math.hypot(...item.u) * Math.hypot(...item.v) * 4 * item.rgba[3];
  }
  for (let i = lights; i < f.lights.length; i += 1) sum += f.lights[i].intensity;
  return Number.isFinite(sum) ? sum : 0;
}

const LAYER_CALLS = new Set(['sprites', 'field', 'ribbon', 'trail', 'mesh', 'volume', 'shape', 'post', 'text', 'light', 'sim']);

/**
 * The effect with every drawn layer wrapped: what each draws is added to `seen` under its part's name. The builder
 * (core/layers.ts Builder) keeps its layers in `layers`, one pushed for each call that draws.
 */
function counted(def, seen) {
  const wrap = (fx) => new Proxy(fx, {
    get(target, key) {
      const v = Reflect.get(target, key, target);
      if (typeof v !== 'function') return v;
      if (!LAYER_CALLS.has(key)) return v.bind(target);
      return (...args) => {
        const before = target.layers.length;
        const out = v.apply(target, args);
        const spec = key === 'shape' || key === 'post' ? args[1] : args[0];
        const name = typeof spec?.name === 'string' ? spec.name : null;
        for (let i = before; name !== null && i < target.layers.length; i += 1) {
          const layer = target.layers[i];
          const watched = {
            draw(run) {
              const f = run.frame;
              const at = [f.markCount, f.vertCount, f.items.length, f.lights.length];
              layer.draw(run);
              seen.set(name, (seen.get(name) ?? 0) + drawnSince(f, ...at));
            },
          };
          if (layer.mem) watched.mem = layer.mem;
          target.layers[i] = watched;
        }
        return out;
      };
    },
  });
  return { ...def, build: (fx) => def.build(wrap(fx)), ...(def.reduced ? { reduced: (fx) => def.reduced(wrap(fx)) } : {}) };
}

/** Play it at 60 frames a second through the standard run (stopped where that run stops it), lights on. */
function play(def, h, look, params) {
  const s = h.stage(def, { theme: look.theme, element: look.element, reduced: look.reduced, params, lights: true });
  const { stopAt, total } = h.span(def);
  let stopped = !Number.isFinite(stopAt);
  while (s.vfx.time < total - 1e-9) {
    s.vfx.update(h.STEP);
    if (!stopped && s.vfx.time >= stopAt) {
      s.handle.stop();
      stopped = true;
    }
    s.vfx.frame();
  }
}

/** A description that says what the value 0 does ("0 for none", "0 leaves a plain ring"). */
const SAYS_ZERO = /(^|[^\d.])0([^\d.]|$)/;

/**
 * parts-at-ends: at each end of each parameter's range, every named part that the plain play draws still draws
 * something at some moment of the standard run, in the look it is drawn in (its first theme, element and motion).
 * A part a parameter can switch off is allowed only at a range that starts at 0, at that 0, when the parameter's
 * description says what 0 does: the gate reads that it names 0, and a reviewer reads what it says. Silenced at that 0
 * with a description that does not say so, it warns (the fix is words); silenced anywhere else, it fails.
 */
export function partsAtEnds(def, h, where, add) {
  const looks = new Map();
  for (const [name, look] of where) {
    const key = `${look.theme.id}|${look.element?.id ?? ''}|${look.reduced}`;
    if (!looks.has(key)) looks.set(key, { look, names: [] });
    looks.get(key).names.push(name);
  }
  const silent = [];
  const unsaid = [];
  const allowed = [];
  const quiet = new Set();
  let runs = 0;
  try {
    for (const { look, names } of looks.values()) {
      const plain = new Map();
      play(counted(def, plain), h, look);
      runs += 1;
      for (const name of names) if (!(plain.get(name) > 0)) quiet.add(name);
      for (const [param, spec] of Object.entries(def.params)) {
        for (const value of [spec.min, spec.max]) {
          if (value === spec.default) continue;
          const seen = new Map();
          play(counted(def, seen), h, look, { [param]: value });
          runs += 1;
          for (const name of names) {
            if (quiet.has(name) || seen.get(name) > 0) continue;
            const at0 = value === 0 && spec.min === 0;
            (!at0 ? silent : SAYS_ZERO.test(spec.about ?? '') ? allowed : unsaid).push(`${param} ${value} silences ${name}`);
          }
        }
      }
    }
  } catch (error) {
    add('parts-at-ends', false, `it throws at the end of a parameter's range: ${error instanceof Error ? error.message : String(error)}`);
    return;
  }
  const also = [
    allowed.length > 0 ? `allowed, as the parameter's range starts at 0 and its description says what 0 does: ${allowed.join(', ')}` : '',
    quiet.size > 0 ? `not drawn in the plain play either, so not judged here: ${[...quiet].join(', ')}` : '',
  ].filter(Boolean).join('; ');
  if (silent.length > 0) {
    add('parts-at-ends', false, `at the end of a parameter's range a whole named part draws nothing over the whole run: ${silent.slice(0, 8).join('; ')}${silent.length > 8 ? `; and ${silent.length - 8} more` : ''}. Keep every part showing across the range, or start the range at 0 and say in its description what 0 leaves out${unsaid.length > 0 ? `; and say what 0 does for: ${unsaid.join(', ')}` : ''}${also ? ` (${also})` : ''}`);
  } else if (unsaid.length > 0) {
    add('parts-at-ends', false, `at 0, where its range starts, a parameter switches a whole named part off, and its description does not say what 0 does: ${unsaid.join(', ')}. Say so in its about ("0 for none"), so a game knows 0 leaves the part out${also ? ` (${also})` : ''}`, 'warn');
  } else {
    add('parts-at-ends', true, `at both ends of each of its ${Object.keys(def.params).length} parameters every named part still draws something (${runs} runs at 60 frames a second)${also ? `; ${also}` : ''}`);
  }
}
