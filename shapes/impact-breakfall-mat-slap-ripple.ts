// Shapes for the Breakfall Mat Slap Ripple (`impact.breakfall-mat-slap-ripple`):
// 1. `ukemiMatGrid`: a continuous grid of interlocking foam mat tiles whose nearest cells dip under weight,
//    while a circular ring of pressure travels outward lifting each neighbouring tile briefly before settling flat.
// 2. `ukemiSlapDepression`: open pressure-crease contour for the back landing and twin flanking palm-slap pads.
// 3. `ukemiPressureRing`: crisp travelling pressure wave ring and trailing rebound echo across the tiles.
import { defineShape } from '../core/define.ts';

/** Continuous grid of foam mat tiles: nearest cells dip under weight, wave lifts neighbouring tiles, then settles flat. */
export const ukemiMatGrid = defineShape({
  name: 'ukemi-mat-grid',
  about: 'A circular grid of foam mat tiles whose nearest cells dip under weight while a travelling ring lifts neighbouring tiles before settling flat.',
  params: {
    /** Foam tiles across the impact diameter (rounded to whole). */
    tiles: 7,
    /** Current radial position of the outward pressure crest in uv units (0..0.9). */
    waveR: 0.35,
    /** Radial half-width of the lifting pressure band in uv units. */
    waveW: 0.22,
    /** Central compression dip strength (0..1.8). */
    dip: 1.0,
    /** Tile upward lift and highlight strength as the wave passes (0..1.8). */
    lift: 1.0,
    /** Overall settle envelope (1 active -> 0 settled flat). */
    fade: 1.0,
  },
  glsl: `float sdRoundBox(vec2 p, vec2 b, float r) {
  vec2 q = abs(p) - b + r;
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
}
vec4 shape(vec2 uv) {
  float nTiles = clamp(floor(p_tiles + 0.5), 4.0, 12.0);
  float stepS = 1.72 / nTiles;
  // Offset odd tile counts by half a cell so a true centre tile sits right under the impact at (0, 0).
  float oddOff = mod(nTiles, 2.0) * 0.5;
  vec2 ci = floor(uv / stepS + oddOff);
  vec2 cc = (ci + 0.5 - oddOff) * stepS;
  float rc = length(cc);

  // Per-tile discrete physics: every pixel inside one foam tile shares its cell centre distance rc.
  float inFootprint = 1.0 - smoothstep(0.76, 0.90, rc);
  float ww = max(p_waveW, 0.07);
  float dipFactor = clamp(p_dip * exp(-(rc * rc) / 0.14), 0.0, 1.5);
  float distW = rc - p_waveR;
  float waveFactor = clamp(p_lift * exp(-(distW * distW) / (ww * ww)), 0.0, 1.6) * inFootprint;

  // Tiles already reached by the expanding ripple remain as a calm rebounding wake behind the lifted crest.
  float reached = (1.0 - smoothstep(p_waveR - ww * 0.15, p_waveR + ww * 1.15, rc)) * inFootprint;
  float behindDist = max(p_waveR - rc, 0.0);
  float trailWake = reached * (0.28 + 0.34 * exp(-behindDist / max(ww * 1.8, 0.10)));

  // Inner tiles begin settling flat slightly earlier than outer tiles so the mat clears radially without popping.
  float radialSettle = clamp((p_fade - (1.0 - rc) * 0.18) / 0.82, 0.0, 1.0);
  float activity = clamp(max(max(dipFactor * 0.95, waveFactor * 1.2), trailWake) * radialSettle, 0.0, 1.0);
  if (activity < 0.04) return vec4(0.0);

  // Smooth tile scale-in ahead of wave and gentle shrink-out as radialSettle approaches 0 (zero toon/pixel pop).
  float tileScale = smoothstep(0.04, 0.38, activity) * smoothstep(0.0, 0.65, radialSettle);
  float liftAmount = clamp(waveFactor * 0.86, 0.0, 1.0) * radialSettle;
  float dipAmount = clamp(dipFactor * 0.84 * (1.0 - liftAmount * 0.45), 0.0, 1.0) * radialSettle;
  float restScale = mix(0.80, 1.04, liftAmount) * (1.0 - 0.18 * dipAmount);
  float sizeMod = clamp(restScale * tileScale, 0.0, 1.08);

  float halfCell = stepS * 0.45 * sizeMod;
  float cornerR = halfCell * 0.16;
  vec2 local = uv - cc;

  // Lifted tiles pop clearly upward (+y) exposing a dark underside lip; dipped center tiles compress downward (-y).
  float vShift = stepS * (0.24 * liftAmount - 0.10 * dipAmount);
  vec2 topP = local - vec2(0.0, vShift);
  float dTop = sdRoundBox(topP, vec2(halfCell), cornerR);
  float dBase = sdRoundBox(local, vec2(halfCell * 0.98), cornerR);

  float topA = fillw(dTop, 0.18);
  float underA = fillw(dBase, 0.18) * (1.0 - topA) * step(0.06, liftAmount);

  // Interlocking foam mat weave alternation and top-edge bevel shading.
  float alt = mod(abs(ci.x + ci.y), 2.0);
  float edgeDist = abs(dTop);
  float bevel = 1.0 - smoothstep(0.0, max(stepS * 0.16, PIXEL * 0.9), edgeDist);
  float topLight = clamp(0.50 + 0.50 * (topP.y / max(halfCell, 0.001)), 0.0, 1.0);

  // Authentic two-tone interlocking dojo foam mat checker: alternating tiles carry c0 (primary) and c1 (secondary),
  // compressed center tiles deepen toward c1, and lifted wave-crest tiles flare brightly in c2 (accent).
  vec3 tileTone = mix(c0, c1, 0.82 * alt);
  vec3 foamBase = tileTone * (0.82 + 0.16 * topLight);
  vec3 dipCol = mix(c1, c0, 0.12) * (0.58 + 0.22 * topLight);
  vec3 col = mix(foamBase, dipCol, clamp(dipAmount * 0.90, 0.0, 1.0));
  vec3 crestCol = mix(c2, tileTone, 0.18) * (0.98 + 0.20 * topLight);
  col = mix(col, crestCol, clamp(liftAmount * (0.74 + 0.26 * bevel), 0.0, 1.0));
  col = mix(col, c2, bevel * clamp(liftAmount * 0.85 + 0.10, 0.0, 0.95));

  // Crisp underside thickness lip beneath lifted tiles so lift reads cleanly in both 2D and side-view.
  vec3 underCol = c1 * 0.42;
  float solidA = max(topA, underA);
  vec3 tileRgb = mix(underCol, col, clamp(topA / max(solidA, 0.0001), 0.0, 1.0));

  float glowA = EDGE * 0.40 * liftAmount * halo(max(dTop, 0.0), stepS * 0.45 + 0.03) * (1.0 - smoothstep(0.88, 1.0, length(uv)));
  float bodyAlpha = mix(clamp(0.28 + 0.72 * activity, 0.0, 1.0), 1.0, step(EDGE, 0.2));
  float cover = max(solidA * bodyAlpha, glowA);

  float inkD = min(dTop, dBase) * max(1.0, 0.12 / max(halfCell, 0.001));
  vec3 litCol = inked(tileRgb, inkD);
  vec3 outCol = mix(c2, litCol, clamp(solidA * bodyAlpha / max(cover, 0.0001), 0.0, 1.0));
  return vec4(outCol, cover);
}`,
});

