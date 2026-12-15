// A generic mushroom for spore effects: a domed cap with a gill rim and spots, on a short stalk. It squashes when tapped.
import { defineShape } from '../core/define.ts';

/**
 * A mushroom standing in the quad: the gill rim of the cap sits a tenth of the half-size above the quad's centre, the
 * dome above it and the stalk below. c0 is the cap, c1 the gill rim and underside, c2 the stalk and spots.
 * squash (0..1) flattens the dome and widens it, as when the cap is tapped; stalk is the stalk's half-width.
 */
export const fungiCap = defineShape({
  name: 'fungi-cap',
  about: 'A generic mushroom: domed cap, gill rim, spots and a stalk; squash flattens the cap.',
  params: { squash: 0, stalk: 0.13, dome: 0.6, spots: 1 },
  glsl: `vec4 shape(vec2 uv) {
  float rx = 0.8 * (1.0 + 0.1 * p_squash);
  float ry = p_dome * (1.0 - 0.3 * p_squash);
  vec2 p = uv - vec2(0.0, 0.1);
  // The dome: the top half of an ellipse. Its distance is scaled back to quad units from the ellipse's own.
  float de = (length(p / vec2(rx, ry)) - 1.0) * min(rx, ry);
  float dDome = max(de, -p.y);
  // The gill rim: a thin ellipse across the base of the dome.
  float dRim = (length(p / vec2(rx * 0.97, 0.075)) - 1.0) * 0.075;
  // The stalk: a rounded bar from just under the rim down to the foot, a little wider at the foot.
  vec2 s = uv - vec2(0.0, -0.36);
  float hw = p_stalk * (1.0 + 0.35 * (0.5 - s.y / 0.7));
  vec2 q = abs(s) - vec2(hw, 0.3);
  float dStalk = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - 0.04;
  float d = min(min(dDome, dRim), dStalk);
  vec3 col = c2;
  if (dStalk > dDome + 0.0 && dStalk > dRim) col = c2;
  col = mix(col, c0, step(dDome, dStalk) * step(dDome, dRim));
  col = mix(col, c1, step(dRim, dDome) * step(dRim, dStalk));
  // Spots on the dome, three of them, in the stalk colour.
  vec2 a = p - vec2(-0.38 * rx, 0.2 * ry);
  vec2 b = p - vec2(0.05 * rx, 0.55 * ry);
  vec2 c = p - vec2(0.42 * rx, 0.22 * ry);
  float dSpot = min(min(length(a) - 0.075, length(b) - 0.09), length(c) - 0.06);
  col = mix(col, c2, p_spots * fillw(dSpot, 0.15) * step(dDome, -0.02) * step(dRim, dDome));
  return vec4(inked(col, d), fill(d));
}`,
});
