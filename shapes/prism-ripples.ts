import { defineShape } from '../core/define.ts';

export const prismWave = defineShape({
  name: 'prism-wave',
  about: 'A single water wave with a shaded trough, coloured crest and broken reflection.',
  params: { radius: 0.5, width: 0.05, chop: 0.02, phase: 0, band: 1, reflection: 0.5 },
  glsl: `vec4 shape(vec2 uv) {
  float r = length(uv);
  vec2 n = uv / max(r, 0.001);
  float a = p_phase + U * 2.3;
  float wave = sin(uv.x * 11.0 + a) * sin(uv.y * 14.0 - a);
  float flecks = sin(uv.y * 64.0 + uv.x * 8.0 + a * 2.0);
  float d = r - p_radius - p_chop * (wave * 0.8 + flecks * 0.12);
  float shine = abs(dot(n, vec2(cos(p_phase), sin(p_phase))));
  float w = max(p_width * (1.04 + 0.22 * wave), min(PIXEL * 0.74, p_width * 1.6));
  if (p_band < 0.5) {
    float hollow = abs(d + w * 0.19) - w * 1.04;
    vec3 tint = mix(c0, c1, 0.25 + wave * 0.18);
    return vec4(tint * (0.19 + 0.2 * shine), fillw(hollow, w));
  }
  if (p_band < 1.5) {
    vec3 pigment = mix(c0, c1, smoothstep(-0.5, 0.65, n.x + wave * 0.25));
    pigment = mix(pigment, c2, smoothstep(0.0, 0.85, n.y + flecks * 0.15));
    float ridge = abs(d - w * 0.32) - w * (0.58 + shine * 0.24);
    float bloom = halo(max(ridge, 0.0), w * 1.9);
    return vec4(pigment, max(fillw(ridge, w), EDGE * 0.46 * bloom));
  }
  float gate = shine + 0.13 * flecks + 0.12 * wave - 1.0 + p_reflection * 0.55;
  float glint = max(abs(d - w * 0.86) - w * 0.23, -gate * 0.1);
  return vec4(mix(mix(c0, c1, shine), c2, 0.72), fillw(glint, w * 0.4));
}`,
});
