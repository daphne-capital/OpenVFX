// Breathing curtain wall shadow shapes: slanted window-pane light spill and parted billowing curtain shadows.
import { defineShape } from '../core/define.ts';

/**
 * Projected window-pane light patch cast onto a wall behind parted breathing curtains.
 * Features perspective-slanted window bounds, crisp cross-mullion shadow bars, and breathing luminance.
 * c0 is window pane base spill (primary), c1 is sunlit inner shaft & mullion rim (accent), c2 is hot upper highlight (core/accent).
 */
export const curtainWindowLight = defineShape({
  name: 'curtain-window-light',
  about: 'A slanted window-pane light projection cast across a wall with cross mullions that pulses as curtains breathe over it; c0 base spill, c1 pane glow, c2 upper highlight.',
  params: { folds: 5, swell: 1, rate: 2, slant: 0.28, sheer: 0.65, recol: 0, solid: 0, phase: 0 },
  glsl: `vec4 shape(vec2 uv) {
  float tau = 6.2831853;
  float ph = U * tau * p_rate + p_phase * tau;
  float breath = 0.5 - 0.5 * cos(ph);
  float swellC = clamp(p_swell, 0.2, 1.8);
  float sheerC = clamp(p_sheer, 0.15, 1.0);
  float flatMode = max(p_solid, step(EDGE, 0.2));

  // Slanted projection across the wall, widening subtly downward like moonlight or streetlamp angled through a window.
  float persp = 1.0 - 0.09 * uv.y;
  float sx = (uv.x - p_slant * (0.32 * uv.y + 0.10)) / max(persp, 0.55);
  vec2 wp = vec2(sx, uv.y);

  // Subtle wall-light breath: expands slightly on exhale and contracts slightly on inhale.
  float winW = 0.84 - 0.04 * breath * swellC;
  float winH = 0.84;
  vec2 q = abs(wp) - (vec2(winW, winH) - vec2(0.04));
  float dWin = length(max(q, vec2(0.0))) + min(max(q.x, q.y), 0.0) - 0.04;

  float edgeMask = (1.0 - smoothstep(0.93, 0.995, abs(uv.x))) * (1.0 - smoothstep(0.93, 0.995, abs(uv.y)));
  float bodyFill = fill(dWin) * edgeMask;
  float rimHalo = (1.0 - flatMode) * EDGE * 0.28 * halo(max(dWin, 0.0), 0.13) * edgeMask;

  // Architectural window mullions: centre vertical sash bar + two horizontal muntin bars for 2x3 panes.
  float vBar = abs(wp.x) - 0.042;
  float hBar1 = abs(wp.y - 0.24) - 0.038;
  float hBar2 = abs(wp.y + 0.28) - 0.038;
  float dMullion = min(vBar, min(hBar1, hBar2));
  float mullionCut = fill(dMullion);

  // Inner window frame border shadow so the projected window silhouette reads crisply.
  float frameRim = smoothstep(-0.075, -0.015, dWin);

  // Flat themes: solid 0/1 alpha with cleanly carved dark mullion gaps (zero hazy alpha).
  float flatPane = bodyFill * (1.0 - step(0.5, mullionCut));
  float breathDim = 1.0 - 0.24 * breath * min(swellC, 1.4);
  float softBody = bodyFill * (0.64 + 0.30 * sheerC) * breathDim * (1.0 - 0.88 * mullionCut);
  float softAlpha = max(softBody, rimHalo * breathDim);
  float cover = mix(softAlpha, step(0.5, flatPane), flatMode);
  if (cover <= 0.0005) return vec4(c0, 0.0);

  // Diagonal light gradient across the panes (strongest upper-center, softer lower edges).
  float topGrad = smoothstep(-0.88, 0.80, uv.y - p_slant * 0.25 * wp.x);
  float centerShaft = exp(-wp.x * wp.x * 2.2) * (0.45 + 0.55 * sheerC);
  float paneLight = clamp(0.28 + 0.44 * topGrad + 0.36 * centerShaft * (1.0 - 0.35 * breath), 0.0, 1.0);
  float celLight = smoothstep(0.38, 0.44, paneLight) * 0.52 + smoothstep(0.72, 0.78, paneLight) * 0.48;
  float shade = mix(paneLight, celLight, flatMode);

  float baseGain = mix(0.76, 0.90, p_recol);
  vec3 col = mix(c0 * baseGain, c1, smoothstep(0.20, 0.70, shade));
  col = mix(col, c2, smoothstep(0.64, 0.95, shade) * (0.42 + 0.46 * sheerC));
  col = mix(col, c0 * 0.48, frameRim * 0.35);
  col = mix(col, c0 * 0.22, mullionCut * (1.0 - flatMode) * 0.78);

  vec3 filledCol = inked(col, dWin);
  vec3 rgb = mix(c1 * 0.86, filledCol, clamp(bodyFill / max(cover, 0.0001), 0.0, 1.0));
  return vec4(rgb, cover);
}`,
});

