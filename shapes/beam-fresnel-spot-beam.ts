// Custom shapes for beam.fresnel-spot-beam: 3/4-angled Fresnel stage lamp housing with cylindrical barrel,
// barndoor clips and concentric stepped glass rings, plus a projecting volumetric/cel spotlight cone along +x.
// All colours derive strictly from c0, c1, c2.
import { defineShape } from '../core/define.ts';

/**
 * Stage Fresnel spotlight lamp angled 3/4 toward +x: cylindrical lamp barrel behind, circular metal
 * bezel with four barndoor clips, and concentric stepped glass rings that warm sequentially from
 * the centre bullseye outward.
 * c0: illuminated glass steps (primary), c1: housing barrel/bezel & step troughs (secondary),
 * c2: prism refraction edge on each step & bullseye highlight (accent).
 */
export const fresnelLens = defineShape({
  name: 'fresnel-lens-face',
  about: 'A 3/4-angled stage Fresnel lamp housing with concentric stepped glass rings that warm sequentially from centre outward.',
  params: {
    rings: 6,
    depth: 1,
    glow: 1,
    reveal: 1,
    pulse: 0.5,
    seed: 0.2,
  },
  glsl: `float sdBox2(vec2 p, vec2 b, float r) {
  vec2 q = abs(p) - b + r;
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
}

vec4 shape(vec2 uv) {
  // Lens face is slightly foreshortened along x (facing 3/4 toward +x), with cylindrical lamp barrel extending to -x.
  vec2 faceP = vec2((uv.x - 0.14) / 0.82, uv.y);
  float r = length(faceP);
  float glassR = 0.68;
  float bezelR = 0.80;
  float N = max(floor(p_rings + 0.5), 3.0);
  float depth = clamp(p_depth, 0.25, 2.0);
  float glowAmt = clamp(p_glow, 0.2, 2.2);
  float rev = clamp(p_reveal, 0.0, 1.0);

  // Rear cylindrical spotlight housing barrel tucked behind the lens bezel on the -x side.
  float dBarrel = sdBox2(uv - vec2(-0.28, 0.0), vec2(0.42, 0.72), 0.16);
  // Subtle cooling vent louvers on the rear lamp housing barrel.
  float ventBand = smoothstep(0.32, 0.72, abs(uv.y)) * step(uv.x, -0.18) * step(-0.62, uv.x);
  float ventSlots = 0.5 + 0.5 * sin(uv.x * 42.0);

  // Front circular bezel and four small barndoor clip ears around the foreshortened face.
  float dBezel = r - bezelR;
  vec2 diag = abs(rot2(0.78539816) * faceP);
  float dTabs = sdBox2(diag - vec2(bezelR + 0.015, 0.0), vec2(0.06, 0.13), 0.02);
  float dTabs2 = sdBox2(diag - vec2(0.0, bezelR + 0.015), vec2(0.13, 0.06), 0.02);
  float dFront = min(dBezel, min(dTabs, dTabs2));
  float dGlass = r - glassR;

  // Scale face distances back to approx uv units for crisp consistent outline/fill width.
  float dFrontUv = dFront * 0.88;
  float dGlassUv = dGlass * 0.88;
  float dHousing = min(dBarrel, dFrontUv);

  // Concentric Fresnel glass steps inside the lens.
  float rn = clamp(r / glassR, 0.0, 1.0);
  float stepPos = rn * N;
  float stepIdx = floor(stepPos);
  float stepFrac = fract(stepPos);

  // Sequential warm-up from centre bullseye (step 0) outward to step N-1.
  float stepNorm = (stepIdx + 0.35) / N;
  float lit = smoothstep(stepNorm - 0.14, stepNorm + 0.05, rev * 1.16 - 0.03);
  float shimmer = 0.92 + 0.08 * sin(U * 6.2831853 - stepIdx * 1.1 + p_seed * 6.283) * (0.4 + 0.6 * p_pulse);

  // Sawtooth Fresnel glass step profile: bright catching ridge + shadow riser trough + prism fringe.
  float crest = smoothstep(0.42, 0.86, stepFrac) * (1.0 - smoothstep(0.88, 0.99, stepFrac));
  float riser = smoothstep(0.84, 0.98, stepFrac) + (1.0 - smoothstep(0.0, 0.14, stepFrac)) * step(0.5, stepIdx);
  float prismEdge = smoothstep(0.6, 0.84, stepFrac) * (1.0 - smoothstep(0.86, 0.96, stepFrac));
  float bullseye = 1.0 - smoothstep(0.0, 1.0 / N, rn);
  float bullHot = bullseye * smoothstep(0.0, 0.16, rev) * (0.78 + 0.22 * shimmer);

  // All housing tones derive strictly from c1 (secondary) so 100% of pixels recolour cleanly.
  vec3 greyC1 = vec3(dot(c1, VFX_LUMA));
  vec3 metalDark = mix(greyC1, c1, 0.55) * 0.36;
  vec3 metalMid = mix(greyC1, c1, 0.68) * 0.58;
  float barrelShade = 0.72 + 0.28 * cos(clamp(uv.y / 0.72, -1.0, 1.0) * 1.45);
  vec3 barrelRgb = metalMid * barrelShade * (1.0 - 0.35 * ventBand * smoothstep(0.4, 0.8, ventSlots));
  // Subtle warm light spill onto the front edge of the barrel.
  barrelRgb = mix(barrelRgb, mix(c1, c0, 0.35), smoothstep(-0.35, 0.05, uv.x) * 0.35 * rev);
  barrelRgb = inked(barrelRgb, dBarrel);

  float rimCatch = smoothstep(bezelR, glassR, r) * (0.35 + 0.65 * rev);
  vec3 bezelRgb = mix(metalDark, mix(metalMid, c0, 0.48), rimCatch);
  bezelRgb = inked(bezelRgb, dFrontUv);

  // Illuminated Fresnel glass surface: unlit outer steps stay cool c1 glass; lit steps glow c0 with c2 prism fringes.
  vec3 coolGlass = mix(metalDark * 0.9, c1 * 0.76, 0.55);
  vec3 litGlass = mix(c1 * 0.62, c0, clamp(0.55 + 0.45 * crest * depth, 0.0, 1.0));
  litGlass = mix(litGlass, c1 * 0.42, clamp(riser * 0.62 * depth, 0.0, 0.88));
  litGlass = mix(litGlass, c2, clamp(prismEdge * (0.55 + 0.36 * depth) * (0.65 + 0.35 * glowAmt), 0.0, 0.96));
  litGlass = mix(litGlass, mix(c0, c2, 0.48) * 1.15, bullHot * clamp(0.55 + 0.4 * glowAmt, 0.0, 1.0));
  vec3 glassRgb = mix(coolGlass, litGlass, lit);
  glassRgb = inked(glassRgb, dGlassUv);

  float barrelFill = fillw(dBarrel, 0.55);
  float frontFill = fillw(dFrontUv, 0.55);
  float glassFill = fillw(dGlassUv, 0.65);
  float bodyFill = max(barrelFill, frontFill);

  // Soft outer lens bloom (soft themes only; zero on flat/pixel themes).
  float bloom = EDGE * rev * clamp(glowAmt * 0.55, 0.0, 0.88)
    * halo(max(dGlassUv, 0.0), 0.24) * (1.0 - smoothstep(0.84, 0.99, max(abs(uv.x), abs(uv.y))));
  float cover = max(bodyFill, bloom);

  vec3 bodyRgb = mix(barrelRgb, bezelRgb, frontFill);
  bodyRgb = mix(bodyRgb, glassRgb, glassFill);
  vec3 outRgb = mix(mix(c0, c2, 0.35), bodyRgb, clamp(bodyFill / max(cover, 0.0001), 0.0, 1.0));
  return vec4(outRgb, cover);
}`,
});

