import { defineShape } from '../core/define.ts';

// The rough edge is shared by the top plane and the lower, offset lip of the slab.
export const starSlab = defineShape({
  name: 'star-slab',
  about: 'A cleaved stone tablet with chipped corners, mineral bands and a thick broken lower edge.',
  params: { grain: 0.5, wear: 0.5, tint: 0.32 },
  glsl: `float slabEdge(vec2 p) {
  float box = max(abs(p.x + 0.045*p.y) - 0.85, abs(p.y - 0.035*p.x) - 0.8);
  float corners = max(abs(p.x + p.y*0.86 - 0.04) - 1.24, abs(p.x - p.y*1.17 + 0.07) - 1.43);
  float notch = max(0.0, 0.11 - abs(p.x + 0.48 + p.y*0.16)*1.6);
  float chip = vnoise(p * 14.0 + p_grain*20.0) - 0.5;
  return max(box + notch, corners*0.68) + p_wear * (0.09*chip + 0.045*(vnoise(p*41.0)-0.5));
}
vec4 shape(vec2 uv) {
  vec2 p = uv - vec2(0.0, 0.052);
  float top = slabEdge(p);
  float d = min(top, slabEdge(p + vec2(-0.018,0.119)));
  vec2 st = p + vec2(p_grain*6.4, p_grain*3.7);
  float vein = vnoise(st*vec2(4.0,12.0) + p.x*3.0);
  float chips = vnoise(st*23.0);
  float fine = hash21(floor(st*82.0));
  float light = 0.54 + 0.14*(p.y-p.x) + p_wear*((vein-0.5)*0.27 + (chips-0.5)*0.21 + (fine-0.5)*0.095);
  float split = abs(p.x + 0.6*p.y + 0.17 + 0.13*(vnoise(st*9.0)-0.5));
  light -= smoothstep(0.45,0.76,length(p)) * (1.0-smoothstep(0.002,0.015,split))*0.32;
  float bevel = smoothstep(-0.083,-0.058,top + 0.029*(chips-0.5));
  light += bevel * (p.y-p.x)*0.23;
  light *= mix(1.0, 0.39 + 0.2*chips, smoothstep(-0.01,0.0,top));
  float strata = smoothstep(0.44,0.67,vein*0.82+chips*0.18);
  vec3 mineral = mix(c0, c1, 0.09 + 0.79*strata);
  float fleck = smoothstep(0.64,0.82,chips);
  mineral = mix(mineral, c2, 0.08 + 0.76*max(fleck,bevel));
  float grey = (mineral.r + mineral.g + mineral.b) / 3.0;
  vec3 rock = mix(vec3(grey),mineral,p_tint) * max(0.1,light) * (1.0+0.35*p_tint);
  return vec4(inked(rock,d*2.1),fillw(d,0.13));
}`,
});

// Fold the five sectors into a half-point. The perpendicular to the cut gives
// both the sign of the distance and the direction of the inward-facing wall.
const carving = `vec2 starCut(vec2 p) {
  float a = atan(p.x,p.y + 0.00001);
  float sector = floor(a / 1.25663706 + 0.5)*1.25663706;
  float local = a-sector;
  vec2 q = length(p)*vec2(abs(sin(local)),cos(local));
  vec2 edge = p_reach*(vec2(0.58778525,0.80901699)*p_waist - vec2(0.0,1.0));
  vec2 v = q - vec2(0.0,p_reach);
  vec2 n = normalize(vec2(-edge.y,edge.x));
  float dist = length(v-edge*clamp(dot(v,edge)/dot(edge,edge),0.0,1.0))*sign(dot(v,n));
  n.x *= sign(local);
  float facing = dot(n,vec2(-cos(sector)-sin(sector),cos(sector)-sin(sector)))*0.7071;
  return vec2(dist,facing);
}`;

export const starChisel = defineShape({
  name: 'star-chisel',
  about: 'A chipped five-point recess with a narrow lip, shaded chisel walls and dark bed.',
  params: { reach: 0.6, waist: 0.44, bevel: 0.05, wear: 0.5, grain: 0.5 },
  glsl: `${carving}
vec4 shape(vec2 uv) {
  vec2 cut = starCut(uv);
  float grit = vnoise(uv*52.0 + p_grain*21.0);
  float d = cut.x + (grit-0.5)*0.032*p_wear;
  float lip = d - 0.46*p_bevel;
  vec3 facet = mix(c0,c1,0.48 + 0.34*cut.y);
  vec3 bed = facet*(0.083 + 0.072*grit);
  vec3 wall = mix(facet,c2,0.41)*(0.46-0.39*cut.y)*(0.84+0.24*grit);
  vec3 stone = mix(bed,wall,smoothstep(-p_bevel,-0.78*p_bevel,d));
  stone = mix(stone, mix(c1,c2,0.63)*(0.54+0.36*cut.y),smoothstep(-0.004,0.007,d));
  return vec4(stone,fillw(lip,0.075));
}`,
});

export const starInlay = defineShape({
  name: 'star-inlay',
  about: 'Light wells up through a star-shaped floor, then races out to the five tips.',
  params: { reach: 0.6, waist: 0.44, bevel: 0.05, front: 1, heat: 1, spill: 0.1 },
  glsl: `${carving}
vec4 shape(vec2 uv) {
  vec2 cut = starCut(uv);
  float d = cut.x + p_bevel*1.1;
  float r = length(uv)/p_reach;
  float front = p_front - r;
  float wave = smoothstep(-0.08,0.13,front);
  float rim = 1.0 - smoothstep(0.0,0.043,abs(d));
  float ray = 1.0-smoothstep(0.0,0.075,abs(front));
  float heart = 1.0-smoothstep(0.02,0.38,r);
  vec3 lit = mix(c0,c1,clamp(0.49+cut.y*0.31+0.19*r,0.0,1.0));
  lit = mix(lit,c2,clamp(heart*0.87 + rim*0.54 + ray*0.73,0.0,1.0));
  float body = fillw(d,0.07);
  float aura = halo(max(d,0.0),p_spill)*EDGE;
  float energy = (0.12+0.88*wave)*p_heat;
  vec3 rgb = mix(c0,lit,body)*energy;
  return vec4(rgb,max(body,0.52*aura)*smoothstep(0.0,0.13,p_heat));
}`,
});
