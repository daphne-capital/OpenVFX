import { defineShape } from '../core/define.ts';

// A common local origin lets the cloth, the return folds and the wrap close on the knot together.
export const bowLoops = defineShape({
  name: 'satin-bow-loops',
  about: 'Two gathered loops with a turned-under lip and a reflection across the weave.',
  params: { lift: 0.28, tilt: 0, full: 1, light: 0.5, sheen: 1 },
  glsl: `vec4 shape(vec2 uv) {
  float x = abs(uv.x);
  float s = clamp(x / 0.86, 0.0, 1.0);
  float mid = p_lift * s + p_tilt * uv.x + 0.04 * sin(s * 3.14159);
  float y = uv.y - mid;
  float h = (0.077 + 0.30 * smoothstep(0.0, 0.92, s)) * p_full;
  vec2 q = vec2(x - 0.68 + y * 0.14, abs(y) - h + 0.17);
  float d = length(max(q, vec2(0.0))) + min(max(q.x,q.y),0.0) - 0.17;
  float v = y / h;
  float hem = v + 0.51 + 0.31 * sin(4.3 * s) + 0.10 * v * v;
  float crease = abs(v - 0.13 + 0.45 * s - 0.07 * sin(s * 8.0));
  float gloss = abs(s - p_light + 0.085 * v + 0.08 * sign(uv.x));
  float shine = (0.65 * exp(-95.0 * gloss * gloss) + 0.26 * smoothstep(0.63,0.94,v)) * p_sheen;
  float gather = (1.0-smoothstep(0.18,0.74,s)) * exp(-26.0*crease*crease);
  float pleat = (1.0-smoothstep(0.24,0.69,s)) * exp(-38.0*(v-0.39)*(v-0.39));
  vec3 cloth = mix(c1 * 0.34, c0, smoothstep(0.02,0.59,s) * (1.0 - gather));
  cloth = mix(cloth,c2,clamp(shine * (1.0-0.73*gather) + 0.14*v + 0.31*pleat,0.0,0.96));
  vec3 back = mix(c1 * 0.28,c0 * 0.83,smoothstep(-0.32,-0.03,hem));
  vec3 col = mix(back,cloth,smoothstep(-0.025,0.035,hem));
  col = mix(col,c2,0.67 * exp(-320.0*hem*hem) * smoothstep(0.25,0.65,s));
  return vec4(inked(col, d * 1.8), max(fillw(d,0.17), EDGE * 0.28 * halo(max(d,0.0),0.09)));
}`,
});

export const bowTails = defineShape({
  name: 'satin-bow-tails',
  about: 'Swallowtail ribbons with a travelling bend, a woven border and a shifting band of light.',
  params: { wave: 0, curl: 0.1, band: 0.14, spread: 0.4, sheen: 1 },
  glsl: `vec4 shape(vec2 uv) {
  float side = sign(uv.x);
  float t = clamp(-uv.y / 0.84,0.0,1.0);
  float bend = t - 0.19 * smoothstep(0.57,1.0,t);
  float phase = p_wave - 6.8 * bend + 0.64 * side;
  float x = abs(uv.x) - 0.04 - p_spread * t - p_curl * bend * side * sin(phase);
  float w = p_band * (0.62 + 0.42 * smoothstep(0.0,0.54,t) + 0.1 * cos(phase));
  float v = x / w;
  float tip = -uv.y - 0.84 + 0.13 * (1.0 - abs(v)) + 0.038 * side + 0.021 * v;
  float d = max(max(uv.y - 0.01,abs(x)-w),tip);
  float light = 0.5 + 0.5 * cos(phase + 0.46 * v);
  float thread = smoothstep(0.73,0.8,abs(v)) * (1.0-smoothstep(0.83,0.9,abs(v)));
  vec3 col = mix(c1 * 0.46,c0,clamp(0.52 + 0.47 * light - 0.23 * v,0.0,1.0));
  col = mix(col,c2,clamp((pow(light,6.0)*0.68 + thread*0.55) * p_sheen,0.0,0.95));
  return vec4(inked(col,d * 2.2),max(fillw(d,0.12),EDGE*0.21*halo(max(d,0.0),0.065)));
}`,
});

export const bowWrap = defineShape({
  name: 'satin-bow-wrap',
  about: 'A padded centre wrap with two rolled edges.',
  params: { light: 0 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = abs(uv) - vec2(0.38 + 0.08 * uv.y * uv.y,0.53);
  float d = length(max(q,vec2(0.0))) + min(max(q.x,q.y),0.0) - 0.27;
  float band = uv.x + 0.14 * uv.y - p_light;
  vec3 col = mix(c1*0.48,c0,smoothstep(0.0,0.47,-d));
  col = mix(col,c2,0.77 * exp(-13.0 * band * band) + 0.18 * smoothstep(0.3,0.69,uv.y));
  return vec4(inked(col,d),fillw(d,0.6));
}`,
});

export const satinGlint = defineShape({
  name: 'satin-bow-glint',
  about: 'A four-point reflection with long curved tips.',
  params: {},
  glsl: `vec4 shape(vec2 uv) {
  vec2 a = abs(uv) * vec2(1.48,1.22);
  float d = (a.x + 0.12) * (a.y + 0.12) - 0.118;
  float rays = fillw(d,0.08) * (1.0 - smoothstep(0.5,0.78,length(uv)));
  return vec4(mix(c1,c0,smoothstep(0.0,0.50,length(uv))),max(rays,EDGE * halo(length(uv),0.56)));
}`,
});
