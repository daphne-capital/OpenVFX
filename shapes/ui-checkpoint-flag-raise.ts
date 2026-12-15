// Shapes for ui.checkpoint-flag-raise: a checkpoint flagpole with lit climb stops and a flashing save glyph.
import { defineShape } from '../core/define.ts';

/**
 * A vertical checkpoint flagpole: grounded base collar, slightly tapered shaft, horizontal stop-notches that light up
 * as the pennant climbs past them, and a top finial orb that pulses when the pennant locks at the peak.
 * c0 is the shaft/base, c1 the lit climb stops and finial collar, c2 the hot finial shine.
 */
export const checkpointPole = defineShape({
  name: 'checkpoint-pole',
  about: 'A checkpoint flagpole with a base footing, climb-stop rings that light up in sequence, and a top finial orb.',
  params: { grow: 1, progress: 0, stops: 3, shaft: 0.048, pulse: 0 },
  thin: '',
  glsl: `vec4 shape(vec2 uv) {
  if (p_grow <= 0.01) return vec4(0.0);
  // Square-unit coordinates: uv.y spans -1..1, uv.x is scaled by quad ASPECT so circles stay round.
  vec2 q = vec2(uv.x * ASPECT, uv.y);
  float px = max(PIXEL, 0.004);
  float w = max(p_shaft, 1.35 * px);

  float yBot = -0.86;
  float yTop = mix(yBot, 0.78, clamp(p_grow, 0.0, 1.0));
  float span = max(yTop - yBot, 0.001);
  float tY = clamp((q.y - yBot) / span, 0.0, 1.0);

  // Slightly tapered vertical pole shaft from base to top.
  float segY = clamp(q.y, yBot, yTop);
  float shaftW = w * mix(1.22, 0.86, tY);
  float dShaft = length(vec2(q.x, q.y - segY)) - shaftW;

  // Grounded base plinth collar at the foot of the pole.
  vec2 bp = abs(q - vec2(0.0, yBot + w * 0.55)) - vec2(w * 2.55, w * 0.65);
  float dBase = length(max(bp, 0.0)) + min(max(bp.x, bp.y), 0.0) - w * 0.25;

  // Top finial orb, growing in once the pole rises and pulsing at peak confirmation.
  float finR = w * (1.75 + 0.4 * p_pulse) * smoothstep(0.18, 0.75, p_grow);
  float dFinial = length(q - vec2(0.0, yTop + finR * 0.55)) - finR;

  // Climb-stop notches along the pole shaft (up to 6 stops).
  float dNotchLit = 10.0;
  float dNotchDim = 10.0;
  float nStops = clamp(floor(p_stops + 0.5), 1.0, 6.0);
  for (int i = 0; i < 6; i++) {
    float fi = float(i);
    if (fi < nStops) {
      float frac = (fi + 1.0) / (nStops + 0.25);
      float ny = mix(yBot + 0.2, 0.78 - 0.12, frac);
      if (ny <= yTop) {
        vec2 np = abs(q - vec2(0.0, ny)) - vec2(w * 1.75, w * 0.34);
        float dn = length(max(np, 0.0)) + min(max(np.x, np.y), 0.0) - w * 0.14;
        if (frac <= p_progress + 0.06) {
          dNotchLit = min(dNotchLit, dn);
        } else {
          dNotchDim = min(dNotchDim, dn);
        }
      }
    }
  }

  float dPole = min(min(dShaft, dBase), dNotchDim);
  float dAccent = min(dNotchLit, dFinial);
  float dAll = min(dPole, dAccent);

  // Measure coverage in square coordinates scaled for thin details so edges stay crisp in all themes.
  float scale = 1.0 / max(w * 2.4, 0.08);
  float bodyCov = fillw(dAll, max(w * 2.6, 0.12));
  float bloom = EDGE * (0.45 + 0.35 * p_pulse) * halo(max(dAccent, 0.0), w * 3.8 + 0.05) * (1.0 - smoothstep(0.82, 1.0, max(abs(uv.x), abs(uv.y))));
  float alpha = max(bodyCov, bloom);

  // Pole shaft colour with subtle highlight ridge, lit climb notches and glowing finial.
  float ridge = EDGE * 0.35 * (1.0 - clamp(abs(q.x) / max(shaftW, 0.001), 0.0, 1.0));
  vec3 shaftRgb = mix(c0, c2, ridge);

  // Finial inner shine when lit or pulsing.
  float finLit = clamp(smoothstep(0.82, 1.0, p_progress) + p_pulse, 0.0, 1.0);
  float finCore = smoothstep(finR * 0.72, 0.0, length(q - vec2(0.0, yTop + finR * 0.55)));
  vec3 finRgb = mix(c1, c2, clamp(finCore * (0.45 + 0.5 * finLit), 0.0, 1.0));

  float isAccent = 1.0 - smoothstep(-0.008, 0.008, dAccent - dPole);
  vec3 rgb = mix(shaftRgb, finRgb, isAccent);

  // Scale distance for ink outline so thin pole stays filled with colour rather than all ink in toon.
  float inkD = dAll * max(1.0, 0.055 / max(w, 0.001));
  vec3 inkedRgb = inked(rgb, inkD);
  vec3 outRgb = mix(c1, inkedRgb, clamp(bodyCov / max(alpha, 0.0001), 0.0, 1.0));
  return vec4(outRgb, alpha);
}`,
});

