// Screen shapes for the pixel/block dissolve transition (transition.block-dissolve): the cover tiles, the active
// popping-block flip glint, and the retro tile bevel grid, one shape each so every part can be restyled on its own.
// uv is -1..1 across the screen; uv * vec2(ASPECT, 1.0) gives square coordinates where the screen is 2 units high.
import { defineShape } from '../core/define.ts';

/**
 * Shared block-grid math. Divides the screen into square cells (`p_rows` across the screen height, scaled by `UNIT`),
 * assigns each cell an independent seeded cover order (`orderIn`) and reveal order (`orderOut`), and computes its
 * local pop-in progress `bt` in 0..1 and signed box distance `d` (negative inside the popping square).
 *
 * `p_phase`: +1 covering (`p_prog` 0 -> 1), -1 revealing (`p_prog` 0 -> 1), 0 calm reduced-motion fade (`p_prog` 0..1).
 */
const BLOCK_GRID = `
struct BlockCell {
  vec2 cell;
  vec2 local;
  vec2 halfSize;
  float bt;
  float d;
  float chk;
  float shade;
  float rows;
};

BlockCell blockAt(vec2 uv, float prog, float phase, float rowsIn, float pop, float sweep, float flip, float units, float seed) {
  float scale = clamp(UNIT > 0.0 ? UNIT * units : 1.0, 0.25, 4.0);
  float rows = max(2.0, rowsIn / scale);
  vec2 q = uv * vec2(ASPECT, 1.0);
  vec2 g = q * (rows * 0.5);
  vec2 cell = floor(g);
  vec2 local = fract(g) - 0.5;

  // Keep hash coordinates wrapped to a small range so precision holds on every GPU.
  vec2 wc = mod(cell + 128.0, 256.0);
  float s = fract(seed);
  float hIn = hash21(wc + vec2(s * 37.3 + 1.7, s * 19.1 + 3.1));
  float hOut = hash21(wc + vec2(s * 53.7 + 19.4, s * 29.3 + 7.9));
  float shade = (hash21(wc + vec2(9.2, 4.7)) - 0.5) * 2.0;
  float chk = mod(abs(cell.x + cell.y), 2.0);

  vec2 sn = clamp(uv * 0.5 + 0.5, 0.0, 1.0);
  float diagIn = 0.5 * (sn.x + (1.0 - sn.y));
  float diagOut = 0.5 * ((1.0 - sn.x) + sn.y);
  float orderIn = mix(hIn, clamp(diagIn * 0.78 + hIn * 0.16 + chk * 0.06, 0.0, 1.0), sweep);
  float orderOut = mix(hOut, clamp(diagOut * 0.78 + hOut * 0.16 + (1.0 - chk) * 0.06, 0.0, 1.0), sweep);

  float span = clamp(pop, 0.04, 0.7);
  float bt = 0.0;
  if (phase > 0.5) {
    bt = clamp((prog - orderIn * (1.0 - span)) / span, 0.0, 1.0);
    if (prog <= 0.0001) bt = 0.0;
    if (prog >= 0.9999) bt = 1.0;
  } else if (phase < -0.5) {
    bt = 1.0 - clamp((prog - orderOut * (1.0 - span)) / span, 0.0, 1.0);
    if (prog <= 0.0001) bt = 1.0;
    if (prog >= 0.9999) bt = 0.0;
  } else {
    bt = 1.0;
  }

  // Snappy ease-out cubic scale-in, plus optional horizontal card-flip squeeze while mid-pop.
  float inv = 1.0 - bt;
  float grow = 1.0 - inv * inv * inv;
  float card = mix(1.0, 0.14 + 0.86 * sin(bt * 1.5707963), flip);
  vec2 halfSize = vec2(0.5 * grow * card, 0.5 * grow);
  vec2 d2 = abs(local) - halfSize;
  float d = max(d2.x, d2.y);

  BlockCell b;
  b.cell = cell;
  b.local = local;
  b.halfSize = halfSize;
  b.bt = bt;
  b.d = d;
  b.chk = chk;
  b.shade = shade;
  b.rows = rows;
  return b;
}
`;

/**
 * The main square cover tiles: pop in to cover the screen in a scattered checkerboard, hold solid, then pop away in a
 * different seeded order. In the default palette the tiles are dark ink tinted toward c1 (secondary) and c0 (primary)
 * by `tint`; when recoloured (`recol > 0.5`), they take c0 and c1 outright as a crisp two-tone checkerboard.
 */
