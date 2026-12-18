import { defineShape } from '../core/define.ts';

export const terraceBowl = defineShape({
  name: 'terrace-bowl',
  about: 'A shallow carved vessel with a rolled lip and a fluted foot.',
  params: { depth: 1 },
  glsl: `vec4 shape(vec2 uv) {
  float x = abs(uv.x);
  float arc = sqrt(max(0.0, 1.0 - x*x/0.8836));
  float lip = length(vec2(uv.x, uv.y*2.2)) - 0.94;
  float below = (-uv.y - 0.38*arc) / p_depth;
  float wall = max(max(-below, below-0.46), x - 0.92 + 0.88*below*below + 0.22*below);
  float d = min(lip, wall);
  float groove = cos(34.0*uv.x/(1.0-0.36*clamp(below,0.0,0.5)));
  vec3 body = mix(c0, c1, 0.14 + 0.19*smoothstep(0.5,0.98,groove));
  body *= 0.48 + 0.22*arc - 0.18*uv.x;
  body = mix(body,c1*0.82, 1.0-smoothstep(0.013,0.032,abs(below-0.365)));
  vec3 rim = mix(c1,c2,0.32+0.25*arc-0.19*uv.x);
  rim = mix(rim,c0*0.64,smoothstep(-0.09,-0.055,lip));
  return vec4(inked(mix(body,rim,1.0-smoothstep(-0.014,0.0,lip)),d*1.6),fillw(d,0.27));
}`,
});

export const terracePool = defineShape({
  name: 'terrace-pool',
  about: 'A foreshortened pool with light skipping over the current and expanding impact arcs.',
  params: { phase: 0, inlet: 0, waves: 1 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = uv / vec2(0.855,0.328);
  float t = p_phase*6.2831853;
  float r = length(q);
  float d = (r - 1.0)*0.42;
  float wave = sin(14.0*q.y + 2.3*sin(6.0*q.x-t) + t);
  float ring = length(q - vec2(p_inlet,0.0));
  float ripple = cos(17.0*ring-t*2.0+0.36*wave);
  vec3 water = mix(c1,c0,clamp(0.69-0.47*q.y+0.12*wave,0.0,1.0));
  float fleck = smoothstep(0.86,0.99,wave)*smoothstep(0.1,0.68,cos(11.0*q.x-t));
  float line = smoothstep(0.81,0.98,ripple)*(1.0-smoothstep(0.4,1.25,ring));
  float edge = smoothstep(0.82,0.95,r)*smoothstep(0.05,0.7,-q.y);
  water = mix(water,c2,clamp((0.64*line+0.85*fleck)*p_waves + edge,0.0,1.0));
  return vec4(water,fillw(d,0.13));
}`,
});

export const terraceSpill = defineShape({
  name: 'terrace-spill',
  about: 'A convex pour rolling over a sill, drawing into fluted strands and breaking at the foot.',
  params: { bend: 0.5, span: 1.6, phase: 0, froth: 1, drain: 1 },
  glsl: `vec4 shape(vec2 uv) {
  float drop = 0.5 - 0.59*uv.y;
  float s = clamp(drop,0.0,1.0);
  float f = sqrt(0.012+s*0.988);
  float t = 6.2831853*p_phase;
  float mid = p_bend*(2.0*f-1.0);
  float x = uv.x*p_span - mid;
  float flute = sin(13.0*x+3.0*f-t) + 0.42*sin(21.0*x-7.0*f+t);
  float surge = sin(7.0*f-t+0.38*flute);
  float width = 1.01 - 0.38*f + 0.22*s*s*s + 0.063*flute + 0.13*surge;
  float side = abs(x) - width;
  float head = 1.0-p_drain - drop + 0.057*x*x;
  float foot = drop-1.01+0.03*flute;
  float d = max(side/p_span,max(head,foot)*1.7);
  float strand = sin(11.0*x+0.54*flute-2.0*f);
  float glint = sin(12.0*f-t+3.1*x+0.7*flute);
  float shine = smoothstep(0.55,0.96,strand)*smoothstep(-0.68,0.83,glint);
  float crest = 1.0-smoothstep(0.016,0.098,abs(drop-0.072+0.018*flute));
  float foam = smoothstep(0.76,1.03,s+0.073*flute)*p_froth;
  vec3 water = mix(c1,c0,clamp(0.62-0.28*x+0.24*strand+0.16*glint,0.0,1.0));
  water = mix(water,c2,clamp(shine+crest*0.86+foam+0.45*smoothstep(-0.14,-0.04,side),0.0,1.0));
  return vec4(inked(water, d*2.0),fillw(d,0.16));
}`,
});

export const terraceFoam = defineShape({
  name: 'terrace-foam',
  about: 'Overlapping scallops of aerated water at the foot of a fall.',
  params: { phase: 0 },
  glsl: `vec4 shape(vec2 uv) {
  float t = p_phase*6.2831853;
  float b = 0.14*sin(17.0*uv.x+t)+0.09*sin(26.0*uv.x-t);
  float d = length(vec2(uv.x*0.96,(uv.y-0.06-b)*1.18))-0.73-0.54*b;
  vec3 rgb = mix(c1,c0,smoothstep(-0.52,0.0,uv.y-b));
  return vec4(rgb,fillw(d,0.26));
}`,
});
