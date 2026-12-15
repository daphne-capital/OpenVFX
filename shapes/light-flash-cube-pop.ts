// Shapes for light.flash-cube-pop: a camera hot-shoe pedestal with ratchet hub, a 3/4-projected
// rotating four-face flash cube with crisp parabolic reflector bowls and spent-face darkening, a bright
// firing bulb & lingering pale edge rim overlay, and an expanding square-bulb pop burst ring.
import { defineShape } from '../core/define.ts';

// Shared 2.5D isometric-perspective cube geometry: continuously wraps any yaw >= 0 across the 4 faces
// so the cube always shows genuine 3D sculptural depth with zero discontinuity across PI/2 boundaries.
const CUBE_GLSL = `
float fcpBox(vec2 p, vec2 b) {
  vec2 q = abs(p) - b;
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0);
}
float fcpSegDist(vec2 p, vec2 a, vec2 b) {
  vec2 pa = p - a;
  vec2 ba = b - a;
  float h = clamp(dot(pa, ba) / max(dot(ba, ba), 1e-5), 0.0, 1.0);
  return length(pa - ba * h);
}
float fcpFaceSdf(vec2 p, float x0, float x1, float yBot0, float yBot1, float yTop0, float yTop1) {
  float span = max(x1 - x0, 1e-4);
  float tx = clamp((p.x - x0) / span, 0.0, 1.0);
  float yb = mix(yBot0, yBot1, tx);
  float yt = mix(yTop0, yTop1, tx);
  float dx = max(x0 - p.x, p.x - x1);
  float dy = max(yb - p.y, p.y - yt);
  return max(dx, dy);
}
float fcpTopCapSdf(vec2 p, vec2 v0, vec2 v1, vec2 v2, vec2 v3) {
  vec2 e0 = v1 - v0; vec2 e1 = v2 - v1; vec2 e2 = v3 - v2; vec2 e3 = v0 - v3;
  float s0 = e0.x * (p.y - v0.y) - e0.y * (p.x - v0.x);
  float s1 = e1.x * (p.y - v1.y) - e1.y * (p.x - v1.x);
  float s2 = e2.x * (p.y - v2.y) - e2.y * (p.x - v2.x);
  float s3 = e3.x * (p.y - v3.y) - e3.y * (p.x - v3.x);
  float dEdge = min(min(fcpSegDist(p, v0, v1), fcpSegDist(p, v1, v2)),
                    min(fcpSegDist(p, v2, v3), fcpSegDist(p, v3, v0)));
  float inside = (s0 >= 0.0 && s1 >= 0.0 && s2 >= 0.0 && s3 >= 0.0) ? -1.0 : 1.0;
  return dEdge * inside;
}
struct CubeProj {
  float faceIdx;
  float localYaw;
  float xL; float xM; float xR;
  float yBotL; float yBotM; float yBotR;
  float yTopL; float yTopM; float yTopR;
  vec2 topBack;
  float wLeft; float wRight;
};
CubeProj fcpProject(float yaw, float s, float h, float yCenter) {
  float halfPi = 1.5707963;
  float faceIdx = floor(max(yaw, 0.0) / halfPi);
  float a = clamp(yaw - faceIdx * halfPi, 0.0, halfPi);
  float c = cos(a);
  float sn = sin(a);
  float tilt = 0.22;

  float xL = (-c - sn) * s;
  float xM = (c - sn) * s;
  float xR = (c + sn) * s;

  float zL = (c - sn) * s;
  float zM = (-c - sn) * s;
  float zR = (-c + sn) * s;
  float zB = (c + sn) * s;
  float xB = (-c + sn) * s;

  CubeProj pr;
  pr.faceIdx = faceIdx;
  pr.localYaw = a;
  pr.xL = xL; pr.xM = xM; pr.xR = xR;
  pr.yBotL = yCenter - h + zL * tilt;
  pr.yBotM = yCenter - h + zM * tilt;
  pr.yBotR = yCenter - h + zR * tilt;
  pr.yTopL = yCenter + h + zL * tilt;
  pr.yTopM = yCenter + h + zM * tilt;
  pr.yTopR = yCenter + h + zR * tilt;
  pr.topBack = vec2(xB, yCenter + h + zB * tilt);
  pr.wLeft = max(xM - xL, 0.0);
  pr.wRight = max(xR - xM, 0.0);
  return pr;
}
vec4 fcpOver(vec4 top, vec4 under) {
  float a = top.a + under.a * (1.0 - top.a);
  vec3 c = (top.rgb * top.a + under.rgb * under.a * (1.0 - top.a)) / max(a, 1e-4);
  return vec4(c, a);
}`;

