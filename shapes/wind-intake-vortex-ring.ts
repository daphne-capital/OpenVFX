// Shapes for wind.intake-vortex-ring: a circular jet-engine intake cowl with spinning fan vanes,
// a wet concrete apron pooling suction ripples beneath it, and the humid dawn condensation funnel
// that tightens from a thin white thread into a standing vortex column.
//
// All constructs are strictly WGSL-portable (no discard, while, break, isnan, isinf, or loops > 8 steps).
import { defineShape } from '../core/define.ts';

const OVER_GLSL = `
vec4 vortexOver(vec4 top, vec4 under) {
  float a = top.a + under.a * (1.0 - top.a);
  vec3 c = (top.rgb * top.a + under.rgb * under.a * (1.0 - top.a)) / max(a, 1e-4);
  return vec4(c, a);
}`;

/** Circular jet-engine intake cowl with spinning fan blades, central spinner cone, and gleaming intake lip. */
export const engineIntake = defineShape({
  name: 'engine-intake',
  about:
    'A circular turbine intake mouth with recessed c0 cowl and fan blades, c1 inner suction haze, and a ' +
    'gleaming c2 beveled intake lip and spinner highlight.',
  params: {
    /** Cumulative rotation angle in radians as the fan spools up. */
    angle: 0.0,
    /** Number of fan blades (6..16). */
    vanes: 10.0,
    /** Spool-up condensation intensity at the intake lip (0..1.85). */
    humid: 1.0,
    /** 1 for flat/solid themes, 0 for soft themes. */
    solid: 0,
  },
  thin: '',
  glsl: `${OVER_GLSL}
vec4 shape(vec2 uv) {
  const float TURN = 6.2831853;
  float S = clamp(p_solid, 0.0, 1.0);
  float vanes = clamp(floor(p_vanes + 0.5), 6.0, 16.0);
  float hum = clamp(p_humid, 0.0, 2.0);

  // Slightly foreshortened upward tilt so the circular intake mouth faces forward-down toward the apron.
  vec2 p = vec2(uv.x, uv.y * 1.08);
  float r = length(p);
  float rOut = 0.88;
  float rIn = 0.66;
  float dOut = r - rOut;
  float dIn = r - rIn;

  float bodyA = fillw(dOut, 0.35);
  if (bodyA < 0.002) return vec4(0.0);

  // Outer metallic turbine nacelle cowl: contoured cylindrical bevel in c0 with gleaming c2 upper-arch & lip rim.
  float ang = atan(p.y, p.x);
  float lipT = clamp((r - rIn) / max(rOut - rIn, 1e-4), 0.0, 1.0);
  float topLight = 0.5 + 0.5 * sin(ang);
  vec3 cowlCol = mix(c0 * 0.56, c0 * 0.94, 0.35 + 0.65 * topLight);
  // Subtle machined intake cowl bevel ridge around mid-wall.
  float ridge = 1.0 - smoothstep(0.0, 0.20, abs(lipT - 0.52));
  cowlCol = mix(cowlCol, c2 * 0.85, ridge * 0.35);
  // Crisp gleaming metallic intake lip along the inner bevel (c2 accent highlight).
  float lipBand = 1.0 - smoothstep(0.0, 0.36, lipT);
  cowlCol = mix(cowlCol, c2, clamp(lipBand * 0.86 + (1.0 - lipT) * 0.22, 0.0, 0.96));
  vec4 outCol = vec4(inked(cowlCol, dOut), bodyA);

  // Recessed intake throat with spinning radial fan blades.
  float throatA = fillw(dIn, 0.24);
  float bladePhase = (ang - p_angle) * vanes + r * 2.6;
  float bladeWave = 0.5 + 0.5 * cos(bladePhase);
  float bladeMask = mix(smoothstep(0.26, 0.74, bladeWave), step(0.44, bladeWave), S);
  vec3 throatDark = c0 * 0.34;
  vec3 bladeCol = mix(c0 * 0.74, c2 * 0.92, 0.42 + 0.38 * smoothstep(0.18, 0.66, r));
  vec3 fanCol = mix(throatDark, bladeCol, bladeMask);

  // Dew condensation ring forming along the lower-inner intake lip where the funnel enters (c1).
  float lipCond = (1.0 - smoothstep(0.0, 0.24, abs(r - rIn * 0.88))) * clamp(hum * 0.65, 0.0, 0.88);
  fanCol = mix(fanCol, c1, lipCond);

  // Central nose spinner cone with a crisp rotating aviation spiral stripe.
  float dHub = r - 0.18;
  float hubA = fillw(dHub, 0.20);
  float spiralLine = 1.0 - smoothstep(0.0, 0.34, abs(sin(ang - p_angle + r * 14.0)));
  vec3 hubCol = mix(c0 * 0.52, c2, 0.45 + 0.52 * spiralLine);
  fanCol = mix(fanCol, inked(hubCol, dHub * 1.4), hubA);

  outCol = vortexOver(vec4(fanCol, throatA), outCol);
  return outCol;
}`,
});

