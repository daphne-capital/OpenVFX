import { defineShape } from '../core/define.ts';

export const clayPat = defineShape({
  name: 'clay-pat',
  about: 'A thumb-rolled lump of clay with a torn skirt and a dished face under pressure.',
  params: { press: 0, roughness: 1 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = uv + vec2(0.0, 0.06);
  float a = atan(q.y, q.x + 0.00001);
  vec2 seed = vec2(SEED * 17.0, PLAY * 9.0);
  float grain = vnoise(q * 26.0 + seed);
  float folds = sin(5.0*a + seed.x) + 0.6*sin(9.0*a + seed.y) + 0.3*sin(16.0*a);
  float edge = 0.81 + p_roughness * (0.032*folds + 0.034*(grain-0.5));
  float r = length(q);
  float d = r - edge;
  float top = length(q - vec2(0.0, 0.13 - 0.06*p_press)) - edge + 0.075;
  float knead = vnoise(q * 5.5 + seed);
  float lightness = clamp(0.55 + 0.57*q.y - 0.46*q.x + 0.31*(grain-0.5), 0.0, 1.0);
  vec3 face = mix(c1, c0, 0.29 + 0.57*lightness + 0.14*knead);
  face *= 0.81 + 0.16*knead + 0.10*grain;
  float groove = abs(r - 0.60) - 0.054;
  face = mix(face, c1*0.51, p_press * fillw(groove, 0.12));
  face = mix(face, c2, p_press * fillw(abs(r-0.664)-0.024, 0.07) * lightness);
  float lip = fillw(abs(top+0.089)-0.087, 0.12);
  float collar = fillw(0.644-r,0.14);
  face = mix(face, c2 * (0.64 + 0.36*lightness), max(lip,collar) * (0.54 + 0.46*lightness));
  vec3 wall = mix(c1, c2, 0.48) * (0.41 + 0.24*grain + 0.12*sin(24.0*a + seed.x));
  vec3 body = mix(wall, face, fillw(top, 0.26));
  return vec4(inked(body, d), fillw(d, 0.35));
}`,
});

export const clayCut = defineShape({
  name: 'clay-cut',
  about: 'Bevelled incisions in four dies: a fork, an eye, a peak and a double chevron.',
  params: { die: 0, cut: 0.08, fresh: 0 },
  glsl: `float cutLine(vec2 p, vec2 a, vec2 b) {
  vec2 ba = b-a;
  return length(p-a-ba*clamp(dot(p-a,ba)/dot(ba,ba),0.0,1.0));
}
float imprint(vec2 p) {
  vec2 q = vec2(abs(p.x), p.y);
  if (p_die < 0.5) {
    float stem = cutLine(q, vec2(0.0,-0.38), vec2(0.0,0.39));
    return min(stem, cutLine(q, vec2(0.0,-0.04), vec2(0.32,0.22)));
  }
  if (p_die < 1.5) {
    return min(length(p)-0.018, cutLine(abs(p), vec2(0.0,0.34), vec2(0.39,0.0)));
  }
  if (p_die < 2.5) {
    float peak = cutLine(q,vec2(0.0,0.36),vec2(0.32,-0.21));
    float foot = cutLine(q,vec2(0.0,-0.21),vec2(0.32,-0.21));
    return min(min(peak,foot),cutLine(q,vec2(0.0,-0.21),vec2(0.0,-0.41)));
  }
  float stepA = cutLine(q,vec2(0.0,0.37),vec2(0.31,0.07));
  return min(stepA,cutLine(q,vec2(0.0,0.0),vec2(0.31,-0.30)));
}
vec4 shape(vec2 uv) {
  vec2 p = uv + vec2(0.0,0.06);
  float w = max(p_cut, PIXEL*0.56);
  float d = imprint(p)-w;
  float bevel = imprint(p+vec2(-0.016,0.041))-w-0.009;
  vec3 inner = mix(c0*0.26, c1, 0.19 + 0.81*p_fresh);
  vec3 col = mix(c2, inner, fillw(d,0.09));
  return vec4(col, fillw(min(d,bevel),0.12));
}`,
});

export const sealDie = defineShape({
  name: 'seal-die',
  about: 'Short stamping tool with a rounded grip, narrow stem and wide stepped foot.',
  params: {},
  glsl: `vec4 shape(vec2 uv) {
  float x = abs(uv.x);
  float knob = length((uv-vec2(0.0,0.48))*vec2(0.89,1.0))-0.35;
  float neck = max(x-0.18-0.27*uv.y*uv.y, abs(uv.y)-0.38);
  float rim = max(x-0.42, abs(uv.y+0.33)-0.074);
  float foot = length(max(abs(uv-vec2(0.0,-0.56))-vec2(0.48,0.09),0.0))-0.075;
  float d = min(min(knob, neck), min(rim,foot));
  float shine = fillw(abs(uv.x+0.075)-0.085,0.12);
  vec3 col = mix(c1*0.34,c0,0.12+0.86*shine);
  col = mix(col,c0,fillw(knob+0.064,0.13));
  col = mix(col,c2,fillw(length(uv-vec2(-0.12,0.59))-0.105,0.16));
  col = mix(col,mix(c0,c2,0.32+0.52*shine),fillw(rim,0.1));
  col = mix(col,c2,fillw(abs(uv.y+0.59)-0.045,0.1));
  return vec4(inked(col,d),fillw(d,0.25));
}`,
});
