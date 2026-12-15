// An oil pool seen from above: a shallow dish, and tinted blobs that swell from nothing, press against each other
// into rounded islands with a flat seam where they meet, drift a little, and sink away again.
//
// Every blob has its own life, a whole number of lives per layer period, and everything animated reads U (layer time
// 0..1), never T or SEED, so a looping layer shows no jump at its seam. Per-play variety comes in as `phase`.
//
// One shape, three modes: 0 draws the islands, 1 only the lamp's light on them (spot, lit rim and seam glints) and 2 the
// dish with its water tint and glass rim. All three compute the same blobs, so they stay together.
import { defineShape } from '../core/define.ts';

export const oilPool = defineShape({
  name: 'oil-pool',
  about:
    'An oil pool from above. Mode 0 the islands (c0, c1, c2 are the three tints the blobs take), mode 1 the lamp light ' +
    'on them (c0), mode 2 the dish (c0 water, c1 rim, c2 lamp glint). radius is the dish as a share of the quad half-size.',
  params: {
    radius: 0.8,
    /** Blobs alive at most, 1..8. Rounded. */
    count: 6,
    /** Size of the blobs, 1 is the usual. */
    size: 1,
    /** How far a blob drifts over its life, in dish radii. */
    drift: 0.5,
    /** Lives each blob has per layer period. Rounded. */
    cycles: 1,
    /** Constant per-play number that moves every blob. */
    phase: 0,
    /** 0 islands, 1 lamp light, 2 dish. */
    mode: 0,
    /** Scales every blob; the close takes it to 0 so the blobs drain away. */
    swell: 1,
    /** Strength of the colour bands inside a blob, 0 is one flat tint. */
    film: 1,
    /** Strength and size of the lamp's highlights, 0 for none. */
    sheen: 1,
    /** Direction the lamp is, in radians. */
    lamp: 0.8,
    /** How much the lamp shades a blob's dome. */
    shade: 1,
    /** 1 draws with no see-through paint, for themes that have none. */
    solid: 0,
    /** 1 holds every blob still at the middle of its life, for reduced motion. */
    still: 0,
    /** Width of the seam where two islands press together, in quad half-size units. */
    seam: 0.025,
    /** Thickness of the dish's glass rim, in quad half-size units. */
    rim: 0.04,
  },
  glsl: `
float oilH(float a, float b) { return fract(sin(a * 12.9898 + b * 78.233 + 0.5) * 43758.5453); }
float oilOff(float i) { return oilH(i + 1.0, 3.0 + p_phase * 5.0); }
// The blob's life number inside this period, so its place changes with every life but repeats every period.
float oilLife(float i) {
  float nc = max(1.0, floor(p_cycles + 0.5));
  float k = floor(U * nc + oilOff(i));
  return mix(mod(k, nc), 0.0, step(0.5, p_still));
}
// x, y: centre in dish radii, z: radius in dish radii (0 when it has sunk away), w: share through its life.
vec4 oilBlob(float i) {
  const float TURN = 6.2831853;
  float nc = max(1.0, floor(p_cycles + 0.5));
  float ph = p_phase * 5.0;
  float c = U * nc + oilOff(i);
  float f = mix(c - floor(c), 0.5, step(0.5, p_still));
  float kk = oilLife(i);
  float a1 = oilH(i + 11.0, kk + 5.0 + ph);
  float a2 = oilH(i + 23.0, kk + 9.0 + ph);
  float a3 = oilH(i + 37.0, kk + 2.0 + ph);
  float a4 = oilH(i + 53.0, kk + 7.0 + ph);
  float rad = p_size * (0.22 + 0.16 * a3);
  float life = smoothstep(0.0, 0.26, f) * (1.0 - smoothstep(0.78, 1.0, f));
  float ang = TURN * a1;
  float da = TURN * a4;
  vec2 pos = sqrt(a2) * 0.62 * vec2(cos(ang), sin(ang)) + vec2(cos(da), sin(da)) * p_drift * 0.4 * (f - 0.5);
  return vec4(pos, rad * life * p_swell, f);
}
float oilPick(float i) {
  float ph = p_phase * 5.0;
  return hash21(vec2(i + 71.0, oilLife(i) + 13.0 + ph));
}
vec4 shape(vec2 uv) {
  const float TURN = 6.2831853;
  float S = clamp(p_solid, 0.0, 1.0);
  float R = p_radius;
  vec2 q = uv / R;
  float lq = length(q);
  float dDish = (lq - 1.0) * R;
  float mode = floor(p_mode + 0.5);
  vec2 Ld = vec2(cos(p_lamp), sin(p_lamp));

  if (mode > 1.5) {
    // The dish: a faint water tint on soft themes, and a glass rim with the lamp's glint on the side facing it.
    float body = fill(dDish);
    float water = (1.0 - S) * EDGE * (0.12 + 0.2 * (1.0 - lq * lq)) * body;
    float rw = p_rim;
    float dRim = abs(dDish + rw * 0.5) - rw * 0.5;
    float rimA = max(fill(dRim), EDGE * 0.45 * halo(max(dRim, 0.0), 0.08));
    float lit = pow(max(0.0, dot(q / max(lq, 1e-3), Ld)), 5.0);
    vec3 rimC = mix(c1, c2, clamp(lit, 0.0, 1.0));
    float a = max(water, rimA);
    vec3 col = mix(c0, rimC, rimA / max(a, 1e-4));
    float inkD = dRim * max(1.0, 0.12 / max(rw, 1e-4));
    return vec4(inked(col, inkD), a);
  }

  // The island each point belongs to is the blob with the smallest power distance, so two blobs that overlap meet on
  // a straight seam, as pressed drops do, and the bigger one holds more ground.
  float bestP = 1e5;
  vec4 bw = vec4(0.0);
  float wi = 0.0;
  float dmin = 1e5;
  for (int n = 0; n < 8; n++) {
    float i = float(n);
    vec4 b = oilBlob(i);
    float on = step(i + 0.5, p_count) * step(0.002, b.z);
    vec2 dq = q - b.xy;
    float P = mix(1e5, dot(dq, dq) - b.z * b.z, on);
    dmin = min(dmin, mix(1e5, length(dq) - b.z, on));
    float better = step(P, bestP);
    bestP = mix(bestP, P, better);
    bw = mix(bw, b, better);
    wi = mix(wi, i, better);
  }
  float inside = step(bestP, 0.0);
  float seam = 1e5;
  for (int n = 0; n < 8; n++) {
    float i = float(n);
    vec4 b = oilBlob(i);
    float on = step(i + 0.5, p_count) * step(0.002, b.z);
    vec2 dq = q - b.xy;
    float P = dot(dq, dq) - b.z * b.z;
    float sj = (P - bestP) / (2.0 * max(length(b.xy - bw.xy), 1e-3));
    float skip = max(step(abs(i - wi), 0.5), 1.0 - on);
    seam = min(seam, mix(sj, 1e5, skip));
  }
  float dW = length(q - bw.xy) - bw.z;
  float dOut = mix(dmin, dW, inside) * R;
  float dd = max(dOut, dDish);
  float cov = fill(dd);
  float seamUV = seam * R * inside;
  float sw = p_seam;

  vec2 n = (q - bw.xy) / max(bw.z, 1e-3);
  float r2 = min(dot(n, n), 1.0);
  float z = sqrt(1.0 - r2);

  if (mode > 0.5) {
    // The lamp's light: a spot high on the side it is on, a lit crescent on that rim, and a glint beside each seam.
    float k = sqrt(max(p_sheen, 0.0));
    float rU = bw.z * R;
    float dSpot = (length(n - Ld * 0.42) - 0.11 * k) * rU;
    float spot = fillw(dSpot, 0.05) * 0.95 + (1.0 - S) * EDGE * 0.35 * halo(max(dSpot, 0.0), 0.05);
    float dCres = max(dW * R, (0.9 - length(n + Ld * 0.12)) * rU);
    float cres = fillw(dCres, 0.08) * 0.75;
    float glint = stroke(seamUV - sw * 1.7, sw * 0.4) * step(seamUV, 1e3) * 0.85;
    float a = clamp(spot + cres + glint, 0.0, 1.0) * cov * inside * step(0.02, p_sheen);
    return vec4(c0, a);
  }

  float pick = oilPick(wi);
  vec3 base = pick < 0.3333 ? c0 : (pick < 0.6667 ? c1 : c2);
  vec3 nxt = pick < 0.3333 ? c1 : (pick < 0.6667 ? c2 : c0);
  // Colour bands like a thin film of oil: rings from the middle out to the edge, from one tint to the next.
  float t = sqrt(r2) * p_film * 1.6 + wi * 0.37;
  float band = smoothstep(0.5 - mix(0.2, 0.05, S), 0.5 + mix(0.2, 0.05, S), 0.5 + 0.5 * sin(t * TURN));
  vec3 col = mix(base, nxt, band * 0.7 * clamp(p_film, 0.0, 1.0));
  // The lamp shades each blob as a dome: bright toward it, deeper away.
  vec3 N = vec3(n * 0.9, z);
  vec3 L = normalize(vec3(Ld * 0.6, 0.8));
  float diff = max(dot(N, L), 0.0);
  float shading = mix(1.0, 0.74 + 0.42 * diff, clamp(p_shade, 0.0, 2.0) * mix(1.0, 0.6, S));
  col = clamp(col * shading, 0.0, 1.0);
  // Where two islands press together the seam is a dark line.
  float line = (1.0 - smoothstep(sw * 0.4, sw, seamUV)) * inside;
  col = mix(col, col * 0.4, line);
  return vec4(inked(col, dd), cov * mix(0.9, 1.0, S));
}`,
});
