// Sculpted multi-tongue ignition flame envelope: a unified wrapping flame belly at the base
// crowned by layered curving flame tongues that sweep upward and inward as they flare tall,
// then separate into small low flickering teardrop flames as settle rises.
// Three colour zones: c1 outer flame mantle & tips, c0 main flame body, c2 hot inner flame heart.
import { defineShape } from '../core/define.ts';

export const igniteFlames = defineShape({
  name: 'ignite-flames',
  about:
    'Sculpted wrapping flames sweeping up from the base of the quad: c1 outer flame mantle and tips, ' +
    'c0 main body and c2 incandescent inner heart. Animate rise upward to flare, then lower with settle.',
  params: {
    /** How high the flames reach, 0..1 of the quad height. 0 draws nothing. */
    rise: 0.85,
    /** Horizontal spread of the wrapping flame cluster, 0.3..1.0. */
    width: 0.8,
    /** Number of licking flame tongues (3..7, rounded to a whole number). */
    tongues: 5,
    /** Strength of the upward-whipping sway and jagged silhouette noise. */
    flicker: 1,
    /** 0 during the cohesive wrap-up flare; 1 as it settles into smaller separate base flames. */
    settle: 0,
    /** Speed of the upward flame scroll over U; keep low for reduced motion. */
    flow: 1,
    /** Soft outer bloom on glowing themes; 0 on flat themes. */
    bloom: 1,
  },
  glsl: `
float igSmin(float a, float b, float k) {
  float h = clamp(0.5 + 0.5 * (b - a) / max(k, 0.001), 0.0, 1.0);
  return mix(b, a, h) - k * h * (1.0 - h);
}

vec4 shape(vec2 uv) {
  float rise = clamp(p_rise, 0.0, 1.0);
  float visible = step(0.012, rise);
  float count = clamp(floor(p_tongues + 0.5), 3.0, 7.0);
  float base = -0.74;
  float span = 1.58 * max(rise, 0.012);
  float scroll = U * 7.6 * p_flow;
  float seedShift = fract(PLAY * 13.37) * 6.2831853;
  float settleVal = clamp(p_settle, 0.0, 1.0);
  float kSmooth = mix(0.18, 0.035, settleVal) * p_width;

  // 1. Unified wrapping flame belly at the base during the catch & tall flare; retreats as the flare settles
  //    so small separate flames dance along the bottom at the end.
  float bellyScale = (1.0 - 0.82 * settleVal) * p_width;
  float bellyH = span * 0.44 * (1.0 - 0.65 * settleVal);
  float bellyCy = base + 0.24 * bellyH + 0.06 * span;
  vec2 bq = vec2(uv.x / max(0.56 * bellyScale, 0.02), (uv.y - bellyCy) / max(0.52 * bellyH + 0.14 * rise, 0.02));
  // Teardrop pinch toward the top of the belly so it flows seamlessly into the rising spires.
  bq.x *= 1.0 + 0.32 * clamp(bq.y, 0.0, 1.5);
  float dBelly = (length(bq) - 1.0) * min(0.56 * bellyScale, 0.52 * bellyH + 0.14 * rise);
  float d = mix(dBelly, 10.0, smoothstep(0.55, 0.92, settleVal));

  // 2. Layered flame crown: hero central spire (i=0), flanking wrap tongues (i=1,2), outer curling licks
  //    (i=3,4), and high inner wildfire licks (i=5,6). No break/continue for WGSL & Windows GPU safety.
  for (int i = 0; i < 7; i++) {
    float fi = float(i);
    float pair = floor((fi + 1.0) * 0.5);
    float side = mix(1.0, -1.0, mod(fi, 2.0));
    float isCenter = 1.0 - step(0.5, fi);
    float hRand = hash21(vec2(fi + 2.3, fract(PLAY * 31.7) * 19.0));
    float pRand = hash21(vec2(fi + 8.1, fract(PLAY * 47.3) * 13.0));

    // Horizontal placement: hero center, flanking wraps, outer licks, inner crown.
    float ringPos = mix(mix(0.38, 0.66, step(1.5, pair)), 0.21, step(2.5, pair));
    float cx = (1.0 - isCenter) * side * ringPos * p_width + isCenter * (hRand - 0.5) * 0.08 * p_width;
    // Height hierarchy: tall hero center, sweeping flanks, shorter outer curling licks.
    float tierH = mix(mix(0.84, 0.62, step(1.5, pair)), 0.92, step(2.5, pair));
    float crownH = mix(tierH, 1.0, isCenter);
    crownH = mix(crownH, 0.55 + 0.45 * hRand, settleVal);
    float th = span * crownH * (0.88 + 0.2 * hRand);
    float by = base + (1.0 - isCenter) * 0.05 * pair * (1.0 - settleVal) + 0.025 * hRand;
    float baseW = mix(mix(0.28, 0.21, step(1.5, pair)), 0.22, step(2.5, pair));
    float tw = mix(baseW, 0.36, isCenter) * p_width * mix(1.0, 0.72, settleVal);

    float cy = clamp(uv.y, by, by + max(th, 0.01));
    float t = clamp((cy - by) / max(th, 0.01), 0.0, 1.0);
    float ph = seedShift + pRand * 6.2831853 + fi * 2.15;
    // Wrap outward around the lower body then curve gracefully inward into leaping tips.
    float embrace = sin(t * 3.14159265) * (1.0 - isCenter) * side * 0.16 * p_width * (1.0 - settleVal);
    float sway = sin(t * 4.6 - scroll * (0.95 + 0.25 * hRand) + ph) * tw * 0.65 * t * p_flicker;
    float hug = 1.0 - (0.58 - 0.36 * settleVal) * t * t;
    float xMid = cx * hug + embrace + sway;

    // Plump teardrop belly tapering sharply to a curved flame tip.
    float prof = (0.54 * (1.0 - t) + 0.72 * sin(t * 3.14159265)) * pow(max(1.0 - t, 0.0001), 0.62);
    float dt = length(vec2(uv.x - xMid, uv.y - cy)) - tw * prof;

    float used = step(fi, count - 0.5);
    d = igSmin(d, mix(10.0, dt, used), kSmooth);
  }

  // 3. Upward-scrolling flame turbulence carving dynamic fire notches into the silhouette.
  float yRel = clamp((uv.y - base) / max(span, 0.05), 0.0, 1.0);
  float n1 = vnoise(vec2(uv.x * 3.6 + sin(seedShift) * 1.5, uv.y * 2.6 - scroll * 0.9 + fract(PLAY * 19.1) * 9.0));
  float n2 = vnoise(vec2(uv.x * 7.2 - 1.3, uv.y * 5.0 - scroll * 1.65 + fract(PLAY * 29.3) * 11.0));
  float lick = (n1 * 0.62 + n2 * 0.38 - 0.48) * 0.17 * p_flicker * smoothstep(0.06, 0.32, yRel);
  d += lick;

  float edgeFade = 1.0 - smoothstep(0.82, 0.97, max(abs(uv.x), abs(uv.y)));
  float bodyA = fill(d) * edgeFade * visible;
  float glowA = EDGE * p_bloom * 0.68 * halo(max(d, 0.0), 0.21) * edgeFade * visible;
  float cover = max(bodyA, glowA);

  // 4. Crisp 3-tier fire shading:
  //    c1 (secondary) = bold outer flame mantle & leaping tips
  //    c0 (primary)   = blazing main flame body
  //    c2 (core)      = incandescent lower flame heart rising up the spire
  float scaleW = max(0.05, p_width * (0.38 + 0.62 * rise) * (1.0 - 0.2 * settleVal));
  float bandSoft = mix(0.006, 0.055, EDGE);
  float innerD = d + 0.115 * scaleW + 0.085 * yRel * scaleW;
  float inBody = 1.0 - smoothstep(-bandSoft, bandSoft, innerD);

  // Dedicated teardrop inner core so the hot heart reads as a clean flame inside the flame.
  float heartH = span * mix(0.58, 0.48, settleVal);
  float heartCy = clamp(uv.y, base + 0.03, base + 0.03 + max(heartH, 0.01));
  float ht = clamp((heartCy - (base + 0.03)) / max(heartH, 0.01), 0.0, 1.0);
  float heartSway = sin(ht * 4.2 - scroll * 1.1 + seedShift) * 0.08 * p_width * ht * p_flicker;
  float heartProf = (0.48 * (1.0 - ht) + 0.72 * sin(ht * 3.14159265)) * pow(max(1.0 - ht, 0.0001), 0.55);
  float heartW = 0.38 * p_width * mix(1.0, 0.55, settleVal);
  float dHeart = length(vec2(uv.x - heartSway, uv.y - heartCy)) - heartW * heartProf + lick * 0.5;
  // During settle, keep smaller hot hearts inside each dancing flame tongue too.
  float dCoreZone = mix(max(dHeart, d + 0.06 * scaleW), d + 0.18 * scaleW + 0.11 * yRel * scaleW, settleVal);
  float inCore = (1.0 - smoothstep(-bandSoft, bandSoft, dCoreZone)) * inBody;

  vec3 col = mix(c1, c0, inBody);
  col = mix(col, c2, inCore);
  float inkD = d * mix(1.0, 1.45, settleVal);
  col = inked(col, inkD);
  vec3 haloCol = mix(c1, c0, 0.62 * (1.0 - 0.5 * yRel));
  vec3 finalCol = mix(haloCol, col, clamp(bodyA / max(cover, 0.0001), 0.0, 1.0));
  return vec4(finalCol, cover);
}`,
});
