import { defineShape } from '../core/define.ts';

/** A clipped, weathered slab with a chisel fracture and a vein on the sunward plane. */
export const thawStone = defineShape({
  name: 'thaw-stone',
  about: 'An angular glacial erratic with a broad broken foot and mineral seams.',
  params: { grain: 1 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = uv;
  float grit = vnoise(uv * 13.0 + PLAY * 16.0);
  float d = max(abs(q.x - 0.04 * q.y) - 0.87, abs(q.y - 0.02) - 0.76);
  d = max(d, max(dot(q, vec2(-0.77,0.64)) - 0.79, dot(q,vec2(0.64,0.77)) - 0.75));
  d = max(d, max(dot(q, vec2(-0.8,-0.6)) - 0.82, dot(q,vec2(0.82,-0.57)) - 0.79));
  d += (grit - 0.5) * 0.065 * p_grain;
  float ridge = 0.31 - 0.21*q.x - 0.4*max(-q.x - 0.28,0.0);
  float side = q.x - 0.39 + 0.37*abs(q.y - 0.21);
  float foot = -q.y - 0.48 + 0.35*abs(q.x + 0.15);
  vec3 rock = mix(c0,c1,0.28);
  rock = mix(rock, c1, step(ridge,q.y));
  rock = mix(rock, c2, 0.55*step(0.58 - 0.14*q.x,q.y));
  rock = mix(rock, c0*0.57, step(0.0,side)*step(q.y,0.68-q.x*0.86));
  rock *= 1.0 - 0.36*step(0.0,foot);
  rock *= 0.84 + 0.27*grit*p_grain + 0.12*step(0.56,vnoise(q*5.0+PLAY));
  float cut = q.x + 0.18 + q.y*0.36 - 0.65*max(0.0,q.y-0.08) + 0.8*max(0.0,-q.y-0.1);
  float seam = max(abs(cut) - 0.028, -0.32-q.y);
  rock *= 1.0 - 0.62*fillw(seam,0.08);
  rock = mix(rock,c2,0.54*fillw(max(abs(cut-0.052)-0.018,0.12-q.y),0.08));
  float vein = abs(q.y - 0.32*q.x + 0.28 + 0.035*grit) - 0.023;
  rock = mix(rock,c1,0.62*fillw(max(vein,q.x+0.29),0.1));
  return vec4(inked(rock,d), fillw(d,0.32));
}`,
});

/** Undercut the shelf, leaving water-laden teeth attached to its lower edge. */
export const thawShelf = defineShape({
  name: 'thaw-shelf',
  about: 'A bevelled ice shelf that thins to a wet lip with hanging icicles.',
  params: { melt: 0 },
  glsl: `vec4 shape(vec2 uv) {
  float x = uv.x;
  float y = uv.y;
  float lower = -0.16 + 0.47*p_melt + 0.05*sin(11.0*x + 4.0*p_melt);
  float top = 0.48 - 0.05*x;
  float flank = abs(x) - 0.92 + 0.14*abs(y-0.26);
  float d = max(flank,max(y-top,lower-y));
  float tooth = abs(fract(x*2.7 + 0.5) - 0.5) / 2.7;
  float tip = lower - (0.52+0.18*cos(8.0*x + 1.8))*(1.0-0.51*p_melt);
  float icicle = max(max(tooth - 0.032 - 0.14*(y-tip), tip-y), max(y-lower-0.07,abs(x)-0.83));
  d = min(d,icicle);
  float facet = step(0.57,fract(x*2.2-y*0.46));
  vec3 ice = mix(c1*0.66,c0,0.38 + 0.58*facet);
  ice = mix(ice,mix(c0,c2,0.36),smoothstep(top-0.19,top-0.14,y));
  ice = mix(ice,c2,0.7*fillw(abs(lower-y)-0.034,0.09));
  float sheen = abs(fract(1.9*x-0.34*y-0.52*p_melt)-0.5);
  ice = mix(ice,c2,0.74*fillw(sheen-0.044,0.13));
  return vec4(inked(ice,d*1.7),fillw(d,0.18));
}`,
});