/**
 * A save confirmation glyph: faceted diamond crest with a bold animated checkmark inside and four cardinal beacon ticks.
 * c0 is the outer diamond frame and beacon ticks, c1 the inner badge body, c2 the bold checkmark and peak glint.
 */
export const saveGlyph = defineShape({
  name: 'save-glyph',
  about: 'A checkpoint save confirmation medallion: faceted diamond frame, bold animated checkmark, and four cardinal flare ticks.',
  params: { open: 1, check: 1, rays: 0.7, ringW: 0.11, flash: 0 },
  thin: '',
  glsl: `float segDist(vec2 p, vec2 a, vec2 b) {
  vec2 pa = p - a;
  vec2 ba = b - a;
  float h = clamp(dot(pa, ba) / max(dot(ba, ba), 1e-5), 0.0, 1.0);
  return length(pa - ba * h);
}

vec4 shape(vec2 uv) {
  if (p_open <= 0.02) return vec4(0.0);
  vec2 p = uv / max(p_open, 0.02);
  float px = max(PIXEL / max(p_open, 0.25), 0.004);

  // Chamfered diamond badge SDF (crisp diamond silhouette with softly bevelled tips).
  float dDia = (abs(p.x) + abs(p.y)) * 0.7071 - 0.56;
  float dCirc = length(p) - 0.7;
  float dBadge = max(dDia, dCirc);

  float rw = max(p_ringW, 1.4 * px);
  float dFrame = abs(dBadge) - rw * 0.5;
  float dFill = dBadge + rw * 0.3;

  // Bold checkmark inside the badge, sweeping on over p_check (0..1).
  float chkW = max(0.072, 1.35 * px);
  vec2 a = vec2(-0.24, 0.02);
  vec2 b = vec2(-0.06, -0.17);
  vec2 c = vec2(0.25, 0.19);
  float t1 = clamp(p_check * 2.4, 0.0, 1.0);
  float t2 = clamp((p_check - 0.35) / 0.65, 0.0, 1.0);
  float dChk1 = t1 > 0.01 ? segDist(p, a, mix(a, b, t1)) - chkW : 10.0;
  float dChk2 = t2 > 0.01 ? segDist(p, b, mix(b, c, t2)) - chkW : 10.0;
  float dCheck = min(dChk1, dChk2);

  // Four cardinal beacon ticks radiating outside the diamond frame.
  vec2 ap = abs(p);
  vec2 axisP = ap.x > ap.y ? vec2(ap.x, ap.y) : vec2(ap.y, ap.x);
  float rayStart = 0.66;
  float rayEnd = rayStart + 0.28 * clamp(p_rays, 0.0, 1.0);
  float dRays = p_rays > 0.04
    ? segDist(axisP, vec2(rayStart, 0.0), vec2(rayEnd, 0.0)) - max(0.042 * p_rays, 1.1 * px)
    : 10.0;

  float dOuter = min(min(dFill, dFrame), dRays);
  float covFill = fill(dFill);
  float covFrame = fillw(dFrame, max(rw * 1.5, 0.12));
  float covRays = fillw(dRays, 0.12);
  float covCheck = fillw(dCheck, max(chkW * 1.8, 0.14));
  float solidCov = max(max(covFill, covFrame), max(covRays, covCheck));

  // Soft neon halo fading cleanly before quad edges.
  float edgeFade = 1.0 - smoothstep(0.84, 1.0, length(uv));
  float bloom = EDGE * (0.5 + 0.45 * p_flash) * halo(max(min(dFrame, dRays), 0.0), 0.22) * edgeFade;
  float alpha = max(solidCov, bloom);

  // Colour layers: inner fill in c1 (primary), frame and ticks in c0 (accent), checkmark in c2 (core).
  // Keep inner fill saturated in flat/pixel themes so the checkmark stays razor-sharp on arrival.
  vec3 baseRgb = mix(c1, c2, clamp(p_flash * 0.2 * EDGE, 0.0, 0.2));
  vec3 rgb = mix(baseRgb, c0, clamp(max(covFrame, covRays), 0.0, 1.0));
  rgb = mix(rgb, c2, clamp(covCheck, 0.0, 1.0));

  // Ink outline around the badge and ticks in toon themes, leaving the checkmark crisp inside.
  float inkD = min(dBadge - rw * 0.5, dRays);
  vec3 inkedRgb = inked(rgb, inkD * 1.15);
  // Keep checkmark crisp even near edges.
  vec3 finalSolid = mix(inkedRgb, c2, covCheck * 0.85);
  vec3 outRgb = mix(c0, finalSolid, clamp(solidCov / max(alpha, 0.0001), 0.0, 1.0));
  return vec4(outRgb, alpha);
}`,
});
