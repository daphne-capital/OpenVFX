import { defineShape } from '../core/index.ts';

export const padWave = defineShape({
  name: 'floor-pad-front',
  about: 'A pressure line projected into the plane of the pad tops.',
  params: { radius: 0.4, width: 0.05, offset: 0.04 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 q = vec2(uv.x, (uv.y - p_offset) / 0.62);
    float d = length(q) - p_radius;
    float w = max(p_width, PIXEL * 1.2);
    return vec4(mix(c0, c1, smoothstep(-w, w, d)), stroke(d, w));
  }`,
});

// Rows of diamonds interleave. A point can see a side wall, its cap, or a
// nearer cap overhanging it, so composite the three candidate rows in order.
export const floorPads = defineShape({
  name: 'floor-pad-bank',
  about: 'A bank of sprung diamond footplates with a travelling depression and inset pressure lights.',
  params: { count: 5, span: 0.91, depth: 0.4, travel: 0.43, dwell: 0.26, salt: 0.4, calm: 0, lights: 0 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 q = uv * (p_count / 0.94);
    q.y += 0.24;
    float pitch = 0.62;
    float rear = floor(q.y / pitch + 1.0);
    vec4 result = vec4(0.0);
    for (int i = 0; i < 3; i++) {
      float row = rear - float(i);
      float x = floor((q.x - row) * 0.5 + 0.5) * 2.0 + row;
      float inGrid = step(abs(x) + abs(row), p_count - 0.5);
      vec2 local = q - vec2(x, row * pitch);
      float grain = hash21(vec2(x, row) + vec2(p_salt * 17.0, 3.5));
      float radius = length(vec2(x, row)) / (p_count - 1.0);
      float arrival = 0.085 + p_travel * radius + 0.026 * grain;
      float phase = (U - arrival) / p_dwell;
      float press = smoothstep(0.0, 0.27, phase) * (1.0 - smoothstep(0.37, 0.85, phase));
      float recoil = smoothstep(0.62, 0.88, phase) * (1.0 - smoothstep(0.88, 1.15, phase));
      float h = 0.46 - p_depth * press + 0.09 * recoil * (1.0 - p_calm);
      float span = p_span + 0.04 * press;
      float ax = abs(local.x);
      float facet = max(ax - 0.8 * span, 0.0);
      float cap = max(ax + abs(local.y - h) / pitch, max(ax, abs(local.y - h) / pitch) + 0.085) - span;
      float wallY = local.y - clamp(local.y, 0.0, h);
      float wall = max(ax + abs(wallY) / pitch, max(ax, abs(wallY) / pitch) + 0.085) - span;
      float mask = inGrid * fillw(wall * 0.5, 0.19);
      vec3 side = c1 * (0.32 + 0.31 * step(0.0, local.x) + facet);
      float bevel = fillw((cap + 0.095) * 0.5, 0.15);
      vec3 face = mix(c0 * (0.61 + 0.22 * grain), c2, press * 0.93);
      vec3 rim = mix(c1, c0, step(0.0, local.y - h - local.x * 0.29));
      vec3 body = mix(side, mix(rim, face, bevel), fillw(cap * 0.5, 0.14));
      body = inked(body, wall * 0.51);
      float energy = smoothstep(0.01, 0.47, press + recoil * 0.42);
      float inset = abs(cap + 0.31 * span) - 0.095;
      float band = fillw(inset * 0.5, 0.1) * energy;
      if (EDGE < 0.2) {
        float edge = abs(cap + 0.31 * span) - 0.125 * energy;
        band = fillw(edge * 0.5, 0.1) * step(0.08, energy);
      }
      vec4 tile = vec4(body, mask);
      if (p_lights > 0.5) tile = vec4(mix(c0, c1, press), band * mask);
      if (mask > 0.001) result = mix(result, tile, mask);
    }
    return result;
  }`,
});
