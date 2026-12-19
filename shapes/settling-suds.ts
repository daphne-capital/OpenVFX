import { defineShape } from '../core/define.ts';

/** A wet soap film with a curved reflection and two smaller cells in its meniscus. */
export const suds = defineShape({
  name: 'settling-suds',
  about: 'A pearly soap bubble and the beads of froth clinging to its lower rim.',
  params: { beads: 0.8, gloss: 0.8 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = uv + vec2(0.035, -0.06);
  float radius = 0.73;
  vec2 small = uv - vec2(0.51, -0.39);
  float outer = length(q) - radius;
  if (length(small) < 0.31 * p_beads) {
    q = small;
    radius = 0.31 * p_beads;
  }
  vec2 pearl = uv - vec2(-0.31, -0.61);
  if (length(pearl) < 0.21 * p_beads) {
    q = pearl;
    radius = 0.21 * p_beads;
  }
  float d = min(outer, min(length(small) - 0.31 * p_beads, length(pearl) - 0.21 * p_beads));
  vec2 p = q / radius;
  float r = length(p);
  float key = dot(p, vec2(-0.54, 0.84));
  float rim = smoothstep(0.68, 0.93, r);
  float sheen = smoothstep(-0.7, 0.7, key);
  vec3 film = mix(c1, c0, 0.24 + 0.62 * sheen);
  film = mix(film, c2, 0.09 + 0.16 * sheen + 0.19 * smoothstep(0.42, 0.73, r));
  film = mix(film, mix(c1, c2, sheen), rim * 0.9);
  float arc = fillw(abs(r - 0.67) - 0.13, 0.13) * smoothstep(0.47, 0.6, key);
  float fleck = fillw(length(p - vec2(0.24, 0.57)) - 0.14, 0.12);
  float bounce = fillw(abs(r - 0.81) - 0.045, 0.09) * smoothstep(0.62, 0.8, -key);
  film = mix(film, c2, p_gloss * max(max(arc, fleck), 0.76 * bounce));
  return vec4(inked(film, d * 1.6), fillw(d, 0.48));
}`,
});
