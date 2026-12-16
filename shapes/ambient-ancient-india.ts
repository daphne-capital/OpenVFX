// A sunken brick pool seen from above, for ambient.ancient-india. Four shapes share one plan and one set of numbers:
// the brick floor with its stepped ends (bricks), the water that fills it from the steps toward the middle (water),
// the dark bitumen joints between the bricks (seams) and the glints that run along those joints (glints).
//
// The quad is the pool plus a stone coping 0.2 units wide on every side. Everything is worked out in units
// (q = uv * SIZE), so a brick keeps its real size whatever the pool's length. The water level is a function of T, the
// seconds since the layer began, which keeps counting across loop periods, so the fill happens once; everything that
// moves after it reads U and repeats a whole number of times per period, so the loop shows no seam.
import { defineShape } from '../core/define.ts';
import type { ShapeDef } from '../core/types.ts';

const PARAMS = {
  /** Height of one brick course, in units. */
  brick: 0.26,
  /** Steps at each end, rounded. */
  steps: 3,
  /** Share of the half-length the steps take at each end. */
  stepw: 0.34,
  /** How much darker the floor is the deeper it lies. */
  depth: 1,
  /** Scales the water level: 1 settled, falling to 0 as it drains. */
  level: 1,
  /** How far the water reaches toward the middle once settled, 0..1. */
  full: 1,
  /** Seconds the rise takes. */
  fillT: 1.4,
  /** Strength of the light playing on the water. */
  shimmer: 1,
  /** Half-width of a joint, in units. */
  seam: 0.03,
  /** Share of joint places that glint. */
  glint: 1,
  /** 0 in soft styles; in flat ones the theme's chunk, so marks stay big enough to read and have no see-through paint. */
  solid: 0,
};

const COMMON = `
const float TAU_ = 6.2831853;
vec2 poolHalf() { return max(SIZE - vec2(0.2), vec2(0.2)); }
float sdBoxU(vec2 q, vec2 h) { vec2 d = abs(q) - h; return length(max(d, 0.0)) + min(max(d.x, d.y), 0.0); }
// 0 at the coping, 1 on the floor, stepping in between. ax: |x| over the pool's half-length (1 at the end wall).
float floorDepth(float ax) {
  float zone = clamp(p_stepw, 0.1, 0.6);
  float n = max(1.0, floor(p_steps + 0.5));
  float t = clamp((1.0 - ax) / zone, 0.0, 1.0);
  float j = min(floor(t * n), n);
  return (j + 1.0) / (n + 1.0);
}
// The water level, 0..1: a quick rise that eases in, then a damped slosh that is gone 0.75 s after it.
float waterLevel(float t) {
  float x = clamp(t / max(p_fillT, 0.1), 0.0, 1.0);
  float rise = 1.0 - pow(1.0 - x, 2.2);
  float s = max(t - p_fillT, 0.0);
  float slosh = 0.04 * exp(-4.5 * s) * sin(11.0 * s) * (1.0 - smoothstep(0.5, 0.75, s));
  return (rise + slosh) * p_level;
}
// Distance in units from the water's front, positive on the dry side. The water enters at the end walls and
// advances toward the middle; its edge laps a little, in whole cycles per period.
float frontD(vec2 q) {
  vec2 h = poolHalf();
  float e = 1.0 - abs(q.x) / h.x;
  float lap = 0.035 * (0.6 * sin(q.y * 2.9 + PLAY * 6.28 + TAU_ * U) + 0.4 * sin(q.y * 5.7 + PLAY * 3.0 - TAU_ * 2.0 * U));
  float reach = waterLevel(T) * p_full * 1.1;
  return (e - reach - lap * min(1.0, reach * 3.0)) * h.x;
}
// The brick joints. x: distance to the nearest joint's centre line, y: place along that joint, z: 1 for a joint
// that runs along x, w: a number that names the joint.
vec4 seamAt(vec2 q) {
  float bh = max(p_brick, 0.05);
  float bl = bh * 2.4;
  float row = floor(q.y / bh);
  float off = mod(row, 2.0) * 0.5 * bl;
  float u = (q.x + off) / bl;
  float cx = floor(u);
  vec2 f = vec2(u - cx - 0.5, q.y / bh - row - 0.5);
  float dx = (0.5 - abs(f.x)) * bl;
  float dy = (0.5 - abs(f.y)) * bh;
  float horiz = step(dy, dx);
  float id = horiz > 0.5 ? row + step(0.0, f.y) : 100.0 + cx + step(0.0, f.x);
  return vec4(min(dx, dy), mix(q.y, q.x, horiz), horiz, id);
}
float brickId(vec2 q) {
  float bh = max(p_brick, 0.05);
  float bl = bh * 2.4;
  float row = floor(q.y / bh);
  float off = mod(row, 2.0) * 0.5 * bl;
  float col = floor((q.x + off) / bl);
  float ps = floor(PLAY * 29.0);
  return hash21(vec2(mod(col + ps, 53.0), mod(row + ps * 0.5, 47.0)));
}
`;

