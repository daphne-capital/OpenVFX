import { defineShape } from '../core/define.ts';

export const tidalShadow = defineShape({
  name: 'tidal-shadow',
  about: 'A lightless disc with hot gas piling up on its approaching limb.',
  params: { phase: 0 },
  glsl: `vec4 shape(vec2 uv) {
  float r = length(uv);
  float side = dot(uv, vec2(cos(p_phase), sin(p_phase)));
  float edge = r - 0.84;
  float gas = smoothstep(0.58, 0.84, r + 0.11 * side);
  vec3 shadow = c1 * (0.045 + 0.1 * r * r);
  vec3 limb = mix(c0, c2, smoothstep(-0.45, 0.9, side));
  return vec4(inked(mix(shadow, limb, gas), edge * 3.0), fillw(edge, 0.12));
}`,
});

/** The gradient of the ellipse keeps the photon line equally sharp at the poles and tips. */
export const tidalHalo = defineShape({
  name: 'tidal-halo',
  about: 'A continuous photon band with a hot inner edge and sheared lanes of light.',
  params: { width: 0.08, phase: 0, ratio: 1, scale: 1 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 point = uv / max(0.001, p_scale);
  float r = length(point);
  vec2 n = point / max(0.001, r);
  float metric = max(1.0, length(vec2(n.x, n.y / p_ratio)));
  float d = (r - 0.74) / metric;
  float a = atan(uv.y, uv.x + 0.00001) - p_phase;
  float crest = 0.5 + 0.5 * cos(a + 0.55 * sin(3.0 * a));
  float w = max(min(PIXEL * 1.4, 0.15), p_width * (0.83 + 0.43 * crest));
  float x = d / max(w, 0.001);
  float flow = 0.5 + 0.5 * cos(4.0 * a - 10.0 * x + 1.2 * sin(3.0 * a + 2.0 * x));
  float edge = abs(d) - w * (0.48 + 0.1 * flow);
  float light = 1.0 - smoothstep(0.02, 0.32, abs(x + 0.19));
  vec3 col = mix(c1, c0, clamp(0.7 - x + 0.23 * flow, 0.0, 1.0));
  col = mix(col, c2, light * (0.5 + 0.5 * crest));
  float aura = EDGE * (0.35 + 0.37 * crest) * halo(max(0.0, edge), w * 1.1);
  float mask = 1.0 - smoothstep(0.9, 0.98, r);
  return vec4(inked(col, edge * 3.0), max(fillw(edge, w), aura) * mask);
}`,
});
