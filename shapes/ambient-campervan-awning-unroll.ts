// Custom shapes for ambient.campervan-awning-unroll: the campervan awning cassette & cast-metal crank housing,
// the sawtooth ratchet wheel with spring-loaded pawl lever, the revolving short hand-crank arm & knob,
// and the crisp metallic pawl-click starburst.
// All geometry stays inside the quad borders so halos never clip, and flat themes draw solid bands.
import { defineShape } from '../core/define.ts';

/**
 * Cast-metal campervan awning crank housing with four flange bolts, recessed ratchet chamber, and a striped
 * awning roller cassette bar mounted along the top edge.
 * Paint with color 'primary' (awning stripe & bezel), color2 'secondary' (cast housing), color3 'accent' (stripe cream & bevels).
 */
export const awningCrankHousing = defineShape({
  name: 'awning-crank-housing',
  about: 'A cast-metal campervan awning crank gearbox housing with flange bolts and striped roller cassette above.',
  params: { scale: 1, stripes: 3, px: 0 },
  glsl: `vec4 shape(vec2 uv) {
  float sc = clamp(p_scale, 0.0, 1.0);
  float hard = step(0.5, p_px);
  float cel = max(hard, 1.0 - smoothstep(0.1, 0.4, EDGE));
  if (sc <= (cel > 0.5 ? 0.22 : 0.04)) return vec4(c0, 0.0);

  vec2 p = uv / max(sc, 0.1);
  if (abs(p.x) > 0.92 || abs(p.y) > 0.92) return vec4(c0, 0.0);

  // 1) Horizontal striped campervan awning roller cassette along the top (y in [0.46, 0.84], x in [-0.84, 0.84]).
  vec2 dc = abs(p - vec2(0.0, 0.66)) - vec2(0.78, 0.14);
  float sdCassette = length(max(dc, vec2(0.0))) + min(max(dc.x, dc.y), 0.0) - 0.045;
  // Scalloped roller lip valance along the underside of the cassette bar.
  vec2 dv = abs(p - vec2(0.0, 0.48)) - vec2(0.80, 0.036);
  float sdLip = length(max(dv, vec2(0.0))) + min(max(dv.x, dv.y), 0.0) - 0.014;
  float sdAwning = min(sdCassette, sdLip);

  // 2) Circular cast-metal crank gearbox body centred at (0, -0.10), radius 0.62.
  vec2 g = p - vec2(0.0, -0.10);
  float rg = length(g);
  float sdBody = rg - 0.62;
  // Four rounded mounting ears at diagonal corners around the housing.
  vec2 earP = abs(g) - vec2(0.43, 0.43);
  float sdEars = length(earP) - 0.135;
  float sdHousing = min(sdBody, sdEars);

  float dAll = min(sdAwning, sdHousing);
  float maskAll = mix(fillw(dAll, 0.24), step(dAll, 0.0), hard);
  float maskHousing = mix(fillw(sdHousing, 0.24), step(sdHousing, 0.0), hard);

  float edgeFade = (1.0 - smoothstep(0.78, 0.92, abs(p.x))) * (1.0 - smoothstep(0.78, 0.92, abs(p.y)));
  float haloAmt = (1.0 - cel) * halo(max(dAll, 0.0), 0.12) * 0.42 * edgeFade;
  float a = clamp(max(maskAll, haloAmt), 0.0, 1.0);
  if (a <= 0.002) return vec4(c0, 0.0);

  // Striped canvas pattern across the awning cassette (1..5 bold vintage stripes).
  float nStr = floor(clamp(p_stripes, 1.0, 5.0) + 0.5);
  float uX = clamp((p.x + 0.82) / 1.64, 0.0, 0.999);
  float stripeIdx = floor(uX * (nStr * 2.0 - 1.0));
  float isBand = 1.0 - mod(stripeIdx, 2.0);
  float lipMask = mix(fillw(sdLip, 0.24), step(sdLip, 0.0), hard);
  vec3 awningCol = mix(c2, c0, isBand);
  awningCol = mix(awningCol, c1, lipMask * 0.68);
  // Overhead roller cylinder highlight near top of cassette.
  float rollSheen = smoothstep(0.62, 0.76, p.y) * (1.0 - smoothstep(0.76, 0.84, p.y));
  awningCol = mix(awningCol, c2, rollSheen * 0.42);

  // Cast-metal gearbox body: outer flange c1, bright bevel ring c0, deep recessed ratchet well inside r < 0.48.
  float wellMask = mix(fillw(rg - 0.48, 0.24), step(rg, 0.48), hard);
  float bezelMask = mix(fillw(abs(rg - 0.545) - 0.044, 0.24), step(abs(rg - 0.545), 0.044), hard);
  float boltMask = mix(fillw(length(earP) - 0.055, 0.24), step(length(earP), 0.055), hard);

  float metalShade = smoothstep(-0.6, 0.6, -g.x * 0.5 + g.y * 0.85);
  vec3 housingCol = mix(c1 * 0.72, mix(c1, c2, 0.28), mix(metalShade, step(0.45, metalShade), cel));
  housingCol = mix(housingCol, c0, bezelMask * 0.75);
  housingCol = mix(housingCol, c1 * 0.44, wellMask);
  housingCol = mix(housingCol, c2, boltMask * 0.88);

  // Housing sits cleanly in front of the awning cassette lip.
  vec3 col = mix(awningCol, housingCol, maskHousing);
  if (uStyle.z > 0.0 && maskAll > 0.05) {
    col = inked(col, dAll);
    if (maskHousing > 0.5 && abs(sdHousing) < 0.04) col = inked(col, sdHousing);
  }
  return vec4(col, a);
}`,
});

