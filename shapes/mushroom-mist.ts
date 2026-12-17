import { defineShape } from '../core/define.ts';

export const mooncap = defineShape({
  name: 'mooncap',
  about: 'A spotted mushroom with a curved stem and luminous fluted gills.',
  params: { breadth: 1, lean: 0, gleam: 1 },
  glsl: `vec4 shape(vec2 uv) {
  float h = clamp((uv.y + 0.78) / 1.06, 0.0, 1.0);
  float x = uv.x - p_lean * h * h;
  float stem = max(abs(x) - (0.105 + 0.1 * pow(1.0-h, 3.0)), abs(uv.y+0.24)-0.54);
  stem = max(stem, length(vec2(x, min(uv.y+0.59,0.0))) - 0.20);
  vec2 q = vec2((uv.x-p_lean)/p_breadth, uv.y-0.22+0.14*p_lean*uv.x);
  float dome = (length(vec2(q.x, max(q.y,0.0)*1.24))-0.68)*0.8;
  float brim = (length(vec2(q.x, q.y*4.8))-0.68)*0.24;
  float cap = max(dome, min(-q.y,brim));
  float under = q.y + 0.055 - 0.08*q.x*q.x;
  float ribs = 0.5 + 0.5*cos(36.0*q.x/max(0.8,1.0-3.0*q.y));
  vec3 gills = mix(c0,c2,(0.4+0.48*ribs)*p_gleam);
  vec3 top = mix(c1,c0,smoothstep(-0.05,0.57,q.y-0.2*q.x));
  float spots = min(length(q-vec2(-0.26,0.32))-0.11,length(q-vec2(0.13,0.42))-0.075);
  spots = min(spots,min(length(q-vec2(0.38,0.21))-0.082,length(q-vec2(-0.49,0.13))-0.054));
  top = mix(top,c2,p_gleam * fillw(spots,0.12));
  vec3 capColor = mix(top,gills,fillw(under-0.066,0.09));
  vec3 stalk = mix(c1,c2,clamp(0.55+0.36*h-2.4*x,0.0,1.0));
  vec3 color = mix(stalk,inked(capColor,cap*1.8),fillw(cap,0.25));
  float d = min(cap,stem);
  float aura = EDGE*0.56*p_gleam*halo(max(0.0,brim),0.14)*(1.0-smoothstep(0.74,0.98,abs(uv.x)));
  return vec4(inked(mix(color,c0,aura*(1.0-fillw(d,0.25))),d*1.7),max(fillw(d,0.28),aura));
}`,
});

export const sporeLight = defineShape({
  name: 'spore-light',
  about: 'A small bright seed inside a diffuse halo.',
  params: {},
  glsl: `vec4 shape(vec2 uv) {
  float r = length(uv);
  float d = r - 0.29;
  float a = max(fillw(d,0.27),EDGE*0.71*halo(max(d,0.0),0.29));
  return vec4(mix(c1,c0,smoothstep(0.06,0.35,r)), a*(1.0-smoothstep(0.78,0.97,r)));
}`,
});

export const sporeVeil = defineShape({
  name: 'spore-veil',
  about: 'Two interwoven curls of luminous vapour drifting across mushroom caps.',
  params: { phase: 0, depth: 1 },
  glsl: `vec4 shape(vec2 uv) {
  float t = p_phase;
  float x = uv.x;
  float wave = sin(7.0*x-t) + 0.45*cos(12.0*x+2.0*t);
  vec2 drift = vec2(cos(t),sin(t));
  float grain = fbm(uv*vec2(6.0,3.0)+drift);
  float y = uv.y-0.11*wave+0.34*(grain-0.5);
  float billow = 0.42+0.22*sin(14.0*x-t+2.5*y)+0.17*cos(22.0*x+2.0*t)+0.75*grain;
  float width = p_depth*max(0.0,1.0-1.25*x*x);
  float d = abs(y)-0.41*width*billow;
  float curl = abs(y-0.32*cos(7.0*x+t))-0.11*width;
  d = max(min(d,curl),abs(x)-0.88);
  float edge = smoothstep(0.87,1.02,abs(x));
  float mist = EDGE > 0.2 ? (0.22*fillw(d,0.34)+0.69*halo(max(d,0.0),0.28))*(1.0-edge)*(0.37+0.85*grain) : fillw(d,0.21);
  vec3 rgb = mix(c1,c0,smoothstep(-0.35,0.22,y));
  return vec4(mix(rgb,c2,0.45*fillw(curl+0.04,0.08)),mist);
}`,
});
