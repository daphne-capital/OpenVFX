// Summoning circle shapes: concentric self-drawing rings, a chord-by-chord inscribed star, a ring of procedural
// arcane runes, an erupting vertical column of light, and an un-inked energy shockwave ring. Kept separate so a
// game can recolour, delay, move or switch off each part of the ceremony on its own.
import { defineShape } from '../core/define.ts';

// Shared exact SDF helpers: circular arc (zero atan seam), line segment, and straight-alpha over compositing.
const SUMMON_HELPERS = `
const float SUMMON_TAU = 6.2831853;
const float SUMMON_PI = 3.14159265;

float summonArc(vec2 p, float r, float startAng, float sweep) {
  float span = clamp(sweep, 0.0, SUMMON_TAU);
  float halfSpan = span * 0.5;
  // rot2(a) rotates vectors clockwise by a (column-major mat2), aligning angle (startAng + halfSpan) onto +x.
  vec2 q = rot2(startAng + halfSpan) * p;
  q.y = abs(q.y);
  vec2 sc = vec2(cos(halfSpan), sin(halfSpan));
  float inside = step(q.y * sc.x, q.x * sc.y);
  float dRing = abs(length(q) - r);
  float dCap = length(q - r * sc);
  return mix(dCap, dRing, inside);
}

float summonSeg(vec2 p, vec2 a, vec2 b) {
  vec2 pa = p - a;
  vec2 ba = b - a;
  float h = clamp(dot(pa, ba) / max(dot(ba, ba), 1e-6), 0.0, 1.0);
  return length(pa - ba * h);
}

vec4 summonOver(vec4 top, vec4 under) {
  float a = top.a + under.a * (1.0 - top.a);
  vec3 c = (top.rgb * top.a + under.rgb * under.a * (1.0 - top.a)) / max(a, 1e-4);
  return vec4(c, a);
}
`;

