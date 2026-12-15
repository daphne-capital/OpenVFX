// Glass fracture pane shape: a rectangular glass pane with a crisp bevelled rim, diagonal glass reflections,
// and radial + polygonal spiderweb cracks racing outward from the impact point. In flat themes (`solid = 1`),
// cracks, rim and reflections stay crisp at least one art pixel wide while open < 0.85, then snap cleanly to zero
// with no alpha-ghosting or pixel dithering.
import { defineShape } from '../core/define.ts';

export const glassPane = defineShape({
  name: 'glass-pane',
  about:
    'A shattering rectangular glass pane: bevelled glass rim, diagonal reflection bars, and radial + polygonal ' +
    'spiderweb cracks racing outward from the impact point. c0 is the glass tint and edge, c1 the bright fracture ' +
    'core and reflections, c2 the deeper edge shade. Animate reach 0..1 to crack it, then open 0..1 to break it away.',
  params: {
    /** Pane half-width in uv units. */
    width: 0.65,
    /** Pane half-height in uv units. */
    height: 0.85,
    /** Number of radial fracture lines from the impact point. Rounded to a whole number. */
    cracks: 8,
    /** How far the fracture web has raced from impact to the pane edge, 0..1. */
    reach: 1,
    /** Rupture progress, 0..1: 0 intact cracked pane, 1 broken completely away. */
    open: 0,
    /** Translucent body tint on soft themes, 0..1. Ignored when solid is 1. */
    tint: 0.3,
    /** Crack and rim thickness multiplier. Pass the theme's chunk so flat themes read cleanly. */
    line: 1,
    /** 1 draws opaque lines with clean pixel cut-off (for fx.look.solid > 0); 0 draws glowing translucent glass. */
    solid: 0,
    /** Per-play random seed offset, 0..1. */
    phase: 0,
  },
  glsl: `
float glassSeg(vec2 p, vec2 a, vec2 b) {
  vec2 pa = p - a;
  vec2 ba = b - a;
  float h = clamp(dot(pa, ba) / max(dot(ba, ba), 1e-5), 0.0, 1.0);
  return length(pa - ba * h);
}

vec2 glassSpokeDir(float idx, float n, float ph) {
  float h = hash21(vec2(idx, ph));
  float a = ((idx + 0.2 + 0.6 * h) / n - 0.5) * 6.2831853;
  return vec2(cos(a), sin(a));
}

// Distance from origin along unit direction d to the rectangular pane boundary (W, H).
float glassEdgeDist(vec2 d, vec2 halfExt) {
  vec2 ad = max(abs(d), vec2(1e-4));
  return min(halfExt.x / ad.x, halfExt.y / ad.y);
}

vec4 glassOver(vec4 top, vec4 under) {
  float a = top.a + under.a * (1.0 - top.a);
  vec3 c = (top.rgb * top.a + under.rgb * under.a * (1.0 - top.a)) / max(a, 1e-4);
  return vec4(c, a);
}

vec4 shape(vec2 uv) {
  float S = clamp(p_solid, 0.0, 1.0);
  float open = clamp(p_open, 0.0, 1.0);
  float keep = 1.0 - open;
  // In flat/pixel themes, snap cleanly to empty once broken open so no thin dithering lingers.
  if (keep <= mix(0.002, 0.12, S)) return vec4(0.0);

  vec2 halfExt = vec2(max(p_width, 0.05), max(p_height, 0.05));
  vec2 q = abs(uv) - halfExt;
  float dBox = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0);
  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));

  // Inside the pane, 0 at centre, 1 at the pane edge.
  float paneR = max(abs(uv.x) / halfExt.x, abs(uv.y) / halfExt.y);
  float inside = S > 0.5 ? step(dBox, 0.0) : fill(dBox);

  // Radial fracture lines and two polygonal spiderweb cross-crack rings around the impact point.
  float N = max(3.0, floor(p_cracks + 0.5));
  float ph = floor(fract(p_phase) * 89.0) + 1.0;
  float ang = atan(uv.y, uv.x);
  float baseIdx = floor((ang / 6.2831853 + 0.5) * N);

  float dCrack = 9.0;
  for (int j = -1; j <= 1; j++) {
    float i0 = mod(baseIdx + float(j) + N, N);
    float i1 = mod(i0 + 1.0, N);
    vec2 dir0 = glassSpokeDir(i0, N, ph);
    vec2 dir1 = glassSpokeDir(i1, N, ph);
    float edge0 = glassEdgeDist(dir0, halfExt);
    float edge1 = glassEdgeDist(dir1, halfExt);

    float h0 = hash21(vec2(i0 + 17.0, ph + 3.0));
    float h1 = hash21(vec2(i1 + 17.0, ph + 3.0));
    float tip0 = clamp(p_reach * (0.94 + 0.2 * h0), 0.0, 1.0) * edge0;
    float tip1 = clamp(p_reach * (0.94 + 0.2 * h1), 0.0, 1.0) * edge1;

    // Slight angular bend halfway out so radial cracks read like real fractured glass.
    float bendA = (hash21(vec2(i0 + 31.0, ph + 7.0)) - 0.5) * 0.24;
    vec2 mid0 = rot2(bendA) * dir0 * min(tip0, edge0 * (0.44 + 0.12 * h0));
    vec2 end0 = dir0 * tip0;
    dCrack = min(dCrack, glassSeg(uv, vec2(0.0), mid0));
    if (tip0 > length(mid0) + 0.005) {
      dCrack = min(dCrack, glassSeg(uv, mid0, end0));
    }

    // Inner and outer polygonal cross-fracture chords connecting adjacent spokes.
    float rIn0 = edge0 * (0.30 + 0.12 * h0);
    float rIn1 = edge1 * (0.30 + 0.12 * h1);
    if (tip0 >= rIn0 * 0.8 && tip1 >= rIn1 * 0.8) {
      dCrack = min(dCrack, glassSeg(uv, dir0 * min(rIn0, tip0), dir1 * min(rIn1, tip1)));
    }
    float rOut0 = edge0 * (0.64 + 0.14 * h0);
    float rOut1 = edge1 * (0.64 + 0.14 * h1);
    if (tip0 >= rOut0 * 0.8 && tip1 >= rOut1 * 0.8) {
      dCrack = min(dCrack, glassSeg(uv, dir0 * min(rOut0, tip0), dir1 * min(rOut1, tip1)));
    }
  }

  // Soft translucent glass pane body (only when not solid), brighter toward edges and impact.
  float bodyA = (1.0 - S) * inside * p_tint * keep * (0.42 + 0.58 * paneR * paneR);
  vec4 col = vec4(mix(c0, c2, 0.28 * paneR), bodyA);

  // Diagonal glass reflection streaks across the pane face (sleeker in pixel themes so cracks stay dominant).
  float diag = uv.x * 0.78 + uv.y * 0.62;
  float minDim = min(halfExt.x, halfExt.y);
  float sheenScale = PIXEL > 0.0 ? 0.55 : 1.0;
  float sheenW1 = max(0.068 * minDim * keep * sheenScale, 0.55 * PIXEL * S);
  float sheenW2 = max(0.028 * minDim * keep * sheenScale, 0.45 * PIXEL * S);
  float dSheen = PIXEL > 0.0
    ? abs(diag + 0.24 * minDim) - sheenW1
    : min(abs(diag + 0.22 * minDim) - sheenW1, abs(diag - 0.18 * minDim) - sheenW2);
  float sheenOn = step(mix(0.01, 0.35, S), keep);
  float sheenA = inside * (S > 0.5 ? step(dSheen, 0.0) : fillw(dSheen, max(sheenW1 * 2.5, 0.05))) * mix(0.42 * keep, 0.85, S) * sheenOn;
  col = glassOver(vec4(mix(c0, c1, 0.68), sheenA), col);

  // Bold rectangular glass pane border so the window silhouette reads clearly in neon, toon and pixel.
  float rimW = max(0.042 * p_line * keep, 0.9 * PIXEL * S);
  float dRim = abs(dBox + rimW * 0.5) - rimW * 0.5;
  float aaRim = 0.5 * fwidth(dRim) + 1e-5;
  float rimLine = S > 0.5
    ? (PIXEL > 0.0 ? stroke(dBox + rimW * 0.5, rimW * 0.55) : 1.0 - smoothstep(-aaRim, aaRim, dRim))
    : max(fillw(dRim, max(rimW * 2.2, 0.04)), EDGE * 0.6 * halo(max(dRim, 0.0), 0.07));
  float rimA = clamp(rimLine * mix(keep, 1.0, S), 0.0, 1.0);
  col = glassOver(vec4(mix(c0, c2, 0.3), rimA), col);

  // Spiderweb cracks: thickest near the impact star, sharp toward the pane rim.
  float crackW = (0.02 + 0.018 * (1.0 - clamp(paneR, 0.0, 1.0))) * p_line * keep;
  float effCrackW = max(crackW, 0.85 * PIXEL * S);
  float aaCrack = 0.5 * fwidth(dCrack) + 1e-5;
  float crackLine = S > 0.5
    ? (PIXEL > 0.0 ? stroke(dCrack, effCrackW) : 1.0 - smoothstep(effCrackW - aaCrack, effCrackW + aaCrack, dCrack))
    : max(stroke(dCrack, crackW), EDGE * 0.9 * halo(dCrack, crackW * 3.0 + 0.018));
  float crackA = clamp(crackLine * inside * mix(keep, 1.0, S), 0.0, 1.0);
  float hot = 1.0 - smoothstep(0.0, max(effCrackW * 1.1, 0.005), dCrack);
  vec3 crackRgb = mix(c0, c1, clamp(0.45 + 0.55 * hot, 0.0, 1.0));
  col = glassOver(vec4(crackRgb, crackA), col);

  // Subtle ink outline on the outer pane rim only in outlined themes.
  float inkD = dBox * max(1.0, 0.09 / max(rimW, 1e-4));
  vec3 finalRgb = rimA > 0.3 && crackA < 0.35 ? inked(col.rgb, inkD) : col.rgb;
  return vec4(finalRgb, col.a);
}
`,
});
