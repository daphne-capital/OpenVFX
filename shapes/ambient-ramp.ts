// Shapes for ambient.ancient-wonders: a packed earth ramp, a wall of stone courses, a block on wooden rollers and
// the shadow the block throws on the wall. Every length is a fraction of the quad's half-size (the quad is 2 high).
import { defineShape } from '../core/define.ts';

const TRIANGLE = `
float rampTri(vec2 p, vec2 a, vec2 b, vec2 c) {
  vec2 e0 = b - a, e1 = c - b, e2 = a - c;
  vec2 v0 = p - a, v1 = p - b, v2 = p - c;
  vec2 q0 = v0 - e0 * clamp(dot(v0, e0) / dot(e0, e0), 0.0, 1.0);
  vec2 q1 = v1 - e1 * clamp(dot(v1, e1) / dot(e1, e1), 0.0, 1.0);
  vec2 q2 = v2 - e2 * clamp(dot(v2, e2) / dot(e2, e2), 0.0, 1.0);
  float s = e0.x * e2.y - e0.y * e2.x;
  vec2 d = min(min(vec2(dot(q0, q0), s * (v0.x * e0.y - v0.y * e0.x)),
                   vec2(dot(q1, q1), s * (v1.x * e1.y - v1.y * e1.x))),
                   vec2(dot(q2, q2), s * (v2.x * e2.y - v2.y * e2.x)));
  return -sqrt(d.x) * sign(d.y);
}
`;

/**
 * A packed earth ramp seen from the side: a wedge rising from its foot at (x0, y0) to its crest at (x1, y1), on a
 * strip of ground. c0 is the earth, c1 the darker lines of its compacted layers and c2 the pale crust on top.
 */
export const earthRamp = defineShape({
  name: 'earth-ramp',
  about: 'A side view of a packed earth ramp on a strip of ground, with layer lines, pebbles and a pale crust. c0 earth, c1 layer lines, c2 crust.',
  params: { x0: -0.9, x1: 0.1, y0: -0.5, y1: -0.1, strip: 0.06, line: 0.018 },
  glsl: `${TRIANGLE}
vec4 shape(vec2 uv) {
  vec2 a = vec2(p_x0, p_y0), b = vec2(p_x1, p_y1), c = vec2(p_x1, p_y0);
  float dW = rampTri(uv, a, b, c);
  vec2 q = abs(uv - vec2(0.0, p_y0 - p_strip * 0.5)) - vec2(0.97, p_strip * 0.5);
  float dS = length(max(q, vec2(0.0))) + min(max(q.x, q.y), 0.0);
  float d = min(dW, dS);
  vec2 t = normalize(b - a);
  vec2 n = vec2(-t.y, t.x);
  bool onRamp = dW < dS;
  // How far below the surface this point is: along the slope on the ramp, straight down in the ground strip.
  float depth = onRamp ? -dot(uv - a, n) : (p_y0 - uv.y);
  float along = onRamp ? dot(uv - a, t) : uv.x;
  float lw = p_line;
  float spacing = 0.1 + 4.0 * PIXEL;
  float lines = stroke((fract(depth / spacing + 0.5) - 0.5) * spacing, lw) * step(spacing * 0.9, depth);
  // Pebbles: one small block per cell, in a few cells only.
  vec2 cell = floor(vec2(along, depth) / 0.12);
  float h = hash21(cell + 3.0);
  vec2 centre = (cell + 0.5 + 0.28 * vec2(hash21(cell + 7.0) - 0.5, hash21(cell + 11.0) - 0.5)) * 0.12;
  vec2 rel = vec2(along, depth) - centre;
  float pebble = step(0.62, h) * fillw(length(rel) - 0.016 - 0.012 * h, 0.12) * step(0.05, depth);
  float crust = step(depth, 0.035);
  vec3 col = c0;
  col = mix(col, c1, max(lines, pebble * 0.85));
  col = mix(col, c2, crust);
  return vec4(inked(col, d), fillw(d, 0.12));
}`,
});

/**
 * A wall of dressed stone seen from the front: rows of blocks of height hc with staggered joints, from a top edge at
 * ytop down to ybot. c0 is the stone, c1 the tone some blocks take, c2 the pale edge of the top course.
 */
