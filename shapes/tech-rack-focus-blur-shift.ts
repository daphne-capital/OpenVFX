// Shapes for the rack focus blur shift effect: a turning cinema lens focus barrel with radial distance marks
// and shifting inner optical blur ring, a meshed toothed follow-focus gear on its guide rod, and a stamped
// barrel index pointer that flashes whenever a distance mark slides into alignment.
import { defineShape } from '../core/define.ts';

/** Cinema lens focus barrel: c0 machined housing & optical plane, c1 distance scale & ticks, c2 alignment flash & glint. */
export const focusBarrel = defineShape({
  name: 'focus-barrel',
  about: 'A rotating camera lens focus barrel with radial distance tick marks that flash as they cross the top index pointer, plus a shifting inner focus plane.',
  params: {
    /** Outer barrel radius in uv units. */
    radius: 0.84,
    /** Number of radial distance marks around the scale ring; rounded to a whole number. */
    marks: 12,
    /** Whole turns per layer period (positive CW/CCW, rounded so loops stay seamless). */
    turns: 1,
    /** Constant turn offset (used for intro hand-off and close spin settle). */
    turnOffset: 0,
    /** Depth of the inner rack-focus blur ring shift. */
    blurDepth: 1,
    /** 1 for flat/solid themes, 0 for soft themes. */
    solid: 0,
    /** Per-play random angle offset in turns. */
    phase: 0,
  },
  glsl: `vec4 shape(vec2 uv) {
  const float TURN = 6.2831853;
  float S = clamp(p_solid, 0.0, 1.0);
  float R = p_radius;
  float r = length(uv);
  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));

  // Seamless rotation using rounded whole turns per period.
  float nMarks = max(4.0, floor(p_marks + 0.5));
  float spin = floor(p_turns + 0.5);
  float rotAng = TURN * (spin * U + p_turnOffset + p_phase);

  // Outer machined lens barrel ring with subtle meshed outer knurling teeth (c0 housing, c1 scale & ticks, c2 flash).
  float outerW = R * 0.3;
  float scaleMid = R - outerW * 0.5;
  float knurl = 0.018 * R * smoothstep(-0.3, 0.3, cos(nMarks * 2.0 * (atan(uv.y, uv.x) - rotAng)));
  float dOuterBand = max(r - (R + knurl), (R - outerW) - r);
  float dHousing = r - (R + knurl);

  // Inner optical glass rim + rack-focus shifting plane ring (breathes in/out seamlessly with rotation).
  float focusWave = spin == 0.0 ? 0.5 : 0.5 + 0.5 * cos(TURN * U * max(1.0, abs(spin)));
  float planeR = R * (0.32 + (0.15 * clamp(p_blurDepth, 0.2, 1.8)) * focusWave);
  float planeW = max(R * (mix(0.055, 0.075, S) + 0.05 * (1.0 - focusWave) * clamp(p_blurDepth, 0.2, 1.8)), max(0.85 * px, 0.95 * PIXEL));
  float dPlane = abs(r - planeR) - planeW * 0.5;
  // Subtle optical crosshair ticks inside the lens glass at 0, 90, 180, 270 degrees.
  float crossGap = step(R * 0.14, r) * step(r, R * 0.56);
  float dCross = min(abs(uv.x), abs(uv.y)) - max(0.016, 0.6 * PIXEL);

  // Bold radial distance tick marks painted along the scale collar, rotating smoothly with rotAng.
  float ang = atan(uv.y, uv.x);
  // Shift angle so mark 0 aligns at 12 o'clock (pi/2).
  float localAng = ang - 1.5707963 - rotAng;
  float cellStep = TURN / nMarks;
  float cellIdx = floor(localAng / cellStep + 0.5);
  float cellAng = localAng - cellIdx * cellStep;
  // Arc distance in uv units to the nearest radial distance tick mark.
  float arcD = abs(cellAng) * max(r, 0.1);
  // Every second mark is a major distance graduation (longer and wider).
  float isMajor = step(0.5, fract(cellIdx * 0.5 + 0.25));
  float tickHalfW = max(0.024 + 0.014 * isMajor, 0.72 * PIXEL);
  float tickInR = R - outerW * (0.68 + 0.22 * isMajor);
  float tickOutR = R - outerW * 0.08;
  float dTick = max(arcD - tickHalfW, max(tickInR - r, r - tickOutR));

  // Alignment flash: lights up brightly right beneath the stamped 12 o'clock pointer each time a mark lines up.
  float ptrAng = mod(ang - 1.5707963 + 3.14159265, TURN) - 3.14159265;
  float nearPointer = 1.0 - smoothstep(0.08, 0.28, abs(ptrAng));
  float markPhase = 0.5 + 0.5 * cos(nMarks * (-rotAng));
  float alignFlash = pow(markPhase, 3.2) * nearPointer;

  // Coverage masks: solid housing collar, inner rack-focus plane, and crisp tick marks.
  float collarA = fill(dOuterBand);
  float tickA = fillw(dTick, max(tickHalfW * 2.0, 0.055));
  float planeA = fillw(dPlane, max(planeW * 1.4, 0.055));
  float planeGlow = (1.0 - S) * smoothstep(0.15, 0.3, EDGE) * 0.68 * halo(max(dPlane, 0.0), planeW * 2.2 + 0.032);
  float crossA = fillw(dCross, 0.04) * crossGap * mix(0.45, 0.85, S);
  // Subtle translucent tinted lens glass inside the barrel on soft themes; clean open centre on flat themes.
  float glassA = (1.0 - S) * fill(r - (R - outerW)) * (0.16 + 0.14 * focusWave);
  float outerHalo = (1.0 - S) * smoothstep(0.15, 0.3, EDGE) * 0.38 * halo(max(dHousing, 0.0), 0.12);

  // Colour painting: deep c0 machined housing, high-contrast c1/c2 distance ticks & optical plane, hot c2 aligned flash.
  float rimGrad = smoothstep(R - outerW, R, r);
  vec3 housingCol = mix(c0 * 0.78, mix(c0, c1, 0.32), rimGrad);
  vec3 tickCol = mix(c1, c2, clamp(0.58 + 0.42 * alignFlash, 0.0, 1.0));
  vec3 planeCol = mix(c1, c2, clamp(0.32 * focusWave + 0.38 * alignFlash, 0.0, 1.0));

  float a = max(max(collarA, max(planeA, planeGlow)), max(max(crossA, glassA), outerHalo));
  vec3 col = mix(c0, housingCol, collarA);
  col = mix(col, planeCol, clamp(max(planeA, crossA) / max(a, 1e-4), 0.0, 1.0));
  col = mix(col, tickCol, clamp(tickA, 0.0, 1.0));
  // Hot gleam where the aligned tick passes 12 o'clock.
  col = mix(col, c2, clamp(alignFlash * collarA * 0.85, 0.0, 1.0));

  float inkD = min(dOuterBand, dPlane * 1.45);
  vec3 outCol = mix(c1, inked(col, inkD), clamp(max(collarA, planeA) / max(a, 1e-4), 0.0, 1.0));
  return vec4(outCol, clamp(a, 0.0, 1.0));
}`,
});

