// Shapes for tech.potentiometer-ring-sweep: a curved horseshoe resistive carbon track with scale ticks,
// a glowing contact light trail left along the track behind the wiper, and a central rotary brass wiper arm.
// Every shape colours strictly from c0, c1, c2 (and inked() on flat themes), avoids breaks/while loops,
// and converts cleanly to WGSL.
import { defineShape } from '../core/define.ts';

// Shared angle helper: maps uv to a signed angle in [-PI, +PI] measured clockwise from 12 o'clock (0 at top,
// -PI/+PI at the bottom gap of the horseshoe potentiometer track).
const POT_ANGLE_GLSL = `
float potAngle(vec2 uv) {
  // atan(x, y) puts 0 at +y (top), -PI/2 at -x (left), +PI/2 at +x (right), +/-PI at -y (bottom).
  return atan(uv.x, uv.y);
}`;

/**
 * The curved horseshoe carbon track and graduated outer scale ticks of a rotary potentiometer.
 * c0 is secondary carbon track bed, c1 is primary track rim & scale ticks, c2 is accent terminal end-lugs.
 */
export const carbonTrack = defineShape({
  name: 'carbon-track',
  about: 'A horseshoe resistive carbon track with terminal lugs and outer graduated scale ticks.',
  params: {
    radius: 0.68,
    width: 0.12,
    span: 0.78,
    ticks: 11,
  },
  glsl: `${POT_ANGLE_GLSL}
vec4 shape(vec2 uv) {
  float r = length(uv);
  float a = potAngle(uv);
  float halfArc = clamp(p_span, 0.25, 0.94) * 3.14159265;
  float rTrack = p_radius;
  float hw = p_width * 0.5;

  // Signed distance to the curved horseshoe carbon track with rounded end caps.
  float clampedA = clamp(a, -halfArc, halfArc);
  vec2 onArc = vec2(sin(clampedA), cos(clampedA)) * rTrack;
  float dTrack = length(uv - onArc) - hw;

  // Terminal solder lugs at both ends of the horseshoe track.
  vec2 lugL = vec2(sin(-halfArc), cos(-halfArc)) * rTrack;
  vec2 lugR = vec2(sin(halfArc), cos(halfArc)) * rTrack;
  float dLugs = min(length(uv - lugL), length(uv - lugR)) - hw * 1.15;

  // Graduated outer scale tick marks evenly spaced across [-halfArc, +halfArc].
  float nTicks = max(3.0, floor(p_ticks + 0.5));
  float stepA = (2.0 * halfArc) / max(nTicks - 1.0, 1.0);
  float idx = clamp(floor((a + halfArc) / stepA + 0.5), 0.0, nTicks - 1.0);
  float tickA = -halfArc + idx * stepA;
  vec2 tDir = vec2(sin(tickA), cos(tickA));
  vec2 tTan = vec2(cos(tickA), -sin(tickA));
  float tRad = dot(uv, tDir) - (rTrack + hw + 0.085);
  float tPerp = abs(dot(uv, tTan));
  float tickHalfW = max(0.014, PIXEL * 0.65);
  float dTick = max(abs(tRad) - 0.042, tPerp - tickHalfW);

  float trackA = fill(dTrack);
  float lugA = fill(dLugs);
  float tickA_cov = fillw(dTick, 0.05);
  float cov = max(max(trackA, lugA), tickA_cov);
  if (cov <= 0.001) return vec4(c0, 0.0);

  // Carbon groove texture along the track bed with bright machined shoulder edges.
  float groove = 0.5 + 0.5 * cos((r - rTrack) * 42.0);
  float shoulder = smoothstep(hw * 0.45, hw * 0.95, abs(r - rTrack));
  vec3 trackCol = mix(c0, c1, shoulder * 0.42 + groove * 0.14);
  vec3 col = trackCol;
  // Terminal lugs take accent (c2) with a primary rim; scale ticks take primary (c1).
  float isLug = step(dLugs, dTrack + 0.005) * lugA;
  col = mix(col, mix(c1, c2, 0.78), isLug);
  float isTick = step(dTick, min(dTrack, dLugs)) * tickA_cov;
  col = mix(col, c1, isTick);

  float dMain = min(dTrack, dLugs);
  vec3 outCol = mix(col, inked(col, dMain), max(trackA, lugA));
  return vec4(outCol, cov);
}`,
});