/**
 * Projected stage spotlight cone emerging from the Fresnel lens along +x.
 * Soft themes draw a rich, velvety volumetric cone with Fresnel ray striations; flat themes draw
 * crisp tapered comic light shafts with pointed feather tips that withdraw cleanly on stop.
 * c0: main spotlight beam (primary), c1: outer beam edge & far falloff (secondary),
 * c2: luminous Fresnel prism streak highlights (accent).
 */
export const spotCone = defineShape({
  name: 'fresnel-spot-cone',
  about: 'A stage spotlight cone projecting along +x with Fresnel ray striations and tapered soft or cel-shaded shafts.',
  params: {
    spread: 0.62,
    glow: 1,
    reveal: 1,
    rings: 6,
    rays: 1,
    seed: 0.3,
  },
  glsl: `vec4 shape(vec2 uv) {
  // x runs 0 at the Fresnel lens mouth (uv.x = -0.92) to 1 at the far beam reach (uv.x = +0.94).
  float x = (uv.x + 0.92) / 1.86;
  float rev = clamp(p_reveal, 0.0, 1.0);
  float glowAmt = clamp(p_glow, 0.2, 2.2);
  float sp = clamp(p_spread, 0.15, 1.1);

  // Wide volumetric opening from the full lens mouth (0.34) flaring smoothly outward along +x.
  float mouth = 0.34;
  float farHalf = min(0.88, mouth + sp * 0.58);
  float halfW = mix(mouth, farHalf, clamp(x, 0.0, 1.0));
  float yn = abs(uv.y) / max(halfW, 0.001);

  // Longitudinal Fresnel ray striations emanating from the stepped lens rings (seamless over U).
  float ph = U * 6.2831853;
  float rayFreq = max(3.0, floor(p_rings * 0.75 + 0.5));
  float ang = uv.y / max(halfW, 0.02);
  float striation = 0.5 + 0.5 * cos(ang * rayFreq * 3.14159265 + 0.3 * sin(ph + p_seed * 6.283));
  float prismBand = smoothstep(0.58, 0.92, striation);

  float lenFade = smoothstep(-0.02, 0.08, x) * (1.0 - smoothstep(0.35, 0.98, x));
  float revMask = 1.0 - smoothstep(max(0.0, rev - 0.28), max(0.06, rev + 0.04), x);

  if (EDGE < 0.2) {
    // Flat/toon/pixel: sleek tapered cel-shaded spotlight shafts with pointed chevron tips (no blunt square cut).
    float reach = max(0.04, 0.96 * rev);
    float xN = clamp(x / reach, 0.0, 1.2);
    // Central main beam tapers to a clean point near x = reach; two flanking prism rays taper slightly shorter.
    float wMain = max(0.0, (0.42 * rev) * (1.0 - pow(clamp(xN, 0.0, 1.0), 1.65)));
    float dMain = abs(ang) - wMain;
    float xOut = clamp(x / max(0.04, reach * 0.82), 0.0, 1.2);
    float wSide = max(0.0, (0.17 * rev) * (1.0 - pow(clamp(xOut, 0.0, 1.0), 1.5)));
    float dSide = abs(abs(ang) - 0.66) - wSide;

    float dRays = min(dMain, dSide) * halfW;
    float dBounds = max(-0.92 - uv.x, uv.x - (-0.92 + 1.86 * reach));
    float dFlat = max(dRays, dBounds);
    float aFlat = fillw(dFlat, 0.42) * step(0.06, rev);
    float isSide = step(dMain, dSide) < 0.5 ? 1.0 : 0.0;
    // Keep central shaft pure c0->c1 and flanking prism shafts crisp c2 so flat palettes never mix yellow+blue to green.
    vec3 mainRgb = mix(c0, c1, smoothstep(0.42, 0.92, xN) * 0.55);
    vec3 rayRgb = mix(mainRgb, c2, isSide);
    return vec4(rayRgb, aFlat * clamp(p_rays, 0.0, 1.0));
  }

  // Soft themes: rich volumetric Fresnel spotlight cone with feathered edge and luminous ray striations.
  float radial = pow(max(1.0 - clamp(yn, 0.0, 1.0), 0.0001), 1.32);
  float beamAlpha = radial * lenFade * revMask * (0.58 + 0.34 * striation) * clamp(0.5 + 0.38 * glowAmt, 0.3, 0.96);
  beamAlpha *= (1.0 - smoothstep(0.86, 0.99, abs(uv.y))) * clamp(p_rays, 0.0, 1.0);
  vec3 beamRgb = mix(c1, c0, smoothstep(0.12, 0.7, radial));
  beamRgb = mix(beamRgb, c2, prismBand * 0.48 * (1.0 - 0.35 * x));
  return vec4(beamRgb, clamp(beamAlpha, 0.0, 0.94));
}`,
});
