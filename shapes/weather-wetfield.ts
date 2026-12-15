// Shapes for ground that takes the first rain: a cracked clay field, and the dark patches that soak into it.
// Both lie on the floor (use space: 'ground') and share one rounded field, so the patches are clipped exactly to the clay.
import { defineShape } from '../core/define.ts';

/** The rounded box the clay lies in: signed distance in units (SIZE is the quad's half-size in units). */
const BOX = `float boxD(vec2 q, vec2 h, float r) {
  vec2 d = abs(q) - h + r;
  return length(max(d, 0.0)) + min(max(d.x, d.y), 0.0) - r;
}`;

/**
 * A field of dry cracked clay: plates, each a little lighter or darker than the next, divided by thin cracks. The quad
 * is the field; its half-size is in units, so plates and cracks keep their real size whatever the field's shape.
 */
export const clayField = defineShape({
  name: 'clay-field',
  about: 'A rounded field of dry cracked clay: tinted plates cut by dark cracks. cell is the plate size in units, crack how strong the cracks are.',
  params: { cell: 0.9, crack: 1, dry: 0 },
  thin: '',
  glsl: `${BOX}
vec4 shape(vec2 uv) {
  // At the end the whole field draws back to nothing: its picture shrinks about its centre.
  float shrink = max(1.0 - p_dry, 0.001);
  vec2 q = uv * SIZE / shrink;
  float sMax = max(SIZE.x, SIZE.y);
  float dField = boxD(q, SIZE * 0.97, 0.12 * min(SIZE.x, SIZE.y)) * shrink / sMax;
  float inside = fill(dField) * step(0.02, 1.0 - p_dry);
  float soft = smoothstep(0.1, 0.4, EDGE);

  // Plates: the nearest and second nearest of jittered points, one per grid cell.
  vec2 g = q / p_cell + vec2(PLAY * 13.0, PLAY * 7.0);
  vec2 ip = floor(g);
  vec2 fp = fract(g);
  float f1 = 9.0;
  float f2 = 9.0;
  float tint = 0.0;
  float kind = 0.0;
  for (int j = -1; j < 2; j++) {
    for (int i = -1; i < 2; i++) {
      vec2 o = vec2(float(i), float(j));
      vec2 id = ip + o;
      vec2 pt = o + vec2(0.15) + 0.7 * vec2(hash21(id), hash21(id + 17.3));
      float d = length(pt - fp);
      if (d < f1) { f2 = f1; f1 = d; tint = hash21(id + 5.1); kind = hash21(id + 9.7); } else if (d < f2) { f2 = d; }
    }
  }
  float edgeD = (f2 - f1) * 0.5 * p_cell * shrink / sMax;
  float line = stroke(edgeD, 0.045 * min(1.0, 0.5 + 0.5 * p_crack) * shrink / sMax) * min(1.0, p_crack * 1.2);

  vec3 plate = mix(c0, c2, step(0.58, kind)) * (0.8 + 0.34 * tint);
  vec3 col = mix(plate, c1 * 0.55, line);
  float a = max(mix(1.0, 0.4, soft), line * mix(1.0, 0.9, soft));
  return vec4(inked(col, dField), inside * a);
}`,
});

/**
 * Dark patches of rain soaking into dust. Drop k (counting from p_first, up to 8 in one layer) lands at a place and a
 * moment worked out from k alone, so the effect can put a ring and a splash on exactly the same spot: the place is the
 * k-th point of a low-discrepancy sequence shifted by (p_ox, p_oy) and the moment follows the order, a little uneven.
 * Each patch opens from a dot, widens fast and then slowly, darkens as it soaks, and joins its neighbours.
 */
export const wetPatches = defineShape({
  name: 'wet-patches',
  about: 'Round wet patches opening one by one on a rounded field and joining; c0 is the soaked body, c1 the bright wet edge of a patch that is still spreading.',
  params: {
    first: 0, count: 8, total: 8, t0: 0.05, win: 0.5, grow: 0.25, reach: 0.8, dry: 0, ox: 0.3, oy: 0.6, rim: 1, dark: 0.85, grit: 0.25, flood: 0,
  },
  thin: '',
  glsl: `${BOX}
vec4 shape(vec2 uv) {
  float shrink = max(1.0 - p_dry, 0.001);
  vec2 q = uv * SIZE / shrink;
  float sMax = max(SIZE.x, SIZE.y);
  float dField = boxD(q, SIZE * 0.97, 0.12 * min(SIZE.x, SIZE.y)) * shrink / sMax;
  float inside = fill(dField) * step(0.02, 1.0 - p_dry);
  float soft = smoothstep(0.1, 0.4, EDGE);

  float keep = 1.0;
  float rimA = 0.0;
  float dMin = 9.0;
  for (int i = 0; i < 8; i++) {
    float on = step(float(i) + 0.5, p_count);
    float k = p_first + float(i);
    vec2 h = vec2(fract(p_ox + (k + 1.0) * 0.7548776662), fract(p_oy + (k + 1.0) * 0.5698402910));
    vec2 c = (h * 2.0 - 1.0) * SIZE * 0.82;
    float t = p_t0 + p_win * (k + 0.65 * fract((k + 1.0) * 0.6180339887)) / p_total;
    float born = step(0.0001, U - t) * on;
    float age = clamp((U - t) / p_grow, 0.0, 1.0);
    float g = 1.0 - pow(1.0 - age, 3.0);
    float own = 0.8 + 0.4 * hash21(vec2(k, 3.1));
    float r = p_reach * own * (0.05 + 0.95 * g) * born;
    float live = step(0.002, r);
    float rough = (vnoise(q * 2.2 + k * 7.1) - 0.5) * p_grit * r;
    float d = (length(q - c) + rough - r) * shrink / sMax + (1.0 - live) * 9.0;
    float a = fill(d);
    keep *= 1.0 - a * (0.55 + 0.45 * g);
    dMin = min(dMin, d);
    rimA = max(rimA, stroke(d, (0.05 + 0.035 * p_rim) * shrink / sMax) * mix(step(0.3, 1.0 - age * age), 1.0 - age * age, soft) * live);
  }

  // The last gaps between the patches soak through together.
  keep *= 1.0 - p_flood;
  float body = (1.0 - keep) * inside;
  vec3 wet = c0 * (1.0 - 0.58 * p_dark);
  float bodyA = body * mix(1.0, 0.45 + 0.5 * p_dark, soft);
  float rimK = rimA * inside * clamp(p_rim, 0.0, 1.0) * mix(1.0, 0.8, soft);
  float glowK = EDGE * 0.5 * clamp(p_rim, 0.0, 1.0) * rimA * inside;
  float alpha = max(max(bodyA, rimK), glowK);
  vec3 col = mix(inked(wet, max(mix(dMin, -1.0, p_flood), dField)), c1, clamp(max(rimK, glowK) / max(alpha, 0.0001), 0.0, 1.0));
  return vec4(col, alpha);
}`,
});
