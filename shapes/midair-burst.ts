import { defineShape } from '../core/define.ts';

// The keel is off centre, with a short broken heel and a much longer spear tip.
export const suspendedPrism = defineShape({
  name: 'suspended-prism',
  about: 'Opposing ice splinters with chipped bases and a reflection crossing their ridges.',
  params: { cut: 0, shine: -2, fraction: 0.25, offset: 0 },
  glsl: `vec4 shape(vec2 uv) {
  // Each half of the band has its own tip. Work in prism coordinates for the bevels.
  float side = step(uv.x, 0.0);
  float x = 1.0 + (abs(uv.x) * 1.16 - 1.0) / max(p_fraction, 0.0001) + side * p_offset;
  float y = uv.y * 1.24 - p_cut * (0.92 - x);
  float ridge = y + 0.14 * (x + 0.32);
  float tip = (x * 0.62 + abs(y) - 0.57) * 0.85;
  float heel = max((-x + 0.48 * y - 0.78) * 0.90, (-x - 0.57 * y - 0.84) * 0.87);
  float d = max(max(tip, heel), abs(y) - 0.72);
  float facet = smoothstep(-0.025, 0.025, ridge);
  vec3 col = mix(c2, c1, facet);
  col = mix(col, c0, 0.74 * step(0.24, x - 1.65 * y) * facet);
  col = mix(col, c1, 0.72 * step(x + 0.56 * y, -0.49));
  float edge = 1.0 - smoothstep(0.035, 0.075, abs(ridge));
  float glint = 1.0 - smoothstep(0.0, 0.25, abs(x - 0.36 * y - p_shine));
  col = mix(col, c0, max(edge, glint) * 0.92);
  return vec4(inked(col, d), fillw(d, 0.32));
}`,
});

export const rimeSeal = defineShape({
  name: 'rime-seal',
  about: 'A six-armed ice crystal with forked tips growing from a hollow hexagon.',
  params: { stem: 0.05 },
  glsl: `vec4 shape(vec2 uv) {
  float a = mod(atan(uv.y, uv.x) + 0.523599, 1.047198) - 0.523599;
  vec2 q = length(uv) * vec2(cos(a), abs(sin(a)));
  float w = p_stem;
  float body = max(abs(q.x - 0.53) - 0.36, q.y - w);
  vec2 v = q - vec2(0.49, 0.0);
  float fork = max(abs(dot(v, vec2(0.7071, 0.7071)) - 0.15) - 0.17,
                   abs(dot(v, vec2(-0.7071, 0.7071))) - w * 0.8);
  float hub = abs(dot(q, vec2(0.866, 0.5)) - 0.22) - w;
  float d = min(min(body, fork), hub);
  vec3 paint = mix(c0, c1, smoothstep(0.2, 0.8, q.x));
  return vec4(inked(paint, d * 2.0), fillw(d, 0.16));
}`,
});
