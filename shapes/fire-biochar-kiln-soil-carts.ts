// Shapes for fire.biochar-kiln-soil-carts: the open mouth of a low earthen biochar kiln.
// Three shapes share the same organic earthen rim wobble and seamless periodic crack lattice:
//   - kilnCoalBed: recessed glowing charcoal hearth and warm inner mouth rim (part: coalBed)
//   - kilnAshCrust: thin greyed ash-crust plates skinning over the glowing rim edge (part: ashSkin)
//   - kilnCracks: glowing fissures between the ash plates flaring open each in turn (part: cracks)
import { defineShape } from '../core/define.ts';

const SHARED_KILN = {
  /** Outer radius of the earthen kiln mouth inside the -1..1 quad. */
  radius: 0.78,
  /** How thickly the ash skin encroaches over the glowing rim edge (0.2..1.0). */
  ashSkin: 0.72,
  /** Number of cracks dividing the ash skin around the mouth (rounded to an integer). */
  cracks: 9,
  /** Sequential heat-wave turns per period (0 pulses all cracks in unison; 1..3 sweeps round). */
  pulse: 1,
  /** 1 while looping so U advances the heat wave; 0 during intro so the hand-off at U = 0 is seamless. */
  active: 1,
  /** Per-play random seed in 0..1, fixed across loop periods. */
  playSeed: 0,
};

// Seamless polar/Cartesian helpers: integer harmonics of angle and 2D Cartesian noise never seam at +-PI.
const KILN_GLSL = `
struct KilnRim {
  float len;
  float r;
  float ang;
  float outerR;
  float innerR;
  float grain;
  float arcDist;
  float seq;
  float hot;
  float openW;
};

float kilnWobble(vec2 p, float seed) {
  float a = atan(p.y, p.x);
  float s = seed * 6.2831853;
  return 0.026 * sin(3.0 * a + s)
       + 0.015 * cos(5.0 * a - 1.7 * s)
       + 0.008 * sin(7.0 * a + 2.3 * s);
}

KilnRim kilnRim(vec2 uv) {
  KilnRim k;
  k.len = length(uv);
  k.ang = atan(uv.y, uv.x);
  float wob = kilnWobble(uv, p_playSeed);
  k.r = k.len + wob;
  k.outerR = p_radius;
  k.grain = fbm(uv * 5.8 + vec2(p_playSeed * 7.1, p_playSeed * 3.7));
  float skinSpan = p_radius * (0.18 + 0.34 * p_ashSkin);
  float lipNoise = (k.grain - 0.5) * p_radius * 0.095;
  k.innerR = max(p_radius * 0.22, k.outerR - skinSpan + lipNoise);

  float nCracks = max(3.0, floor(p_cracks + 0.5));
  float s = p_playSeed * 6.2831853;
  float aWarp = k.ang
    + 0.12 * sin(3.0 * k.ang + s)
    + 0.075 * cos(5.0 * k.ang - 1.3 * s)
    + 0.16 * (vnoise(uv * 4.6 + vec2(p_playSeed * 5.3, 1.9)) - 0.5);
  float turn = aWarp * nCracks / 6.2831853;
  float sectorPhase = fract(turn + 0.5) - 0.5;
  k.arcDist = abs(sectorPhase) * (6.2831853 / nCracks) * max(k.r, 0.22);

  float crackIdx = mod(floor(turn + 0.5) + nCracks * 8.0, nCracks);
  float pCount = floor(p_pulse + 0.5);
  float uWave = U * p_active;
  // Strong focused wave: a bright active sector opens wide and blazes as each crack takes its turn,
  // while the opposite side cools and skins back over with thin ash.
  float phase = pCount > 0.5
    ? 6.2831853 * (uWave * pCount - crackIdx / nCracks)
    : 6.2831853 * (uWave + 0.12 * sin(2.0 * k.ang + s));
  k.seq = 0.5 + 0.5 * cos(phase);
  k.hot = k.seq * k.seq * k.seq;
  k.openW = mix(0.010, 0.052, k.hot) * (1.14 - 0.28 * p_ashSkin);
  return k;
}`;

