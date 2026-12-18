import { defineShape } from '../core/index.ts';

export const foldedWrap = defineShape({
  name: 'folded-cloth-wrap',
  about: 'Overlapping turns of woven cloth with a rolled, stitched end pulled taut at the seam.',
  params: { height: 0.55, fold: 0.2, pull: 0, tension: 0 },
  glsl: `vec4 shape(vec2 uv) {
  float x = uv.x;
  float bow = x*x;
  float y = uv.y + 0.085*(1.0-bow) - 0.035*x;
  float h = p_height*(1.0-0.15*bow) - 0.04*p_tension*exp(-12.0*bow);
  vec2 q = abs(vec2(x,y)) - vec2(0.865 - 0.035*cos(y*8.0),h) + 0.095;
  float edge = length(max(q,0.0))+min(max(q.x,q.y),0.0)-0.095;
  float seam = x - p_fold*y - 0.05*sin(5.2*y) - p_pull;
  float panel = fillw(-seam,0.08);
  float track = y/h + mix(-0.53,0.47,panel)*x;
  float lap = fract((track+0.17)*1.45);
  float ridge = smoothstep(0.0,0.24,lap)*(1.0-0.48*smoothstep(0.55,1.0,lap));
  float strand = 0.035*sin(x*134.0 + y*16.0)*sin(134.0*y);
  float light = 0.27+0.66*ridge-0.41*bow+strand-0.21*panel;
  light -= 0.58*exp(-13.0*abs(seam)) + 0.33*exp(-32.0*abs(edge));
  vec3 cloth = mix(c1,c0,clamp(light,0.0,1.0));
  float turn = abs(seam-0.053)-0.052;
  cloth = mix(cloth,mix(c1,c2,0.6+0.32*cos(31.0*turn)),fillw(turn,0.08));
  float hem = abs(edge+0.081)-0.022;
  cloth = mix(cloth,c2,fillw(hem,0.04)*smoothstep(0.04,0.17,0.86-abs(x)));
  float thread = max(abs(seam-0.145)-0.012,abs(fract(y*9.0)-0.5)*0.11-0.033);
  cloth = mix(cloth,c2,fillw(thread,0.03));
  return vec4(inked(cloth,edge),fillw(edge,0.15));
}`,
});

export const fasteningPin = defineShape({
  name: 'cloth-safety-pin',
  about: 'Spring coil, bent wire and slotted clasp with a moving point that ducks through the cloth.',
  params: { open: 1, wire: 0.048, tuck: 0 },
  glsl: `float pinLine(vec2 p, vec2 a, vec2 b) {
  vec2 ab = b-a;
  return length(p-a-ab*clamp(dot(p-a,ab)/dot(ab,ab),0.0,1.0));
}
vec4 shape(vec2 uv) {
  vec2 p = uv;
  float w = max(p_wire,PIXEL*0.57);
  float loopD = abs(length(p-vec2(-0.627,0.0))-0.148)-w;
  float back = pinLine(p,vec2(-0.61,0.147),vec2(0.58,0.09))-w;
  vec2 a = vec2(-0.615,-0.146);
  vec2 b = vec2(0.68-0.15*p_open,-0.13-0.59*p_open);
  float point = pinLine(p,a,b)-mix(w,-0.042,smoothstep(b.x-0.27,b.x,p.x));
  point = max(point,0.22*p_tuck-abs(p.x));
  float metal = min(min(loopD,back),point);
  vec2 q = p-vec2(0.602,0.008);
  float cap = pinLine(q,vec2(-0.063,0.068),vec2(0.062,-0.072))-0.139;
  float slot = pinLine(q,vec2(-0.224,-0.135),vec2(0.037,-0.12))-0.037;
  cap = max(cap,-slot);
  float d = min(metal,cap);
  float shine = 0.53+0.4*cos(p.x*9.0+1.2)+0.07*sin(p.y*24.0);
  vec3 steel = mix(c1,c0,0.48+0.52*shine);
  steel = mix(steel,c1,fillw(cap,0.08));
  float bevel = pinLine(q,vec2(-0.084,0.13),vec2(0.053,0.045))-0.031;
  steel = mix(steel,c0,fillw(bevel,0.045));
  float border = max(0.053,0.54*PIXEL);
  vec3 col = mix(0.48*c2,steel,fillw(d,0.05));
  return vec4(inked(col,d-border),fillw(d-border,0.06));
}`,
});

export const claspShine = defineShape({
  name: 'clasp-shine',
  about: 'A four-point glint with a bright centre on the locking tab.',
  params: { ray: 0.22 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 p = abs(uv);
  float d = (p.x+p.y+5.0*p.x*p.y)-0.84;
  return vec4(mix(c0,c1,smoothstep(0.0,p_ray,length(p))),fillw(d,0.11));
}`,
});
