// Shapes for a glass display case seen at an angle: its bevelled frame, the glints that run round the bevel, and the
// sheen that slides across the glass. All three share one description of the case (half-width, half-height, bevel,
// pane angle) so they line up, and every animated term repeats a whole number of times per layer period (they read U,
// never T or SEED), so a looping layer has no seam.
import { defineShape } from '../core/define.ts';

/**
 * The geometry the three shapes share, as GLSL. The pane is turned about its vertical axis by p_angle and drawn in a
 * mild perspective: the near side is a little taller than the far one. `mCase` takes a point of the quad into the flat
 * plane of the pane (x along the width, y up), `mScreen` goes back, and `mScale` turns a distance in the pane into a
 * distance in the quad, near enough for fill() and stroke().
 */
const CASE = `
const float M_TURN = 6.2831853;
vec2 mCase(vec2 uv) {
  float s = sin(p_angle);
  float c = cos(p_angle);
  float X = uv.x / max(c - 0.3 * s * uv.x, 0.25);
  return vec2(X, uv.y * (1.0 + 0.3 * s * X));
}
vec2 mScreen(vec2 Q) {
  float k = 1.0 + 0.3 * sin(p_angle) * Q.x;
  return vec2(Q.x * cos(p_angle) / k, Q.y / k);
}
float mScale(vec2 Q) {
  float k = 1.0 + 0.3 * sin(p_angle) * Q.x;
  return 0.5 * (cos(p_angle) / (k * k) + 1.0 / k);
}
float mBox(vec2 q, vec2 h, float r) {
  vec2 e = abs(q) - h + r;
  return length(max(e, 0.0)) + min(max(e.x, e.y), 0.0) - r;
}
// How far round the rectangle h (its middle line) the nearest point to Q is, clockwise from the top-left corner, 0..1.
float mPerim(vec2 Q, vec2 h) {
  vec2 e = abs(Q) - h;
  float s;
  if (e.x > e.y) {
    float y = clamp(Q.y, -h.y, h.y);
    s = Q.x > 0.0 ? 2.0 * h.x + (h.y - y) : 4.0 * h.x + 2.0 * h.y + (y + h.y);
  } else {
    float x = clamp(Q.x, -h.x, h.x);
    s = Q.y > 0.0 ? (x + h.x) : 2.0 * h.x + 2.0 * h.y + (h.x - x);
  }
  return s / (4.0 * (h.x + h.y));
}
// The point t of the way round the rectangle h, clockwise from the top-left corner.
vec2 mPoint(float t, vec2 h) {
  float s = fract(t) * 4.0 * (h.x + h.y);
  if (s < 2.0 * h.x) return vec2(-h.x + s, h.y);
  s -= 2.0 * h.x;
  if (s < 2.0 * h.y) return vec2(h.x, h.y - s);
  s -= 2.0 * h.y;
  if (s < 2.0 * h.x) return vec2(h.x - s, -h.y);
  s -= 2.0 * h.x;
  return vec2(-h.x, -h.y + s);
}
// Coverage of a region from its signed distance (negative inside) with an edge about a pixel wide whatever the theme's
// softness: for thin bands, where fill()'s soft edge would smear the whole band away.
float mCrisp(float d) {
  if (PIXEL > 0.0) return step(d, 0.0);
  float aa = max(fwidth(d) * 0.75, 0.0005);
  return 1.0 - smoothstep(-aa, aa, d);
}
// A four-pointed sparkle with concave sides, arm length r: negative inside. Bright centre, thin arms.
float mStar(vec2 d, float r) {
  float q = sqrt(r);
  return (sqrt(abs(d.x) + 1e-5) + sqrt(abs(d.y) + 1e-5) - q) * q * 0.6;
}
`;

