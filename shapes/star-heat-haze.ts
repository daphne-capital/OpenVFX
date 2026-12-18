import { defineShape } from '../core/index.ts';

// Sample the same rolling front at each star's centre and at each point of the veil.
const air = `
float thermal(vec2 q) {
  float t = p_phase;
  float x = q.x * p_ripple + PLAY * 6.28;
  float lift = sin(t - 0.85 + 0.42*sin(x - t)) * p_travel;
  float crest = 0.11*sin(x + 2.0*t) + 0.046*sin(2.4*x - 3.0*t + 1.4*q.y);
  return (q.y - lift - crest + 0.08) / p_depth;
}
float fieldEdge(vec2 q) {
  return length(q * vec2(1.0, 1.14));
}`;

export const nightThermals = defineShape({
  name: 'night-thermals',
  about: 'A bank of hot air with folded streamers along its leading edge.',
  params: { phase: 0, ripple: 5, travel: 0.42, depth: 0.36, strength: 1 },
  glsl: air + `
vec4 shape(vec2 uv) {
  float t = p_phase;
  float h = thermal(uv);
  vec2 drift = vec2(1.7*uv.x + 3.0*PLAY, h*2.2) + vec2(cos(t), sin(t));
  float grain = vnoise(drift*1.8) - 0.5;
  float fold = h + 0.26*grain + 0.065*sin(uv.x*23.0 + 4.0*t);
  float body = 1.0 - smoothstep(-1.65, 0.94, fold);
  float rim = halo(abs(fold), 0.46);
  float wave = halo(abs(fold + 0.52 + grain*0.42), 0.23);
  float edge = fieldEdge(uv) + 0.09*grain;
  vec3 tint = mix(c1, c0, smoothstep(-1.6, 0.3, fold));
  tint = mix(tint, c2, 0.74*rim + 0.28*wave);
  float a = (0.39*body + 0.34*rim + 0.17*wave) * (1.0-smoothstep(0.45, 0.97, edge));
  if (EDGE < 0.2) {
    float w = (1.0-smoothstep(0.45, 0.94, edge)) * p_strength;
    float d = min(abs(fold) - 0.18*w, abs(fold + 0.52 + grain*0.42) - 0.11*w);
    d = min(d, abs(fold + 1.1 - grain*0.5) - 0.21*w);
    return vec4(tint, fillw(d * p_depth, 0.04) * step(0.06, w));
  }
  return vec4(tint, a*p_strength);
}`,
});

export const refractedStars = defineShape({
  name: 'refracted-stars',
  about: 'Scattered fixed stars whose light bends and fades inside the hot air.',
  params: { phase: 0, ripple: 5, travel: 0.42, depth: 0.36, cells: 6, radius: 0.2, bend: 1, brilliance: 1 },
  glsl: air + `
vec4 shape(vec2 uv) {
  vec2 grid = uv*p_cells + vec2(7.0*PLAY, p_cells);
  vec2 id = floor(grid);
  float r = hash21(id + vec2(13.7, 8.4));
  vec2 centre = 0.23 + 0.54*vec2(hash21(id + 2.1), hash21(id + 11.2));
  vec2 delta = (fract(grid)-centre)/p_cells;
  vec2 q = uv-delta;
  float h = thermal(q);
  float hot = 1.0-smoothstep(-1.45, 0.65, h);
  float shimmer = sin(23.0*q.x + 18.0*q.y + 5.0*p_phase);
  delta += p_bend * hot * vec2(0.009*shimmer, 0.016*cos(4.0*p_phase + 15.0*q.x + h));
  float light = (1.0-0.94*hot)*(1.0-smoothstep(0.64, 0.94, fieldEdge(q)));
  float twinkle = 0.86 + 0.14*cos(3.0*p_phase + 41.0*r);
  float size = p_radius * (0.58 + 0.62*r) * twinkle;
  vec2 v = abs(delta);
  float width = max(size, PIXEL*0.89) * sqrt(light) * p_brilliance;
  float ray = min(v.x, v.y)*3.1 + max(v.x, 0.8*v.y);
  float d = min(length(v)-width*0.49, ray-width);
  vec3 tint = mix(c0, c1, r);
  float point = fillw(d, max(width*0.55, 0.001));
  float bloom = halo(length(v), max(width*1.45, 0.001));
  if (EDGE < 0.2) return vec4(mix(tint, c2, step(0.66,r)), point*step(0.16,light)*step(0.05,p_brilliance));
  return vec4(mix(tint, c2, point*0.78), light * p_brilliance * (point + (1.0-point)*bloom*0.62));
}`,
});
