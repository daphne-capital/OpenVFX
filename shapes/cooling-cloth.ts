import { defineShape } from '../core/define.ts';

// All three passes use the same inverse drape so each stitch and hot thread stays on its fold.
export const thermalWeave = defineShape({
  name: 'thermal-weave',
  about: 'A pleated swatch, a receding temperature field and a running stitch in cloth coordinates.',
  params: { layer: 0, phase: 0, folds: 3, sag: 0.12, depth: 0.65, threads: 18, heat: 1, slope: 0.22, fringe: 0.12 },
  glsl: `vec4 shape(vec2 uv) {
  float x = uv.x - 0.084*uv.y + 0.03*sin(4.1*uv.y + p_phase);
  float angle = (x + 0.046*sin(3.2*uv.y + 2.5*x + p_phase) - 0.055*x*uv.y)*3.14159*p_folds + p_phase;
  float fold = sin(angle) + 0.24*sin(2.0*angle + 0.8);
  float y = uv.y + p_sag*(0.45 - 1.45*x*x) - 0.074*p_depth*fold - 0.05*x;
  vec2 q = vec2(x, y);
  vec2 edge = abs(q) - vec2(0.785, 0.565);
  float cloth = length(max(edge + 0.035, 0.0)) + min(max(edge.x, edge.y) + 0.035, 0.0) - 0.035;
  float strand = (x + 0.15*min(y + 0.55, 0.0))*p_threads*0.78;
  float ends = p_fringe*(0.84 + 0.16*sin(floor(strand)*4.87 + p_phase));
  float tassel = max((abs(fract(strand)-0.5)-0.34)/(p_threads*0.78), max(y+0.51, -0.56-y-ends));
  float silhouette = min(cloth, max(tassel, abs(x)-0.764));
  float grain = sin(6.28318*x*p_threads)*cos(6.28318*y*p_threads);
  float relief = clamp(0.49 + 0.38*fold + 0.115*cos(angle*2.0) + 0.07*grain, 0.0, 1.0);
  float shade = mix(0.73, 0.37 + 0.67*relief, p_depth) + 0.056*grain;
  if (p_layer < 0.5) {
    vec3 dye = mix(c0, c1, 0.12 + 0.48*relief);
    dye = mix(dye, c2, 0.19*smoothstep(0.58,0.98,relief));
    float hem = 1.0 - smoothstep(0.008, 0.021, abs(cloth+0.082));
    dye *= shade * (0.79 - 0.32*hem);
    return vec4(inked(dye, silhouette*1.9), fillw(silhouette, 0.23));
  }
  if (p_layer < 1.5) {
    // The hem cools first. Valleys retain narrow tongues of heat after the crests go dark.
    float exposed = x + p_slope*y + 0.43*y*y - 0.14*fold + 0.032*grain;
    float temp = clamp((1.0 - exposed - 2.16*pow(1.0-p_heat, 1.24))*0.62, 0.0, 1.0)*smoothstep(0.0,0.16,p_heat);
    vec3 hot = mix(c0, c1, smoothstep(0.02, 0.64, temp));
    float peak = smoothstep(0.43, 0.94, temp);
    hot = mix(hot, c2, peak*0.72)*(1.0+0.18*peak);
    float body = smoothstep(0.0, 0.32, temp);
    if (EDGE < 0.2) body = step(0.09, temp);
    return vec4(hot*(shade+0.1), fillw(cloth+0.025, 0.16)*body);
  }
  float run = edge.x > edge.y ? y : x;
  float dash = (abs(fract(run*p_threads*0.66)-0.5)-0.31)/(p_threads*0.66);
  float seam = max(abs(cloth+0.054)-max(0.013, PIXEL*0.53),dash);
  vec3 silk = mix(c0, c1, 0.46 + 0.45*relief);
  return vec4(mix(silk, c2, 0.23)*(0.65+0.48*shade), fillw(seam, 0.085));
}`,
});
