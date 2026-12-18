import { defineShape } from '../core/define.ts';

// The upper lip remains pinned to the bough while the deeper lobes swing away from it.
export const snowPendant = defineShape({
  name: 'wind-snow-pendant',
  about: 'A scalloped pocket of packed snow with a curled lip and an icy undercut.',
  params: { bend: 0, handed: 1, bulk: 1, fold: 0.2 },
  glsl: `float pillow(vec2 p, vec2 centre, vec2 radii) {
  return (length((p - centre) / radii) - 1.0) * min(radii.x, radii.y);
}
float settleSnow(float a, float b) {
  float h = max(0.0, 0.085 - abs(a-b));
  return min(a,b) - h*h / 0.34;
}
vec4 shape(vec2 uv) {
  float depth = clamp((0.63 - uv.y) / 1.38, 0.0, 1.0);
  vec2 p = vec2((uv.x - p_bend * depth * (0.48 + 0.52 * depth)) * p_handed / p_bulk,
                uv.y - 0.23 * p_bend * p_bend * depth);
  float top = pillow(p, vec2(-0.11,0.57), vec2(0.45,0.25));
  top = settleSnow(top, pillow(p, vec2(0.31,0.47), vec2(0.29,0.23)));
  float d = settleSnow(top, pillow(p, vec2(0.0,0.22), vec2(0.48,0.36)));
  d = settleSnow(d, pillow(p, vec2(-0.33,0.06), vec2(0.24,0.32)));
  d = settleSnow(d, pillow(p, vec2(0.28,-0.07), vec2(0.23,0.29 + p_fold * 0.45)));
  d = settleSnow(d, pillow(p, vec2(-0.06,-0.22), vec2(0.30,0.40 + p_fold * 0.55)));
  d = settleSnow(d, pillow(p, vec2(-0.09,-0.43 - p_fold * 0.44), vec2(0.245,0.25)));
  float lip = p.y - 0.18 + 0.13 * cos(p.x * 8.0 - 0.5) - 0.18 * p.x;
  float shelf = p.y + 0.30 + 0.23 * cos(p.x * 7.0 + 0.9) - p_fold * p.x;
  float soft = 0.012 + EDGE * 0.13;
  vec3 col = mix(c1,c0,smoothstep(-soft,soft,shelf));
  col = mix(col,c2,smoothstep(-soft,soft,lip));
  float rim = pillow(p, vec2(-0.21,-0.19),vec2(0.058,0.13));
  col = mix(col,c2,fillw(rim,0.09));
  return vec4(inked(col,d),fillw(d,0.42));
}`,
});
