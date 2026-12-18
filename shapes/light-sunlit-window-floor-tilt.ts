import { defineShape } from '../core/define.ts';

export const pitchedBoards = defineShape({
  name: 'pitched-boards',
  about: 'A perspective plank floor hinged at the sill, with staggered joints and an exposed front lip.',
  params: { slope: 0.3, boards: 9, depth: 0.62 },
  glsl: `vec4 shape(vec2 uv) {
  float y = -0.035 - uv.y + (0.36 - uv.x) * p_slope;
  float z = clamp(y / p_depth, 0.0, 1.0);
  float span = mix(0.61, 0.91, z);
  float edge = max(abs(uv.x) - span, max(-y, y - p_depth - 0.065));
  float plank = (uv.x / span + 1.0) * 0.5 * p_boards;
  float index = floor(plank);
  float grain = hash21(vec2(index, PLAY));
  float seam = min(fract(plank), 1.0 - fract(plank)) * 2.0 * span / p_boards;
  float joint = abs(z - 0.19 - 0.62 * grain) * p_depth;
  float grooves = fillw(seam - max(0.012, PIXEL * 0.48), 0.02);
  float joints = fillw(joint - 0.007, 0.02) * (1.0 - step(0.018, PIXEL));
  float groove = max(grooves, 0.64 * joints);
  float bevel = fillw(abs(y - p_depth) - 0.012, 0.03);
  vec3 wood = mix(c0, c1, 0.12 + 0.36 * grain + 0.12 * z);
  wood *= (0.53 + 0.33 * z) * (1.0 - 0.69 * groove);
  wood = mix(wood, c0 * 0.35, step(p_depth, y));
  wood = mix(wood, c2, bevel * 0.82);
  return vec4(inked(wood, edge * 2.5), fillw(edge, 0.16));
}`,
});

export const leaningSunPatch = defineShape({
  name: 'leaning-sun-patch',
  about: 'Four shafts projected onto the same pitched surface, widening towards the viewer.',
  params: { slope: 0.3, width: 0.23, reach: 0.8, depth: 0.62, slant: 0.55 },
  glsl: `vec4 shape(vec2 uv) {
  float y = -0.035 - uv.y + (0.36 - uv.x) * p_slope;
  float z = (y / p_depth - 0.055) / p_reach;
  float t = clamp(z, 0.0, 1.0);
  float halfSpan = p_width * (0.87 + 0.52 * t);
  float x = uv.x - 0.33 + min(p_slant, 0.90 + 0.30 * p_reach - 1.39 * p_width) * t;
  float v = (z - 0.5) * p_depth * p_reach;
  float border = max(abs(x) - halfSpan, abs(v) - p_depth * p_reach * 0.5);
  float bars = min(abs(x) - max(0.02 * (1.0 + t), 0.78 * PIXEL), abs(v) - max(0.019, 0.55 * PIXEL));
  float d = max(border, -bars);
  vec3 sun = mix(c0, c1, t * 0.72);
  sun = mix(sun, c2, 0.36 * (1.0 - t));
  return vec4(sun, fillw(d, 0.09) * (1.0 - EDGE * (0.13 + t * 0.34)));
}`,
});

export const morningCasement = defineShape({
  name: 'morning-casement',
  about: 'A stationary four-pane sash with a stepped sill and a low sun behind the glass.',
  params: { width: 0.23, sun: 0.11 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = uv - vec2(0.36, 0.44);
  vec2 frame = abs(q) - vec2(p_width + 0.044, 0.365);
  float casing = max(frame.x, frame.y);
  float sill = max(abs(q.x) - p_width - 0.092, abs(q.y + 0.379) - 0.032);
  float d = min(casing, sill);
  float pane = max(max(abs(q.x) - p_width, abs(q.y) - 0.32), max(0.017 - abs(q.x), 0.018 - abs(q.y - 0.038)));
  vec2 ray = q - vec2(-p_width * 0.50, 0.154);
  float disk = length(ray) - p_sun;
  vec3 sky = mix(c0, c1, clamp(0.64 - q.y * 1.85, 0.0, 1.0));
  sky = mix(sky, c2, 0.46 * smoothstep(0.035, 0.3, q.y));
  sky = mix(sky, c1, fillw(disk, 0.08));
  vec3 wood = mix(c2 * 0.48, c0, fillw(abs(q.y + 0.359) - 0.011, 0.04));
  return vec4(inked(mix(wood, sky, fillw(pane, 0.05)), d * 2.7), fillw(d, 0.09));
}`,
});