/** Damp dawn concrete apron patch rippling beneath the touchdown foot of the intake vortex. */
export const wetApron = defineShape({
  name: 'wet-apron',
  about:
    'A wet concrete apron reflection pool beneath the intake vortex: c0 damp concrete base, c1 concentric ' +
    'suction mist ripples, c2 wet specular edge glints.',
  params: {
    /** Suction ripple strength and spread (0.35..1.85). */
    ripple: 1.0,
    /** Spin/suction phase advancing inward toward the vortex foot. */
    phase: 0.0,
    /** Condensation sheen intensity (0..1.85). */
    humid: 1.0,
    /** 1 for flat/solid themes, 0 for soft themes. */
    solid: 0,
  },
  thin: '',
  glsl: `${OVER_GLSL}
vec4 shape(vec2 uv) {
  const float TURN = 6.2831853;
  float S = clamp(p_solid, 0.0, 1.0);
  float rip = clamp(p_ripple, 0.25, 2.0);
  float hum = clamp(p_humid, 0.0, 2.0);

  // Perspective oval puddle on the concrete apron (quad is wider than tall).
  float r = length(uv);
  float rMax = clamp(0.66 + 0.16 * rip, 0.55, 0.94);
  float dPool = r - rMax;
  float poolA = mix(1.0 - smoothstep(rMax * 0.45, rMax, r), fillw(dPool, 0.32), S);
  if (poolA < 0.002) return vec4(0.0);

  // Damp concrete apron base in rich c0 so secondary holds clearly over dark and light backdrops.
  float centerWeight = 1.0 - smoothstep(0.0, rMax, r);
  vec3 col = mix(c0 * 0.62, c0 * 0.84, centerWeight);

  // Concentric inward-pulling suction ripples circling the vortex touchdown spot.
  float wavePos = r * (10.5 + 3.5 * rip) + p_phase * TURN;
  float ringWave = 0.5 + 0.5 * cos(wavePos);
  float ringBand = mix(smoothstep(0.42, 0.92, ringWave), step(0.62, ringWave), S);
  float ripMask = ringBand * smoothstep(0.06, 0.24, r) * (1.0 - smoothstep(rMax * 0.65, rMax * 0.96, r));

  col = mix(col, c1, clamp(ripMask * (0.45 + 0.25 * hum), 0.0, 0.85));
  // Bright dawn wet-sheen glints along the ripple crests (c2).
  float crest = mix(smoothstep(0.76, 0.98, ringWave), step(0.84, ringWave), S);
  col = mix(col, c2, clamp(crest * ripMask * 0.85, 0.0, 0.90));

  // Pale misty touchdown eye right where the vortex foot meets the concrete.
  float eye = 1.0 - smoothstep(0.04, 0.26 * clamp(0.75 + 0.25 * hum, 0.6, 1.3), r);
  col = mix(col, mix(c1, c2, 0.4), eye * 0.68);

  float finalA = mix(poolA * clamp(0.62 + 0.22 * hum, 0.45, 0.92), poolA, S);
  return vec4(inked(col, dPool * 1.1), finalA);
}`,
});