const def = (name: string, about: string, glsl: string): ShapeDef =>
  defineShape({ name, about, params: PARAMS, glsl: `${COMMON}\n${glsl}` });

/** The brick floor, the stepped ends and the coping. c0 brick, c1 the deeper shade of the floor, c2 the lit edge of each step. */
export const bathBricks = def(
  'bath-bricks',
  'A sunken brick pool from above with steps at both ends and a stone coping: c0 brick, c1 the shade the floor deepens to, c2 the lit nosing of each step.',
  `vec4 shape(vec2 uv) {
  vec2 q = uv * SIZE;
  vec2 h = poolHalf();
  float dPool = sdBoxU(q, h);
  float dOut = sdBoxU(q, SIZE - 0.004) / SIZE.y;
  float ax = clamp(abs(q.x) / h.x, 0.0, 1.0);
  float dd = floorDepth(ax);
  float S = clamp(p_solid, 0.0, 3.0);
  // Floor: every brick a little different, deepening toward the middle of the pool.
  float v = brickId(q);
  vec3 floorCol = mix(c0 * (0.8 + 0.34 * v), c1, clamp(0.5 * p_depth * dd * dd + 0.1 * dd, 0.0, 0.85));
  // The nosing of each step: a lit line on the wall side of every tread, a shadow line where the riser drops.
  float zone = clamp(p_stepw, 0.1, 0.6);
  float n = max(1.0, floor(p_steps + 0.5));
  float t = (1.0 - ax) / zone;
  float stepU = zone * h.x / n;
  float fs = fract(t * n) * stepU;
  float inZone = (1.0 - step(1.0, t)) * step(0.0, t);
  float lit = fillw((fs - 0.035 * max(S, 1.0)) / SIZE.y, 0.12) * inZone;
  float shade = fillw((stepU - fs - 0.05 * max(S, 1.0)) / SIZE.y, 0.12) * inZone;
  floorCol = mix(floorCol, c1, shade * 0.55);
  floorCol = mix(floorCol, c2, lit * 0.75);
  // The coping: paler stone round the rim, with a line where it meets the pool.
  vec3 copeCol = mix(c0, c2, 0.3 + 0.1 * v);
  float edge = fillw((abs(dPool) - 0.018 * max(S, 1.0)) / SIZE.y, 0.1);
  copeCol = mix(copeCol, c1, edge * 0.5);
  vec3 col = dPool < 0.0 ? floorCol : copeCol;
  col = mix(col, c1, edge * 0.45);
  return vec4(inked(col, dOut), fill(dOut));
}`,
);

