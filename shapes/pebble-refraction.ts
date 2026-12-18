import { defineShape } from '../core/define.ts';

// Both passes use the same wave coordinate. Sample the bed on opposite sides
// of the crest to squeeze the near edge of a stone and stretch its far edge.
export const gravelWave = defineShape({
  name: 'gravel-wave',
  about: 'Shallow stones seen through a train of advancing ripple lenses, or the crests above them.',
  params: { bed: 0, front: 0.4, gap: 0.2, rings: 3, bend: 0.06, grain: 3.6, width: 0.04, life: 1, phase: 0 },
  glsl: `vec4 shape(vec2 uv) {
    float r = length(uv);
    vec2 n = uv / max(0.001, r);
    float a = atan(uv.y, uv.x + 0.00001);
    float ripple = 0.009 * sin(a * 5.0 + p_phase + 2.0 * U) + 0.005 * sin(a * 9.0 - p_phase);
    float radial = r + ripple * min(1.0, r * 6.0);
    float i = clamp(floor((p_front - radial) / p_gap + 0.5), 0.0, p_rings - 1.0);
    float crest = p_front - i * p_gap;
    float v = (radial - crest) / p_gap;
    float pressure = max(0.0, 1.0 - 4.0 * v * v);
    float wave = pressure * pressure * (0.72 + 1.85 * v) * smoothstep(0.0, 0.09, crest);
    if (p_bed > 0.5) {
      float shift = p_bend * p_gap / (p_gap + 1.68 * p_bend);
      vec2 st = (uv - n * wave * shift * p_life) * p_grain;
      st.x += 0.42 * mod(floor(st.y), 2.0);
      vec2 cell = floor(st);
      float h = hash21(cell + vec2(7.0, 13.0) + p_phase);
      float j = hash21(cell.yx + vec2(9.0, 5.0) - p_phase);
      vec2 mid = vec2(0.5) + (vec2(h, j) - 0.5) * 0.21;
      vec2 center = (cell + mid - vec2(0.42 * mod(cell.y, 2.0), 0.0)) / p_grain;
      float edge = 1.0 - smoothstep(0.58, 0.85, length(center));
      float size = (0.25 + 0.15 * h) * edge * p_life;
      vec2 q = fract(st) - mid;
      q.y = q.y * (1.12 + 0.48 * j) + q.x * (j - 0.5) * 0.72;
      q.x += 0.32 * q.y * q.y;
      float d = length(q) - size + 0.027 * sin(q.x * 11.0 + h * 6.0) * sin(q.y * 8.0);
      float face = 1.0 - smoothstep(-0.018, 0.018, length(q + vec2(0.04, -0.07)) - size * 0.84);
      float shine = 1.0 - smoothstep(0.014, 0.047, abs(length(q - vec2(0.0, -0.06)) - size * 0.83));
      shine *= smoothstep(0.04, 0.18, q.y - q.x) * step(0.15, size);
      vec3 stone = mix(c0 * 0.44, mix(c0, c1, 0.18 + 0.62 * j), face);
      stone = mix(stone, c2, 0.76 * shine);
      return vec4(inked(stone, d), fillw(d / p_grain, 0.09) * step(0.018, size));
    }
    float foam = sin(3.0 * a + 2.0 * i + p_phase) + 0.45 * sin(8.0 * a - 4.0 * U) + 0.24 * sin(16.0 * a + i);
    float strength = smoothstep(0.0, 0.09, crest) * (1.0 - smoothstep(0.69, 0.94, crest)) * p_life;
    float w = p_width * strength * max(0.0, 0.94 + 0.30 * foam - 0.07 * i);
    float offset = radial - crest;
    float line = abs(offset) - 0.5 * w;
    float echo = abs(offset + 0.89 * p_width) - 0.21 * w;
    vec3 water = mix(c0, c1, smoothstep(-0.15, 0.48, offset / max(w, 0.001) + 0.24 * foam));
    float twin = step(0.35, foam) * fillw(echo, 0.025);
    float mask = fillw(line, 0.045);
    return vec4(mix(c2, water, mask), max(mask, twin) * step(0.003, w));
  }`,
});

export const poolEntry = defineShape({
  name: 'pool-entry',
  about: 'A rounded stone or a cross-braced packing crate disappearing below the waterline.',
  params: { box: 0, level: -0.5 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 q = uv;
    float cut = p_level - q.y + 0.032 * sin(12.0 * q.x + U * 9.0);
    vec2 f = vec2(q.x + 0.10 * q.y, q.y - 0.09 * q.x) + vec2(0.10, 0.12);
    float d = length(f * vec2(1.18, 1.65)) - 0.84;
    vec3 paint = mix(c0, c1, smoothstep(-0.20, 0.25, f.y - 0.4 * f.x));
    if (p_box > 0.5) {
      float side = clamp((f.x - 0.57) / 0.26, 0.0, 1.0);
      float lid = clamp((f.y - 0.53) / 0.24, 0.0, 1.0);
      vec2 panel = f - vec2(0.26, 0.24) * max(side, lid);
      d = max(abs(panel.x - 0.13) - 0.70, abs(panel.y - 0.12) - 0.65);
      d = max(d, max(f.x - 0.83, f.y - 0.77));
      float brace = abs(abs(f.x) - abs(f.y));
      float plank = step(0.10, fract(4.3 * f.x));
      float rim = max(abs(f.x), abs(f.y) + 0.04);
      paint = mix(c0 * 0.55, c0, plank);
      if (brace < 0.095 || rim > 0.435) paint = c1;
      if (side > 0.0) paint = mix(c0 * 0.42, c0, step(0.41, abs(panel.y)));
      if (lid > side) paint = mix(c1, c2, 0.40 + 0.36 * step(0.88, fract(lid * 3.0)));
      if (length(abs(f) - vec2(0.49, 0.46)) < 0.035) paint = c2;
    }
    paint = mix(paint, c2, 1.0 - smoothstep(0.0, 0.055, abs(cut)));
    return vec4(inked(paint, d), fill(max(d, cut)));
  }`,
});