/** Concentric floor rings that scribe themselves round with a bright tip, pulse, then wipe outward from the centre. */
export const summonRings = defineShape({
  name: 'summon-rings',
  about:
    'Concentric summoning circle rings on the floor: self-drawing outer and inner rims with a glowing scribe tip, ' +
    'charging energy pool, and outward radial dissolution.',
  params: {
    /** Outer ring radius in quad uv units (leave margin for glow and outward fade). */
    radius: 0.8,
    /** Stroke half-width in uv units. */
    width: 0.028,
    /** Drawing progress 0..1: scribes the outer ring, then the inner rune-band and core rings. */
    draw: 1,
    /** Rotation angle in radians. */
    rot: 0,
    /** Charge/pulse boost 0..1 that brightens the rings toward c1. */
    pulse: 0,
    /** Inner floor energy pool opacity 0..1 (set 0 in pixel themes). */
    pool: 0.16,
    /** Outward dissolution 0..1: clears from centre outward while thinning the rings to zero. */
    wipe: 0,
    /** Glow strength multiplier. */
    bloom: 1,
  },
  glsl: `${SUMMON_HELPERS}
vec4 shape(vec2 uv) {
  float grow = 1.0 + 0.1 * p_wipe;
  float rOut = p_radius * grow;
  // Wide rune channel between rMid (0.62) and rOut (1.0) so runes read clearly at game scale.
  float rMid = rOut * 0.62;
  float rCore = rOut * 0.25;
  float r = length(uv);

  // Outward wipe: expanding clear front shrinks inner rings away first, then the outer rim.
  float front = p_wipe * (rOut + 0.22);
  float keepCore = smoothstep(front - 0.12, front + 0.06, rCore) * (1.0 - smoothstep(0.22, 0.52, p_wipe));
  float keepMid = smoothstep(front - 0.14, front + 0.06, rMid) * (1.0 - smoothstep(0.45, 0.8, p_wipe));
  float keepOut = smoothstep(front - 0.16, front + 0.06, rOut) * (1.0 - smoothstep(0.65, 0.98, p_wipe));

  float drawOut = clamp(p_draw * 1.12, 0.0, 1.0);
  float drawMid = clamp((p_draw - 0.12) / 0.88, 0.0, 1.0);
  float drawCore = clamp((p_draw - 0.28) / 0.72, 0.0, 1.0);

  float wBase = p_width * (1.0 + 0.26 * p_pulse);
  float wOut = wBase * keepOut * step(0.004, drawOut);
  float wMid = wBase * 0.82 * keepMid * step(0.004, drawMid);
  float wCore = wBase * 0.68 * keepCore * step(0.004, drawCore);

  float dOut = summonArc(uv, rOut, p_rot, drawOut * SUMMON_TAU);
  float dOut2 = summonArc(uv, rOut * 0.935, p_rot + 0.15, drawOut * SUMMON_TAU);
  float dMid = summonArc(uv, rMid, p_rot + SUMMON_PI, drawMid * SUMMON_TAU);
  float dCore = summonArc(uv, rCore, p_rot, drawCore * SUMMON_TAU);

  float aOut = stroke(dOut, wOut) * step(0.002, wOut);
  float aOut2 = stroke(dOut2, wOut * 0.48) * step(0.002, wOut) * mix(1.0, 0.8, EDGE);
  float aMid = stroke(dMid, wMid) * step(0.002, wMid);
  float aCore = stroke(dCore, wCore) * step(0.002, wCore);

  // Bright scribe tips at the leading ends of the outer and inner rings while drawing.
  float tipMaskOut = step(0.01, drawOut) * (1.0 - smoothstep(0.92, 1.0, drawOut)) * keepOut;
  float tipAngOut = p_rot + drawOut * SUMMON_TAU;
  float dTipOut = length(uv - rOut * vec2(cos(tipAngOut), sin(tipAngOut)));
  float tipOut = (fillw(dTipOut - wBase * 2.1, 0.18) + EDGE * halo(dTipOut, wBase * 7.0)) * tipMaskOut;

  float tipMaskMid = step(0.01, drawMid) * (1.0 - smoothstep(0.92, 1.0, drawMid)) * keepMid;
  float tipAngMid = p_rot + SUMMON_PI + drawMid * SUMMON_TAU;
  float dTipMid = length(uv - rMid * vec2(cos(tipAngMid), sin(tipAngMid)));
  float tipMid = (fillw(dTipMid - wBase * 1.65, 0.16) + EDGE * halo(dTipMid, wBase * 5.5)) * tipMaskMid;

  // Soft aura around drawn rings on glowing themes, fading out before the quad border.
  float edgeFade = 1.0 - smoothstep(0.88, 1.0, r);
  float glowOut = EDGE * p_bloom * 0.55 * halo(dOut, wOut * 4.2 + 0.04) * step(0.002, wOut);
  float glowMid = EDGE * p_bloom * 0.42 * halo(dMid, wMid * 3.8 + 0.03) * step(0.002, wMid);
  float glowCore = EDGE * p_bloom * 0.35 * halo(dCore, wCore * 3.8 + 0.025) * step(0.002, wCore);
  float glowA = max(glowOut, max(glowMid, glowCore)) * edgeFade;

  // Charging floor energy pool inside the circle (clears from centre outward on wipe).
  float inDisc = fill(r - rOut) * smoothstep(front - 0.15, front + 0.05, r);
  float poolGrad = 0.25 + 0.75 * smoothstep(0.0, rOut, r);
  float poolA = p_pool * inDisc * poolGrad * (1.0 - smoothstep(0.32, 0.82, p_wipe)) * smoothstep(0.2, 1.0, p_draw);

  // Outer main ring wears primary (c0); inner concentric rings and outer trim wear secondary (c2) so two- and three-colour palettes shine.
  float rimCore = max(stroke(dOut, wOut * 0.45) * step(0.002, wOut), stroke(dMid, wMid * 0.45) * step(0.002, wMid));
  float innerLines = max(aMid, max(aCore, aOut2));
  float lineA = max(aOut, innerLines);
  float isOuter = clamp(aOut / max(lineA, 1e-4), 0.0, 1.0);
  vec3 baseRgb = mix(c2, c0, isOuter);
  float hot = clamp(0.32 * p_pulse + 0.35 * rimCore + 0.32 * aCore, 0.0, 1.0);
  vec3 lineRgb = mix(baseRgb, c1, hot);

  vec4 col = vec4(c2, poolA);
  col = summonOver(vec4(mix(c0, c1, 0.35 * p_pulse), glowA), col);
  col = summonOver(vec4(lineRgb, lineA), col);
  col = summonOver(vec4(c1, clamp(max(tipOut, tipMid), 0.0, 1.0)), col);
  return col;
}`,
});

