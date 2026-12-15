// Shapes for light.pit-lane-limiter-light: dashboard Fresnel limiter lamp, curved wheel-rim spill arc, and governor LED bar.
import { defineShape } from '../core/define.ts';

/**
 * Recessed motorsport dashboard speed-limiter indicator lamp with chamfered bezel and concentric Fresnel lens.
 * c0 is the glowing Fresnel lens, c1 the metallic instrument bezel collar, and c2 the hot central LED core & glass highlight.
 */
export const dashLamp = defineShape({
  name: 'dash-lamp',
  about: 'A recessed dashboard limiter beacon with a chamfered collar, concentric Fresnel lens rings and hot LED core.',
  params: {
    radius: 0.56,
    bezel: 0.16,
    glowLevel: 0.9,
    bloom: 1,
  },
  glsl: `vec4 shape(vec2 uv) {
  float r = length(uv);
  float a = atan(uv.y, uv.x);

  float outerR = p_radius + p_bezel;
  float dHousing = r - outerR;
  float dLens = r - p_radius;

  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));
  float keep = step(0.8 * px, p_radius);
  float solid = fill(dHousing);
  float haloGlow = EDGE * p_bloom * p_glowLevel * 0.52 * halo(max(dLens, 0.0), 0.26) * (1.0 - smoothstep(0.84, 1.0, r));
  float cover = max(solid, haloGlow) * keep;

  // Concentric Fresnel ridges across the illuminated lens face.
  float fresnel = 0.5 + 0.5 * sin(r * 26.0 / max(p_radius, 0.2));
  float domeShade = smoothstep(0.0, max(p_radius, 0.1), r);
  vec3 lensRgb = mix(c0, c1, clamp(0.1 + 0.2 * fresnel * domeShade + 0.24 * domeShade * domeShade, 0.0, 1.0));
  // Hot LED filament center + small curved glass glint on upper-left lens dome.
  float hotCenter = 1.0 - smoothstep(0.0, max(p_radius * 0.56, 0.05), r);
  float glassGlint = 1.0 - smoothstep(0.0, max(p_radius * 0.24, 0.03), length(uv - vec2(-0.22, 0.24) * p_radius));
  lensRgb = mix(lensRgb, c2, clamp(hotCenter * (0.48 + 0.28 * EDGE) * p_glowLevel + glassGlint * 0.55, 0.0, 1.0));

  // Chamfered metallic dash bezel framing the lens with subtle cardinal grip notches.
  float bezelShade = smoothstep(p_radius, outerR, r);
  float notch = 0.08 * cos(a * 4.0);
  vec3 bezelRgb = mix(c0, c1, clamp(0.55 + 0.38 * bezelShade + notch, 0.0, 1.0));
  float isBezel = smoothstep(-0.015, 0.015, dLens);
  vec3 body = mix(lensRgb, bezelRgb, isBezel);

  // Crisp inner ring seam between lens and bezel.
  float seam = 1.0 - smoothstep(0.0, 0.03, abs(dLens));
  body = mix(body, c1, seam * 0.45);

  vec3 inkedBody = inked(body, dHousing);
  vec3 outRgb = mix(c0, inkedBody, clamp(solid / max(cover, 0.0001), 0.0, 1.0));
  return vec4(outRgb, cover);
}`,
});

/**
 * Wide curved upper rim of a racing steering wheel catching the warm downward light spill from the dashboard lamp.
 * c0 is the shaded wheel rim body, c1 the warm downward lamp spill along the upper crest, and c2 the 12-o'clock racing band.
 */
