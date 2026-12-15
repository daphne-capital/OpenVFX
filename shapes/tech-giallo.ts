// Shapes for the giallo corridor: a long hall seen from above, lit red from a door at its left end and blue from its
// far end, the two meeting along a hard slanted seam. All numbers are in effect units (the quad's size gives the
// units: `SIZE` is its half-width and half-height), so the hall keeps its true length whatever the quad's margin.
import { defineShape } from '../core/define.ts';

// GLSL shared by the shapes below. A band function turns a smooth 0..1 light level into n steps with an anti-aliased
// edge (hard steps on pixel art), and `corridor` finds the floor's signed distance and the place along it.
const HELPERS = `
float stepped(float x, float n) {
  float s = x * n;
  float k = floor(s);
  float fw = PIXEL > 0.0 ? 0.0001 : max(fwidth(s) * 0.75, 0.0001);
  return (k + smoothstep(1.0 - 2.0 * fw, 1.0, s - k)) / n;
}
`;

/**
 * One gel's light on the floor of the hall: a lit slab from its own end of the hall up to the seam, strongest at its
 * source and fading along the floor, with tile joins and a bright strip along each wall. dir 1 lights from the door
 * end (the left), dir -1 from the far end. front is where the seam is, 0 at the door and 1 at the far end; cover pulls
 * the lit slab back into its source (1 is whole, 0 is gone).
 */
export const gialloLight = defineShape({
  name: 'giallo-light',
  about: 'A gel-lit stretch of corridor floor, bright at its source, fading away from it, ending in a hard edge at the seam.',
  params: { lh: 3, hw: 0.9, front: 0.5, slant: 0.3, dir: 1, tile: 0.6, dens: 1, cover: 1, fall: 1.3 },
  glsl: `${HELPERS}
vec4 shape(vec2 uv) {
  vec2 q = uv * SIZE;
  float norm = max(SIZE.x, SIZE.y);
  float lh = p_lh;
  float hw = p_hw;
  vec2 b = abs(q) - vec2(lh, hw);
  float dBox = max(b.x, b.y);
  float xf = -lh + 2.0 * lh * p_front + p_slant * q.y;
  float a = p_dir > 0.0 ? q.x + lh : lh - q.x;
  float af = p_dir > 0.0 ? xf + lh : lh - xf;
  float dEnd = max(a - af, a - 2.0 * lh * p_cover);
  float d = max(dBox, dEnd) / norm;
  float lit = clamp(1.0 - a / (2.0 * lh * 0.95), 0.0, 1.0);
  float level = pow(lit, p_fall) * p_dens;
  bool hard = EDGE < 0.2;
  if (hard) level = stepped(clamp(level, 0.0, 1.0), 3.0);
  // Tile joins across and along the hall, a little brighter than the floor between them.
  vec2 tg = abs(fract(q / p_tile + 0.5) - 0.5) * p_tile;
  float join = stroke(min(tg.x, tg.y) / norm, 0.03 / norm);
  // A bright strip along each wall (the skirting), inside the lit slab only.
  float wall = stroke((abs(q.y) - (hw - 0.15)) / norm, 0.12 / norm);
  float hot = clamp(level * 0.85 + join * 0.25 + wall * 0.5, 0.0, 1.0);
  vec3 col = mix(c0, c1, hard ? stepped(hot, 3.0) * 0.9 : hot * 0.9);
  // Gloss: the wall strips and tile joins catch the colour the two gels make together (c2).
  col = mix(col, c2, clamp(wall * 0.95 + join * 0.6, 0.0, 1.0));
  float cov = fill(d);
  float alpha = hard ? cov : cov * clamp((0.22 + 0.78 * level) * (0.8 + 0.2 * join + 0.3 * wall), 0.0, 1.0);
  // A slab drawn back to almost nothing is gone, not a sliver of ink.
  alpha *= smoothstep(0.12, 0.4, 2.0 * lh * p_cover);
  if (hard) alpha = step(0.5, alpha);
  return vec4(inked(col, d), alpha);
}`,
});

/**
 * The hard seam where the two gels meet: a slanted band across the whole width of the hall, a hot thin line inside a
 * wider band of the seam colour, with a soft bloom round it on soft styles.
 */