/** Open contour depression imprint for the back landing and twin flanking palm slaps so center foam tiles stay visible. */
export const ukemiSlapDepression = defineShape({
  name: 'ukemi-slap-depression',
  about: 'An open contour depression rim for the landing back and twin flanking palm slaps that indents the mat without hiding the tiles beneath.',
  params: {
    /** Overall radius scale in uv units. */
    scale: 0.48,
    /** Compression strength (1 deeply dipped -> 0 flat). */
    dip: 1.0,
    /** Contour crease rim thickness. */
    rim: 0.075,
    /** Soft glow strength on glowing themes. */
    bloom: 1.0,
  },
  glsl: `vec4 shape(vec2 uv) {
  float s = max(p_scale, 0.01);
  float dip = clamp(p_dip, 0.0, 1.0);
  if (dip < 0.03) return vec4(0.0);

  // Central torso depression ring contour.
  vec2 qt = uv / vec2(s * 0.72, s * 1.02);
  float dTorso = (length(qt) - 1.0) * s * 0.84;

  // Twin flanking angled open-palm slap creases on left and right.
  vec2 qp = vec2(abs(uv.x) - s * 0.90, uv.y + s * 0.14);
  vec2 qpr = rot2(0.42) * qp;
  float dPalm = (length(qpr / vec2(s * 0.46, s * 0.24)) - 1.0) * s * 0.32;

  float dAll = min(dTorso, dPalm);
  float rimW = max(p_rim * s * (0.45 + 0.65 * dip), PIXEL * 0.85);
  float dRim = abs(dAll) - rimW * 0.5;

  float rimA = fillw(dRim, 0.16);
  // Soft inner shadow tint only on glowing themes; flat themes keep the center open so tiles show through cleanly.
  float innerTint = EDGE * 0.28 * dip * fillw(dAll, 0.24);

  vec3 rimCol = mix(c0, c1, 0.38 + 0.48 * dip);
  vec3 tintCol = mix(c0, c2, 0.35) * 0.65;
  float glowA = EDGE * p_bloom * 0.38 * dip * halo(max(dRim, 0.0), rimW * 2.0 + 0.04) * (1.0 - smoothstep(0.90, 1.0, length(uv)));
  float solidA = rimA * mix(0.85 * dip, 1.0, step(EDGE, 0.2));
  float cover = max(max(solidA, innerTint), glowA);

  float inkD = dRim * max(1.0, 0.14 / max(rimW, 0.001));
  vec3 litRim = inked(rimCol, inkD);
  vec3 baseCol = mix(c1, tintCol, clamp(innerTint / max(max(innerTint, glowA), 0.0001), 0.0, 1.0));
  vec3 outCol = mix(baseCol, litRim, clamp(solidA / max(cover, 0.0001), 0.0, 1.0));
  return vec4(outCol, cover);
}`,
});