/** The case: a bevelled glass frame with its mitred corners, the pane's back edge showing its thickness, a faint tint. */
export const museumCase = defineShape({
  name: 'museum-case',
  about:
    'A glass display case seen at an angle: c0 the lit bevel, c1 the hot edge line and corner mitres, c2 the shaded ' +
    'bevel, back edge and inner line. halfW, halfH and bevel are fractions of the quad half-size; reveal draws the ' +
    'frame on round the pane clockwise from the top-left corner (1 is all of it).',
  params: {
    halfW: 0.8,
    halfH: 0.5,
    bevel: 0.06,
    /** Turn of the pane about its vertical axis, radians. */
    angle: 0.45,
    /** How far the back face of the glass sits behind the front, as a fraction of the quad. */
    depth: 0.05,
    reveal: 1,
    /** Strength of the faint glass tint (soft themes only). */
    tint: 1,
    /** 1 draws everything opaque, for themes with no see-through paint. */
    solid: 0,
    /** 1 is the case's own colours; toward 0 every colour turns to c1, a white-hot flash. */
    tone: 1,
  },
  thin: 'bevel',
  glsl: `${CASE}
// Straight-alpha "top over under".
vec4 mOver(vec4 top, vec4 under) {
  float a = top.a + under.a * (1.0 - top.a);
  return vec4((top.rgb * top.a + under.rgb * under.a * (1.0 - top.a)) / max(a, 1e-4), a);
}
float mSeg(vec2 p, vec2 a, vec2 b) {
  vec2 pa = p - a;
  vec2 ba = b - a;
  float h = clamp(dot(pa, ba) / max(dot(ba, ba), 1e-6), 0.0, 1.0);
  return length(pa - ba * h);
}
vec4 shape(vec2 uv) {
  float S = clamp(p_solid, 0.0, 1.0);
  vec2 Q = mCase(uv);
  float sc = mScale(Q);
  vec2 H = vec2(p_halfW, p_halfH);
  float bev = p_bevel;
  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));
  float dc = mBox(Q, H, 0.03);                      // pane units, negative inside
  float vis = p_reveal >= 0.999 ? 1.0 : step(mPerim(Q, H - 0.5 * bev), p_reveal) * step(0.002, p_reveal);
  float on = step(0.75 * px, bev * sc);              // a bevel thinner than a pixel is not drawn

  // The bevel: a band just inside the edge, each side lit differently, so the corners show their mitres.
  vec2 e = abs(Q) - H;
  bool vertical = e.x > e.y;
  float lit = vertical ? (Q.x < 0.0 ? 0.62 : 0.2) : (Q.y > 0.0 ? 1.0 : 0.05);
  float band = mCrisp(dc * sc) * (1.0 - mCrisp((dc + bev) * sc)) * vis * on;
  vec3 facet = mix(c2, c0, lit);
  facet = mix(facet, c1, 0.35 * lit * lit);
  float bandA = band * mix(0.5 + 0.35 * lit, 1.0, S);
  vec4 col = vec4(facet, bandA);

  // Faint tint of the glass, brighter toward the top, and a pale reflection of the skylight along the top edge.
  float body = mCrisp((dc + bev) * sc);
  float tintA = (1.0 - S) * body * p_tint * p_reveal * (0.04 + 0.05 * clamp(Q.y / p_halfH * 0.5 + 0.5, 0.0, 1.0));
  col = mOver(vec4(c0, tintA), col);

  // The back face of the glass, seen through it: its outline, shifted by the thickness, and the four edges that join it
  // to the front. Fainter than the front edge. Drawn on soft themes as a hairline, on flat ones as a clear thin line.
  float s = sin(p_angle);
  vec2 off = vec2(p_depth * s, -0.3 * p_depth);
  float dB = mBox(Q - off, H, 0.03);
  float lw = max(0.006, 0.75 * PIXEL / max(sc, 0.2));
  float backA = stroke(dB * sc, lw * sc) * 0.55;
  vec2 cs = H * vec2(1.0, 1.0);
  float dj = min(min(mSeg(Q, vec2(-cs.x, cs.y), vec2(-cs.x, cs.y) + off), mSeg(Q, vec2(cs.x, cs.y), vec2(cs.x, cs.y) + off)),
                 min(mSeg(Q, vec2(-cs.x, -cs.y), vec2(-cs.x, -cs.y) + off), mSeg(Q, vec2(cs.x, -cs.y), vec2(cs.x, -cs.y) + off)));
  backA = max(backA, stroke(dj * sc, lw * sc) * 0.45);
  backA *= vis * step(0.75 * px, length(off) * sc);
  backA = mix(backA, step(0.1, backA), S);
  col = mOver(vec4(c2, backA), col);

  // The hot line on the outer edge of the bevel, the mitres at the corners and the shaded line where the bevel ends.
  float hotW = max(bev * 0.22, 0.75 * PIXEL / max(sc, 0.2));
  float hot = stroke((dc + hotW * 0.5) * sc, hotW * sc) * vis * on;
  float mitre = stroke((e.x - e.y) * 0.7071 * sc, hotW * 0.6 * sc) * step(-bev, e.x) * step(-bev, e.y) * band;
  float inner = stroke((dc + bev - hotW * 0.4) * sc, hotW * 0.7 * sc) * vis * on * 0.9;
  col = mOver(vec4(c2, inner), col);
  col = mOver(vec4(c1, max(hot, mitre * (0.15 + 0.7 * lit))), col);
  // A soft light round the outer edge on glowing themes.
  float glo = (1.0 - S) * EDGE * 0.5 * halo(max(dc * sc, 0.0), bev * 2.0 + 0.03) * (1.0 - mCrisp(dc * sc)) * p_reveal * on * p_tone;
  col = mOver(vec4(c1, glo * 0.6), col);

  float inkD = dc * sc * max(1.0, 0.1 / max(bev * sc, 1e-4));
  return vec4(inked(mix(c1, col.rgb, clamp(p_tone, 0.0, 1.0)), inkD), col.a);
}`,
});