/** Inscribed geometric star/polygon whose chords draw one after another with glowing tips, then wipe outward. */
export const summonStar = defineShape({
  name: 'summon-star',
  about:
    'An inscribed geometric star or polygon (3 to 8 points) whose chords scribe themselves sequentially with bright ' +
    'drawing tips, pulse at full charge, and dissolve radially outward.',
  params: {
    /** Outer vertex radius in quad uv units. */
    radius: 0.496,
    /** Number of vertices (3..8, rounded). */
    points: 6,
    /** Chord stroke half-width in uv units. */
    width: 0.022,
    /** Progressive chord drawing 0..1. */
    draw: 1,
    /** Rotation angle in radians. */
    rot: 0,
    /** Charge/pulse boost 0..1. */
    pulse: 0,
    /** Outward dissolution 0..1. */
    wipe: 0,
    /** Glow strength multiplier. */
    bloom: 1,
  },
  glsl: `${SUMMON_HELPERS}
vec4 shape(vec2 uv) {
  float N = clamp(floor(p_points + 0.5), 3.0, 8.0);
  float hop = N > 6.5 ? 3.0 : (N > 4.5 ? 2.0 : 1.0);
  float rStar = p_radius * (1.0 + 0.09 * p_wipe);
  float r = length(uv);

  // Outward wipe clears the centre of the star first and pinches the outer tips away last.
  float wipeFront = p_wipe * rStar * 1.15;
  float radialKeep = smoothstep(wipeFront - 0.14, wipeFront + 0.06, r) * (1.0 - smoothstep(0.55, 0.9, p_wipe));
  float w = p_width * (1.0 + 0.28 * p_pulse) * radialKeep;
  float hasW = step(0.002, w);

  float dMin = 10.0;
  float tipGlow = 0.0;
  float freshLit = 0.0;
  float vertGlow = 0.0;

  for (int i = 0; i < 8; i++) {
    float fi = float(i);
    float used = step(fi, N - 0.5);
    float t0 = (fi / N) * 0.62;
    float prog = clamp((p_draw - t0) / 0.38, 0.0, 1.0);
    float drawn = used * step(0.005, prog);

    float a0 = p_rot + fi * SUMMON_TAU / N;
    float a1 = p_rot + (fi + hop) * SUMMON_TAU / N;
    vec2 pa = rStar * vec2(cos(a0), sin(a0));
    vec2 pb = rStar * vec2(cos(a1), sin(a1));
    vec2 cur = mix(pa, pb, prog);

    float dSeg = summonSeg(uv, pa, cur);
    float dEff = mix(10.0, dSeg, drawn);
    dMin = min(dMin, dEff);

    // Freshly drawn chords flash brighter right after they finish.
    float flash = drawn * (1.0 - smoothstep(0.65, 1.0, prog)) * stroke(dEff, w * 1.35) * hasW;
    freshLit = max(freshLit, flash);

    // Scribe tip spark while this chord is actively being drawn.
    float tipOn = drawn * (1.0 - smoothstep(0.92, 1.0, prog)) * hasW;
    float dTip = length(uv - cur);
    tipGlow = max(tipGlow, (fillw(dTip - w * 2.0, 0.14) + EDGE * halo(dTip, w * 6.5)) * tipOn);

    // Crisp vertex gem where each star tip meets the inner ring.
    float vOn = drawn * smoothstep(0.0, 0.2, prog) * (1.0 - smoothstep(0.58, 0.92, p_wipe));
    float vSize = w * 1.9 * vOn;
    float dVert = length(uv - pa) - vSize;
    vertGlow = max(vertGlow, fillw(dVert, 0.12) * step(0.002, vSize));
  }

  float lineA = stroke(dMin, w) * hasW;
  float edgeFade = 1.0 - smoothstep(0.88, 1.0, r);
  float haloA = EDGE * p_bloom * 0.55 * halo(dMin, w * 4.2 + 0.035) * hasW * edgeFade;

  float hot = clamp(0.32 * p_pulse + 0.6 * freshLit + 0.65 * vertGlow + tipGlow, 0.0, 1.0);
  vec3 lineRgb = mix(c0, c1, hot);

  vec4 col = vec4(mix(c0, c1, 0.35 * p_pulse), haloA);
  col = summonOver(vec4(lineRgb, max(lineA, vertGlow)), col);
  col = summonOver(vec4(c1, clamp(tipGlow, 0.0, 1.0)), col);
  return col;
}`,
});

