// Note-highway shapes: one lane of notes sliding down to a judgment line, and a plain rounded bar for the lane rails
// and the judgment line itself. Everything that moves reads U (the layer's time 0..1) times a whole number of cells,
// and the note pattern repeats every `cells` cells, so a looping layer joins up with no jump.
import { defineShape } from '../core/define.ts';

export const laneNotes = defineShape({
  name: 'lane-notes',
  about:
    'One lane of a rhythm track, in units: notes slide down to a receptor at the judgment line. c0 is the lane and its ' +
    'notes at rest, c1 the colour they turn as the next note nears, c2 the bright core of a note and the flash of a hit.',
  params: {
    /** This lane's number; each lane has its own pattern of notes. */
    lane: 0,
    /** Whole cells the notes travel in one period, and the length after which the pattern repeats. 1 to 8. */
    cells: 6,
    /** A per-play shift of the pattern, 0 to 6. */
    shift: 0,
    /** How many of every seven cells hold a note, 1 to 6. */
    fill: 3,
    /** Height of the judgment line from the quad's centre, in units. */
    line: -2,
    /** The track's cells are one unit tall. How many of them lie between the line and the top of the quad. */
    view: 5,
    /** The quad's own half-width and half-height at full size, in units. */
    qw: 0.55,
    qh: 3,
    /** Half-width of the lane, half-width of a note and half-height of a note (as a share of a cell), in units. */
    hw: 0.45,
    noteW: 0.36,
    noteH: 0.26,
    /** Half-width of the guide line down the lane, in units; 0 for none. */
    guide: 0.02,
    /** How strongly the receptor flashes when a note lands, 0 to 1. */
    hit: 1,
  },
  glsl: `
float laneRound(vec2 p, vec2 b, float r) {
  vec2 q = abs(p) - b + r;
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
}
float laneHas(float k) {
  float m = mod(mod(k, p_cells) * 5.0 + p_lane * 3.0 + p_shift, 7.0);
  return step(m, p_fill - 0.5);
}
vec4 shape(vec2 uv) {
  // Work in the lane's own units whatever size the quad is drawn at, so a shrinking quad shrinks what is in it.
  vec2 q = uv * vec2(p_qw, p_qh);
  float k1 = 1.0 / max(p_qw, 0.05);
  float s = U * p_cells;
  // The next note's distance above the line and the last one's below it, in cells.
  float nd = 9.0;
  float ps = 9.0;
  for (int i = 0; i < 8; i++) {
    float c = ceil(s) + float(i);
    if (laneHas(c) > 0.5 && nd > 8.0) nd = c - s;
    float b = floor(s) - float(i);
    if (laneHas(b) > 0.5 && ps > 8.0) ps = s - b;
  }
  float nearT = 1.0 - smoothstep(0.2, 2.8, nd);
  float flash = (1.0 - smoothstep(0.0, 0.7, ps)) * p_hit;
  vec3 lane = mix(c0, c1, max(nearT, flash));

  float yc = (q.y - p_line) + s;
  float k = floor(yc + 0.5);
  float ry = yc - k;
  float yn = k - s;
  float grow = smoothstep(-0.45, 0.05, yn) * (1.0 - smoothstep(p_view - 1.3, p_view - 0.1, yn));
  float on = laneHas(k) * step(0.02, grow);
  float nearN = 1.0 - smoothstep(0.2, 2.8, yn);
  vec3 noteC = mix(c0, c1, nearN);
  vec2 nb = vec2(p_noteW, p_noteH) * grow;
  float dN = laneRound(vec2(q.x, ry), nb, min(nb.x, nb.y) * 0.6) ;
  dN = mix(1.0, dN, on);
  float dCore = laneRound(vec2(q.x, ry), max(nb - vec2(0.07, 0.07), vec2(0.0)), min(nb.x, nb.y) * 0.45);
  dCore = mix(1.0, dCore, on);
  float cNote = fillw(dN * k1, 0.12);
  vec3 noteRgb = mix(noteC, c2, fillw(dCore * k1, 0.08) * 0.9);

  // The guide down the lane, thinning to a point at the top.
  float up = clamp((q.y - p_line) / max(p_view, 0.5), 0.0, 1.0);
  float gw = p_guide * (1.0 - smoothstep(0.55, 1.0, up));
  float dG = abs(q.x) - gw;
  float cGuide = fillw(dG * k1, 0.06) * step(0.0, q.y - p_line) * step(0.004, gw);

  // The receptor at the judgment line: a rounded bar that turns with the next note and flashes on a hit.
  vec2 rp = vec2(q.x, q.y - p_line);
  float dR = laneRound(rp, vec2(p_hw * 0.94, 0.1), 0.09);
  float cRec = fillw(dR * k1, 0.1);
  vec3 recRgb = mix(lane, c2, flash);
  float glowC = EDGE * flash * halo(max(dR, 0.0), 0.1) * 0.8;

  float cover = max(max(cNote, cGuide), max(cRec, glowC));
  vec3 rgb = lane;
  rgb = mix(rgb, noteRgb, step(0.001, cNote));
  rgb = mix(rgb, recRgb, step(0.001, cRec));
  float dAll = min(min(dN, dR), mix(1.0, dG, step(0.0, q.y - p_line)));
  return vec4(inked(rgb, dAll * k1), cover);
}`,
});

/** A solid rounded bar filling its quad: a lane's rail or the judgment line. */
export const laneBar = defineShape({
  name: 'lane-bar',
  about:
    'A rounded bar inside its quad: c0 along its outside, c1 along its middle line. The bar is 1 - pad of the quad ' +
    'thin side, so its soft edge never meets the border of the quad.',
  params: { core: 0.4, round: 1, pad: 0.7 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 p = uv * SIZE;
  float mn = max(min(SIZE.x, SIZE.y), 0.02);
  float pad = p_pad * mn;
  float t = max(mn - pad, 0.005);
  float r = t * p_round;
  vec2 q = abs(p) - (SIZE - pad) + r;
  float d = (length(max(q, vec2(0.0))) + min(max(q.x, q.y), 0.0) - r) / t;
  float across = (SIZE.x < SIZE.y ? abs(p.x) : abs(p.y)) / t;
  vec3 rgb = mix(c1, c0, step(p_core, across));
  return vec4(inked(rgb, d), fillw(d, 0.25));
}`,
});
