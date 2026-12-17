import { defineShape } from '../core/define.ts';

export const veilToadstool = defineShape({
  name: 'veil-toadstool',
  about: 'A spotted bell cap with a rolled lip, fluted gills and a curved stalk.',
  params: { beat: 0.5, bend: 0.1, dome: 1 },
  glsl: `vec4 shape(vec2 uv) {
  float x = uv.x;
  float y = uv.y;
  float h = clamp(-y / 0.69, 0.0, 1.0);
  float sx = x - p_bend * sin(3.141593 * h);
  float stem = length(vec2(sx, y - clamp(y, -0.5, 0.08))) - (0.174 + 0.105 * h * h);
  float rim = 0.025 + 0.11 * x * x;
  vec2 q = vec2(x, (y - rim) / p_dome);
  float bell = max(length(vec2(q.x, q.y * 1.14)) - 0.745, -q.y) - 0.025;
  float lip = length(vec2(x, (y - 0.08) * 4.0)) - 0.755;
  float cap = min(bell, lip);
  float d = min(stem, cap);
  float spots = min(length(q - vec2(-0.32, 0.31)) - 0.15, length(q - vec2(0.13, 0.44)) - 0.126);
  spots = min(spots, length(q - vec2(0.45, 0.21)) - 0.106);
  vec3 top = mix(c1, c0, smoothstep(-0.16, 0.55, q.y - 0.24 * x) * 0.78 + 0.2 * p_beat);
  top = mix(top, c2, fillw(spots, 0.16) * (0.77 + 0.23 * p_beat));
  float folds = 0.5 + 0.5 * cos(28.0 * x / max(0.5, 1.0 + y));
  vec3 gills = mix(c1, c2, 0.22 + 0.32 * folds + 0.32 * p_beat);
  top = mix(gills, top, smoothstep(-0.015, 0.015, q.y));
  top = mix(top, c2, 0.92 * stroke(q.y - 0.025, 0.05));
  vec3 stalk = mix(c1, c2, 0.3 + 0.65 * smoothstep(-0.12, 0.09, -sx));
  vec3 paint = mix(stalk, top, fillw(cap, 0.3));
  float shine = EDGE * (0.24 + 0.75 * p_beat) * halo(max(0.0, cap), 0.22);
  return vec4(inked(mix(c0, paint, fill(d)), d), max(fill(d), shine));
}`,
});

export const sporeVeil = defineShape({
  name: 'spore-veil',
  about: 'A scalloped veil pulled taut at each cap, with a finer inner seam.',
  params: { count: 9, phase: 0, depth: 0.18, beat: 0.5, thread: 0.02 },
  glsl: `vec4 shape(vec2 uv) {
  float r = length(uv);
  float angle = atan(uv.y, uv.x + 0.00001) - p_phase;
  float pleat = 0.5 - 0.5 * cos(p_count * angle);
  float drop = p_depth * pleat * (0.68 + 0.32 * p_beat);
  float seam = r - 0.76 + drop;
  float outer = stroke(seam, p_thread);
  float inner = stroke(seam + 0.08 * pleat, p_thread * 0.81);
  float lace = fillw(length(vec2((seam + 0.037) * 0.7, sin(angle * p_count) * 0.06)) - p_thread, 0.04);
  float silk = halo(abs(seam - drop * 0.48), 0.055 + drop * 0.58);
  float glow = EDGE * silk * (0.21 + 0.48 * p_beat);
  vec3 col = mix(c1, c0, outer);
  col = mix(col, c2, max(lace, outer * p_beat * 0.75));
  return vec4(col, max(max(outer, inner), max(lace, glow)));
}`,
});
