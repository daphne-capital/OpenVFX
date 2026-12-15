// Shapes of a ground loom seen from the front: the loom's frame with its loose warp threads, the woven band sliding down
// from the fell, and the wooden beater that taps each new weft row flat. All three measure in halves of their quad's
// height (the quad is wider than high and every length is given as a share of that), so they scale with the layer's size.
import { defineShape } from '../core/define.ts';

/** The frame: a top beam, a bottom roller, two posts and the loose warp threads running from the beam down to the fell. */
export const saduFrame = defineShape({
  name: 'sadu-frame',
  about: 'A loom frame: beams and posts in c0, loose warp threads in c1, the bottom roller in c2. Threads hang from the top beam to the fell line.',
  params: { halfw: 0.6, fell: 0.2, top: 0.8, bottom: -0.8, threads: 12, beam: 0.05, post: 0.03, thread: 0.012, over: 0.12 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = uv * vec2(ASPECT, 1.0);
  vec2 bt = abs(q - vec2(0.0, p_top)) - vec2(p_halfw + p_over, p_beam);
  float dTop = length(max(bt, 0.0)) + min(max(bt.x, bt.y), 0.0);
  vec2 br = abs(q - vec2(0.0, p_bottom)) - vec2(p_halfw + p_over, p_beam * 1.4);
  float dRoll = length(max(br, 0.0)) + min(max(br.x, br.y), 0.0);
  float dPost = max(abs(abs(q.x) - (p_halfw + p_over * 0.6)) - p_post, max(q.y - p_top, p_bottom - q.y));
  float n = max(p_threads, 1.0);
  float cell = 2.0 * p_halfw / n;
  float tx = (q.x + p_halfw) / cell;
  float dThread = abs(fract(tx) - 0.5) * cell - p_thread;
  float inside = step(abs(q.x), p_halfw) * step(p_fell, q.y) * step(q.y, p_top);
  float cThread = stroke(dThread, p_thread) * inside;
  float cBeam = fill(dTop);
  float cPost = fill(dPost);
  float cRoll = fill(dRoll);
  vec3 col = c1;
  float best = cThread;
  float dBar = 1.0;
  if (cBeam > best) { col = c0; best = cBeam; dBar = dTop; }
  if (cPost > best) { col = c0; best = cPost; dBar = dPost; }
  if (cRoll > best) { col = c2; best = cRoll; dBar = dRoll; }
  if (dBar < 0.9) col = inked(col, dBar);
  return vec4(col, best);
}`,
});

/**
 * The woven band: rows of weft, row height `row`, under the fell. `scroll` counts rows slid down from the fell, and the
 * pattern repeats every `cycle` rows, so a layer that slides `cycle` rows each period loops with no jump.
 */
export const saduCloth = defineShape({
  name: 'sadu-cloth',
  about: 'A woven band of striped rows with diamonds: c0 the ground rows, c2 every other row, c1 the stripe and diamonds. scroll slides it down.',
  params: { halfw: 0.5, fell: 0.2, band: 0.8, row: 0.12, scroll: 0, cycle: 4, motif: 1, cell: 0.12 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = uv * vec2(ASPECT, 1.0);
  float r = (p_fell - q.y) / max(p_row, 0.005) - p_scroll;
  float dx = abs(q.x) - p_halfw;
  float dy = max(q.y - p_fell, (p_fell - p_band) - q.y);
  float d = max(dx, dy);
  float k = mod(floor(r), max(p_cycle, 1.0));
  vec3 col = c0;
  col = mix(col, c2, mod(k, 2.0));
  col = mix(col, c1, step(k, 0.5));
  float fx = fract(q.x / max(p_cell, 0.005)) - 0.5;
  float fy = fract(r) - 0.5;
  float dia = abs(fx) + abs(fy);
  float mask = p_motif * (1.0 - smoothstep(0.3, 0.34 + 0.1 * EDGE, dia));
  vec3 dcol = mix(c1, c0, step(k, 0.5));
  col = mix(col, dcol, mask);
  // The seams between rows and the selvedge at each side are a little darker than the cloth.
  float f = fract(r);
  float seam = smoothstep(0.0, 0.09, f) * smoothstep(0.0, 0.09, 1.0 - f);
  col *= mix(0.7, 1.0, seam);
  col = mix(col, c2 * 0.8, smoothstep(p_halfw - 0.03, p_halfw - 0.02, abs(q.x)));
  return vec4(inked(col, d), fill(d));
}`,
});

/** The beater: a wooden bar with a row of teeth hanging from it. The bar is centred on the quad. */
export const saduBeater = defineShape({
  name: 'sadu-beater',
  about: 'A weaving beater: a bar in c0 with a comb of teeth in c1 hanging below it.',
  params: { halfw: 0.8, bar: 0.18, teeth: 14, tooth: 0.022, reach: 0.4 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = uv * vec2(ASPECT, 1.0);
  vec2 b = abs(q) - vec2(p_halfw, p_bar);
  float dBar = length(max(b, 0.0)) + min(max(b.x, b.y), 0.0);
  float cell = 2.0 * p_halfw / max(p_teeth, 1.0);
  float dtx = abs(fract((q.x + p_halfw) / cell) - 0.5) * cell - p_tooth;
  float dty = max(-q.y - p_bar - p_reach, q.y + p_bar * 0.5);
  float dTeeth = max(max(dtx, dty), abs(q.x) - p_halfw);
  float d = min(dBar, dTeeth);
  vec3 col = dBar <= dTeeth ? c0 : c1;
  return vec4(inked(col, d), fill(d));
}`,
});
