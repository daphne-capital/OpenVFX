import { defineShape } from '../core/index.ts';

// Coordinates on the ledge are shared by the fleece, the stone and the sun.
export const pastureLamb = defineShape({
  name: 'pasture-lamb',
  about: 'A sleeping lamb with tucked feet, a scalloped fleece, folded ears and a nodding head.',
  params: { x: 0, y: 0, span: 0.4, facing: 1, rise: 0, nod: 0, ear: 0 },
  glsl: `float ovalL(vec2 v, vec2 r) {
  return (length(v/r)-1.0)*min(r.x,r.y);
}
float curlL(vec2 v, float r) { return length(v)-r; }
vec4 shape(vec2 uv) {
  vec2 q = (uv-vec2(p_x,p_y))/p_span;
  q.x *= p_facing;
  vec3 shade = c1*0.25;
  vec2 b = vec2(q.x,(q.y-0.02)/(1.0+p_rise));
  float fleece = ovalL(b-vec2(-0.12,0.386),vec2(0.74,0.362));
  fleece = min(fleece,curlL(b-vec2(-0.65,0.32),0.24));
  fleece = min(fleece,curlL(b-vec2(-0.54,0.54),0.224));
  fleece = min(fleece,curlL(b-vec2(-0.29,0.638),0.226));
  fleece = min(fleece,curlL(b-vec2(-0.022,0.637),0.235));
  fleece = min(fleece,curlL(b-vec2(0.218,0.552),0.224));
  fleece = min(fleece,curlL(b-vec2(-0.882,0.403),0.128));
  fleece = min(fleece,curlL(b-vec2(-0.469,0.216),0.202));
  fleece = min(fleece,curlL(b-vec2(-0.184,0.211),0.211));
  float shadow = smoothstep(0.02,0.45,b.y-b.x*0.12);
  vec3 wool = mix(mix(c1,c0,0.48),c0,shadow);
  float hem = min(abs(length(b-vec2(-0.48,0.43))-0.128)+max(0.0,b.y-0.4),
                  abs(length(b-vec2(-0.28,0.455))-0.105)+max(0.0,b.y-0.445));
  wool = mix(wool,c1,0.36*fillw((hem-0.017)*p_span,0.025));
  float foot = min(ovalL(q-vec2(0.368,0.096),vec2(0.245,0.091)),ovalL(q-vec2(0.624,0.075),vec2(0.204,0.074)));
  vec3 rgb = mix(wool,mix(c1,c0,0.46),fillw(foot*p_span,0.04));
  rgb = mix(rgb,shade,fillw(ovalL(q-vec2(0.751,0.079),vec2(0.086,0.075))*p_span,0.04));
  float d = min(foot,fleece);
  vec2 h = q-vec2(0.432,0.493+p_nod);
  h = rot2(-0.15+p_nod*0.6)*h;
  vec2 e = vec2(abs(h.x)-0.364,h.y-0.143);
  e.y += e.x*(0.37+p_ear);
  float ear = ovalL(e,vec2(0.215,0.095));
  vec3 inner = mix(shade,c2,0.74*fillw((ear+0.041)*p_span,0.045));
  rgb = mix(rgb,inner,fillw(ear*p_span,0.05));
  d = min(d,ear);
  vec2 v = vec2(h.x/(1.0+0.41*h.y),h.y);
  float face = ovalL(v,vec2(0.306,0.35));
  vec3 mask = mix(c1,c2,0.24+0.18*h.y);
  float muzzle = ovalL(h-vec2(0.0,-0.177),vec2(0.193,0.149));
  mask = mix(mask,mix(c0,c2,0.58),fillw(muzzle*p_span,0.05));
  vec2 eye = vec2(abs(h.x)-0.143,h.y-0.005);
  float lid = max(abs(eye.y+0.029-eye.x*eye.x*5.2)-max(0.03,PIXEL*0.48/p_span),abs(eye.x)-0.09);
  float nose = max(abs(h.x)-0.067-0.73*(h.y+0.132),abs(h.y+0.143)-0.047);
  float mouth = max(abs(abs(h.x)-0.041)*0.38+abs(h.y+0.224)-0.024,abs(h.x)-0.073);
  mask = mix(mask,shade*0.45,fillw(min(lid,min(nose,mouth))*p_span,0.018));
  rgb = mix(rgb,mask,fillw(face*p_span,0.085));
  d = min(d,face);
  float cap = min(curlL(h-vec2(-0.186,0.266),0.132),curlL(h-vec2(0.175,0.263),0.136));
  cap = min(cap,curlL(h-vec2(-0.015,0.308),0.169));
  rgb = mix(rgb,c0,fillw(cap*p_span,0.06));
  d = min(cap,d);
  float contact = ovalL(q-vec2(-0.01,-0.002),vec2(0.855,0.041));
  rgb = mix(rgb,shade,fillw(max(contact,-d)*p_span,0.018));
  d = min(contact,d);
  return vec4(inked(rgb,d*p_span*3.8),fillw(d*p_span,0.09));
}`,
});