/**
 * Parted, hanging curtain shadow drapes cast across a wall that slowly inhale (swell inward and billow out)
 * and exhale (recede and part open to reveal the lit window panes).
 * Pinned along a top valance rod, billowing widest across the mid-lower belly, with scalloped lifting hems.
 * c0 is deep fold shadow trough (secondary), c1 is pleated shadow body (primary), c2 is backlit sheer inner edge (accent).
 */
export const curtainWallShadow = defineShape({
  name: 'curtain-wall-shadow',
  about: 'Parted vertical curtain shadows cast on a wall that swell inward and billow on inhale then recede on exhale; c0 deep shadow troughs, c1 mid folds, c2 backlit sheer edges.',
  params: { folds: 5, swell: 1, rate: 2, slant: 0.28, sheer: 0.65, recol: 0, solid: 0, phase: 0 },
  glsl: `vec4 shape(vec2 uv) {
  float tau = 6.2831853;
  float ph = U * tau * p_rate + p_phase * tau;
  float breath = 0.5 - 0.5 * cos(ph);
  float swellC = clamp(p_swell, 0.2, 1.8);
  float sheerC = clamp(p_sheer, 0.15, 1.0);
  float flatMode = max(p_solid, step(EDGE, 0.2));

  // Normalized drop from top curtain rod (0) to bottom hem (1).
  float yNorm = clamp((0.84 - uv.y) / 1.66, 0.0, 1.0);
  // Lung-like billow curve: pinned at the top rod, puffing widest through the mid-lower belly.
  float belly = sin(yNorm * 2.85) * (0.25 + 0.75 * yNorm);
  float ripple = sin(yNorm * 4.2 - ph);
  float swayWave = sin(yNorm * 3.1 + ph);

  // Slanted wall cast-shadow shear plus gentle lateral draft sway.
  float persp = 1.0 - 0.09 * uv.y;
  float slantShift = p_slant * (0.32 * uv.y + 0.10);
  float swayShift = 0.055 * swellC * belly * ripple;
  float cx = (uv.x - slantShift - swayShift) / max(persp, 0.55);

  // Breathing drape geometry: two parted curtain panels framing the glowing window centre + top rod valance.
  // On exhale (breath = 0), panels relax back revealing a wide arched window parting.
  // On inhale (breath = 1), panels swell dramatically inward (closing the parting) AND billow outward at the sides!
  float sideSign = cx >= 0.0 ? 1.0 : -1.0;
  float asym = 0.03 * sideSign * sin(ph + 0.9) * swellC;
  float archCurve = sin(clamp(yNorm * 1.12, 0.0, 1.0) * 2.55) * (0.55 + 0.45 * yNorm);
  float baseGap = 0.05 + (0.31 + 0.08 * sheerC) * archCurve;
  float inhaleClose = (0.17 + 0.09 * belly) * swellC * breath;
  float innerGap = max(0.035, baseGap - inhaleClose + 0.025 * swayWave * swellC * sideSign + asym);

  // Outer curtain edge flares slightly toward the floor and puffs outward on inhale.
  float outerEdge = 0.80 + 0.055 * yNorm + (0.085 * belly * breath + 0.035 * swayWave) * swellC;

  // Vertical drapery pleats compressed into each hanging panel.
  float panelSpan = max(outerEdge - innerGap, 0.18);
  float panelT = clamp((abs(cx) - innerGap) / panelSpan, 0.0, 1.0);
  float kFreq = p_folds * 3.1415926;
  float foldArg = panelT * kFreq * 0.95 + 0.35 * sin(yNorm * 3.5 + ph) * swellC * 0.5 + sideSign * 0.4;
  float pleat = 0.5 + 0.5 * cos(foldArg);
  float subCrease = 0.5 + 0.5 * sin(foldArg * 2.0 - yNorm * 2.4 + ph);

  // Top curtain rod valance + scalloped bottom hem that lifts upward as the curtain inhales!
  float yTop = 0.84 + 0.01 * cos(cx * kFreq);
  float hemLift = 0.068 * pleat + (0.095 * breath * (0.4 + 0.6 * pleat) + 0.028 * ripple) * swellC;
  float yBot = -0.80 + hemLift;

  // Panel SDF (left & right parted panels).
  float dxPanel = max(innerGap - abs(cx), abs(cx) - outerEdge);
  float dyPanel = max(uv.y - yTop, yBot - uv.y);
  float dPanels = length(max(vec2(dxPanel, dyPanel), vec2(0.0))) + min(max(dxPanel, dyPanel), 0.0) - 0.018;

  // Top gathered valance header connecting both curtains across the curtain rod.
  float valBot = 0.68 + 0.028 * cos(cx * kFreq * 1.4) + 0.018 * breath * swellC;
  float dxVal = abs(cx) - (outerEdge - 0.01);
  float dyVal = max(uv.y - yTop, valBot - uv.y);
  float dValance = length(max(vec2(dxVal, dyVal), vec2(0.0))) + min(max(dxVal, dyVal), 0.0) - 0.015;

  float dCurtain = min(dPanels, dValance);

  float edgeMask = (1.0 - smoothstep(0.93, 0.995, abs(uv.x))) * (1.0 - smoothstep(0.93, 0.995, abs(uv.y)));
  float bodyFill = fill(dCurtain) * edgeMask;
  if (bodyFill <= 0.0005) return vec4(c0, 0.0);

  // Fold shadow depth: deeper in the troughs and on inhale, lighter/sheerer along the inner backlit parting edge.
  float innerBacklit = 1.0 - smoothstep(0.0, 0.24, abs(cx) - innerGap);
  float breatheThick = 0.24 * breath * (0.4 + 0.6 * belly) * min(swellC, 1.5);
  float thick = clamp(pleat * 0.74 + subCrease * 0.16 + breatheThick - 0.26 * sheerC * (0.45 + 0.55 * innerBacklit), 0.0, 1.0);

  // Subtle woven voile grain in soft themes.
  float weave = 0.5 + 0.5 * sin(cx * 56.0 + pleat * 2.4) * sin(uv.y * 44.0);
  float weaveDelta = (1.0 - flatMode) * 0.05 * (weave - 0.5);

  // Crisp backlit grazing edge along the parted opening and scalloped hem so the silhouette pops on dark & light walls.
  float edgeRim = smoothstep(-0.08, -0.015, dCurtain);
  float backlitEdge = clamp(innerBacklit * (0.45 + 0.55 * sheerC) + edgeRim * 0.45, 0.0, 1.0);

  // Flat themes: crisp 3-step cel drapery bands (deep shadow trough, mid curtain body, backlit rim) with solid 1.0 alpha.
  float celThick = smoothstep(0.30, 0.36, thick) * 0.5 + smoothstep(0.64, 0.70, thick) * 0.5;
  float shade = mix(clamp(thick + weaveDelta, 0.0, 1.0), celThick, flatMode);

  // Moody dark shadow troughs (c0 = secondary), translucent mid folds (c1 = primary), luminous backlit edge (c2 = accent).
  float troughScale = mix(0.22, 0.44, p_recol);
  float midScale = mix(0.56, 0.88, p_recol);
  float sheerScale = mix(0.90, 1.0, p_recol);

  vec3 troughCol = c0 * troughScale;
  vec3 midCol = c1 * midScale;
  vec3 sheerCol = c2 * sheerScale;

  vec3 drapeCol = mix(sheerCol, midCol, smoothstep(0.14, 0.48, shade));
  drapeCol = mix(drapeCol, troughCol, smoothstep(0.46, 0.82, shade));
  drapeCol = mix(drapeCol, sheerCol, backlitEdge * (0.42 + 0.34 * sheerC));

  // Soft themes: denser shadow in the deep folds, gauzy translucency along sheer edges; flat themes stay strictly solid 1.0.
  float softAlpha = mix(0.58 + 0.36 * (1.0 - sheerC * 0.55), 0.96, smoothstep(0.18, 0.70, thick));
  float alpha = mix(bodyFill * softAlpha, step(0.5, bodyFill), flatMode);

  vec3 rgb = inked(drapeCol, dCurtain);
  return vec4(rgb, alpha);
}`,
});
