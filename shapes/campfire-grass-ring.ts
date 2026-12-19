import { defineShape } from '../core/define.ts';

// Both the exposed soil and the roots follow the same irregular fire line.
const fireLine = `float margin(vec2 dir) {
  vec2 q = dir + p_seed;
  return 0.685 + p_rough * (0.18 * (vnoise(q * 3.7) - 0.5) + 0.09 * (vnoise(q * 12.0) - 0.5));
}`;

export const burntSward = defineShape({
  name: 'campfire-burnt-sward',
  about: 'A broken band of carbonised turf with mottled ash and isolated seams of heat.',
  params: { seed: 1, rough: 1, band: 0.28, warmth: 1, tint: 0 },
  glsl: `${fireLine}
vec4 shape(vec2 uv) {
  float r = length(uv);
  vec2 dir = uv / max(0.001, r);
  vec2 q = uv + p_seed;
  float flakes = vnoise(q * 44.0);
  float mottle = vnoise(q * 9.0);
  float grain = 0.21 * flakes + 0.49 * vnoise(q * 16.0) + 0.30 * mottle;
  float edge = margin(dir) - r + (grain - 0.5) * 0.106;
  float inner = min(p_band + (mottle - 0.5) * 0.17 - edge, r - 0.305 + 0.09 * (grain - 0.5));
  float d = -min(edge, inner);
  float ash = smoothstep(0.44, 0.64, grain + (mottle - 0.5) * 0.32);
  float rim = 1.0 - smoothstep(0.035, 0.13, inner + 0.09 * (flakes - 0.5));
  vec3 pigment = mix(mix(c1, c0, ash), c2, rim);
  vec3 soil = pigment * mix(0.18 + 0.36 * ash + 0.17 * rim, 0.84 + 0.16 * grain, p_tint);
  float vein = abs(inner - 0.055 + 0.035 * (flakes - 0.5));
  float coal = smoothstep(0.44, 0.71, mottle + 0.2 * (grain - 0.5)) * (1.0 - smoothstep(0.004, 0.034, vein));
  vec3 rgb = mix(soil, mix(c0, c2, flakes), coal * p_warmth);
  return vec4(inked(rgb, d * 3.0), fillw(d, 0.17));
}`,
});

export const singedTufts = defineShape({
  name: 'campfire-singed-tufts',
  about: 'Fans of bent grass with toasted tips growing along the scalloped boundary.',
  params: { seed: 1, rough: 1, tufts: 39, blade: 0.15 },
  glsl: `${fireLine}
float stalk(vec2 q, float bend, float h, float w) {
  float t = clamp(q.y / h, 0.0, 1.0);
  float x = q.x - bend * t * (0.4 + 0.6 * t);
  return max(abs(x) - w * (1.0 - t * t), max(-q.y, q.y - h));
}
vec4 shape(vec2 uv) {
  float tau = 6.2831853;
  float a = atan(uv.y, uv.x + 0.00001) / tau;
  float slot = floor(a * p_tufts + 0.5);
  float d = 1.0;
  vec3 rgb = c1;
  for (int j = -1; j <= 1; j++) {
    float id = mod(slot + float(j), p_tufts);
    float f = hash21(vec2(id, p_seed));
    float g = hash21(vec2(p_seed + 2.0, id));
    float angle = (id + 0.5 * (g - 0.5)) * tau / p_tufts;
    vec2 dir = vec2(cos(angle), sin(angle));
    vec2 q = vec2(dot(uv, vec2(-dir.y, dir.x)), dot(uv, dir) - margin(dir) + 0.024 + 0.038 * g);
    float h = p_blade * (0.66 + 0.61 * f);
    float bend = (g - 0.5) * 0.1;
    float w = max(0.013 + 0.01 * g, PIXEL * 0.62);
    float b = stalk(q, bend, h, w);
    b = min(b, stalk(q + vec2(0.018, 0.008), bend - 0.044, h * (0.52 + 0.32 * g), w * 0.77));
    b = min(b, stalk(q - vec2(0.014, 0.012), bend + 0.036, h * (0.72 - 0.31 * g), w * 0.82));
    if (b < d) {
      d = b;
      float t = clamp(q.y / h, 0.0, 1.0);
      rgb = mix(c1 * 0.21, mix(c0, c2, g), smoothstep(0.18, 0.96, t) * (0.38 + 0.59 * f));
    }
  }
  return vec4(inked(rgb, d * 6.0), fillw(d, 0.05));
}`,
});

export const hearthFlame = defineShape({
  name: 'campfire-hearth-flame',
  about: 'A rounded flame foot curling to a fine, wind-bent tip.',
  params: { width: 0.55, sway: 1, speed: 1 },
  glsl: `vec4 shape(vec2 uv) {
  float a = 6.2831853 * (U * 2.0 * p_speed + PLAY + 0.37 * p_speed);
  float h = clamp((uv.y + 0.79) / (1.52 + 0.13 * sin(a)), 0.0, 1.0);
  float bend = p_sway * h * (0.27 * sin(a - 5.0 * h) + 0.09 * sin(2.0 * a - 8.0 * h));
  float body = p_width * (1.0 - h) * sqrt(smoothstep(0.0, 0.24, h));
  float x = abs(uv.x - bend);
  float d = max(x - body, max(-0.79 - uv.y, uv.y - 0.73 - 0.13 * sin(a)));
  float heat = body - x - 0.3 * h;
  vec3 rgb = mix(c2, c1, smoothstep(-0.14, 0.05, heat));
  rgb = mix(rgb, c0, smoothstep(0.09, 0.25, heat));
  return vec4(inked(rgb, d), fillw(d, 0.36));
}`,
});

export const hearthWood = defineShape({
  name: 'campfire-split-log',
  about: 'A split log with blackened bark, a glowing split and cut end grain.',
  params: { grain: 1 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = vec2(uv.x, uv.y * 0.24);
  float d = length(vec2(max(0.0, abs(q.x) - 0.71), q.y)) - 0.21;
  float cap = length(vec2((q.x - 0.71) * 1.45, q.y));
  float crack = abs(q.y + 0.06 * sin(7.0 * q.x + p_grain) + 0.025 * sin(q.x * 18.0));
  vec3 bark = mix(c1 * 0.23, c0 * 0.57, smoothstep(-0.08, 0.19, q.y));
  bark = mix(bark, c2, (1.0 - smoothstep(0.008, 0.032, crack)) * (1.0 - smoothstep(0.4, 0.68, abs(q.x))));
  vec3 endGrain = mix(c0, c1, 0.5 + 0.32 * sin(cap * 64.0));
  return vec4(inked(mix(bark, endGrain, fillw(cap - 0.17, 0.15)), d), fillw(d, 0.24));
}`,
});
