// The screen shape of the memory effect (ambient.memory): a wash that slides outward from a point, with a vignette and
// film grain in the part it has reached. uv is -1..1 across the screen; (uv - ANCHOR) * vec2(ASPECT, 1.0) gives round
// coordinates centred on the effect, in which the screen is 2 high. Use it with fx.post and `anchored: true`.
import { defineShape } from '../core/define.ts';

/**
 * A veil over the part of the screen the slip has reached. `reach` is how far the front has travelled as a share of the
 * way to the screen's furthest corner (a little over 1 covers the whole screen); `soft` is how wide the front's feather
 * is, as a share of that distance, and `rag` how ragged it is. Inside, the veil's strength is `fill`, plus `vig` toward
 * the edges of the screen and `grain` in sparse flecks that change twelve times a second. A layer sets only what it is
 * for: a flat wash sets `fill`, a vignette `vig`, film grain `grain`. The colour is c0 times `dim`, turned toward brown by `warm` (0 to 1).
 */
export const memoryWash = defineShape({
  name: 'memory-wash',
  about: 'A veil spreading from the effect over the screen, with a ragged feathered front; fill is its strength, vig darkens the screen edges, grain adds flecks; dim darkens c0 and warm turns it toward brown.',
  params: { reach: 0, soft: 0.2, rag: 0.12, fill: 0.5, vig: 0, grain: 0, dim: 1, warm: 0 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = (uv - ANCHOR) * vec2(ASPECT, 1.0);
  float full = length(vec2(ASPECT, 1.0) * (1.0 + abs(ANCHOR)));
  float r = length(q) / full;
  // The front is ragged: slow noise round the circle, drifting as it travels.
  // Noise on the unit circle, so there is no seam where the angle wraps.
  vec2 dir = q / max(length(q), 1e-4);
  float wobble = (vnoise(dir * 1.6 + vec2(PLAY * 17.0, r * 2.0 - T * 0.3)) - 0.5) * 2.0;
  float behind = p_reach * (1.0 + wobble * p_rag) - r;
  float inside = smoothstep(0.0, max(p_soft, 0.01), behind);
  float edge = smoothstep(0.4, 1.25, length(uv));
  // Flecks: sparse, a few screen pixels across, new ones twelve times a second.
  vec2 cellp = floor(uv * vec2(ASPECT, 1.0) * 70.0);
  float fleck = step(0.93, hash21(cellp + floor(T * 12.0) * 13.7));
  float a = inside * (p_fill + p_vig * edge + p_grain * fleck);
  vec3 tone = vec3(1.0);
  tone.g -= 0.2 * p_warm;
  tone.b -= 0.45 * p_warm;
  return vec4(c0 * p_dim * tone, clamp(a, 0.0, 1.0));
}`,
});