/** A ring of bold procedural arcane runes around the rim that ignite in sequence, pulse, and vanish outward. */
export const summonRunes = defineShape({
  name: 'summon-runes',
  about:
    'Procedural geometric runes arranged around a summoning circle rim: each slot has its own carved glyph that ' +
    'ignites sequentially, pulses, and shrinks outward.',
  params: {
    /** Mid-band radius of the rune ring in quad uv units. */
    radius: 0.65,
    /** Number of runes around the ring (4..20, rounded). */
    count: 12,
    /** Stroke thickness multiplier. */
    width: 1,
    /** Sequential lighting progress 0..1 around the ring. */
    draw: 1,
    /** Rotation angle in radians. */
    rot: 0,
    /** Charge/pulse boost 0..1. */
    pulse: 0,
    /** Outward dissolution 0..1. */
    wipe: 0,
    /** Glow strength multiplier. */
    bloom: 1,
  },
  glsl: `${SUMMON_HELPERS}
vec4 shape(vec2 uv) {
  float N = clamp(floor(p_count + 0.5), 3.0, 24.0);
  float rBand = p_radius * (1.0 + 0.1 * p_wipe);
  // rot2(a) rotates vectors by -a (column-major mat2), bringing angle p_rot onto +x and slot ca onto (rBand, 0).
  vec2 q = rot2(p_rot) * uv;
  float safeX = (abs(q.x) < 1e-5 && abs(q.y) < 1e-5) ? 1.0 : q.x;
  float ang = mod(atan(q.y, safeX) + SUMMON_TAU, SUMMON_TAU);
  float cell = SUMMON_TAU / N;
  float idx = floor(ang / cell);
  float ca = (idx + 0.5) * cell;

  // Local rune frame: x tangential, y radial outward, sized generously inside the wide rune channel.
  vec2 rq = rot2(ca) * q;
  float rs = min(p_radius * 0.175, 0.36 * rBand * cell);
  float shrink = 1.0 - smoothstep(0.28, 0.88, p_wipe);
  float reveal = clamp((p_draw * N - idx) * 1.45, 0.0, 1.0);
  float scale = rs * (0.3 + 0.7 * reveal) * shrink;
  float on = step(0.005, reveal) * step(0.004, scale);
  vec2 lp = vec2(rq.y, rq.x - rBand) / max(scale, 1e-4);

  // Deterministic bits per rune slot so each glyph around the rim has a distinct carved silhouette.
  float seedF = floor(PLAY * 89.0) + 1.7;
  float h0 = hash21(vec2(idx + 1.1, seedF));
  float h1 = hash21(vec2(idx + 7.3, seedF + 3.1));
  float h2 = hash21(vec2(idx + 13.7, seedF + 7.9));
  float h3 = hash21(vec2(idx + 23.1, seedF + 11.3));

  // Bold primary spine: vertical stave, angled A-chevron, or forked pillar.
  float d = h0 < 0.62
    ? summonSeg(lp, vec2(0.0, -0.78), vec2(0.0, 0.78))
    : min(summonSeg(lp, vec2(-0.55, -0.75), vec2(0.0, 0.78)), summonSeg(lp, vec2(0.55, -0.75), vec2(0.0, 0.78)));

  // Distinct upper sigil branch.
  float dTop = h1 < 0.34
    ? summonSeg(lp, vec2(0.0, 0.08), vec2(0.66, 0.72))
    : (h1 < 0.67
      ? summonSeg(lp, vec2(-0.62, 0.68), vec2(0.62, 0.18))
      : min(summonSeg(lp, vec2(-0.58, 0.74), vec2(0.0, 0.14)), summonSeg(lp, vec2(0.58, 0.74), vec2(0.0, 0.14))));
  d = min(d, dTop);

  // Distinct lower sigil branch.
  float dBot = h2 < 0.34
    ? summonSeg(lp, vec2(0.0, -0.1), vec2(-0.64, -0.74))
    : (h2 < 0.67
      ? summonSeg(lp, vec2(-0.62, -0.2), vec2(0.62, -0.74))
      : summonSeg(lp, vec2(0.0, -0.72), vec2(0.64, -0.08)));
  d = min(d, dBot);

  // Optional crossbar or flanking rune pip for silhouette variety.
  float dAcc = h3 < 0.45
    ? summonSeg(lp, vec2(-0.56, 0.0), vec2(0.56, 0.0))
    : (h3 < 0.78
      ? length(lp - vec2(0.52 * (h3 > 0.62 ? 1.0 : -1.0), 0.0)) - 0.17
      : 10.0);
  d = min(d, dAcc);

  // Convert back to quad uv units with bold, readable glyph strokes.
  float dUv = d * scale;
  float wUv = clamp(0.19 * scale * p_width * (1.0 + 0.24 * p_pulse), 0.008, rs * 0.34) * on;
  float mask = step(abs(lp.x), 1.3) * step(abs(lp.y), 1.3) * on;
  float a = stroke(dUv, wUv) * step(0.002, wUv) * mask;
  float glowA = EDGE * p_bloom * 0.5 * halo(dUv, scale * 0.72 + 0.02) * mask;

  float ignite = (1.0 - smoothstep(0.15, 0.95, reveal)) * on;
  float hot = clamp(0.32 * p_pulse + 0.85 * ignite, 0.0, 1.0);
  vec3 rgb = mix(c0, c1, hot);

  vec4 col = vec4(mix(c0, c1, 0.35 * p_pulse), glowA);
  col = summonOver(vec4(rgb, a), col);
  return col;
}`,
});

