// Shapes for water.aquifer-recharge-well-field: a slatted rain barrel feeding a curved hose into a tall steel
// recharge standpipe, with a clear arched pour stream, sliding exterior drip rings, and a reviving grassy soak pad.
import { defineShape } from '../core/define.ts';

/**
 * A tall steel groundwater recharge standpipe anchored on a soaking gravel-and-concrete pad alongside a raised
 * slatted rain barrel whose curved hose arches over to feed the standpipe's capped top rim.
 * c0 = secondary steel standpipe, barrel bands & concrete pad, c1 = primary sight-glass flow, wet rings & soak pool,
 * c2 = accent rain barrel staves, feed hose, brass cap flange & reviving meadow sprouts.
 */
export const rechargeStandpipe = defineShape({
  name: 'recharge-standpipe',
  about: 'A steel recharge standpipe fed by a slatted rain barrel hose with a grassy soak pad: c0 steel, c1 water/soak, c2 barrel/hose/grass.',
  params: {
    flow: 1,
    cycles: 2,
    soak: 1,
    green: 1,
    solid: 0,
  },
  thin: '',
  glsl: `vec4 shape(vec2 uv) {
  const float TURN = 6.2831853;
  float S = clamp(p_solid, 0.0, 1.0);
  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));

  float cyc = max(1.0, floor(p_cycles + 0.5));
  float flowAmt = clamp(p_flow, 0.25, 1.9);
  float soakW = clamp(p_soak, 0.35, 1.8);
  float greenAmt = clamp(p_green, 0.15, 1.8);

  // Subtle vertical pump pulse lift on the wellhead cap synced cleanly to U * cyc.
  float pulse = 0.5 - 0.5 * cos(TURN * U * cyc);
  float capLift = 0.015 * pulse * clamp(flowAmt, 0.4, 1.5);

  float pipeX = 0.18;

  // 1. Tall vertical steel standpipe shaft on the right-center (x = pipeX +- 0.125, y = -0.58 .. +0.36).
  vec2 qPipe = abs(uv - vec2(pipeX, -0.11)) - vec2(0.125, 0.47);
  float dPipe = length(max(qPipe, vec2(0.0))) + min(max(qPipe.x, qPipe.y), 0.0) - 0.018;

  // Bolted steel mid-collar flange & top catch-funnel cap.
  vec2 qFlange = abs(uv - vec2(pipeX, 0.06)) - vec2(0.172, 0.036);
  float dFlange = length(max(qFlange, vec2(0.0))) + min(max(qFlange.x, qFlange.y), 0.0) - 0.012;

  vec2 qCap = abs(uv - vec2(pipeX, 0.38 + capLift)) - vec2(0.188, 0.044);
  float dCap = length(max(qCap, vec2(0.0))) + min(max(qCap.x, qCap.y), 0.0) - 0.015;

  // Vertical glass sight-gauge slot down the front of the standpipe showing water rushing downward.
  vec2 qSight = abs(uv - vec2(pipeX, -0.16)) - vec2(0.044, 0.28);
  float dSight = length(max(qSight, vec2(0.0))) + min(max(qSight.x, qSight.y), 0.0) - 0.014;

  // 2. Raised slatted rain barrel on timber crib on the left (x = -0.52, y = -0.20 .. +0.46) feeding the hose.
  float barBulge = 0.024 * cos(clamp((uv.y - 0.14) / 0.32, -1.0, 1.0) * 1.57);
  vec2 qBarrel = abs(uv - vec2(-0.52, 0.14)) - vec2(0.175 + barBulge, 0.29);
  float dBarrel = length(max(qBarrel, vec2(0.0))) + min(max(qBarrel.x, qBarrel.y), 0.0) - 0.022;
  // Two-legged timber trestle stand supporting the rain barrel cleanly above the field.
  vec2 qCribTop = abs(uv - vec2(-0.52, -0.18)) - vec2(0.165, 0.036);
  float dCribTop = length(max(qCribTop, vec2(0.0))) + min(max(qCribTop.x, qCribTop.y), 0.0) - 0.01;
  vec2 qLegs = abs(vec2(abs(uv.x + 0.52) - 0.115, uv.y + 0.39)) - vec2(0.036, 0.19);
  float dLegs = length(max(qLegs, vec2(0.0))) + min(max(qLegs.x, qLegs.y), 0.0) - 0.008;
  float dCrib = min(dCribTop, dLegs);

  // Curved rain-barrel feed hose arching smoothly from barrel spigot (-0.34, +0.36) up to nozzle (-0.06, +0.58).
  float hx = clamp((uv.x + 0.35) / 0.31, 0.0, 1.0);
  float hoseY = 0.36 + 0.24 * sin(hx * 2.05);
  float dHoseTube = max(abs(uv.y - hoseY) - 0.044, max(uv.x + 0.04, -0.36 - uv.x));
  vec2 qNoz = abs(uv - vec2(-0.045, 0.58)) - vec2(0.038, 0.054);
  float dNoz = length(max(qNoz, vec2(0.0))) + min(max(qNoz.x, qNoz.y), 0.0) - 0.01;
  float dHose = min(dHoseTube, dNoz);

  // 3. Concrete wellhead pad & soaking groundwater pool ring at the foot of the standpipe (y = -0.62).
  vec2 padRel = (uv - vec2(pipeX, -0.62)) / vec2(0.38 + 0.12 * soakW, 0.115);
  float dPad = (length(padRel) - 1.0) * 0.115;
  vec2 soakRel = (uv - vec2(pipeX, -0.62)) / vec2(0.28 + 0.12 * soakW, 0.078);
  float dSoak = (length(soakRel) - 1.0) * 0.078;

  // 4. Tapered reviving meadow grass shoots sprouting around the soaked foot pad (branchless).
  float gx = abs(uv.x - pipeX);
  float h1 = clamp((uv.y + 0.64) / max(0.28 + 0.07 * greenAmt, 0.12), 0.0, 1.0);
  float h2 = clamp((uv.y + 0.64) / max(0.22 + 0.06 * greenAmt, 0.12), 0.0, 1.0);
  float w1 = mix(0.034, 0.007, h1);
  float w2 = mix(0.032, 0.007, h2);
  float sprout1 = max(abs(gx - (0.26 + 0.05 * soakW) - (uv.y + 0.62) * 0.26) - w1, max(uv.y - (-0.36 + 0.07 * greenAmt), -0.64 - uv.y));
  float sprout2 = max(abs(gx - (0.37 + 0.06 * soakW) - (uv.y + 0.62) * 0.44) - w2, max(uv.y - (-0.42 + 0.06 * greenAmt), -0.64 - uv.y));
  float dSprouts = min(sprout1, sprout2);

  float dMetal = min(min(dPipe, dFlange), dCap);
  float dLeft = min(min(dBarrel, dCrib), dHose);
  float dAll = min(min(dMetal, dLeft), min(dPad, dSprouts));

  float covPipe = fillw(dPipe, 0.1);
  float covFlange = fillw(dFlange, 0.1);
  float covCap = fillw(dCap, 0.1);
  float covSight = fillw(dSight, 0.1);
  float covBarrel = fillw(dBarrel, 0.1);
  float covCrib = fillw(dCrib, 0.1);
  float covHose = fillw(dHose, 0.1);
  float covPad = fillw(dPad, 0.1);
  float covSoak = fillw(dSoak, 0.11);
  float covSprouts = fillw(dSprouts, 0.11);
  float tot = max(max(max(covPipe, covFlange), max(covCap, covHose)), max(max(covBarrel, covCrib), max(covPad, covSprouts)));

  // Brushed-steel shading + downward-sliding exterior wet drip rings along the pipe shaft.
  float cylShade = clamp(0.72 + 0.36 * (0.45 - (uv.x - pipeX) * 2.8), 0.46, 1.16);
  float dripBands = smoothstep(0.5, 0.88, sin(uv.y * 16.0 + U * TURN * cyc));
  float wetSheen = dripBands * (0.62 + 0.35 * clamp(flowAmt, 0.3, 1.4));

  // Barrel vertical staves & horizontal steel hoops.
  float barShade = clamp(0.74 + 0.34 * (0.45 - (uv.x + 0.52) * 2.4), 0.48, 1.15);
  float staves = 0.5 + 0.5 * cos((uv.x + 0.52) * 52.0);
  float hoops = (1.0 - smoothstep(0.018, 0.032, abs(uv.y - 0.3))) + (1.0 - smoothstep(0.018, 0.032, abs(uv.y + 0.02)));

  // Sight-glass downward flow pulses + ground soak concentric absorption rings.
  float sightFlow = 0.5 + 0.5 * sin(uv.y * 24.0 + U * TURN * cyc * 2.0);
  float soakWave = 0.5 + 0.5 * sin(length(soakRel) * 14.0 - U * TURN * cyc);

  vec3 steelCol = mix(c0 * 0.88, mix(c0, c1, 0.72), wetSheen * 0.76) * cylShade;
  vec3 flangeCol = mix(c0 * 0.95, c2, 0.52) * cylShade;
  vec3 capCol = mix(c2, c0, 0.3) * cylShade;
  vec3 sightCol = mix(c1 * 0.88, mix(c1, c2, 0.48), sightFlow * 0.76);
  vec3 barrelCol = mix(mix(c2 * 0.82, c2 * 1.05, staves * 0.5), c0 * 0.92, clamp(hoops, 0.0, 1.0)) * barShade;
  vec3 cribCol = c0 * 0.76 * barShade;
  vec3 hoseCol = mix(c2 * 0.94, c1, 0.25) * clamp(0.8 + 0.25 * (uv.y - hoseY) / 0.05, 0.55, 1.15);
  vec3 padCol = mix(c0 * 0.82, c1, 0.26);
  vec3 soakCol = mix(c1 * 0.88, mix(c1, c2, 0.46), soakWave * 0.68);
  vec3 sproutCol = mix(c2 * 0.96, c1, 0.22);

  vec3 col = padCol;
  col = mix(col, soakCol, covSoak);
  col = mix(col, sproutCol, covSprouts);
  col = mix(col, cribCol, covCrib);
  col = mix(col, barrelCol, covBarrel);
  col = mix(col, steelCol, covPipe);
  col = mix(col, sightCol, covSight);
  col = mix(col, flangeCol, covFlange);
  col = mix(col, capCol, covCap);
  col = mix(col, hoseCol, covHose);

  float quadFade = (1.0 - smoothstep(0.82, 0.98, abs(uv.x))) * (1.0 - smoothstep(0.82, 0.98, abs(uv.y)));
  float edgeGlow = (1.0 - S) * EDGE * 0.3 * halo(max(dAll, 0.0), 0.11) * quadFade;
  float aSoft = clamp(max(tot * 0.98, edgeGlow), 0.0, 1.0);
  float aFlat = tot * step(2.0 * px, 0.4);

  vec3 softRgb = mix(c1, col, clamp(tot / max(aSoft, 1e-4), 0.0, 1.0));
  vec3 outRgb = mix(softRgb, inked(col, dAll), S);
  return vec4(outRgb, mix(aSoft, aFlat, S));
}`,
});

