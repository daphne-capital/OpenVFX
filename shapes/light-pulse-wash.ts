import { defineShape } from '../core/define.ts';

export const pulseMist = defineShape({
  name: 'pulse-mist',
  about: 'A drifting wash with a ragged edge and a delayed wave of light through its folds.',
  params: { beat: 0, drift: 1, grain: 1, silver: 1 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = uv * vec2(0.97, 1.4);
  float r = length(q);
  float t = U * 6.2831853;
  vec2 flow = vec2(cos(t), sin(t)) * p_drift;
  vec2 at = vec2(q.x * 1.48, q.y * 4.95 + 0.27 * sin(q.x * 4.6 + flow.x)) + PLAY * 8.0;
  float fold = vnoise(at + flow + 0.55 * vnoise(at.yx * 1.6 - flow));
  float wisp = vnoise(at * 2.9 - flow + fold);
  float warp = (fold - 0.5 + 0.36 * (wisp - 0.5)) * p_grain;
  float d = r + warp * 0.30 - 0.63 - p_beat * 0.08;
  float light = clamp(1.03 - r * 1.22 + warp * 0.52 + p_beat * 0.26, 0.0, 1.0);
  float edge = fill(d);
  if (EDGE > 0.2) {
    edge = (1.0 - smoothstep(-0.52, 0.15, d)) * (0.69 + 0.24 * fold + p_beat * 0.07);
  } else {
    light = floor(light * 4.0) * 0.25;
  }
  vec3 paint = mix(mix(c0, c1, smoothstep(0.06, 0.6, light)), c2, smoothstep(0.55, 1.0, light));
  float value = (paint.r + paint.g + paint.b) / 3.0;
  paint = mix(paint, vec3(value) * (0.56 + light * 0.46), p_silver);
  return vec4(paint, edge);
}`,
});

export const pulseFlame = defineShape({
  name: 'pulse-flame',
  about: 'A pearl of light with tapered diffraction spikes and a soft inner corona.',
  params: { beat: 1, reach: 1, silver: 1 },
  glsl: `vec4 shape(vec2 uv) {
  float r = length(uv);
  float body = 0.095 + p_beat * 0.105;
  vec2 q = abs(uv) / vec2(p_reach, 0.68);
  float star = pow(sqrt(q.x) + sqrt(q.y), 2.0) - (0.42 + 0.48 * p_beat);
  float d = min(r - body, star * 0.34);
  float corona = halo(r, body * 2.25);
  float a = max(fillw(d, 0.19), EDGE > 0.2 ? corona : fill(r - body * 1.55));
  vec3 paint = mix(c0, c1, smoothstep(0.0, 0.8, corona));
  paint = mix(paint, c2, fillw(d + 0.018, 0.13));
  return vec4(mix(paint, vec3((paint.r + paint.g + paint.b) / 3.0), p_silver), a);
}`,
});

export const pulseFleck = defineShape({
  name: 'pulse-fleck',
  about: 'A glint that rounds out into a bevelled coin with a diamond stamp and a travelling reflection.',
  params: { mint: 0, face: 1, shine: 0 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = vec2(uv.x / p_face, uv.y);
  float r = length(q);
  float diamond = abs(q.x) * 1.35 + abs(q.y);
  float d = mix(diamond, r, p_mint) - 0.83;
  float rim = stroke(r - 0.66, 0.105);
  float stamp = fillw(diamond - 0.4, 0.3);
  float gleam = 1.0 - smoothstep(0.04, 0.25, abs(q.x - 0.45 * q.y - p_shine));
  vec3 metal = mix(c0, c1, clamp(0.57 + 0.42 * q.y - 0.35 * q.x, 0.0, 1.0));
  metal = mix(metal, c0, rim);
  metal = mix(metal, c2, max(stamp, gleam * 0.78));
  return vec4(inked(mix(c2, metal, p_mint), d), fill(d));
}`,
});