export const kilnCoalBed = defineShape({
  name: 'kiln-coal-bed',
  about: 'The recessed smouldering charcoal bed and glowing inner mouth of an earthen biochar kiln.',
  params: {
    radius: 0.78,
    glowDepth: 0.85,
    breath: 1,
    active: 1,
    playSeed: 0,
  },
  glsl: `
float kilnBedWobble(vec2 p, float seed) {
  float a = atan(p.y, p.x);
  float s = seed * 6.2831853;
  return 0.026 * sin(3.0 * a + s)
       + 0.015 * cos(5.0 * a - 1.7 * s)
       + 0.008 * sin(7.0 * a + 2.3 * s);
}

vec4 shape(vec2 uv) {
  float len = length(uv);
  float r = len + kilnBedWobble(uv, p_playSeed);
  float dOuter = r - p_radius;
  float rn = clamp(r / max(p_radius, 0.001), 0.0, 1.5);

  float coalFbm = fbm(uv * 5.6 + vec2(p_playSeed * 6.3, p_playSeed * 2.9));
  float coalFine = vnoise(uv * 11.5 - vec2(p_playSeed * 3.1, 4.2));
  float chunks = clamp(coalFbm * 0.58 + coalFine * 0.42, 0.0, 1.0);
  // Distinct dark charcoal lumps sitting amid glowing ember crevices inside the mouth.
  float lumpMask = smoothstep(0.62, 0.82, vnoise(uv * 7.8 + vec2(2.4, p_playSeed * 5.1)));

  // Slow periodic breath over the 2 s loop; active = 0 holds U = 0 during intro.
  float uLoop = U * p_active;
  float breathe = 0.5 + 0.5 * cos(6.2831853 * uLoop - coalFbm * 2.2);
  float pulseAmt = mix(1.0, 0.76 + 0.36 * breathe, clamp(p_breath, 0.0, 1.5));

  // Glow depth controls how deeply the active ember heat fills the recessed kiln mouth.
  float depthNorm = clamp((p_glowDepth - 0.15) / 1.35, 0.0, 1.0);
  float rimBand = smoothstep(0.14, 0.72, rn) * (1.0 - smoothstep(0.86, 1.03, rn));
  float heartReach = 1.0 - smoothstep(0.0, 0.76, rn * (1.65 - 0.92 * depthNorm));
  float bedGlow = clamp((rimBand * 0.92 + heartReach * (0.24 + 0.92 * depthNorm)) * (0.62 + 0.58 * chunks) * pulseAmt, 0.0, 1.0);
  bedGlow *= (1.0 - 0.42 * lumpMask * (1.0 - 0.45 * depthNorm));

  // Stepped charcoal bands in flat themes keep toon and pixel crisp without muddy gradients.
  float band = EDGE < 0.2 ? floor(bedGlow * 3.5 + 0.25) / 3.0 : bedGlow;
  vec3 deepChar = c0 * (0.22 + 0.28 * chunks);
  vec3 col = mix(deepChar, c0, smoothstep(0.06, 0.44, band));
  col = mix(col, c1, smoothstep(0.36, 0.76, band));
  // Hot white-gold coal pockets near the active heart when glowDepth is strong.
  float hotPocket = smoothstep(0.66, 0.95, band * (0.62 + 0.52 * depthNorm) * (0.7 + 0.45 * coalFine));
  col = mix(col, c2, hotPocket * (0.44 + 0.40 * depthNorm));

  float body = fill(dOuter);
  // Outer kiln heat halo only on soft themes, tapered cleanly before quad edge.
  float outerHalo = EDGE * 0.38 * (0.55 + 0.45 * depthNorm)
    * halo(max(dOuter, 0.0), 0.17)
    * (1.0 - smoothstep(0.90, 1.0, len));
  float a = max(body, outerHalo);
  vec3 finalCol = mix(c1, inked(col, dOuter), clamp(body / max(a, 1e-4), 0.0, 1.0));
  return vec4(finalCol, a);
}`,
});

