// Glass shapes for a pane that cracks but holds together: the web of cracks and the pane with its frame.
//
// Both read the quad as a window: q = uv scaled by the quad's aspect, so units are isotropic and the pane's frame
// sits 0.92 of the quad in from its edge. Cracks are clipped by that frame. Nothing here reads T or SEED: the
// per-play variety comes from PLAY, so a restyle while the play runs draws the same cracks.
import { defineShape } from '../core/define.ts';

/** A web of cracks that races out from the middle: straight-ish radial cracks, short side cracks and ring cracks. */
export const crackWeb = defineShape({
  name: 'crack-web',
  about:
    'A web of cracks on a pane: c0 hot white tips, c1 the radial cracks, c2 the ring cracks. reach is how far the ' +
    'front has raced (0 at the point of impact, 1 at the corners of the frame).',
  params: {
    /** How far the crack front has raced, 0..1. */
    reach: 1,
    /** Radial cracks, rounded to a whole number. */
    count: 9,
    /** Ring cracks, rounded, 0 to 4. */
    rings: 2,
    /** How crooked the cracks run, 0..1. */
    jag: 0.5,
    /** Full width of a radial crack at the middle, in half-heights of the pane. */
    width: 0.05,
    /** How white-hot the whole web is, 0..1: 1 is all c0, 0 only the racing tips are. */
    heat: 0,
  },
  glsl: `
float crkNoise(float x, float per, float k) {
  float i = floor(x);
  float f = fract(x);
  f = f * f * (3.0 - 2.0 * f);
  float a = hash21(vec2(mod(i, per), k));
  float b = hash21(vec2(mod(i + 1.0, per), k));
  return mix(a, b, f);
}
// Distance to the nearest crack of one family of radial cracks (0 the long ones, 1 the short side cracks). s is the
// angle in crack-cell units, r the distance from the middle, F the radius the front has reached.
float crkFamily(float r, float s, float N, float fam, float F, float width, float rmax, float px, out float tip) {
  float best = 1.0;
  tip = 0.0;
  float c = floor(s);
  for (int j = -1; j <= 1; j++) {
    float cj = c + float(j);
    float kk = mod(cj, N);
    float salt = fam * 7.0 + fract(PLAY) * 31.0;
    float h = hash21(vec2(kk, salt));
    float h2 = hash21(vec2(kk + 17.0, salt));
    float dth = (s - (cj + 0.5 + 0.8 * (h - 0.5))) * 6.2831853 / N;
    float near = step(abs(dth), 1.3);
    float lat = r * sin(dth);
    float nz = vnoise(vec2(r * 5.0, kk * 3.1 + fam * 11.0 + fract(PLAY) * 17.0)) - 0.5;
    float nz2 = vnoise(vec2(r * 13.0, kk * 5.7 + fam * 3.0 + fract(PLAY) * 9.0)) - 0.5;
    lat -= p_jag * (nz * 0.34 + nz2 * 0.1) * min(r + 0.1, 0.9);
    float r0 = fam < 0.5 ? 0.0 : 0.1 + 0.2 * h2;
    float end = fam < 0.5 ? F : min(F, r0 + (0.22 + 0.4 * h2) * rmax);
    float w = width * mix(1.0, 0.3, clamp(r / rmax, 0.0, 1.0)) * (fam < 0.5 ? 1.0 : 0.62);
    w *= 0.25 + 0.75 * smoothstep(0.0, 0.18, end - r);
    w = max(w, 1.5 * px);
    float d = abs(lat) - 0.5 * w;
    d = max(d, max(r - end, r0 - r));
    d = mix(1.0, d, near);
    if (d < best) {
      best = d;
      tip = 1.0 - smoothstep(0.0, 0.3, end - r);
    }
  }
  return best;
}
vec4 shape(vec2 uv) {
  vec2 q = uv * vec2(ASPECT, 1.0);
  vec2 H = vec2(0.92 * ASPECT, 0.92);
  float rmax = length(H);
  float r = length(q);
  float t = atan(q.y, q.x) / 6.2831853 + 0.5;
  float N = max(floor(p_count + 0.5), 3.0);
  // Flat styles have no soft light to carry a hairline, so their cracks are drawn a little wider.
  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));
  float W = p_width * mix(1.7, 1.0, smoothstep(0.05, 0.5, EDGE));
  float s = fract(t + fract(PLAY) * 3.0) * N;
  float F = clamp(p_reach, 0.0, 1.0) * rmax * 1.08;
  float done = smoothstep(0.85, 1.0, p_reach);
  float tipA;
  float tipB;
  float dA = crkFamily(r, s, N, 0.0, F, W, rmax, px, tipA);
  float dB = crkFamily(r, s + 0.37, N, 1.0, F, W, rmax, px, tipB);
  float dRad = min(dA, dB);
  float tip = (dA < dB ? tipA : tipB) * (1.0 - done);

  // Ring cracks: crooked, broken arcs that appear as the front passes their radius.
  float dRing = 1.0;
  float RR = 0.86 * min(H.x, H.y);
  for (int k = 1; k <= 4; k++) {
    float on = step(float(k), p_rings + 0.01);
    float Rk = float(k) / (floor(p_rings + 0.5) + 1.0) * RR;
    float n1 = crkNoise(t * 12.0 + fract(PLAY) * 5.0, 12.0, float(k) * 3.7 + fract(PLAY) * 9.0);
    float rr = Rk * (1.0 + 0.16 * p_jag * (n1 - 0.5) * 2.0);
    float gate = crkNoise(t * 6.0 + fract(PLAY) * 7.0, 6.0, float(k) * 5.3 + 1.0);
    float reveal = smoothstep(Rk - 0.02, Rk + 0.08, F);
    float wr = max(W * 0.55, 1.5 * px) * reveal * smoothstep(0.1, 0.3, gate);
    float dk = abs(r - rr) - 0.5 * wr;
    if (wr < 0.5 * px) dk = 1.0;
    dRing = min(dRing, mix(1.0, dk, on));
  }

  vec2 b = abs(q) - H;
  float dbox = length(max(b, 0.0)) + min(max(b.x, b.y), 0.0);
  float d = min(dRad, dRing);
  d = max(d, dbox);
  float hot = clamp(max(tip, p_heat), 0.0, 1.0);
  vec3 col = dRing < dRad ? mix(c2, c0, hot) : mix(c1, c0, hot);
  // Soft styles would blur a hairline into a smear, so they get a crisp one with a faint halo.
  float cov = (EDGE > 0.2 && PIXEL <= 0.0) ? 1.0 - smoothstep(-px, px, d) : fill(d);
  float a = max(cov, EDGE * 0.22 * halo(max(d, 0.0), 0.035));
  a *= step(dbox, 0.02);
  return vec4(col, a);
}`,
});