/**
 * Turning sawtooth ratchet wheel and spring-loaded metal pawl lever perched cleanly on the open right cheek of the
 * housing; the pawl rides each sloped tooth back and snaps down into the next ratchetGap valley in exact lockstep.
 * Paint with color 'primary' (gear), color2 'secondary' (hub/recess), color3 'accent' (pawl & bright tooth tips).
 */
export const ratchetGearPawl = defineShape({
  name: 'ratchet-gear-pawl',
  about: 'A revolving sawtooth ratchet wheel and spring-loaded metal pawl that lifts and snaps into each tooth gap.',
  params: { scale: 1, angle: 0, gap: 1, px: 0 },
  glsl: `vec4 shape(vec2 uv) {
  float sc = clamp(p_scale, 0.0, 1.0);
  float hard = step(0.5, p_px);
  float cel = max(hard, 1.0 - smoothstep(0.1, 0.4, EDGE));
  if (sc <= (cel > 0.5 ? 0.22 : 0.04)) return vec4(c0, 0.0);

  vec2 p = uv / max(sc, 0.1);
  if (length(p) > 0.92) return vec4(c0, 0.0);

  // gap in [0.4, 1.8]: fine 11-tooth shallow ratchet at 0.4, coarse 6-tooth deep notched ratchet at 1.8.
  float gn = clamp((p_gap - 0.4) / 1.4, 0.0, 1.0);
  float teeth = floor(mix(11.0, 6.0, gn) + 0.5);
  float tipR = 0.56;
  float valleyR = mix(0.45, 0.30, gn);
  float gapFrac = mix(0.14, 0.42, gn);

  // Polar sawtooth profile for the turning ratchet wheel.
  float r = length(p);
  float ang = atan(p.y, p.x) - p_angle;
  float cell = fract(ang * teeth / 6.2831853);
  float rampT = clamp((cell - gapFrac) / max(1.0 - gapFrac, 0.05), 0.0, 1.0);
  float toothR = mix(valleyR, tipR, rampT);
  float sdGear = (r - toothR) * 0.72;

  // Exact tooth phase right beneath the pawl catch nose on the open right cheek (world angle +0.14 rad).
  float pawlAng = 0.14;
  float contactCell = fract((pawlAng - p_angle) * teeth / 6.2831853);
  float pawlLift = clamp((contactCell - gapFrac) / max(1.0 - gapFrac, 0.05), 0.0, 1.0);
  // Pivot at (0.74, 0.34); arm swings smoothly outward from phi = -2.30 rad as tooth ramps up, then snaps inward!
  float throwAng = mix(0.14, 0.36, gn) * pawlLift;
  float armPhi = -2.30 + throwAng;
  vec2 pivot = vec2(0.74, 0.34);
  vec2 q = p - pivot;
  float ca = cos(-armPhi);
  float sa = sin(-armPhi);
  vec2 pr = vec2(q.x * ca - q.y * sa, q.x * sa + q.y * ca);

  float armW = hard > 0.5 ? max(0.058, PIXEL * 1.15) : 0.058;
  vec2 dArm = abs(pr - vec2(0.19, 0.0)) - vec2(0.19, armW);
  float sdPawlArm = length(max(dArm, vec2(0.0))) + min(max(dArm.x, dArm.y), 0.0) - 0.02;
  float sdPivot = length(q) - 0.105;
  float sdNose = length(pr - vec2(0.37, 0.02)) - (hard > 0.5 ? max(0.068, PIXEL * 1.15) : 0.068);
  float sdPawl = min(min(sdPawlArm, sdPivot), sdNose);

  float dAll = min(sdGear, sdPawl);
  float maskGear = mix(fillw(sdGear, 0.25), step(sdGear, 0.0), hard);
  float maskPawl = mix(fillw(sdPawl, 0.25), step(sdPawl, 0.0), hard);
  float maskAll = max(maskGear, maskPawl);

  float edgeFade = 1.0 - smoothstep(0.78, 0.92, length(p));
  float haloAmt = (1.0 - cel) * halo(max(dAll, 0.0), 0.11) * 0.45 * edgeFade;
  float a = clamp(max(maskAll, haloAmt), 0.0, 1.0);
  if (a <= 0.002) return vec4(c0, 0.0);

  // Gear shading: recessed inner ring in c1, machined face in c0, bright catch tips in c2.
  float innerRing = mix(fillw(r - 0.24, 0.24), step(r, 0.24), hard);
  float toothTip = smoothstep(valleyR + 0.02, tipR - 0.02, r);
  vec3 gearCol = mix(c0, c1, innerRing * 0.72);
  gearCol = mix(gearCol, c2, toothTip * 0.52);

  // Spring pawl in bright machined c2 with c1 pivot pin centre.
  float pinDot = mix(fillw(length(q) - 0.048, 0.24), step(length(q), 0.048), hard);
  vec3 pawlCol = mix(c2, c0, 0.22);
  pawlCol = mix(pawlCol, c1, pinDot * 0.85);

  vec3 col = mix(gearCol, pawlCol, maskPawl);
  if (uStyle.z > 0.0 && maskAll > 0.05) {
    col = inked(col, dAll);
  }
  return vec4(col, a);
}`,
});

