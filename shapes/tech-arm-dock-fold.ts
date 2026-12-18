import { defineShape } from '../core/define.ts';

// All lengths are local to the individual piece of hardware.
export const armPlate = defineShape({
  name: 'arm-dock-plate',
  about: 'A tapered servo housing with a recessed slide rail, end bands and a raised spine.',
  params: { taper: 0.18 },
  glsl: `vec4 shape(vec2 coords) {
    vec2 uv = coords * 1.25;
    vec2 a = abs(uv);
    float h = 0.83 - p_taper * uv.x;
    float d = max(max(a.x - 0.98, a.y - h), a.x + a.y * 0.36 - 0.98 - h*0.19);
    float rail = max(abs(uv.x + 0.03) - 0.53, abs(uv.y + 0.05) - 0.23);
    float line = max(abs(uv.x + 0.05) - 0.40, abs(uv.y + 0.05) - 0.065);
    vec3 col = mix(c0, c1, fillw(uv.y + h*0.52, 0.2));
    col = mix(col, c1, fillw(rail, 0.18));
    col = mix(col, c2, fillw(line, 0.08));
    col = mix(col, c1, fillw(abs(a.x - 0.69) - 0.045, 0.08));
    col = mix(col, c2, fillw(abs(uv.y - h*0.73) - 0.065, 0.1));
    return vec4(inked(col, d*1.7), fillw(d, 0.26));
  }`,
});

export const armBearing = defineShape({
  name: 'arm-dock-bearing',
  about: 'Stepped bearing with a driver slot and two opposing index marks.',
  params: {},
  glsl: `vec4 shape(vec2 coords) {
    vec2 uv = coords * 1.25;
    float r = length(uv);
    float d = r - 0.92;
    vec3 col = mix(c0, c1, fillw(r-0.71, 0.2));
    col = mix(col, c2, fillw(r-0.46, 0.2));
    col = mix(col, c0, fillw(max(abs(uv.x)-0.30,abs(uv.y)-0.09),0.1));
    col = mix(col, c2, fillw(max(abs(uv.x)-0.09,abs(abs(uv.y)-0.80)-0.1),0.1));
    return vec4(inked(col,d), fillw(d,0.36));
  }`,
});

export const armPincer = defineShape({
  name: 'arm-dock-pincer',
  about: 'Opposed angular fingers with inlaid contact pads that meet at the tip.',
  params: { gap: 0.45 },
  glsl: `float fingerBar(vec2 p,vec2 a,vec2 b) {
    vec2 v=b-a;
    return length(p-a-v*clamp(dot(p-a,v)/dot(v,v),0.0,1.0));
  }
  vec4 shape(vec2 coords) {
    vec2 uv = coords * 1.25;
    vec2 p = vec2(uv.x,abs(uv.y));
    vec2 a = vec2(-0.37, p_gap+0.30);
    vec2 b = vec2(0.42, a.y);
    vec2 tip = vec2(0.78, p_gap);
    float pad = fingerBar(p,b,tip)-0.131;
    float bar = min(fingerBar(p,vec2(-0.83,0.03),a),fingerBar(p,a,b))-0.16;
    float d = min(bar,pad);
    vec3 col = mix(c0,c1,fillw(pad,0.12));
    col = mix(col,c2,fillw(fingerBar(p,a,b)-0.049,0.08));
    return vec4(inked(col,d),fillw(d,0.15));
  }`,
});

export const armCradle = defineShape({
  name: 'arm-dock-cradle',
  about: 'Recessed docking cassette with raised side stops, a sliding front shield and striped end caps.',
  params: { close: 0, bars: 4 },
  glsl: `vec4 shape(vec2 coords) {
    vec2 uv = coords * 1.25;
    vec2 a = abs(uv);
    float top = -0.24 + 0.88*p_close;
    float lip = max(uv.y-top,a.x-0.85);
    float side = max(0.77 - a.x, uv.y-0.81+max(a.x-0.90,0.0)*2.5);
    float bevel = max(a.x-0.97,max(-uv.y-0.91,a.x-uv.y*0.33-1.15));
    float d = max(bevel,min(lip,side));
    vec3 col = mix(c0,c1,fillw(uv.y+0.64,0.18));
    float cap = max(0.76-a.x,abs(uv.y-0.08)-0.61);
    col = mix(col,c1,fillw(cap,0.14));
    float stripe = abs(fract((a.x-uv.y*0.12)*12.0)-0.5)-0.23;
    col = mix(col,c0,fillw(max(cap+0.014,stripe*0.1),0.035));
    float sill = max(a.x-0.76, abs(uv.y-top+0.08)-0.052);
    col = mix(col,c2,fillw(sill,0.08));
    float vent = max(abs(a.x-0.48)-0.20,abs(uv.y+0.48)-0.104);
    float slot = abs(fract((a.x-uv.y*0.05)*p_bars/0.4)-0.5)-0.32;
    col = mix(col,c1,fillw(max(vent,slot*0.13),0.05));
    return vec4(inked(col,d*1.9),fillw(d,0.13));
  }`,
});