/** A pane of glass: a frame, a faint tint in soft styles and two diagonal glints that slide across it. */
export const glassPane = defineShape({
  name: 'destruction-destruction-glass-pane',
  about:
    'A window pane seen face on: c0 the frame and tint, c1 the glints. The frame sits 0.92 of the quad in from its ' +
    'edge. A flat style draws only the frame and the glints, since it has no see-through paint.',
  params: {
    /** Full width of the frame, in half-heights. */
    frame: 0.07,
    /** Strength of the tint in soft styles, 0..1. */
    tint: 0.3,
    /** Width of the two glints, in half-heights; 0 for none. */
    glint: 0.07,
    /** Where the glints are, 0..1 across the pane. */
    slide: 0.5,
  },
  thin: 'frame',
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = uv * vec2(ASPECT, 1.0);
  vec2 H = vec2(0.92 * ASPECT, 0.92);
  vec2 b = abs(q) - H;
  float dbox = length(max(b, 0.0)) + min(max(b.x, b.y), 0.0);
  float dFrame = abs(dbox + 0.5 * p_frame) - 0.5 * p_frame;
  float frameA = fill(dFrame);
  float tintA = EDGE * p_tint * fill(dbox);
  vec2 n = normalize(vec2(1.0, 0.8));
  float along = dot(q, n) - mix(-1.3, 1.3, p_slide) * 0.8;
  float g1 = abs(along) - 0.5 * p_glint;
  float g2 = abs(along - 0.17) - 0.5 * p_glint * 0.4;
  float glintA = max(fill(g1), fill(g2)) * fill(dbox + 0.5 * p_frame + 0.02) * step(0.004, p_glint);
  vec3 col = mix(c0, c1, glintA);
  float a = max(max(frameA, tintA), glintA * 0.8);
  return vec4(col, a);
}`,
});
