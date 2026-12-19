import { defineShape } from '../core/define.ts';

// A low bank with a broken edge. The same relief locates the exposed grains on its ridges.
export const buckleSand = defineShape({
  name: 'buckle-sand',
  about: 'Wind-combed sand with scattered coarse grains along the lip.',
  params: { grit: 24, seed: 0, ripples: 5, grains: 0, tinted: 0 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = uv + vec2(p_seed, PLAY);
  float wind = uv.y + 0.10 * sin(5.4 * uv.x + p_seed) - 0.13 * uv.x;
  float bank = length(uv * vec2(1.04, 1.18)) - 0.85
    + 0.19 * (vnoise(5.0 * q) - 0.5) + 0.063 * (vnoise(23.0 * q) - 0.5);
  vec2 cell = q * vec2(1.45, 1.0) * p_grit;
  float h = hash21(floor(cell));
  vec2 grain = fract(cell) - 0.5 + vec2(0.23 * sin(h * 21.0), 0.23 * cos(h * 36.0));
  float pebble = length(grain * vec2(0.78, 1.1)) - 0.10 - h * 0.105;
  if (p_grains > 0.5) {
    float d = max(max(pebble / p_grit, bank - 0.062), (0.63 - h) / p_grit);
    vec3 fleck = mix(c0 * 0.36, mix(c0, c1, 0.36) * 0.92, step(0.81, h));
    return vec4(fleck, fillw(d, 0.012));
  }
  float phase = wind * p_ripples * 3.14159 + 0.8 * vnoise(8.0 * q);
  float crest = smoothstep(0.52, 1.0, sin(phase));
  float shade = smoothstep(0.35, 0.98, sin(phase - 0.98));
  float slope = 0.56 + 0.16 * uv.y + 0.08 * crest - 0.13 * shade + 0.095 * (h - 0.5);
  vec3 sand = mix(c0, c1, 0.14 + 0.11 * crest);
  sand = mix(sand, c2, 0.12 + 0.11 * shade);
  if (p_tinted > 0.5) {
    float ridge = smoothstep(-0.4, 0.85, sin(phase + 0.36));
    sand = mix(c0, c1, 0.11 + 0.78 * ridge);
    sand = mix(sand, c2, 0.13 * shade);
  }
  sand *= slope + 0.12 * vnoise(4.0 * q) - 0.19 * smoothstep(-0.065, 0.0, bank);
  return vec4(inked(sand, bank * 3.5), fillw(bank, 0.11));
}`,
});

export const buckleFrame = defineShape({
  name: 'sand-buckle-frame',
  about: 'Cast double-loop buckle with rounded rails, a rolled hinge and a tapered tongue.',
  params: { rail: 0.14, sweep: 0, polish: 0.8, glints: 0, flare: 0.28, angle: 0, offsetX: 0, offsetY: 0, turn: 0, span: 1 },
  glsl: `float roundedRail(vec2 v, vec2 halfSpan, float corner) {
  vec2 b = abs(v) - halfSpan + corner;
  return length(max(b, vec2(0.0))) + min(0.0, max(b.x, b.y)) - corner;
}
float buckleBody(vec2 v) {
  float band = abs(roundedRail(v, vec2(0.65, 0.436), 0.16)) - 0.5 * p_rail;
  float axle = roundedRail(v + vec2(0.085, 0.0), vec2(0.42 * p_rail, 0.44), 0.034);
  return min(band, axle);
}
float bucklePin(vec2 v) {
  float tube = roundedRail(v + vec2(0.084, 0.0), vec2(0.109, 0.139), 0.047);
  float reach = clamp((v.x + 0.08) / 0.82, 0.0, 1.0);
  float tongue = roundedRail(v - vec2(0.334, 0.032 * sin(reach * 3.14)),
    vec2(0.424, 0.085 - 0.044 * reach), 0.034);
  return min(tube, tongue);
}
float catchLight(vec2 v, float radius) {
  vec2 b = abs(v);
  float k = max(b.x, b.y);
  float w = min(b.x, b.y);
  return max(k - radius, w - 0.32 * radius * pow(max(0.0, 1.0 - k / radius), 2.35));
}
vec4 shape(vec2 point) {
  vec2 uv = rot2(p_turn) * (point * vec2(2.23, 1.55) - vec2(p_offsetX, p_offsetY)) / p_span;
  float x = p_sweep;
  if (p_glints > 0.5) {
    float open = 1.0 - smoothstep(0.24, 0.56, abs(x));
    float tip = 1.0 - smoothstep(0.0, 0.23, abs(x - 0.68));
    vec2 a = rot2(p_angle) * (uv - vec2(clamp(x, -0.45, 0.45), 0.436));
    vec2 b = rot2(p_angle + 0.42) * (uv - vec2(0.656, 0.012));
    float d = min(catchLight(a, max(0.001, p_flare * open)) + 0.02 * (1.0 - open),
      catchLight(b, max(0.001, p_flare * 0.54 * tip)) + 0.02 * (1.0 - tip));
    float aura = max(open * halo(length(a), p_flare * 0.63), tip * halo(length(b), p_flare * 0.37));
    float rays = fillw(d, 0.05);
    vec3 gleam = max(c0, sqrt(max(c1, vec3(0.0))) * 1.55);
    return vec4(mix(c1, gleam, rays), max(rays, EDGE * aura * 0.88));
  }
  float frame = buckleBody(uv);
  float pin = bucklePin(uv);
  float edge = min(frame, pin);
  vec2 bevel = vec2(-0.014, 0.021);
  float lip = buckleBody(uv + bevel) - buckleBody(uv - bevel);
  float roll = bucklePin(uv + bevel) - bucklePin(uv - bevel);
  float key = smoothstep(-0.038, 0.044, mix(lip, roll, 1.0 - smoothstep(0.0, 0.02, pin)));
  float ribbon = uv.x + 0.26 * (0.436 - uv.y) - x;
  float reflection = 1.0 - smoothstep(0.026, 0.17, abs(ribbon));
  reflection += 0.49 * (1.0 - smoothstep(0.0, 0.034, abs(ribbon + 0.225)));
  float wear = 0.05 * sin(12.0 * uv.x + 7.0 * uv.y) + 0.04 * sin(38.0 * uv.x - 13.0 * uv.y);
  vec3 brass = mix(c0 * 0.44, c0, key + wear);
  brass = mix(brass, c1, (1.0 - key) * 0.16);
  vec3 sheen = mix(sqrt(max(c0, vec3(0.0))) * 1.34, c2, 0.24);
  brass = mix(brass, sheen, clamp(0.26 * key * key + p_polish * reflection, 0.0, 1.0));
  float groove = abs(abs(uv.y) - 0.094) - 0.009;
  float seam = max(groove, abs(uv.x + 0.085) - 0.097);
  brass *= 1.0 - 0.52 * fillw(min(seam, abs(pin) - 0.012), 0.016);
  float foot = min(buckleBody(uv + vec2(-0.028, 0.064)), bucklePin(uv + vec2(-0.028, 0.064)));
  float occlusion = min(foot, edge - 0.017);
  vec3 shadow = mix(c1, c0, 0.47) * 0.26;
  vec3 rgb = mix(shadow, inked(brass, edge * 2.9), fillw(edge, 0.045));
  return vec4(rgb, fillw(occlusion, 0.09));
}`,
});