/** The water. c0 the shallows, c1 foam and light, c2 the deep. */
export const bathWater = def(
  'bath-water',
  'Water that fills a pool from both ends toward the middle: c0 shallow water, c1 foam and the light on it, c2 the deep.',
  `vec4 shape(vec2 uv) {
  vec2 q = uv * SIZE;
  vec2 h = poolHalf();
  float dPool = sdBoxU(q, h);
  float dF = frontD(q);
  float dW = max(dPool + 0.015, dF) / SIZE.y;
  float cov = fill(dW);
  float ax = clamp(abs(q.x) / h.x, 0.0, 1.0);
  float dd = floorDepth(ax);
  float flatLook = step(0.5, p_solid);
  // Deeper over the lower steps and the floor, and deeper the more water there is.
  // Keep a clear tonal step over each underwater terrace so the sunken basin reads even when full.
  float deep = clamp((0.18 + 0.72 * dd) * p_depth * (0.45 + 0.55 * clamp(p_level, 0.0, 1.0)), 0.0, 0.95);
  vec3 col = mix(c0, c2, deep);
  // Subtle step-edge catchlight under the water so the submerged steps remain legible.
  float zone = clamp(p_stepw, 0.1, 0.6);
  float n = max(1.0, floor(p_steps + 0.5));
  float st = (1.0 - ax) / zone;
  float stepU = zone * h.x / n;
  float fs = fract(st * n) * stepU;
  float inZone = (1.0 - step(1.0, st)) * step(0.0, st);
  float stepRim = fillw((fs - 0.028 * max(p_solid, 1.0)) / SIZE.y, 0.12) * inZone;
  col = mix(col, c0, stepRim * 0.45);
  // Light playing on the surface: crossing ripples and fine wavy shimmer lines, in whole cycles per period, phased by PLAY.
  float ph = PLAY * TAU_;
  vec2 w = q * 2.4;
  float c = sin(w.x * 1.9 + 1.4 * sin(w.y * 1.8 + TAU_ * U + ph) + TAU_ * U + ph)
    + sin(w.y * 2.6 - 1.2 * sin(w.x * 1.5 - TAU_ * 2.0 * U + ph * 0.7) + TAU_ * 2.0 * U - ph * 0.5);
  float s = max(T - p_fillT, 0.0);
  float rip = sin(length(q) * 7.5 - s * 9.0) * exp(-s * 2.6) * smoothstep(0.0, 0.08, s) * (1.0 - smoothstep(0.55, 0.8, s));
  float caust = mix(smoothstep(1.25, 1.92, c + 0.7 * max(rip, 0.0)), step(1.78, c + 0.7 * max(rip, 0.0)), flatLook);
  float waveSin = sin(q.y * 6.4 + 0.85 * sin(q.x * 2.8 + TAU_ * U + ph) + TAU_ * U + ph * 0.6);
  float waves = mix(smoothstep(0.84, 0.99, waveSin) * 0.55, step(0.96, waveSin), flatLook);
  float light = max(caust, waves);
  // Foam where the water is arriving.
  float behind = max(-dF, 0.0);
  float foam = (1.0 - smoothstep(0.0, 0.14 * max(p_solid, 1.0), behind)) * step(dF, 0.02);
  float mixIn = clamp(light * mix(0.48, 0.82, flatLook) * mix(p_shimmer, min(p_shimmer, 1.0), flatLook) + foam * 0.88, 0.0, 1.0);
  mixIn = mix(mixIn, step(0.5, mixIn), flatLook);
  col = mix(col, c1, mixIn);
  // In soft styles, water is clearer over the shallow steps and richer in the deep center, revealing the bricks below.
  float shore = 0.58 + 0.30 * dd * smoothstep(0.0, 0.25, behind);
  float a = cov * mix(shore, 1.0, flatLook);
  return vec4(inked(col, dW), a);
}`,
);