/** Glints that run round the bevel: a bright sparkle at the head of a streak that tapers away behind it. */
export const museumGlints = defineShape({
  name: 'museum-glints',
  about:
    'Up to eight glints running clockwise round the bevel of the case: c0 the streak, c1 the hot sparkle at its head, ' +
    'c2 unused. The streak thins and fades behind the head. n of total glints are drawn here, starting at number base, ' +
    'so two layers can carry up to sixteen.',
  params: {
    halfW: 0.8,
    halfH: 0.5,
    bevel: 0.06,
    angle: 0.45,
    /** Glints drawn by this layer (rounded, 0 to 8). */
    n: 5,
    /** Number of the first glint this layer draws, and how many there are in all (they are spread evenly). */
    base: 0,
    total: 5,
    /** Times each glint goes round the case per period; rounded so the loop is seamless. */
    laps: 1,
    /** Added to where the glints are, as a fraction of the way round: lets a layer lead the head by hand. */
    offs: 0,
    /** Length of the streak, as a fraction of the way round. */
    tail: 0.18,
    /** Arm length of the sparkle, as a fraction of the quad half-size. */
    size: 0.11,
    /** Multiplies the size of everything here; 0 draws nothing. */
    gain: 1,
    /** 1 when the glints run clockwise, -1 counter-clockwise: the streak trails behind the head either way. */
    dir: 1,
    solid: 0,
  },
  thin: 'size',
  glsl: `${CASE}
vec4 shape(vec2 uv) {
  float S = clamp(p_solid, 0.0, 1.0);
  vec2 Q = mCase(uv);
  float sc = mScale(Q);
  vec2 H = vec2(p_halfW, p_halfH);
  vec2 h = H - 0.5 * p_bevel;                        // the middle line of the bevel
  float dc = mBox(Q, h, 0.02);
  float tp = mPerim(Q, h);
  float tl = max(p_tail, 0.02);
  float count = floor(p_n + 0.5);
  float live = step(0.01, p_gain);
  float cover = 0.0;
  float starCov = 0.0;
  float starD = 1.0;
  float glo = 0.0;
  vec3 acc = vec3(0.0);
  float accW = 0.0;
  for (int i = 0; i < 8; i++) {
    float onI = step(float(i) + 0.5, count);
    float idx = p_base + float(i);
    float t = fract(p_offs + floor(p_laps + 0.5) * U + idx / max(p_total, 1.0));
    float pulse = 0.5 + 0.5 * cos(M_TURN * (2.0 * U + idx * 0.37));
    // The streak: the band along the bevel that lies behind the head.
    float delta = p_dir >= 0.0 ? fract(t - tp) : fract(tp - t);
    float inTail = step(delta, tl) * onI;
    float taper = clamp(1.0 - delta / tl, 0.0, 1.0);
    float w = 0.5 * p_bevel * mix(0.35 + 0.65 * taper, taper, S) * p_gain;
    float a = mCrisp((abs(dc) - w) * sc) * mix(taper * taper, 1.0, S) * inTail;
    acc += mix(c0, c1, taper * taper * taper) * a;
    accW += a;
    cover = max(cover, a);
    // The sparkle at the head, breathing.
    vec2 P = mScreen(mPoint(t, h));
    float r = p_size * (0.55 + 0.45 * pulse) * p_gain;
    float onS = step(0.004, r) * onI;
    vec2 d = uv - P;
    float sd = mStar(d, max(r, 0.004));
    starD = mix(starD, min(starD, sd), onS);
    starCov = max(starCov, fillw(sd, 0.08) * onS);
    glo = max(glo, EDGE * 0.6 * halo(length(d), max(r, 0.004) * 0.7) * (0.6 + 0.4 * pulse) * onS);
  }
  vec3 streak = accW > 1e-4 ? acc / accW : c0;
  vec3 rgb = mix(streak, inked(c1, starD), starCov);
  float a = max(max(cover, starCov), glo * 0.7) * live;
  return vec4(rgb, a);
}`,
});

