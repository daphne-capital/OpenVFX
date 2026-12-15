// The halftone dusk's panel shapes (ambient.manga): a screen-tone sky, a sun, a solid band and a bright edge. All four
// share one quad (the sky panel) and one idea of "g": how far a point is toward the horizon, 0 at the far side of the
// panel and 1 at the horizon side, along a direction turned by `angle` (0 puts the horizon at the bottom).
import { defineShape } from '../core/define.ts';

/**
 * g runs 0..1 across the panel along the horizon direction h. R is the panel's half-extent along h, so a unit of g
 * is 2R units of distance. Every shape of the effect reads its panel the same way, so the layers always agree.
 */
const FRAME = `vec2 axisH() { return vec2(sin(p_angle), -cos(p_angle)); }
float axisR(vec2 h) { return abs(h.x) * p_pw + abs(h.y) * p_ph; }
/** 1 inside the panel, 0 outside: the quad has a margin round the panel, so nothing drawn is cut by the quad's own edge. */
float inPanel(vec2 q) { vec2 d = abs(q) - vec2(p_pw, p_ph); return fillw(max(d.x, d.y) / SIZE.y, 0.03); }
float gOf(vec2 q, vec2 h, float r) { return 0.5 + 0.5 * dot(q, h) / r; }
`;

/**
 * The tone: a grid of round dots on a turned screen, each dot sized by how dark its own spot of sky is, like a printed
 * screentone. Dots are fine at the far side of the sky and grow toward the horizon. `front` is a line of g that sweeps
 * from beyond the horizon to beyond the far side: behind it the dots are fused into solid ink, and `lead` ahead of it
 * they swell. `clr` is a second line that erases the ink behind it, dots shrinking to nothing. `grow` brings the whole
 * tone in at the start. Paint it with color 'primary', color3 'accent' (the dots nearest the horizon take it).
 */
export const toneSky = defineShape({
  name: 'tone-sky',
  about: 'A screentone sky: round dots that grow toward the horizon, swell and fuse to solid behind a sweeping line, then shrink away behind a second line. Colour c0, c2 near the horizon.',
  params: { pw: 2.7, ph: 1.7, angle: 0, tone: 0.785, cell: 0.26, ink: 0.65, grad: 1.6, front: 3, clr: 3, lead: 0.3, grow: 1 },
  glsl: `${FRAME}
vec4 shape(vec2 uv) {
  vec2 q = uv * SIZE;
  vec2 h = axisH();
  float r = axisR(h);
  // Dots no finer than three art pixels, or a pixel theme turns them into noise.
  float pitch = max(p_cell, 3.0 * PIXEL * SIZE.y);
  float cs = cos(p_tone);
  float sn = sin(p_tone);
  vec2 qr = vec2(cs * q.x + sn * q.y, -sn * q.x + cs * q.y);
  vec2 cell = floor(qr / pitch);
  vec2 loc = qr - (cell + 0.5) * pitch;
  // The darkness of a dot is read at its own centre, so each dot is round and the tone steps like print.
  vec2 cen = (cell + 0.5) * pitch;
  vec2 cq = vec2(cs * cen.x - sn * cen.y, sn * cen.x + cs * cen.y);
  float g = gOf(cq, h, r);
  float base = p_ink * (0.1 + 0.9 * pow(clamp(g, 0.0, 1.0), p_grad));
  float c = mix(base, 1.0, smoothstep(p_front - p_lead, p_front, g));
  c *= p_grow * (1.0 - smoothstep(p_clr - 0.2, p_clr, g));
  float rad = pitch * 0.72 * sqrt(clamp(c, 0.0, 1.0));
  float d = (length(loc) - rad) / SIZE.y;
  float a = fillw(d, 0.12) * smoothstep(0.0, 0.02, c) * inPanel(q);
  vec3 col = mix(c0, c2, smoothstep(0.35, 0.95, g));
  return vec4(col, a);
}`,
});

/**
 * The sun: a disc, hot in the middle, at g = `gs` along the horizon direction and `side` of the panel's cross extent
 * off the middle. It is hidden behind the sweeping `front` and, as everything is, cut at the panel's edge, so it sinks
 * into the horizon. Colour c0 the disc, c1 its rim.
 */
export const dusk = defineShape({
  name: 'dusk-sun',
  about: 'A sun disc at a place along the sky\'s horizon direction, hidden once a sweeping line passes over it. c0 the disc, c1 its rim.',
  params: { pw: 2.7, ph: 1.7, angle: 0, gs: 0.3, rs: 0.5, side: -0.4, front: 3 },
  glsl: `${FRAME}
vec4 shape(vec2 uv) {
  vec2 q = uv * SIZE;
  vec2 h = axisH();
  vec2 n = vec2(-h.y, h.x);
  float r = axisR(h);
  float rn = abs(n.x) * p_pw + abs(n.y) * p_ph;
  vec2 qs = h * (2.0 * p_gs - 1.0) * r + n * p_side * 0.6 * rn;
  float rr = length(q - qs);
  float d = (rr - p_rs) / SIZE.y;
  float g = gOf(q, h, r);
  float seen = fill((g - p_front) * 2.0 * r / SIZE.y);
  float a = fill(d) * seen * step(0.001, p_rs) * inPanel(q);
  vec3 col = mix(c0, c1, smoothstep(0.62, 0.92, rr / max(p_rs, 0.001)));
  return vec4(inked(col, d), a);
}`,
});

/**
 * The solid band: everything on the horizon side of the line g = `edge`, except what a second line `clr` has already
 * erased. Colour c0. The line sweeps across the whole panel, so nothing of it is left at either end.
 */
export const duskBand = defineShape({
  name: 'dusk-band',
  about: 'A solid band of c0 on the horizon side of a sweeping line, erased behind a second line.',
  params: { pw: 2.7, ph: 1.7, angle: 0, edge: 3, clr: 3 },
  glsl: `${FRAME}
vec4 shape(vec2 uv) {
  vec2 q = uv * SIZE;
  vec2 h = axisH();
  float r = axisR(h);
  float g = gOf(q, h, r);
  float k = 2.0 * r / SIZE.y;
  float a = fill((p_edge - g) * k) * fill((g - p_clr) * k) * inPanel(q);
  return vec4(c0, a);
}`,
});

/**
 * Two thin bright lines: one on the edge of the solid band, one on the edge of the erasing sweep. Each is only inside
 * the panel while its sweep is under way. Colour c0.
 */
export const duskEdge = defineShape({
  name: 'dusk-edge',
  about: 'Two thin lines across the panel, at the band\'s edge and at the erasing sweep\'s edge. Colour c0.',
  params: { pw: 2.7, ph: 1.7, angle: 0, e1: 3, e2: 3, w: 0.02 },
  glsl: `${FRAME}
vec4 shape(vec2 uv) {
  vec2 q = uv * SIZE;
  vec2 h = axisH();
  float r = axisR(h);
  float g = gOf(q, h, r);
  float k = 2.0 * r / SIZE.y;
  float a = max(fillw(abs((g - p_e1) * k) - p_w, 0.05), fillw(abs((g - p_e2) * k) - p_w, 0.05)) * inPanel(q);
  return vec4(c0, a);
}`,
});
