// Shapes for the postcard over a desk: a flat card seen from a low angle, hovering at a height that changes across
// it (one corner lower than the rest), and the shadow it throws on the desk. The shadow is worked out from where
// each desk point looks at the lamp: the lamp's soft edge grows with the gap to the card, so the shadow is a
// hairline where the card nearly touches and a wide grey blur under the corner that still floats.
// Both shapes share one set of geometry numbers, in effect units, so they always agree:
//   hc, kx, ky  the card's height above the desk at its middle (hc) and how fast it climbs across x and depth y
//   hw, hd      half width and half depth of the card
//   dsc         screen height of one unit of depth (the camera's squash of the desk)
//   oy          where the desk point (0, 0) sits on screen
//   slx, sly    how far the shadow leans along x and depth per unit of height (the lamp's angle)
import { defineShape } from '../core/define.ts';

const GEOMETRY = {
  hc: 1, kx: -0.2, ky: 0.1, hw: 1.1, hd: 0.7, dsc: 0.5, oy: 0, slx: 0.45, sly: 0.2,
};

/**
 * The shadow of a tilted card on the desk. The soft edge (`src` per unit of height) is wide where the card floats and
 * shrinks to a hairline where it touches. c0 is the shadow, c1 is not used (flat themes draw the shadow as
 * two solid bands of c0, a deeper core in a lighter band, instead of a soft fade).
 */
export const cardShadow = defineShape({
  name: 'card-shadow',
  about: 'The shadow of a tilted rectangle: crisp where it nearly touches the floor, blurred where it floats. Flat themes draw two bands.',
  params: { ...GEOMETRY, src: 0.4, dark: 0.7, hair: 0.012 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = uv * SIZE;
  float gy = (q.y - p_oy) / p_dsc;
  // Follow the ray from this desk point toward the lamp up to the card's plane: t is its height there.
  float den = max(0.35, 1.0 + p_kx * p_slx + p_ky * p_sly);
  float t = max(0.0, (p_hc + p_kx * q.x + p_ky * gy) / den);
  vec2 h = vec2(q.x - p_slx * t, gy - p_sly * t);
  vec2 dd = abs(h) - vec2(p_hw, p_hd) + 0.08;
  float d = length(max(dd, 0.0)) + min(max(dd.x, dd.y), 0.0) - 0.08;
  float w = max(p_src * t, p_hair);
  float occ = 1.0 - smoothstep(-w, w, d);
  // Fade out before the quad's edge so a wide blur is never cut into a square.
  occ *= 1.0 - smoothstep(0.82, 1.0, max(abs(uv.x), abs(uv.y)));
  // Contact: darker the closer the card is to the desk.
  float soft = clamp(occ * (p_dark + 0.3 * (1.0 - smoothstep(0.0, 0.7, t))), 0.0, 1.0);
  // Flat styles: a solid core and a solid outer band, as wide as the blur would be.
  float hard = step(EDGE, 0.2);
  float umbra = step(0.7, occ);
  float band = step(0.3, occ);
  vec3 rgb = mix(c0 * 0.55, mix(c0, c0 * 0.6, umbra), hard);
  return vec4(rgb, mix(soft, band, hard));
}`,
});

/**
 * The postcard itself: a rounded rectangle lying flat, drawn with its edge toward the viewer so the tilt shows. c0 is
 * the card's face, c1 its border and writing, c2 the picture and the stamp. The face lightens or darkens with the way
 * it tilts toward the lamp, and a thin edge shows underneath.
 */
export const postcard = defineShape({
  name: 'postcard',
  about: 'A flat card seen from a low angle, tilted by its height slopes: border, picture, stamp and address lines.',
  params: { ...GEOMETRY, edge: 0.07 },
  glsl: `float cardD(vec2 q) {
  float den = p_dsc + p_ky;
  float y = (q.y - p_oy - p_hc - p_kx * q.x) / den;
  vec2 dd = abs(vec2(q.x, y)) - vec2(p_hw, p_hd) + 0.07;
  return length(max(dd, 0.0)) + min(max(dd.x, dd.y), 0.0) - 0.07;
}
vec4 shape(vec2 uv) {
  vec2 q = uv * SIZE;
  float den = p_dsc + p_ky;
  float y = (q.y - p_oy - p_hc - p_kx * q.x) / den;
  vec2 g = vec2(q.x / p_hw, y / p_hd);
  float dFace = cardD(q) / SIZE.x;
  float dSide = cardD(q + vec2(0.0, p_edge)) / SIZE.x;
  float face = fillw(dFace, 0.2);
  float side = fillw(dSide, 0.2);
  // Lit more when it tilts toward the lamp.
  float lit = clamp(1.0 + 1.5 * (p_kx * p_slx + p_ky * p_sly), 0.6, 1.15);
  // Border, picture on the left (sky, ground, sun), stamp and address lines on the right.
  float border = smoothstep(-0.09, -0.07, cardD(q));
  vec3 col = c0;
  vec2 pc = (g - vec2(-0.5, 0.0)) / vec2(0.38, 0.72);
  float pic = step(max(abs(pc.x), abs(pc.y)), 1.0);
  vec3 scene = mix(c2, mix(c0, c2, 0.35), step(pc.y, -0.2));
  scene = mix(scene, c1, step(length((pc - vec2(0.35, 0.45)) * vec2(1.0, 1.4)), 0.28));
  col = mix(col, scene, pic);
  vec2 sp = (g - vec2(0.7, 0.55)) / vec2(0.2, 0.28);
  float stamp = step(max(abs(sp.x), abs(sp.y)), 1.0);
  float stampIn = step(max(abs(sp.x), abs(sp.y)), 0.55);
  col = mix(col, c2, stamp);
  col = mix(col, c0, stampIn * 0.5);
  float line = 0.0;
  for (int i = 0; i < 3; i++) {
    float ly = -0.1 - 0.3 * float(i);
    float lx1 = 0.8 - 0.14 * float(i);
    line = max(line, step(abs(g.y - ly), 0.055) * step(0.12, g.x) * step(g.x, lx1));
  }
  col = mix(col, c1, line);
  col = mix(col, c1, border);
  col *= lit;
  vec3 edgeCol = c0 * 0.55;
  vec3 rgb = mix(edgeCol, col, face);
  float a = max(face, side);
  return vec4(inked(rgb, min(dFace, dSide)), a);
}`,
});