/**
 * The camera hot-shoe pedestal, rotating ratchet hub collar, and cast ground shadow beneath the cube.
 */
export const flashHotShoe = defineShape({
  name: 'flash-hot-shoe',
  about:
    'A camera hot-shoe pedestal of c0 and c1 with a ratchet collar, c2 ready dot and cast shadow scaled by shadowDepth.',
  thin: '',
  params: {
    /** 0.1 light studio shadow .. 1.0 deep darkroom shadow contrast. */
    shadowDepth: 0.65,
    /** Rotation angle in radians (animates the ratchet teeth as the cube turns). */
    yaw: 0.22,
    /** Flash illumination pulse 0..1. */
    flash: 0,
  },
  glsl: `${CUBE_GLSL}
vec4 shape(vec2 uv) {
  float flatMode = 1.0 - smoothstep(0.15, 0.3, EDGE);

  // Crisp elliptical cast shadow tucked cleanly inside the quad (no quad-edge clipping!).
  vec2 shP = (uv - vec2(0.0, -0.66)) * vec2(1.0, 3.4);
  float dShadow = length(shP) - (0.6 + 0.1 * p_shadowDepth);
  float softSh = (1.0 - smoothstep(0.0, 0.14, max(dShadow, 0.0))) * (0.42 + 0.45 * p_shadowDepth);
  float flatSh = fillw(dShadow, 0.12);
  float shadowA = mix(softSh, flatSh, flatMode);
  vec3 shadowCol = c1 * mix(0.84, 0.54, p_shadowDepth);

  // Camera hot-shoe stepped rail base + central cylindrical ratchet stem (rich un-crushed c1 secondary!).
  float dBase = fcpBox(uv - vec2(0.0, -0.58), vec2(0.52, 0.1)) - 0.026;
  float dRail = fcpBox(uv - vec2(0.0, -0.49), vec2(0.4, 0.05)) - 0.016;
  float dHub = fcpBox(uv - vec2(0.0, -0.41), vec2(0.24, 0.064)) - 0.014;
  float dMount = min(min(dBase, dRail), dHub);
  float mountA = fillw(dMount, 0.1);

  // Rotating ratchet tooth notches on the hub collar.
  float tooth = step(0.5, fract((uv.x * 7.5) + p_yaw * 1.8)) * fillw(dHub + 0.018, 0.08);
  // Glowing ready-indicator jewel on the hot-shoe front face.
  float dDot = length(uv - vec2(0.3, -0.58)) - 0.044;
  float dotA = fillw(dDot, 0.08);

  float shade = mix(1.0, 0.68, p_shadowDepth);
  vec3 mountCol = mix(c1 * shade, c0 * (0.9 + 0.2 * p_flash), fillw(dRail, 0.08) * 0.72 + 0.18 * smoothstep(-0.62, -0.4, uv.y));
  mountCol = mix(mountCol, c0, tooth * 0.45);
  mountCol = mix(mountCol, c2, dotA * 0.96);
  mountCol = inked(mountCol, dMount);

  vec4 outCol = vec4(shadowCol, shadowA);
  outCol = fcpOver(vec4(mountCol, mountA), outCol);
  return outCol;
}`,
});

/**
 * The heroic 3/4-projected rotating four-face flash cube: crisp acrylic outer bezel (c0 primary),
 * jewel-clean recessed parabolic reflector bowls (c2 accent, sized/brightened by faceTint with zero
 * muddy RGB mixing), and spent-face darkening (c1 secondary scaled by shadowDepth).
 */
