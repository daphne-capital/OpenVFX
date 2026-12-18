import { defineShape } from '../core/define.ts';

/** Overlapping billows in a strip of sky. Only the nearest cells can touch this pixel. */
export const cloudAscent = defineShape({
  name: 'cloud-ascent',
  about: 'A bank of cumulus with a scalloped crown, a long shadow shelf and small sunlit curls.',
  params: { level: 0, span: 0.4, height: 1, offset: 0, salt: 0, curl: 1, light: 0.2, haze: 0.1 },
  glsl: `float bankJoin(float a, float b, float k) {
  float overlap = max(k - abs(a - b), 0.0);
  return min(a,b) - overlap * overlap * 0.25 / k;
}
vec4 shape(vec2 uv) {
  if (p_span <= 0.0) return vec4(c0, 0.0);
  vec2 q = vec2(uv.x * ASPECT - p_offset, (uv.y - p_level) / p_height) / p_span;
  float seed = PLAY * 19.0 + p_salt;
  float cell = floor(q.x + 0.5);
  float body = 4.0;
  float face = 4.0;
  float shade = 4.0;
  for (int i = -1; i <= 1; ++i) {
    float id = cell + float(i);
    vec2 h = vec2(hash21(vec2(id, seed)), hash21(vec2(seed + 3.0, id)));
    float swell = 0.5 + 0.5 * sin(id * 1.72 + seed);
    float ridge = sin(id * 0.89 + seed * 2.3);
    float r = 0.26 + 0.29 * h.x + 0.36 * swell + 0.1 * ridge;
    vec2 d = q - vec2(id + 0.28 * (h.y - 0.5), 0.42 * r - 0.23 + 0.26 * ridge + 0.23 * (swell - 0.5));
    float dome = length(d) - r;
    float lip = length(d - vec2(-0.52 * r, 0.34 * r)) - r * (0.37 + 0.2 * h.y) * p_curl;
    float base = length((d + vec2(-0.18, 0.27 * r)) * vec2(0.77, 1.56)) - 0.85 * r;
    body = bankJoin(body, bankJoin(min(lip, dome), base, 0.14), 0.1);
    face = bankJoin(face, min(length(d + vec2(0.06, 0.17)) - r, length(d + vec2(0.52 * r, -0.13 * r)) - 0.46 * r * p_curl), 0.12);
    shade = bankJoin(shade, length((d - vec2(0.17, -0.62 * r)) * vec2(0.72, 1.35)) - 0.65 * r, 0.15);
  }
  float soft = 0.015 + 0.23 * EDGE;
  float shadow = 1.0 - smoothstep(-soft, soft, shade);
  float sun = smoothstep(-p_light - soft, -p_light + soft, face);
  vec3 col = mix(mix(c0, c1, shadow), c2, sun * 0.72);
  float dist = body * p_span * min(1.0, p_height);
  float cover = max(fillw(dist, p_span * 0.45), EDGE * 0.55 * halo(max(0.0, dist), p_haze * p_span));
  return vec4(inked(col, dist * 2.7), cover);
}`,
});
