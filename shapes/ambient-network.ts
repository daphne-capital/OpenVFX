// A small neural network, drawn as three shapes that share one layout: its wires, its nodes and the sparks that
// run along the wires. Each shape draws the whole network inside its quad, in the quad's own units, so the three
// stay exactly in step. The layout: column 0 is one input node, the last column one output node, and the columns
// between hold `rows` nodes each. Every hidden node is wired to the three nodes beside it in the next column; the
// input is wired to every node of the first hidden column and every node of the last hidden column to the output.
// A front moves across the columns (`front`, in columns): a node lights as it passes and cools with `decay`.
import { defineShape } from '../core/define.ts';

const SHARED = {
  cols: 5, rows: 4, front: 0, decay: 0.8, node: 0.16, wire: 0.03, gap: 0.5, half: 2.7, jit: 0.3, var: 0.5, charge: 0,
} as const;

// Layout and timing, as GLSL. Distances are in units; the theme's edge functions want the quad's own scale, so each
// shape divides by SIZE.y (the quad is 2 high) before it calls fill() or stroke().
const LAYOUT = `
float colSpace() { return 2.0 * p_half / (p_cols - 1.0); }
float rowsIn(float c) { return (c < 0.5 || c > p_cols - 1.5) ? 1.0 : p_rows; }
vec2 nodeAt(float c, float j) {
  float n = rowsIn(c);
  vec2 base = vec2(mix(-p_half, p_half, c / (p_cols - 1.0)), (j - (n - 1.0) * 0.5) * p_gap);
  if (n < 1.5) return base;
  float s = floor(PLAY * 61.0);
  vec2 h = vec2(hash21(vec2(c * 7.0 + 1.0, j * 3.0 + s)), hash21(vec2(j * 5.0 + 2.0, c * 11.0 + s + 3.0))) - 0.5;
  return base + p_jit * h * vec2(0.45 * colSpace(), 0.6 * p_gap);
}
float actOf(float c, float j) {
  return mix(1.0, 0.4 + 0.6 * hash21(vec2(c + 9.0, j + 5.0 + floor(PLAY * 37.0))), p_var);
}
// Light fades out before the quad's edge, so a glow is never cut into a flat side.
float rim(vec2 uv) { return 1.0 - smoothstep(0.7, 0.98, max(abs(uv.x), abs(uv.y))); }
float colLit(float c) {
  float s = p_front - c;
  float l = smoothstep(-0.1, 0.06, s) * exp(-max(s, 0.0) * p_decay);
  return c < 0.5 ? max(l, p_charge) : l;
}
`;

// Every wire of the two gaps beside the nearest column, folded together with max() by wireAt (defined per shape).
const GAPS = `
vec3 gapWires(vec2 q, float c) {
  vec3 r = vec3(0.0);
  if (c < 0.0 || c > p_cols - 2.0) return r;
  float w = p_front - c;
  if (c < 0.5) {
    vec2 a = nodeAt(0.0, 0.0);
    for (int j = 0; j < 8; j++) {
      r = max(r, step(float(j) + 0.5, p_rows) * wireAt(q, a, nodeAt(1.0, float(j)), 1.0, w));
    }
  } else if (c > p_cols - 2.5) {
    vec2 b = nodeAt(p_cols - 1.0, 0.0);
    for (int j = 0; j < 8; j++) {
      r = max(r, step(float(j) + 0.5, p_rows) * wireAt(q, nodeAt(c, float(j)), b, actOf(c, float(j)), w));
    }
  } else {
    for (int j = 0; j < 8; j++) {
      float fj = float(j);
      float on = step(fj + 0.5, p_rows);
      vec2 a = nodeAt(c, fj);
      float act = actOf(c, fj);
      r = max(r, on * wireAt(q, a, nodeAt(c + 1.0, fj), act, w));
      r = max(r, on * step(0.5, fj) * wireAt(q, a, nodeAt(c + 1.0, max(fj - 1.0, 0.0)), act, w));
      r = max(r, on * step(fj, p_rows - 1.5) * wireAt(q, a, nodeAt(c + 1.0, min(fj + 1.0, p_rows - 1.0)), act, w));
    }
  }
  return r;
}
vec3 allWires(vec2 q) {
  float cn = floor((q.x + p_half) / colSpace() + 0.5);
  return max(gapWires(q, cn - 1.0), gapWires(q, cn));
}
`;

/**
 * The wires. c0 is a wire carrying the signal, c1 a wire at rest. Thin lines that thicken and brighten as the front
 * passes and cool behind it; soft themes add a glow round a lit wire.
 */
