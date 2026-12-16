// Shapes for a row of parked cars seen from the front, switching their headlights on one after another.
// Every shape covers the whole row in one quad. The quad is 2 high; q = uv * (ASPECT, 1) is round, and `edge` is the
// room kept on each side of the row, in those units. Inside, work is done in car units: one car cell is 1 wide, so a
// lamp, a flare or a pool is the same size on every car whatever the row's length. The lamps and pools also draw the
// two cars next to the one under the pixel, so nothing is cut at a cell's border.
import { defineShape } from '../core/define.ts';

/** Everything a shape needs to turn a pixel into a car cell: q, cell width, cell index kc and the position l in the cell. */
const CELLS = `
  vec2 q = uv * vec2(ASPECT, 1.0);
  float cwq = (2.0 * ASPECT - 2.0 * p_edge) / max(p_cars, 1.0);
  float gx = q.x + ASPECT - p_edge;
  float kc = floor(gx / cwq);
  vec2 l = vec2(gx - (kc + 0.5) * cwq, q.y) / cwq;`;

/** Blend a layer of colour onto what is there (straight alpha). */
const OVER = `
vec4 over(vec4 under, vec3 rgb, float a) {
  float out_a = 1.0 - (1.0 - under.a) * (1.0 - a);
  vec3 mixed = mix(under.rgb, rgb, a / max(out_a, 0.0001));
  return vec4(mixed, out_a);
}`;

/**
 * The headlamps of every car in the row: two round lamps per car with a hot centre and a bloom, each coming on at its
 * own moment (car k in ripple order, the second lamp a beat after the first), blinking once as it settles, and a
 * tapered four-point star flare at the moment it comes on. `lamps` and `flares` weigh the two, so each is its own part.
 */
export const carLamps = defineShape({
  name: 'car-lamps',
  about: 'Headlamp pairs along a row of cars, lit one after another: lamp, bloom and an on-flare. time is seconds into the sweep.',
  params: { cars: 6, edge: 0.5, time: 0, t0: 0.25, step: 0.3, gone: 0, size: 1, flick: 0.5, flare: 1, lamps: 1, flares: 0, dir: 1, seed: 0 },
  glsl: `${OVER}
vec4 shape(vec2 uv) {${CELLS}
  vec4 acc = vec4(c0, 0.0);
  float softness = clamp(EDGE * 1.2, 0.0, 1.0);
  float sFrac = fract(p_seed);
  for (int j = -1; j <= 1; j++) {
    float fj = float(j);
    float kj = kc + fj;
    float valid = step(0.0, kj) * step(kj, p_cars - 0.5);
    float idx = p_dir >= 0.0 ? kj : (p_cars - 1.0 - kj);
    float carHash = hash21(vec2(fract(kj * 0.37) + 0.13, sFrac * 17.3));
    float jitter = (carHash - 0.5) * 0.16 * p_step;
    float lampX = 0.26 + (carHash - 0.5) * 0.04;
    float lampY = 0.05 + (carHash - 0.5) * 0.04;
    for (int s = 0; s < 2; s++) {
      float side = (float(s) * 2.0 - 1.0) * (p_dir >= 0.0 ? 1.0 : -1.0);
      vec2 p = l - vec2(fj + side * lampX, lampY);
      float age = p_time - p_t0 - idx * p_step - jitter - float(s) * 0.045;
      float lit = step(0.0, age) * valid;
      float dip = smoothstep(0.08, 0.11, age) - smoothstep(0.2, 0.23, age);
      float on = lit * (1.0 - 0.75 * p_flick * dip);
      float pop = lit * exp(-max(age, 0.0) * 4.8);
      float r = 0.125 * p_size * (1.0 - p_gone) * (0.76 + 0.24 * on);
      float dd = (length(p) - r) * cwq;
      float hot = 1.0 - smoothstep(0.0, 1.0, length(p) / max(r, 0.001));
      vec3 lampBase = mix(c0, c1, 0.12 + 0.55 * hot);
      vec3 lampRgb = mix(inked(lampBase, dd), lampBase, softness);
      float bloom = EDGE * 0.75 * on * (1.0 + 0.65 * pop) * halo(max(dd, 0.0), max(r, 0.01) * cwq * 2.8);
      float body = fillw(dd, 0.04) * on * step(0.002, r);
      acc = over(acc, lampRgb, p_lamps * max(body, bloom * (1.0 - p_gone)));
      // The flare: a tapered four-point star that shrinks cleanly in flat styles and fades in soft ones.
      float reach = 0.58 * p_flare * (1.0 - p_gone) * mix(sqrt(pop), 0.25 + 0.75 * pop, softness);
      float rx = max(reach, 0.001);
      float ry = max(reach * 0.62, 0.001);
      float w = max(0.048 * (0.75 + 0.25 * p_size) * (1.0 - p_gone), 0.001);
      float ax = abs(p.x);
      float ay = abs(p.y);
      float dh = (ax / rx + ay / w - 1.0) / length(vec2(1.0 / rx, 1.0 / w));
      float dv = (ax / (w * 0.85) + ay / ry - 1.0) / length(vec2(1.0 / (w * 0.85), 1.0 / ry));
      float starD = min(dh, dv) * cwq;
      float coreFade = 1.0 - smoothstep(0.0, max(rx * 0.75, 0.001), length(p));
      vec3 flareRgb = mix(c0, c1, coreFade);
      float shown = mix(step(0.04, pop), pop, softness);
      acc = over(acc, flareRgb, p_flares * fillw(starD, 0.025) * shown * valid * step(0.01, reach));
    }
  }
  return acc;
}`,
});