/** Meshed follow-focus drive gear & guide rod: c0 brass gear body & teeth, c1 inner hub & rod mount, c2 tooth highlights. */
export const focusGear = defineShape({
  name: 'focus-gear',
  about: 'A toothed brass follow-focus drive gear turning on its rail rod, meshed beside the lens focus barrel.',
  params: {
    /** Outer gear pitch radius in uv units. */
    radius: 0.72,
    /** Number of gear teeth; rounded to a whole number. */
    teeth: 10,
    /** Whole turns per layer period (opposite sign to barrel so gears mesh cleanly). */
    turns: -2,
    /** Constant turn offset for opening hand-off and close settle. */
    turnOffset: 0,
    /** 1 for flat/solid themes, 0 for soft themes. */
    solid: 0,
    /** Per-play random angle offset in turns. */
    phase: 0,
  },
  glsl: `vec4 shape(vec2 uv) {
  const float TURN = 6.2831853;
  float S = clamp(p_solid, 0.0, 1.0);
  float R = p_radius;
  float r = length(uv);

  // Horizontal follow-focus support rod extending behind the gear hub.
  float rodHalfH = R * 0.16;
  float rodHalfW = R * 1.24;
  float dRod = max(abs(uv.y) - rodHalfH, abs(uv.x) - rodHalfW);

  // Gear rotation (exact whole turns per period for seamless looping).
  float nTeeth = max(5.0, floor(p_teeth + 0.5));
  float spin = floor(p_turns + 0.5);
  float ang = atan(uv.y, uv.x) - TURN * (spin * U + p_turnOffset + p_phase);

  // Square-shouldered mechanical gear tooth profile.
  float toothWave = smoothstep(-0.32, 0.32, cos(nTeeth * ang));
  float toothR = R * (0.76 + 0.24 * toothWave);
  float dGearOuter = r - toothR;
  // Inner lightening spokes (3 circular cutouts inside the brass gear face).
  float hubR = R * 0.34;
  float spokeAng = mod(ang + 3.14159265, TURN / 3.0) - TURN / 6.0;
  vec2 spokeP = vec2(r * cos(spokeAng) - R * 0.54, r * sin(spokeAng));
  float dHole = R * 0.13 - length(spokeP);
  float dGear = max(dGearOuter, dHole);

  float dHub = r - hubR;
  float dAxle = r - hubR * 0.44;
  float dBevel = abs(r - R * 0.72) - R * 0.045;

  float rodA = fillw(dRod, rodHalfH * 2.0);
  float gearA = fill(dGear);
  float hubA = fillw(dHub, hubR);
  float axleA = fillw(dAxle, hubR * 0.44);
  float bevelA = fillw(dBevel, R * 0.09);
  float haloA = (1.0 - S) * smoothstep(0.15, 0.3, EDGE) * 0.42 * halo(max(dGearOuter, 0.0), 0.14);

  // Directional workshop lamp highlight across the brass wheel.
  float sheen = 0.8 + 0.28 * smoothstep(-R, R, uv.y * 0.8 - uv.x * 0.5);
  vec3 rodCol = c1 * (0.78 + 0.24 * smoothstep(-rodHalfH, rodHalfH, uv.y));
  vec3 gearCol = c0 * sheen;
  gearCol = mix(gearCol, c2, clamp(bevelA * (0.55 - 0.25 * S) + toothWave * 0.22 * (1.0 - 0.5 * S), 0.0, 1.0));
  vec3 hubCol = mix(c1, c2, 0.25 * sheen);
  hubCol = mix(hubCol, c0 * 0.65, axleA * 0.7);

  float bodyA = max(rodA, gearA);
  float a = max(bodyA, haloA);
  vec3 col = mix(rodCol, gearCol, gearA);
  col = mix(col, hubCol, hubA * gearA);

  float inkD = min(dGear, dRod + 0.01);
  vec3 outCol = mix(c0, inked(col, inkD), clamp(bodyA / max(a, 1e-4), 0.0, 1.0));
  return vec4(outCol, clamp(a, 0.0, 1.0));
}`,
});