export const blockTiles = defineShape({
  name: 'block-tiles',
  about: 'A grid of square blocks that scale and flip in to cover the screen in a seeded checkerboard order, then disappear in a different order.',
  params: { prog: 0, phase: 1, rows: 10, pop: 0.26, sweep: 0.25, flip: 0.45, tint: 0.32, recol: 0, units: 4.32, px: 0, seed: 0 },
  glsl: `${BLOCK_GRID}
vec4 shape(vec2 uv) {
  BlockCell b = blockAt(uv, p_prog, p_phase, p_rows, p_pop, p_sweep, p_flip, p_units, p_seed);
  float hard = step(0.5, p_px);
  float cov = 0.0;
  if (abs(p_phase) < 0.5) {
    cov = clamp(p_prog, 0.0, 1.0);
  } else if (b.bt >= 0.999) {
    cov = 1.0;
  } else if (b.bt > 0.001) {
    float aa = max(fwidth(b.d) * 0.75, 0.004);
    cov = mix(1.0 - smoothstep(-aa, aa, b.d), step(b.d, 0.0), hard);
  }
  vec3 tileA = p_recol > 0.5 ? c0 : mix(INK, c1, p_tint * 0.62);
  vec3 tileB = p_recol > 0.5 ? c1 : mix(INK, c2, p_tint * 0.36);
  vec3 col = mix(tileA, tileB, b.chk);
  float grain = p_recol > 0.5 ? 0.08 : 0.14 * step(0.01, p_tint);
  col = clamp(col * (1.0 + b.shade * grain), 0.0, 1.0);
  return vec4(col, cov);
}`,
});

/**
 * The popping-tile flip glint: lights up blocks while they are actively scaling/flipping on or off, painted in c0
 * (accent) with a bright c1 (core) inner sheen. Draws nothing at full cover or when open.
 */
export const blockFlips = defineShape({
  name: 'block-flips',
  about: 'Bright flip-edge highlights on blocks that are actively popping on or off during a block dissolve.',
  params: { prog: 0, phase: 1, rows: 10, pop: 0.26, sweep: 0.25, flip: 0.45, units: 4.32, px: 0, seed: 0 },
  glsl: `${BLOCK_GRID}
vec4 shape(vec2 uv) {
  if (abs(p_phase) < 0.5) return vec4(c0, 0.0);
  BlockCell b = blockAt(uv, p_prog, p_phase, p_rows, p_pop, p_sweep, p_flip, p_units, p_seed);
  if (b.bt <= 0.002 || b.bt >= 0.998) return vec4(c0, 0.0);
  float hard = step(0.5, p_px);
  float aa = max(fwidth(b.d) * 0.75, 0.004);
  float inside = mix(1.0 - smoothstep(-aa, aa, b.d), step(b.d, 0.0), hard);
  float wave = sin(b.bt * 3.14159265);
  float peak = wave * wave;
  // Bright inner core band sweeps across the flipping tile; in pixel art, a clean inner square highlight avoids noise.
  vec2 norm = b.local / max(b.halfSize, vec2(0.001));
  float sheen = 1.0 - abs(norm.x * 0.7 - norm.y * 0.7 - (b.bt * 1.4 - 0.7));
  float innerBox = step(max(abs(norm.x), abs(norm.y)), 0.5);
  float hot = mix(smoothstep(0.58, 0.95, sheen), innerBox * step(0.48, peak), hard);
  vec3 col = mix(c0, c1, hot * 0.35);
  float alpha = inside * mix(peak * (0.62 + 0.22 * p_flip), step(0.28, peak) * 0.85, hard);
  return vec4(col, alpha);
}`,
});

/**
 * The retro tile bevel grid: crisp 45-degree pixel-art highlight (c0, accent) on the top and left edges of each
 * settled block, and deeper shade (c1, secondary) on the bottom and right edges.
 */
export const blockGrid = defineShape({
  name: 'block-grid',
  about: 'Crisp retro bevel borders along the edges of settled blocks in a block dissolve.',
  params: { prog: 0, phase: 1, rows: 10, pop: 0.26, sweep: 0.25, flip: 0.45, bevel: 0.1, units: 4.32, px: 0, seed: 0 },
  glsl: `${BLOCK_GRID}
vec4 shape(vec2 uv) {
  if (p_bevel <= 0.001) return vec4(c0, 0.0);
  BlockCell b = blockAt(uv, p_prog, p_phase, p_rows, p_pop, p_sweep, p_flip, p_units, p_seed);
  float calm = 1.0 - step(0.5, abs(p_phase));
  float settled = calm > 0.5 ? clamp(p_prog, 0.0, 1.0) * 0.55 : smoothstep(0.32, 0.86, b.bt);
  if (settled <= 0.002) return vec4(c0, 0.0);

  float hard = step(0.5, p_px);
  float bw = p_bevel * 0.45;
  float minPx = hard > 0.5 ? PIXEL * b.rows * 0.5 : 0.0;
  bw = max(bw, minPx);

  float edgeIn = -b.d;
  float aa = max(fwidth(edgeIn) * 0.75, 0.004);
  float outer = mix(smoothstep(-aa, aa, edgeIn), step(0.0, edgeIn), hard);
  float inner = mix(1.0 - smoothstep(bw - aa, bw + aa, edgeIn), step(edgeIn, bw), hard);
  float frame = outer * inner;

  // Classic retro bevel: top and left edges lit with c0 (accent), bottom and right shaded with c1 (secondary).
  float lit = step(0.0, b.local.y - b.local.x);
  vec3 col = mix(c1, c0, lit);
  float strength = mix(0.28, 0.56, lit);
  float pxStrength = mix(0.32, 0.58, lit);
  float alpha = frame * settled * mix(strength, step(0.35, settled) * pxStrength, hard);
  return vec4(col, alpha);
}`,
});
