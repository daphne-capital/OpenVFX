import { defineShape } from '../core/index.ts';

// A contact impression has separate pressure pads, not a continuous hand silhouette.
export const rimeImpression = defineShape({
  name: 'rime-impression',
  about: 'Five pressure prints in a crystalline film, eroded from the heel of the palm.',
  params: { band: 0, splay: 1, grain: 24, rim: 0.05, thaw: 0, facets: 8, weight: 1 },
  glsl: `float rimePad(vec2 q, vec2 r) {
  return (length(q / r) - 1.0) * min(r.x, r.y);
}
float rimeFinger(vec2 q, vec2 a, vec2 b, float radius) {
  vec2 v = b - a;
  float t = dot(q - a, v) / dot(v, v);
  float d = length(q - a - v * clamp(t, 0.0, 1.0));
  float joint = min(abs(t - 0.31), abs(t - 0.69));
  float crease = 0.038 * (1.0 - smoothstep(0.0, 0.085, joint));
  return d - radius * (1.0 - 0.12 * t) + crease;
}
vec4 shape(vec2 uv) {
  vec2 q = uv + vec2(-0.056, 0.025);
  float s = p_splay;
  float d = rimePad(vec2(q.x, q.y + 0.167 + 0.19*q.x*q.x), vec2(0.40, 0.245));
  d = min(d, rimePad(rot2(-0.43) * (q - vec2(-0.19,-0.42)), vec2(0.195,0.328)));
  d = min(d, rimePad(rot2(0.29) * (q - vec2(0.154,-0.414)), vec2(0.203,0.302)));
  d = min(d, rimePad(vec2(q.x+0.022, q.y+0.579), vec2(0.248,0.129)));
  d = min(d, rimeFinger(q, vec2(-0.414,-0.285), vec2(-0.484-0.19*s,0.004), 0.097));
  d = min(d, rimeFinger(q, vec2(-0.282,0.105), vec2(-0.282-0.14*s,0.628), 0.079));
  d = min(d, rimeFinger(q, vec2(-0.07,0.148), vec2(-0.07-0.02*s,0.752), 0.082));
  d = min(d, rimeFinger(q, vec2(0.14,0.121), vec2(0.14+0.102*s,0.654), 0.076));
  d = min(d, rimeFinger(q, vec2(0.326,0.044), vec2(0.326+0.176*s,0.441), 0.065));

  vec2 ice = q * p_grain + PLAY * 15.0;
  float frost = vnoise(ice);
  float powder = vnoise(ice*2.9);
  float coarse = vnoise(ice*0.28);
  float grit = frost * 0.48 + powder * 0.27 + coarse * 0.25;
  d += (grit - 0.5) * 0.081;
  float melt = 0.51 + 0.25*q.y + 0.53*(coarse-0.5) + 0.5*(grit-0.5) - p_thaw;
  float cut = -melt * 0.32;
  if (p_band < 0.5) {
    float r = abs(d - 0.008) - p_rim * (0.28 + frost * 0.96);
    float crust = max(r, max(cut + 0.006, (0.36-grit)*0.16));
    vec3 shade = mix(c0, c1, smoothstep(0.32,0.66,grit));
    shade = mix(shade, c2, smoothstep(0.54,0.78,powder)*0.73);
    return vec4(inked(shade, crust*3.5), fillw(crust,0.08));
  }
  if (p_band < 1.5) {
    float fold = min(0.012 - abs(q.y + 0.121 + 0.045*sin(q.x*8.0)), 0.213 - abs(q.x-0.065));
    float thumb = min(0.014 - abs(length(q-vec2(-0.355,-0.536))-0.314), min(q.x+0.268,-q.y-0.194));
    float cleft = max(fold, thumb);
    float mark = max(max(d,cleft), max(cut, (0.205-grit)*0.22));
    float face = smoothstep(0.23,0.77,0.42*grit + 0.58*coarse + q.x*0.19);
    vec3 shade = mix(c0, c1, face);
    shade = mix(shade, c2, 0.65*smoothstep(0.45,0.81,frost));
    return vec4(inked(shade,d*2.5), fillw(mark,0.11)*p_weight);
  }
  // Small six-rayed crystals rooted in the fringe. Each one keeps its own orientation.
  vec2 cell = q * p_facets * 0.74 + PLAY * 5.0;
  vec2 grid = floor(cell);
  float seed = hash21(grid);
  vec2 f = rot2(seed * 3.14) * (fract(cell)-0.5);
  float spoke = min(abs(f.y), abs(abs(f.x)*0.866 - abs(f.y)*0.5));
  float reach = (0.21 + 0.23*seed) * smoothstep(-0.07,0.19,melt);
  float star = max(spoke-0.055, length(f)-reach);
  float flake = max(star/(0.74*p_facets), max(abs(d-0.047)-0.087,cut));
  return vec4(mix(c0,c1,seed),fillw(flake,0.028));
}`,
});
