import { defineShape } from '../core/define.ts';

/** The eye is cut right through the shaft so a strand behind it can show through. */
export const sewingNeedle = defineShape({
  name: 'sewing-needle',
  about: 'A polished needle with a hollow eye, a long bevel and a tapered lower point.',
  params: {},
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = uv * vec2(0.18, 1.0);
  float h = smoothstep(-0.93, -0.36, q.y);
  float w = 0.049 * h + 0.039 * smoothstep(0.32, 0.62, q.y);
  float shaft = length(vec2(q.x, q.y - clamp(q.y, -0.93, 0.81))) - w;
  float eye = length(vec2(q.x, q.y - clamp(q.y, 0.56, 0.76))) - 0.044;
  float d = max(shaft, -eye);
  float glint = 1.0 - smoothstep(0.0, 0.033, abs(q.x + w * 0.36));
  vec3 metal = mix(c0, c1, smoothstep(-w, w + 0.001, q.x));
  return vec4(inked(mix(metal, c2, glint), 3.8 * d), fillw(d, 0.075));
}`,
});

/** Keep the highlight on the pressure front even as it flattens into an ellipse. */
export const stitchRim = defineShape({
  name: 'stitch-rim',
  about: 'A glassy rim with a cool inner lip and a concentrated glint on one shoulder.',
  params: { width: 0.17, angle: 0, aspect: 1 },
  glsl: `vec4 shape(vec2 uv) {
  float r = length(uv);
  float d = abs(r - 0.61) - p_width * 0.5;
  vec2 light = vec2(cos(p_angle), sin(p_angle));
  float g = length((uv - 0.61 * light) * vec2(1.0, max(0.75, p_aspect))) - min(0.14, 0.72 * p_width);
  float body = min(d, g);
  float a = max(fillw(body, 0.15), EDGE * 0.48 * halo(max(body, 0.0), 0.15));
  vec3 paint = mix(c1, c0, smoothstep(0.53, 0.63, r));
  paint = mix(paint, c2, 1.0 - smoothstep(-0.02, 0.04, g));
  return vec4(inked(paint, body * 3.5), a);
}`,
});

/** A travelling compression crest with a small suction pocket behind it. */
export const needleLens = defineShape({
  name: 'needle-lens',
  about: 'The air dimples at a puncture and refracts outward under the rim of a small light ring.',
  warp: true,
  params: { x: 0, y: 0, radius: 0.4, aspect: 1, strength: 0.1 },
  glsl: `vec2 warp(vec2 uv) {
  vec2 p = (uv - ANCHOR) * vec2(ASPECT, 1.0) / max(UNIT, 0.00001) - vec2(p_x, p_y);
  vec2 q = p / vec2(1.0, p_aspect);
  float r = length(q);
  float delta = (r - p_radius) / (0.14 + 0.48 * p_radius);
  float band = max(0.0, 1.0 - delta * delta);
  float dent = 1.0 - smoothstep(0.0, p_radius, r);
  float shift = band * band * (2.6 * delta + 0.46) - 0.7 * dent;
  return p * (shift * p_strength * UNIT * 0.5 / max(0.06, r));
}`,
});
