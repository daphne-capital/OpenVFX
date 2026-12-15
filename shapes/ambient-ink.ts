// Shapes for darkness that gathers in the corners of the screen (ambient.horror). Whole-screen: use them with fx.post.
// uv is -1..1 across the screen; `a` below is the distance to the nearest vertical and horizontal screen edge, in
// screen heights, so every corner is the same pool seen from its own corner.
import { defineShape } from '../core/define.ts';

/** The shared helpers: which corner, the distance field of the corner pool, and the loop-safe noise phase. */
const HEAD = `float phase() { return mix(6.2831853 * U * p_turn, 0.0, p_still); }
vec2 edgeDist(vec2 s) { return vec2((1.0 - abs(s.x)) * ASPECT, 1.0 - abs(s.y)); }
float cornerId(vec2 s) { return (s.x < 0.0 ? 0.0 : 1.0) + (s.y < 0.0 ? 0.0 : 2.0); }
float leanOf(vec2 s) { return 1.0 + p_lean * (s.y < 0.0 ? 1.0 : -1.0); }
vec2 loopNoise(float seed) { float ph = phase(); return vec2(cos(ph), sin(ph)) * 1.3 + vec2(seed, seed * 0.37 + PLAY * 40.0); }
float poolD(vec2 a, float id, float R) {
  float th = atan(a.y, a.x);
  float rough = vnoise(vec2(th * 3.2, id * 7.0) + loopNoise(id * 3.1)) - 0.5;
  float r = R * (1.0 + p_rag * 0.9 * rough);
  return length(a * vec2(0.9, 1.0)) - r;
}
`;

/** The colour of the dark: the theme's ink tinted a little toward c1, or (whole 1) the given colours, c0 deepening to c1 toward the corner and lit by c2 along the edge. */
const PAINT = `vec3 paint(float d, float depthIn) {
  float cel = max(step(0.5, p_px), 1.0 - smoothstep(0.1, 0.4, EDGE));
  float beyond = max(0.0, -d);
  float glow = 1.0 - smoothstep(0.0, 0.16, beyond);
  float band = step(beyond, 0.04);
  float sheen = mix(glow, band, cel);
  vec3 colour = mix(INK, c1, 0.1);
  colour = mix(colour, c2, sheen * 0.5);
  if (p_whole > 0.5) {
    float deep = mix(smoothstep(0.0, 1.0, depthIn), step(0.5, depthIn), cel);
    colour = mix(mix(c0, c1, 0.85 * deep), c2, sheen * 0.9);
  }
  return colour;
}
`;

/**
 * A pool of darkness in each screen corner, with a ragged edge that turns slowly. `reach` is how far it spreads from the
 * corner in screen heights; `lean` makes the bottom corners deeper (positive) or the top ones (negative); `rag` roughens
 * the edge. `turn` whole turns of the edge's noise per layer period keep a loop seamless; `still` 1 freezes it (the
 * opening copy). Paint with color 'primary', color2 'secondary', color3 'accent'.
 */
export const inkPool = defineShape({
  name: 'ink-pool',
  about: 'Pools of darkness in the four screen corners: c0 the dark, c1 deeper toward the corner, c2 lighting the edge (the theme\'s own ink unless whole is 1).',
  params: { reach: 0.45, lean: 0.25, rag: 0.6, soft: 1, turn: 1, still: 0, px: 0, whole: 0 },
  glsl: `${HEAD}${PAINT}
vec4 shape(vec2 uv) {
  vec2 a = edgeDist(uv);
  float R = p_reach * leanOf(uv);
  float d = poolD(a, cornerId(uv), R);
  float cover = fillw(d, 0.45 * p_soft);
  cover = mix(cover, step(d, 0.0), step(0.5, p_px));
  if (p_reach <= 0.002) cover = 0.0;
  return vec4(paint(d, clamp(1.0 - length(a) / max(R, 1e-3), 0.0, 1.0)), cover);
}`,
});

/**
 * Tendrils of the same darkness creeping along the screen's edges from each corner, like along skirting boards:
 * `len` is how far they run in screen heights, `thick` how thick at the corner. Same colours and noise as the pool.
 */
export const inkCreep = defineShape({
  name: 'ink-creep',
  about: 'Tendrils of darkness creeping along the screen edges out of each corner, tapering and ragged; same colours as ink-pool.',
  params: { len: 0.9, thick: 0.05, lean: 0.25, rag: 0.6, soft: 1, turn: 1, still: 0, px: 0, whole: 0 },
  glsl: `${HEAD}${PAINT}
float tendril(float along, float across, float L, float seed) {
  float t = clamp(along / max(L, 1e-3), 0.0, 1.0);
  float n = vnoise(vec2(along * 7.0, seed * 5.0) + loopNoise(seed)) - 0.35;
  float h = p_thick * pow(1.0 - t, 0.5) * clamp(0.5 + p_rag * 1.4 * n, 0.15, 2.0);
  return max(across - h, along - L);
}
vec4 shape(vec2 uv) {
  vec2 a = edgeDist(uv);
  float id = cornerId(uv);
  float L = p_len * leanOf(uv);
  float d = min(tendril(a.x, a.y, L, id + 1.0), tendril(a.y, a.x, L * 0.75, id + 6.0));
  float cover = fillw(d, 0.3 * p_soft);
  cover = mix(cover, step(d, 0.0), step(0.5, p_px));
  if (p_len <= 0.002 || p_thick <= 0.0005) cover = 0.0;
  return vec4(paint(d, clamp(1.0 - min(a.x, a.y) / max(p_thick, 1e-3), 0.0, 1.0)), cover);
}`,
});
