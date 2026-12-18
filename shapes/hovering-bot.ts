import { defineShape } from '../core/index.ts';

// The pod spacing and the width of the hull match the overhead projection below.
export const patrolBot = defineShape({
  name: 'patrol-bot',
  about: 'A twin-engine scout with a wraparound faceplate and a sprung radio whip.',
  params: { x: 0, y: 0, unit: 1, bank: 0, look: 0, blink: 1, thrust: 1 },
  glsl: `float casing(vec2 q, vec2 b, float r) {
  vec2 v = abs(q) - b + r;
  return length(max(v, 0.0)) + min(max(v.x, v.y), 0.0) - r;
}
vec4 shape(vec2 uv) {
  vec2 q = (uv - vec2(p_x, p_y)) / p_unit;
  q = vec2(q.x + p_bank*q.y, q.y - p_bank*q.x);
  vec2 side = vec2(abs(q.x) - 0.71, q.y + 0.055);
  float pods = casing(side, vec2(0.144, 0.245), 0.113);
  float link = casing(vec2(q.x, q.y + 0.05), vec2(0.73, 0.092), 0.05);
  float shell = casing(q, vec2(0.572, 0.41), 0.306);
  vec2 stem = q - vec2(-0.19 - 0.2*(q.y-0.4), 0.49);
  float tip = length(q - vec2(-0.232, 0.61)) - 0.073;
  float mast = min(tip, casing(stem, vec2(0.027, 0.125), 0.019));
  float d = min(min(pods,link), min(shell,mast));
  vec3 paint = mix(c1, c2, fillw(tip, 0.04));
  vec3 metal = mix(c1, c2, smoothstep(-0.18, 0.12, side.y));
  metal = mix(metal, c0, fillw(abs(side.y+0.11)-0.039, 0.03));
  paint = mix(paint, metal, fillw(pods, 0.1));
  vec3 enamel = mix(c1,c0,smoothstep(-0.38,0.16,q.y-0.16*q.x));
  enamel = mix(enamel,c2,fillw(abs(q.y+0.297)-0.038,0.025));
  vec2 v = q - vec2(0.073*p_look, 0.045);
  float visor = casing(v,vec2(0.434,0.222),0.182);
  enamel = mix(enamel,c1*0.23,fillw(visor,0.08));
  vec2 eye = vec2(abs(v.x-0.043*p_look)-0.173,v.y-0.01);
  float pixel = min(0.085,0.65*PIXEL/p_unit);
  float lid = max(pixel,0.1*p_blink);
  float lens = casing(eye,vec2(max(0.064,pixel),lid),min(0.051,lid));
  enamel = mix(enamel,c2,fillw(lens,0.035));
  float gleam = casing(q - vec2(-0.09,0.326),vec2(0.138,0.019),0.018);
  paint = mix(paint,mix(enamel,c2,fillw(gleam,0.02)),fillw(shell,0.12));
  float jet = length(vec2(side.x, (side.y+0.26)/p_thrust)*vec2(1.0,0.56)) - 0.069;
  paint = mix(paint,c2,fillw(jet,0.055));
  float edge = min(d,jet);
  return vec4(inked(paint,edge*0.82),fillw(edge*p_unit,0.14*p_unit));
}`,
});

export const patrolShadow = defineShape({
  name: 'patrol-shadow',
  about: 'The hull and two engine shadows merge into one soft footprint as the scout climbs.',
  params: { x: 0, y: 0, unit: 1, depth: 0.5, lift: 0.5, skew: 0 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = (uv - vec2(p_x,p_y)) / p_unit;
  q.y = q.y/p_depth - q.x*p_skew;
  float hull = length(q*vec2(0.85,1.0))-0.55;
  float pods = length(vec2(abs(q.x)-0.68,q.y*0.68))-0.19;
  float d = min(hull,pods);
  float penumbra = 0.07+0.22*p_lift;
  float shade = fillw(d,penumbra);
  if (EDGE > 0.2) shade = mix(shade,halo(max(d+0.06,0.0),penumbra),0.53)*(0.9-0.2*p_lift);
  return vec4(mix(c0,c1,0.1+0.15*smoothstep(-0.26,0.02,d)),shade);
}`,
});

export const patrolWash = defineShape({
  name: 'patrol-wash',
  about: 'Broken crescents of reflected engine light skim the floor just outside the shadow.',
  params: { x: 0, y: 0, unit: 1, depth: 0.5, turn: 0, skew: 0 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = (uv - vec2(p_x,p_y)) / p_unit;
  q.y = q.y/p_depth - q.x*p_skew;
  q.x *= 0.81;
  float r = length(q);
  float wave = dot(q,vec2(cos(p_turn),sin(p_turn))) / max(0.01,r);
  float band = clamp(0.62*PIXEL/p_unit,0.061,0.113);
  float outer = max(abs(r-0.86)-band,0.51-abs(wave));
  float inner = max(abs(r-0.71)-0.76*band,abs(wave)-0.31);
  return vec4(mix(c0,c1,smoothstep(-0.9,0.9,wave)),fillw(min(outer,inner),0.045));
}`,
});