/**
 * The warm glowing line of light left behind the moving wiper contact on the curved carbon track.
 * Fades smoothly along the arc behind p_pos over p_tail, with a hot glowing contact tip at p_pos.
 * c0 is accent warm contact glow, c1 is core hot contact filament, c2 is primary outer trail halo.
 */
export const wiperTrail = defineShape({
  name: 'wiper-trail',
  about: 'A warm glowing line of light trailing along a curved potentiometer track behind the wiper contact.',
  params: {
    radius: 0.68,
    width: 0.055,
    span: 0.78,
    pos: 0,
    dir: 1,
    tail: 0.55,
    glow: 1,
  },
  glsl: `${POT_ANGLE_GLSL}
vec4 shape(vec2 uv) {
  float a = potAngle(uv);
  float halfArc = clamp(p_span, 0.25, 0.94) * 3.14159265;
  float fullArc = 2.0 * halfArc;
  float curA = clamp(p_pos, -1.0, 1.0) * halfArc;
  float dirSign = p_dir >= 0.0 ? 1.0 : -1.0;

  // Distance along the arc behind the moving wiper contact (0 right at contact, >0 behind it).
  float behind = (curA - a) * dirSign;
  float tailArc = max(0.18, p_tail * fullArc);
  float inSpan = step(abs(a), halfArc + 0.02);
  float uTrail = clamp(behind / tailArc, 0.0, 1.0);
  // Smooth falloff behind contact; sharp cut ahead of contact.
  float aheadMask = smoothstep(-0.06, 0.02, behind);
  float trailFade = (1.0 - uTrail) * (1.0 - uTrail * 0.45) * aheadMask * step(behind, tailArc) * inSpan;

  float isSoft = smoothstep(0.08, 0.3, EDGE);
  float rDist = abs(length(uv) - p_radius);
  float wHere = max(p_width * (0.28 + 0.72 * (1.0 - uTrail)), PIXEL * 0.75 * step(0.18, trailFade));
  float dLine = rDist - wHere * 0.5;

  // Hot glowing contact spot right where the brass wiper touches the carbon track.
  vec2 tipPt = vec2(sin(curA), cos(curA)) * p_radius;
  float dTip = length(uv - tipPt) - max(p_width * 1.15, PIXEL * 1.1);

  float flatA = max(
    fillw(dLine, max(wHere * 2.0, 0.03)) * step(0.2, trailFade),
    fillw(dTip, 0.04)
  );
  float softLine = max(
    fillw(dLine, max(wHere * 2.4, 0.035)),
    EDGE * clamp(p_glow, 0.2, 2.0) * 0.55 * halo(max(dLine, 0.0), wHere * 2.6 + 0.055)
  ) * trailFade;
  float softTip = max(
    fillw(dTip, 0.04),
    EDGE * clamp(p_glow, 0.2, 2.0) * 0.65 * halo(max(dTip, 0.0), p_width * 3.0 + 0.07)
  );
  float quadFade = 1.0 - smoothstep(0.88, 0.96, length(uv));
  float aOut = mix(flatA, max(softLine, softTip), isSoft) * quadFade;
  if (aOut <= 0.001) return vec4(c0, 0.0);

  // Colour warms from primary outer tail (c2) through vivid accent glow (c0) to hot core filament (c1) near contact.
  float coreFil = fillw(rDist - wHere * 0.24, max(wHere * 1.2, 0.02)) * trailFade;
  float tipHot = 1.0 - smoothstep(0.0, p_width * 1.5 + 0.04, length(uv - tipPt));
  float tintBias = clamp(p_glow * 0.55, 0.12, 1.0);
  vec3 trailCol = mix(c2, c0, clamp((1.0 - uTrail * 0.7) * tintBias + 0.25, 0.0, 1.0));
  vec3 col = mix(trailCol, c1, clamp(coreFil * 0.65 * tintBias + tipHot * 0.85, 0.0, 0.95));
  return vec4(col, aOut);
}`,
});

