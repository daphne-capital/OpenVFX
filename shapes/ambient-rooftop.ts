// Shapes for ambient.martial-arts: a tiled roof ridge and a plain bar (a lamp post). Lengths are fractions of the
// quad's half-size (the quad is 2 high).
import { defineShape } from '../core/define.ts';

/**
 * A gable roof cut off below: two slopes meeting at an apex (0, apex), covered in staggered rows of tiles, with a pale
 * ridge cap along the top. c0 is the tile, c1 the tone some tiles take and c2 the cap.
 */
export const tileRidge = defineShape({
  name: 'tile-ridge',
  about: 'A gable roof ridge in rows of staggered tiles with a pale cap along the top. c0 tile, c1 the tone some tiles take, c2 the cap.',
  params: { apex: 0.5, slope: 0.5, bottom: -0.7, row: 0.17, tw: 0.26, joint: 0.012, cap: 0.05 },
  glsl: `vec4 shape(vec2 uv) {
  float cosn = 1.0 / sqrt(1.0 + p_slope * p_slope);
  float surf = p_apex - p_slope * abs(uv.x);
  float above = (uv.y - surf) * cosn;
  float d = max(max(above, p_bottom - uv.y), abs(uv.x) - 0.9);
  float depth = max(-above, 0.0);
  float w = depth / p_row;
  float row = floor(w);
  float col = abs(uv.x) / p_tw - 0.5 * mod(row, 2.0);
  float rowLine = abs(fract(w + 0.5) - 0.5) * p_row;
  float joint = abs(fract(col + 0.5) - 0.5) * p_tw;
  float h = hash21(vec2(floor(col), row) + 4.0);
  vec3 tile = mix(c0, c1, step(0.45, h) * 0.7);
  float line = max(stroke(rowLine, p_joint), stroke(joint, p_joint) * step(0.0, depth - 0.01));
  vec3 col3 = mix(tile, c0 * 0.45, line);
  col3 = mix(col3, c2, step(depth, p_cap));
  return vec4(inked(col3, d), fillw(d, 0.12));
}`,
});

/**
 * A street lamp standing in its quad: a thin post from near the bottom up to a round lamp head, with a soft glow round
 * the head in themes with soft light. c0 is the post, c1 the lamp head and c2 the glow.
 */
export const streetLamp = defineShape({
  name: 'street-lamp',
  about: 'A street lamp: a thin post and a round lamp head with a soft glow round it. c0 post, c1 head, c2 glow.',
  params: { head: 0.2, post: 0.055, glow: 1 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 hc = vec2(0.0, 0.42);
  float dHead = length(uv - hc) - p_head;
  vec2 q = abs(uv - vec2(0.0, -0.25)) - vec2(p_post, 0.67);
  float dPost = length(max(q, vec2(0.0))) + min(max(q.x, q.y), 0.0) - 0.02;
  float d = min(dHead, dPost);
  float body = fillw(d, 0.12);
  float aura = EDGE * 0.6 * p_glow * halo(max(dHead, 0.0), 0.36);
  vec3 col = mix(c0, mix(c1, c2, smoothstep(0.0, -p_head, dHead) * 0.0), step(dHead, dPost));
  col = mix(col, c1, step(dHead, 0.0));
  float cover = max(body, aura);
  vec3 outc = mix(c2, inked(col, d), body / max(cover, 0.0001));
  return vec4(outc, cover);
}`,
});