/** The pools of light on the ground in front of each lit car. c0 is the light. */
export const carPools = defineShape({
  name: 'car-pools',
  about: 'A pool of headlight on the ground in front of each car of a row, growing as that car lights.',
  params: { cars: 6, edge: 0.5, time: 0, t0: 0.25, step: 0.3, gone: 0, beam: 1, dir: 1, seed: 0 },
  glsl: `${OVER}
vec4 shape(vec2 uv) {${CELLS}
  vec4 acc = vec4(c0, 0.0);
  float softness = clamp(EDGE * 1.2, 0.0, 1.0);
  float sFrac = fract(p_seed);
  for (int j = -1; j <= 1; j++) {
    float fj = float(j);
    float kj = kc + fj;
    float valid = step(0.0, kj) * step(kj, p_cars - 0.5);
    float idx = p_dir >= 0.0 ? kj : (p_cars - 1.0 - kj);
    float carHash = hash21(vec2(fract(kj * 0.37) + 0.13, sFrac * 17.3));
    float jitter = (carHash - 0.5) * 0.16 * p_step;
    float age = p_time - p_t0 - idx * p_step - jitter;
    float grow = smoothstep(0.0, 0.42, age) * valid * (1.0 - p_gone);
    float shrink = mix(0.28 + 0.72 * grow, 1.0, softness);
    vec2 radius = vec2(0.47, 0.21) * p_beam * shrink;
    vec2 p = l - vec2(fj, -0.44);
    float e = length(p / max(radius, vec2(0.001)));
    float dq = (e - 1.0) * min(radius.x, radius.y) * cwq;
    // Dual headlight cones feeding into the wide ground pool.
    vec2 pL = l - vec2(fj - 0.21, -0.35);
    vec2 pR = l - vec2(fj + 0.21, -0.35);
    vec2 rSub = vec2(0.24, 0.14) * p_beam * shrink;
    float eSub = min(length(pL / max(rSub, vec2(0.001))), length(pR / max(rSub, vec2(0.001))));
    float glowing = max(1.0 - smoothstep(0.0, 1.0, e), (1.0 - smoothstep(0.0, 1.0, eSub)) * 0.85) * 0.78 * grow;
    float hard = fillw(dq, 0.05) * step(0.04, grow);
    vec3 poolRgb = mix(inked(c0, dq), c0, softness);
    acc = over(acc, poolRgb, mix(hard, glowing, softness) * valid * step(0.005, p_beam));
  }
  return acc;
}`,
});

