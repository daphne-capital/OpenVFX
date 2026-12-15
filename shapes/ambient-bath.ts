// Shapes for soap, foam and running water. All distances are in units; the quad's own size (SIZE) is in units too.
import { defineShape } from '../core/define.ts';

/**
 * A dome of foam: a hexagonal grid of bubbles that swell as separate round bubbles, then press against each other until
 * they are hexagons. `reveal` runs 0 (nothing) to 1 (every bubble pressed); bubbles near the middle of the dome's foot
 * start first. All heights are measured up from the foot of the dome, `foot` units from the quad's centre.
 */
export const foamDome = defineShape({
  name: 'foam-dome',
  about: 'A half-ellipse of foam made of bubbles (c0 the pale bubble body and its windows, c1 its tint, c2 the film lines) that grow round and press into hexagons. rx and ry are the dome\'s half width and height in units, foot is the height of its base above the quad centre (negative: below), cell is the bubble size in units, reveal is 0..1 growth, glint is how much the bubbles\' highlights twinkle.',
  params: { rx: 1, ry: 1, foot: -0.5, cell: 0.22, reveal: 1, glint: 0.5 },
  glsl: `vec4 shape(vec2 uv) {
  float S = (SIZE.x + SIZE.y) * 0.5;
  vec2 q = uv * SIZE;
  float rel = q.y - p_foot;
  // The grid: flat-topped hexagons of apothem 0.5 in cell units.
  vec2 g = q / max(p_cell, 0.01);
  vec2 s = vec2(1.7320508, 1.0);
  vec4 hC = floor(vec4(g, g - vec2(1.0, 0.5)) / s.xyxy) + 0.5;
  vec4 h = vec4(g - hC.xy * s, g - (hC.zw + 0.5) * s);
  vec4 r = dot(h.xy, h.xy) < dot(h.zw, h.zw) ? vec4(h.xy, hC.xy) : vec4(h.zw, hC.zw + 0.5);
  vec2 p = r.xy;
  vec2 id = r.zw;
  vec2 mid = id * s * p_cell;
  float cy = mid.y - p_foot;
  float hs = hash21(id + 11.0);
  float hv = hash21(id * 1.37 + 5.0);
  float en = length(vec2(mid.x / max(p_rx, 0.01), cy / max(p_ry, 0.01)));
  float inside = step(en, 0.8 + 0.2 * hv) * step(-0.5 * p_cell, cy);
  // Each bubble starts when its turn comes: the foot of the dome first, the top last.
  float order = 0.5 * hs + 0.5 * clamp(en, 0.0, 1.0);
  float age = clamp((p_reveal * 1.5 - order) / 0.5, 0.0, 1.0);
  float grow = smoothstep(0.0, 0.7, age);
  float press = smoothstep(0.6, 1.0, age);
  float dc = length(p) - 0.5 * grow;
  float dh = max(abs(p.y), abs(p.x) * 0.8660254 + abs(p.y) * 0.5) - 0.5;
  float d = mix(dc, dh, press) * p_cell;
  d = max(d, -(rel + 0.12));
  d = mix(9.0, d, inside);
  float dd = d / S;
  // Body: paler toward the middle of each bubble and toward the top of the dome, with a film line round the rim.
  float depth = clamp(-d / (0.5 * p_cell), 0.0, 1.0);
  vec3 col = mix(c1, c0, 0.5 + 0.45 * depth * (1.0 - 0.5 * clamp(en, 0.0, 1.0)));
  float lw = max(0.06 * p_cell, PIXEL * S);
  float film = smoothstep(-lw - 0.02 * p_cell, -lw, d) * (0.3 + 0.7 * press);
  col = mix(col, c2, film * 0.6);
  // A small bright window in the upper left of each bubble that twinkles over the loop.
  float tw = 0.65 + 0.35 * p_glint * sin(6.2831853 * (U + hs)) + 0.35 * (1.0 - p_glint);
  float hl = length(p - vec2(-0.13, 0.15)) - 0.09 * grow;
  col = mix(col, c0, clamp(fillw(hl * p_cell / S, 0.05) * tw, 0.0, 1.0));
  float cover = max(fillw(dd, p_cell / S), EDGE * 0.2 * halo(max(dd, 0.0), 0.5 * p_cell / S));
  return vec4(col, cover * inside);
}`,
});

