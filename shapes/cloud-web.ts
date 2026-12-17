import { defineShape } from '../core/define.ts';

// All three passes sample the same drifting cells. The two smallest distances
// meet on a strand; a third meeting them locates a tuft at a junction.
export const cloudWeb = defineShape({
  name: 'cloud-web',
  about: 'A veil of warped cellular filaments with a spreading, ragged condensation front.',
  params: {
    cells: 3, breadth: 0.02, curl: 1, billow: 1, wall: 0, phase: 0, drift: 0,
    spread: 1, clear: 0, layer: 0,
  },
  glsl: `vec4 shape(vec2 uv) {
  vec2 seed = vec2(p_phase, 0.37 * p_phase);
  vec2 flow = uv * vec2(2.7, 3.1) + seed;
  float drift = p_drift;
  vec2 bend = vec2(vnoise(flow + vec2(drift, 0.0)), vnoise(flow.yx + vec2(4.2, -drift))) - 0.5;
  vec2 q = uv + p_curl * (0.22 * bend + 0.033 * sin(uv.yx * 12.0 + drift + seed));
  q += 0.032 * p_curl * (vec2(vnoise(q * 15.0 + seed), vnoise(q.yx * 19.0 - seed)) - 0.5);
  float cloud = fbm(q * 6.0 + seed - vec2(0.0, drift));
  float rag = cloud - 0.5;
  float roundD = length(uv) + 0.23 * rag + 0.08 * bend.x;
  float wallD = max(abs(uv.x), abs(uv.y)) + 0.09 * rag;
  float edge = mix(roundD, wallD, p_wall);
  float reach = mix(roundD, (uv.y + 0.88) * 0.5 + 0.18 * rag + 0.11 * abs(uv.x), p_wall);
  float front = min(0.89 - edge, p_spread - reach);
  float veil = smoothstep(0.0, 0.17, front) * (1.0 - smoothstep(0.0, 0.23, p_clear - 0.32 * edge - 0.68 * cloud));
  if (veil <= 0.0) return vec4(0.0);

  vec2 coord = q * p_cells * vec2(1.0, ASPECT > 0.0 ? 1.0 / ASPECT : 1.0) + seed;
  vec2 home = floor(coord);
  vec2 local = fract(coord);
  float a = 8.0, b = 8.0, c = 8.0;
  for (int j = -1; j <= 1; j++) {
    for (int i = -1; i <= 1; i++) {
      vec2 offset = vec2(float(i), float(j));
      vec2 cell = home + offset;
      vec2 site = 0.12 + 0.76 * vec2(hash21(cell), hash21(cell + 17.3));
      vec2 delta = offset + site - local;
      float d = dot(delta, delta);
      c = min(c, max(b, d));
      b = min(b, max(a, d));
      a = min(a, d);
    }
  }
  float line = (sqrt(b) - sqrt(a)) * 0.56 / p_cells;
  float knot = (sqrt(c) - sqrt(a)) * 0.55 / p_cells;
  // Keep air between neighbouring tufts even in the densest weave.
  float w = p_breadth * pow(3.4 / p_cells, 0.78) * veil * (0.52 + cloud);
  float foam = smoothstep(0.26, 0.75, cloud + 0.08 * bend.y);
  float soft = step(0.2, EDGE);
  if (p_layer < 0.5) {
    float mist = min(line * 1.3, knot * 0.75);
    float fleece = vnoise(q * vec2(21.0, 34.0) + seed + drift);
    float radius = w * p_billow * (1.7 + 3.4 * foam) * (0.63 + fleece);
    float haze = halo(mist, radius * 2.15) * (0.41 + 0.42 * foam) * veil;
    float tufts = fillw(mist - radius * 0.59, 0.012);
    return vec4(mix(c0, c1, foam * 0.82), mix(tufts, haze, soft));
  }
  if (p_layer < 1.5) {
    float band = w * (0.72 + 0.56 * foam);
    float body = fillw(line - max(band, PIXEL * 0.45 * veil), 0.014);
    float thread = 1.0 - smoothstep(0.0, 1.2 * band, line);
    vec3 rgb = mix(mix(c0, c1, foam), c2, 0.44 * thread);
    return vec4(rgb, body * mix(1.0, 0.78 * veil, soft));
  }
  float tuft = w * (0.86 + foam * 1.02);
  float tip = fillw(knot - tuft, 0.012);
  return vec4(mix(c0, c1, smoothstep(0.0, tuft, knot)), tip * mix(1.0, veil, soft));
}`,
});