export const flashCubeBody = defineShape({
  name: 'flash-cube-body',
  about:
    'A 3/4-projected rotating four-face flash cube with c0 acrylic casing, c2 parabolic reflector bowls and c1 spent-face shading.',
  thin: '',
  params: {
    /** Continuous yaw angle in radians (starts near 0.22 and turns smoothly past PI/2). */
    yaw: 0.22,
    /** How spent/dark Face 0 is (0 fresh .. 1 spent after POP #1). */
    face0Spent: 0,
    /** Flash brightness on Face 0 (0..1) and Face 1 (0..1). */
    flash0: 0,
    flash1: 0,
    /** 0.05 compact inner accent lens .. 1.0 broad richly tinted accent reflector bowl & prism rim. */
    faceTint: 0.55,
    /** 0.1 airy studio contrast .. 1.0 deep darkroom spent-face & bevel contrast. */
    shadowDepth: 0.65,
  },
  glsl: `${CUBE_GLSL}
vec3 fcpRenderFace(vec2 fc, float spent, float flash, float shadeSide, float faceTint, float shadowDepth) {
  float rBowl = length(fc);
  float edgeMax = max(abs(fc.x), abs(fc.y));
  // Rich c1 (secondary) spent-face & outer-chassis shade (deepens with shadowDepth without crushing chroma to black!).
  vec3 spentCol = c1 * mix(0.95, 0.54, shadowDepth);
  // Outer bezel band uses rich c1 (secondary) casing frame; inner housing panel uses c0 (primary).
  float outerCollar = step(0.84, edgeMax);
  vec3 freshHousing = mix(c0 * shadeSide, c1 * (0.94 * shadeSide), outerCollar * 0.92);
  vec3 housingCol = mix(freshHousing, spentCol, spent * (0.65 + 0.35 * shadowDepth));

  // Parabolic reflector dish with faceted radial mirror ribs (reads unmistakably as a flash-cube reflector!).
  float bowlR = 0.54 + 0.24 * faceTint;
  float bowlMask = 1.0 - smoothstep(bowlR - 0.08, bowlR, rBowl);
  float dishRing = 0.5 + 0.5 * cos(rBowl * 14.0);
  float dishAng = atan(fc.y, fc.x);
  float facetRib = 0.5 + 0.5 * cos(dishAng * 8.0);
  float dishLuster = 0.78 + 0.16 * dishRing + 0.14 * facetRib;
  // Active reflector glows pure c2 (accent); spent reflector dims cleanly into rich c1 (secondary).
  vec3 dishCol = mix(c2 * dishLuster * shadeSide, spentCol * (0.85 + 0.14 * dishRing), spent * (0.62 + 0.32 * shadowDepth));

  // Inner clear vertical glass flash bulb + crisp metallic base pin inside the parabolic reflector.
  float dBulbGlass = length(vec2(fc.x * 1.45, (fc.y - 0.05) * 0.88)) - 0.22;
  float bulbMask = 1.0 - smoothstep(-0.04, 0.05, dBulbGlass);
  float dBulbStem = fcpBox(fc - vec2(0.0, -0.24), vec2(0.09, 0.12));
  float stemMask = 1.0 - smoothstep(-0.03, 0.04, dBulbStem);
  float filament = 1.0 - smoothstep(0.03, 0.09, length(fc - vec2(0.0, 0.08)));
  vec3 bulbCol = mix(c0 * (1.05 + 0.35 * flash), spentCol * 0.72, spent * 0.75);
  bulbCol = mix(bulbCol, c0 * 1.32, filament * (1.0 - spent * 0.8));

  // Accent corner prism trim along the inner lip (grows with faceTint).
  float trimMask = step(0.75, edgeMax) * step(edgeMax, 0.85) * step(0.35, faceTint);

  vec3 col = mix(housingCol, dishCol, bowlMask * 0.96);
  col = mix(col, spentCol * 0.85, stemMask * 0.85);
  col = mix(col, bulbCol, bulbMask * 0.92);
  col = mix(col, c2 * shadeSide, trimMask * (0.35 + 0.55 * faceTint) * (1.0 - spent * 0.75));
  return col;
}
vec4 shape(vec2 uv) {
  float flatMode = 1.0 - smoothstep(0.15, 0.3, EDGE);
  float s = 0.46;
  float h = 0.44;
  float yc = 0.08;
  CubeProj pr = fcpProject(p_yaw, s, h, yc);

  // Identify which logical face (0, 1, 2) is currently on the left vs right side of the projection!
  float leftIdx = pr.faceIdx;
  float leftSpent = leftIdx < 0.5 ? p_face0Spent : 0.0;
  float leftFlash = leftIdx < 0.5 ? p_flash0 : p_flash1;
  float rightFlash = leftIdx < 0.5 ? p_flash1 : 0.0;

  float dLeft = pr.wLeft > 0.015
    ? fcpFaceSdf(uv, pr.xL, pr.xM, pr.yBotL, pr.yBotM, pr.yTopL, pr.yTopM)
    : 9.0;
  float dRight = pr.wRight > 0.015
    ? fcpFaceSdf(uv, pr.xM, pr.xR, pr.yBotM, pr.yBotR, pr.yTopM, pr.yTopR)
    : 9.0;
  float dTop = fcpTopCapSdf(
    uv,
    vec2(pr.xM, pr.yTopM),
    vec2(pr.xR, pr.yTopR),
    pr.topBack,
    vec2(pr.xL, pr.yTopL)
  );

  float dAll = min(min(dLeft, dRight), dTop);
  float leftA = fillw(dLeft, 0.08);
  float rightA = fillw(dRight, 0.08);
  float topA = fillw(dTop, 0.08);

  // Subtle side lighting contrast across the two cube faces.
  float leftShade = mix(1.0, 0.82 - 0.14 * p_shadowDepth, pr.localYaw / 1.5707963);
  float rightShade = mix(0.76 - 0.18 * p_shadowDepth, 1.0, pr.localYaw / 1.5707963);

  vec3 leftCol = c0;
  if (pr.wLeft > 0.02) {
    float lx = (uv.x - pr.xL) / max(pr.wLeft, 1e-4);
    float ly = (uv.y - mix(pr.yBotL, pr.yBotM, lx)) / max(h * 2.0, 1e-4);
    vec2 fc = vec2((lx - 0.5) * 2.0, (ly - 0.5) * 2.0);
    leftCol = fcpRenderFace(fc, leftSpent, leftFlash, leftShade, p_faceTint, p_shadowDepth);
  }

  vec3 rightCol = c0;
  if (pr.wRight > 0.02) {
    float rx = (uv.x - pr.xM) / max(pr.wRight, 1e-4);
    float ry = (uv.y - mix(pr.yBotM, pr.yBotR, rx)) / max(h * 2.0, 1e-4);
    vec2 fc = vec2((rx - 0.5) * 2.0, (ry - 0.5) * 2.0);
    rightCol = fcpRenderFace(fc, 0.0, rightFlash, rightShade, p_faceTint, p_shadowDepth);
  }

  // Acrylic top cap in rich c1 (secondary) deck with a bright c0 (primary) central housing ring & c2 (accent) jewel.
  vec3 topCol = c1 * mix(1.0, 0.78, p_shadowDepth);
  float topCenterD = length((uv - vec2(0.0, yc + h)) * vec2(1.0, 2.3));
  float capDisc = fillw(topCenterD - (0.12 + 0.08 * p_faceTint), 0.08) * topA;
  float capRing = fillw(abs(topCenterD - 0.24) - 0.032, 0.08) * topA;
  topCol = mix(topCol, c0, capRing * 0.88);
  topCol = mix(topCol, c2, capDisc * 0.85);

  vec4 col = vec4(0.0);
  col = fcpOver(vec4(topCol, topA), col);
  col = fcpOver(vec4(leftCol, leftA), col);
  col = fcpOver(vec4(rightCol, rightA), col);

  // Crisp vertical corner seam & outer cube ink outline.
  float seamD = fcpSegDist(uv, vec2(pr.xM, pr.yBotM), vec2(pr.xM, pr.yTopM));
  float seamMask = fillw(seamD - 0.014, 0.06) * clamp(leftA + rightA, 0.0, 1.0);
  col.rgb = mix(col.rgb, c1 * 0.4, seamMask * mix(0.45, 0.72, flatMode));

  col.rgb = inked(col.rgb, dAll);
  return col;
}`,
});

