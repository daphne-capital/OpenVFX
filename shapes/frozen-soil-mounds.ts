import { defineShape } from '../core/define.ts';

// The soil, its rime and its projection all sample the same seeded skyline.
export const frostHeave = defineShape({
  name: 'frost-heave',
  about: 'A broken earthen dome, the shelf of rime on its crest or the low sun projection of the same ridge.',
  params: { layer: 1, grain: 1, crust: 0.32, lean: 0.5, sun: 0.5 },
  glsl: `vec4 shape(vec2 uv) {
  bool isShadow = p_layer < 0.5;
  vec2 q = uv * (isShadow ? vec2(2.0, -1.26) : vec2(1.1, 1.18));
  if (isShadow) q.x -= p_lean * max(q.y, 0.0);
  float x = q.x;
  float seed = p_grain;
  float arch = max(0.0, 1.0 - x*x);
  float lump = vnoise(vec2(x*4.7, seed));
  float grit = vnoise(vec2(x*18.0, seed + 5.0));
  float crown = arch * (0.66 + 0.33*lump + 0.14*grit + 0.12*x*sin(seed));
  float foot = -0.19*arch + 0.12*(grit - 0.5) + 0.055*(lump - 0.5);
  float d = max(abs(x)-0.985, max(q.y-crown, foot-q.y));
  if (isShadow) {
    float reach = clamp(q.y, 0.0, 1.0);
    float contact = smoothstep(0.06, 0.42, reach);
    vec3 shade = mix(c0, c1, 0.13 + 0.57*reach);
    shade = mix(shade, c2, 0.30*smoothstep(-0.13, 0.01, d));
    float density = 1.0 - EDGE*0.46*contact;
    return vec4(shade*(0.16 + 0.31*contact), density*fillw(d, 0.38));
  }
  float depth = crown-q.y;
  float chips = vnoise(vec2(13.0*x + 2.3*q.y, q.y*8.0) + seed);
  float slab = vnoise(vec2(5.1*x, 8.0*q.y - 1.7*x*x) + seed);
  float lit = clamp(0.53 - x*p_sun + 0.52*(slab-0.5), 0.0, 1.0);
  if (p_layer < 1.5) {
    float bed = q.y + 0.16*x*x + chips*0.075;
    float seam = smoothstep(0.034, 0.061, abs(bed - 0.21 - 0.085*lump));
    float crevice = smoothstep(0.025, 0.08, abs(x + 0.23 - 0.19*q.y + 0.095*(grit-0.5)));
    vec3 loam = mix(c0, c1, 0.52*lit + 0.26*step(0.62, chips));
    loam = mix(loam, c2, 0.58*step(0.65, slab)*lit);
    loam *= (0.48 + 0.48*lit) * (0.54 + 0.46*seam*crevice) * (0.74 + 0.26*smoothstep(foot, foot+0.21, q.y));
    float clods = smoothstep(0.62, 0.73, chips) * (1.0-smoothstep(0.04, 0.23, q.y));
    loam = mix(loam, c1, 0.41*clods);
    return vec4(inked(loam, d), fillw(d, 0.23));
  }
  float apron = p_crust * (0.54 + 0.64*lump + 0.34*grit) * sqrt(arch);
  float teeth = max(0.0, 1.0 - abs(fract(x*6.0 + seed)*2.0-1.0)*3.7);
  float lip = depth - min(apron + p_crust*teeth*grit*0.7, 0.58*(crown-foot));
  float ice = max(d-0.025, max(lip, abs(x)-0.92+0.07*lump));
  float band = smoothstep(-0.17, -0.03, lip + 0.065*(chips-0.5));
  vec3 snow = mix(c0, c1, 0.40*band + 0.39*(1.0-lit) + 0.16*step(0.6, chips));
  snow = mix(snow, c2, 0.86*smoothstep(-0.15, -0.02, lip));
  float gleam = 1.0 - smoothstep(0.015, 0.13, abs(x + p_sun - 0.23*depth));
  snow = mix(snow, c0, max(gleam, 1.0-smoothstep(0.03, 0.13, depth)));
  return vec4(inked(snow, ice*1.9), fillw(ice, 0.15));
}`,
});
