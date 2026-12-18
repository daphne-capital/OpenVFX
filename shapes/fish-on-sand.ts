import { defineShape } from '../core/define.ts';

export const rippleSand = defineShape({
  name: 'fish-ripple-sand',
  about: 'A shoal of sand with scalloped edges, little lee slopes and moving bands of refracted light.',
  params: { ridges: 6, light: 0, phase: 0, drift: 0, tint: 1, sunlight: 1 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = uv + vec2(0.12 * uv.y, 0.0);
  float bank = vnoise(q * 4.2 + p_phase);
  float border = length(q) - 0.83 - 0.14 * (bank - 0.5) - 0.035 * sin(12.0*q.x + 6.0*q.y);
  float w = uv.y + 0.09 * sin(4.8*uv.x + 2.5*uv.y + p_phase) + 0.04 * sin(9.0*uv.x - 4.0*uv.y);
  float ridge = 3.141593 * p_ridges * w;
  float slope = 0.5 + 0.5 * sin(ridge + 0.64 * sin(ridge));
  float grain = hash21(floor(uv * 145.0) + p_phase);
  float fleck = hash21(floor(uv * 49.0) + p_phase);
  float shade = 0.18 + 0.42 * slope + 0.22 * bank + 0.17 * (grain - 0.5);
  vec3 sand = mix(c1, c0, shade);
  sand = mix(sand, c2, 0.21 + 0.24 * slope + 0.22 * step(0.97, fleck));
  sand = mix(vec3((sand.r + sand.g + sand.b) / 3.0), sand, p_tint);
  if (p_light > 0.5) {
    vec2 flow = uv * vec2(9.0, 12.0) + p_phase;
    float a = sin(flow.x + 1.6*sin(flow.y*0.7 + p_drift));
    float b = sin(flow.y + 1.3*cos(flow.x*0.74 - p_drift));
    float seam = abs(a + b + 0.36*sin(flow.x + flow.y + p_drift));
    float d = max(border + 0.05, (seam - 0.19) * 0.065);
    return vec4(p_sunlight * mix(c2,c0,0.24 + 0.15*a), fillw(d,0.10));
  }
  return vec4(inked(sand * p_sunlight, border * 3.0), fillw(border, 0.45));
}`,
});

export const shoalShadow = defineShape({
  name: 'fish-shoal-shadow',
  about: 'A projected fish with swept paired fins and a forked tail bending behind the spine.',
  params: { beat: 0, bend: 0.12, girth: 1, shade: 0.22, blur: 0.05 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 local = uv * 1.24;
  float x = local.x;
  float aft = smoothstep(-0.26,0.92,-x);
  float y = abs(local.y - p_bend * aft * sin(p_beat + x*3.2));
  float width = p_girth * (0.23 + 0.105 * x);
  float body = (length(vec2((x - 0.1) / 0.72, y / width)) - 1.0) * width;
  float tail = max(max(x+0.47, y - 0.052 + (x+0.47)*0.58), max(-x - 0.69 - y*0.76, -x - 0.88 + y*0.1));
  float fin = max(max(0.03 - x - 0.21*y, x - 0.46 + 1.05*y), y - 0.37*p_girth);
  float d = min(min(body,tail),fin);
  float edge = smoothstep(-0.12, 0.03, d);
  vec3 tone = mix(c1, c0, 0.25 + 0.38*edge);
  tone = mix(tone, c2, 0.12 + 0.21*edge);
  float penumbra = halo(max(d,0.0),p_blur);
  float coverage = mix(fillw(d,0.22),penumbra,0.48*EDGE);
  return vec4(inked(tone * p_shade, d * 2.0),coverage);
}`,
});
