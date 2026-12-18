import { defineShape } from '../core/define.ts';

// Sample the original camera plane through a pitched pinhole camera. The bottom
// edge sets the overscan: even there, no ray samples beyond the original frame.
const lens = `vec2 hallRay(vec2 uv) {
  float slope = p_pitch * 0.24;
  float crop = (1.0 - p_pitch) / (1.0 + slope);
  vec2 q = uv * crop;
  return vec2(q.x * sqrt(1.0 + p_pitch * slope), q.y - p_pitch) / (1.0 + q.y * slope);
}`;

export const hallPitch = defineShape({
  name: 'hall-pitch', about: 'Pitch a rectilinear view down without rolling or bending lines.',
  params: { pitch: 0 }, warp: true,
  glsl: `${lens}
vec2 warp(vec2 uv) {
  return (hallRay(uv) - uv) * vec2(ASPECT, 1.0) * 0.5;
}`,
});

export const hallTrim = defineShape({
  name: 'hall-trim', about: 'Paired chair rails, skirting and ceiling coves receding down a corridor.',
  params: { pitch: 0, span: 1, weight: 1, spacing: 0.6 },
  glsl: `${lens}
vec4 shape(vec2 uv) {
  vec2 q = hallRay(uv);
  float x = abs(q.x) * ASPECT / p_span;
  float w = (0.004 + 0.018 * x) * p_weight;
  float floorLine = abs(q.y + 0.75 * x);
  float ceiling = abs(q.y - 0.94 * x);
  float rail = abs(q.y + 0.23 * x);
  float base = stroke(floorLine, 2.1 * w);
  float cornice = stroke(ceiling, 1.5 * w);
  float trim = stroke(rail, w) + 0.7 * stroke(abs(q.y + 0.68 * x), 0.52 * w);
  float fade = smoothstep(0.08, 0.4, x);
  float inlay = 0.0;
  for (int i = 0; i < 5; i++) {
    float z = (1.15 + 0.12 * PLAY) / (1.0 + p_spacing * float(i));
    float tread = max(abs(q.y + 0.75 * z) - 0.011 * z * p_weight, abs(x - 0.77 * z) - 0.145 * z);
    inlay = max(inlay, fillw(tread, 0.024));
  }
  vec3 col = mix(c1, c0, base);
  col = mix(col, c2, max(cornice, inlay));
  return vec4(col, fade * max(max(base, cornice), max(inlay * 0.88, min(1.0, trim) * 0.76)));
}`,
});

export const hallLamps = defineShape({
  name: 'hall-lamps', about: 'Recessed side lights and a narrow reflection beneath each pool of light.',
  params: { pitch: 0, span: 1, spacing: 0.6, length: 0.34, weight: 1 },
  glsl: `${lens}
vec4 shape(vec2 uv) {
  vec2 q = hallRay(uv);
  float x = abs(q.x) * ASPECT / p_span;
  float a = 0.0;
  vec3 col = c0;
  for (int i = 0; i < 5; i++) {
    float z = (1.15 + 0.12 * PLAY) / (1.0 + p_spacing * float(i));
    float dx = abs(x - z);
    float dy = abs(q.y - 0.32 * z) - p_length * z * 0.5;
    float gap = z * p_spacing / (1.0 + p_spacing * (float(i) + 1.0));
    float d = max(dx - min(0.045 * z * p_weight, 0.29 * gap), dy);
    float light = fillw(d, 0.027);
    float rim = fillw(d - 0.016 * z, 0.022);
    float spill = halo(length(vec2(dx, max(dy, 0.0))), z * 0.21);
    float reflection = halo(length(vec2(1.8 * dx, (q.y + z * 0.56) * 0.5)), 0.12 * z);
    float pane = stroke(dx, 0.02 * z * p_weight) * fillw(abs(q.y - z * 0.1) - 0.82 * z, 0.06);
    float amount = max(max(pane * 0.6, rim), max(spill * 0.42, reflection * 0.68));
    if (amount > a) {
      col = mix(mix(c1, c2, max(spill, reflection) * (1.0 - rim)), c0, light);
      a = amount;
    }
  }
  return vec4(col, a * smoothstep(0.12, 0.5, x));
}`,
});

export const hallFalloff = defineShape({
  name: 'hall-falloff', about: 'A graduated lens shade with cool shoulders and a soft lower rim.',
  params: { pitch: 0, shade: 0.2 },
  glsl: `vec4 shape(vec2 uv) {
  float edge = smoothstep(0.52, 1.35, length(uv * vec2(1.0, 0.95)));
  float rim = smoothstep(0.60, 1.0, -uv.y);
  vec3 col = mix(c1, c0, smoothstep(-0.5, 0.9, uv.y - p_pitch));
  return vec4(mix(col, c2, rim), p_shade * (edge + 0.28 * rim));
}`,
});