/**
 * Short steel campervan awning crank arm with central hex hub nut and bulbous hand grip knob revolving around
 * the gearbox shaft and orbiting cleanly past the ratchet rim. Overhead sunlight glint stays world-aligned.
 * Paint with color 'secondary' (steel lever & hex hub), color2 'primary' (ergonomic grip knob), color3 'accent' (glint & collar).
 */
export const campervanCrankArm = defineShape({
  name: 'campervan-crank-arm',
  about: 'A short revolving steel crank lever with hex hub nut and bulbous handle grip.',
  params: { scale: 1, angle: 0, reach: 1, px: 0 },
  glsl: `vec4 shape(vec2 uv) {
  float sc = clamp(p_scale, 0.0, 1.0);
  float hard = step(0.5, p_px);
  float cel = max(hard, 1.0 - smoothstep(0.1, 0.4, EDGE));
  if (sc <= (cel > 0.5 ? 0.22 : 0.04)) return vec4(c0, 0.0);

  vec2 p = uv / max(sc, 0.1);
  if (length(p) > 0.92) return vec4(c0, 0.0);

  // Rotate coordinates by -p_angle so the crank lever extends along +x from (0, 0) to (armLen, 0).
  float ca = cos(-p_angle);
  float sa = sin(-p_angle);
  vec2 rp = vec2(p.x * ca - p.y * sa, p.x * sa + p.y * ca);

  float armLen = clamp(0.42 + 0.22 * p_reach, 0.46, 0.68);

  // 1) Central hexagonal shaft boss at (0, 0).
  vec2 ah = abs(rp);
  float sdHex = max(ah.y * 0.8660254 + ah.x * 0.5, ah.x) - 0.15;

  // 2) Tapered steel crank arm bar from x = 0 to x = armLen.
  float tArm = clamp(rp.x / max(armLen, 0.1), 0.0, 1.0);
  float barHW = mix(0.095, 0.070, tArm);
  if (hard > 0.5) barHW = max(barHW, PIXEL * 1.15);
  float sdBar = max(abs(rp.y) - barHW, max(-rp.x, rp.x - armLen));

  // 3) Bulbous hand crank knob at (armLen, 0).
  vec2 kp = rp - vec2(armLen, 0.0);
  float knobR = 0.18;
  float sdKnob = length(kp) - knobR;

  float sdMetal = min(sdHex, sdBar);
  float dAll = min(sdMetal, sdKnob);
  float maskMetal = mix(fillw(sdMetal, 0.24), step(sdMetal, 0.0), hard);
  float maskKnob = mix(fillw(sdKnob, 0.24), step(sdKnob, 0.0), hard);
  float maskAll = max(maskMetal, maskKnob);

  float edgeFade = 1.0 - smoothstep(0.78, 0.92, length(p));
  float haloAmt = (1.0 - cel) * halo(max(dAll, 0.0), 0.12) * 0.45 * edgeFade;
  float a = clamp(max(maskAll, haloAmt), 0.0, 1.0);
  if (a <= 0.002) return vec4(c0, 0.0);

  // Crisp steel shading on lever and hex hub so it stands cleanly out over the ratchet wheel behind it.
  float centerBolt = mix(fillw(length(rp) - 0.062, 0.24), step(length(rp), 0.062), hard);
  float ridge = smoothstep(barHW, 0.0, abs(rp.y + 0.018));
  vec3 metalCol = mix(c0 * 0.68, mix(c0, c2, 0.58), mix(ridge * 0.78, step(0.42, ridge) * 0.72, cel));
  metalCol = mix(metalCol, c2, centerBolt * 0.92);

  // Knob body in primary c1 with bright world-aligned overhead specular glint in c2 and collar rim in c0.
  vec2 worldKnobPos = vec2(cos(p_angle), sin(p_angle)) * armLen;
  vec2 wk = p - worldKnobPos;
  float knobRim = smoothstep(knobR * 0.50, knobR, length(kp));
  float glint = mix(fillw(length(wk - vec2(-0.055, 0.055)) - 0.058, 0.28), step(length(wk - vec2(-0.055, 0.055)), 0.058), hard);
  vec3 knobCol = mix(c1, c0, knobRim * 0.55);
  knobCol = mix(knobCol, c2, clamp(glint * 0.95 + (1.0 - knobRim) * 0.22, 0.0, 0.95));

  vec3 col = mix(metalCol, knobCol, maskKnob);
  if (uStyle.z > 0.0 && maskAll > 0.05) {
    col = inked(col, dAll);
    if (maskKnob > 0.5 && abs(sdKnob) < 0.035) col = inked(col, sdKnob);
  }
  return vec4(col, a);
}`,
});

