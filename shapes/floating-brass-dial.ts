import { defineShape } from '../core/define.ts';

export const brassDial = defineShape({
  name: 'floating-brass-dial',
  about: 'Polished stepped bezel with a recessed chapter ring and engraved compass rose.',
  params: { marks: 12, shine: 0, rim: 0.17, enamel: 0 },
  glsl: `vec4 shape(vec2 uv) {
  float r = length(uv);
  float angle = atan(uv.x, uv.y + 0.00001);
  float edge = 0.92 - p_rim;
  float x = (r - edge) / p_rim;
  float key = cos(2.0 * angle + p_shine);
  float shine = pow(max(key, 0.0), 6.0);
  float bevel = 0.52 + 0.29 * cos(6.28318 * (x - 0.32)) + 0.17 * key;
  vec3 brass = c0 * bevel + c2 * (shine * 0.47 + 0.24 * fillw(abs(x - 0.86) - 0.055, 0.06));
  brass *= 1.0 - 0.54 * fillw(abs(x - 0.65) - 0.044, 0.06);
  float t = r / edge;
  vec3 enamel = c1 * (0.19 + 0.15 * (1.0 - t) + 0.055 * uv.y + 0.66 * p_enamel);
  float chapter = fillw(abs(t - 0.812) - 0.151, 0.12);
  enamel = mix(enamel, c2, chapter * p_enamel * 0.84);
  float sector = angle * p_marks / 6.2831853;
  float major = abs(fract(sector + 0.5) - 0.5) * 6.2831853 * r / p_marks;
  float minor = abs(fract(4.0 * sector + 0.5) - 0.5) * 1.5707963 * r / p_marks;
  float ticks = fillw(max(major - max(0.025, PIXEL * 0.56), abs(t - 0.81) - 0.116), 0.12);
  if (PIXEL < 0.035) {
    ticks = max(ticks, fillw(max(minor - 0.009, abs(t - 0.881) - 0.041), 0.05));
  }
  float track = max(fillw(abs(t - 0.963) - 0.016, 0.05), fillw(abs(t - 0.656) - 0.009, 0.04));
  float rose = abs(fract(angle * 1.27323954 + 0.5) - 0.5);
  float petal = fillw(rose * t + t * 0.16 - 0.094, 0.08);
  enamel = mix(enamel, c0 * (0.27 + 0.22 * step(0.0, sin(angle * 8.0))), petal);
  enamel = mix(enamel, c0 * 0.78, track);
  enamel = mix(enamel, mix(c0, c2, 0.38 * (1.0 - p_enamel)), ticks);
  vec3 col = mix(brass, enamel, fillw(r - edge, 0.12));
  float d = r - 0.92;
  return vec4(inked(col, d * 1.7), fillw(d, 0.15));
}`,
});

export const dialPointer = defineShape({
  name: 'floating-dial-pointer',
  about: 'Two faces of a lance hand, a counterweight and a spun metal pivot.',
  params: { reach: 0.61 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = vec2(uv.x, uv.y / p_reach);
  float width = max(0.098 * (1.0 - abs(q.y)), min(0.072, 0.66 * PIXEL));
  float lance = max(abs(q.x) - width, max(-q.y - 0.4, q.y - 1.0) * p_reach);
  float weight = length(uv + vec2(0.0, 0.36 * p_reach)) - 0.074;
  float d = min(lance, weight);
  vec3 col = mix(c0, mix(c0, c2, 0.59), step(0.0, q.x));
  float hub = length(uv);
  col = mix(col, c1 * (0.67 + uv.y * 3.0), fillw(hub - 0.116, 0.12));
  col = mix(col, c2, fillw(length(uv - vec2(0.012, 0.015)) - 0.045, 0.06));
  d = min(d, hub - 0.116);
  return vec4(inked(col, d * 3.0), fillw(d, 0.1));
}`,
});

export const dialLight = defineShape({
  name: 'floating-dial-light',
  about: 'Slanting columns of light caught in mist above a bright elliptical footprint.',
  params: { spread: 0.5, drift: 0 },
  glsl: `vec4 shape(vec2 uv) {
  float y = uv.y;
  float w = p_spread * (0.88 - 0.29 * y);
  float x = (uv.x + 0.17 * (y + 0.7) + p_drift) / w;
  float beam = max(0.0, 1.0 - abs(x));
  float stripe = max(0.0, 1.0 - abs(x + 0.47) * 8.0);
  float taper = smoothstep(-0.81, -0.62, y) * (1.0 - smoothstep(0.44, 0.98, y));
  float shaft = (0.49 * beam + 0.29 * stripe) * taper;
  vec2 floorUV = vec2(uv.x / (1.13 * p_spread), (y + 0.73) * 9.0);
  float r = length(floorUV);
  float pool = max(0.0, 1.0 - r) * 0.8 + 0.47 * fillw(abs(r - 0.82) - 0.06, 0.1);
  if (EDGE < 0.2) {
    float fan = smoothstep(-0.52, -0.16, y) * (1.0 - smoothstep(0.63, 0.98, y));
    float left = fillw(abs(x + 0.61) - 0.055 * fan, 0.07) * step(-0.17, y);
    float right = fillw(abs(x - 0.55) - 0.09 * fan, 0.08) * step(y, 0.69);
    shaft = max(max(left, right), fillw(abs(x + 0.09) - 0.22 * fan, 0.1)) * step(0.05, fan);
    pool = max(fillw(r - 0.53, 0.1), fillw(abs(r - 0.86) - 0.09, 0.1));
  }
  vec3 ray = mix(c0 * 0.48, c1, 0.38 * stripe + 0.27 * beam);
  return vec4(mix(ray, mix(c0, c2, 0.54), pool), max(pool, shaft));
}`,
});