/** The sheen: a diagonal band of reflected light that slides across the glass, with sparkles riding on it. */
export const museumSheen = defineShape({
  name: 'museum-sheen',
  about:
    'Reflected light sliding across the glass of the case over what is inside: c0 the broad glare, c1 the narrow ' +
    'streak and the sparkles on it. passes slides cross the glass per period (rounded); a pass starts and ends beyond ' +
    'the frame, so the loop has no seam.',
  params: {
    halfW: 0.8,
    halfH: 0.5,
    bevel: 0.06,
    angle: 0.45,
    /** Slides across the glass per period (rounded); 0 draws nothing. */
    passes: 1,
    /** Width of the glare, as a fraction of the quad half-size. */
    width: 0.12,
    /** Brightness of the glare. */
    strength: 1,
    /** Size of the sparkles on the band, as a fraction of the quad half-size; 0 for none. */
    glitter: 0.09,
    /** Where in the period the first pass starts, as a fraction of a pass. Constant per play. */
    phase: 0,
    gain: 1,
    solid: 0,
  },
  thin: 'width',
  glsl: `${CASE}
vec4 shape(vec2 uv) {
  float S = clamp(p_solid, 0.0, 1.0);
  float passes = floor(p_passes + 0.5);
  if (passes < 0.5 || p_gain < 0.01) return vec4(c0, 0.0);
  vec2 Q = mCase(uv);
  float sc = mScale(Q);
  vec2 hh = max(vec2(p_halfW, p_halfH) - p_bevel, vec2(0.02));
  float din = mBox(Q, hh, 0.02);
  float inside = mCrisp(din * sc);
  float wq = p_width * p_gain;
  float along = Q.x + 0.5 * Q.y;
  float range = hh.x + 0.5 * hh.y + 3.0 * wq;
  float at = mix(-range, range, fract(U * passes + p_phase));
  float dd = (along - at) * 0.8944 * sc;
  // Soft themes: a broad faint glare with a narrow bright streak beside it. Flat themes: two crisp opaque stripes.
  float minW = 0.75 * PIXEL;
  float softA = p_strength * (0.3 * halo(abs(dd), wq) + 0.55 * fill(abs(dd - wq * 0.9) - wq * 0.13));
  float wide = fill(abs(dd) - max(wq * 0.2, minW + 0.004));
  float narrow = fill(abs(dd - wq * 0.62) - max(wq * 0.09, minW));
  float flatA = max(wide, narrow);
  float a = mix(softA, flatA, S) * inside;
  vec3 col = mix(c0, c1, mix(clamp(fill(abs(dd - wq * 0.9) - wq * 0.13) * 1.2, 0.0, 1.0), narrow, S));
  // Sparkles riding the band, three of them, over the glass only.
  float starCov = 0.0;
  float starD = 1.0;
  float glo = 0.0;
  for (int j = 0; j < 3; j++) {
    float fj = float(j);
    float Y = hh.y * (fj - 1.0) * 0.62;
    vec2 C = vec2(at - 0.5 * Y, Y);
    float keep = 1.0 - smoothstep(-0.08, 0.0, mBox(C, hh, 0.0));
    float r = p_glitter * p_gain * (j == 1 ? 1.0 : 0.62 - 0.1 * fj) * keep;
    float onS = step(0.004, r);
    vec2 d = uv - mScreen(C);
    float sd = mStar(d, max(r, 0.004));
    starD = mix(starD, min(starD, sd), onS);
    starCov = max(starCov, fillw(sd, 0.08) * onS);
    glo = max(glo, EDGE * 0.6 * halo(length(d), max(r, 0.004) * 0.7) * onS);
  }
  vec3 rgb = mix(col, inked(c1, starD), starCov);
  return vec4(rgb, max(max(a, starCov), glo * 0.7));
}`,
});
