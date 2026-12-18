import { defineShape } from '../core/index.ts';

export const pipeBarrel = defineShape({
  name: 'patch-barrel',
  about: 'A pipe in shallow perspective with a hollow end and rolled socket rims.',
  params: { bore: 0.48, span: 1.62 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 q = uv * 2.3;
    float y = q.y / p_bore;
    float x = q.x - 0.105*q.y;
    float bulge = sqrt(max(0.0, 1.0 - y*y));
    float side = abs(x) - p_span;
    float body = max(side - 0.16*bulge, abs(q.y) - p_bore);
    float lipY = y / 1.24;
    float roll = sqrt(max(0.0, 1.0 - lipY*lipY));
    float face = x - 0.2*roll;
    float rim = max(abs(abs(face) - p_span + 0.155) - 0.155, abs(q.y)-1.24*p_bore);
    float socket = (length(vec2((abs(x)-p_span+0.31)/0.2,lipY))-1.0)*0.2;
    rim = min(min(rim,socket),max(abs(side+0.155)-0.155,abs(q.y)-1.24*p_bore));
    float mouth = (length(vec2((x-p_span)/0.2,lipY))-1.0)*0.2;
    float back = (length(vec2((x+p_span)/0.2,lipY))-1.0)*0.2;
    float d = min(min(body, rim), min(mouth,back));
    float shade = clamp(0.48 + 0.36*y + 0.12*bulge,0.0,1.0);
    vec3 metal = mix(c0*0.22, c0, shade);
    metal = mix(metal, c1, 0.24*bulge + 0.32*smoothstep(0.24,0.62,y));
    metal = mix(metal, c2, 0.56 * fillw(abs(y-0.56)-0.065,0.08));
    metal = mix(metal, c1, 0.48 * fillw(abs(y+0.83)-0.035,0.06));
    float joint = abs(face) - p_span;
    metal *= 1.0 - 0.65*fillw(abs(joint+0.35)-0.045,0.05);
    vec3 collar = mix(c1*0.37,c1,clamp(0.64+lipY*0.6,0.0,1.0));
    collar = mix(collar, c2, 0.7*fillw(abs(lipY-0.54)-0.115,0.08));
    collar *= 1.0-0.63*fillw(abs(joint+0.22)-0.029,0.04);
    metal = mix(metal,collar,fillw(min(rim,back),0.16));
    float bore = length(vec2((x-p_span)/0.2,lipY));
    vec3 endCap = mix(c0*0.14,c0*0.57,smoothstep(0.4,0.76,bore)*max(0.0,-lipY));
    endCap = mix(endCap,mix(c1,c2,0.55),smoothstep(0.66,0.74,bore));
    metal = mix(metal,endCap,fillw(mouth,0.12));
    return vec4(inked(metal,d*0.75),fillw(d*0.45,0.2));
  }`,
});

export const pipeFracture = defineShape({
  name: 'patch-fracture',
  about: 'A forked incandescent split and the light it casts on the metal.',
  params: { bore: 0.48, gap: 0.035, heat: 1 },
  glsl: `float fissure(vec2 q, vec2 a, vec2 b) {
    vec2 v = b-a;
    return length(q-a-v*clamp(dot(q-a,v)/dot(v,v),0.0,1.0));
  }
  vec4 shape(vec2 uv) {
    vec2 q = uv*0.85;
    q.y *= 0.48/p_bore;
    vec2 a = vec2(-0.24,0.46);
    vec2 b = vec2(0.06,0.17);
    vec2 c = vec2(-0.1,0.035);
    vec2 e = vec2(0.15,-0.16);
    float line = min(fissure(q,a,b),fissure(q,b,c));
    line = min(line,min(fissure(q,c,e),fissure(q,e,vec2(0.04,-0.46))));
    float fork = min(fissure(q,b,vec2(0.25,0.24)),fissure(q,vec2(0.25,0.24),vec2(0.39,0.12)));
    fork = min(fork,fissure(q,c,vec2(-0.35,-0.095)));
    float d = min(line, fork + 0.52*p_gap);
    float shine = halo(d,0.17*p_heat);
    vec3 col = mix(c1,c0,shine);
    col = mix(col,c2,fillw(d-p_gap*1.1,0.05));
    float a0 = max(fillw(d-p_gap*1.9,0.075),EDGE > 0.2 ? 0.84*shine : 0.0);
    return vec4(col,a0 * fillw(abs(q.y)-0.48,0.045));
  }`,
});

export const pipeClamp = defineShape({
  name: 'patch-clamp',
  about: 'Opposed saddle plates with chamfered corners, two ribs and four recessed bolts.',
  params: { bore: 0.48, travel: 0.7, breadth: 0.65, shut: 0, reveal: 1 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 q = uv*2.3;
    float lift = p_travel*(1.0-p_shut);
    vec2 f = vec2(abs(q.x - 0.105*q.y),abs(q.y)-lift);
    float h = p_bore*1.18;
    float w = p_breadth;
    vec2 box = vec2(f.x-w,abs(f.y-0.5*h)-0.5*h);
    float plate = max(max(box.x,box.y),(box.x+box.y+0.105)*0.707);
    float lug = max(f.x-w-0.05,abs(f.y-0.088)-0.081);
    float d = max(min(plate,lug),h*(1.0-p_reveal)-f.y);
    float sy = sign(q.y)*f.y/h;
    vec3 paint = mix(c1*0.33,c0,clamp(0.62+sy*0.54,0.0,1.0));
    paint = mix(paint,c2,0.5*fillw(abs(sy-0.67)-0.085,0.095));
    paint = mix(paint,c1*0.42,fillw(abs(f.x-w+0.14)-0.065,0.09));
    paint = mix(paint,c0,fillw(abs(f.x-w+0.13)-0.031,0.05));
    paint = mix(paint,mix(c0,c1,0.45),fillw(lug,0.12));
    paint *= 1.0-0.72*fillw(f.y-0.027,0.045);
    vec2 nut = vec2(f.x-w+0.135,f.y-0.105);
    float bolt = length(nut);
    paint = mix(paint,c1*0.19,fillw(bolt-0.096,0.09));
    paint = mix(paint,c2,fillw(bolt-0.057,0.055));
    return vec4(inked(paint,d*0.86),fillw(d*0.44,0.16));
  }`,
});

export const pipeWeld = defineShape({
  name: 'patch-weld',
  about: 'A welding point runs along the joined edges, leaving a thin bead that cools behind it.',
  params: { breadth: 0.65, progress: 0.5, flare: 0.25 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 q = uv*1.25;
    float r = p_breadth-0.045;
    float tip = mix(-r,r,p_progress);
    vec2 v = q - vec2(tip,0.0);
    float seam = max(abs(q.y)-0.026,max(-r-q.x,q.x-tip));
    vec2 star = abs(v);
    float ray = min(star.x+star.y*0.16,star.y+star.x*0.24)-p_flare*0.16;
    float hot = max(ray,length(v)-p_flare);
    float glow = halo(length(v),p_flare*1.17+0.001);
    vec3 col = mix(c1,c0,clamp(1.0+v.x*2.2,0.0,1.0));
    col = mix(col,c2,fillw(hot,0.06));
    return vec4(col,max(fillw(min(seam,hot),0.055),EDGE > 0.2 ? glow : 0.0));
  }`,
});
