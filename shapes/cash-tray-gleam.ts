import { defineShape } from '../core/define.ts';

export const cashDrawer = defineShape({
  name: 'cash-drawer',
  about: 'A register with a recessed keypad, a segmented readout and a divided drawer sliding towards the viewer.',
  params: { travel: 0.85, bins: 4 },
  glsl: `float cashBox(vec2 p, vec2 b, float r) {
  vec2 q = abs(p) - b + r;
  return length(max(q, 0.0)) + min(max(q.x,q.y), 0.0) - r;
}
vec4 shape(vec2 uv) {
  float front = 0.21 - p_travel;
  vec2 q = vec2(uv.x / (1.0 - 0.14*uv.y), uv.y);
  float shell = cashBox(q-vec2(0.0,0.455),vec2(0.817,0.305),0.075);
  float drawer = cashBox(q-vec2(0.0,0.21-p_travel*0.5),vec2(0.785,p_travel*0.5+0.028),0.034);
  vec2 face = uv-vec2(0.0,front-0.092);
  float lip = cashBox(face,vec2(0.818-0.11*front,0.125),0.038);
  float d = min(shell,min(drawer,lip));
  vec3 col = mix(c1,c0,0.22+0.63*smoothstep(0.23,0.72,q.y));
  col *= 0.52+0.48*smoothstep(0.274,0.302,q.y);
  col = mix(col,c2,fillw(abs(shell+0.038)-0.011,0.05)*step(0.65,q.y));
  vec2 panel = q-vec2(-0.385,0.498);
  float display = cashBox(panel,vec2(0.314,0.149),0.032);
  col = mix(col,c1*0.24,fillw(display,0.18));
  vec2 num = vec2(mod(panel.x,0.127)-0.0635,panel.y);
  float digit = abs(cashBox(num,vec2(0.037,0.078),0.012))-0.014;
  col = mix(col,c2,fillw(max(digit,abs(panel.x)-0.25),0.045));
  vec2 pad = q-vec2(0.356,0.493);
  vec2 key = mod(pad,vec2(0.157,0.148))-vec2(0.0785,0.074);
  float cap = cashBox(key,vec2(0.064,0.058),0.012);
  float limit = max(abs(pad.x)-0.31,abs(pad.y)-0.147);
  col = mix(col,c1*0.36,fillw(max(cap-0.009,limit),0.06));
  col = mix(col,mix(c2,c0,step(0.16,pad.x)),fillw(max(cap+0.009,limit),0.06));
  col = mix(col,c1*0.39,fillw(drawer,0.2));
  vec2 bin = vec2(mod(q.x+0.76,1.52/p_bins)-0.76/p_bins,q.y-(0.21+front)*0.5);
  float well = cashBox(bin,vec2(0.76/p_bins-0.024,max(0.006,p_travel*0.5-0.027)),0.025);
  float deck = max(drawer+0.024,abs(q.x)-0.76);
  col = mix(col,mix(c0,c2,0.68),fillw(deck,0.15));
  col = mix(col,c1*(0.19+0.34*smoothstep(front,0.21,q.y)),fillw(max(deck,well),0.14));
  vec3 apron = mix(c1,c2,0.48+0.47*smoothstep(-0.12,0.1,face.y));
  apron = mix(apron,c0,fillw(abs(face.y-0.084)-0.012,0.05));
  float pull = cashBox(face,vec2(0.273,0.06),0.029);
  apron = mix(apron,c1*0.25,fillw(pull,0.08));
  apron = mix(apron,c2,fillw(cashBox(face-vec2(0.0,0.016),vec2(0.226,0.023),0.014),0.05));
  apron = mix(apron,c2,fillw(length(vec2(abs(face.x)-0.67,face.y))-0.022,0.04));
  col = mix(col,apron,fillw(lip,0.22));
  return vec4(inked(col,d*1.6),fillw(d,0.32));
}`,
});

export const tillMoney = defineShape({
  name: 'till-money',
  about: 'A milled stack with a raised coin rim, a diamond stamp and a moving reflection, clipped at the register slot.',
  params: { height: 0.36, shine: 0, edge: 1 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 v = vec2(uv.x,(uv.y-p_height*0.5)*1.53);
  float r = length(v);
  float d = length(vec2(uv.x,max(abs(uv.y)-p_height*0.5,0.0)*1.53))-0.8;
  float ridge = fract((uv.y+0.51*sqrt(max(0.0,1.0-uv.x*uv.x/0.64)))*7.0+0.5);
  vec3 col = c0*(0.39+0.34*step(0.34,ridge)+0.23*(1.0-abs(uv.x)));
  vec3 top = mix(c0,c1,0.12+0.34*smoothstep(-0.62,0.66,v.y-v.x));
  top = mix(top,c0*0.51,stroke(r-0.602,0.08));
  top = mix(top,c1,stroke(r-0.714,0.057)*smoothstep(-0.4,0.3,v.y-v.x));
  top = mix(top,c0*0.52,fillw(abs(v.x)*1.38+abs(v.y)-0.411,0.32));
  top = mix(top,c1,fillw(abs(v.x)*1.38+abs(v.y-0.045)-0.26,0.25));
  top = mix(top,c2,p_shine*fillw(abs(v.x-0.38*v.y+0.3)-0.18,0.16));
  col = mix(col,top,fillw(r-0.8,0.5));
  d = max(d,uv.y-p_edge);
  return vec4(inked(col,d),fillw(d,0.55));
}`,
});

export const tillGleam = defineShape({
  name: 'till-gleam',
  about: 'A pointed reflection with a hot centre and a small companion fleck.',
  params: { pinch: 0.29 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 p = abs(uv)*vec2(1.34,1.0);
  float d = (sqrt(p.x)+sqrt(p.y)-0.97)*p_pinch;
  d = min(d,length(uv-vec2(0.42,0.42))-0.091);
  float a = max(fillw(d,0.12),EDGE*0.65*halo(length(uv),0.61));
  vec3 beam = mix(c0,c1,smoothstep(0.1,0.53,length(uv)));
  return vec4(mix(beam,c2,fillw(d+0.021,0.07)),a);
}`,
});
