// Shape for pickup.airshow-confetti-drop: a side-profile light airshow propeller aircraft
// with a spinning propeller disc, cockpit canopy, livery stripe, and an animated hinged belly hatch
// that swings open to release a sheet of confetti paper strips.
import { defineShape } from '../core/define.ts';

/**
 * Side-profile light propeller aircraft flying toward +x.
 * `hatch` (0..1) swings the hinged belly hatch door downward and reveals the bright payload bay;
 * `gap` (0.35..1.85) scales how wide the hatch door opens; `prop` animates the propeller blur;
 * `open` (0..1) scales cleanly to 0 for flat themes so no ghost remains at entry or exit.
 * c0 = fuselage body, c1 = livery stripe, tail fin & belly hatch door, c2 = cockpit canopy & open hatch bay glow.
 */
export const flypastPlane = defineShape({
  name: 'flypast-plane',
  about: 'A side-profile light airshow propeller plane with an animated hinged belly hatch.',
  params: { hatch: 0, gap: 1, prop: 0, open: 1 },
  thin: '',
  glsl: `float planeSeg(vec2 p, vec2 a, vec2 b) {
  vec2 pa = p - a, ba = b - a;
  return length(pa - ba * clamp(dot(pa, ba) / max(dot(ba, ba), 1e-6), 0.0, 1.0));
}
vec4 shape(vec2 uv) {
  float op = clamp(p_open, 0.0, 1.0);
  float live = step(0.02, op);
  vec2 sz = max(SIZE, vec2(0.01));
  vec2 p = uv * sz / max(op, 0.02);

  // Generous quad margins so halos and outlines never clip the quad border.
  float hx = sz.x * 0.78;
  float hy = sz.y * 0.68;

  // Streamlined fuselage running from tail (-hx*0.86) to spinner nose (+hx*0.84).
  float tx = clamp((p.x + hx * 0.86) / max(hx * 1.70, 1e-4), 0.0, 1.0);
  float fuseTop = hy * mix(0.11, 0.34, smoothstep(0.0, 0.42, tx)) * mix(1.0, 0.48, smoothstep(0.75, 1.0, tx));
  float fuseBot = -hy * mix(0.08, 0.28, smoothstep(0.05, 0.40, tx)) * mix(1.0, 0.45, smoothstep(0.78, 1.0, tx));
  float fuseMid = 0.5 * (fuseTop + fuseBot);
  float fuseH = max(0.5 * (fuseTop - fuseBot), 0.01);
  float dFuseX = abs(p.x) - hx * 0.84;
  float dFuseY = abs(p.y - fuseMid) - fuseH;
  float dFuse = max(dFuseX, dFuseY);
  if (dFuseX > 0.0 && dFuseY > 0.0) dFuse = length(vec2(dFuseX, dFuseY));

  // Raised bubble cockpit canopy on top-middle of fuselage.
  vec2 canC = vec2(hx * 0.10, hy * 0.28);
  vec2 canQ = (p - canC) / vec2(hx * 0.28, hy * 0.28);
  float dCanopy = max((length(canQ) - 1.0) * hy * 0.28, hy * 0.16 - p.y);

  // Swept upright tail fin at the rear (-x).
  float tailT = clamp((p.y - hy * 0.04) / max(hy * 0.68, 1e-4), 0.0, 1.0);
  float tailBack = mix(-hx * 0.86, -hx * 0.80, tailT);
  float tailFront = mix(-hx * 0.44, -hx * 0.60, tailT);
  float tailMidX = 0.5 * (tailBack + tailFront);
  float tailHalfW = max(0.5 * (tailFront - tailBack), 0.01);
  float dTail = max(abs(p.x - tailMidX) - tailHalfW, abs(p.y - hy * 0.36) - hy * 0.34);

  // Bold mid-wing aerofoil stub projecting along the fuselage side.
  float dWing = planeSeg(p, vec2(-hx * 0.20, hy * 0.04), vec2(hx * 0.36, hy * 0.08)) - hy * 0.115;

  // Spinning propeller blur vertical disc right in front of the nose (+hx*0.88).
  float propFlicker = 0.74 + 0.26 * sin(p_prop * 18.0);
  float propH = hy * 0.54 * propFlicker;
  float dProp = planeSeg(p, vec2(hx * 0.88, -propH), vec2(hx * 0.88, propH)) - hx * 0.038;

  // Hinged belly hatch door swinging cleanly downward when p_hatch > 0.
  float hOpen = clamp(p_hatch, 0.0, 1.0);
  float hAng = hOpen * clamp(0.52 + 0.48 * p_gap, 0.40, 1.32);
  vec2 hinge = vec2(hx * 0.20, -hy * 0.25);
  float doorLen = hx * 0.36;
  vec2 doorTip = hinge + vec2(-cos(hAng) * doorLen, -sin(hAng) * doorLen);
  float dDoor = planeSeg(p, hinge, doorTip) - hy * 0.062;

  // Open payload bay recess glowing right inside the belly gap when the hatch swings down.
  vec2 bayC = vec2(hx * 0.02, -hy * (0.24 + 0.08 * hOpen));
  vec2 bayQ = (p - bayC) / vec2(hx * 0.22, max(hy * (0.05 + 0.14 * hOpen * clamp(p_gap, 0.4, 1.5)), 0.01));
  float dBay = (length(bayQ) - 1.0) * hy * 0.14;

  float dAirframe = min(min(dFuse, dCanopy), min(dTail, dWing));
  float dAll = min(min(dAirframe, dProp), hOpen > 0.02 ? min(dDoor, dBay) : dAirframe);
  float dNorm = dAll / sz.y;
  float bodyA = fill(dNorm) * live;

  // Airshow livery shading: fuselage in c0, crisp horizontal cheatline & tail trim & hatch door in c1,
  // sunlit glass canopy & open glowing belly payload bay in c2.
  float inFuse = fill(dFuse / sz.y);
  float inCanopy = fill(dCanopy / sz.y);
  float inTail = fill(dTail / sz.y);
  float inWing = fill(dWing / sz.y);
  float inDoor = hOpen > 0.02 ? fill(dDoor / sz.y) : 0.0;
  float inBay = hOpen > 0.05 ? fill(dBay / sz.y) * smoothstep(0.05, 0.35, hOpen) : 0.0;
  float inProp = fill(dProp / sz.y);

  vec3 col = mix(mix(c0, INK, 0.22), c0, 0.45 + 0.55 * clamp(0.5 + p.y / max(hy, 0.01), 0.0, 1.0));
  // Bold livery stripe running down the side of the fuselage + accented tail fin & wing.
  float stripe = smoothstep(hy * 0.075, hy * 0.02, abs(p.y - fuseMid)) * inFuse;
  col = mix(col, c1, max(max(stripe * 0.92, inTail * 0.85), max(inWing * 0.95, inDoor)));
  // Bright cockpit canopy bubble & glowing open hatch bay.
  col = mix(col, c2, max(inCanopy * 0.92, inBay * 0.96));
  // Nose spinner accent & semi-bright propeller blur disc.
  float noseCap = smoothstep(0.84, 0.92, tx) * inFuse;
  col = mix(col, c1, noseCap * 0.9);
  col = mix(col, mix(c1, c2, 0.65), inProp * 0.85);

  vec3 rgb = inked(col, dNorm);
  float glowA = EDGE * (0.24 + 0.28 * hOpen * inBay) * halo(max(dNorm, 0.0), 0.16) * live;
  float a = max(bodyA, glowA);
  vec3 outRgb = mix(mix(c0, c2, 0.5), rgb, bodyA / max(a, 1e-4));
  return vec4(outRgb, a);
}`,
});