/** The parked cars themselves, drawn as front-view outlines: body, cabin, mirrors, grille bar and wheels. c0 is the line. */
export const carBodies = defineShape({
  name: 'car-bodies',
  about: 'A row of car fronts as outlines: body, cabin, mirrors, grille and wheels, one per cell. weight is the line thickness.',
  params: { cars: 6, edge: 0.5, weight: 1, seed: 0 },
  glsl: `vec4 shape(vec2 uv) {${CELLS}
  float valid = step(0.0, kc) * step(kc, p_cars - 0.5);
  float carHash = hash21(vec2(fract(kc * 0.37) + 0.13, fract(p_seed) * 17.3));
  float cabH = 0.065 + (carHash - 0.5) * 0.04;
  float cabW = 0.24 + (carHash - 0.5) * 0.04;
  vec2 b1 = abs(l - vec2(0.0, -0.02)) - vec2(0.37, 0.19);
  float body = length(max(b1, 0.0)) + min(max(b1.x, b1.y), 0.0) - 0.06;
  vec2 b2 = abs(l - vec2(0.0, 0.24 + cabH)) - vec2(cabW, cabH);
  float cabin = length(max(b2, 0.0)) + min(max(b2.x, b2.y), 0.0) - 0.05;
  float w = 0.046 * p_weight;
  float line = stroke(min(body, cabin) * cwq, w * cwq);
  vec2 mir = abs(vec2(abs(l.x) - (cabW + 0.08), l.y - 0.20)) - vec2(0.042, 0.022 * max(p_weight, 0.5));
  float mirrors = fillw(max(mir.x, mir.y) * cwq, 0.03);
  vec2 g = abs(l - vec2(0.0, 0.04)) - vec2(0.11, 0.022 * p_weight);
  float grille = fillw(max(g.x, g.y) * cwq, 0.03);
  vec2 wl = abs(vec2(abs(l.x) - 0.30, l.y + 0.29)) - vec2(0.075, 0.055);
  float wheels = fillw(max(wl.x, wl.y) * cwq, 0.03);
  float a = max(max(line, mirrors), max(grille, wheels)) * valid * step(0.001, p_weight);
  return vec4(c0, a);
}`,
});

/** A tapered light-sweep diamond glint that runs along the row with the headlight wake. */
export const carWave = defineShape({
  name: 'car-wave',
  about: 'A tapered diamond light sweep that runs along a row with the wake: soft halo with a hot glint, or an inked diamond in flat styles.',
  params: { heat: 1 },
  glsl: `vec4 shape(vec2 uv) {
  float x = abs(uv.x);
  float y = abs(uv.y);
  float r = length(vec2(x * 1.1, y * 0.95));
  float softGlow = (1.0 - smoothstep(0.0, 1.0, r)) * 0.55;
  float softBeam = pow(1.0 - smoothstep(0.0, 0.55, x), 2.2) * (1.0 - smoothstep(0.15, 0.95, y));
  float softH = (1.0 - smoothstep(0.0, 0.95, x)) * pow(1.0 - smoothstep(0.0, 0.22, y), 2.0) * 0.7;
  float soft = clamp(max(softGlow, max(softBeam, softH)), 0.0, 1.0);
  float flatD = (x / 0.34 + y / 0.9 - 1.0) / length(vec2(1.0 / 0.34, 1.0 / 0.9));
  float s = clamp(EDGE * 1.2, 0.0, 1.0);
  float a = mix(fill(flatD), soft * 0.92, s);
  vec3 rgb = mix(c0, c1, p_heat * (1.0 - smoothstep(0.0, 0.45, r)));
  return vec4(mix(inked(rgb, flatD), rgb, s), a);
}`,
});
