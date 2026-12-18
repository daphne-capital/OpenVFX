import { defineShape } from '../core/define.ts';

/** A track stays on the same patch of glass as the thin film between its beads retreats. */
export const dryingTracks = defineShape({
  name: 'drying-tracks',
  about: 'Rain channels with scalloped wet edges, pinched necks and convex terminal beads.',
  params: { lanes: 8, phase: 0, lean: 0.1, breadth: 1, length: 1, bead: 1, hold: 0.12, scaleY: 1 },
  glsl: `vec4 shape(vec2 uv) {
  float y = uv.y;
  float across = (uv.x + y * p_lean + 1.0) * 0.5 * p_lanes;
  float lane = floor(across);
  vec2 seed = vec2(lane + 17.0, p_phase * 28.0);
  float a = hash21(seed);
  float b = hash21(seed + 7.3);
  float c = hash21(seed + 12.1);
  float pitch = 2.0 / p_lanes;
  float run = (0.48 + 0.72 * a) * p_length;
  float foot = -0.83 + (1.63 - run) * b;
  float h = y - foot;
  float front = smoothstep(p_hold, 0.76 + 0.21 * c, U);
  float wet = 1.0 - front;
  float wave = sin(h * 8.0 + a * 26.0) + 0.42 * sin(h * 22.0 + b * 9.0);
  float bend = smoothstep(0.025, 0.18, h) * wave;
  float x = (fract(across) - 0.5 - 0.35 * (c - 0.5) - 0.042 * bend) * pitch;
  float margin = 1.0 - smoothstep(0.80, 0.98, abs(uv.x));
  float radius = p_breadth * (0.019 + 0.013 * c) * margin;
  float z = clamp(h / run, 0.0, 1.0);
  float scallop = sin(h * 27.0 + b * 20.0) + 0.5 * sin(h * 51.0 + a * 13.0);
  // Capillary necks split before the thick beads dry. Neither end moves down the pane.
  float width = radius * (1.05 - 0.58 * z + 0.22 * scallop - 0.91 * front);
  float film = max(abs(x) - width, max(-h, h - run * (1.0 - 0.84 * front)));
  float r = min(0.31 * pitch, radius * (1.55 + 0.7 * b) * p_bead) * (1.0 - front * front);
  vec2 q = vec2(x + 0.042 * bend * pitch, h * p_scaleY);
  float tip = length(q * vec2(1.0, 0.82)) - r;
  float d = min(film, tip);
  float side = x / max(0.001, max(width, r - abs(q.y)));
  vec3 rgb = mix(c1, c0, smoothstep(-0.75, 0.48, side));
  float glint = length(q - vec2(-0.31, 0.48) * r) - 0.27 * r;
  float ridge = abs(x + 0.47 * width) - 0.19 * width;
  float light = max(fillw(glint, 0.008), fillw(ridge, 0.006) * smoothstep(0.025, 0.11, h));
  rgb = mix(rgb, c2, light);
  float mask = fillw(d, 0.024) * smoothstep(0.0, 0.09, wet) * smoothstep(0.0, 0.24, margin);
  return vec4(inked(rgb, d * 14.0), mask);
}`,
});
