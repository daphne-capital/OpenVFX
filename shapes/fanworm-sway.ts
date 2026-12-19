import { defineShape } from '../core/define.ts';

export const fanwormTube = defineShape({
  name: 'fanworm-tube',
  about: 'A bent, ridged tube with a rolled lip and a flared foot.',
  params: { bend: 0, ribs: 7, arch: 0, reach: 1 },
  glsl: `vec4 shape(vec2 uv) {
  float rise = max(0.001, p_reach);
  uv.y = (uv.y + 0.95) / rise - 0.95;
  float t = clamp((uv.y + 0.86) / 1.64, 0.0, 1.0);
  float x = 2.0 * (uv.x - p_bend * t * t - p_arch * sin(3.14159 * t));
  float ridge = sin(6.283185 * (p_ribs * t + 0.09 * x * x));
  float width = 0.44 + 0.14 * t + 0.35 * pow(1.0 - t, 6.0) + 0.035 * ridge;
  float d = max(abs(x) - width, abs(uv.y + 0.04 + 0.08 * x * x) - 0.82);
  float lip = length(vec2(x * 0.16, uv.y - 0.77)) - 0.12;
  float hole = length(vec2(x * 0.095, uv.y - 0.81)) - 0.055;
  float gleam = 1.0 - smoothstep(0.0, 0.55, abs(x + 0.19));
  vec3 body = mix(c0, c1, 0.13 + 0.43 * gleam + 0.19 * smoothstep(0.3, 0.95, ridge));
  body = mix(body, mix(c2, c0, fillw(hole, 0.1)), fillw(lip, 0.15));
  d = min(d, lip);
  return vec4(inked(body, d * 1.6), fillw(d, 0.32));
}`,
});

export const fanwormPlumes = defineShape({
  name: 'fanworm-plumes',
  about: 'Paired sprays of curved feather filaments with barred tips and fine side branches.',
  params: { lean: 0, curl: 0, span: 1, rays: 6, phase: 0 },
  glsl: `vec4 shape(vec2 uv) {
  float r = max(length(uv), 0.0001);
  float a = atan(uv.x, uv.y + 0.00001) - p_lean - p_curl * r * r;
  float side = sign(a);
  float pitch = p_span / p_rays;
  float fan = (abs(a) - 0.055 - 0.12 * r * r) / pitch;
  float ray = clamp(floor(fan + 0.5), 0.0, p_rays - 1.0);
  float section = ray / max(1.0, p_rays - 1.0);
  float len = 0.88 - 0.16 * section * section + 0.044 * sin(ray * 4.2 + p_phase + side);
  float t = r / len;
  float x = abs(fan - ray) * pitch * r;
  float barb = 0.5 + 0.5 * sin(6.283185 * (t * 12.0 - 4.0 * x + 0.13 * ray));
  float w = (0.028 + 0.27 * pitch * sin(3.14159 * clamp(t, 0.0, 1.0))) * (0.62 + 0.38 * barb);
  w *= 1.0 - 0.68 * smoothstep(0.7, 1.0, t);
  float tipWidth = min(max(w, 0.32 * PIXEL), 0.36 * pitch * r + 0.008);
  float d = max(x - mix(w, tipWidth, smoothstep(0.47, 0.69, t)), r - len);
  float band = smoothstep(0.36, 0.42, t) - smoothstep(0.49, 0.54, t);
  vec3 plume = mix(c0, c1, max(band, smoothstep(0.64, 0.81, t)));
  plume = mix(plume, c2, max(smoothstep(0.87, 0.94, t), 0.6 * (1.0 - smoothstep(0.0, 0.01, x))));
  return vec4(inked(plume, d * 6.0), fillw(d, 0.047));
}`,
});
