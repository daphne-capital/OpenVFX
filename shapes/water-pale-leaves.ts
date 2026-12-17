import { defineShape } from '../core/define.ts';

/** Two passes share the curve so the travelling glint stays on the leaf as it flexes. */
export const paleLeaf = defineShape({
  name: 'pale-leaf',
  about: 'A translucent lance-shaped leaf with a folded blade and branching veins.',
  params: { breadth: 0.18, bend: 0.1, wave: 0, shine: 0, flare: 0.1 },
  glsl: `vec4 shape(vec2 uv) {
  float h = clamp((uv.y + 0.83) / 1.66, 0.0, 1.0);
  float arch = sin(h * 3.141593);
  float x = uv.x - p_bend * arch * (1.6 * h - 0.25);
  float w = p_breadth * arch * (1.25 - 0.55 * h);
  float d = max(abs(x) - w, abs(uv.y) - 0.83);
  float travel = fract(p_wave);
  float y = travel * 1.42 - 0.69;
  if (p_shine > 0.5) {
    vec2 q = abs(vec2(x, uv.y - y));
    float r = p_flare * sin(3.141593 * travel);
    float star = min(q.x, q.y) * 3.2 + max(q.x, q.y) - r;
    float a = fillw(star, 0.12);
    if (EDGE > 0.2) a = max(a, 0.48 * halo(length(q), 1.1 * r + 0.001));
    return vec4(mix(c0, c1, a), a);
  }
  float rib = abs(fract(6.0 * (h - 0.54 * abs(x)) + 0.5) - 0.5);
  float veins = stroke(rib * 0.22, 0.023) * (1.0 - smoothstep(0.55, 1.0, abs(x) / (w + 0.001)));
  float spine = stroke(x, 0.023);
  float lightBand = halo(uv.y - y + 0.45 * x, 0.24);
  vec3 leaf = mix(c1, c0, smoothstep(-0.015, 0.015, x));
  if (PIXEL > 0.0) {
    leaf = mix(leaf, c2, 0.08 + 0.18 * h + 0.22 * lightBand + 0.32 * spine);
  } else {
    leaf = mix(leaf, c2, 0.08 + 0.22 * h + 0.24 * lightBand + 0.43 * veins);
    leaf = mix(leaf, c2, max(spine, 0.62 * stroke(d, 0.027)));
  }
  float a = fillw(d, 0.22);
  if (EDGE > 0.2) a = max(a, 0.36 * halo(max(d, 0.0), 0.15));
  return vec4(inked(leaf, d), a);
}`,
});
