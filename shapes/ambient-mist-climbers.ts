import { defineShape } from '../core/define.ts';

export const mossHill = defineShape({
  name: 'climbers-moss-hill',
  about: 'A rounded hill with a turf lip and receding bands of exposed rock.',
  params: { rise: 0.8, phase: 0 },
  glsl: `vec4 shape(vec2 uv) {
  float x = uv.x;
  float top = -0.43 + p_rise * smoothstep(-0.93, 0.6, x) + 0.016*sin(13.0*x+p_phase);
  top -= 1.15*smoothstep(0.58,0.99,x);
  float base = -0.77 + 0.25*x*x + 0.024*sin(x*12.0) + 0.14*smoothstep(0.78,0.95,abs(x));
  float depth = top - uv.y;
  float d = max(max(-depth,base-uv.y), abs(x)-0.92);
  float scallop = 0.014*sin(x*35.0)+0.012*cos(x*57.0+p_phase);
  float turf = fillw(depth-0.084-scallop,0.1);
  float seam = depth + 0.08*sin(6.0*x+2.0*uv.y) + 0.04*cos(10.0*x);
  vec3 rock = mix(c0,c1,0.24+0.36*fillw(seam-0.32,0.14)+0.22*fillw(seam-0.68,0.14));
  vec3 col = mix(rock, mix(c1,c2,0.38*fillw(depth-0.027,0.04)), turf);
  return vec4(inked(col,d*2.4),fillw(d,0.12));
}`,
});

export const tuftWalker = defineShape({
  name: 'climbers-tuft-walker',
  about: 'A little long-eared hill walker with a bobbing tail, bright cheek and alternating paws.',
  params: { step: 0, ears: 1 },
  glsl: `float oval(vec2 p, vec2 radii) {
  return (length(p/radii)-1.0)*min(radii.x,radii.y);
}
vec4 shape(vec2 uv) {
  vec2 q = uv;
  float swing = p_step;
  float rump = oval(q-vec2(-0.13,-0.21),vec2(0.52,0.39));
  float head = length(q-vec2(0.28,0.015))-0.397;
  vec2 a = q-vec2(-0.01,0.43);
  vec2 b = q-vec2(0.29,0.49);
  a.x += (0.82+0.24*swing)*a.y;
  b.x += (0.34+0.23*swing)*b.y;
  float ears = min(oval(a,vec2(0.145,0.37*p_ears)),oval(b,vec2(0.14,0.36*p_ears)));
  float tail = length(q-vec2(-0.68,-0.09+0.065*swing))-0.18;
  float back = oval(q-vec2(-0.33+0.17*swing,-0.61+0.11*max(0.0,swing)),vec2(0.19,0.119));
  float front = oval(q-vec2(0.34-0.17*swing,-0.39-0.10*min(0.0,swing)),vec2(0.18,0.117));
  float d = min(min(min(rump,head),min(ears,tail)),min(back,front));
  float bib = oval(q-vec2(0.32,-0.13),vec2(0.33,0.28));
  float eye = length(q-vec2(0.43,0.085))-max(0.081,0.54*PIXEL);
  float nose = length(q-vec2(0.65,-0.025))-0.064;
  vec3 coat = mix(c0,c1,fillw(min(bib,tail),0.16));
  coat = mix(coat, c2, fillw(min(eye,nose),0.065));
  return vec4(inked(coat,d),fillw(d,0.24));
}`,
});

export const rollingVeil = defineShape({
  name: 'climbers-rolling-veil',
  about: 'Wind-combed ribbons of valley cloud with rolling banks and broken tapered edges.',
  params: { phase: 0, depth: 1 },
  glsl: `vec4 shape(vec2 uv) {
  float x = uv.x;
  float w = 0.11*sin(8.0*x-p_phase)+0.06*sin(17.0*x+p_phase);
  float lobes = 0.14*cos(14.0*x-p_phase)+0.09*sin(25.0*x-p_phase);
  float h = uv.y - w;
  float bank = length(vec2(x*1.08,(h-max(h,0.0)*lobes)*1.85/p_depth))-0.91;
  float thread = length(vec2((x+0.29)*1.55,(h-0.48)*7.0/p_depth))-0.96;
  float lower = length(vec2((x-0.28)*1.68,(h+0.48)*7.5/p_depth))-0.96;
  float d = min(bank,min(thread,lower));
  vec3 col = mix(c0,c1,0.28+0.58*smoothstep(-0.48,0.38,h));
  float cover = fillw(d,0.65);
  if (EDGE > 0.2) cover = 0.64*(1.0-smoothstep(-0.48,0.16,d));
  return vec4(col,cover);
}`,
});
