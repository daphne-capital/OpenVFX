import { defineShape } from '../core/index.ts';

// All three coats use the same play seed so the crystalline rim fits the panes below it.
export const climbingRime = defineShape({
  name: 'climbing-rime',
  about: 'A serrated frost line travelling over a stationary lattice of split ice panes and fern crystals.',
  params: { level: 0, melt: 0, span: 0.7, teeth: 9, relief: 0.1, lip: 0.14, coat: 0, flakes: 5 },
  glsl: `float rimePeak(float x) {
  float i = floor(x);
  float t = fract(x);
  float a = hash21(vec2(i, PLAY * 13.0));
  float b = hash21(vec2(i + 1.0, PLAY * 13.0));
  return mix(a, b, t);
}
vec4 shape(vec2 uv) {
  float x = uv.x / p_span;
  float y = uv.y;
  float lane = x * p_teeth * 0.5 + PLAY * 4.0;
  float scallop = 1.0 - abs(fract(lane) * 2.0 - 1.0);
  float spine = 0.8 * scallop + 0.95 * rimePeak(lane * 2.0) + 0.4 * rimePeak(lane * 5.0);
  float ridge = p_level + p_relief * (spine - 1.27) - 0.16 * x*x;
  float foot = -0.82 + 0.10 * rimePeak(3.7 * lane) + p_melt * (1.92 + 0.17 * rimePeak(2.0 * lane));
  float side = 0.91 - 0.23 * abs(y) + 0.14 * (rimePeak(y * 14.0 + sign(x) * 4.0) - 0.5)
    + 0.10 * (rimePeak(y * 4.0 + sign(x) * 1.7) - 0.5);
  float outer = max((abs(x) - side) * p_span, foot - y);
  float depth = ridge - y;
  float d = max(outer, -depth);
  vec2 grid = vec2(lane * 0.78 + y * 1.12, y * 3.35 + PLAY * 3.0);
  vec2 cell = floor(grid);
  vec2 f = fract(grid);
  float split = f.x + f.y - 1.0;
  float facet = hash21(cell + vec2(step(0.0, split) * 7.7, 2.4));
  vec3 col = mix(c1, c0, 0.16 + 0.78 * facet);
  col = mix(col, c2, 0.44 * step(0.76, facet) + 0.32 * (1.0 - smoothstep(0.0, 0.48, depth)));
  if (p_coat > 0.5 && p_coat < 1.5) {
    float lace = p_lip * (0.48 + 0.85 * rimePeak(4.0 * lane + 2.7));
    d = max(d, depth - lace);
    col = mix(c1, c0, 1.0 - smoothstep(0.28, 1.0, depth / lace));
    col = mix(col, c2, 0.28 * step(0.68, facet));
    return vec4(col, fillw(d, 0.10));
  }
  if (p_coat > 2.5) {
    float slot = (x + 0.9) * p_flakes / 1.8;
    float phase = hash21(vec2(floor(slot), PLAY * 5.0));
    float spark = (0.5 + 0.5 * sin(12.0 * T + phase * 18.0)) * (1.0 - smoothstep(0.12, 0.65, p_melt));
    float cx = (floor(slot) + 0.33 + 0.34 * phase) * 1.8 / p_flakes - 0.9;
    float cy = p_level + 0.05 + 0.11 * phase - 0.14 * cx * cx;
    vec2 q = abs(vec2((x - cx) * p_span, y - cy));
    float star = min(q.x + 0.25 * q.y, q.y + 0.38 * q.x) - 0.023 * spark;
    float cut = max(max(-slot, slot - p_flakes), max(foot - y, -0.78 - cy));
    return vec4(mix(c1, c0, spark), fillw(max(cut, star), 0.018));
  }
  if (p_coat > 1.5) {
    float stalk = lane * 0.48 + y * 0.34;
    float k = floor(stalk);
    float h = fract(y * 1.23 + hash21(vec2(k, PLAY)));
    float s = abs(fract(stalk) - 0.5);
    float tine = abs(fract((h - 0.84 * s) * 4.0) - 0.5) * 0.25;
    float reach = 0.34 * (1.0 - h * h);
    float branch = max(tine - 0.042, max(s - reach, 0.18 - h));
    float stem = s - 0.068 * (1.0 - h);
    float vein = max(min(stem, branch), max(0.045 - h, h - 0.94));
    d = max(d, vein * 0.55);
    col = mix(c1, c0, 0.35 + 0.65 * h);
    return vec4(col, fillw(d, 0.036));
  }
  return vec4(inked(col, d), fillw(d, 0.18));
}`,
});
