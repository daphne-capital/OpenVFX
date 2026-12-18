import { defineShape } from '../core/index.ts';

// Both sides sample the same impression. Invert their translations only after
// choosing the side of the fault, so even the sharp teeth close without a step.
const fault = `
float waxCut(float y) {
  return 0.16*y + 0.24*abs(y+0.16) - 0.065
    + 0.16*(abs(fract(3.7*y+0.35)-0.5)-0.25)
    + 0.075*(abs(fract(8.0*y)-0.5)-0.25);
}
float waxEdge(vec2 q) {
  float a = atan(q.y, q.x+0.00001);
  return length(q) - 0.67 - p_pool*(0.035*sin(5.0*a+6.28*PLAY)
    + 0.026*cos(8.0*a+2.0) + 0.014*sin(13.0*a+1.0));
}`;

export const waxImpression = defineShape({
  name: 'wax-impression',
  about: 'Two matching pieces of pooled wax with a raised lip and a pressed lily device.',
  params: { gap: 0.12, pool: 1, die: 0.48, crest: 1 },
  glsl: fault + `
float lily(vec2 v) {
  vec2 q = vec2(abs(v.x),v.y);
  float leaf = (q.x + 0.34*abs(q.y-0.29) - 0.21);
  vec2 b = q - vec2(0.40,0.05);
  float scroll = max(length(b)-0.27, 0.15-length(b-vec2(0.03,-0.09)));
  scroll = max(scroll, -q.y-0.085);
  float root = abs(q.x-0.17-0.44*q.y)-0.065;
  root = max(root, max(-0.28-q.y,q.y-0.095));
  float foot = q.x+0.59*abs(q.y+0.41)-0.16;
  float tie = length(vec2(max(q.x-0.255,0.0),q.y+0.225))-0.061;
  return min(min(leaf,min(scroll,root)),min(foot,tie));
}
vec4 shape(vec2 uv) {
  float x = uv.x-waxCut(uv.y);
  vec2 q = uv - vec2(sign(x)*p_gap,0.0);
  float d = waxEdge(q);
  float split = p_gap-abs(x);
  float edge = max(d,mix(-1.0,split,smoothstep(0.0,0.008,p_gap)));
  vec2 v = q/p_die;
  float r = length(v);
  float side = dot(v,vec2(-0.56,0.83));
  vec3 col = mix(c1*0.46,c0,0.56+0.22*side);
  // The pooled rim curls under at the outside and dips into the die on the inside.
  col = mix(col,c1*0.38,fillw(-d-0.043,0.08));
  col = mix(col,c2,stroke(d+0.078,0.026)*smoothstep(0.12,0.95,side));
  col = mix(col,c1*0.36,fillw((r-1.10)*p_die,0.1));
  col = mix(col,mix(c0,c2,0.44+0.42*side),fillw((r-1.025)*p_die,0.12));
  vec3 basin = mix(c1*0.61,c1,0.36-0.32*side);
  col = mix(col,basin,fillw((r-0.91)*p_die,0.1));
  col = mix(col,c2,stroke((r-0.838)*p_die,0.014));
  vec2 g = v/p_crest;
  float stamp = lily(g);
  float shade = lily(g + vec2(-0.038,0.068));
  col = mix(col,c1*0.25,fillw(shade*p_die,0.09));
  col = mix(col,mix(c0,c2,0.76+0.23*g.y),fillw(stamp*p_die,0.09));
  col = mix(col,c1*0.32,fillw(-split-0.021,0.04)*smoothstep(0.0,0.018,p_gap));
  return vec4(inked(col,edge),fillw(edge,0.24));
}`,
});

export const waxJoin = defineShape({
  name: 'wax-join',
  about: 'Hot lips on a fracture weld upward and cool behind the moving point.',
  params: { gap: 0.12, pool: 1, tip: 0, heat: 1 },
  glsl: fault + `
vec4 shape(vec2 uv) {
  float x = uv.x-waxCut(uv.y);
  vec2 q = uv - vec2(sign(x)*p_gap,0.0);
  float d = abs(x)-p_gap;
  float hot = 1.0-smoothstep(0.0,0.42,abs(uv.y-p_tip));
  float w = (0.018+0.052*hot)*p_heat;
  float edge = max(abs(d-0.5*w)-w,waxEdge(q)+0.012);
  return vec4(mix(c0,c1,hot),fillw(edge,0.06)*smoothstep(0.0,0.01,w));
}`,
});

export const waxGleam = defineShape({
  name: 'wax-gleam',
  about: 'A diagonal reflection passes across the stamp and catches on its upper right rim.',
  params: { pool: 1, scan: 0, shine: 1, star: 1, die: 0.48 },
  glsl: fault + `
vec4 shape(vec2 uv) {
  float t = uv.x-0.34*uv.y-p_scan;
  float band = min(abs(t)-0.068*p_shine,abs(t+0.125*p_shine)-0.014*p_shine);
  float ray = fillw(max(band,waxEdge(uv)+0.042),0.08);
  vec2 z = abs(uv - vec2(0.8,0.59)*p_die);
  float star = sqrt(z.x)+sqrt(z.y*0.73)-sqrt(0.17*p_star*p_shine);
  float gleam = fillw(star*0.35,0.05)*smoothstep(0.0,0.05,p_star);
  vec3 reflection = mix(c0,c2,0.33);
  vec3 spark = 1.5*c0 + 0.4*c1 + 0.45*c2;
  return vec4(mix(reflection,spark,gleam),max(gleam,ray*(EDGE<0.2 ? 0.78 : 0.54)));
}`,
});
