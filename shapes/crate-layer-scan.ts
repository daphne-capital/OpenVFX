import { defineShape } from '../core/define.ts';

// The two side faces share a vertical coordinate: unfold them about the near post.
export const freightCase = defineShape({
  name: 'freight-case',
  about: 'Isometric plank crate with diagonal battens, pinned corners and a recessed lid.',
  params: { brace: 0.065, grain: 0.3, scan: 0 },
  glsl: `vec4 shape(vec2 uv) {
  float x = abs(uv.x) / 0.61;
  float rise = 0.235 * (1.0 - x);
  float h = uv.y + rise;
  float d = max(abs(uv.x) - 0.61, abs(uv.y) - 0.41 - rise);
  vec2 lid = vec2(uv.x / 0.61, (uv.y - 0.41) / 0.235);
  vec2 board = vec2(x, (h + 0.41) / 0.82);
  bool top = h > 0.41;
  if (top) board = 0.5 + 0.5 * vec2(lid.x + lid.y, lid.x - lid.y);
  vec2 nearest = min(board, 1.0 - board);
  float edge = min(nearest.x, nearest.y);
  float seam = abs(fract(board.y * 4.0 + 0.5) - 0.5);
  float batten = min(abs(board.x - board.y), abs(board.x + board.y - 1.0));
  float frame = min(edge - 0.14, top ? 1.0 : (batten - 1.35 * p_brace) * 0.7);
  float plank = hash21(vec2(floor(board.y * 4.0), p_grain + step(0.0, uv.x)));
  float side = top ? 0.95 : (uv.x < 0.0 ? 0.52 : 0.16);
  vec3 paint = mix(c1, c0, side * 0.6 + 0.12 * plank);
  paint *= 0.8 + 0.2 * smoothstep(0.015, 0.06, seam);
  vec3 rail = mix(c0, c2, 0.26 + side * 0.54);
  paint = mix(paint * 0.68, c1 * 0.36, fillw(frame - 0.032, 0.045));
  paint = mix(paint, rail, fillw(frame, 0.035));
  paint = mix(paint, c1 * 0.52, fillw(edge - 0.019, 0.03));
  float pin = length(nearest - 0.067) - 0.026;
  paint = mix(paint, c2, fillw(pin, 0.04));
  float passed = smoothstep(0.0, 0.055, h - (0.41 - 0.82 * p_scan));
  paint *= 0.78 + 0.22 * passed;
  return vec4(inked(paint, d * 2.0), fillw(d, 0.12));
}`,
});

export const cargoSlices = defineShape({
  name: 'cargo-slices',
  about: 'Successive cross sections wrap the two visible sides and register on a pair of gauges.',
  params: { scan: 0, layers: 5, overhang: 0.12, line: 0.02 },
  glsl: `vec4 shape(vec2 uv) {
  float x = abs(uv.x);
  float rail = 0.61 + p_overhang + 0.07;
  float gap = 0.82 / p_layers;
  float h = uv.y + 0.235 * (1.0 - x / 0.61);
  float row = clamp(floor((0.41 - h) / gap), 0.0, p_layers - 1.0) + 0.5;
  float delay = p_scan - row / p_layers;
  float trace = max(abs(h - (0.41 - row * gap)) - max(0.29 * p_line, 0.51 * PIXEL), x - 0.655);
  float lit = smoothstep(-0.012, 0.025, delay);
  float bands = fillw(trace, 0.022) * lit;
  float level = clamp(floor((0.41 - uv.y) / gap), 0.0, p_layers - 1.0) + 0.5;
  float done = step(level / p_layers, p_scan);
  float tick = max(abs(uv.y - (0.41 - level * gap)) - 0.014, abs(x - rail) - 0.029 - done * 0.026);
  float gauge = fillw(tick, 0.04);
  vec3 paint = mix(c0, c1, done);
  if (x < 0.68) paint = mix(c1, c2, 1.0 - smoothstep(0.0, 0.35, delay));
  return vec4(paint, max(gauge, bands));
}`,
});

export const cargoReader = defineShape({
  name: 'cargo-reader',
  about: 'A folded light blade with a bright cutting edge and two travelling sensor heads.',
  params: { scan: 0, line: 0.04, overhang: 0.12, soft: 1 },
  glsl: `vec4 shape(vec2 uv) {
  float x = abs(uv.x);
  float y = uv.y - (0.41 - 0.82 * p_scan);
  float span = 0.61 + p_overhang;
  float slope = 0.235 / 0.61;
  float fold = max(0.61 - x, 0.0) * slope;
  float plane = y + fold;
  float edge = max(abs(plane) - 0.5 * p_line, x - span);
  float head = abs(x - span) + abs(y) - (0.048 + p_line * 0.5);
  float lip = max(abs(y - fold) - p_line * 0.23, x - span);
  float back = max(lip, min(0.61 - x, 0.41 + (0.61 - x) * slope - uv.y));
  float d = min(edge, min(back, head));
  vec3 paint = mix(c0, c1, fillw(edge + p_line * 0.26, 0.035));
  paint = mix(paint, c2, fillw(head, 0.05));
  paint = mix(paint, c1, fillw(head + 0.028, 0.035));
  float aura = 0.52 * p_soft * halo(max(0.0, d), 2.4 * p_line);
  return vec4(paint, max(fillw(d, 0.045), aura));
}`,
});
