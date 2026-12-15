// Shapes for vehicle.tyre-compound-stripes: a spinning racing slick tyre with ribbed sidewall and multi-spoke alloy
// rim, plus the sweeping unbroken compound paint stripe with glossy lacquer cure reflection.
import { defineShape } from '../core/define.ts';

/**
 * A rotating racing slick tyre and alloy rim: black/tinted sidewall rubber with subtle spinning tread/rib markings,
 * outer rim bead, N rotating alloy spokes, recessed brake backing and a centre-lock hub nut. Fits inside 0.82 of quad.
 * Paint with color 'secondary', color2 'primary', color3 'accent'. With `whole` 1 (recoloured), rubber uses c0 directly.
 */
export const tyreWheel = defineShape({
  name: 'vehicle-tyre-wheel',
  about: 'A spinning racing slick tyre with ribbed sidewall, alloy rim, spokes and centre-lock hub nut.',
  params: { rot: 0, spokes: 5, shrink: 1, whole: 0, px: 0 },
  thin: 'shrink',
  glsl: `vec4 shape(vec2 uv) {
  if (p_shrink <= 0.04) return vec4(c0, 0.0);
  float sc = 1.0 / max(p_shrink, 0.15);
  vec2 p = uv * sc;
  float r = length(p);
  float ang = atan(p.y, p.x + 1e-5) - p_rot;
  float hard = step(0.5, p_px);
  float soft = smoothstep(0.15, 0.4, EDGE);

  // Outer slick tyre carcass (r from 0.42 to 0.80).
  float dOuter = (r - 0.8) / sc;
  float dTyre = max(dOuter, (0.42 - r) / sc);
  float fTyre = mix(fillw(dTyre, 0.14), step(dTyre, 0.0), hard);

  // Alloy wheel rim lip, N rotating spokes, and centre-lock hub flange.
  float dRim = (abs(r - 0.41) - 0.048) / sc;
  float dHubRing = (r - 0.19) / sc;
  float dCenterNut = (r - 0.125) / sc;

  float sp = clamp(floor(p_spokes + 0.5), 3.0, 8.0);
  float sector = 6.2831853 / sp;
  float aFold = abs(mod(ang + sector * 0.5, sector) - sector * 0.5);
  float dSpoke = max(r * sin(aFold) - 0.038, max(0.15 - r, r - 0.42)) / sc;
  float dSpokesHub = min(dHubRing, dSpoke);
  float dAccentMetal = min(dRim, dCenterNut);
  float fSpokes = mix(fillw(dSpokesHub, 0.12), step(dSpokesHub, 0.0), hard);
  float fAccentMetal = mix(fillw(dAccentMetal, 0.12), step(dAccentMetal, 0.0), hard);

  // Subtle spinning sidewall radial ribs so the wheel's rotation and deceleration read unmistakably.
  float ribWave = 0.5 + 0.5 * cos(ang * 12.0);
  float treadGroove = smoothstep(0.72, 0.79, r) * (0.5 + 0.5 * cos(ang * 18.0));
  float ribShade = mix(0.08 * ribWave + 0.12 * treadGroove, 0.1 * step(0.65, ribWave), 1.0 - soft);

  // Tyre sidewall rubber colour: deep c0-tinted ink by default, full c0 shade when recoloured.
  vec3 rubber = mix(INK, c0, 0.46 + ribShade);
  if (p_whole > 0.5) {
    rubber = c0 * (0.56 + 0.28 * (1.0 - smoothstep(0.42, 0.8, r)) + ribShade);
  }
  vec3 metal = mix(c1, c0, 0.18);

  vec3 col = inked(rubber, dTyre);
  float a = fTyre;
  col = mix(col, inked(metal, dSpokesHub * 1.4), fSpokes);
  a = max(a, fSpokes);
  col = mix(col, inked(c2, dAccentMetal * 1.4), fAccentMetal);
  a = max(a, fAccentMetal);

  float dAll = min(min(dTyre, dSpokesHub), dAccentMetal);
  float glowA = soft * EDGE * 0.36 * p_shrink * halo(max(dAll, 0.0), 0.11);
  vec3 outCol = mix(mix(c0, c2, 0.5), col, a);
  return vec4(outCol, max(a, glowA));
}`,
});

