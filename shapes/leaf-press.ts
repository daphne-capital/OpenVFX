import { defineShape } from '../core/index.ts';

export const pressBoard = defineShape({
  name: 'press-board',
  about: 'A beveled pressing plank with cut end grain, knots and a sloping top face.',
  params: { base: 0, depth: 0.36, thick: 0.14, span: 0.8, grain: 0 },
  glsl: `vec4 shape(vec2 uv) {
  float y = uv.y - p_base;
  float t = clamp((y - p_thick) / p_depth, 0.0, 1.0);
  float x = uv.x - (t - 0.5) * 0.12;
  float w = p_span - 0.035 * t;
  float end = abs(x) - w;
  float side = max(end, (uv.x - p_span + 0.06) * 0.95 - y * 0.32);
  float d = max(max(side, -y), y - p_thick - p_depth);
  float front = max(y - p_thick, uv.x - p_span + 0.06);
  float bevel = min(abs(front), abs(y - p_depth - p_thick));
  float row = y / p_thick;
  vec2 knot = vec2((x + 0.32 - 0.64 * p_grain + (PLAY - 0.5) * 0.35) * 0.64, (t - 0.55) * 0.44);
  float dist = length(knot);
  float warp = 0.55 * sin(x * 5.0 + p_grain * 8.0) + 1.5 * exp(-dist * 14.0);
  float stripe = cos(t * 24.0 + warp + sin(x * 4.0 + t * 6.0));
  float grain = smoothstep(0.87, 0.98, stripe) + 0.6 * smoothstep(0.89, 1.0, cos(17.0 * row + warp));
  vec3 wood = mix(c0, c1, 0.19 + 0.15 * t + 0.11 * stripe);
  wood *= 1.0 - 0.22 * grain - 0.36 * fillw(dist - 0.04, 0.07);
  vec3 edge = mix(c0, c1, 0.22 + 0.18 * smoothstep(0.0, 1.0, row));
  edge *= 0.66 + 0.14 * row - 0.18 * smoothstep(0.88, 1.0, cos(row * 11.0 + warp));
  vec3 col = mix(wood, edge, fillw(front, 0.1));
  col = mix(col, c2, 0.64 * stroke(bevel, 0.014));
  return vec4(inked(col, d * 1.8), fillw(d, 0.16));
}`,
});

export const pressJets = defineShape({
  name: 'press-jets',
  about: 'A fan of tapered pressure ticks escaping each end of the closing seam.',
  params: { span: 0.79, count: 4 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = uv * 1.24 - vec2(-0.06, -0.36);
  q.x = abs(q.x) - p_span;
  float a = atan(q.y, max(q.x, 0.0001));
  float delta = 2.1 / (p_count - 1.0);
  float i = clamp(floor((a + 1.05) / delta + 0.5), 0.0, p_count - 1.0);
  float theta = i * delta - 1.05;
  float speed = 0.75 + 0.25 * cos(i * 4.0 + PLAY * 6.0);
  float travel = speed * (1.0 - (1.0 - U) * (1.0 - U));
  vec2 axis = vec2(cos(theta), sin(theta));
  float along = dot(q, axis) - 0.04 - 0.18 * travel;
  float across = dot(q, vec2(-axis.y, axis.x));
  float d = abs(across) + abs(along) * 0.22 - 0.023 * sin(3.14159265 * U);
  return vec4(mix(c0, c1, U), fillw(d, 0.04));
}`,
});

export const pressingLeaf = defineShape({
  name: 'pressing-leaf',
  about: 'A veined blade unfurling around a moving centre of curvature with a straight petiole.',
  params: { turn: 4.1, breadth: 0.16, length: 0.68, lift: 0, veins: 5 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 pos = uv - vec2(-0.11, -0.18 + p_lift);
  float a = max(p_turn, 0.001);
  float radius = p_length / a;
  vec2 v = pos - vec2(0.0, radius);
  float angle = atan(v.x, -v.y);
  if (angle < 0.0) angle += 6.2831853;
  float arc = angle * radius;
  float crosswise = radius - length(v);
  float slope = (pos.x + 0.48) * 0.065;
  float stem = max(abs(pos.y - slope * min(0.0, -pos.x) - min(0.0, pos.x) * 0.08) - 0.013, max(-pos.x - 0.61, pos.x + 0.39));
  float s = pos.x;
  float h = pos.y;
  if (pos.x > 0.0 || (angle < a + 0.05 && pos.y > radius)) {
    s = arc;
    h = crosswise;
  }
  float f = clamp((s + 0.45) / (p_length + 0.45), 0.0, 1.0);
  float wave = sin(3.14159265 * f);
  float width = p_breadth * pow(max(wave, 0.0), 0.82) * (1.15 - 0.34 * f);
  width *= 0.97 + 0.03 * sin(f * 56.55);
  float blade = max(abs(h) - width, max(-s - 0.45, s - p_length));
  float d = min(stem, blade);
  float vein = abs(fract(f * p_veins - abs(h) * 3.8 + 0.08) - 0.5);
  float rib = stroke(h, 0.025 * (1.25 - f)) + (1.0 - smoothstep(0.026, 0.079, vein)) * (1.0 - smoothstep(0.55, 0.94, abs(h) / max(width, 0.0001)));
  float face = smoothstep(-0.006, 0.006, h);
  vec3 col = mix(c0, c1, 0.09 + 0.45 * face);
  col = mix(col, c1, 0.49 * smoothstep(1.1, 2.5, max(s, 0.0) / radius));
  col = mix(col, c2 * 0.78, clamp(rib + fillw(stem, 0.04), 0.0, 1.0));
  return vec4(inked(col, d * 2.6), fillw(d, 0.085));
}`,
});