/** A bar of soap: a rounded slab with a pale highlight along the top, a shaded underside and a stamped oval. */
export const soapBar = defineShape({
  name: 'soap-bar',
  about: 'A rounded slab. hw and hh are its half width and height in units, round the corner radius in units, glint slides a wet highlight across the top (0..1).',
  params: { hw: 0.9, hh: 0.3, round: 0.2, glint: 0 },
  glsl: `vec4 shape(vec2 uv) {
  float S = (SIZE.x + SIZE.y) * 0.5;
  vec2 q = uv * SIZE;
  vec2 b = vec2(p_hw, p_hh) - p_round;
  vec2 w = abs(q) - b;
  float d = length(max(w, 0.0)) + min(max(w.x, w.y), 0.0) - p_round;
  float dd = d / S;
  // Shaded underside and a pale top edge.
  float low = smoothstep(0.0, -p_hh * 1.6, q.y + p_hh * 0.1);
  vec3 col = mix(c0, c2, clamp(low, 0.0, 1.0) * 0.55);
  float top = smoothstep(0.1 * p_hh, 0.0, abs(q.y - p_hh * 0.52)) * step(abs(q.x), p_hw - p_round * 0.9);
  col = mix(col, c1, top * 0.75);
  // The stamped oval.
  float st = length(vec2(q.x / (p_hw * 0.42), q.y / (p_hh * 0.42))) - 1.0;
  col = mix(col, c2, 0.55 * fillw(st * p_hh * 0.42 / S, 0.2) * (1.0 - smoothstep(-0.4, -0.2, st)));
  // A wet glint sliding along the top.
  float gx = mix(-p_hw, p_hw, fract(U)) ;
  float gl = length(vec2((q.x - gx) / (0.22 * p_hw), (q.y - p_hh * 0.34) / (0.12 * p_hh))) - 1.0;
  col = mix(col, c1, p_glint * clamp(-gl, 0.0, 1.0) * 0.9);
  return vec4(inked(col, dd), fill(dd));
}`,
});

/**
 * A stream of water falling from the top of the quad to its bottom and spreading where it lands: bright streaks
 * running down it, a ragged edge, a flare at the foot. `runs` is whole streak cycles per loop, so a loop closes.
 */
export const waterStream = defineShape({
  name: 'water-stream',
  about: 'A falling stream. w is its half width in units, runs the streak cycles per loop (a whole number), flare how far it spreads at the foot (0..2).',
  params: { w: 0.12, runs: 3, flare: 1, wave: 0.02 },
  glsl: `vec4 shape(vec2 uv) {
  float S = (SIZE.x + SIZE.y) * 0.5;
  vec2 q = uv * SIZE;
  float t = (q.y + SIZE.y) / (2.0 * SIZE.y);
  float foot = smoothstep(0.7, 1.0, 1.0 - t);
  float edgeWave = p_wave * sin(q.y * 9.0 - 6.2831853 * p_runs * U) + 0.5 * p_wave * sin(q.y * 17.0 + 6.2831853 * p_runs * U);
  float w = p_w * (0.8 + 0.2 * smoothstep(0.0, 0.3, 1.0 - t)) * (1.0 + p_flare * 1.4 * foot * foot);
  float d = abs(q.x + edgeWave) - w;
  d = max(d, abs(q.y) - SIZE.y * 0.98);
  float dd = d / S;
  float phase = q.y * 5.0 + 6.2831853 * p_runs * U;
  float streak = 0.5 + 0.5 * sin(phase + 3.0 * (q.x / max(w, 0.01)));
  vec3 col = mix(c0, c1, smoothstep(0.55, 1.0, streak) * 0.85);
  col = mix(col, c2, smoothstep(0.7, 1.0, abs(q.x) / max(w, 0.01)) * 0.5);
  return vec4(col, fill(dd));
}`,
});