/**
 * Crisp mechanical pawl-click starburst and curved snap arc flashing right where the metal pawl drops into a
 * ratchet tooth valley. Stays as a tight contact glint between clicks and pops sharply on every snap.
 * Paint with color 'accent', color2 'primary', color3 'secondary'.
 */
export const ratchetClickSpark = defineShape({
  name: 'ratchet-click-spark',
  about: 'A mechanical four-ray click tick and snap arc popping where the pawl clicks against the ratchet.',
  params: { pulse: 1, px: 0 },
  glsl: `vec4 shape(vec2 uv) {
  float pu = clamp(p_pulse, 0.0, 1.0);
  float hard = step(0.5, p_px);
  float cel = max(hard, 1.0 - smoothstep(0.1, 0.4, EDGE));
  if (pu <= (cel > 0.5 ? 0.18 : 0.04)) return vec4(c0, 0.0);

  float r = length(uv);
  if (r > 0.92) return vec4(c0, 0.0);

  // Crisp 4-point diagonal metallic click star scaling with pulse.
  vec2 rotP = vec2(uv.x + uv.y, uv.y - uv.x) * 0.7071068;
  float starR = 0.26 + 0.52 * pu;
  float rayW = mix(0.055, 0.115, pu);
  if (hard > 0.5) rayW = max(rayW, PIXEL * 1.15);
  float dCross = min(
    max(abs(rotP.x) - rayW * max(0.25, 1.0 - abs(rotP.y) / starR), abs(rotP.y) - starR),
    max(abs(rotP.y) - rayW * max(0.25, 1.0 - abs(rotP.x) / starR), abs(rotP.x) - starR)
  );
  float dCore = r - (0.12 + 0.12 * pu);
  float dStar = min(dCross, dCore);

  // Expanding thin click-snap arc on the outer right cheek during the bright peak (pu > 0.45).
  float arcR = mix(0.76, 0.34, pu);
  float arcW = hard > 0.5 ? max(0.065, PIXEL * 1.15) : 0.065;
  float sdArc = max(abs(r - arcR) - arcW * 0.5, -uv.x + 0.08);
  float maskStar = mix(fillw(dStar, 0.26), step(dStar, 0.0), hard);
  float maskArc = mix(fillw(sdArc, 0.26), step(sdArc, 0.0), hard) * step(0.45, pu);
  float mask = max(maskStar, maskArc);

  float edgeFade = 1.0 - smoothstep(0.76, 0.92, r);
  float haloAmt = (1.0 - cel) * halo(max(dStar, 0.0), 0.18) * 0.65 * pu * edgeFade;
  float a = clamp(max(mask, haloAmt), 0.0, 1.0);
  if (a <= 0.002) return vec4(c0, 0.0);

  vec3 col = mix(c2, c1, clamp(maskArc + haloAmt, 0.0, 1.0));
  col = mix(col, c0, clamp(maskStar * 0.92 + (1.0 - r) * 0.25, 0.0, 1.0));
  return vec4(col, a);
}`,
});
