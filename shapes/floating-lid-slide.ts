import { defineShape } from '../core/define.ts';

export const floatingLid = defineShape({
  name: 'floating-lid-shell',
  about: 'A shallow enamel dome with a rolled double lip and a travelling reflection.',
  params: { shine: -0.3, crown: 0.44, lip: 0.12 },
  glsl: `vec4 shape(vec2 uv) {
  float x = uv.x;
  float y = uv.y;
  float cap = (length(vec2(x / 0.87, y / (y > 0.0 ? p_crown : 0.205))) - 1.0) * 0.42;
  float edge = (length(vec2(x / 0.927, (y - clamp(y, -p_lip, 0.0)) / 0.235)) - 1.0) * 0.32;
  float d = min(cap, edge);
  float front = sqrt(max(0.0, 1.0 - x*x / 0.86));
  float band = y + 0.235 * front;
  float glint = x - p_shine + 0.38 * y;
  float spec = exp(-glint*glint*27.0);
  vec3 metal = mix(c1, c0, 0.2 + 0.65 * spec + 0.12 * cos(x * 19.0));
  metal = mix(metal, c2, 0.88 * fillw(abs(band + p_lip * 0.22) - 0.026, 0.11));
  float shade = smoothstep(-0.23, p_crown, y - 0.24 * x);
  vec3 enamel = mix(c1, c0, 0.15 + 0.85 * shade);
  enamel = mix(enamel, c2, 0.66 * spec * smoothstep(-0.21, 0.21, y));
  float stripe = y - p_crown * (0.78 - 0.76 * x * x);
  enamel = mix(enamel, c2, 0.95 * fillw(abs(stripe) - 0.023, 0.09) * smoothstep(0.13, 0.26, -x) * (1.0 - smoothstep(0.52, 0.65, -x)));
  float rim = (length(vec2(x / 0.927, y / 0.235)) - 1.0) * 0.27;
  metal = mix(metal, c2, fillw(rim, 0.22));
  vec3 paint = mix(metal, enamel, fillw(cap, 0.36));
  return vec4(inked(paint, d * 1.7), fillw(d, 0.32));
}`,
});

export const lidPull = defineShape({
  name: 'floating-lid-pull',
  about: 'A cast arch handle with two flared feet and a rounded handhold.',
  params: { shine: 0.0 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = vec2(abs(uv.x), uv.y);
  vec2 b = vec2(q.x - 0.48, q.y - 0.04);
  float arch = length(max(b, vec2(0.0))) + min(max(b.x, b.y), 0.0);
  float handle = max(abs(arch - 0.255) - max(0.19, min(0.23, PIXEL * 0.6)), -q.y - 0.36);
  float feet = (length((q - vec2(0.735,-0.345)) / vec2(0.25,0.12)) - 1.0) * 0.17;
  float d = min(handle, feet);
  vec3 paint = mix(c1, c0, smoothstep(0.12, 0.35, arch));
  paint = mix(paint, c2, 0.9 * fillw(abs(arch - 0.32) - 0.048, 0.1) * smoothstep(-0.2, 0.35, q.y - uv.x * 0.35 + p_shine));
  paint = mix(paint, c2, fillw(feet, 0.13));
  return vec4(inked(paint, d), fillw(d, 0.38));
}`,
});

export const lidShadow = defineShape({
  name: 'floating-lid-shadow',
  about: 'An elliptical umbra with a tinted penumbra widening as the lid lifts.',
  params: { blur: 0.18, tone: 0.24 },
  glsl: `vec4 shape(vec2 uv) {
  float r = length(uv) * 1.2;
  float core = 1.0 - smoothstep(0.74 - p_blur, 0.79, r);
  float fade = 1.0 - smoothstep(0.77 - p_blur, 0.97, r);
  vec3 pigment = mix(c1, c0, 0.42 + 0.48 * core);
  pigment = mix(pigment, c2, 0.36 * (1.0 - core));
  float fringe = 1.0 - smoothstep(0.55, 0.82, r);
  vec3 shade = pigment * (p_tone + 0.15 * (1.0 - fringe));
  if (EDGE < 0.2) {
    return vec4(mix(pigment * (p_tone + 0.17), shade, fill(r - 0.76 + p_blur * 0.35)), fill(r - 0.84));
  }
  return vec4(shade, fade * (0.48 + 0.41 * core));
}`,
});
