// Shapes for a camera lunging in on a face: the frame with its dark border and corner brackets, the speed lines that
// rush toward it, and the eye it lands on. Every size is in units, read from the quad's own size, so a frame keeps its
// real line width however wide it is; nothing in them moves by itself, the effect sets every number.
import { defineShape } from '../core/define.ts';

/**
 * A rectangular window: corner brackets and a hairline round it in c0, a bright inner line on the brackets in c1, and a
 * border in c2 that closes the picture outside the window (a soft fade in soft styles, a solid mat in flat ones). The
 * window is clear.
 */
export const lensFrame = defineShape({
  name: 'lens-frame',
  about:
    'A clear rectangular window with corner brackets (c0, bright inner line c1) and a border outside it (c2). w and h are the ' +
    'window\'s half-width and half-height, round its corner radius, line the bracket thickness, tick how far each bracket ' +
    'runs along the edge, band how wide the border is, dim how dark it is in soft styles, flash how much the inner line ' +
    'blazes (0 to 1); all in units.',
  params: { w: 3, h: 1.7, round: 0.15, line: 0.06, tick: 0.7, band: 0.5, dim: 0.7, flash: 0 },
  thin: 'line',
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = uv * SIZE;
  float k = 1.0 / SIZE.y;
  vec2 b = vec2(max(p_w, 0.0001), max(p_h, 0.0001));
  float r = min(p_round, min(b.x, b.y));
  vec2 e = abs(q) - b + r;
  float dBox = length(max(e, 0.0)) + min(max(e.x, e.y), 0.0) - r;
  float ln = max(p_line, 0.0001);
  // Corner brackets: near a corner along either edge.
  float near = step(max(b.x - abs(q.x), b.y - abs(q.y)), p_tick);
  float edge = stroke(dBox * k, ln * k) * near + stroke(dBox * k, ln * 0.35 * k) * (1.0 - near);
  float heart = stroke(dBox * k, ln * 0.4 * k) * near;
  // The border outside the window: soft fade in soft styles, a solid mat in flat ones.
  float band = max(p_band, 0.0001);
  float outside = fillw(-dBox * k, ln * k);
  float mat = EDGE > 0.2 ? p_dim * (1.0 - smoothstep(0.0, band, dBox)) : 1.0 - step(band, dBox);
  float bandA = mat * outside * step(0.0001, p_band);
  // A lip of the line colour on the border's inner half, where it meets the window.
  float lip = step(dBox, 0.45 * band) * step(0.0001, p_band);
  float a = edge + bandA * (1.0 - edge);
  vec3 bandCol = mix(c2, c0, lip * (EDGE > 0.2 ? 0.55 : 1.0));
  vec3 col = (c0 * edge + bandCol * bandA * (1.0 - edge)) / max(a, 0.0001);
  col = mix(col, mix(c1, c0, 1.0 - p_flash), heart);
  col = mix(col, c1, p_flash * edge * 0.6);
  return vec4(col, a);
}`,
});

/**
 * Speed lines rushing in from the edges toward a window: each starts outside the quad's edge and its head slides inward as
 * push goes 0 to 1. Nothing is drawn over the window or its border.
 */
export const lensRays = defineShape({
  name: 'lens-rays',
  about:
    'Straight lines that rush inward from the edge of the quad (c0, bright heart c1), kept clear of the window w by h and ' +
    'its border band. count is how many lines, width their half-width at the tail, len their length as a share of the ' +
    'distance from the quad edge to the window, push how far in the heads have come (0 at the edge, 1 at the border).',
  params: { w: 3, h: 1.7, band: 0.5, count: 24, width: 0.06, len: 0.5, push: 0 },
  thin: 'width',
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = uv * SIZE;
  float k = 1.0 / SIZE.y;
  vec2 b = vec2(max(p_w, 0.0001), max(p_h, 0.0001));
  vec2 e = abs(q) - b;
  float dBox = length(max(e, 0.0)) + min(max(e.x, e.y), 0.0) - p_band;
  float n = max(floor(p_count + 0.5), 1.0);
  float ang = atan(q.y, q.x) / 6.2831853 + 0.5;
  float cell = floor(ang * n);
  float hh = hash21(vec2(cell, 3.0));
  float hs = hash21(vec2(cell, 11.0));
  float r = length(q);
  float across = abs(fract(ang * n) - 0.5) * 6.2831853 * r / n;
  // Rays run radially: from the quad edge in toward the window, at their own pace.
  float reachOut = length(SIZE);
  float reachIn = length(vec2(p_w, p_h)) * 0.7;
  float full = max(reachOut - reachIn, 0.01);
  float len = full * p_len * (0.5 + hh);
  float head = mix(reachOut + len, reachIn, clamp(p_push * (0.7 + 0.3 * hs), 0.0, 1.0));
  float tail = head + len;
  float along = max(head - r, r - tail);
  float wr = p_width * (0.3 + 0.7 * clamp((r - head) / max(len, 0.0001), 0.0, 1.0));
  // The lines taper to a point at the quad's edge, so the quad never cuts one off.
  wr *= 1.0 - smoothstep(0.7, 0.98, max(abs(uv.x), abs(uv.y)));
  float d = max(across - wr, along);
  d = max(d, -dBox);
  float a = fillw(d * k, 2.0 * p_width * k);
  float heart = fillw((across - wr * 0.4) * k, 0.1) * step(along, 0.0);
  vec3 col = mix(c0, c1, heart);
  return vec4(col, a);
}`,
});

