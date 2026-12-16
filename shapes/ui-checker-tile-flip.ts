// Checkerboard tile-flip shape: a square grid of alternating tiles that physically turn over and swap colour.
import { defineShape } from '../core/define.ts';

/**
 * A square grid of alternating tiles (checkerboard parity) that flip on their axis in a travelling wave.
 * Half-cycle 1 (phase 0..0.5) flips horizontally along +dir; half-cycle 2 (phase 0.5..1) flips vertically back along
 * -dir, returning seamlessly to the starting colours at phase 1.
 *
 * Mode 0 draws the solid tiles: c0 and c1 are the two alternating faces (swapping at each 90-degree turn), c2 lights
 * the turning edge. Mode 1 draws the crisp inset trim border inside each tile: c0 is the trim colour, c1 is the hot
 * highlight at the mid-flip edge, c2 is a subtle secondary tint.
 */
export const checkerTiles = defineShape({
  name: 'checker-tiles',
  about: 'A checkerboard grid of alternating square tiles that flip over and swap colour in a wave.',
  params: {
    cells: 4,
    fit: 0.12,
    trim: 0.18,
    mode: 0,
    dirx: 0.7071,
    diry: 0.7071,
    phase: 0,
    stagger: 0.72,
    snap: 0.42,
    shrink: 1,
    calm: 0,
    flip0: 0,
    axis0: 0,
    jitter: 0,
  },
  glsl: `float toneStep(float lo, float hi, float x) {
  return EDGE > 0.2 ? smoothstep(lo, hi, x) : step(0.5 * (lo + hi), x);
}

vec4 shape(vec2 uv) {
  float n = max(2.0, p_cells);
  float span = 0.88;
  float pitch = 2.0 * span / n;
  vec2 g = (uv + span) / pitch;
  vec2 cell = clamp(floor(g), 0.0, n - 1.0);
  vec2 cc = cell + 0.5 - 0.5 * n;
  vec2 lp = g - cell - 0.5;

  // Checkerboard parity: 0 for even squares, 1 for odd squares.
  float parity = step(0.25, fract((cell.x + cell.y) * 0.5));
  if (p_flip0 > 0.5) {
    parity = 1.0 - parity;
  }

  // Two half-cycles per loop: 0..0.5 flips A -> B, 0.5..1 flips B -> A on the perpendicular axis.
  float halfIdx = step(0.5, p_phase);
  float h = fract(p_phase * 2.0);
  if (p_phase >= 0.9999) {
    halfIdx = 1.0;
    h = 1.0;
  }

  vec2 dir = vec2(p_dirx, p_diry);
  float maxProj = max(0.5 * (n - 1.0) * (abs(dir.x) + abs(dir.y)), 0.001);
  float along = clamp(0.5 + 0.5 * dot(cc, dir) / maxProj, 0.0, 1.0);
  float wavePos = halfIdx > 0.5 ? 1.0 - along : along;

  // Tiny per-tile timing variation from the play's seed so each play feels organic and distinct.
  float tileRnd = hash21(cell + vec2(fract(p_jitter * 13.7) * 19.0, fract(p_jitter * 29.3) * 17.0));
  float turnDur = clamp(p_snap, 0.1, 0.82);
  float maxDelay = max(0.02, 0.86 - turnDur);
  float tStart = clamp(wavePos * p_stagger * maxDelay + (tileRnd - 0.5) * 0.07 * p_stagger, 0.0, maxDelay);
  float kRaw = clamp((h - tStart) / turnDur, 0.0, 1.0);
  float k = kRaw * kRaw * (3.0 - 2.0 * kRaw);

  float ang = 3.14159265 * k;
  float turning = sin(ang);
  float faceScale = p_calm > 0.5 ? 1.0 : max(abs(cos(ang)), 0.06);
  float liftScale = p_calm > 0.5 ? 1.0 : 1.0 + 0.06 * turning;
  float horiz = abs(halfIdx - p_axis0);
  vec2 scaleXY = horiz < 0.5 ? vec2(faceScale, liftScale) : vec2(liftScale, faceScale);

  // Release shrink: soft styles ease alpha smoothly (no snap flash), flat styles cut cleanly (no ghost specks).
  float sc = clamp(p_shrink * 1.45 - 0.45 * along, 0.0, 1.0);
  float alive = EDGE > 0.2 ? smoothstep(0.05, 0.45, sc) : step(0.22, sc);
  float gapEff = max(p_fit, 1.35 * PIXEL / pitch);
  float hw = 0.5 * (1.0 - gapEff) * (p_calm > 0.5 && EDGE > 0.2 ? 1.0 : sc);
  vec2 halfBox = hw * scaleXY;
  float cr = min(0.12 * hw, min(halfBox.x, halfBox.y) * 0.45);

  vec2 q = abs(lp) - halfBox + cr;
  float d = (length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - cr) * pitch;

  if (p_mode > 0.5) {
    // Mode 1: bold recessed inset frame well inside each tile's edge, flipping in lockstep with the tile.
    float inset = hw * 0.17;
    vec2 outerBox = max(halfBox - vec2(inset * scaleXY.x, inset * scaleXY.y), vec2(0.005));
    float trimW = max(hw * p_trim, 1.25 * PIXEL / pitch);
    vec2 innerBox = max(outerBox - vec2(trimW * scaleXY.x, trimW * scaleXY.y), vec2(0.0));
    float crOut = min(0.08 * hw, min(outerBox.x, outerBox.y) * 0.45);
    float crIn = min(0.05 * hw, min(innerBox.x, innerBox.y) * 0.45);

    vec2 qo = abs(lp) - outerBox + crOut;
    float dOut = (length(max(qo, 0.0)) + min(max(qo.x, qo.y), 0.0) - crOut) * pitch;
    vec2 qi = abs(lp) - innerBox + crIn;
    float dIn = (length(max(qi, 0.0)) + min(max(qi.x, qi.y), 0.0) - crIn) * pitch;
    float hasHole = step(0.03, innerBox.x) * step(0.03, innerBox.y);
    float dFrame = hasHole > 0.5 ? max(dOut, -dIn) : dOut;

    float hot = p_calm > 0.5 ? 0.0 : toneStep(0.45, 0.94, turning) * 0.72;
    vec3 col = mix(c0, c1, hot);
    float bandUv = clamp(trimW * pitch * 0.45, 0.012, 0.055);
    float body = fillw(dFrame, bandUv) * alive;
    float spill = p_calm > 0.5 ? 0.0 : EDGE * 0.25 * turning * halo(max(dFrame, 0.0), 0.22 * pitch) * smoothstep(0.25, 0.65, sc);
    return vec4(col, max(body, spill));
  }

  // Mode 0: solid alternating square faces that swap colour at 90 degrees.
  float beforeB = abs(parity - halfIdx);
  float afterB = 1.0 - beforeB;
  float isB = p_calm > 0.5
    ? (EDGE > 0.2 ? mix(beforeB, afterB, k) : step(0.5, mix(beforeB, afterB, k)))
    : (k < 0.5 ? beforeB : afterB);

  vec3 face = mix(c0, c1, isB);
  float shade = (EDGE > 0.2 && p_calm < 0.5) ? 0.14 * (lp.y - lp.x) * cos(ang) : 0.0;
  face = clamp(face * (1.0 + shade), 0.0, 1.0);
  float edgeGlow = p_calm > 0.5 ? 0.0 : toneStep(0.4, 0.94, turning) * 0.72;
  vec3 col = mix(face, c2, edgeGlow);

  float minSpanUv = 2.0 * min(halfBox.x, halfBox.y) * pitch;
  float inkD = d * max(1.0, 0.14 / max(minSpanUv, 0.02));
  float body = fillw(d, 0.45 * pitch) * alive;
  float spill = p_calm > 0.5 ? 0.0 : EDGE * 0.28 * (0.2 + 0.8 * turning) * halo(max(d, 0.0), 0.28 * pitch) * smoothstep(0.25, 0.65, sc);
  return vec4(inked(col, inkD), max(body, spill));
}`,
});
