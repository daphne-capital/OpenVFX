// A checkered picnic cloth seen from above, with one corner caught by the wind and lifted like a sail.
//
// The cloth is a flat rectangle of gingham squares. Its height is a smooth lift toward one corner plus a long ripple
// that runs across it. Each point of the cloth is moved on the screen by its height (up, outward from the middle,
// a little with the wind), so the shader finds which point of the cloth lies under every screen pixel by stepping
// back from the pixel a few times. Nothing here reads T or SEED: the ripple's phase comes in as the `wave` input, so
// the effect decides how it loops. Three drawings of the same cloth share the inputs: the cloth, its stitched hem and
// its shadow on the grass (`mode` 0, 1, 2).
import { defineShape } from '../core/define.ts';

export const portalPicnicCloth = defineShape({
  name: 'portal-picnics',
  about:
    'A gingham cloth with one lifted corner and a ripple running across it: c0 the lighter checks, c1 the paler ' +
    'squares, c2 the dark squares where the stripes cross. mode 1 draws only the hem in c0, mode 2 only the cloth\'s shadow in c0.',
  params: {
    /** Half-width of the cloth as a share of the quad's half-size. */
    half: 0.4,
    /** Gingham squares across the cloth. */
    cells: 8,
    /** How high the lifted corner goes, 0 lies flat. */
    lift: 1,
    /** Strength of the ripple. */
    amp: 0.7,
    /** Ripple wavelengths across the cloth's diagonal. */
    waves: 1.5,
    /** Ripple phase in radians; the ripple runs toward the lifted corner as it grows. */
    wave: 0,
    /** Turn of the cloth in radians. */
    turn: 0.3,
    /** 0 the cloth, 1 its hem, 2 its shadow. */
    mode: 0,
    /** Width of the hem as a share of the cloth's half-width. */
    hem: 0.11,
    /** Strength of the folds' light and shade. */
    shade: 2.1,
    /** How far a lifted point moves up the screen per unit of height, as a share of the quad. */
    up: 0.23,
    /** How far a lifted point grows away from the middle (it is nearer the viewer). */
    grow: 0.09,
    /** Shadow offset scale (used in mode 2). */
    shadowShift: 1,
  },
  glsl: `
mat2 clothRot() { return rot2(p_turn); }
// Smooth billowing lift toward the +x,+y corner of the cloth.
float clothLift(vec2 q) {
  vec2 n = clamp(q / p_half, vec2(-1.35), vec2(1.35));
  float t = dot(n, vec2(0.7071));
  float s = dot(n, vec2(-0.7071, 0.7071));
  float catch0 = smoothstep(-0.28, 1.22, t);
  float arch = 1.0 - 0.14 * s * s;
  return p_lift * catch0 * catch0 * max(0.5, arch);
}
// Travelling wind ripple across the cloth, amplitude scaled with frequency so folds stay smooth and never tear.
float clothRipple(vec2 q) {
  vec2 n = clamp(q / p_half, vec2(-1.35), vec2(1.35));
  float t = dot(n, vec2(0.7071));
  float s = dot(n, vec2(-0.7071, 0.7071));
  float catch0 = smoothstep(-0.28, 1.22, t);
  float env = smoothstep(-1.15, 0.4, t) * (0.3 + 0.7 * catch0);
  float front = p_waves * 2.2 * t + 0.6 * s * s - p_wave;
  float scale = 0.46 / (0.35 + p_waves);
  return p_amp * env * scale * sin(front);
}
// Shading height keeps full ripple relief so folds read clearly in light and shadow.
float clothShadeH(vec2 q) {
  vec2 n = clamp(q / p_half, vec2(-1.35), vec2(1.35));
  float t = dot(n, vec2(0.7071));
  float s = dot(n, vec2(-0.7071, 0.7071));
  float catch0 = smoothstep(-0.28, 1.22, t);
  float env = smoothstep(-1.15, 0.4, t) * (0.3 + 0.7 * catch0);
  float front = p_waves * 2.2 * t + 0.6 * s * s - p_wave;
  return clothLift(q) + p_amp * env * 0.68 * sin(front);
}
// Where lift L, ripple W and rest point r put a cloth point on the screen, as a move from r.
vec2 clothMove(float L, float W, vec2 r) {
  if (p_mode > 1.5) return (vec2(0.05, -0.06) + vec2(0.09, -0.11) * L + vec2(0.03, -0.04) * W) * p_shadowShift;
  float H = L + W;
  return vec2(0.05 * L - 0.05 * W, p_up * H) + r * (p_grow * L);
}
float clothBox(vec2 q, vec2 h) {
  vec2 e = abs(q) - h;
  return length(max(e, vec2(0.0))) + min(max(e.x, e.y), 0.0);
}
float clothStripe(float x, float w) {
  float g = abs(mod(x + 0.5, 2.0) - 1.0);
  return smoothstep(0.5 - w, 0.5 + w, g);
}
vec4 shape(vec2 uv) {
  mat2 R = clothRot();
  mat2 Ri = rot2(-p_turn);
  vec2 r = uv;
  for (int i = 0; i < 7; i++) {
    vec2 q = Ri * r;
    vec2 target = uv - clothMove(clothLift(q), clothRipple(q), r);
    r = mix(r, target, 0.75);
  }
  vec2 q = Ri * r;
  float cs = 2.0 * p_half / p_cells;
  float rows = max(1.0, floor(p_cells * 0.8 + 0.5));
  vec2 hs = vec2(p_half, cs * rows * 0.5);
  // The cloth fills half the quad, so its edge distance is widened to keep the theme's softness a fair share of the cloth.
  float d = clothBox(q, hs) * 2.2;
  float cov = fill(d);
  if (p_mode > 1.5) return vec4(c0, cov);
  // Light and shade from how steeply the cloth tilts under a light from the upper left.
  float e = 0.02;
  vec2 g = vec2(clothShadeH(q + vec2(e, 0.0)) - clothShadeH(q - vec2(e, 0.0)), clothShadeH(q + vec2(0.0, e)) - clothShadeH(q - vec2(0.0, e))) / (2.0 * e);
  float lit = -dot(R * g, vec2(0.62, 0.78)) * 0.14 * p_shade;
  lit = mix(floor(lit * 3.0 + 0.5) / 3.0, lit, EDGE);
  if (p_mode > 0.5) {
    float hemA = cov * (1.0 - fill(d + p_hem * p_half * 2.2));
    vec3 hc = c0 * (1.0 - 0.35 * clamp(lit, 0.0, 1.0)) + vec3(0.28) * clamp(-lit, 0.0, 1.0) * c0;
    return vec4(inked(hc, d), hemA);
  }
  vec2 x = (q + vec2(p_half, hs.y)) / cs;
  float aa = EDGE * 0.7 * max(fwidth(x.x), fwidth(x.y)) + 0.003;
  float sx = clothStripe(x.x, aa);
  float sy = clothStripe(x.y, aa);
  vec3 col = mix(mix(c1, c0, sx), mix(c0, c2, sx), sy);
  col = col * (1.0 - 0.38 * clamp(lit, 0.0, 1.0));
  col = mix(col, c1, 0.45 * clamp(-lit, 0.0, 1.0));
  return vec4(inked(col, d), cov);
}`,
});
