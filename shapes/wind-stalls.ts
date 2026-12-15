// Night-market stalls under a bridge: a row of shuttered stalls drawn in a few quads, each waking a little after the one before.
import { defineShape } from '../core/define.ts';

/**
 * The shared start of every shape here, in the quad's own units (1 unit is a character's width). The quad spans the row:
 * its half-width is half the row's width, and 0.3 more for the puddle, whose street reaches past the outer stalls. Stall k of `count` wakes at `f` of `sweep` (a share of the layer's time), where
 * `f` runs from the left end (order 0) or from the middle outwards (order 1), and takes `life` to wake. `lt` is its own
 * time, 0 at the wake; every stall sinks back into the floor from `end` on, in the order it woke. `S` grows it up from
 * the floor at its start and sinks it at its end.
 */
const cell = (pad: string): string => `
  float RW = SIZE.x - ${pad};
  float n = max(p_count, 1.0);
  float cellW = 2.0 * RW / n;
  float k = clamp(floor((w.x + RW) / cellW), 0.0, n - 1.0);
  float lin = n > 1.5 ? k / (n - 1.0) : 0.5;
  float f = mix(lin, abs(2.0 * lin - 1.0), p_order);
  float cx = -RW + (k + 0.5) * cellW;
  float lt = (U - f * p_sweep) / max(p_life, 0.01);
  if (lt <= 0.0) return vec4(0.0);
  float fold = p_end + f * 0.05;
  float S = smoothstep(0.0, 0.1, lt) * (1.0 - smoothstep(fold, fold + 0.07, U));
  if (S < 0.003) return vec4(0.0);
  float hw = 0.5 * cellW * 0.8;
  float x = w.x - cx;
  float Hs = p_height;
  // How far the shutter is up, 0 shut to 1 open: it shivers, then rolls up.
  float rat = 0.08 * p_rattle * (0.5 + 0.5 * sin(lt * 150.0)) * (1.0 - smoothstep(0.25, 0.3, lt)) * smoothstep(0.08, 0.12, lt);
  float opn = clamp(rat + smoothstep(0.28, 0.45, lt), 0.0, 1.0);
  float jx = 0.025 * p_rattle * sin(lt * 190.0) * smoothstep(0.08, 0.12, lt) * (1.0 - smoothstep(0.25, 0.3, lt));
`;

/** The start for the stalls themselves, and for the puddle, whose quad is 0.3 wider on each side. */
const CELL = cell('0.0');
const CELL_PUDDLE = cell('0.3');

const boxD = `
float boxD(vec2 q, vec2 h) {
  vec2 a = abs(q) - h;
  return length(max(a, 0.0)) + min(max(a.x, a.y), 0.0);
}
`;

/**
 * The lit inside of each stall and its lamp: a warm window with a hot bulb that flares when the shutter is up. c0 is the
 * hot centre of the lamp, c1 the warm light of the window. Draw it before `stallBody`, which covers it while shut.
 */
export const stallLamp = defineShape({
  name: 'stall-lamp',
  about: 'A row of lit stall windows, each with a bulb that flares as its shutter goes up.',
  params: { count: 6, sweep: 0.3, life: 0.25, order: 0, height: 2.2, rattle: 1, flare: 1, end: 0.6 },
  glsl: `${boxD}
vec4 shape(vec2 uv) {
  vec2 w = uv * SIZE;
  float baseY = -SIZE.y + 0.3;
${CELL}
  float y = (w.y - baseY) / S;
  float wy = 0.15 + 0.5 * (Hs - 0.45);
  float d = boxD(vec2(x, y - wy), vec2(hw * 0.86, 0.5 * (Hs - 0.45)));
  float lamp = smoothstep(0.3, 0.45, lt);
  float fl = smoothstep(0.35, 0.42, lt) * (1.0 - smoothstep(0.42, 0.62, lt));
  vec2 bp = vec2(x, y - (Hs - 0.75));
  float br = length(bp);
  float rb = (0.1 + 0.3 * p_flare * fl) * min(1.0, hw / 0.45);
  float hot = exp(-br * 1.6) * (0.35 + 0.65 * lamp);
  float corona = fillw((br - rb) * 0.5, 0.3) * lamp;
  float a = max(fillw(d * 0.5, 0.3), corona);
  vec3 col = mix(c1, c0, clamp(hot * 1.3 + corona, 0.0, 1.0));
  return vec4(inked(col, min(d, br - rb) * 0.5), a);
}`,
});

