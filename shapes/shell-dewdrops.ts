import { defineShape } from '../core/define.ts';

export const dewScallop = defineShape({
  name: 'dew-scallop',
  about: 'A fan shell with folded ribs, paired hinge ears and concentric lines of growth.',
  params: { ribs: 9, sheen: 0 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = uv + vec2(0.0, 0.74);
  float a = atan(q.x, max(0.001, q.y));
  float r = length(q);
  float f = a * p_ribs * 3.05;
  float ridge = 0.5 + 0.5 * cos(f);
  float rim = 1.52 - 0.46 * a*a + 0.058 * sqrt(ridge);
  float lip = r - rim;
  float fan = max(lip, abs(q.x)*0.51 - q.y*0.86 - 0.02);
  float ear = max(abs(q.x) + 0.47*q.y - 0.32, abs(q.y-0.048)-0.104);
  float d = min(fan, ear - 0.025);
  float fold = 0.5 + 0.5 * cos(f + 0.65);
  float nacre = smoothstep(0.12, 1.38, r);
  vec3 col = mix(c1, c0, 0.13 + 0.7*fold);
  col = mix(col, c2, nacre * (0.24 + 0.63*pow(fold, 3.0)));
  float band = abs(fract((lip+0.046)*4.6)-0.5);
  col *= 0.82 + 0.18*smoothstep(0.0,0.14,band);
  col = mix(col,c1,0.65*fillw(abs(lip+0.092)-0.016,0.05));
  col = mix(col,c2,0.7*fillw(abs(lip+0.042)-0.014,0.05));
  if (fan > 0.0 && ear < 0.025) col = mix(c1,c2,0.35+0.28*cos(q.y*48.0));
  float sweep = max(0.0,1.0-abs(uv.x+0.34*uv.y-p_sheen)*4.0);
  col = mix(col,c2,0.7*sweep*ridge);
  return vec4(inked(col,d*1.6),fillw(d,0.19));
}`,
});

export const dewLens = defineShape({
  name: 'dew-lens',
  about: 'A domed bead with a dark meniscus, curved lower caustic and two sky reflections.',
  params: { gleam: 0 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = uv;
  q.x *= 1.0 + 0.11*q.y;
  float r = length(q);
  float d = r-0.84;
  vec3 col = mix(c1*0.38,c0,0.29+0.65*smoothstep(-0.2,0.67,-q.y));
  float crescent = max(r-0.73,0.81-length(q-vec2(-0.12,0.25)));
  col = mix(col,c2,fillw(crescent,0.22)*0.86);
  col = mix(col,c1*0.3,smoothstep(0.72,0.81,r));
  vec2 spot = q-vec2(-0.28+0.15*p_gleam,0.34);
  spot.y -= 0.42*spot.x;
  float shine = min(length(spot*vec2(0.8,1.2))-0.21,length(q-vec2(0.19,0.53))-0.084);
  col = mix(col,2.1*(c2+c0),fillw(shine,0.22));
  return vec4(inked(col,d),fillw(d,0.24));
}`,
});

export const dewStar = defineShape({
  name: 'dew-star',
  about: 'A four-point reflection with pinched rays and a bright centre.',
  params: { pinch: 0.047 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 v = abs(uv)*vec2(1.22,1.0);
  float d = (v.x*v.y+p_pinch*(v.x+v.y)-p_pinch*0.92)/(0.2+length(v));
  vec3 col = mix(c2+c0+1.6*c1,c0+c1,smoothstep(0.09,0.65,length(uv)));
  return vec4(col,max(fillw(d,0.2),EDGE*0.46*halo(length(uv),0.62)));
}`,
});
