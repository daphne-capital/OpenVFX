// Shapes for tech.valve-amplifier-warmup: machined brass pilot bezel and faceted jewelled pilot lamp.
import { defineShape } from '../core/define.ts';

/** Circular machined brass pilot-lamp bezel with stepped rim and radial knurled grip ticks. */
export const pilotBezel = defineShape({
  name: 'pilot-bezel',
  about: 'A machined circular lamp bezel: c0 outer brass ring, c1 lit inner chamfer, c2 mounting ticks and rim sheen.',
  params: { outer: 0.70, inner: 0.46, ticks: 12, warm: 0.5 },
  glsl: `vec4 shape(vec2 uv) {
  float r = length(uv);
  float ang = atan(uv.y, uv.x);
  // Keep outer radius well inside 1.0 so soft halos never clip quad borders.
  float bandW = max(p_outer - p_inner, 1.5 * PIXEL);
  float midR = p_inner + bandW * 0.5;
  float dRing = abs(r - midR) - bandW * 0.5;

  // Radial machined knurl notches on the outer bevel
  float n = max(floor(p_ticks + 0.5), 4.0);
  float knurl = 0.5 + 0.5 * cos(ang * n);
  float rimPos = clamp((r - p_inner) / max(bandW, 0.01), 0.0, 1.0);

  // Inner chamfer catches warm light from the lamp; outer collar shows subtle knurled contrast
  float innerSheen = 1.0 - smoothstep(0.0, 0.36, rimPos);
  float outerLip = smoothstep(0.64, 0.96, rimPos);
  // Diagonal brushed highlight across upper-left of bezel
  float brush = 0.5 + 0.5 * cos(ang + 2.35);

  vec3 col = mix(c0, c1, innerSheen * (0.42 + 0.45 * p_warm));
  col = mix(col, c2, outerLip * (0.3 + 0.46 * knurl) * (0.55 + 0.45 * brush));
  col *= 0.8 + 0.2 * knurl;

  float haloGlow = EDGE * 0.28 * p_warm * halo(max(dRing, 0.0), 0.13);
  float a = max(fillw(dRing, max(bandW, 0.09)), haloGlow);
  float inkD = dRing * max(1.0, 0.12 / max(bandW * 0.5, 0.001));
  return vec4(inked(col, inkD), a);
}`,
});

/** Faceted domed glass pilot-lamp jewel with bold diamond-cut ridges, tungsten heater arch and curved glass glint. */
export const pilotJewel = defineShape({
  name: 'pilot-jewel',
  about: 'A faceted pilot-lamp jewel dome: c0 main lamp light, c1 deep faceted tint, c2 glowing filament core.',
  params: { radius: 0.54, warm: 0.5, tint: 0.48, facets: 8 },
  glsl: `vec4 shape(vec2 uv) {
  float r = length(uv);
  float d = r - p_radius;
  float rn = clamp(r / max(p_radius, 0.01), 0.0, 1.0);
  float ang = atan(uv.y, uv.x);

  // Crisp 8-facet jewel glass lens cut pattern (high-contrast radial prism wedges)
  float fCount = max(floor(p_facets + 0.5), 4.0);
  float facetWave = abs(cos(ang * fCount * 0.5));
  float facetRing = smoothstep(0.24, 0.92, rn);
  float facetShade = 0.72 + 0.28 * pow(facetWave, 1.4);

  // Glowing horseshoe tungsten heater filament inside the jewel that brightens from standby into warm-up
  vec2 filP = uv - vec2(0.0, -p_radius * 0.04);
  float filR = length(filP);
  float dFil = abs(filR - p_radius * 0.23) - p_radius * 0.065;
  float filArc = smoothstep(-0.35, 0.15, filP.y / max(p_radius, 0.01));
  float filament = (1.0 - smoothstep(-0.02, 0.09, dFil)) * filArc;

  // Inner warm heart and upper-left curved glass specular reflection crescent
  float heart = 1.0 - smoothstep(0.08, 0.44 + 0.26 * p_warm, rn);
  vec2 specP = uv - vec2(-p_radius * 0.26, p_radius * 0.28);
  float spec = (1.0 - smoothstep(p_radius * 0.07, p_radius * 0.24, length(specP))) * (1.0 - smoothstep(0.62, 0.95, rn));

  // Rich non-blown colour blend across facets and dome depth
  vec3 baseCol = mix(c0, c1, clamp(p_tint * 0.65 + facetRing * (0.28 + 0.45 * (1.0 - facetWave)), 0.0, 1.0));
  baseCol *= mix(0.55 + 0.42 * p_warm, 1.0, 1.0 - rn * 0.5) * facetShade;
  float hot = clamp(heart * (0.26 + 0.36 * p_warm) + filament * (0.35 + 0.55 * p_warm) + spec * 0.52, 0.0, 1.0);
  vec3 col = mix(baseCol, c2, hot);

  float a = max(fill(d), EDGE * (0.32 + 0.34 * p_warm) * halo(max(d, 0.0), 0.20));
  return vec4(inked(col, d), a);
}`,
});