/**
 * An eye seen in close-up: an almond lid, a white, a round iris with a dark pupil and a catchlight. open is how far the lid is
 * open, 0 closed (nothing drawn) to 1; look shifts the iris sideways.
 */
export const lensEye = defineShape({
  name: 'lens-eye',
  about:
    'An open eye: lid outline c0, white c2, iris c1 with an ink pupil and a catchlight. w is its half-width and h its half-height ' +
    'when wide open, open how far the lid is open (0 draws nothing), iris the iris radius as a share of h, look shifts the iris ' +
    'sideways (-1 to 1), lid the outline thickness; sizes in units.',
  params: { w: 0.7, h: 0.32, open: 1, iris: 0.6, look: 0, lid: 0.05, pupil: 0.45 },
  thin: 'lid',
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = uv * SIZE;
  float k = 1.0 / SIZE.y;
  float hOpen = max(p_h * p_open, 0.0);
  float live = step(0.001, p_open);
  float x = clamp(abs(q.x) / max(p_w, 0.0001), 0.0, 1.0);
  float ye = hOpen * (1.0 - x * x);
  // The almond: the lid's curve above and below, closed at the corners.
  float d = max(abs(q.y) - ye, abs(q.x) - p_w) * 0.8;
  float lidw = max(p_lid, 0.0001);
  float body = fill(d * k);
  float lidA = stroke(d * k, lidw * k) * live;
  vec2 ic = vec2(p_look * p_w * 0.3, 0.0);
  float ir = p_iris * p_h;
  float di = length(q - ic) - ir;
  float irisA = fill(di * k) * body;
  float pupilA = fill((length(q - ic) - ir * p_pupil) * k) * irisA;
  float ring = smoothstep(0.55, 1.0, length(q - ic) / max(ir, 0.0001));
  vec3 irisCol = mix(c1, c1 * 0.5, ring);
  vec2 cl = ic + vec2(-0.3, 0.3) * ir;
  float light = fill((length(q - cl) - ir * 0.2) * k) * irisA;
  vec3 col = c2;
  col = mix(col, irisCol, irisA);
  col = mix(col, INK, pupilA);
  col = mix(col, c2, light);
  col = mix(col, c0, lidA);
  float a = max(body * live, lidA);
  return vec4(col, a);
}`,
});
