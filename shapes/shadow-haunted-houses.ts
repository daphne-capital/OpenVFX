// A short flight of stairs with a banister, seen from the side, for shadow.haunted-houses. The five treads rise
// to the right from a hall floor on the left; the banister runs parallel to the nosings and ends at a newel post.
import { defineShape } from '../core/define.ts';

/**
 * The stair, drawn in the quad's own units (uv -1..1): the floor at y = -0.78, five treads 0.30 wide and 0.17 high
 * starting at x = -0.74, a rail parallel to the nosings and a baluster on each tread. c0 is the wood, c1 the banister
 * and its posts, c2 the pale worn edge of every tread.
 */
export const hauntedStair = defineShape({
  name: 'haunted-stair',
  about: 'A flight of five wooden stairs with a banister and a newel post, over a strip of hall floor. c0 wood, c1 banister, c2 worn tread edges.',
  params: { wear: 1 },
  thin: '',
  glsl: `float boxD(vec2 p, vec2 c, vec2 h) {
  vec2 q = abs(p - c) - h;
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0);
}
float segD(vec2 p, vec2 a, vec2 b) {
  vec2 pa = p - a;
  vec2 ba = b - a;
  float h = clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0);
  return length(pa - ba * h);
}
vec4 shape(vec2 uv) {
  // The solid of the stair: five boxes, each reaching from its tread edge to the right.
  float dSteps = 1000.0;
  float dTop = 1000.0;
  float dRiser = 1000.0;
  float rightX = 0.82;
  float floorY = -0.78;
  for (int k = 0; k < 5; k++) {
    float fk = float(k);
    float x0 = -0.74 + 0.30 * fk;
    float top = floorY + 0.17 * (fk + 1.0);
    dSteps = min(dSteps, boxD(uv, vec2((x0 + rightX) * 0.5, (top + floorY) * 0.5), vec2((rightX - x0) * 0.5, (top - floorY) * 0.5)));
    // The worn lip along the top of each tread, and a subtle shaded band along each riser.
    dTop = min(dTop, boxD(uv, vec2(x0 + 0.15, top - 0.014), vec2(0.15, 0.016)));
    dRiser = min(dRiser, boxD(uv, vec2(x0 + 0.025, top - 0.09), vec2(0.025, 0.075)));
  }
  float dFloor = boxD(uv, vec2(-0.01, floorY - 0.06), vec2(0.83, 0.06));
  float dWood = min(dSteps, dFloor);
  // Boards in the wood: grain on the stairs, riser depth and accent trim on the hall floor.
  float grain = vnoise(vec2(uv.x * 6.0, uv.y * 28.0));
  vec3 wood = c0 * (0.82 + 0.28 * grain);
  wood = mix(wood, c0 * 0.72, fillw(dRiser, 0.04) * 0.55);
  float aFloor = fillw(dFloor, 0.05) * step(uv.y, floorY + 0.005);
  vec3 floorCol = c1 * (0.78 + 0.22 * step(0.5, fract(uv.x * 4.5 + 0.3)));
  wood = mix(wood, floorCol, aFloor);

  // The banister: a rail parallel to the nosings, a baluster on each tread and a newel post at the foot.
  float px = PIXEL;
  float railW = max(0.036, px * 0.85);
  float postW = max(0.040, px * 0.9);
  float balW = max(0.024, px * 0.65);
  float capR = max(0.064, px * 1.15);
  float postX = -0.76;
  float railY0 = -0.10;
  float railSlope = 0.5667;
  float dRail = segD(uv, vec2(postX, railY0), vec2(0.76, railY0 + railSlope * 1.52)) - railW;
  float dPost = boxD(uv, vec2(postX, (floorY + railY0) * 0.5), vec2(postW, (railY0 - floorY) * 0.5));
  float dCap = length(uv - vec2(postX, railY0 + 0.045)) - capR;
  float dBal = 1000.0;
  for (int k = 0; k < 5; k++) {
    float fk = float(k);
    float x = -0.74 + 0.30 * fk + 0.15;
    float top = floorY + 0.17 * (fk + 1.0);
    float ry = railY0 + railSlope * (x - postX);
    dBal = min(dBal, boxD(uv, vec2(x, (top + ry) * 0.5), vec2(balW, (ry - top) * 0.5)));
  }
  float dRailAll = min(min(dRail, dPost), min(dCap, dBal));
  float aWood = fillw(dWood, 0.09);
  float aRail = fillw(dRailAll, 0.05);
  float aLip = fillw(dTop, 0.035) * aWood;
  // Scale the ink distance on the slender rail and balusters so flat themes keep their colour inside the outline.
  float inkRail = dRailAll * 2.6;
  vec3 col = inked(wood, dWood);
  col = mix(col, c2, aLip * 0.8 * p_wear);
  col = mix(col, inked(c1, inkRail), aRail);
  return vec4(col, max(aWood, aRail));
}`,
});
