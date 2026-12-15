// Shapes for vehicle.sentient-worlds: a side view of living grassland that swells into domes and sinks back.
import { defineShape } from '../core/define.ts';

/**
 * A slab of grassland seen from the side. Its top edge is a row of shallow domes, each of which swells and sinks once
 * per `beats` over the layer's period, a little later than its neighbour by `roll` (a wave rolling across the plain).
 * The rim of the grass is c0, the body c1, and c2 is the dawn light on the crests and the river glinting in the
 * valleys. The slab narrows to nothing at both ends, so it never ends in a hard side. `domes` and `beats` are whole
 * numbers, so the loop closes.
 */
export const plainsLand = defineShape({
  name: 'plains-land',
  about: 'Grassland in side view: a row of shallow domes that swell and sink in a wave, a grass rim, dawn light on the crests and a river in the valleys.',
  params: { swell: 0.7, base: -0.25, domes: 4, beats: 1, roll: 0.6, rim: 0.1, river: 0.6, lit: 0.8, dim: 0 },
  glsl: `vec3 plainsRidge(float x) {
  float cells = max(p_domes, 1.0);
  float g = (x * 0.5 + 0.5) * cells;
  float k = floor(g);
  float f = g - k;
  float bump = pow(max(sin(3.14159265 * f), 0.0), 1.4);
  float amp = 0.65 + 0.35 * hash21(vec2(k, floor(PLAY * 91.0)));
  float xc = (k + 0.5) / cells;
  float breath = 0.5 - 0.5 * cos(6.2831853 * (p_beats * U - p_roll * xc));
  float tap = 1.0 - pow(abs(x), 4.0);
  float life = amp * (0.22 + 0.78 * breath) * bump;
  return vec3(tap * (p_base + p_swell * life), life, bump);
}

vec4 shape(vec2 uv) {
  float x = uv.x;
  float y = uv.y;
  vec3 r = plainsRidge(x);
  float top = r.x;
  float bot = -0.75 + 0.85 * pow(abs(x), 6.0);
  float d = max(y - top, bot - y);
  float depth = top - y;
  float rimMix = 1.0 - smoothstep(0.0, p_rim, depth);
  vec3 col = mix(c1, c0, rimMix);
  float crest = smoothstep(0.15, 0.7, r.y) * smoothstep(0.0, p_rim * 2.5, depth < 0.0 ? 1.0 : p_rim * 2.5 - depth);
  col = mix(col, c2, crest * p_lit);
  col = mix(col, INK, p_dim);
  vec3 body = inked(col, d);
  float valley = r.z - p_river * 0.35;
  float rd = max(abs(y - (top - p_rim - 0.07)) - 0.022, valley * 0.7);
  float stream = fillw(rd, 0.06) * step(0.001, p_river) * step(d, -0.02);
  body = mix(body, c2, stream);
  return vec4(body, fill(d));
}`,
});

/**
 * Haze lying over the valleys: a few long thin lenses of mist that drift sideways and thicken and thin as the plain
 * sinks and swells (thickest when it is sunk, thinnest at the top of the swell). c0 is the mist, c1 tints its edge.
 */
export const plainsHaze = defineShape({
  name: 'plains-haze',
  about: 'Long thin lenses of mist that drift across the lower slopes and thin out as the plain swells.',
  params: { depth: 1, beats: 1, low: -0.6, high: 0.1, drift: 1 },
  glsl: `vec4 shape(vec2 uv) {
  float d = 9.0;
  float tint = 0.0;
  for (int i = 0; i < 5; i++) {
    float fi = float(i);
    float h1 = hash21(vec2(fi, 3.0));
    float h2 = hash21(vec2(fi, 7.0));
    float h3 = hash21(vec2(fi, 11.0));
    float turn = 6.2831853 * (U * (fi < 2.5 ? 1.0 : -1.0) + h1);
    float cx = 0.28 * sin(turn) * p_drift + (fi / 4.0 - 0.5) * 0.7;
    float cy = mix(p_low, p_high, (fi + 0.5) / 5.0);
    float wx = 0.18 + 0.14 * h2;
    float sunk = 0.5 + 0.5 * cos(6.2831853 * p_beats * U);
    float hy = p_depth * (0.07 + 0.06 * h3) * (0.4 + 0.6 * sunk) * (0.8 + 0.2 * sin(turn * 2.0));
    vec2 q = vec2((uv.x - cx) / wx, (uv.y - cy) / max(hy, 0.004));
    float di = (length(q) - 1.0) * min(wx, hy);
    tint = mix(tint, fi / 4.0, step(di, d));
    d = min(d, di);
  }
  return vec4(mix(c0, c1, tint * 0.35), fillw(d, 0.1));
}`,
});
