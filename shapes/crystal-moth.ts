import { defineShape } from '../core/define.ts';

export const scaleGlint = defineShape({
  name: 'scale-glint',
  about: 'A four-point glint with concave sides and a bright diamond heart.',
  params: {},
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = abs(uv)*vec2(1.18,1.0);
  float d = q.x+q.y+4.2*q.x*q.y-0.91;
  vec3 star = mix(c1,c0,smoothstep(0.15,0.56,q.x+q.y));
  float haze = EDGE*0.38*halo(length(uv),0.48);
  return vec4(star,max(fill(d),haze));
}`,
});

export const crystalMoth = defineShape({
  name: 'crystal-moth',
  about: 'A pair of cut forewings over tailed hindwings, hinged along a spindle body.',
  params: { fold: 0, gleam: 0, tail: 0.8 },
  glsl: `float sideOf(vec2 a, vec2 b, vec2 q) {
  vec2 v = normalize(b-a);
  return dot(q-a,vec2(-v.y,v.x));
}
float filament(vec2 q, vec2 a, vec2 b) {
  vec2 v = b-a;
  return length(q-a-v*clamp(dot(q-a,v)/dot(v,v),0.0,1.0));
}
vec4 shape(vec2 uv) {
  vec2 p = vec2(abs(uv.x),uv.y);
  vec2 q = vec2(p.x/(1.0-0.54*p_fold),p.y-p.x*0.19*p_fold);
  vec2 a = vec2(0.03,0.17), b = vec2(0.54,0.56), c = vec2(0.94,0.66);
  vec2 d = vec2(0.86,0.19), e = vec2(0.64,-0.085), f = vec2(0.03,-0.105);
  float fore = max(max(sideOf(a,b,q),sideOf(b,c,q)), max(sideOf(c,d,q),sideOf(d,e,q)));
  fore = max(fore,max(sideOf(e,f,q),sideOf(f,a,q)));
  vec2 g = vec2(0.04,0.07), h = vec2(0.68,-0.035), i = vec2(0.56,-0.38);
  vec2 j = vec2(0.29,-0.56), k = vec2(0.06,-0.32);
  float hind = max(max(sideOf(g,h,q),sideOf(h,i,q)),max(sideOf(i,j,q),sideOf(j,k,q)));
  hind = max(hind,sideOf(k,g,q));
  vec2 tip = vec2(0.21,-p_tail);
  float tail = max(sideOf(vec2(0.47,-0.3),tip,q),sideOf(tip,vec2(0.26,-0.42),q));
  tail = max(tail,q.y+0.33);
  float wing = min(fore,min(hind,tail));

  // The girdle and pavilion meet at an offset point on each wing.
  vec2 hub = vec2(0.47,0.19);
  float cut = sideOf(hub,c,q);
  float lower = sideOf(hub,e,q);
  float back = sideOf(hub,a,q);
  vec3 glass = mix(c1,c0,0.26);
  if (cut > 0.0) glass = mix(c0,c2,0.22);
  if (sideOf(hub,b,q) < 0.0 && cut > 0.0) glass = mix(c2,c0,p_fold);
  if (lower > 0.0 && cut <= 0.0) glass = mix(c0,c1,0.12);
  if (sideOf(hub,d,q) > 0.0 && cut <= 0.0) glass = mix(c1,c2,0.38);
  if (back > 0.0 && sideOf(hub,f,q) < 0.0) glass = mix(c1,c0,0.66);
  if (fore > 0.0) {
    glass = mix(c1,c2,0.21);
    if (sideOf(g,i,q) < 0.0) glass = c2;
    if (sideOf(h,j,q) < 0.0) glass = mix(c0,c1,0.3);
    if (tail < 0.0) glass = mix(c1,c0,step(0.32,q.x));
  }
  vec2 spot = abs(q-vec2(0.64,0.265));
  float eye = spot.x+0.86*spot.y;
  glass = mix(glass,c1,fillw(eye-0.125,0.14));
  glass = mix(glass,c2,fillw(eye-0.075,0.09));
  float shine = 1.0-smoothstep(0.01,0.1,abs(q.x-0.28*q.y-p_gleam));
  glass = mix(glass,c2,0.68*shine);
  glass = mix(glass,c0,0.48*stroke(wing+0.046,0.019));
  float torso = max(p.x+0.27*abs(p.y-0.045)-0.14,abs(p.y+0.062)-0.39);
  float head = length(p-vec2(0.0,0.275))-0.107;
  float body = min(torso,head);
  vec2 bend = vec2(0.185,0.53);
  float antenna = min(filament(p,vec2(0.028,0.3),bend),filament(p,bend,vec2(0.35,0.62)));
  antenna -= max(0.027,PIXEL*0.52);
  antenna = min(antenna,length(p-vec2(0.35,0.62))-0.049);
  vec3 shell = mix(c1,c2,fillw(body+0.022,0.08));
  shell = mix(shell,c0,0.8*step(0.0,uv.x)*step(0.0,head));
  vec3 rgb = mix(inked(glass,wing),shell,fillw(body,0.15));
  rgb = mix(rgb,c0,fillw(antenna,0.05));
  float dist = min(wing,min(body,antenna));
  return vec4(rgb,fillw(dist,0.35));
}`,
});
