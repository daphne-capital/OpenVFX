import { defineShape } from '../core/index.ts';

// A palm-flattened pad. The side wall sits below the finger-pressed top edge.
export const clayPad = defineShape({
  name: 'clay-pad',
  about: 'A soft oval of kneaded clay with a rolled edge and fine pits.',
  params: { thickness: 0.1, grain: 0.4 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = uv + vec2(0.0, 0.035);
  q.x -= 0.09 * q.y;
  float rough = vnoise(q * 6.0 + PLAY * 17.0) - 0.5;
  float lip = 0.84 + 0.047 * rough + 0.014 * sin(12.0*q.x + PLAY*8.0);
  float top = length(q * vec2(1.0, 1.48)) - lip;
  float side = length((q + vec2(0.0, p_thickness)) * vec2(1.0, 1.48)) - lip;
  float d = min(top, side);
  float slope = smoothstep(-0.145, 0.0, top);
  float light = clamp(0.48 + 0.72*q.y - 0.32*q.x + 0.19*rough, 0.0, 1.0);
  vec3 face = mix(c0, c2, 0.09 + light*0.24);
  vec3 edge = mix(c1*0.62, c2, light*light);
  vec3 clay = mix(face, edge, slope);
  clay = mix(clay, c1 * (0.42 + 0.29*light), smoothstep(-0.01, 0.005, top));
  vec2 cell = q * vec2(21.0, 30.0) + PLAY*11.0;
  float fleck = hash21(floor(cell));
  vec2 pore = fract(cell) - 0.5;
  float pits = fillw(length(pore) - 0.16, 0.14) * step(0.80, fleck);
  float grain = vnoise(q * 85.0 + PLAY*7.0) - 0.5;
  clay *= 1.0 + p_grain * (0.32*grain - 0.51*pits + 0.15*rough);
  return vec4(inked(clay, d), fillw(d, 0.24));
}`,
});

// Project onto the swept circular arc, clamping both ends to round the scoop.
export const clayHollow = defineShape({
  name: 'clay-hollow',
  about: 'A rounded channel with a shadowed inner wall, tool tracks and a raised lip.',
  params: { bend: 1.0, span: 0.54, width: 0.16, cut: 0.5, depth: 0.8 },
  glsl: `vec4 shape(vec2 uv) {
  float r = p_span / sin(p_bend);
  vec2 q = vec2(dot(uv, vec2(0.98058, 0.19612)), dot(uv, vec2(-0.19612, 0.98058)));
  q.y += 0.21;
  float a = clamp(atan(q.x, r-q.y), -p_bend, (2.0*p_cut-1.0)*p_bend);
  vec2 delta = q - vec2(r*sin(a), r*(1.0-cos(a)));
  float track = (a/p_bend+1.0)*0.5;
  float w = p_width * (0.64 + 0.36*sin(2.82*track)) * smoothstep(0.0, 0.095, p_cut);
  float grain = vnoise(q*52.0 + PLAY*13.0)-0.5;
  float d = length(delta) - w + 0.006*grain;
  float across = dot(delta, vec2(-sin(a),cos(a))) / max(w, 0.001);
  float facing = dot(delta, vec2(0.37,-0.93)) / max(w, 0.001);
  float bowl = clamp(1.0 + d/max(w, 0.001), 0.0, 1.0);
  float tracks = sin(across*25.0 + grain*0.7) * (1.0-smoothstep(0.75,1.0,bowl));
  float shade = clamp(0.36 + 0.58*facing - 0.16*bowl + tracks*0.04, 0.0, 1.0);
  vec3 inside = mix(c1*0.26, mix(c0,c2,0.3), shade);
  inside = mix(c0, inside, p_depth);
  vec3 rim = mix(c1*0.67, c2, smoothstep(-0.45,0.65,-facing));
  vec3 clay = mix(inside, rim, smoothstep(-0.011,0.004,d));
  float outer = d - 0.24*w;
  return vec4(clay, fillw(outer, 0.07) * smoothstep(0.0,0.025,p_cut));
}`,
});

export const clayGouge = defineShape({
  name: 'clay-gouge',
  about: 'A fluted steel scoop with a banded ferrule and rounded wooden grip.',
  params: { x: 0, y: 0, reach: 0.6, breadth: 0.12, lean: 0.4 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = uv - vec2(p_x,p_y);
  vec2 axis = vec2(-sin(p_lean),cos(p_lean));
  float x = dot(q, vec2(axis.y,-axis.x));
  float y = dot(q,axis);
  float t = y / max(p_reach,0.001);
  float w = p_breadth;
  float bladeW = w * mix(1.0,0.32,smoothstep(0.03,0.33,t));
  float blade = max(abs(x)-bladeW, max(-y+0.45*x*x/max(w,0.001),y-p_reach*0.46));
  float neck = max(abs(x)-w*0.59, abs(y-p_reach*0.415)-p_reach*0.081);
  float gripW = w*(0.73+0.19*sin(7.5*(t-0.55)));
  float grip = length(vec2(x, y-clamp(y,0.49*p_reach,0.89*p_reach))) - gripW;
  float d = min(min(neck,grip),blade);
  float flute = x / max(0.001,bladeW);
  vec3 steel = mix(c1*0.55, c2, smoothstep(-0.86,0.53,flute));
  steel = mix(steel,c2,0.87*fillw(abs(x+0.78*bladeW)-0.009,0.02));
  steel = mix(steel,c2,fillw(y-0.45*x*x/max(w,0.001)-0.018,0.02));
  vec3 wood = mix(c1*0.48,c0,clamp(0.64-0.56*x/max(w,0.001)+0.07*sin(110.0*x+5.0*t),0.0,1.0));
  wood = mix(wood,c2,0.43*fillw(abs(x+0.44*gripW)-0.012,0.02));
  vec3 body = mix(steel,wood,step(0.43,t));
  vec3 band = mix(c1*0.36,c2,0.68-0.54*x/max(w,0.001));
  body = mix(body, band, fillw(neck,0.03));
  return vec4(inked(body,d*3.0), fillw(d,0.055));
}`,
});