/**
 * The hot firing bulb filament flare AND the signature lingering soft pale rim along the edge
 * of the face that just went dark as the cube turns a quarter turn!
 */
export const flashBulbRim = defineShape({
  name: 'flash-bulb-rim',
  about:
    'The hot c0 bulb filament flare when a face fires plus the signature lingering soft pale rim along the just-darkened cube edge.',
  thin: '',
  params: {
    yaw: 0.22,
    flash0: 0,
    flash1: 0,
    /** Strength of the lingering pale rim along the receding darkened edge of Face 0 (0..1). */
    edgeRim: 0,
    faceTint: 0.55,
  },
  glsl: `${CUBE_GLSL}
vec4 shape(vec2 uv) {
  float flatMode = 1.0 - smoothstep(0.15, 0.3, EDGE);
  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));
  float s = 0.46;
  float h = 0.44;
  float yc = 0.08;
  CubeProj pr = fcpProject(p_yaw, s, h, yc);

  float leftIdx = pr.faceIdx;
  float leftFlash = leftIdx < 0.5 ? p_flash0 : p_flash1;
  float rightFlash = leftIdx < 0.5 ? p_flash1 : 0.0;

  vec4 outCol = vec4(0.0);

  // 1. Left-side face firing bulb flare.
  if (leftFlash > 0.01 && pr.wLeft > 0.06) {
    vec2 centerL = vec2((pr.xL + pr.xM) * 0.5, (pr.yBotL + pr.yBotM + pr.yTopL + pr.yTopM) * 0.25);
    vec2 q = uv - centerL;
    float r = length(q);
    float coreR = 0.14 + 0.18 * leftFlash;
    float dCore = r - coreR;
    float starD = min(fcpBox(q, vec2(0.54 * leftFlash, 0.028 + 0.024 * leftFlash)),
                      fcpBox(q, vec2(0.028 + 0.024 * leftFlash, 0.54 * leftFlash)));
    float softA = clamp(max(fillw(dCore, 0.15), max(EDGE * 0.85 * halo(max(dCore, 0.0), 0.32 * leftFlash + 0.04),
                  (1.0 - smoothstep(0.0, 0.06, max(starD, 0.0))) * 0.88)), 0.0, 1.0) * leftFlash;
    float flatA = clamp(max(fillw(dCore, 0.12), fillw(starD, 0.1)), 0.0, 1.0) * step(0.16, leftFlash);
    float a = mix(softA, flatA, flatMode);
    vec3 col = mix(c1, c0, clamp(fillw(dCore, 0.16) + 0.55 * (1.0 - smoothstep(0.0, 0.28, r)), 0.0, 1.0));
    outCol = fcpOver(vec4(col, a), outCol);
  }

  // 2. Right-side face firing bulb flare.
  if (rightFlash > 0.01 && pr.wRight > 0.06) {
    vec2 centerR = vec2((pr.xM + pr.xR) * 0.5, (pr.yBotM + pr.yBotR + pr.yTopM + pr.yTopR) * 0.25);
    vec2 q = uv - centerR;
    float r = length(q);
    float coreR = 0.14 + 0.18 * rightFlash;
    float dCore = r - coreR;
    float starD = min(fcpBox(q, vec2(0.54 * rightFlash, 0.028 + 0.024 * rightFlash)),
                      fcpBox(q, vec2(0.028 + 0.024 * rightFlash, 0.54 * rightFlash)));
    float softA = clamp(max(fillw(dCore, 0.15), max(EDGE * 0.85 * halo(max(dCore, 0.0), 0.32 * rightFlash + 0.04),
                  (1.0 - smoothstep(0.0, 0.06, max(starD, 0.0))) * 0.88)), 0.0, 1.0) * rightFlash;
    float flatA = clamp(max(fillw(dCore, 0.12), fillw(starD, 0.1)), 0.0, 1.0) * step(0.16, rightFlash);
    float a = mix(softA, flatA, flatMode);
    vec3 col = mix(c1, c0, clamp(fillw(dCore, 0.16) + 0.55 * (1.0 - smoothstep(0.0, 0.28, r)), 0.0, 1.0));
    outCol = fcpOver(vec4(col, a), outCol);
  }

  // 3. Signature lingering soft pale rim along the receding dark edge of Face 0!
  if (p_edgeRim > 0.01) {
    float dVert = fcpSegDist(uv, vec2(pr.xL, pr.yBotL), vec2(pr.xL, pr.yTopL));
    float dMid = leftIdx < 0.5 ? fcpSegDist(uv, vec2(pr.xM, pr.yBotM), vec2(pr.xM, pr.yTopM)) : 9.0;
    float dTopE = leftIdx < 0.5 ? fcpSegDist(uv, vec2(pr.xL, pr.yTopL), vec2(pr.xM, pr.yTopM)) : 9.0;
    float dRim = min(dVert, min(dMid * 1.12, dTopE * 1.08));
    float rimW = max((0.028 + 0.024 * p_edgeRim) * mix(1.0, 1.3, flatMode), 0.95 * px);

    float softRim = max(stroke(dRim, rimW), EDGE * 0.78 * halo(max(dRim - rimW * 0.5, 0.0), 0.11)) * p_edgeRim;
    float flatRim = stroke(dRim, max(rimW * p_edgeRim, 0.85 * PIXEL)) * step(0.75 * px, rimW * p_edgeRim);
    float aRim = mix(softRim, flatRim, flatMode);

    vec3 rimCol = mix(c1, c0, 0.76);
    outCol = fcpOver(vec4(rimCol, clamp(aRim, 0.0, 1.0)), outCol);
  }

  return outCol;
}`,
});