/** Humid dawn condensation vortex funnel curling from the wet concrete up into the spinning engine intake. */
export const vortexFunnel = defineShape({
  name: 'vortex-funnel',
  about:
    'A humid condensation vortex funnel curving from the wet apron up into the intake lip: c0 translucent vapour ' +
    'body, c1 bright condensed white-hot core thread, c2 helical mist bands.',
  params: {
    /** Funnel width multiplier (0.55..1.75). */
    width: 1.0,
    /** Condensation density and brightness (0.45..1.85). */
    humid: 1.0,
    /** Growth/tightening progress: 0 thin dawn thread .. 1 full standing funnel. */
    form: 1.0,
    /** Helical spin phase advancing up the funnel. */
    spin: 0.0,
    /** 1 for flat/solid themes, 0 for soft themes. */
    solid: 0,
    /** 1 for reduced motion (gentle calm thread/funnel). */
    calm: 0,
  },
  thin: '',
  glsl: `${OVER_GLSL}
vec4 shape(vec2 uv) {
  const float TURN = 6.2831853;
  float form = clamp(p_form, 0.0, 1.0);
  if (form < 0.02) return vec4(0.0);
  float S = clamp(p_solid, 0.0, 1.0);
  float fw = clamp(p_width, 0.4, 2.0);
  float hum = clamp(p_humid, 0.3, 2.0);
  float calm = clamp(p_calm, 0.0, 1.0);

  // Height parameter h runs 0 at wet apron foot (uv.y = -0.80) to 1 entering the circular intake mouth (uv.y = +0.62).
  float h = clamp((uv.y + 0.80) / 1.42, 0.0, 1.0);

  // Graceful S-curve spine of the rising thread: sways softly at birth, then pulls taut as the fan spools.
  float wobbleAmp = (1.0 - calm * 0.7) * mix(0.15, 0.04, form);
  float spineX = wobbleAmp * sin(h * 4.8 - p_spin * TURN * 0.65) * sin(h * 3.1415926);
  float dx = uv.x - spineX;

  // Funnel radius profile: slender pinched waist near the apron, flaring smoothly into a trumpet bell
  // tucked neatly inside the circular intake lip (never poking outside the cowl even at max width).
  float threadR = 0.042 + 0.022 * fw;
  float waistR = (0.085 + 0.085 * fw) * (0.45 + 0.55 * form);
  float lipFlare = (0.20 + 0.11 * fw) * pow(h, 2.2) * form;
  float footFlare = (0.09 + 0.05 * fw) * pow(1.0 - h, 2.8) * form;
  float halfW = min(mix(threadR, waistR + lipFlare + footFlare, smoothstep(0.0, 1.0, form)), 0.50);
  float nx = clamp(dx / max(halfW, 1e-4), -1.0, 1.0);

  // Curved organic top and bottom caps so the funnel enters the round intake throat smoothly and touches
  // down onto the oval apron without flat horizontal cuts in toon or pixel art.
  float topEdge = 0.58 + 0.14 * sqrt(max(1.0 - nx * nx, 0.0)) * (0.4 + 0.6 * form);
  float botEdge = -0.78 - 0.06 * sqrt(max(1.0 - nx * nx, 0.0)) * (0.4 + 0.6 * form);
  float dEnds = max(uv.y - topEdge, botEdge - uv.y);
  float dSide = abs(dx) - halfW;
  float dFunnel = max(dSide, dEnds);

  // Soft vapour wall in soft themes; crisp cel-shaded aerodynamic silhouette in flat/pixel themes.
  float wallSoft = (1.0 - smoothstep(-halfW * 0.35, halfW * 0.42 + 0.06, dSide))
    * (1.0 - smoothstep(-0.10, 0.08, uv.y - topEdge))
    * (1.0 - smoothstep(-0.08, 0.06, botEdge - uv.y));
  float wallFlat = fillw(dFunnel, 0.25);
  float wallA = mix(wallSoft, wallFlat, S);
  if (wallA < 0.002) return vec4(0.0);

  // Helical vapour striations winding swiftly upward along the spinning funnel wall.
  float helix = sin(h * 14.0 - p_spin * TURN * 2.0 + nx * 3.2);
  float band = mix(smoothstep(-0.2, 0.85, helix), step(0.25, helix), S);

  // Condensed white-hot central vortex thread running right up the low-pressure core (c1).
  float coreW = max(halfW * (0.28 + 0.12 * hum), 0.026);
  float dCore = max(abs(dx) - coreW, dEnds + 0.04);
  float coreA = mix(1.0 - smoothstep(-coreW * 0.3, coreW * 0.8, dCore), fillw(dCore, 0.20), S);

  // Combine translucent c0 funnel mist, c2 helical vapour bands, and blazing c1 condensed core thread.
  vec3 col = mix(c0, c2, band * (0.44 + 0.22 * form));
  col = mix(col, c1, clamp(coreA * (0.72 + 0.20 * hum), 0.0, 0.96));

  float alpha = mix(wallA * clamp(0.56 + 0.30 * hum, 0.38, 0.94), wallA, S);
  return vec4(inked(col, dFunnel * 1.15), alpha);
}`,
});