/**
 * An unbroken painted tyre compound ring that sweeps 0..360 deg around the spinning sidewall from the brush touch
 * point, then dries with a moving glossy specular band. Fits strictly inside 0.80 of the quad.
 * Paint with color 'primary', color2 'accent', color3 'core' (or 'primary' when own-recoloured).
 */
export const tyreCompoundRing = defineShape({
  name: 'vehicle-tyre-compound-ring',
  about: 'A sweeping unbroken sidewall compound paint stripe that cures with a glossy specular band.',
  params: { radius: 0.62, width: 0.11, sweep: 1, start: 0.5, gloss: 0, shine: 1, shrink: 1, px: 0 },
  thin: 'width',
  glsl: `vec4 shape(vec2 uv) {
  if (p_width <= 0.001 || p_sweep <= 0.005 || p_shrink <= 0.04) return vec4(c0, 0.0);
  float sc = 1.0 / max(p_shrink, 0.15);
  vec2 p = uv * sc;
  float r = length(p);
  float hard = step(0.5, p_px);
  float soft = smoothstep(0.15, 0.4, EDGE);

  // Angle measured counter-clockwise from brush touch point p_start in [0, 1).
  float ang = atan(p.y, p.x + 1e-5);
  float rel = fract((ang - p_start) / 6.2831853);
  float arcSpan = clamp(p_sweep, 0.0, 1.0);

  // Smoothly join start and end once sweep reaches full circle (no seam notch!).
  float inArc = 1.0;
  if (arcSpan < 0.995) {
    float leadEdge = arcSpan - rel;
    float tailEdge = rel;
    float edgeSoft = mix(0.014, 0.002, hard);
    inArc = smoothstep(0.0, edgeSoft, leadEdge) * smoothstep(0.0, edgeSoft, tailEdge + 0.004);
  }

  float w = max(p_width, hard * max(PIXEL * 1.15, 0.018));
  float dBand = (abs(r - p_radius) - w * 0.5) / sc;
  float fBand = mix(fillw(dBand, 0.12), step(dBand, 0.0), hard) * inArc;

  // Bold inner compound accent pinstripe hugging the main sidewall band (strong c1 accent share).
  float innerR = p_radius - w * 0.24;
  float dLip = (abs(r - innerR) - max(w * 0.32, 0.016)) / sc;
  float fLip = mix(fillw(dLip, 0.1), step(dLip, 0.0), hard) * fBand;

  // Moving glossy lacquer reflection sweep gliding across the cured paint band.
  float glossAng = p_gloss * 6.2831853;
  float gCos = max(0.0, cos(ang - glossAng));
  float glossSpec = pow(gCos, 4.5) * smoothstep(0.32, 0.95, arcSpan) * clamp(p_shine, 0.2, 2.0);
  float gBand = mix(glossSpec, step(0.55, glossSpec) * 0.85, 1.0 - soft);

  // Crisp rounded leading wet-paint stroke head while the compound ring is laying down.
  float tipOn = step(arcSpan, 0.985) * smoothstep(0.02, 0.08, arcSpan);
  float leadDist = length(p - vec2(cos(p_start + arcSpan * 6.2831853), sin(p_start + arcSpan * 6.2831853)) * p_radius) / sc;
  float dTip = leadDist - (w * 0.54) / sc;
  float fTip = mix(fillw(dTip, 0.12), step(dTip, 0.0), hard) * tipOn;

  float inkScale = max(1.0, 0.12 / max(w, 0.006));
  vec3 baseCol = mix(c0, c1, fLip * 0.92);
  baseCol = mix(baseCol, c2, clamp(gBand * 0.72, 0.0, 0.85));
  vec3 col = inked(baseCol, dBand * inkScale);
  col = mix(col, c2, fTip * 0.9);
  float a = max(fBand, fTip);

  float glowA = soft * EDGE * (0.42 + 0.24 * gBand) * p_shrink * inArc * halo(max(dBand, 0.0), 0.11);
  vec3 outCol = mix(mix(c0, c1, 0.5), col, a);
  return vec4(outCol, max(a, glowA));
}`,
});