/** The bitumen joints. c0 the joint, c1 the sheen on a wet one. */
export const bathSeams = def(
  'bath-seams',
  'The dark bitumen joints between a pool\'s bricks: c0 the joint, c1 the sheen along one under water.',
  `vec4 shape(vec2 uv) {
  vec2 q = uv * SIZE;
  vec2 h = poolHalf();
  float dPool = sdBoxU(q, h);
  vec4 sm = seamAt(q);
  float S = clamp(p_solid, 0.0, 3.0);
  float flatLook = step(0.5, S);
  float wet = 1.0 - smoothstep(-0.05, 0.05, frontD(q));
  // Seams sit on the brickwork; under opaque flat water they stay tucked beneath, and under soft water they soften slightly.
  float w = p_seam * max(S, 1.0) * mix(1.0 - 0.35 * wet, 1.0, flatLook);
  float dryMask = mix(1.0, 1.0 - step(0.5, wet), flatLook);
  float line = fillw((sm.x - w) / SIZE.y, 0.05) * fillw((dPool + 0.02) / SIZE.y, 0.1) * dryMask;
  // A thin bright edge on the upper side of a wet joint in soft styles: the bitumen's gloss.
  float gloss = fillw((abs(sm.x - w - 0.012) - 0.011) / SIZE.y, 0.05) * wet * step(0.5, sm.z) * step(0.5, p_shimmer + 0.01);
  vec3 col = mix(c0 * 0.55, c1, gloss * 0.55 * clamp(p_shimmer, 0.0, 1.5) * (1.0 - flatLook));
  float a = clamp(line + gloss * 0.45 * (1.0 - flatLook), 0.0, 1.0);
  return vec4(col, a * mix(0.9 - 0.2 * wet, 1.0, flatLook));
}`,
);

/** The glints along the joints. c0 the white-hot centre, c1 the tint round it. */
export const bathGlints = def(
  'bath-glints',
  'Points of light that flare along the joints of a pool, strongest where the rising water meets them: c0 the hot centre, c1 the tint round it.',
  `vec4 shape(vec2 uv) {
  vec2 q = uv * SIZE;
  vec2 h = poolHalf();
  float dPool = sdBoxU(q, h);
  vec4 sm = seamAt(q);
  float S = clamp(p_solid, 0.0, 3.0);
  float big = max(sqrt(S), 1.0);
  float dF = frontD(q);
  float wet = 1.0 - smoothstep(-0.04, 0.06, dF);
  // One place to glint every 0.45 units along a joint, each with its own phase and rate (1 or 2 flares a period).
  float cell = floor(sm.y * 2.2);
  float ps = floor(PLAY * 23.0);
  vec2 key = vec2(mod(sm.w + ps, 37.0), mod(cell + ps * 0.5, 41.0));
  float hp = hash21(key);
  float hq = hash21(key + vec2(7.3, 1.9));
  float hj = hash21(key + vec2(3.1, 5.7));
  float centre = (cell + 0.25 + 0.5 * hj) / 2.2;
  float da = sm.y - centre;
  float rate = 1.0 + floor(hq * 2.0);
  float flare = pow(0.5 + 0.5 * cos(TAU_ * (U * rate + hp)), 5.0);
  float present = step(1.0 - 0.5 * p_glint, hq);
  float r2 = (da * da) / (0.1 * 0.1 * big * big) + (sm.x * sm.x) / (0.028 * 0.028 * big * big);
  float spot = exp(-r2);
  // As the water reaches a joint it flares once.
  float pass = exp(-(dF * dF) / 0.012) * step(0.35, hp) * step(0.001, p_glint);
  float I = spot * (flare * present * wet + pass * 1.3);
  I = I * (0.5 + 0.5 * clamp(p_shimmer, 0.0, 1.0) + 0.3 * step(1.0, p_shimmer));
  float flatLook = step(0.5, S);
  float a = mix(clamp(I, 0.0, 1.0), step(0.3, I), flatLook) * fillw((dPool + 0.02) / SIZE.y, 0.1);
  vec3 col = mix(c1, c0, clamp(I * 1.2, 0.0, 1.0));
  return vec4(col, a);
}`,
);
