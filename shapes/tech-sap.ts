// Shapes for the sap spout: a tapped tree with a metal spile, a bead of sap and a tin pail with a rising sap line.
import { defineShape } from '../core/define.ts';

/**
 * A metal spile driven into a bark slab. c0 is the metal, c1 its bright face, c2 the bark. The nozzle ends at
 * uv (0.1, -0.5), where the bead hangs.
 */
export const sapSpout = defineShape({
  name: 'sap-spout',
  about: 'A bark slab on the left with a short metal spile slanting out of it and bending down into a nozzle at (0.1, -0.5).',
  params: { grain: 1 },
  thin: '',
  glsl: `float segDist(vec2 p, vec2 a, vec2 b) {
  vec2 pa = p - a;
  vec2 ba = b - a;
  float h = clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0);
  return length(pa - ba * h);
}
vec4 shape(vec2 uv) {
  // Bark: a tall rounded slab down the left edge, with long vertical grooves.
  vec2 q = uv - vec2(-0.74, -0.15);
  vec2 bd = abs(q) - vec2(0.15, 0.7);
  float dBark = length(max(bd, 0.0)) + min(max(bd.x, bd.y), 0.0) - 0.05;
  float groove = vnoise(vec2(uv.x * 14.0, uv.y * 2.2 + SEED * 7.0));
  vec3 bark = c2 * mix(1.0, 0.58, smoothstep(0.35, 0.8, groove) * p_grain);
  // The spile: a tube slanting down from the bark, then a nozzle turning down.
  float dTube = segDist(uv, vec2(-0.62, 0.12), vec2(0.1, -0.02)) - 0.115;
  float dNoz = segDist(uv, vec2(0.1, -0.02), vec2(0.1, -0.4)) - mix(0.115, 0.075, clamp((-0.02 - uv.y) / 0.38, 0.0, 1.0));
  float dCollar = segDist(uv, vec2(-0.62, -0.1), vec2(-0.62, 0.34)) - 0.075;
  float dMetal = min(min(dTube, dNoz), dCollar);
  // A round tube is brightest along its axis and darker toward its lower edge.
  float shade = clamp(-dMetal / 0.11, 0.0, 1.0);
  vec3 metal = mix(c0, c1, shade * 0.85);
  float aMetal = fillw(dMetal, 0.12);
  float aBark = fill(dBark);
  vec3 col = mix(inked(bark, dBark), inked(metal, dMetal), aMetal);
  return vec4(col, max(aBark, aMetal));
}`,
});

/**
 * A bead of sap. Its bottom is a round drop of radius r1 and its top tapers to a thin neck of length h: a hanging
 * bead has a short neck that stretches before it lets go, a falling drop is a long point behind a round head.
 */
export const sapBead = defineShape({
  name: 'sap-bead',
  about: 'A teardrop: a round bottom of radius r1 and a tapering neck of length h. c0 is its rim, c1 its bright centre.',
  params: { r1: 0.3, r2: 0.05, h: 0.2 },
  glsl: `float teardrop(vec2 p, float r1, float r2, float h) {
  p.x = abs(p.x);
  float b = (r1 - r2) / h;
  float a = sqrt(1.0 - b * b);
  float k = dot(p, vec2(-b, a));
  float d = dot(p, vec2(a, b)) - r1;
  d = k < 0.0 ? length(p) - r1 : d;
  d = k > a * h ? length(p - vec2(0.0, h)) - r2 : d;
  return d;
}
vec4 shape(vec2 uv) {
  float h = max(max(p_h, 0.02), (p_r1 - min(p_r2, p_r1 * 0.9)) * 1.3 + 0.02);
  vec2 q = uv - vec2(0.0, -h * 0.5);
  float d = teardrop(q, p_r1, min(p_r2, p_r1 * 0.9), h);
  // Brighter toward the middle of the round head, so the bead reads as a lens of clear liquid.
  float head = clamp(1.0 - length(q - vec2(0.0, 0.0)) / max(p_r1, 0.01), 0.0, 1.0);
  vec3 col = mix(c0, c1, head * 0.8);
  float a = max(fill(d), EDGE * 0.5 * halo(max(d, 0.0), 0.1));
  return vec4(inked(col, d), a);
}`,
});

/**
 * A tin pail cut open from the side: its walls, a rim with two lugs, a wire handle and the sap inside, up to a line
 * that ripples. c0 is the tin, c1 the sap, c2 the bright line of the sap's surface and the rim.
 */
export const sapPail = defineShape({
  name: 'sap-pail',
  about: 'A tin pail with a wire handle, seen from the side with the sap inside it up to uv height `level`; wave ripples that line.',
  params: { level: -0.2, wave: 0, phase: 0, bottom: 0.58, top: 0.72 },
  thin: '',
  glsl: `vec4 shape(vec2 uv) {
  float yb = -0.85;
  float yt = 0.55;
  float t = 0.12;
  float k = clamp((uv.y - yb) / (yt - yb), 0.0, 1.0);
  float half_ = mix(p_bottom, p_top, k);
  float dx = abs(uv.x) - half_;
  // Outer body, then the open inside cut out of it: the walls and the floor of the pail.
  float outer = max(dx, max(yb - uv.y, uv.y - yt));
  float inner = max(dx + t, max(yb + t - uv.y, uv.y - yt - 1.0));
  float dWall = max(outer, -inner);
  // The rim: a lip that sticks out past the wall at the top, and two small lugs for the handle.
  float dRim = max(abs(uv.y - yt) - 0.06, abs(uv.x) - (p_top + 0.075));
  float dLug = length(vec2(abs(uv.x) - (p_top + 0.04), uv.y - (yt - 0.03))) - 0.06;
  // The wire handle: a thin arc from lug to lug over the top.
  vec2 hc = vec2(0.0, yt - 0.03);
  float hr = p_top + 0.04;
  float dHandle = abs(length((uv - hc) * vec2(1.0, 1.0 / 0.55)) - hr) - 0.055;
  dHandle = max(dHandle, hc.y - uv.y);
  float dTin = min(min(dWall, dRim), min(dLug, dHandle));
  // The sap, held between the walls, with a surface that ripples as a standing wave.
  float lvl = p_level + p_wave * sin(uv.x * 9.0 / max(p_top, 0.3)) * cos(p_phase) * 0.06;
  float dSap = max(max(dx + t * 0.9, yb + t * 0.9 - uv.y), uv.y - lvl);
  float depthK = clamp((lvl - uv.y) / 0.9, 0.0, 1.0);
  vec3 sap = c1 * (1.0 - 0.3 * depthK);
  float dLine = max(abs(uv.y - lvl) - 0.022, dx + t * 0.9);
  float aSap = fill(dSap) * 0.9;
  float aLine = fillw(dLine, 0.04);
  float aTin = fillw(dTin, 0.08);
  vec3 col = inked(c0, dTin);
  col = mix(sap, col, aTin);
  col = mix(col, c2, aLine * (1.0 - aTin));
  float a = max(aTin, max(aSap, aLine));
  return vec4(col, a);
}`,
});