/**
 * A clear parabolic rainwater stream arching out of the rain-barrel hose nozzle straight into the top
 * of the recharge standpipe, with a bright aerated splash crown and expanding groundwater soak ripples.
 * c0 = primary clear water stream & ground soak ring, c1 = core bright aerated highlight & splash crown,
 * c2 = accent sunlit wet rim sheen.
 */
export const rechargePourStream = defineShape({
  name: 'recharge-pour-stream',
  about: 'Clear arched rain-barrel pour stream, top splash crown, and ground recharge ripples: c0 water, c1 highlight, c2 rim.',
  params: {
    flow: 1,
    cycles: 2,
    soak: 1,
    glow: 1,
    solid: 0,
  },
  thin: '',
  glsl: `vec4 shape(vec2 uv) {
  const float TURN = 6.2831853;
  float S = clamp(p_solid, 0.0, 1.0);
  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));

  float cyc = max(1.0, floor(p_cycles + 0.5));
  float flowAmt = clamp(p_flow, 0.25, 1.9);
  float soakW = clamp(p_soak, 0.35, 1.8);
  float glowAmt = clamp(p_glow, 0.25, 1.8);

  float pipeX = 0.18;

  // 1. Parabolic clear stream curving from hose nozzle (-0.03, +0.58) down into standpipe mouth (0.18, +0.40).
  float sx = clamp((uv.x + 0.04) / 0.24, 0.0, 1.0);
  float archY = 0.58 - 0.18 * sx * sx;
  float streamW = (0.03 + 0.019 * clamp(flowAmt, 0.3, 1.7)) * (0.9 + 0.14 * sin(sx * 14.0 - U * TURN * cyc * 2.0));
  float dArch = max(abs(uv.y - archY) - streamW, max(uv.x - (pipeX + 0.03), -0.04 - uv.x));

  // Lively bubbling splash crown where the stream plunges into the top rim of the standpipe (pipeX, +0.425).
  vec2 spRel = (uv - vec2(pipeX, 0.425)) / vec2(0.16 + 0.04 * flowAmt, 0.072);
  float spWob = 1.0 + 0.16 * sin(atan(spRel.y, spRel.x) * 6.0 - U * TURN * cyc);
  float dSplash = (length(spRel) - spWob) * 0.072;

  // 2. Expanding groundwater recharge soak ring pulsing outward across the soil around the standpipe foot.
  float ringPhase = fract(U * cyc);
  float ringRad = mix(0.22, 0.46 + 0.12 * soakW, ringPhase);
  vec2 gRel = (uv - vec2(pipeX, -0.62)) / vec2(ringRad, ringRad * 0.26);
  float dGroundRing = abs(length(gRel) - 1.0) * (ringRad * 0.26) - 0.03;
  float ringEnv = sin(ringPhase * 3.14159265);

  float covArch = fillw(dArch, 0.12);
  float covSplash = fillw(dSplash, 0.12);
  float covRing = fillw(dGroundRing, 0.12) * ringEnv;

  float tot = max(max(covArch, covSplash), covRing);
  float dAll = min(min(dArch, dSplash), mix(9.0, dGroundRing, step(0.18, ringEnv)));

  // Flowing bright highlights streaming down the parabolic arc and sparkling at the splash crown.
  float streak = 0.5 + 0.5 * sin(sx * 18.0 - U * TURN * cyc * 3.0);
  float coreLine = 1.0 - smoothstep(0.0, max(streamW * 0.72, 0.008), abs(uv.y - archY));

  vec3 waterCol = mix(c0, c2, clamp(0.25 + 0.35 * streak, 0.0, 0.75));
  waterCol = mix(waterCol, c1, clamp(mix(coreLine * 0.8 + covSplash * 0.58, step(0.45, coreLine + covSplash * 0.5) * 0.88, S), 0.0, 1.0));
  vec3 ringCol = mix(c0, c2, 0.46);
  ringCol = mix(ringCol, c1, 0.48 * ringEnv);

  vec3 col = mix(ringCol, waterCol, clamp(max(covArch, covSplash) / max(tot, 1e-4), 0.0, 1.0));

  float quadFade = (1.0 - smoothstep(0.82, 0.98, abs(uv.x))) * (1.0 - smoothstep(0.82, 0.98, abs(uv.y)));
  float edgeGlow = (1.0 - S) * EDGE * (0.44 + 0.25 * glowAmt) * halo(max(dAll, 0.0), 0.12) * quadFade;
  float aSoft = clamp(max(tot * 0.96, edgeGlow), 0.0, 1.0);
  float aFlat = max(max(covArch, covSplash), covRing * step(0.24, ringEnv)) * step(2.0 * px, 0.4);

  vec3 softRgb = mix(c0, col, clamp(tot / max(aSoft, 1e-4), 0.0, 1.0));
  vec3 outRgb = mix(softRgb, inked(col, dAll), S);
  return vec4(outRgb, mix(aSoft, aFlat, S));
}`,
});
