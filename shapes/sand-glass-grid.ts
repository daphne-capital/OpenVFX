import { defineShape } from '../core/index.ts';

// A wind-combed bank. Break the outer contour into loose grains at the same
// locations as the darker flecks inside, so the fringe belongs to the sand.
export const fusedSandBank = defineShape({
  name: 'fused-sand-bank',
  about: 'A scalloped patch of sand with curling ridges and a loose granular edge.',
  params: { bank: 1, ridges: 6, tilt: 0.68 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 q = uv / vec2(1.0, p_tilt);
    vec2 z = q + vec2(PLAY * 8.0, 0.0);
    float grain = hash21(floor(z * 67.0));
    float wind = vnoise(z * 4.0);
    float rim = length(q) - p_bank * (0.81 + 0.13 * (wind - 0.5) + 0.055 * (vnoise(z * 16.0) - 0.5));
    float d = rim + (grain - 0.5) * 0.11;
    float wave = (q.y + 0.12 * q.x + 0.09 * sin(4.8 * q.x + wind * 2.0) + 0.13 * wind) * p_ridges;
    float crest = fract(wave);
    float dune = smoothstep(0.0, 0.87, crest) * (1.0 - smoothstep(0.87, 1.0, crest));
    float detail = PIXEL > 0.0 ? 0.36 : 1.0;
    float shade = 0.44 + detail * (0.31 * dune + 0.16 * (grain - 0.5)) + 0.1 * wind;
    vec3 sand = mix(c1, c0, 0.88 - 0.56 * dune) * shade;
    sand = mix(sand, c2, 0.42 * step(0.91, grain) + 0.38 * smoothstep(0.72, 0.9, crest));
    return vec4(inked(sand, rim * 2.5), fillw(d, 0.055));
  }`,
});

// The signed distance to the closest finite rail gives both the glass cross
// section and the light cast onto the sand. A zero span leaves one conduit.
export const fusedSandRails = defineShape({
  name: 'fused-sand-rails',
  about: 'Crossed glass tubes with a dark lip, parallel reflections and a travelling hot front.',
  params: { lanes: 2, gauge: 0.04, reach: 1, tilt: 0.68, spill: 0, sweep: 0 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 q = uv / vec2(1.0, p_tilt);
    vec2 a = vec2(0.8 * q.x + 0.6 * q.y, 0.8 * q.y - 0.6 * q.x);
    float n = max(1.0, p_lanes);
    float pitch = 0.46 / n;
    vec2 rail = a - pitch * clamp(floor(a / pitch + 0.5), vec2(-p_lanes), vec2(p_lanes));
    float cap = 0.515 + 0.045 * (vnoise(q * 13.0 + PLAY) - 0.5);
    if (p_lanes < 0.5) {
      rail.x = 2.0;
      rail.y += 0.018 * sin(10.0 * a.x) + 0.008 * sin(23.0 * a.x);
      cap = 0.70;
    }
    float front = p_reach - 0.042 * vnoise(q * 22.0 + PLAY);
    float endX = max(abs(a.x) - cap, abs(a.x) + abs(a.y) - front);
    float endY = max(abs(a.y) - cap, abs(a.x) + abs(a.y) - front);
    float dx = length(vec2(rail.x, max(0.0, endY)));
    float dy = length(vec2(rail.y, max(0.0, endX)));
    float radius = max(p_gauge, PIXEL * 0.79);
    float d = min(dx, dy) - radius;
    float heat = halo(abs(abs(a.x) + abs(a.y) - p_sweep), 0.14);
    if (p_spill > 0.5) {
      float pool = halo(max(0.0, d), radius * 2.3);
      if (EDGE < 0.2) return vec4(c0 * 0.65, fillw(d - radius * 0.5, radius));
      return vec4(mix(c0, c1, heat), pool * (0.48 + 0.36 * heat));
    }
    float side = (dx < dy ? rail.x : rail.y) / radius;
    float glint = 1.0 - smoothstep(0.06, 0.27, abs(side - 0.48));
    float inner = 1.0 - smoothstep(0.0, 0.72, abs(side + 0.23));
    float edge = smoothstep(-0.30, -0.04, d / radius);
    vec3 glass = mix(c1 * 0.56, c0, 0.24 + 0.74 * inner);
    glass = mix(glass, c2, min(1.0, 0.86 * glint + 0.58 * heat + 0.28 * inner));
    glass = mix(glass, c1 * 0.40, edge * 0.92);
    if (PIXEL > 0.0) glass = mix(c0, c2, 0.62 * step(0.14, side) + 0.25 * heat);
    return vec4(glass, fillw(d, radius));
  }`,
});
