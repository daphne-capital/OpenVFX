import { defineShape } from '../core/define.ts';

export const thawFilm = defineShape({
  name: 'thaw-film',
  about: 'Clear soap film with a rolled lip, paired window reflections and a tinted lower crescent.',
  params: { rim: 0.05, basin: 0, shine: 0 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = uv * 1.38 * vec2(1.0, 1.0 + 1.65 * p_basin);
  float r = length(q);
  float d = r - 0.86;
  vec2 n = q / max(0.001, r);
  float side = dot(n, vec2(-0.6, 0.8));
  float lip = abs(d) - max(PIXEL * 1.38 * 0.64, p_rim * (0.69 + 0.27 * side * side));
  float crescent = max(d + 0.02, 0.84 - length(q - vec2(-0.03, 0.14)));
  float glint = length(n - vec2(-0.62 + p_shine, 0.78));
  float arc = length(vec2((r - 0.717) * 1.25, glint * 0.24)) - 0.068;
  float dotD = length(q - vec2(-0.135, 0.70)) - 0.039;
  float reflected = min(arc, dotD);
  float edge = min(min(lip, crescent), reflected);
  float coverage = fillw(edge, 0.13);
  float inside = fill(d) * (p_basin > 0.5 ? 0.94 : EDGE * (0.055 + 0.34 * r * r));
  float aura = EDGE * halo(abs(d), 0.115) * (0.42 + p_basin * 0.4);
  vec3 film = mix(c1, c0, smoothstep(0.32, 0.89, r));
  vec3 rim = mix(c0, c2, smoothstep(0.34, 0.91, abs(side)));
  rim = mix(rim, mix(c1, c0, 0.5), fillw(crescent, 0.1));
  rim = mix(rim, c2, fillw(reflected, 0.08));
  return vec4(inked(mix(film, rim, coverage), (d - p_rim * 0.67) * 2.5), max(coverage, max(inside, aura)));
}`,
});

export const thawCrystal = defineShape({
  name: 'thaw-crystal',
  about: 'Six dendrites whose paired branches retract and round into beads before the hub melts.',
  params: { melt: 0, weight: 0.055 },
  glsl: `float twig(vec2 q, vec2 v) {
  return length(q - v * clamp(dot(q, v) / max(0.0001, dot(v, v)), 0.0, 1.0));
}
vec4 shape(vec2 uv) {
  float m = p_melt;
  vec2 point = uv * 1.3;
  float r = length(point);
  float a = mod(atan(point.y, point.x + 0.00001) + 0.523599, 1.047198) - 0.523599;
  vec2 q = vec2(cos(a), abs(sin(a))) * r;
  float w = max(p_weight * (EDGE < 0.2 ? 1.23 : 1.0), PIXEL * 0.54);
  float reach = 0.85 * (1.0 - m);
  float fork = 1.0 - smoothstep(0.0, 0.63, m);
  float stem = twig(q, vec2(reach, 0.0)) - w;
  float outer = twig(q - vec2(0.58 * reach, 0.0), vec2(0.19, 0.215) * fork) - w * 0.82;
  float inner = twig(q - vec2(0.31 * reach, 0.0), vec2(0.11, 0.13) * fork) - w * 0.75;
  float bead = length(q - vec2(reach, 0.0)) - w * (1.02 + 0.85 * sin(m * 3.14159));
  float d = min(min(stem, bead), min(outer, inner));
  float hub = q.x - 0.133 - 0.044 * m;
  d = min(d, hub);
  vec3 ice = mix(c0, c1, smoothstep(0.1, 0.85, r));
  ice = mix(ice, c2, fillw(bead, 0.08) * (0.34 + m * 0.65));
  float light = 0.48 * EDGE * halo(max(0.0, d), 0.12);
  return vec4(inked(ice, d * 2.6), max(fillw(d, 0.12), light));
}`,
});

export const thawDrop = defineShape({
  name: 'thaw-drop',
  about: 'Convex meltwater with a narrow neck and a curved catchlight.',
  params: { stretch: 0, settle: 0 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = uv * vec2(1.0 - 0.26 * p_settle, 1.0 + 1.25 * p_settle);
  q.x *= 1.0 + p_stretch * smoothstep(-0.2, 0.6, q.y);
  float d = length(q + vec2(0.0, 0.10)) - 0.59;
  float neck = length(vec2(q.x * 2.3, q.y - 0.26)) - 0.55 * p_stretch;
  d = min(d, neck);
  float shine = length((q - vec2(-0.21, 0.14)) * vec2(1.2, 0.85)) - 0.13;
  vec3 water = mix(c1, c0, smoothstep(-0.36, 0.54, -q.y));
  water = mix(water, c2, max(fillw(shine, 0.14), smoothstep(-0.11, -0.02, d) * 0.66));
  return vec4(inked(water, d), fillw(d, 0.5));
}`,
});
