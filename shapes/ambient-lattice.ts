// A tiny square lattice that builds itself: a bare grid of faint guide lines, and nodes that lock in one by one from
// the corners toward the centre as `built` rises from 0 to 1. A locked node lights its joint and the lines that
// reach other locked nodes; a node that has just locked flares. A band of light runs across the finished lattice.
//
// Every animated term reads U (layer time 0..1) and repeats a whole number of times per layer period, never T or
// SEED, so a looping layer shows no jump at the seam.
import { defineShape } from '../core/define.ts';

export const swarmLattice = defineShape({
  name: 'swarm-lattice',
  about:
    'A square grid that fills in from its corners: c0 the locked lines and the band of light, c1 the locked nodes, ' +
    'c2 the bare guide grid. half is the lattice as a fraction of the quad half-size; built (0..1) is how much of it is locked.',
  params: {
    /** Half-width of the lattice square, as a fraction of the quad half-size. */
    half: 0.54,
    /** Cells along one side. Rounded to a whole number. */
    cells: 5,
    /** 0 is a bare grid, 1 a finished lattice. Nodes lock from the corners toward the centre. */
    built: 1,
    /** Half-width of a line in quad half-size units. */
    line: 0.012,
    /** Radius of a node in quad half-size units. */
    node: 0.045,
    /** Strength of the bare guide grid, 0 to 1. */
    bare: 1,
    /** Passes of the band of light over the finished lattice per period. Rounded. 0 is none. */
    sweep: 1,
    /** 1 draws with no see-through paint (themes with fx.look.solid > 0); 0 is the soft one. */
    solid: 0,
  },
  glsl: `
// Unlock time of the node at integer grid index n: low at the corners, high in the middle, a little jittered.
float swTime(vec2 n, float N) {
  vec2 pos = n / N * 2.0 - 1.0;
  float dn = length(pos) * 0.70710678;
  return (1.0 - dn) * 0.74 + 0.16 * hash21(n + 3.7);
}
float swLock(vec2 n, float N) {
  float t = swTime(n, N);
  return smoothstep(t, t + 0.05, p_built);
}
vec4 swOver(vec4 top, vec4 under) {
  float a = top.a + under.a * (1.0 - top.a);
  vec3 c = (top.rgb * top.a + under.rgb * under.a * (1.0 - top.a)) / max(a, 1e-4);
  return vec4(c, a);
}
vec4 shape(vec2 uv) {
  float S = clamp(p_solid, 0.0, 1.0);
  float N = max(2.0, floor(p_cells + 0.5));
  float H = p_half;
  float cellUV = 2.0 * H / N;
  vec2 c = (uv / H * 0.5 + 0.5) * N;                    // position in cells, nodes at whole numbers
  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));
  // Never thinner than about a pixel, or a line breaks into dots.
  float w = max(p_line, max(0.75 * px, 0.75 * PIXEL));
  float inLat = max(abs(uv.x), abs(uv.y)) - H;          // negative inside the lattice square
  float mask = step(inLat, w);

  // The nearest horizontal and vertical lines and the segment of each that this point is on.
  vec2 rr = c - floor(c + 0.5);
  float dH = abs(rr.y) * cellUV;
  float dV = abs(rr.x) * cellUV;
  vec2 f = floor(c);
  vec2 g = floor(c + 0.5);
  float lH = min(swLock(vec2(f.x, g.y), N), swLock(vec2(f.x + 1.0, g.y), N));
  float lV = min(swLock(vec2(g.x, f.y), N), swLock(vec2(g.x, f.y + 1.0), N));
  float lockH = mix(lH, step(0.5, lH), S);
  float lockV = mix(lV, step(0.5, lV), S);

  float covH = stroke(dH, w) * mask;
  float covV = stroke(dV, w) * mask;
  float bareLine = max(covH, covV) * p_bare;
  float built = max(covH * lockH, covV * lockV);
  // Soft themes glow round a locked line.
  float glowLine = EDGE * 0.4 * max(halo(dH, w * 3.5) * lockH, halo(dV, w * 3.5) * lockV) * mask;

  // The band of light, bottom-left to top-right, once a period per pass.
  float passes = floor(p_sweep + 0.5);
  float along = dot(uv / H, vec2(0.7071, 0.7071));
  float bandAt = mix(-2.2, 2.2, fract(U * max(passes, 1.0)));
  float band = passes > 0.5 ? 1.0 - smoothstep(0.0, 0.55, abs(along - bandAt)) : 0.0;

  vec4 col = vec4(c2, bareLine * mix(0.32, 1.0, S));
  vec3 lineC = mix(c0, c1, 0.75 * band);
  col = swOver(vec4(lineC, clamp(max(built, glowLine * (1.0 - S)), 0.0, 1.0)), col);

  // Nodes: a small bare dot where a node is waiting, a bold disc when it has locked, flaring as it locks.
  float dn = length(rr) * cellUV;
  vec2 nodeC = g;
  float nLock = swLock(nodeC, N);
  float nT = swTime(nodeC, N);
  float since = p_built - nT;
  float flare = smoothstep(0.0, 0.02, since) * (1.0 - smoothstep(0.02, 0.11, since));
  float nodeR = min(p_node * (1.0 + 0.9 * flare), 0.3 * cellUV);
  float nMask = step(max(abs(nodeC.x / N * 2.0 - 1.0), abs(nodeC.y / N * 2.0 - 1.0)), 1.001);
  float nLockS = mix(nLock, step(0.5, nLock), S);
  float dNode = dn - nodeR;
  float nodeA = fill(dNode) * nLockS * nMask;
  float haloA = EDGE * (0.5 + 0.8 * flare) * halo(max(dNode, 0.0), max(0.01, min(nodeR * 2.5, 0.48 * cellUV - nodeR))) * nLock * nMask * (1.0 - S);
  float dBare = dn - p_node * 0.45;
  float bareDot = fill(dBare) * nMask * p_bare * (1.0 - nLockS);
  col = swOver(vec4(c2, bareDot * mix(0.5, 1.0, S)), col);
  col = swOver(vec4(c1, clamp(max(nodeA, haloA), 0.0, 1.0)), col);
  // A node's hot heart, lit by the band as it passes.
  float heart = fill(dn - nodeR * 0.4) * nLockS * nMask;
  col = swOver(vec4(mix(c1, c0, 0.35 * (1.0 - flare)), heart * mix(0.6, 1.0, S)), col);
  return col;
}`,
});
