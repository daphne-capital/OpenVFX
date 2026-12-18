import { defineShape } from '../core/define.ts';

export const mobileCrib = defineShape({
  name: 'mobile-crib',
  about: 'Slatted cot with turned bedposts, a pillow and a scalloped quilt.',
  params: { bars: 7 },
  glsl: `float cotBox(vec2 pt, vec2 span, float corner) {
  vec2 q = abs(pt) - span + corner;
  return length(max(q, vec2(0.0))) + min(max(q.x, q.y), 0.0) - corner;
}
vec4 shape(vec2 uv) {
  vec2 p = vec2(uv.x * 1.86, uv.y);
  float x = abs(p.x);
  float post = cotBox(vec2(x - 1.53, p.y + 0.07), vec2(0.092, 0.81), 0.065);
  float cap = length(vec2(x - 1.53, p.y - 0.75)) - 0.148;
  float rail = cotBox(vec2(p.x, p.y - 0.36), vec2(1.54, 0.083), 0.06);
  float base = cotBox(vec2(p.x, p.y + 0.53), vec2(1.54, 0.12), 0.055);
  float pitch = 3.06 / (p_bars + 1.0);
  float dx = abs(fract((p.x + 1.53) / pitch + 0.5) - 0.5) * pitch;
  float bars = max(max(dx - 0.057, abs(p.y + 0.08) - 0.45), x - 1.4);
  float blanket = cotBox(vec2(p.x, p.y + 0.3), vec2(1.49, 0.22), 0.18);
  float pillow = cotBox(rot2(0.16) * (p - vec2(-0.9, 0.0)), vec2(0.51, 0.18), 0.16);
  float frame = min(min(post, cap), min(rail, base));
  float d = min(min(frame, bars), min(blanket, pillow));
  vec3 cloth = mix(c1, c2, step(-0.23 + 0.045 * cos(p.x * 14.0), p.y));
  vec3 col = mix(cloth, c2, fillw(pillow, 0.18));
  col = mix(col, c0, fillw(bars, 0.08));
  vec3 wood = mix(c0, c1, step(0.0, min(rail, cap)) * 0.76);
  wood = mix(wood, c2, 0.65 * fillw(min(abs(p.y - 0.39) - 0.024, length(vec2(x - 1.49, p.y - 0.8)) - 0.044), 0.045));
  col = mix(col, wood, fillw(frame, 0.1));
  return vec4(inked(col, d * 2.0), fillw(d, 0.1));
}`,
});

export const mobileHoop = defineShape({
  name: 'mobile-hoop',
  about: 'An elliptical hoop with two bowed stays meeting at a star-shaped pin.',
  params: { depth: 0.22 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 p = vec2(uv.x * ASPECT, uv.y);
  float v = (p.y + 0.24) / p_depth;
  vec2 e = vec2(p.x, v);
  float rim = (length(e) - 1.0) / max(1.0, length(vec2(p.x, v / p_depth)));
  float hoop = abs(rim) - max(0.034, PIXEL * 0.61);
  float stay = max(abs(p.y - 0.5 + 0.49 * abs(p.x) + 0.25 * p.x * p.x) - max(0.023, PIXEL * 0.51), abs(p.x) - 1.0);
  vec2 a = abs(p - vec2(0.0, 0.51));
  float pin = max(a.x, a.y) + 2.1 * min(a.x, a.y) - 0.18;
  float d = min(min(hoop, stay), pin);
  vec3 col = mix(c0, c1, fillw(hoop, 0.05));
  return vec4(mix(col, c2, fillw(pin, 0.12)), fillw(d, 0.04));
}`,
});

export const mobileCord = defineShape({
  name: 'mobile-cord',
  about: 'Projected threads with beads under the hoop, drawn together in one padded panel.',
  params: { count: 3, angle: 0, radius: 1.4, depth: 0.35, drop: 0.9, thickness: 0.02 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 pt = vec2(uv.x * ASPECT, uv.y);
  float line = 5.0;
  float bead = 5.0;
  for (int i = 0; i < 5; i++) {
    if (float(i) < p_count) {
      float a = p_angle + 6.2831853 * float(i) / p_count;
      vec2 q = pt - vec2(p_radius * cos(a), p_depth * sin(a) + 0.5 * p_drop);
      line = min(line, max(abs(q.x) - max(p_thickness, PIXEL * 0.52), abs(q.y + p_drop * 0.41) - 0.41 * p_drop));
      bead = min(bead, length(q + vec2(0.0, p_drop * 0.14)) - 2.5 * p_thickness);
    }
  }
  return vec4(mix(c0, c1, fillw(bead, 0.06)), fillw(min(bead, line), 0.035));
}`,
});

export const mobileMoon = defineShape({
  name: 'mobile-moon',
  about: 'Cutout crescent with a polished inner bevel and tiny pits on the outer limb.',
  params: { phase: 0.51, lit: 0.5 },
  glsl: `vec4 shape(vec2 uv) {
  float rim = length(uv) - 0.79;
  float cut = 0.74 - length(uv - vec2(p_phase, 0.17));
  float d = max(rim, cut);
  float pit = min(length(uv + vec2(0.53, 0.15)) - 0.092, length(uv + vec2(0.36, 0.46)) - 0.057);
  vec3 face = mix(c1, c0, smoothstep(-0.75, 0.45, uv.y + 0.3 * uv.x));
  face = mix(face, c1, 0.7 * fillw(pit, 0.08));
  vec3 col = mix(face, c2, 0.09 + 0.44 * p_lit + 0.42 * smoothstep(-0.14, -0.04, cut));
  return vec4(inked(col, d), fillw(d, 0.19));
}`,
});

export const mobileShine = defineShape({
  name: 'mobile-shine',
  about: 'Pearl light around a moon with four little diamond rays in flat styles.',
  params: { lit: 0.5 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 a = abs(uv);
  float ray = (abs(max(a.x, a.y) - 0.56) * 0.48 + min(a.x, a.y)) - 0.046 - 0.051 * p_lit;
  float light = halo(length(uv), 0.47 + p_lit * 0.32);
  float shine = fillw(ray, 0.08);
  float bloom = EDGE > 0.2 ? light * (0.4 + 0.5 * p_lit) : 0.0;
  return vec4(mix(c0, c1, shine), max(shine, bloom));
}`,
});