export const netWires = defineShape({
  name: 'net-wires',
  about: 'The wires of a small neural network: thin lines between columns of nodes that light as a front passes along them.',
  params: { ...SHARED },
  thin: 'wire',
  glsl: `${LAYOUT}
vec3 wireAt(vec2 q, vec2 a, vec2 b, float act, float w) {
  vec2 ba = b - a, pa = q - a;
  float t = clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0);
  float d = length(pa - ba * t);
  float lw = w - t;
  float lit = act * smoothstep(-0.05, 0.05, lw) * exp(-max(lw, 0.0) * p_decay);
  float hw = 0.5 * p_wire * (1.0 + (PIXEL > 0.0 ? 0.0 : 1.5) * lit);
  float cov = stroke(d / SIZE.y, hw / SIZE.y);
  float glowR = p_wire * 7.0 + 0.04;
  float bloom = EDGE * 0.55 * lit * halo(max(d - hw, 0.0), glowR);
  return vec3(cov, cov * lit, bloom);
}
${GAPS}
vec4 shape(vec2 uv) {
  vec2 q = uv * SIZE;
  vec3 r = allWires(q);
  float hot = clamp(r.y / max(r.x, 0.001), 0.0, 1.0);
  vec3 col = mix(c1, c0, smoothstep(0.0, 0.6, hot));
  float rest = mix(1.0, 0.45 + 0.55 * hot, clamp(EDGE * 1.2, 0.0, 1.0));
  return vec4(col, max(r.x * rest, r.z * rim(uv)));
}`,
});

/**
 * The nodes. c0 is a node that is firing, c1 a node at rest, c2 the hot centre of one at full strength. The first
 * is a square (the pixel fed in) and the last a larger disc (the output).
 */
export const netNodes = defineShape({
  name: 'net-nodes',
  about: 'The nodes of a small neural network: a square input pixel, columns of discs and one larger output disc, each lighting as the front passes.',
  params: { ...SHARED },
  thin: 'node',
  glsl: `${LAYOUT}
vec4 shape(vec2 uv) {
  vec2 q = uv * SIZE;
  float cn = clamp(floor((q.x + p_half) / colSpace() + 0.5), 0.0, p_cols - 1.0);
  float n = rowsIn(cn);
  float colL = colLit(cn);
  float d = 1e3;
  float L = 0.0;
  float rr = p_node;
  for (int j = 0; j < 8; j++) {
    float fj = float(j);
    vec2 o = q - nodeAt(cn, fj);
    float l = colL * (n < 1.5 ? 1.0 : actOf(cn, fj));
    float r = p_node * (0.8 + 0.7 * l) * (n < 1.5 ? 1.4 : 1.0);
    float dj = cn < 0.5 ? max(abs(o.x), abs(o.y)) - r * 0.9 : length(o) - r;
    if (fj < n - 0.5 && dj < d) { d = dj; L = l; rr = r; }
  }
  float du = d / SIZE.y;
  float small = max(rr / SIZE.y, 0.002);
  float cover = fillw(du, small);
  float k = clamp(-d / max(rr, 0.001), 0.0, 1.0);
  vec3 body = mix(c1, c0, smoothstep(0.0, 0.7, L));
  body = mix(body, c2, smoothstep(0.55, 1.0, L) * mix(0.5, 1.0, k));
  float bloom = EDGE * 0.7 * L * halo(max(d, 0.0), max(min(rr * 4.5, 0.48 * colSpace() - rr), 0.05));
  vec3 col = inked(body, du * max(1.0, 0.05 / small));
  float rest = mix(1.0, 0.55 + 0.45 * L, clamp(EDGE * 1.2, 0.0, 1.0));
  float a = max(cover * rest, bloom * rim(uv));
  return vec4(mix(body, col, step(0.001, cover)), a);
}`,
});

/** The sparks. c0 is the white-hot middle of a spark, c1 its rim and glow: one bright dot riding each lit wire. */
export const netSparks = defineShape({
  name: 'net-sparks',
  about: 'The sparks that ride the wires of a small neural network: one bright dot on every wire the front is crossing.',
  params: { ...SHARED, head: 0.1 },
  glsl: `${LAYOUT}
vec3 wireAt(vec2 q, vec2 a, vec2 b, float act, float w) {
  if (w < 0.0 || w > 1.0) return vec3(0.0);
  float r = p_head * (0.65 + 0.45 * act);
  float dist = length(q - mix(a, b, w));
  float cover = fillw((dist - r) / SIZE.y, r / SIZE.y);
  float bloom = EDGE * 0.8 * halo(max(dist - r, 0.0), r * 5.0);
  return vec3(cover, bloom, r);
}
${GAPS}
vec4 shape(vec2 uv) {
  vec2 q = uv * SIZE;
  vec3 s = allWires(q);
  return vec4(mix(c1, c0, smoothstep(0.0, 1.0, s.x)), max(s.x, s.y * rim(uv)));
}`,
});