export const gialloSeam = defineShape({
  name: 'giallo-seam',
  about: 'A hard slanted seam of colour across the corridor floor, hot in its middle line.',
  params: { lh: 3, hw: 0.9, front: 0.5, slant: 0.3, w: 0.35 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = uv * SIZE;
  float norm = max(SIZE.x, SIZE.y);
  vec2 b = abs(q) - vec2(p_lh, p_hw);
  float dBox = max(b.x, b.y);
  float xf = -p_lh + 2.0 * p_lh * p_front + p_slant * q.y;
  float dx = abs(q.x - xf);
  float dBand = max(dBox, dx - p_w * 0.5) / norm;
  float cov = fill(dBand);
  float centre = 1.0 - smoothstep(0.0, p_w * 0.5, dx);
  float line = fillw(max(dBox, dx - p_w * 0.14) / norm, 0.4);
  vec3 col = mix(c0, c1, EDGE < 0.2 ? line : max(line, centre * 0.55));
  float bloom = EDGE * 0.5 * halo(max(max(dBox, 0.0), dx - p_w * 0.5) / norm, (0.5 * p_w + 0.3) / norm) * (1.0 - smoothstep(0.02, 0.2, dBox));
  return vec4(inked(col, dBand), max(cov, bloom));
}`,
});

/**
 * The open door at the left end of the hall: a hot slab in the end wall and a wedge of its light thrown along the
 * floor. The quad's left edge is the end wall; hw is the hall's half-width, door the share of it the door spans.
 */
export const gialloDoor = defineShape({
  name: 'giallo-door',
  about: 'A bright open doorway in a corridor end wall with a wedge of light spreading from it.',
  params: { hw: 0.9, door: 0.6, thick: 0.22, reach: 1.7, flare: 0.5 },
  glsl: `${HELPERS}
vec4 shape(vec2 uv) {
  vec2 q = uv * SIZE;
  float norm = max(SIZE.x, SIZE.y);
  float x = q.x + SIZE.x;
  float dh = p_hw * p_door;
  vec2 b = abs(vec2(x - p_thick * 0.5, q.y)) - vec2(p_thick * 0.5, dh);
  float dSlab = max(b.x, b.y);
  // The wedge: wider than the door at the wall, widening along the floor while it fades.
  float wedgeHalf = dh * (0.85 + p_flare * x / max(p_reach, 0.1));
  float dWedge = max(abs(q.y) - min(wedgeHalf, p_hw), max(x - p_reach, p_thick - x));
  float slab = fill(dSlab / norm);
  float wedge = fill(dWedge / norm);
  float along = clamp(1.0 - x / p_reach, 0.0, 1.0);
  bool hard = EDGE < 0.2;
  float tone = hard ? stepped(along, 3.0) : along;
  vec3 col = mix(c0, c1, slab > 0.5 ? 1.0 : tone * 0.8);
  float alpha = hard ? max(slab, wedge) : max(slab, wedge * (0.15 + 0.5 * along));
  float d = min(slab > 0.5 ? dSlab : dWedge, 1.0) / norm;
  return vec4(inked(col, d), alpha);
}`,
});

/**
 * Haze hanging in the hall's light: slow drifting clouds that take the colour of the gel they float in (c0 on the
 * door's side, c1 on the far side, c2 in the seam). Soft in soft styles, hard-edged patches in hard ones.
 */
export const gialloHaze = defineShape({
  name: 'giallo-haze',
  about: 'Drifting haze across the corridor, tinted by whichever light it is in: c0 near the door, c1 beyond the seam, c2 at the seam.',
  params: { lh: 3, hw: 0.9, front: 0.5, slant: 0.3, level: 1, w: 0.35, scale: 1, drift: 1, cover: 1 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = uv * SIZE;
  float norm = max(SIZE.x, SIZE.y);
  vec2 b = abs(q) - vec2(p_lh, p_hw);
  float dBox = max(max(b.x, b.y), q.x + p_lh - 2.0 * p_lh * p_cover) / norm;
  float xf = -p_lh + 2.0 * p_lh * p_front + p_slant * q.y;
  float side = q.x - xf;
  // The cloud pattern goes round a closed loop of the noise domain once per period, so the haze never jumps.
  float ang = 6.2831853 * U;
  vec2 loopv = 0.9 * p_drift * vec2(cos(ang), sin(ang));
  float n = fbm(q * vec2(0.75, 1.15) / p_scale + loopv + vec2(SEED * 0.0 + PLAY * 17.0, 3.0));
  float seamMix = 1.0 - smoothstep(p_w * 0.5, p_w * 2.2, abs(side));
  vec3 col = mix(side < 0.0 ? c0 : c1, c2, seamMix);
  bool hard = EDGE < 0.2;
  float cov;
  if (hard) {
    cov = fillw((0.6 - n * clamp(p_level, 0.0, 1.5) * 0.9) * 0.4, 0.3) * fill(dBox);
  } else {
    cov = smoothstep(0.3, 0.8, n) * min(p_level, 1.5) * 0.5 * fill(dBox);
  }
  return vec4(inked(col, dBox), cov);
}`,
});