export const hillside = defineShape({
  name: 'pasture-ledge',
  about: 'Two stepped rock shelves with sloping cuts, lit crowns and deep facets.',
  params: { span: 0.89, depth: 0.43, stepUp: 0.13, split: 0.08 },
  glsl: `float rockL(vec2 q) {
  return max(max(abs(q.x)-1.0,abs(q.y)-1.0),max(abs(q.x+q.y*0.23)-1.05,abs(q.x-q.y*0.32)-1.10));
}
vec4 shape(vec2 uv) {
  vec2 q = vec2(uv.x/p_span,(uv.y+0.175)/p_depth);
  vec2 l = vec2((q.x+0.38)/0.61,(q.y-p_stepUp/p_depth)*2.0+0.86);
  vec2 r = vec2((q.x-0.414)/0.578,q.y*2.38+0.84);
  l.y += max(0.0,0.64-l.y)*(0.16*l.x-0.11);
  r.y += max(0.0,0.67-r.y)*(0.12-0.31*abs(r.x+0.23));
  float a = max(rockL(l),-l.y-1.19+0.75*abs(l.x-0.15))*0.21;
  float b = max(rockL(r),-r.y-1.32+0.77*abs(r.x+0.16))*0.19;
  vec2 v = mix(l,r,step(b,0.0));
  float cut = v.y-0.61+v.x*0.08;
  float bevel = step(0.0,v.x+0.54-v.y*0.28)+step(0.0,v.x-0.37+v.y*0.38);
  vec3 stone = mix(c1*0.55,c0,0.15+0.27*bevel+0.16*v.y);
  stone = mix(stone,c1*0.51,step(v.y,-0.51-v.x*0.28));
  stone = mix(stone,mix(c0,c2,0.54),fillw(-cut*0.16,0.08));
  float seam = max(abs(v.x+0.13+abs(v.y-0.24)*0.37-p_split)-0.021,abs(v.y-0.46)-0.36);
  stone = mix(stone,c1*0.38,fillw(seam*0.27,0.02));
  float d = min(a,b);
  return vec4(inked(stone,d*2.2),fillw(d,0.15));
}`,
});

export const pastureSun = defineShape({
  name: 'pasture-sun',
  about: 'A low disc above the flock with tapered rays and a bright inner rim.',
  params: { x: -0.23, y: 0.37, radius: 0.26, reach: 0.15, spin: 0, rays: 10 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 v = uv-vec2(p_x,p_y);
  float r = length(v);
  float a = atan(v.y,v.x+0.00001)+p_spin;
  float ray = cos(a*p_rays);
  float t = (r-p_radius)/(p_reach*(0.42+0.58*smoothstep(-0.34,0.05,v.y)));
  float edge = max(abs(t-0.61)-0.39,0.61+0.33*t-ray)*p_reach;
  float d = min(r-p_radius,edge);
  vec3 disc = mix(c0,c1,clamp(0.46-0.44*v.y/p_radius,0.0,1.0));
  disc = mix(disc,c2,0.66*fillw(abs(r-p_radius*0.86)-0.009,0.035));
  return vec4(mix(disc,c0,step(p_radius,r)),fillw(d,0.095));
}`,
});
