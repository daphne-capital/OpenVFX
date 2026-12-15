// Shapes for ice.spikes: a racing line of crystalline ground frost (space: 'ground') and a row of up to 8 sharp,
// faceted, translucent ice spikes with jagged twin crystal bases that stab upward sequentially along +x, glint at the
// tips, then crack and crumble from the tips down. Every colour comes from c0, c1 and c2; no fixed colours in GLSL.
import { defineShape } from '../core/define.ts';

const ICE_PEAK = `
float iceHash(float n) {
  return hash21(vec2(n * 17.31 + PLAY * 29.7, n * 7.13 + 3.7));
}
// x is the base, y the raised height, z the tilt, w the half-width before applying p_width.
vec4 icePeak(float fi, float n, float startX, float endX, float spanY, float lean) {
  float frac = n > 1.5 ? fi / (n - 1.0) : 0.5;
  float wave = 0.52 + 0.48 * sin(frac * 2.35 + 0.35);
  float rH = iceHash(fi + 1.0);
  float jitter = (iceHash(fi + 23.0) - 0.5) * 0.042 / max(n * 0.35, 1.0);
  float tilt = lean + (iceHash(fi + 11.0) - 0.45) * 0.22;
  float width = (0.15 + 0.04 * wave) * (0.84 + 0.24 * (1.0 - rH * 0.4));
  return vec4(mix(startX, endX, frac) + jitter, spanY * wave * (0.78 + 0.32 * rH), tilt, width);
}
`;

const ICE_HELPERS = `${ICE_PEAK}
vec4 iceOver(vec4 top, vec4 under) {
  float a = top.a + under.a * (1.0 - top.a);
  vec3 c = (top.rgb * top.a + under.rgb * under.a * (1.0 - top.a)) / max(a, 1e-4);
  return vec4(c, a);
}
// Smooth signed distance to a leaning crystal spike prism (no pow(0, <1) derivatives!).
float crystalSdf(float lx, float ly, float curH, float baseHalf, float lean, float cutLevel) {
  float safeH = max(curH, 1e-4);
  float hNorm = clamp(ly / safeH, 0.0, 1.0);
  float shearedX = lx - ly * lean;
  // Crisp faceted prism profile: slight widen to lower crystal shoulder (h = 0.18), then clean linear-quadratic taper to tip.
  float t = clamp((hNorm - 0.18) / 0.82, 0.0, 1.0);
  float taper = hNorm < 0.18 ? mix(0.82, 1.0, hNorm / 0.18) : (1.0 - t) * (1.0 - 0.08 * t);
  float halfW = baseHalf * taper;
  float dSide = abs(shearedX) - halfW;
  float dBot = -ly;
  float dTop = ly - curH * clamp(cutLevel, 0.0, 1.05);
  return max(dSide, max(dBot, dTop));
}
`;

/**
 * A jagged crystalline line of frost racing along +x on the floor (space: 'ground').
 * Sweeps from tail to head, draws angular frozen floor crystals and sharp frost veins, then melts cleanly away.
 */
