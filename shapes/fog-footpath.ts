import { defineShape } from '../core/define.ts';

// Depth runs from the near lip to the vanishing point. Both banks follow the
// same bend as the stones, even when the game hides the scenery.
const trail = `
float trailX(float z) {
  return p_bend * (sin(z * 7.6 - 0.8) * (0.97 - z * 0.48) + 0.24 * z);
}
float trailR(float z) {
  return p_span * (0.13 + 0.87 * pow(1.0 - z, 1.35));
}`;
const common = { bend: 0.18, span: 0.38, salt: 1, veil: 1 };

export const footway = defineShape({
  name: 'fog-footway',
  about: 'A worn trail with irregular shoulders, bevelled flagstones and chips of rock.',
  params: { ...common, flags: 0, courses: 10, front: 1.32 },
  glsl: `${trail}
vec4 shape(vec2 uv) {
  float z = clamp((uv.y + 0.85) / 1.62, 0.0, 1.0);
  float x = uv.x - trailX(z);
  float w = trailR(z);
  float grit = vnoise(uv * vec2(29.0, 56.0) + p_salt);
  float edge = abs(x) - w * (0.95 + 0.23 * grit);
  float ends = max(-0.85 - uv.y + (grit - 0.5) * 0.07, uv.y - 0.77);
  float erase = (1.0 - p_veil) * 1.23 - z - 0.12 + 0.09 * grit;
  float d = max(max(edge, ends), max(erase, z - p_front - 0.09 + 0.04 * grit));
  if (p_flags < 0.5) {
    float verge = smoothstep(0.58, 1.04, abs(x) / w);
    vec3 soil = mix(c0, c1, 0.16 + grit * 0.29 + z * 0.23);
    soil = mix(soil, c2, verge * (0.24 + 0.45 * grit));
    return vec4(inked(soil, d * 3.0), fillw(d, 0.18));
  }
  // Foreshortened courses. Offset the joints rather than stamping a grid.
  float row = p_courses * (0.48 * z + 0.52 * z * z);
  float id = floor(row);
  float r = hash21(vec2(id, p_salt));
  float localX = x / w + (r - 0.5) * 0.18;
  float split = (r - 0.5) * 0.64 + 0.13 * (fract(row) - 0.5);
  float side = step(split, localX);
  float joint = mix(-0.80, split, side);
  float farEdge = mix(split, 0.80, side);
  if (r > 0.64 || z > 0.68) { joint = -0.76; farEdge = 0.76; side = 0.0; }
  float chip = hash21(vec2(id + p_salt, side + 0.27));
  vec2 q = vec2((localX - (joint + farEdge) * 0.5) / (farEdge - joint), fract(row) - 0.5);
  q.y += q.x * (chip - 0.5) * 0.26;
  vec2 b = abs(q) - vec2(0.44, 0.39);
  float slab = max(max(b.x, b.y), (b.x + b.y + 0.13) * 0.71) + (grit - 0.5) * 0.09;
  float face = smoothstep(-0.32, -0.23, q.y);
  vec3 stone = mix(c1, c0, 0.11 + 0.32 * chip + 0.2 * z);
  stone = mix(c2, stone, face);
  stone = mix(stone, c0, smoothstep(0.23, 0.37, q.y) * 0.85);
  float sd = max(d, slab * 0.16);
  return vec4(inked(stone, sd * 6.0), fillw(sd, 0.065));
}`,
});

export const splittingMist = defineShape({
  name: 'footpath-mist',
  about: 'Wind scallops the inside of two banks as an opening travels along the footpath.',
  params: { ...common, front: 0, gap: 0.15, drift: 0, billows: 4, fringe: 0 },
  glsl: `${trail}
vec4 shape(vec2 uv) {
  float z = clamp((uv.y + 0.85) / 1.62, 0.0, 1.0);
  float x = uv.x - trailX(z);
  float open = smoothstep(z - 0.17, z + 0.26, p_front);
  vec2 coord = vec2(uv.x - sign(x) * open * 0.22, uv.y) * vec2(0.84, 1.62) * p_billows;
  coord += vec2(p_salt, p_drift) + p_fringe * 8.35;
  float n = fbm(coord + 0.27 * vnoise(coord.yx + p_drift));
  float fold = vnoise(coord * 2.1 - vec2(p_drift, 0.0));
  float cloud = n * 0.78 + fold * 0.22;
  float outer = length(vec2(uv.x, uv.y * 1.07)) - 0.77 + 0.09 * sin(uv.y * 8.0 + p_salt + 1.8 * uv.x);
  float inner = mix(-0.26, trailR(z) + p_gap, open) - abs(x);
  float rim = max(outer, inner) + (0.48 - cloud) * 0.48 + (1.0 - p_veil) * 1.12;
  float d = rim + p_fringe * (0.23 - 0.12 * fold);
  float sun = cloud + 0.15 * uv.y + 0.18 * smoothstep(-0.18, 0.06, inner);
  float tone = EDGE > 0.2 ? smoothstep(0.25, 0.81, sun) : floor(clamp(sun, 0.0, 0.99) * 5.0) * 0.25;
  vec3 mist = mix(mix(c2, c1, min(tone * 1.6, 1.0)), c0, max(0.0, tone * 2.0 - 1.0));
  float a = EDGE > 0.2 ? (1.0 - smoothstep(-0.21, 0.09, d)) * (0.52 + 0.47 * tone) : fillw(d, 0.23);
  return vec4(inked(mist, d * 2.5), a);
}`,
});
