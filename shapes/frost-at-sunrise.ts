import { defineShape } from '../core/define.ts';

export const dawnDisk = defineShape({
  name: 'dawn-disk',
  about: 'A low sun cut by the horizon, with alternating tapered shafts and a warm aureole.',
  params: { horizon: 0, reach: 0.8 },
  glsl: `vec4 shape(vec2 uv) {
  float r = length(uv);
  float a = atan(uv.y, uv.x + 0.0001);
  float ray = abs(sin(9.0 * a));
  float tip = 0.51 + (0.34 + 0.11 * cos(9.0 * a)) * p_reach;
  float beam = max(max((ray - 0.43) * r * 0.112 + 0.048 * (r - 0.54), r - tip), 0.51 - r);
  float d = max(p_horizon - uv.y, min(r - 0.45, beam));
  float haze = halo(max(0.0, r - 0.38), 0.48) * fill(p_horizon - uv.y);
  vec3 sun = mix(c0, c1, 0.56 * smoothstep(-0.38, 0.42, uv.y));
  vec3 rgb = mix(c0, sun, fill(r - 0.45));
  return vec4(inked(rgb, d * 4.0), max(fillw(d, 0.15), EDGE * 0.46 * haze));
}`,
});

// Both passes use the same chipped outline so the frost follows each tilted facet.
export const rimedStone = defineShape({
  name: 'rimed-stone',
  about: 'A split boulder with an optional pass for the serrated rind of ice on its upper planes.',
  params: { slope: 0, seam: 0, crust: 0.2, frost: 0, sweep: 0 },
  glsl: `vec4 shape(vec2 uv) {
  float x = uv.x;
  float y = uv.y;
  float top = min(0.63 + p_slope*x, min(1.18 + 1.12*x, 1.09 - 0.88*x));
  float below = top - y;
  float side = max(abs(x + y * 0.08) - 0.91, max(0.72*abs(x) - y - 1.12, -0.81 - y - 0.07*x));
  float d = max(side, -below);
  float seam = x - p_seam + 0.31*y - 0.18*abs(y + 0.08);
  float notch = y + 0.27 + 0.45*x;
  float plane = step(0.0, seam) * 0.27 + step(0.0, notch) * 0.18;
  plane += 0.36 * step(0.0, y + 0.94*x - 0.54) + 0.1 * step(0.0, x + 0.6 + y * 0.3);
  float cleft = fillw(abs(seam) - 0.015 - 0.035 * max(0.0,y), 0.1) * smoothstep(-0.45,0.36,y);
  vec3 rock = mix(c0, c1, plane) * (0.46 + 0.42 * plane - 0.25 * cleft);
  rock = mix(rock, c2, 0.27 * fillw(below - 0.31, 0.12));
  if (p_frost < 0.5) return vec4(inked(rock, d), fill(d));
  float cell = 8.0 * x + p_seam * 9.0 + 0.29 * sin(18.0*x);
  float tooth = 1.0 - abs(fract(cell) * 2.0 - 1.0);
  float grain = hash21(vec2(floor(cell), p_slope + 0.3));
  float spike = tooth * (0.02 + grain * 0.11);
  float skirt = p_crust * (0.65 + 0.51 * grain + 0.31 * tooth);
  float ice = max(side + 0.018, max(-below - spike, below - skirt));
  float glint = 1.0 - smoothstep(0.0, 0.38, abs(x - p_sweep + 0.42 * below));
  float cut = step(below, skirt * (0.32 + 0.35 * tooth));
  vec3 frost = mix(c0, c1, 0.22 + 0.28 * grain + 0.46 * cut);
  frost = mix(frost, c2, glint * 0.67);
  return vec4(inked(frost, ice * 3.0), fillw(ice, 0.16));
}`,
});

export const rimeFlash = defineShape({
  name: 'rime-flash',
  about: 'A sharp four-point reflection surrounded by a compact soft flare.',
  params: {},
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = abs(uv) * vec2(1.18, 1.0);
  float d = min(q.x,q.y) - 0.29 * pow(max(0.0, 1.0 - max(q.x,q.y)), 2.0);
  d = min(d, length(uv) - 0.21);
  float edge = max(d, max(q.x,q.y) - 0.95);
  vec3 shine = mix(c0,c1,smoothstep(0.27,0.9,length(uv)));
  return vec4(mix(shine,c1,0.72*smoothstep(-0.04,0.018,edge)), max(fillw(edge-0.025,0.18), EDGE*0.72*halo(length(uv),0.54)));
}`,
});
