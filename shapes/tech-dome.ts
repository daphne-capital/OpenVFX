// Shapes for a glass dome seen from the front: its curved wall and the fog on its inside. Both draw the upper half of
// an ellipse standing on a floor line at base (a share of the quad's half-height from its middle); radius and height
// are the ellipse's half-width and height as shares of the quad's half-width and half-height. Lengths below are in
// units, so lines keep one width however flat or tall the dome is.
import { defineShape } from '../core/define.ts';

/** Shared GLSL: the ellipse of the dome's wall, as a distance in units (positive outside), and the scale it was taken at. */
const WALL = `
  vec2 w = vec2(uv.x * SIZE.x, (uv.y - p_base) * SIZE.y);
  vec2 ab = vec2(p_radius, p_height) * SIZE;
  vec2 qn = w / ab;
  float er = length(qn);
  float grad = max(length(qn / ab) / max(er, 1e-4), 1e-4);
  float dWall = (er - 1.0) / grad;
`;

/**
 * The dome's glass: a curved wall in c0 that meets a floor line, with a bright highlight in c1 along the upper left.
 * radius is the wall's share of the quad's half-size; width is the line's width in units.
 */
export const domeGlass = defineShape({
  name: 'dome-glass',
  about: 'A half-ellipse wall and floor line: c0 the glass, c1 the highlight. radius and height are shares of the quad half-width and half-height, base is the floor line place (-1 the bottom edge); width is in units.',
  params: { radius: 0.89, height: 0.7, base: -0.7, width: 0.08, shine: 1 },
  glsl: `vec4 shape(vec2 uv) {${WALL}
  float hw = max(p_width * 0.5, 0.75 * PIXEL * SIZE.y);
  float dArc = max(abs(dWall) - hw, -w.y);
  float dBase = max(abs(w.y) - hw, abs(w.x) - ab.x);
  float d = min(dArc, dBase) / SIZE.y;
  float ang = atan(qn.y, qn.x);
  float dHl = max(abs((er - 0.9) / grad) - hw * 0.45, (abs(ang - 2.15) - 0.3) * ab.x * 0.9) / SIZE.y;
  float hl = fill(dHl) * step(0.001, p_shine);
  float line = max(fill(d), EDGE * 0.45 * halo(max(d, 0.0), 2.0 * hw / SIZE.y + 0.02));
  float inkD = d * max(1.0, 0.12 / max(hw / SIZE.y, 1e-4));
  return vec4(mix(inked(c0, inkD), c1, hl * p_shine), max(line, hl * p_shine * 0.9));
}`,
});

/**
 * Fog on the inside of the dome: soft haze in c0, lighter c1 where it is thin, with up to three clear round windows
 * cut out of it. A flat style has no see-through paint, so there (solid 1) the fog is patches of solid c0 instead,
 * and fog sets how much of the wall they cover. A window is a centre (wNx, wNy) as a share of the wall's half-width
 * and half-height, and a radius wNr as a share of the half-width; a radius of 0 is no window.
 */
export const domeFog = defineShape({
  name: 'dome-fog',
  about: 'Haze on the inside of the dome wall: c0 haze, c1 thin haze; fog is its density; up to three clear windows (wNx, wNy centre, wNr radius); solid 1 draws patches for flat styles.',
  params: { radius: 0.89, height: 0.7, base: -0.7, fog: 0.5, solid: 0, w1x: -0.42, w1y: 0.42, w1r: 0, w2x: 0.38, w2y: 0.62, w2r: 0, w3x: 0.04, w3y: 0.22, w3r: 0 },
  glsl: `vec4 shape(vec2 uv) {${WALL}
  float inside = fill(max(dWall, -w.y) / SIZE.y);
  float n = fbm(w * 1.3 + PLAY * 40.0);
  float rim = 0.6 + 0.4 * smoothstep(0.1, 1.0, er);
  vec2 r1 = (qn - vec2(p_w1x, p_w1y)) * ab;
  vec2 r2 = (qn - vec2(p_w2x, p_w2y)) * ab;
  vec2 r3 = (qn - vec2(p_w3x, p_w3y)) * ab;
  float h1 = length(r1) - p_w1r * ab.x;
  float h2 = length(r2) - p_w2r * ab.x;
  float h3 = length(r3) - p_w3r * ab.x;
  float softHole = smoothstep(-0.02, 0.16, h1) * smoothstep(-0.02, 0.16, h2) * smoothstep(-0.02, 0.16, h3);
  float hardHole = step(0.0, h1) * step(0.0, h2) * step(0.0, h3);
  float hazy = p_fog * (0.45 + 0.9 * smoothstep(0.2, 0.85, n)) * rim;
  float blot = step(0.8 - 0.32 * clamp(p_fog, 0.0, 1.2), n);
  float a = mix(hazy * softHole, blot * hardHole, p_solid) * inside;
  return vec4(mix(c0, c1, 0.55 * (1.0 - smoothstep(0.2, 0.8, n))), clamp(a, 0.0, 1.0));
}`,
});
