import { defineShape } from '../core/index.ts';

// The hinge sits at the right. The two leaves rise in opposite directions
// with distance from it; the pleats and their tears use the same opening.
export const forgeBellows = defineShape({
  name: 'forge-bellows',
  about: 'Hinged boards with riveted grips, folded leather and a tapered air nozzle.',
  params: { open: 0.6, folds: 4, depth: 0.06, grip: 0.3 },
  glsl: `vec4 shape(vec2 uv) {
    float x = uv.x;
    float y = abs(uv.y);
    float back = clamp((0.34-x)/0.91, 0.0, 1.0);
    float h = 0.062 + back*p_open;
    float row = (uv.y/h*0.5+0.5)*p_folds;
    float ridge = 1.0-abs(fract(row)*2.0-1.0);
    float edge = -0.57 + p_depth*(1.0-ridge);
    float sack = max(max(edge-x,x-0.34),y-h);
    float rim = (0.34-x)*p_open/0.91 + 0.062;
    float board = max(max(-0.605-x,x-0.37),abs(y-rim)-0.054);
    float handle = max(max(-0.59-p_grip-x,x+0.57),abs(y-rim+0.008)-0.032);
    float endcap = length(vec2(x+0.59+p_grip,y-0.062-(0.93+p_grip)*p_open/0.91+0.008))-0.046;
    float pipe = max(max(0.29-x,x-0.66),y-0.093+0.145*(x-0.29));
    float collar = max(abs(x-0.359)-0.055,y-0.124);
    float lip = max(abs(x-0.649)-0.022,y-0.067);
    float metal = min(min(pipe,collar),lip);
    float wood = min(board,min(handle,endcap));
    float d = min(min(sack,wood),metal);
    float facet = smoothstep(0.42,0.54,fract(row));
    vec3 leather = mix(c1,c0,0.14+0.66*ridge);
    leather *= (0.46+0.44*facet+0.10*ridge)*(0.80+0.20*back);
    leather = mix(leather,c0,0.54*stroke((ridge-1.0)*h/p_folds,0.013));
    vec3 rail = mix(c2,c0,0.25+0.56*smoothstep(-0.045,0.04,y-rim));
    rail *= 0.63+0.37*smoothstep(-0.04,-0.005,y-rim);
    rail = mix(rail,c2,stroke(y-rim-0.026,0.012));
    float pin = length(vec2(mod(x+0.64,0.22)-0.11,y-rim));
    rail = mix(rail,c1,fillw(pin-0.026,0.045));
    rail = mix(rail,c2,fillw(pin-0.015,0.035));
    vec3 body = mix(leather,rail,fillw(wood,0.09));
    vec3 brass = mix(c1,c2,0.34+0.65*smoothstep(-0.055,0.038,uv.y));
    brass = mix(brass,c0,0.55*fillw(min(collar,lip),0.10));
    brass = mix(brass,c2,stroke(uv.y-0.028,0.016));
    body = mix(body,brass,fillw(metal,0.13));
    return vec4(inked(body,1.8*d),fillw(d,0.13));
  }`,
});

export const pressureSplit = defineShape({
  name: 'pressure-split',
  about: 'A forked light leak buckling with the folds as pressure drops.',
  params: { open: 0.6, seam: 0.024, heat: 1 },
  glsl: `vec4 shape(vec2 uv) {
    float h = 0.062+p_open*clamp((0.34-uv.x)/0.91,0.0,1.0);
    float t = (uv.x+0.535)/0.81;
    float f = clamp(t,0.0,1.0)*8.0;
    float j = floor(f);
    float a = hash21(vec2(j,PLAY*16.0));
    float b = hash21(vec2(j+1.0,PLAY*16.0));
    float z = mix(a,b,fract(f));
    float line = (z-0.5)*0.71+0.15*sin(t*8.0);
    float mainD = abs(uv.y-line*h)*0.78;
    float fork = abs(uv.y-(line+1.85*(t-0.33))*h);
    float fork2 = abs(uv.y-(line-2.7*(0.68-t))*h);
    float arms = min(max(fork,abs(t-0.48)-0.15),max(fork2,abs(t-0.55)-0.13));
    float w = p_seam*p_heat*(0.65+0.35*sin(3.14159*clamp(t,0.0,1.0)));
    float d = max(min(mainD-w,arms-w*0.62),max(abs(t-0.5)-0.5,abs(uv.y)-h*0.89));
    float shine = halo(max(0.0,d),w*3.0+0.001);
    float rim = fillw(d-0.014*p_heat,0.035);
    vec3 hot = mix(c2,c1,fillw(d,0.018));
    hot = mix(hot,c0,fillw(d+w*0.34,0.014));
    return vec4(hot,max(rim,shine*p_heat*0.46)*smoothstep(0.0,0.13,p_heat));
  }`,
});
