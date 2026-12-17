import { defineShape } from '../core/define.ts';

export const stillTint = defineShape({
  name: 'still-tint',
  about: 'A deepening edge tint that clears from the center with a narrow gleam.',
  params: { depth: 0.44, feather: 0.18, open: 0 },
  glsl: `vec4 shape(vec2 uv) {
  float r = length(uv);
  float d = r - mix(-p_feather, 1.42 + p_feather, p_open);
  float cover = smoothstep(-p_feather, p_feather, d);
  float rim = halo(abs(d), p_feather * 0.35);
  float edge = smoothstep(0.58, 1.16, r);
  vec3 tone = mix(mix(c2, c0, smoothstep(0.0, 0.72, r)), c1, edge);
  tone *= 1.0 - 0.4 * edge;
  float alpha = p_depth * (0.87 + 0.13 * smoothstep(0.15, 1.1, r));
  return vec4(mix(tone, c2, rim * 0.32), alpha * cover + rim * 0.4);
}`,
});

export const stillRays = defineShape({
  name: 'still-rays',
  about: 'Frozen wedges of light that retract into the edges when play resumes.',
  params: { count: 44, reach: 0.58, open: 0, strength: 1 },
  glsl: `vec4 shape(vec2 uv) {
  float r = max(abs(uv.x), abs(uv.y));
  float sector = (atan(uv.y, uv.x + 0.00001) / 6.2831853 + 0.5) * p_count;
  float id = floor(sector);
  float h = hash21(vec2(id, PLAY * 13.0));
  float t = hash21(vec2(id + 12.0, PLAY));
  float span = p_reach * (0.3 + 0.7 * h) * (1.0 - p_open);
  float along = clamp((r - 1.0 + span) / max(span, 0.001), 0.0, 1.0);
  float side = abs(fract(sector) - 0.5 - 0.26 * (t - 0.5));
  float scale = 6.2831853 * r / p_count;
  float d = side * scale - max(along * (0.09 + t * 0.28) * scale, PIXEL * 0.52);
  float a = fillw(d, 0.023) * smoothstep(0.0, 0.16, along);
  vec3 ray = mix(c2, mix(c0, c1 * 0.58, t), smoothstep(0.1, 0.85, along));
  float gap = smoothstep(0.12, 0.24, abs(uv.x) * ASPECT + max(0.0, 0.78 - uv.y));
  return vec4(ray, p_strength * a * (0.6 + 0.4 * h) * gap);
}`,
});

export const stillGate = defineShape({
  name: 'still-gate',
  about: 'Four viewfinder brackets and a double pause mark above the subject.',
  params: { width: 1, slide: 0 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 ratio = vec2(ASPECT, 1.0);
  vec2 q = (vec2(0.91 + p_slide * 0.21) - abs(uv)) * ratio;
  float w = max(0.021 * p_width, PIXEL * 0.52);
  float corners = max(max(-q.x, -q.y), max(min(q.x, q.y) - 2.0 * w, max(q.x, q.y) - 0.24));
  vec2 mark = vec2(abs(uv.x) * ASPECT - w * 2.2, uv.y - (0.84 + p_slide * 0.24));
  float bars = max(abs(mark.x) - w, abs(mark.y) - 0.062);
  float d = min(corners, bars);
  vec3 tone = mix(c1 * 0.25, mix(c0, c2, 0.5), fillw(d, 0.012));
  return vec4(tone, fillw(d - max(0.012, PIXEL * 0.7), 0.018));
}`,
});
