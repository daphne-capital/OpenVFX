import { defineShape } from '../core/define.ts';

export const eclipseShade = defineShape({
  name: 'eclipse-shade',
  about: 'A pool of shadow with a lighter well at its centre and scalloped edges.',
  params: { phase: 0, depth: 1, tinted: 0 },
  glsl: `vec4 shape(vec2 uv) {
  float r = length(uv);
  float a = atan(uv.y, uv.x + 0.00001);
  float edge = r * (1.0 + 0.08 * sin(5.0 * a + p_phase) + 0.04 * sin(9.0 * a - p_phase));
  float well = smoothstep(0.04, 1.13, edge * p_depth);
  // A custom palette dyes the whole veil, not just the letters above it.
  vec3 dye = mix(c1, c0, smoothstep(0.22, 0.63, edge));
  dye = mix(dye, c2, smoothstep(0.79, 1.04, edge));
  dye *= mix(0.12 - 0.09 * well, 0.69 - 0.16 * well, p_tinted);
  return vec4(dye, 0.78 + 0.22 * well);
}`,
});

// Unroll one revolution into cells. Bend the baseline as well as each letter's
// spine so a letter keeps changing shape even when its orbit is nearly still.
export const eclipseScript = defineShape({
  name: 'eclipse-script',
  about: 'An undulating circular line of forked, hooked and diamond-headed runes.',
  params: { count: 12, radius: 0.65, height: 0.16, bend: 1, phase: 0, turn: 0, weight: 0.08, seed: 0 },
  glsl: `float quill(vec2 q, vec2 a, vec2 b) {
  vec2 v = b - a;
  return length(q - a - v * clamp(dot(q - a, v) / dot(v, v), 0.0, 1.0));
}
vec4 shape(vec2 uv) {
  float r = length(uv);
  float a = atan(uv.y, uv.x + 0.00001);
  float wave = sin(3.0 * a + p_phase) + 0.37 * sin(5.0 * a - p_phase);
  float y = (r - p_radius) / p_height - p_bend * 0.27 * wave;
  float cell = (a / 6.2831853 + p_turn) * p_count;
  cell += p_bend * (0.09 * sin(2.5 * y + p_phase + a * 2.0) + 0.08 * wave);
  float id = mod(floor(cell), p_count);
  float key = hash21(vec2(id + 1.0, p_seed * 17.0));
  vec2 q = vec2((fract(cell) - 0.5) * 2.0, y);
  q.x *= key > 0.5 ? -1.0 : 1.0;
  float d = quill(q, vec2(0.0, -0.8), vec2(0.0, 0.73));
  if (key < 0.25) {
    d = min(d, quill(q, vec2(-0.57, 0.53), vec2(0.0, -0.06)));
    d = min(d, quill(q, vec2(0.57, 0.53), vec2(0.0, -0.06)));
    d = min(d, quill(q, vec2(-0.34, -0.27), vec2(0.34, -0.27)));
  } else if (key < 0.5) {
    d = min(d, abs(abs(q.x) + abs(q.y - 0.27) - 0.5) * 0.707);
    d = min(d, quill(q, vec2(0.0, -0.78), vec2(0.42, -0.45)));
  } else if (key < 0.75) {
    d = min(d, quill(q, vec2(-0.5, -0.34), vec2(0.49, 0.36)));
    d = min(d, quill(q, vec2(-0.5, -0.34), vec2(-0.5, 0.19)));
    d = min(d, quill(q, vec2(0.49, 0.36), vec2(0.49, -0.17)));
  } else {
    d = min(d, quill(q, vec2(0.0, 0.73), vec2(0.54, 0.29)));
    d = min(d, quill(q, vec2(0.54, 0.29), vec2(-0.48, -0.38)));
    d = min(d, quill(q, vec2(-0.48, -0.38), vec2(0.42, -0.38)));
  }
  float nib = d - p_weight;
  float body = fillw(nib * p_height, p_height * 0.14);
  float shine = halo(max(nib, 0.0), 0.22) * EDGE * 0.48;
  vec3 dye = mix(c0, c1, smoothstep(-0.66, 0.56, y));
  dye = mix(dye, c2, 0.78 * smoothstep(0.46, 0.94, key));
  return vec4(inked(dye, nib * 1.1), max(body, shine));
}`,
});

export const eclipseSeal = defineShape({
  name: 'eclipse-seal',
  about: 'A hooked central diamond with a split crown and a floating lozenge.',
  params: { size: 0.32, phase: 0, bend: 1, weight: 0.07 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = uv * vec2(ASPECT, 1.19) / p_size;
  q.x += 0.14 * p_bend * sin(4.1 * q.y + p_phase);
  vec2 v = abs(q);
  float frame = abs(v.x + 0.79 * v.y - 0.47) * 0.78;
  float stem = length(vec2(q.x, max(0.0, abs(v.y - 0.79) - 0.27)));
  float fork = max(abs(v.x - v.y + 0.64) * 0.707, v.x - 0.33);
  float d = min(frame, min(stem, fork)) - p_weight;
  float gem = v.x + 0.65 * v.y - 0.16;
  float line = min(d, gem);
  vec3 dye = mix(c0, c1, smoothstep(-0.7, 0.7, q.y));
  if (gem < d) dye = c2;
  return vec4(inked(dye, line * 1.6), max(fillw(line * p_size, p_size * 0.28), EDGE * 0.54 * halo(max(line, 0.0), 0.21)));
}`,
});
