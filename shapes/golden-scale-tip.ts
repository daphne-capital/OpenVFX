import { defineShape } from '../core/define.ts';

// The post and crosspiece share a fluted metal finish, with an enamel inset at the axle.
export const balancePost = defineShape({
  name: 'balance-post', about: 'Stepped plinth with a tapered, fluted upright and spear finial.',
  params: {},
  glsl: `vec4 shape(vec2 uv) {
    float x = abs(uv.x), y = uv.y;
    float r = 0.126 - 0.062*y;
    float shaft = max(x-r,abs(y+0.04)-0.68);
    float foot = max(x-0.85,abs(y+0.81)-0.064);
    float stepD = max(x-0.65,abs(y+0.704)-0.05);
    float bell = max(x-(0.21-1.65*(y+0.52)),abs(y+0.59)-0.08);
    float collar = max(x-0.24,abs(y+0.48)-0.043);
    float cap = x*0.72 + abs(y-0.67)-0.214;
    float d = min(min(shaft,cap),min(min(foot,stepD),min(bell,collar)));
    float bevel = smoothstep(-0.06,0.01,uv.x) * (1.0-smoothstep(0.01,0.16,uv.x));
    vec3 metal = mix(c0, c1, 0.84*smoothstep(-0.015,0.054,uv.x));
    metal = mix(metal,c2,0.64*bevel);
    if (y < -0.43) metal = mix(mix(c0,c1,0.86),c0,smoothstep(-0.82,-0.49,y));
    metal = mix(metal,c2,0.8*fillw(abs(y+0.777)-0.012,0.04));
    return vec4(inked(metal,d*2.3),fillw(d,0.14));
  }`,
});

export const balanceArm = defineShape({
  name: 'balance-arm', about: 'A swept crossbar with drilled eyes and a faceted pivot stone.',
  params: { ratio: 4 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 q = vec2(abs(uv.x)*p_ratio,uv.y);
    float eye = length(q-vec2(0.86*p_ratio,0.0));
    float arch = sin(abs(uv.x)*3.653);
    float line = q.y-0.16*arch;
    float arm = max(abs(line)-(0.145+0.12*abs(uv.x)),q.x-0.86*p_ratio);
    float pivot = length(q);
    float d = min(min(arm,eye-0.31),pivot-0.6);
    d = max(d,0.115-eye);
    vec3 metal = mix(c0,c1,0.82*(1.0-smoothstep(-0.08,0.045,line)));
    metal = mix(metal,c2,0.84*fillw(abs(line-0.09)-0.037,0.1));
    if (eye < 0.32 || pivot < 0.6) metal = mix(c0,c2,0.52*smoothstep(0.0,0.42,q.y));
    float gem = q.x+abs(q.y);
    metal = mix(metal,mix(c1,c2,0.5*step(0.0,uv.y-uv.x*p_ratio)),fillw(gem-0.44,0.24));
    return vec4(inked(metal,d),fillw(d,0.22));
  }`,
});

export const balancePan = defineShape({
  name: 'balance-pan', about: 'Two splayed suspension wires, a turned lip and a curved weighing dish.',
  params: {},
  glsl: `vec4 shape(vec2 uv) {
    float x = abs(uv.x), y = uv.y;
    vec2 v = vec2(0.77,-1.28), q = vec2(x,y-0.8);
    float wire = length(q-v*clamp(dot(q,v)/dot(v,v),0.0,1.0))-max(0.057,PIXEL*0.62);
    float lip = max(x-0.91,abs(y+0.48)-0.054);
    float bowl = max(length(vec2(x*0.81,y+0.083))-0.768,y+0.48);
    float knob = length(vec2(x,y+0.838))-0.075;
    float d = min(min(wire,lip),min(knob,bowl));
    vec3 metal = mix(c0,c1,0.15+0.72*smoothstep(-0.38,0.65,uv.x));
    metal = mix(metal,c2,0.75*fillw(abs(uv.x+0.33+0.25*(y+0.65))-0.07,0.15));
    if (y > -0.54 || y < -0.837) metal = mix(c0,c2,0.62*smoothstep(-0.52,-0.44,y));
    if (y > -0.42) metal = mix(c0,c1,0.29);
    return vec4(inked(metal,d*2.0),fillw(d,0.09));
  }`,
});

export const balanceCoin = defineShape({
  name: 'balance-coin', about: 'Minted round coin with raised rim and a diamond stamp.', params: {},
  glsl: `vec4 shape(vec2 uv) {
    float r = length(uv), d = r-0.91;
    vec3 face = mix(c0,c2,0.65*smoothstep(-0.3,0.92,uv.y-uv.x));
    face = mix(face,c1,0.75*stroke(r-0.666,0.13));
    face = mix(face,c1,0.83*fillw(abs(uv.x)*1.5+abs(uv.y)-0.46,0.3));
    return vec4(inked(face,d),fill(d));
  }`,
});

export const weighingRay = defineShape({
  name: 'weighing-ray', about: 'A fluted shaft of light that fans open at the lower end.', params: {},
  glsl: `vec4 shape(vec2 uv) {
    float t = 0.5+0.5*uv.y;
    float x = uv.x/(0.9-0.52*t);
    float a = abs(x), ends = smoothstep(0.0,0.09,t)*(1.0-smoothstep(0.68,1.0,t));
    float rib = abs(a-0.66)-0.072;
    float d = min(a-0.52,rib);
    vec3 hue = mix(c0,c1,0.44*smoothstep(0.04,0.58,a));
    hue = mix(hue,c2,0.74*fillw(abs(x+0.15)-0.052,0.1));
    if (EDGE < 0.2) return vec4(hue,fillw(min(a-0.38*ends,rib+0.09*(1.0-ends)),0.16)*step(0.025,ends));
    float light = 0.34*fillw(d,0.27)+0.56*halo(a,0.76)+0.24*halo(abs(rib),0.08);
    return vec4(hue,light*ends);
  }`,
});