/**
 * The central rotary knob hub and sweeping brass wiper spring arm riding on the curved carbon track.
 * c0 is primary brass arm & knob face, c1 is secondary hub bevel & base, c2 is core contact tip glint.
 */
export const brassWiper = defineShape({
  name: 'brass-wiper',
  about: 'A rotary potentiometer knob cap and radial brass wiper arm pointing onto the carbon track.',
  params: {
    radius: 0.68,
    hub: 0.3,
    span: 0.78,
    pos: 0,
    glow: 1,
  },
  glsl: `vec4 shape(vec2 uv) {
  float halfArc = clamp(p_span, 0.25, 0.94) * 3.14159265;
  float curA = clamp(p_pos, -1.0, 1.0) * halfArc;
  vec2 dir = vec2(sin(curA), cos(curA));
  vec2 tanV = vec2(cos(curA), -sin(curA));

  // Tapered brass wiper arm extending from the central knob hub out to the carbon track contact shoe.
  float along = dot(uv, dir);
  float perp = abs(dot(uv, tanV));
  float seg = clamp(along, 0.0, p_radius);
  float uArm = seg / max(p_radius, 0.05);
  float armHalfW = mix(0.084, 0.05, uArm);
  float dArm = length(vec2(max(0.0, along - p_radius) + max(0.0, -along), max(0.0, perp - armHalfW))) - 0.012;

  // Rounded brass contact shoe sitting right on the track at r = p_radius.
  vec2 shoeC = dir * p_radius;
  float dShoe = length(uv - shoeC) - 0.064;

  // Central rotary knob hub with bevel ring.
  float r = length(uv);
  float dHub = r - p_hub;

  float dAll = min(min(dHub, dArm), dShoe);
  // Use fillw() on the narrow brass wiper arm and contact shoe so soft themes never blur the needle away.
  float body = max(fill(dHub), max(fillw(dArm, 0.12), fillw(dShoe, 0.14)));
  if (body <= 0.001) return vec4(c0, 0.0);

  // Knob cap shading: recessed inner cap (c1) ringed by brushed brass bevel (c0), indicator pointer notch (c2).
  float ang = atan(uv.y, uv.x);
  float knurl = 0.5 + 0.5 * cos((ang + curA) * 18.0);
  float inCap = smoothstep(p_hub * 0.78, p_hub * 0.58, r);
  float bevel = smoothstep(p_hub * 0.55, p_hub * 0.95, r) * step(r, p_hub + 0.02);

  vec3 hubCol = mix(c0, c1, inCap * 0.62 + bevel * knurl * 0.28);
  // Arm & shoe gleam clearly in warm brass (c0) with bright centre ridge & contact tip highlight (c2).
  float isArm = step(min(dArm, dShoe), dHub - 0.01);
  float armRidge = 1.0 - smoothstep(0.0, armHalfW * 0.85, perp);
  vec3 armCol = mix(c0, c2, clamp(smoothstep(p_hub * 0.7, p_radius, along) * 0.48 + armRidge * 0.32, 0.0, 0.88));
  vec3 col = mix(hubCol, armCol, isArm);

  // Crisp pointer glint on the contact shoe and indicator notch on the knob cap.
  float shoeGlint = 1.0 - smoothstep(0.0, 0.068, length(uv - shoeC));
  float notch = fillw(max(abs(along - p_hub * 0.52) - 0.055, perp - 0.022), 0.03);
  col = mix(col, c2, clamp(shoeGlint * 0.82 + notch * 0.78, 0.0, 0.94));

  // Scale ink outline distance on the thin wiper arm so toon keeps a crisp brass fill inside the ink.
  float inkD = dAll * mix(1.0, 1.55, isArm);
  return vec4(inked(col, inkD), body);
}`,
});
