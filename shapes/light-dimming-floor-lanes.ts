import { defineShape } from '../core/index.ts';

export const floorLanes = defineShape({
  name: 'dimming-floor-lanes',
  about: 'Receding rows of inset floor lights, short guide marks and streaked reflections.',
  params: {
    halfSpan: 0.92, halfDepth: 0.7, lanes: 4, panels: 6, convergence: 0.56,
    strip: 0.42, spread: 0.72, layer: 0, power: 1,
  },
  glsl: `vec4 shape(vec2 uv) {
    // Undo the perspective projection to find the lane and panel beneath this point.
    float z = clamp(0.5 + 0.5 * uv.y / p_halfDepth, 0.0, 1.0);
    float scaleAtZ = 1.0 - p_convergence * z;
    float pitch = 2.0 * p_halfSpan * scaleAtZ / p_lanes;
    float lane = uv.x / pitch + p_lanes * 0.5;
    float index = clamp(floor(lane), 0.0, p_lanes - 1.0);
    float x = abs(lane - index - 0.5);
    float row = z * (1.0 - p_convergence) / scaleAtZ * p_panels;
    float panel = min(floor(row), p_panels - 1.0);
    float y = row - panel - 0.5;
    float depth = 2.0 * p_halfDepth * scaleAtZ * scaleAtZ / ((1.0 - p_convergence) * p_panels);
    float edge = abs(uv.y) - p_halfDepth;
    float flatStyle = step(EDGE, 0.2);
    float variance = hash21(vec2(index + PLAY, panel + 3.0));
    float energy = clamp(p_power - (1.0 - p_power) * (0.105 * z + 0.1 * variance * sqrt(p_power)), 0.0, 1.0);
    float gain = mix(energy, step(0.035, energy), flatStyle);
    float breadth = mix(0.65 + 0.35 * energy, sqrt(energy), flatStyle);
    float radius = 0.5 * p_strip * breadth;
    if (p_layer < 0.5) {
      // Fine horizontal scuffs scatter light across the polished surface.
      float grain = vnoise(vec2(uv.x * 5.0 + PLAY, uv.y * 83.0));
      float streak = vnoise(vec2(index + PLAY * 8.0, uv.y * 42.0));
      float reach = (0.18 + 0.38 * p_spread) * (0.6 + 0.55 * streak) * breadth;
      float dist = x + (grain - 0.5) * 0.25;
      float sheen = 1.0 - smoothstep(0.0, max(0.01, reach), dist);
      float envelope = 1.0 - smoothstep(0.55, 1.0, abs(uv.y) / p_halfDepth);
      float gloss = sheen * envelope * (0.38 + grain * 0.42 + streak * 0.2);
      float mask = mix(gloss, step(0.25, gloss) * step(0.45, grain), flatStyle);
      vec3 reflected = mix(c0, c1, smoothstep(0.18, 0.68, gloss));
      return vec4(mix(reflected, c2, smoothstep(0.6, 0.92, gloss)), mask * gain * fillw(edge, 0.1));
    }
    if (p_layer < 1.5) {
      float dx = (x - radius) * pitch;
      float dy = (abs(y) - 0.44 * (0.7 + 0.3 * breadth)) * depth;
      float bevel = 0.085 * min(pitch, depth) * breadth;
      float d = max(max(dx, dy), (dx + dy + bevel) * 0.707);
      float band = x / max(0.001, radius);
      vec3 body = mix(c0, c1, (1.0 - smoothstep(0.5, 1.0, band)) * energy);
      body = mix(body, c2, (1.0 - smoothstep(0.08, 0.36, band)) * energy * energy);
      float coverage = fillw(max(d, edge), min(pitch, depth) * 0.36);
      return vec4(body, coverage * gain);
    }
    float markX = (abs(x - (0.22 + p_strip * 0.30)) - 0.067 * breadth) * pitch;
    float markY = (abs(y + 0.24) - 0.18 * breadth) * depth;
    float mark = max(edge, max(markX, markY));
    return vec4(mix(c0, c2, 0.25 * energy), fillw(mark, 0.055) * gain);
  }`,
});
