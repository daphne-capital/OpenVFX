// A patch of pitting: small craters that bloom outward from the middle in loose clusters. Each crater opens, shows a hot
// rim that cools, stays dark for a while, then closes up and (in a loop) opens again. Every crater is worked out from
// the layer's own clock (`clock`, 0..1 over one period), so the shape holds no state and a loop closes exactly.
import { defineShape } from '../core/define.ts';

export const pitting = defineShape({
  name: 'pitting',
  about:
    'A patch of craters that bloom outward from the middle and cool: c0 the glowing rim, c1 the dark crater, c2 the white-hot ' +
    'first moment. Animate `clock` from 0 to 1 over the period; `wrap` 1 repeats it seamlessly, 0 plays the first period once.',
  params: {
    /** Radius of the patch, as a fraction of the quad half-size. */
    radius: 0.86,
    /** Cells across the quad (about one crater each, if it has one): more is finer pitting. */
    cells: 9,
    /** Share of cells that hold a crater, 0..1. Craters gather in clusters whatever this is. */
    density: 0.55,
    /** How fast the pitting spreads out from the middle. */
    spread: 1.5,
    /** Rim width as a fraction of a crater's radius. */
    rim: 0.4,
    /** How hot a new rim shows, 0 none, 1 white-hot. */
    hot: 1,
    /** Multiplies every crater's size; close it to 0 to close them all. */
    grow: 1,
    /** 1 in a soft, glowing theme: craters stay lit instead of going dark against a dark backdrop. */
    glowy: 0,
    /** Time through the period, 0..1. */
    clock: 0,
    /** 1: the loop, where craters of the last period are still closing. 0: the first period only. */
    wrap: 0,
  },
  glsl: `vec4 shape(vec2 uv) {
  float cells = max(2.0, p_cells);
  vec2 g = uv * cells;
  vec2 id = floor(g);
  float play = PLAY * 31.0;
  float h1 = hash21(id + vec2(play, 1.0));
  float h2 = hash21(id + vec2(play, 2.0));
  float h3 = hash21(id + vec2(play, 3.0));
  float h4 = hash21(id + vec2(play, 4.0));
  float h5 = hash21(id + vec2(play, 5.0));
  // The bigger the crater, the less room it has to wander in its cell, so none is cut off by the cell's edge.
  float rn = 0.2 + 0.2 * h5;
  float wander = max(0.02, 0.48 - rn * 1.2);
  vec2 c = (id + 0.5 + (vec2(h1, h2) - 0.5) * 2.0 * wander) / cells;
  float pd = length(c) / p_radius;
  // Clusters: a slow noise raises and lowers the chance of a crater, so they gather instead of sprinkling evenly.
  float cluster = 0.1 + 1.8 * smoothstep(0.25, 0.75, vnoise(id * 0.42 + play * 0.37));
  float chance = p_density * cluster * (1.0 - smoothstep(0.72, 1.0, pd));
  if (h3 > chance || pd > 1.0) return vec4(0.0);
  float birth = pd * 0.8 / max(p_spread, 0.1) + 0.1 * h4;
  float a = p_clock - birth;
  if (p_wrap > 0.5) a = fract(a);
  else if (a < 0.0) return vec4(0.0);
  // One crater's life: opens (0 to 0.25), hot rim cooling (to about 0.55), dark crater, closes (0.78 to 0.85).
  float open = 1.0 - pow(1.0 - clamp(a / 0.25, 0.0, 1.0), 3.0);
  float shut = 1.0 - smoothstep(0.78, 0.85, a);
  float cellw = 1.0 / cells;
  float R = cellw * rn * p_grow * open * shut;
  float d = length(uv - c) - R;
  if (R < 0.2 * PIXEL) return vec4(0.0);
  float rimW = R * p_rim;
  float heat = p_hot * (1.0 - smoothstep(0.1, 0.55, a)) * smoothstep(0.0, 0.05, a);
  float cool = smoothstep(0.3, 0.65, a);
  vec3 rim = mix(mix(c0, c1, cool * (0.6 - 0.4 * p_glowy)), c2, heat);
  float depth = clamp(length(uv - c) / max(R, 1e-4), 0.0, 1.0);
  vec3 hole = mix(c1, c0, max(heat * 0.55, 0.25 * p_glowy)) * (0.7 + 0.3 * depth);
  vec3 col = (d + rimW < 0.0) ? hole : rim;
  return vec4(inked(col, d), fillw(d, 2.0 * R));
}`,
});