export const frostTrail = defineShape({
  name: 'frost-trail',
  about:
    'A jagged line of floor frost racing along +x: c0 frosty rim, c1 icy specular veins, c2 deeper frozen core. ' +
    'Use with space: "ground". Set solid to 1 on flat themes.',
  params: {
    /** Leading edge along x, 0..1 of the trail span. */
    head: 1,
    /** Trailing melt edge along x, 0..1 of the trail span. */
    tail: 0,
    /** Half-width of the frost band in uv y units. */
    band: 0.44,
    /** Overall crystal shrink factor, 0..1. */
    life: 1,
    /** 1 for flat themes (opaque crisp faceted frost, no alpha dithering). */
    solid: 0,
  },
  glsl: `${ICE_HELPERS}
vec4 shape(vec2 uv) {
  float S = clamp(p_solid, 0.0, 1.0);
  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));
  float x = uv.x * 0.5 + 0.5;
  float life = clamp(p_life, 0.0, 1.0);
  float span = max(p_head - p_tail, 0.0);
  float on = step(0.01, life) * step(0.01, span);

  float pos = clamp((x - p_tail) / max(span, 1e-4), 0.0, 1.0);
  float inSpan = step(p_tail, x) * step(x, p_head);
  float taper = smoothstep(0.0, 0.12, pos) * (1.0 - smoothstep(0.72, 1.0, pos));

  // Sharp crystalline sawtooth edge facets along the floor line.
  float tooth1 = abs(fract(x * 11.0 + PLAY * 3.1) - 0.5) * 2.0;
  float tooth2 = abs(fract(x * 5.5 - sign(uv.y) * 0.25 + PLAY * 5.7) - 0.5) * 2.0;
  float halfW = p_band * life * taper * (0.46 + 0.34 * tooth1 + 0.26 * tooth2);

  float dX = max(p_tail - x, x - p_head) * 2.0;
  float dY = abs(uv.y) - halfW;
  float d = max(dY, dX);

  float vis = on * inSpan * step(mix(1e-4, 0.75 * px, S), halfW);
  float edgeFade = (1.0 - smoothstep(0.86, 0.99, abs(uv.x))) * (1.0 - smoothstep(0.84, 0.99, abs(uv.y)));

  float bodyA = fill(d) * vis * edgeFade;
  float haloA = (1.0 - S) * EDGE * 0.45 * halo(max(d, 0.0), 0.14) * on * edgeFade;

  // Crisp bright icy crack ridge down the center + chevron frost fractures radiating forward along +x.
  float spine = 1.0 - smoothstep(0.0, max(halfW * 0.26, 0.022), abs(uv.y));
  float chev = abs(fract(x * 9.0 - abs(uv.y) * 2.6 + PLAY * 2.0) - 0.5) * 2.0;
  float vein = smoothstep(0.84, 0.96, chev) * step(d, 0.0);

  vec3 col = mix(c2, c0, 0.42 + 0.58 * (1.0 - clamp(abs(uv.y) / max(halfW, 1e-4), 0.0, 1.0)));
  col = mix(col, c1, clamp(spine * 0.72 + vein * 0.62, 0.0, 1.0));

  float a = max(bodyA * mix(0.8, 1.0, S), haloA);
  float inkD = d * max(1.0, 0.09 / max(halfW, 1e-4));
  return vec4(inked(col, inkD), clamp(a, 0.0, 1.0));
}`,
});

/**
 * A row of up to 8 faceted, translucent crystal ice spikes (each with a jagged base crystal spur) bursting
 * sequentially along +x, leaning slightly, glinting along their crystal ridges, then cracking and crumbling from the
 * tips down into glittering shards.
 */
