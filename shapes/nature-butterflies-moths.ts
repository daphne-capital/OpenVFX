// A butterfly's wings seen from above, drawn as rows of overlapping scales. Each row of scales lies over the
// next, so every scale shows a rounded free edge, a shadow under the row above and fine ridges along its length. A
// narrow band of light rolls out along the rows, one row after the next, tilting each scale as it passes.
//
// Every animated term reads U (layer time 0..1) and repeats a whole number of times per layer period. It never
// reads T or SEED, so a looping layer shows no jump at the seam. Per-play variety comes in as the `seed` parameter.
import { defineShape } from '../core/define.ts';

export const natureWing = defineShape({
  name: 'nature-butterflies-moths',
  about:
    'A pair of butterfly wings made of overlapping scales: c0 the scale colour, c1 the band of light that rolls ' +
    'over the rows, c2 the colour scales drift toward and the dark border. mode 1 draws only the lit scales.',
  params: {
    /** How far the wings are spread: 1 flat open, toward 0 folded up edge on. */
    unfold: 1,
    /** Rows of scales from the wing root to its tip. Rounded to a whole number. */
    rows: 7,
    /** How far each scale tilts into the light as the band passes, 0..2. */
    tilt: 1,
    /** How far scale colours drift from c0 toward c2, 0..1.5. */
    spread: 0.8,
    /** Depth of the shadow under each row and of the ridges along each scale, 0..2. */
    ridge: 1,
    /** Passes of the band of light per period. Rounded to a whole number. */
    rolls: 1,
    /** Size of the hindwing, 1 is the usual. */
    hind: 1,
    /** Ridges along each scale. */
    stria: 3,
    /** 0 draws the scales, 1 only the scales the band has lit, in c1. */
    mode: 0,
    /** Per-play number that makes each scale's own colour different. */
    seed: 0,
  },
  glsl: `
float wingEll(vec2 p, vec2 c, vec2 r, float a) {
  vec2 q = rot2(a) * (p - c);
  float k0 = length(q / r);
  float k1 = length(q / (r * r));
  return k0 * (k0 - 1.0) / max(k1, 1e-4);
}
float wingSmin(float a, float b, float k) {
  float h = clamp(0.5 + 0.5 * (b - a) / k, 0.0, 1.0);
  return mix(b, a, h) - k * h * (1.0 - h);
}
vec4 shape(vec2 uv) {
  const float OV = 0.55;
  float fold = clamp(p_unfold, 0.05, 1.2);
  vec2 w = vec2(abs(uv.x) / fold, uv.y);
  float fore = wingEll(w, vec2(0.46, 0.27), vec2(0.50, 0.31), 0.50);
  float hind = wingEll(w, vec2(0.34, -0.32), vec2(0.31 * p_hind, 0.26 * p_hind), -0.30);
  float d = wingSmin(fore, hind, 0.09) * mix(1.0, fold, 0.55);

  // Rows of scales fan out from the wing root; each row is one row of scales, and a scale is a little wider than a row.
  float rows = max(3.0, floor(p_rows + 0.5));
  float nRows = rows * 1.05;
  vec2 v = w - vec2(0.03, -0.02);
  float rowF = length(v) * rows / 0.95;
  float an = atan(v.y, v.x);
  float ri = floor(rowF);
  float t = rowF - ri;
  float cO = an * (ri + 0.5) * 0.9 + 0.5 * mod(ri, 2.0);
  float rp = max(ri - 1.0, 0.0);
  float cP = an * (rp + 0.5) * 0.9 + 0.5 * mod(rp, 2.0);
  float xO = fract(cO) - 0.5;
  float xP = fract(cP) - 0.5;
  // The row above reaches over this one in a rounded tip.
  float tipP = OV * sqrt(max(0.0, 1.0 - 4.0 * xP * xP));
  float usePrev = step(t, tipP) * step(0.5, ri);
  float x = mix(xO, xP, usePrev);
  float y = mix(t, t + 1.0, usePrev);
  float ro = ri - usePrev;
  float idc = floor(mix(cO, cP, usePrev));
  float edgeD = usePrev * (tipP - t);
  float under = (1.0 - usePrev) * step(0.5, ri) * (1.0 - smoothstep(0.0, 0.3, t - tipP));
  float len = 1.0 + OV * sqrt(max(0.0, 1.0 - 4.0 * x * x));
  float yN = clamp(y / len, 0.0, 1.0);
  float h1 = hash21(vec2(idc, ro) * 0.37 + 3.7 + p_seed * 5.1);

  // The band: row by row, a little earlier or later for each scale. Wide ahead of it a scale only begins to tilt.
  float rolls = max(1.0, floor(p_rolls + 0.5));
  float pos = mix(-4.0, nRows + 4.0, fract(U * rolls));
  float away = abs(ro + 0.5 + (h1 - 0.5) * 0.7 - pos);
  float bw = 0.75 + 0.55 * p_tilt;
  float lit = smoothstep(0.0, 1.0, 1.0 - away / bw);
  float broad = smoothstep(0.0, 1.0, 1.0 - away / (bw * 3.2));

  // Scale colour drifts from c0 toward c2 along the rows and from scale to scale.
  float hs = clamp(p_spread * (0.3 * clamp(ro / nRows, 0.0, 1.0) + 0.7 * h1), 0.0, 1.0);
  vec3 base = mix(c0, c2, hs);
  float R = clamp(p_ridge, 0.0, 2.0);
  float str = 0.5 + 0.5 * cos(x * 6.2831853 * p_stria);
  float shade = 0.84 + 0.22 * smoothstep(0.1, 1.0, yN) - 0.2 * abs(x);
  shade *= 1.0 - 0.34 * R * under;
  shade *= 1.0 - 0.07 * R * (1.0 - str) * (1.0 - usePrev * 0.3);
  shade *= 1.0 + 0.3 * p_tilt * broad * smoothstep(0.2, 1.0, yN);

  // Dark border along the wing's edge.
  float border = 1.0 - smoothstep(0.028, 0.065, -d);
  vec3 col = base * shade;
  col = mix(col, c1, clamp(0.5 * lit * usePrev * (1.0 - smoothstep(0.0, 0.1, edgeD)) * p_tilt * (1.0 - p_mode), 0.0, 1.0));
  col = mix(col, c2 * 0.5, border * 0.85);

  float cover = max(fill(d), EDGE * 0.3 * halo(max(d, 0.0), 0.1));
  if (p_mode > 0.5) {
    vec3 sc = mix(c1, c2, 0.28 * hs) * (0.85 + 0.3 * shade);
    float m = lit * (0.4 + 0.6 * smoothstep(0.3, 1.0, yN)) * (1.0 - border);
    m = mix(step(0.2, m), smoothstep(0.08, 0.5, m), EDGE);
    return vec4(sc, fill(d) * m);
  }
  col = mix(col, c1, smoothstep(0.0, 0.05, d));
  return vec4(inked(col, d), cover);
}`,
});