export const wheelRimArc = defineShape({
  name: 'wheel-rim-arc',
  about: 'The wide curved upper arc of a steering wheel rim illuminated by warm dashboard spill with a 12-o\'clock marker.',
  params: {
    radius: 1.18,
    width: 0.22,
    span: 0.72,
    spill: 0.9,
    bloom: 1,
  },
  thin: 'width',
  glsl: `vec4 shape(vec2 uv) {
  // Circle centre sits well below the quad so a sweeping wide racing steering-wheel arch spans left to right.
  vec2 cPos = vec2(0.0, -1.04);
  vec2 q = uv - cPos;
  float r = length(q);
  float a = atan(q.y, q.x) - 1.5707963; // 0 at 12-o'clock top dead centre

  float halfSpan = clamp(p_span, 0.28, 1.05);
  float aExcess = abs(a) - halfSpan;
  float w = max(p_width * 0.5, 0.001);
  // Smooth rounded grip ends at left and right edges of the visible wheel arch.
  vec2 capOff = vec2(max(aExcess, 0.0) * p_radius, abs(r - p_radius));
  float dRim = (aExcess > 0.0 ? length(capOff) : abs(r - p_radius)) - w;

  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));
  float keep = step(0.65 * px, w);
  float softW = max(p_width * 0.7, 0.036);
  float solid = fillw(dRim, softW);
  // Warm spill glow strongest near 12-o'clock directly under the dash lamp.
  float topSpill = clamp(1.0 - abs(a) / max(halfSpan * 0.94, 0.15), 0.0, 1.0);
  float haloGlow = EDGE * p_bloom * p_spill * 0.52 * halo(max(dRim, 0.0), p_width * 1.45 + 0.04) * (0.25 + 0.75 * topSpill) * (1.0 - smoothstep(0.86, 1.0, max(abs(uv.x), abs(uv.y))));
  float cover = max(solid, haloGlow) * keep;

  // Steering wheel rim lighting: shaded rim body (c0), warm lamp spill crest along the top edge (c1), crisp 12-o'clock racing band (c2).
  float upperEdge = smoothstep(p_radius - w * 0.15, p_radius + w * 0.78, r);
  float flatBand = step(0.46, topSpill * (0.35 + 0.75 * upperEdge) * clamp(p_spill, 0.35, 1.25));
  float softBand = topSpill * (0.28 + 0.72 * upperEdge) * clamp(p_spill, 0.35, 1.25);
  float spillAmt = mix(flatBand, softBand, EDGE);
  vec3 rimCol = mix(c0, c1, clamp(spillAmt, 0.0, 1.0));
  float stripe = 1.0 - smoothstep(0.038, 0.06, abs(a));
  float specKiss = EDGE * topSpill * topSpill * smoothstep(p_radius + w * 0.28, p_radius + w * 0.96, r) * 0.5 * clamp(p_spill, 0.35, 1.25);
  rimCol = mix(rimCol, c2, clamp(max(stripe * 0.95, specKiss), 0.0, 1.0));

  float inkD = dRim * max(1.0, 0.12 / max(w, 0.001));
  vec3 outRgb = mix(c1, inked(rimCol, inkD), clamp(solid / max(cover, 0.0001), 0.0, 1.0));
  return vec4(outRgb, cover);
}`,
});

/**
 * Curved segmented LED speed-governor indicator bar crowning the dashboard limiter lamp.
 * c0 is the active governor LED bars, c1 the flanking hold segments, and c2 the bright centre limit-lock pip.
 */
export const limiterTicks = defineShape({
  name: 'limiter-ticks',
  about: 'A curved arc of segmented cockpit governor LED bars crowning the limiter lamp.',
  params: {
    radius: 0.72,
    width: 0.13,
    count: 7,
    rate: 1,
    bloom: 1,
  },
  thin: 'width',
  glsl: `vec4 shape(vec2 uv) {
  float r = length(uv);
  float a = atan(uv.y, uv.x) - 1.5707963; // 0 at top dead centre

  float arcHalf = 1.25;
  float n = max(floor(p_count + 0.5), 4.0);
  float stepA = (arcHalf * 2.0) / n;
  float idx = floor((a + arcHalf) / stepA);
  float clampedIdx = clamp(idx, 0.0, n - 1.0);
  float centerA = -arcHalf + (clampedIdx + 0.5) * stepA;
  float da = abs(a - centerA);

  // Rounded LED bar segment with crisp inter-segment gaps.
  float segHalfA = stepA * 0.34;
  float dAng = (da - segHalfA) * max(r, 0.25);
  float w = max(p_width * 0.5, 0.001);
  float dRad = abs(r - p_radius) - w;
  float dSeg = length(max(vec2(dAng, dRad), vec2(0.0))) + min(max(dAng, dRad), 0.0);
  float inArc = step(0.0, idx) * step(idx, n - 0.5);

  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));
  float keep = step(0.65 * px, w);
  float softW = max(p_width * 0.9, 0.032);
  float solid = fillw(dSeg, softW) * inArc;
  // Smooth angular envelope so the LED glow softens naturally past the outermost bars without a hard visor cut.
  float glowEnv = 1.0 - smoothstep(arcHalf + 0.04, arcHalf + 0.32, abs(a));
  float haloGlow = EDGE * p_bloom * 0.44 * halo(max(dSeg, 0.0), p_width * 1.15 + 0.025) * glowEnv * (1.0 - smoothstep(0.86, 1.0, r));
  float cover = max(solid, haloGlow) * keep;

  // Discrete per-LED lighting: crisp binary toggle on flat themes (zero muddy half-mix), smooth swell on soft themes.
  float normDist = abs((clampedIdx + 0.5) / n - 0.5) * 2.0; // 0 at centre, 1 at ends
  float wave = 0.5 + 0.5 * cos(normDist * 3.14159 - U * 6.2831853 * p_rate);
  float activeSeg = mix(step(0.5, wave), smoothstep(0.36, 0.64, wave), EDGE);
  float isCenter = 1.0 - smoothstep(0.0, 0.34, normDist);
  vec3 col = mix(c1, c0, activeSeg);
  col = mix(col, c2, clamp(isCenter * (0.35 + 0.35 * EDGE) * activeSeg, 0.0, 1.0));

  float inkD = dSeg * max(1.0, 0.12 / max(w, 0.001));
  vec3 outRgb = mix(col, inked(col, inkD), clamp(solid / max(cover, 0.0001), 0.0, 1.0));
  return vec4(outRgb, cover);
}`,
});