export const iceSpikeRow = defineShape({
  name: 'ice-spike-row',
  about:
    'A row of up to 8 sharp leaning crystal ice spikes along +x: c0 lit facet, c1 core ridge and cracks, c2 refracted ' +
    'shadow facet. Crumbles from the tips down. Set solid to 1 on flat themes.',
  params: {
    /** Total effect elapsed time in seconds, driven from U * duration so seeking is exact. */
    time: 0,
    /** Number of spikes along the line (3..8, rounded to whole). */
    count: 6,
    /** Seconds between consecutive spikes erupting (default 0.04 s). */
    stagger: 0.04,
    /** Seconds each spike holds whole before cracking and crumbling from the tip down. */
    hold: 0.4,
    /** Forward lean amount along +x (fraction of spike height). */
    lean: 0.22,
    /** Spike base half-width multiplier (0.55..1.6). */
    width: 1,
    /** Quad aspect ratio (halfWidth / halfHeight) so spike geometry and pixel widths stay isotropic. */
    ratio: 1.8,
    /** First spike base x in uv space (-1..1). */
    startX: -0.78,
    /** Last spike base x in uv space (-1..1). */
    endX: 0.72,
    /** Floor line y in uv space (-1..1). */
    floorY: -0.78,
    /** Peak tip y in uv space (-1..1). */
    topY: 0.82,
    /** 1 for flat themes (crisp cel-shaded faceted crystals, no translucent dithering). */
    solid: 0,
  },
  glsl: `${ICE_HELPERS}
vec4 shape(vec2 uv) {
  float S = clamp(p_solid, 0.0, 1.0);
  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));
  float nSpikes = clamp(floor(p_count + 0.5), 1.0, 8.0);
  float ratio = max(p_ratio, 0.4);

  float floorY = p_floorY;
  float topY = p_topY;
  float spanY = max(topY - floorY, 0.1);
  float startX = p_startX;
  float endX = p_endX;

  vec4 acc = vec4(0.0);

  // Fixed 8-step loop (no break/continue) for clean derivatives on every GPU.
  for (int i = 0; i < 8; i++) {
    float fi = float(i);
    float used = step(fi + 0.5, nSpikes);
    vec4 peak = icePeak(fi, nSpikes, startX, endX, spanY, p_lean);
    float spH = peak.y;

    // Timing for spike i: bursts up fast (0.10 s), holds (p_hold), cracks & crumbles from tip down (0.32 s).
    float t0 = fi * p_stagger;
    float age = p_time - t0;
    float riseDur = 0.1;
    float rise = clamp(age / riseDur, 0.0, 1.0);
    float riseEase = 1.0 - (1.0 - rise) * (1.0 - rise) * (1.0 - rise);

    float crackStart = riseDur + p_hold;
    float crumbleDur = 0.32;
    float crumble = clamp((age - crackStart) / crumbleDur, 0.0, 1.0);
    float crackGlow = smoothstep(crackStart - 0.07, crackStart + 0.05, age) * (1.0 - smoothstep(0.62, 1.0, crumble));

    float curH = spH * riseEase;
    float alive = used * step(0.001, age) * step(crumble, 0.995);

    float baseX = peak.x;

    // Local coordinates relative to this spike's floor base, isotropic in y units.
    float lx = (uv.x - baseX) * ratio;
    float ly = uv.y - floorY;

    float spLean = peak.z;
    float hNorm = clamp(ly / max(curH, 1e-4), 0.0, 1.0);
    float shearedX = lx - ly * spLean;

    float baseHalf = peak.w * p_width;

    // Top-down jagged crystalline break line sweeping from tip (1.0) down to base (0.0).
    float jagCut = (vnoise(vec2(shearedX * 14.0 + fi * 5.3, hNorm * 9.0 + PLAY * 7.0)) - 0.5) * 0.16;
    float cutLevel = 1.0 - crumble * 1.12 + jagCut * smoothstep(0.0, 0.14, crumble);

    // Primary crystal lance SDF + smaller jagged flanking crystal spur at the base for organic cluster silhouette.
    float dMain = crystalSdf(lx, ly, curH, baseHalf, spLean, cutLevel);
    float spurSign = mod(fi, 2.0) < 0.5 ? 1.0 : -1.0;
    float spurX = lx - spurSign * baseHalf * 0.72;
    float spurH = curH * 0.44;
    float spurLean = spLean + spurSign * 0.34;
    float spurCut = 1.0 - max(0.0, crumble - 0.38) * 1.75;
    float dSpur = crystalSdf(spurX, ly, spurH, baseHalf * 0.56, spurLean, spurCut);
    float d = min(dMain, dSpur);

    float minVis = step(mix(1e-4, 0.75 * px, S), curH * max(cutLevel, 0.0));
    float spOn = alive * minVis;

    // Clean coverage: bounded-derivative smoothstep + soft icy rim halo on soft themes.
    float body = fillw(d, max(baseHalf * 1.35, 0.05)) * spOn;
    float rimLine = (1.0 - smoothstep(0.0, max(baseHalf * 0.22, 0.018), abs(d))) * step(d, 0.02) * spOn;
    float glowA = (1.0 - S) * EDGE * 0.44 * halo(max(d, 0.0), 0.09) * spOn;

    // Faceted crystal prism shading: crisp sunlit left facet (c0 -> c1), refracted shadow right facet (c2 -> c0),
    // diagonal internal crystal facet cut, and razor-sharp central spine highlight.
    float ridgeX = -baseHalf * 0.14 * (1.0 - hNorm * 0.6);
    float litFace = smoothstep(ridgeX + 0.018, ridgeX - 0.018, shearedX);
    float ridge = (1.0 - smoothstep(0.0, max(baseHalf * 0.17, 0.015), abs(shearedX - ridgeX))) * smoothstep(0.06, 0.22, hNorm) * spOn;
    float diagFacet = smoothstep(-0.04, 0.04, shearedX * 0.7 + (hNorm - 0.52) * baseHalf * 1.8) * litFace;

    // Translucent icy interior on soft themes: bright frosted edges + glassy inner body.
    float edgeBright = 1.0 - smoothstep(0.0, max(baseHalf * 0.65, 0.02), max(0.0, -d));
    float innerGlass = mix(0.66 + 0.34 * max(edgeBright, ridge), 1.0, S);

    // Upward specular glint sweep + glowing crystal tip + fracture veins & bright break front when crumbling.
    float tipBright = smoothstep(0.68, 1.0, hNorm) * (1.0 - crumble) * step(dMain, dSpur + 0.02);
    float sheenPos = clamp((age - 0.03) * 2.4, 0.0, 1.4);
    float sheen = (1.0 - smoothstep(0.0, 0.16, abs(hNorm - sheenPos))) * (1.0 - crumble);
    float crackNoise = abs(vnoise(vec2(shearedX * 16.0 + fi * 9.1, hNorm * 14.0 + PLAY * 11.0)) - 0.5);
    float crackLines = (1.0 - smoothstep(0.0, 0.065, crackNoise)) * crackGlow;
    float breakEdge = (1.0 - smoothstep(0.0, 0.08, abs(hNorm - cutLevel))) * smoothstep(0.02, 0.12, crumble);

    vec3 facet = mix(mix(c2, c0, 0.34 + 0.32 * hNorm), mix(c0, c1, 0.24 + 0.36 * hNorm + 0.16 * diagFacet), litFace);
    float hot = clamp(ridge * 0.76 + rimLine * 0.48 + tipBright * 0.62 + sheen * 0.62 + crackLines * 0.95 + breakEdge * 0.92, 0.0, 1.0);
    vec3 spCol = mix(facet, c1, hot);

    float inkD = d * max(1.0, 0.075 / max(baseHalf, 1e-4));
    spCol = inked(spCol, inkD);

    float spA = max(body * innerGlass, glowA);
    acc = iceOver(vec4(spCol, spA), acc);
  }

  float border = (1.0 - smoothstep(0.88, 0.99, abs(uv.x))) * (1.0 - smoothstep(0.88, 0.99, abs(uv.y)));
  return vec4(acc.rgb, clamp(acc.a * border, 0.0, 1.0));
}`,
});