/**
 * Expanding rounded-square flash pop burst ring & 4-corner diagonal flare brackets thrown outward
 * when a cube face fires. Uses `accent` (c0) boldly so 3-colour lists shine across every theme!
 */
export const flashPopRing = defineShape({
  name: 'flash-pop-ring',
  about:
    'A crisp expanding rounded-square flash pop ring of c0 and c1 radiating outward from the firing cube face.',
  thin: '',
  params: {
    /** Ring expansion radius in uv units (0.22..0.88). */
    radius: 0.45,
    /** Ring stroke thickness in uv units (thins smoothly to 0 as it finishes, zero flat dither!). */
    width: 0.12,
    faceTint: 0.55,
  },
  glsl: `${CUBE_GLSL}
vec4 shape(vec2 uv) {
  float flatMode = 1.0 - smoothstep(0.15, 0.3, EDGE);
  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));

  float cornerR = p_radius * 0.22;
  float dSq = fcpBox(uv, vec2(p_radius - cornerR, p_radius - cornerR)) - cornerR;
  float d = abs(dSq);
  float w = p_width * 0.5;

  // Four crisp diagonal corner flare brackets outside the square pop ring.
  vec2 dUv = abs(uv);
  float diag = abs(dUv.x - dUv.y) * 0.70710678;
  float rad = length(uv);
  float dTick = max(diag - w * 0.7, abs(rad - (p_radius * 1.16 + 0.05)) - (0.08 + w * 0.85));

  float softA = clamp(max(
    max(stroke(d, w), EDGE * 0.62 * halo(max(d - w * 0.5, 0.0), w * 2.3 + 0.025)),
    stroke(dTick, w * 0.75) * 0.9
  ), 0.0, 1.0);

  // Flat themes: solid crisp thinned square ring + corner brackets (gone cleanly once below 0.75 px).
  float flatRing = stroke(d, max(w, 0.9 * PIXEL)) * step(0.75 * px, w);
  float flatTicks = stroke(dTick, max(w * 0.8, 0.85 * PIXEL)) * step(0.8 * px, w);
  float flatA = clamp(max(flatRing, flatTicks), 0.0, 1.0);

  float a = mix(softA, flatA, flatMode);
  // Keep flat-theme colours crisp & pure (no muddy cyan-yellow blend on toon light).
  float coreBand = clamp(1.0 - d / max(w * 1.35, 1e-4), 0.0, 1.0);
  float coreMix = mix(coreBand * 0.48, step(0.68, coreBand) * 0.85, flatMode);
  vec3 col = mix(c0, c2, (1.0 - p_faceTint) * 0.15 * (1.0 - flatMode));
  col = mix(col, c1, coreMix);
  return vec4(col, a);
}`,
});
