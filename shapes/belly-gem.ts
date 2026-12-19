import { defineShape } from '../core/define.ts';

export const jellyBelly = defineShape({
  name: 'jelly-belly',
  about: 'A pear-shaped slime with a scalloped foot, a clear gut and reflected light on its skin.',
  params: { plump: 1, breath: 0, beat: 0, film: 0, gaze: 0 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = uv / vec2(p_plump * (1.0 - p_breath * 0.45), 1.0 + p_breath);
  float x = abs(q.x);
  float r = length(vec2(q.x / (0.77 - 0.22*q.y), (q.y-0.02)/0.83));
  float scallop = 0.048 * cos(13.5*q.x) * (1.0-smoothstep(-0.68,-0.42,q.y));
  float d = (r-1.0)*0.74 - scallop;
  vec2 gut = (q-vec2(0.0,-0.18))/vec2(0.62,0.54);
  float g = length(gut);
  float flatLook = 1.0-step(0.2,EDGE);
  if (p_film > 0.5) {
    // The window reflection crosses the stone as well as the flesh around it.
    float band = abs(q.y - 0.38*q.x + 0.26*q.x*q.x + 0.09 - p_breath*1.6);
    float windowLight = fillw(band-0.047,0.06) * (1.0-smoothstep(0.45,0.96,g));
    float rim = stroke(g-0.97,0.042) * smoothstep(0.46,0.85,-gut.y);
    float h = length(vec2((q.x+0.399)*1.45,(q.y-0.546)*0.8));
    float spec = fillw(h-0.111,0.12) + fillw(length(q-vec2(-0.23,0.69))-0.043,0.05);
    spec += fillw(length(vec2((q.x-0.66)*1.9,q.y+0.30))-0.082,0.10);
    float shine = max(spec,rim*0.86);
    float opacity = max(shine,windowLight*(0.19+0.11*p_beat)*(1.0-flatLook));
    return vec4(mix(c0,c1,clamp(shine,0.0,1.0)),min(opacity,1.0)*fillw(d,0.16));
  }
  float pool = 1.0-smoothstep(0.38,1.08,g);
  float edge = smoothstep(0.81,0.98,r);
  float under = smoothstep(0.19,0.72,-q.y);
  float shade = clamp(0.35+0.44*q.y-0.24*q.x+0.43*edge+0.18*pool,0.0,1.0);
  shade = mix(shade,floor(shade*4.0+0.5)*0.25,flatLook);
  vec3 col = mix(c1,c0,shade);
  col = mix(col,c2,0.38*pool*(0.6+p_beat)+0.22*under*edge);
  float eye = length(vec2((x-0.211)*1.26,q.y-0.374));
  float mouth = max(abs(q.y-0.315-3.9*q.x*q.x)-0.015,x-0.077);
  float face = max(fillw(eye-0.067,0.06),fillw(mouth,0.025));
  col = mix(col,c1*0.15,face);
  float pupil = length(q-vec2(sign(q.x)*0.211-0.014+p_gaze,0.398));
  col = mix(col,c2,fillw(pupil-0.019,0.024));
  float cheek = length(vec2((x-0.355)*0.53,q.y-0.287));
  col = mix(col,c2,0.63*fillw(cheek-0.037,0.04));
  float opacity = mix(0.43+0.36*edge+0.16*under+0.13*pool,1.0,max(flatLook,face));
  return vec4(inked(col,d),fillw(d,0.28)*opacity);
}`,
});

export const bellyStone = defineShape({
  name: 'belly-stone',
  about: 'A brilliant cut with a trapezoid crown and three triangular pavilion facets.',
  params: { beat: 0, lean: 0 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = uv;
  q.x -= p_lean*q.y;
  float x = abs(q.x);
  float d = max(q.y-0.59,max(0.78*x+0.62*(q.y-0.12)-0.644,0.75*x-0.66*(q.y+0.82)));
  float mid = q.y-0.12;
  float cut = x-(0.31+0.33*mid);
  float pavilion = x-0.33*(q.y+0.82);
  vec3 side = mix(c1,c0,step(q.x,0.0)*0.63+0.12);
  vec3 col = mix(side,mix(c0,c2,0.21+0.43*p_beat),step(pavilion,0.0));
  vec3 crown = mix(c0,c1,step(0.0,q.x)*0.44);
  crown = mix(crown,c2,1.0-smoothstep(-0.01,0.01,cut));
  crown = mix(crown,c2,0.64*step(x,0.81-0.97*mid)*step(0.31,x)*step(q.x,0.0));
  col = mix(col,crown,step(0.0,mid));
  float seam = min(abs(mid),abs(mix(pavilion,cut,step(0.0,mid))));
  col = mix(col,c2,0.67*fillw(seam-0.022,0.025));
  float gleam = abs(q.x-0.44*q.y+0.63-1.32*p_beat);
  col = mix(col,c2,0.49*fillw(gleam-0.072,0.08));
  float bevel = (1.0-step(0.2,EDGE)) * smoothstep(-0.063,-0.024,d);
  return vec4(inked(mix(col,c1*0.46,bevel),d*1.55),fillw(d,0.23));
}`,
});

export const bellyRadiance = defineShape({
  name: 'belly-radiance',
  about: 'Light fans through jelly around a gem, with a four-point glint on the cut edge.',
  params: { rays: 7, phase: 0, beat: 0, star: 0 },
  glsl: `vec4 shape(vec2 uv) {
  float r = length(uv);
  if (p_star > 0.5) {
    vec2 arms = sqrt(abs(uv));
    float d = arms.x*1.16 + arms.y - 0.89;
    float pin = min(0.31,max(0.1,PIXEL*0.74));
    return vec4(mix(c0,c1,1.0-smoothstep(0.0,0.52,r)),fillw(min(d,r-pin),0.14));
  }
  float a = atan(uv.y,uv.x+0.00001);
  float fan = pow(0.5+0.5*cos(a*p_rays+p_phase),4.0);
  float reach = 0.51 + fan*(0.18+0.16*p_beat);
  float l = 1.0-smoothstep(0.12,reach+0.10,r);
  vec3 col = mix(c0,c1,smoothstep(0.13,0.74,r));
  if (EDGE < 0.2) {
    float spoke = fillw(r-reach*0.78,0.12) * smoothstep(0.27,0.39,r);
    return vec4(mix(c1,c0,0.23+0.28*fan),spoke);
  }
  return vec4(col,l*(0.65+0.34*p_beat));
}`,
});
