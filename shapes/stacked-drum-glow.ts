import { defineShape } from '../core/define.ts';

export const lacedDrum = defineShape({
  name: 'laced-drum',
  about: 'A curved drum shell with zigzag tension cords and a recessed skin.',
  params: { depth: 0.27, tilt: 0.31, ties: 4, phase: 0, warmth: 0 },
  glsl: `vec4 shape(vec2 uv) {
  uv.y *= p_tilt+p_depth+0.05;
  float x = uv.x / 0.72;
  float h = p_depth;
  float t = p_tilt;
  float skin = (length(vec2(x, (uv.y-h)/t))-1.0)*t;
  float base = (length(vec2(x, (uv.y+h)/t))-1.0)*t;
  float d = min(max(abs(uv.x)-0.72, abs(uv.y)-h), min(skin,base));
  float a = asin(clamp(x,-0.999,0.999));
  float y = uv.y + t*sqrt(max(0.0,1.0-x*x));
  float cord = abs(fract((a+p_phase)*p_ties/3.14159)-0.5)*2.0;
  float line = abs(y - (cord-0.5)*1.62*h);
  float edge = abs(abs(y)-h);
  vec3 wood = mix(c0,c1,0.13 + 0.43*pow(max(0.0,1.0-abs(x+0.38)),2.0));
  wood *= 0.70 + 0.14*cos(14.0*a) + 0.15*p_warmth;
  vec3 paint = mix(wood,c2,stroke(line,0.035+0.033*p_ties*h));
  paint = mix(paint,c1,fillw(edge-0.064,0.08));
  paint = mix(paint,c2,stroke(edge-0.037,0.017));
  vec3 leather = mix(c0,c1,0.26+0.28*(1.0-abs(x))+0.2*p_warmth);
  paint = mix(paint,leather,fillw(skin+0.014,0.07));
  paint = mix(paint,c2,stroke(skin+0.026,0.033));
  return vec4(inked(paint,d*1.7),fillw(d,0.15));
}`,
});

export const drumEcho = defineShape({
  name: 'drum-echo',
  about: 'A luminous crescent tracing the exposed front of a hoop.',
  params: { tilt: 0.31, strength: 1 },
  glsl: `vec4 shape(vec2 uv) {
  float boundary = max(abs(uv.x),abs(uv.y));
  uv.y *= p_tilt+0.23;
  float d = abs(length(vec2(uv.x/0.72, uv.y/p_tilt))-1.0)*p_tilt;
  float end = max(uv.y-0.02, abs(uv.x)-0.75*p_strength);
  float w = 0.046*p_strength;
  float stripe = fillw(max(end,d-w),0.08);
  float glow = halo(max(d,end),0.14)*p_strength*(1.0-smoothstep(0.85,0.99,boundary));
  return vec4(mix(c0,c1,stripe),max(stripe*smoothstep(0.0,0.1,p_strength),glow*EDGE));
}`,
});

export const drumImprint = defineShape({
  name: 'drum-imprint',
  about: 'A resonant spot or a palm and five splayed fingertips on a drumhead.',
  params: { stamp: 0, heat: 1, wave: 0 },
  glsl: `float finger(vec2 p, vec2 start, vec2 finish, float r) {
  vec2 v = finish-start;
  vec2 q = p-start;
  return length(q-v*clamp(dot(q,v)/dot(v,v),0.0,1.0))-r;
}
vec4 shape(vec2 uv) {
  float l = length(uv);
  float wave = abs(l-0.80*p_wave)-0.044*p_heat;
  float d = l-0.52*p_heat;
  if(p_stamp>0.5) {
    vec2 p = uv;
    d = length((p+vec2(0.0,0.23))*vec2(1.03,0.85))-0.34;
    d = min(d,finger(p,vec2(-0.31,-0.25),vec2(-0.63,0.04),0.093));
    d = min(d,finger(p,vec2(-0.24,0.17),vec2(-0.34,0.59),0.076));
    d = min(d,finger(p,vec2(-0.064,0.20),vec2(-0.085,0.76),0.078));
    d = min(d,finger(p,vec2(0.13,0.17),vec2(0.18,0.67),0.074));
    d = min(d,finger(p,vec2(0.30,0.10),vec2(0.44,0.46),0.068));
    d += 0.026*(1.0-p_heat);
  } else {
    d = min(d,wave);
  }
  float body = fillw(d,0.08);
  float bloom = halo(max(0.0,d),0.22)*EDGE*p_heat;
  float fade = EDGE > 0.2 ? p_heat : smoothstep(0.0,0.12,p_heat);
  return vec4(mix(c0,c1,body*p_heat),max(body,bloom)*fade);
}`,
});