/** A separate layer so the game can control the flash while its centres stay pinned to the crystal tips. */
export const iceSpikeGlints = defineShape({
  name: 'ice-spike-glints',
  about: 'Four-point flashes at the tips of the ice spike row. The centre uses c0 and the rays use c1.',
  params: {
    time: 0, count: 6, stagger: 0.04, life: 0.3, lean: 0.22, radius: 0.13,
    ratio: 1.8, startX: -0.78, endX: 0.72, floorY: -0.78, topY: 0.82,
  },
  glsl: `${ICE_PEAK}
vec4 shape(vec2 uv) {
  float n = clamp(floor(p_count + 0.5), 1.0, 8.0);
  float spanY = max(0.1, p_topY - p_floorY);
  float light = 0.0;
  float centre = 0.0;
  for (int i = 0; i < 8; i++) {
    float fi = float(i);
    vec4 peak = icePeak(fi, n, p_startX, p_endX, spanY, p_lean);
    float age = (p_time - fi * p_stagger - 0.09) / max(0.01, p_life);
    float pulse = smoothstep(0.0, 0.17, age) * (1.0 - smoothstep(0.25, 1.0, age));
    float onTip = step(fi + 0.5, n) * step(0.04, pulse);
    vec2 q = abs(vec2((uv.x - peak.x) * p_ratio - peak.y * peak.z, uv.y - p_floorY - peak.y));
    float rad = p_radius * pulse;
    float dist = min(q.x, q.y) + 0.22 * max(q.x, q.y);
    float star = fillw(dist - 0.22 * rad, 0.35 * p_radius);
    float shine = halo(length(q), max(0.001, 1.4 * rad));
    light = max(light, max(star, 0.8 * EDGE * shine) * onTip);
    centre = max(centre, shine * onTip);
  }
  return vec4(mix(c1, c0, centre), light);
}
`,
});