export const courseWall = defineShape({
  name: 'course-wall',
  about: 'A front view of a stone wall in staggered courses of equal blocks. c0 stone, c1 the tone some blocks take, c2 the pale top edge.',
  params: { x1: 0.1, x2: 0.9, ybot: -0.55, ytop: -0.1, hc: 0.24, bw: 0.4, joint: 0.012 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 mid = vec2(0.5 * (p_x1 + p_x2), 0.5 * (p_ybot + p_ytop));
  vec2 q = abs(uv - mid) - vec2(0.5 * (p_x2 - p_x1), 0.5 * (p_ytop - p_ybot));
  float d = length(max(q, vec2(0.0))) + min(max(q.x, q.y), 0.0);
  float w = (p_ytop - uv.y) / p_hc;
  float row = floor(w);
  float stagger = mod(row, 2.0) * 0.5;
  float xr = (uv.x - p_x1) / p_bw - stagger;
  float block = floor(xr);
  float rowLine = abs(fract(w + 0.5) - 0.5) * p_hc;
  float joint = abs(fract(xr + 0.5) - 0.5) * p_bw;
  // The block's own tone and a bevel at its top.
  float h = hash21(vec2(block, row) + 5.0);
  vec3 col = mix(c0, c1, step(0.55, h) * 0.55);
  float edge = max(stroke(rowLine, p_joint), stroke(joint, p_joint));
  col = mix(col, c0 * 0.4, edge);
  float topEdge = step(w, 0.12);
  col = mix(col, c2, topEdge * (1.0 - edge));
  return vec4(inked(col, d), fillw(d, 0.12));
}`,
});

/**
 * One big stone block on a row of wooden rollers, lying on the x axis of its own quad (turn the quad to lie on a
 * slope). The block's centre is at height blockY and the rollers' centres at rollY; `slide` is how far the block has
 * travelled, in quad units, which turns the rollers, and `rn` of them, spaced over the block's length, are carried
 * round: each shrinks away at the front and the rear. c0 is the stone, c1 the lit top face, c2 the wood.
 */
export const stoneBlock = defineShape({
  name: 'stone-block',
  about: 'A dressed stone block on wooden rollers, with a lit top face and chisel lines. c0 stone, c1 top face, c2 wood.',
  params: { bx: 0.7, by: 0.4, blockY: 0.1, roll: 0.1, rollY: -0.4, slide: 0, rn: 3, chip: 0.012 },
  glsl: `vec4 shape(vec2 uv) {
  // Rollers first, under the block.
  float rollCover = 0.0;
  vec3 rollCol = c2;
  float rollD = 1.0;
  float span = 2.0 * p_bx + 2.2 * p_roll;
  float gap = span / max(p_rn, 1.0);
  for (int i = 0; i < 6; i++) {
    float on = step(float(i) + 0.5, p_rn);
    float x = mod(float(i) * gap - 0.5 * p_slide + 0.5 * span, span) - 0.5 * span;
    float fit = 1.0 - smoothstep(0.5 * span - 2.2 * p_roll, 0.5 * span - 0.2 * p_roll, abs(x));
    float r = p_roll * fit * on;
    vec2 rel = uv - vec2(x, p_rollY);
    float dr = length(rel) - r;
    if (dr < rollD) {
      rollD = dr;
      // The mark that shows the roller turning: the roller's centre moves at half the block's speed.
      float ang = -0.5 * p_slide / max(p_roll, 0.001) + float(i) * 2.1;
      vec2 mark = 0.55 * r * vec2(cos(ang), sin(ang));
      float dm = length(rel - mark) - 0.3 * r;
      rollCol = mix(c2, c2 * 0.55, fillw(dm, 0.15));
    }
  }
  rollCover = fillw(rollD, 0.15) * step(0.002, p_roll);
  // The block.
  vec2 q = abs(uv - vec2(0.0, p_blockY)) - vec2(p_bx, p_by) + 0.06;
  float dB = length(max(q, vec2(0.0))) + min(max(q.x, q.y), 0.0) - 0.06;
  vec2 rel = uv - vec2(0.0, p_blockY);
  float top = step(p_by * 0.62, rel.y);
  vec3 col = mix(c0, c1, top * 0.8);
  // Chisel lines: a seam across the face and a drawn margin.
  float seam = stroke(abs(rel.y - p_by * 0.62), p_chip) * step(abs(rel.x), p_bx - 0.04);
  float margin = stroke(max(abs(rel.x) - (p_bx - 0.07), abs(rel.y + 0.05 * p_by) - (p_by * 0.55)), p_chip * 0.8) * (1.0 - top);
  col = mix(col, c0 * 0.6, max(seam, margin * 0.7));
  float cover = fillw(dB, 0.25);
  vec3 body = inked(col, dB);
  vec3 outc = mix(inked(rollCol, rollD), body, cover);
  return vec4(outc, max(cover, rollCover));
}`,
});

/**
 * The shadow of the block thrown on the wall's face: a band hanging from the top edge, starting at the wall's left
 * edge x1, reaching `len` along the top and leaning further out as it drops by `drop`. c0 is the shadow colour.
 */
export const wallShadow = defineShape({
  name: 'wall-shadow',
  about: 'A long slanted shadow hanging from the top edge of a wall, from its left edge. c0 the shadow colour.',
  params: { x1: 0.1, x2: 0.9, ytop: -0.1, len: 0.3, drop: 0.3, lean: 0.4 },
  glsl: `vec4 shape(vec2 uv) {
  float dy = uv.y - p_ytop;
  float depth = -dy / max(p_drop, 0.001);
  float right = p_x1 + p_len + p_lean * depth;
  float d = max(max(p_x1 - uv.x, uv.x - min(right, p_x2)), max(dy, -dy - p_drop));
  return vec4(c0, fillw(d, 0.12) * step(0.002, p_len));
}`,
});