export const kilnAshCrust = defineShape({
  name: 'kiln-ash-crust',
  about: 'Thin greyed earthen ash plates skinning over a glowing kiln mouth rim, parted along meandering cracks.',
  params: {
    ...SHARED_KILN,
  },
  glsl: `${KILN_GLSL}

vec4 shape(vec2 uv) {
  KilnRim k = kilnRim(uv);
  float outerEdge = k.outerR * 1.02;
  float dRing = max(k.r - outerEdge, k.innerR - k.r);
  // Carve crack channels out of the ash skin; each crack opens wide as the heat wave passes and skins back over.
  float dPlate = max(dRing, k.openW - k.arcDist);

  float cover = fillw(dPlate, 0.42);

  // Derive thin greyed ash tone directly from c0 (secondary) so any game recolour shifts the crust cleanly.
  float lum = c0.r * 0.2126 + c0.g * 0.7152 + c0.b * 0.0722;
  vec3 neutralAsh = vec3(max(lum, 0.24));
  float ashTex = EDGE < 0.2 ? step(0.46, k.grain) * 0.22 + 0.44 : (0.38 + 0.32 * k.grain);
  vec3 ashPlate = mix(c0, neutralAsh, 0.58) * (0.40 + 0.34 * ashTex);

  // Warm rim glow along the inner mouth lip (c1) and crack walls facing the active fissures (c2 = accent).
  float nearLip = 1.0 - smoothstep(0.0, 0.055, max(k.r - k.innerR, 0.0));
  float nearCrack = 1.0 - smoothstep(0.0, 0.06, max(k.arcDist - k.openW, 0.0));
  vec3 col = mix(ashPlate, c1, nearLip * 0.34);
  col = mix(col, c2, nearCrack * (0.28 + 0.55 * k.hot));
  // Subtle dusty ash ridge along the outer earthen shoulder.
  float ridge = 1.0 - smoothstep(0.0, 0.055, abs(k.r - mix(k.innerR, outerEdge, 0.68)));
  col = mix(col, mix(c0, c2, 0.35), ridge * 0.16);

  float inkD = dPlate * max(1.0, 0.08 / max(outerEdge - k.innerR, 0.05));
  return vec4(inked(col, inkD), cover);
}`,
});

export const kilnCracks = defineShape({
  name: 'kiln-cracks',
  about: 'Glowing fissures between ash-crust plates that flare bright one by one in turn around the kiln mouth.',
  params: {
    ...SHARED_KILN,
    glowDepth: 0.85,
  },
  glsl: `${KILN_GLSL}

vec4 shape(vec2 uv) {
  KilnRim k = kilnRim(uv);
  float outerEdge = k.outerR * 0.99;
  float hot = k.hot;
  float depthScale = 0.78 + 0.32 * clamp(p_glowDepth, 0.2, 1.5);

  // Radial cracks running across the ash skin: narrow ember seams when cool, wide blazing channels when lit in turn.
  float span = max(outerEdge - k.innerR, 0.06);
  float radFrac = clamp((k.r - k.innerR) / span, 0.0, 1.0);
  float taper = 1.0 - 0.50 * radFrac * radFrac;
  // Flat themes without art pixels (toon) need slightly bolder crack bands to read cleanly next to bold ink outlines.
  float flatBoost = EDGE < 0.2 && PIXEL < 0.001 ? 0.016 : 0.0;
  float crackHalfW = (mix(0.012, 0.048, hot) * depthScale * taper) + flatBoost + 0.52 * PIXEL;
  float dRadial = max(k.arcDist - crackHalfW, max(k.r - outerEdge, (k.innerR - 0.028) - k.r));

  // Glowing inner seam right under the encroaching ash lip, swelling where each active crack breaks through.
  float lipHalfW = (mix(0.016, 0.040, hot) * depthScale) + flatBoost + 0.52 * PIXEL;
  float dLip = abs(k.r - k.innerR) - lipHalfW;

  float dCrack = min(dRadial, dLip);
  float coreSolid = fillw(dCrack, 0.35);

  // Soft themes cast crisp fissure bloom (mostly c0 = accent) strongest around active cracks without washing out the ash plates.
  float bloom = EDGE * (0.26 + 0.74 * hot) * depthScale
    * halo(max(dCrack, 0.0), 0.042 + 0.048 * hot)
    * (1.0 - smoothstep(0.88, 1.0, k.len));
  float a = max(coreSolid, bloom);

  // Bold c0 (accent) fissure body and bloom, with c1 (core) reserved for the hottest narrow centerline
  // and c2 (primary) warming the cooler outer bloom edge.
  float centerHot = (1.0 - smoothstep(0.0, max(crackHalfW * 0.55, 0.01), max(dCrack + crackHalfW, 0.0)))
    * smoothstep(0.35, 0.92, hot);
  vec3 seamRgb = mix(c0, c1, clamp(centerHot * 0.65, 0.0, 1.0));
  vec3 bloomRgb = mix(c2, c0, 0.68 + 0.32 * hot);
  vec3 col = mix(bloomRgb, seamRgb, clamp(coreSolid / max(a, 1e-4), 0.0, 1.0));
  if (EDGE < 0.2) {
    col = mix(c0, c1, step(0.62, centerHot) * 0.48);
  }
  return vec4(col, a);
}`,
});