/**
 * The stalls' fronts: a striped awning over a slatted shutter that shivers and rolls up. c0 is the awning, c1 the shutter
 * and c2 the light that shows between its slats.
 */
export const stallBody = defineShape({
  name: 'stall-body',
  about: 'A row of stall fronts: awnings over slatted shutters that rattle and roll up one after another.',
  params: { count: 6, sweep: 0.3, life: 0.25, order: 0, height: 2.2, rattle: 1, end: 0.6 },
  glsl: `${boxD}
vec4 shape(vec2 uv) {
  vec2 w = uv * SIZE;
  float baseY = -SIZE.y + 0.3;
${CELL}
  float y = (w.y - baseY) / S;
  float top = Hs - 0.3;
  float bottom = 0.15 + opn * (top - 0.15);
  float dAwn = boxD(vec2(x, y - (top + 0.15)), vec2(hw, 0.15));
  float dShut = boxD(vec2(x - jx, y - 0.5 * (bottom + top)), vec2(hw * 0.86, max(0.5 * (top - bottom), 0.0)));
  if (top - bottom < 0.02) dShut = 1.0;
  float d = min(dAwn, dShut);
  float slat = step(0.78, fract(y * 7.0));
  vec3 shut = mix(c1, c2, slat * (0.6 - 0.6 * opn));
  vec3 awn = mix(c0, c1, step(0.5, fract(x * 2.2 / max(hw, 0.2) * 0.5 + 0.25)));
  vec3 col = dAwn < dShut ? awn : shut;
  return vec4(inked(col, d * 0.5), fillw(d * 0.5, 0.3));
}`,
});

/**
 * The puddle: each stall's window mirrored below the floor in rippling bands that thin with depth. They grow as the
 * shutter opens, and `street` spreads each one sideways until neighbours meet in one warm street. The floor is 0.1 below
 * the quad's top. c0 is the bright top of a reflection, c1 its deeper part and c2 the joined street.
 */
export const stallReflection = defineShape({
  name: 'stall-reflection',
  about: 'A row of rippling reflections of lit windows in a puddle, which widen and join into one warm street.',
  params: { count: 6, sweep: 0.3, life: 0.25, order: 0, height: 2.2, rattle: 1, end: 0.6, reach: 1.6, street: 1 },
  glsl: `${boxD}
vec4 shape(vec2 uv) {
  vec2 w = uv * SIZE;
  float baseY = SIZE.y - 0.1;
${CELL_PUDDLE}
  float depth = (baseY - w.y) / S;
  float lamp = smoothstep(0.3, 0.45, lt);
  float reach = p_reach * (0.3 + 0.7 * opn) * (0.6 + 0.4 * lamp);
  float join = p_street * smoothstep(0.5, 0.78, lt);
  float hx = mix(hw * 0.86, 0.5 * cellW, join);
  float rel = clamp(depth / max(reach, 0.01), 0.0, 1.0);
  float wob = sin(depth * 14.0 - T * 5.0) * 0.05 * (0.4 + depth) * p_rattle;
  float d = boxD(vec2(x + wob, depth - 0.5 * reach), vec2(hx, 0.5 * reach));
  float band = (fract(depth * 4.0 + T * 0.4) - (0.82 - 0.5 * rel)) * 0.25;
  float dd = max(d, band);
  vec3 col = mix(mix(c0, c1, smoothstep(0.0, 0.7, rel)), c2, join * 0.7);
  float a = fillw(dd * 0.5, 0.3) * (1.0 - EDGE * 0.5 * rel);
  return vec4(inked(col, dd * 0.5), a);
}`,
});