/** Outward-travelling pressure wave ring and trailing rebound echo across the foam mat. */
export const ukemiPressureRing = defineShape({
  name: 'ukemi-pressure-ring',
  about: 'A crisp circular pressure shock ring with a thin trailing rebound echo that travels outward across a padded mat.',
  params: {
    /** Main pressure crest radius in uv units. */
    radius: 0.5,
    /** Main crest thickness in uv units. */
    width: 0.11,
    /** Trailing echo ring strength (0..1). */
    echo: 0.5,
    /** Soft halo strength on glowing themes. */
    bloom: 1.0,
  },
  glsl: `vec4 shape(vec2 uv) {
  float r = length(uv);
  float w = max(p_width, 0.0001);
  if (p_width < 0.002) return vec4(0.0);

  float dMain = abs(r - p_radius) - max(w * 0.5, PIXEL * 0.75);
  float echoR = p_radius * 0.72;
  float echoW = max(w * 0.36, PIXEL * 0.6);
  float dEcho = p_echo > 0.05 ? abs(r - echoR) - echoW * 0.5 : 1.0;

  float mainA = fillw(dMain, 0.18);
  float echoA = fillw(dEcho, 0.16) * clamp(p_echo, 0.0, 1.0);
  float solidA = max(mainA, echoA);

  float coreBand = 1.0 - clamp(abs(r - p_radius) / max(w * 0.5, 0.001), 0.0, 1.0);
  vec3 mainCol = mix(c0, c1, 0.28 + 0.52 * coreBand);
  vec3 echoCol = mix(c2, c0, 0.55);
  vec3 col = mix(echoCol, mainCol, clamp(mainA / max(solidA, 0.0001), 0.0, 1.0));

  float glowA = EDGE * p_bloom * 0.42 * halo(max(dMain, 0.0), w * 1.5 + 0.03) * (1.0 - smoothstep(0.92, 1.0, r));
  float cover = max(solidA, glowA);

  float inkD = min(dMain, dEcho) * max(1.0, 0.12 / max(w, 0.001));
  vec3 litCol = inked(col, inkD);
  vec3 outCol = mix(c0, litCol, clamp(solidA / max(cover, 0.0001), 0.0, 1.0));
  return vec4(outCol, cover);
}`,
});