/** Erupting vertical column of summoning light: broad radiant beam with smooth base flare, pinching cleanly to zero. */
export const summonColumn = defineShape({
  name: 'summon-column',
  about:
    'An erupting vertical column of light with a luminous inner core, upward-surging energy ribbons and a unified ' +
    'base flare; pinches cleanly to zero width so flat themes leave no ghost.',
  params: {
    /** Current half-width of the column in quad uv units (0..0.46, leaving room for glow inside the quad). Take to 0 to end cleanly. */
    width: 0.36,
    /** How far up the column has shot, 0..1 (mapped inside uv.y = -0.88..+0.88 so the quad border stays clear). */
    rise: 1,
    /** Upward-scrolling energy streak strength 0..1. */
    bands: 1,
    /** Core brightness boost 0..1. */
    pulse: 0.6,
    /** Glow strength multiplier. */
    bloom: 1,
  },
  glsl: `vec4 shape(vec2 uv) {
  // h runs 0 at the floor (uv.y = -0.88) to 1 at the beam top (uv.y = +0.88), leaving clean border margin on all sides.
  float hRaw = (uv.y + 0.88) / 1.76;
  float h = clamp(hRaw, 0.0, 1.0);
  float inV = step(0.0, hRaw) * step(hRaw, 1.0);
  float ax = abs(uv.x);

  // Smooth geometric taper at the rising crown and wide grounded base where the beam erupts from the floor.
  float topTaper = smoothstep(p_rise, max(0.0, p_rise - 0.24), h) * step(0.01, p_rise);
  float baseFlare = 1.0 + 0.34 * exp(-h * 7.0);
  // Rounded capsule bottom over h in [0, 0.05] so the beam seats naturally on the floor circle without a V-point.
  float botArc = sqrt(clamp(1.0 - pow(max(0.0, 0.05 - h) / 0.05, 2.0), 0.0, 1.0));
  float halfW = p_width * baseFlare * (0.18 + 0.82 * topTaper) * mix(1.0, botArc, step(h, 0.05));
  float hasW = inV * step(0.008, p_width) * step(0.01, p_rise) * step(0.002, h) * step(h, p_rise);

  float dOuter = ax - halfW;
  float dInner = ax - halfW * 0.72;
  float dCore = ax - halfW * 0.38;

  // Upward-rushing energy ribbons inside the column.
  float scroll = h * 5.2 - U * 7.5;
  float streak = 0.5 + 0.5 * sin(uv.x * 18.0 + sin(scroll * 1.3) * 1.1) * cos(scroll * 2.1);
  float noise = vnoise(vec2(uv.x * 6.5, h * 4.2 - U * 6.0 + PLAY * 7.0));
  float energy = mix(0.6, 1.0, 0.5 * streak + 0.5 * noise) * p_bands + (1.0 - p_bands);

  // Soft vertical crown fade only on soft themes; flat/pixel themes end cleanly via the geometric taper with no checkerboard.
  float softCrown = mix(1.0, 1.0 - smoothstep(0.66, 1.0, h), EDGE);
  float bodyA = fillw(dOuter, 0.26) * hasW * softCrown;
  float innerA = fillw(dInner, 0.22) * hasW;
  float coreA = fillw(dCore, 0.18) * hasW;

  // Glow decays to zero well before all four borders of the quad so it never clips.
  float quadFade = (1.0 - smoothstep(0.76, 0.96, ax)) * (1.0 - smoothstep(0.84, 0.97, abs(uv.y)));
  float glowVert = smoothstep(-0.04, 0.05, hRaw) * (1.0 - smoothstep(p_rise - 0.05, p_rise + 0.08, hRaw));
  float glowA = EDGE * p_bloom * 0.65 * halo(max(dOuter, 0.0), p_width * 0.85 + 0.12) * glowVert * step(0.008, p_width) * quadFade;

  float a = max(bodyA * mix(1.0, 0.78 + 0.22 * energy, EDGE), glowA);
  // Vivid layered light: rich c2 outer sheath, bright c0 shaft, blazing c1 core + base bloom.
  vec3 shaftRgb = mix(c2, c0, clamp(innerA * (0.6 + 0.4 * energy) + 0.25 * EDGE, 0.0, 1.0));
  float hot = clamp(coreA * (0.72 + 0.28 * p_pulse) + 0.35 * exp(-h * 5.5) * bodyA + 0.15 * energy * innerA, 0.0, 1.0);
  vec3 beamRgb = mix(shaftRgb, c1, hot);
  return vec4(beamRgb, clamp(a, 0.0, 1.0));
}`,
});

/** Un-inked expanding floor shockwave ring that stays bright coloured energy in flat themes and vanishes cleanly. */
export const summonWave = defineShape({
  name: 'summon-wave',
  about: 'A luminous floor shockwave ring that expands outward and thins cleanly to zero with no dark ink hairline.',
  params: {
    radius: 0.5,
    width: 0.08,
    bloom: 1,
  },
  glsl: `vec4 shape(vec2 uv) {
  float r = length(uv);
  float d = abs(r - p_radius);
  float w = p_width;
  float hasW = step(0.003, w);
  float lineA = stroke(d, w) * hasW;
  float coreA = stroke(d, w * 0.42) * hasW;
  float edgeFade = 1.0 - smoothstep(0.88, 1.0, r);
  float glowA = EDGE * p_bloom * 0.6 * halo(d, w * 3.5 + 0.04) * hasW * edgeFade;
  float a = max(lineA, glowA);
  vec3 rgb = mix(c0, c1, clamp(coreA * 0.85, 0.0, 1.0));
  return vec4(rgb, clamp(a, 0.0, 1.0));
}`,
});