/** Stamped lens-barrel index pointer & alignment flash chevron (c0 accent pointer, c1 hot alignment flash, c2 rim). */
export const focusPointer = defineShape({
  name: 'focus-pointer',
  about: 'A triangular index pointer stamped above the lens barrel that flashes cleanly each time a distance mark lines up.',
  params: {
    /** Pointer size in uv units. */
    size: 0.7,
    /** Pulses per period matching marks x turns; rounded so loops stay seamless. */
    ticks: 12,
    /** Constant phase offset matching barrel rotation. */
    phase: 0,
    /** 1 for flat/solid themes, 0 for soft themes. */
    solid: 0,
    /** Strength of the alignment pulse (0 for calm). */
    pulseAmt: 1,
  },
  glsl: `vec4 shape(vec2 uv) {
  const float TURN = 6.2831853;
  float S = clamp(p_solid, 0.0, 1.0);
  float sz = p_size;

  // Downward-pointing triangular index chevron stamped over 12 o'clock on the barrel.
  vec2 q = vec2(abs(uv.x), uv.y);
  float triD = max(q.y - sz * 0.42, (q.x * 1.15 - (q.y + sz * 0.52) * 0.68));
  // Small glowing alignment pip at the pointer's tip.
  float tipD = length(uv - vec2(0.0, -sz * 0.46)) - sz * 0.16;
  float dPtr = min(triD, tipD);

  // Seamless periodic tick flash synced with marks passing the pointer.
  float nTicks = max(1.0, floor(abs(p_ticks) + 0.5));
  float tickWave = 0.5 + 0.5 * cos(TURN * (nTicks * U + p_phase));
  float flash = pow(tickWave, 5.0) * clamp(p_pulseAmt, 0.0, 1.0);

  float bodyA = fill(dPtr);
  float haloA = (1.0 - S) * smoothstep(0.15, 0.3, EDGE) * (0.45 + 0.5 * flash) * halo(max(dPtr, 0.0), 0.24 + 0.14 * flash);
  float a = max(bodyA, haloA);

  vec3 col = mix(c0, c1, clamp(flash * (0.85 - 0.35 * S) + fillw(tipD, sz * 0.2) * 0.5, 0.0, 1.0));
  vec3 outCol = mix(mix(c0, c2, 0.35), inked(col, dPtr), clamp(bodyA / max(a, 1e-4), 0.0, 1.0));
  return vec4(outCol, clamp(a, 0.0, 1.0));
}`,
});
