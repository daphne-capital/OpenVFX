import { defineShape } from '../core/define.ts';

// Two lips of the same swash pass behind and in front of the glass.
export const shoreWash = defineShape({
  name: 'surf-glass-wash',
  about: 'A tapered sheet of swash with scalloped froth and narrow streaks of backwash.',
  params: { phase: 0, swell: 1, foam: 1, front: 0, focus: 0 },
  glsl: `vec4 shape(vec2 uv) {
  float x = uv.x;
  float a = 7.5*x - p_phase;
  float lip = sin(a) - 0.32*cos(2.0*a + 0.7) + 0.15*sin(17.0*x + p_phase);
  float span = max(0.0, 1.0 - x*x*1.18);
  float push = exp(-12.0*(x-p_focus)*(x-p_focus));
  float ripple = sin(26.0*x - p_phase*1.8) + 0.5*sin(41.0*x + p_phase);
  float level = -0.23 + (0.16 + 0.17*p_swell*lip + 0.28*push*p_swell)*span;
  level -= p_front*(0.28 + 0.16*push)*span;
  float rim = uv.y - level - 0.019*ripple*span;
  float base = -0.23 - span*(0.53 - 0.073*sin(9.0*x - p_phase) + 0.03*ripple);
  float d = max(max(rim, base-uv.y), abs(x)-0.92);
  float froth = p_foam*span*(0.089 + 0.026*ripple + 0.054*push);
  float bead = fract(12.0*x - 0.31*p_phase + 0.12*sin(a)) - 0.5;
  float foamCell = length(vec2(bead*0.65, (rim+froth)*4.0));
  float crest = max(fillw(-rim-froth, 0.13), fillw(foamCell-0.25*span,0.14));
  crest *= 1.0 - 0.82*fillw(foamCell-0.12*span,0.1);
  float track = uv.y + 0.26 + 0.061*sin(11.0*x - p_phase + 2.1) + 0.015*ripple;
  float stripe = stroke(track, 0.042)*smoothstep(0.0, 0.5, sin(a+1.1));
  stripe += stroke(track+0.22+0.04*sin(a), 0.027)*smoothstep(-0.2,0.5,cos(14.0*x+p_phase));
  vec3 water = mix(c0, c1, smoothstep(-0.55, -0.03, rim) * (0.7 + 0.25*sin(a)));
  water = mix(water, c2, max(crest, 0.67*min(stripe, 1.0)));
  return vec4(inked(water, d*2.7), fillw(d, 0.23));
}`,
});

export const chippedGlass = defineShape({
  name: 'surf-glass-chip',
  about: 'An uneven piece of glass with a fractured corner, a cut rim and twin moving reflections.',
  params: { angle: 0, breadth: 1, bevel: 0.075, gleam: 0, chip: 0.12 },
  glsl: `float cutEdge(vec2 q, vec2 a, vec2 b) {
  vec2 edge = normalize(b-a);
  return dot(q-a, vec2(edge.y,-edge.x));
}
vec4 shape(vec2 uv) {
  float cs = cos(p_angle);
  float sn = sin(p_angle);
  vec2 q = vec2(uv.x*cs + uv.y*sn, (uv.y*cs - uv.x*sn)/p_breadth);
  vec2 a = vec2(-0.58, -0.48);
  vec2 b = vec2(0.41, -0.34);
  vec2 c = vec2(0.64, -0.06);
  vec2 e = vec2(-0.24, 0.88);
  vec2 f = vec2(-0.49, 0.13);
  float bottom = cutEdge(q,a,b);
  float side = max(cutEdge(q,b,c),cutEdge(q,c,e));
  float back = max(cutEdge(q,e,f),cutEdge(q,f,a));
  float notch = p_chip - abs(q.y+0.12)*1.32 - (q.x+0.53);
  float d = max(max(bottom,side), max(back,notch));
  float facet = smoothstep(-0.02,0.02,q.x + 0.36*q.y + 0.16);
  float refraction = smoothstep(-0.06,0.04,uv.y + 0.14 + 0.21*q.x);
  vec3 glass = mix(c1,c0,0.15 + 0.36*facet + 0.37*refraction);
  float edge = fillw(-d-p_bevel, 0.14);
  vec3 cut = mix(c1,c2,smoothstep(-0.02,0.02,max(side,notch)-max(bottom,back)));
  glass = mix(glass,cut,edge);
  float line = uv.x - 0.44*uv.y - p_gleam;
  float shine = max(stroke(line,0.112),stroke(line-0.134,0.032));
  float bevel = stroke(d+p_bevel*1.28,0.026);
  glass = mix(glass,c2,max(0.76*shine,bevel));
  float opacity = EDGE > 0.2 ? 0.67 + 0.33*max(edge,max(shine,bevel)) : 1.0;
  return vec4(inked(glass,d*1.7),fillw(d,0.13)*opacity);
}`,
});
