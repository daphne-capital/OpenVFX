import { defineShape } from '../core/define.ts';

export const castWeave = defineShape({
  name: 'cast-weave',
  about: 'Projected basket strips cross in alternating order, stretching away from the source.',
  params: { pitch: 4, thread: 0.13, bend: 0, flare: 1, turn: 0, pins: 0 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 q = uv - vec2(p_bend * 0.09, 0.0);
    float radius = length(q);
    float edge = radius - 0.84 * p_flare;
    float fade = clamp(1.0 - radius, 0.0, 1.0);
    vec3 lit = mix(c1, c0, smoothstep(0.06, 0.61, fade));
    lit = mix(lit, c2, smoothstep(0.45, 0.86, fade));
    vec2 grid = rot2(p_turn) * (q + vec2(p_bend * 0.14, (p_flare - 1.0) * 0.7));
    grid *= p_pitch / (1.0 + radius * radius * 0.28);
    vec2 cell = floor(grid + 0.5);
    vec2 f = grid - cell;
    float parity = mod(cell.x + cell.y, 2.0);
    vec2 tape = mix(f, f.yx, parity);
    float band = max(p_thread, min(0.21, PIXEL * p_pitch * 0.49));
    float over = abs(tape.x) - band;
    float under = max(abs(tape.y) - band, 0.08 - over);
    float shade = mix(0.52, 0.12, smoothstep(0.0, 0.07, over));
    float shadow = min(over, under);
    if (p_pins > 0.5) {
      vec2 axis = normalize(cell + vec2(0.01, 0.1));
      float reach = min(0.32, length(cell) * 0.09);
      vec2 tip = f - axis * reach;
      vec2 stem = f - axis * clamp(dot(axis, f), -0.12, reach);
      shadow = min(length(tip) - 1.22 * p_thread, length(stem) - 0.5 * p_thread);
      shade = 0.16;
    }
    float coverage = fillw(shadow / p_pitch, 0.16);
    vec3 rgb = mix(lit, c1 * shade, coverage);
    float alpha = fill(edge) * mix(1.0, smoothstep(0.0, 0.39, fade), EDGE);
    return vec4(inked(rgb, edge), alpha);
  }`,
});

export const wovenFlame = defineShape({
  name: 'woven-flame',
  about: 'A swaying tapered flame with a curling tip and a hot inner tongue.',
  params: { lean: 0 },
  glsl: `vec4 shape(vec2 uv) {
    float h = clamp(0.5 + uv.y * 0.6, 0.0, 1.0);
    float x = uv.x - h * h * p_lean - 0.11 * sin(7.0 * h);
    float d = length(vec2(x / (1.0 - h * 0.79), uv.y)) - 0.81;
    float inner = length(vec2((x + 0.06) * 1.9, uv.y + 0.32)) - 0.43;
    vec3 rgb = mix(c0, c1, smoothstep(0.13, 0.94, h));
    return vec4(inked(mix(rgb, c2, fillw(inner, 0.24)), d), fillw(d, 0.28));
  }`,
});
