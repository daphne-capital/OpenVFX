// A glowing card: a rounded rectangle with a bright rim, a faint lit face and a halo, for a tap or a like to land on.
import { defineShape } from '../core/define.ts';

/**
 * A glowing card. w and h are its half-size in units, r the corner radius and rim the width of its edge line, all in
 * units; lit (0..1) is how brightly it is lit now. c0 is the rim (brighter as it lights), c1 the face and c2 the halo. In a
 * flat theme the face and the halo are left out and only the rim is drawn, as a solid line.
 */
export const glowCard = defineShape({
  name: 'glow-card',
  about: 'A rounded card with a bright edge, a faint lit face and a soft halo; lit pulses its light.',
  params: { w: 1.5, h: 1, r: 0.22, rim: 0.05, lit: 0, bloom: 1 },
  thin: 'rim',
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = uv * SIZE;
  vec2 k = abs(q) - vec2(p_w, p_h) + p_r;
  float d = length(max(k, 0.0)) + min(max(k.x, k.y), 0.0) - p_r;
  float hw = 0.5 * p_rim;
  float rimCov = stroke((d + hw) / SIZE.y, hw / SIZE.y);
  float face = fill(d / SIZE.y) * EDGE * (0.04 + 0.1 * p_lit);
  float edge = 1.0 - smoothstep(0.72, 0.98, max(abs(uv.x), abs(uv.y)));
  float bloom = EDGE * p_bloom * (0.25 + 0.4 * p_lit) * halo(max(d, 0.0), 0.45) * edge * (1.0 - fill(d / SIZE.y));
  vec3 rimCol = c0 * (1.0 + 0.6 * p_lit);
  float cover = max(rimCov, max(face, bloom));
  vec3 body = mix(c1, c2, clamp(bloom / max(bloom + face, 0.0001), 0.0, 1.0));
  vec3 col = mix(body, rimCol, clamp(rimCov / max(cover, 0.0001), 0.0, 1.0));
  return vec4(col, cover);
}`,
});
