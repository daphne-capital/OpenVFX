import { defineShape } from '../core/define.ts';

// The sugar solution pinches down as it reaches the seed. Density travels in
// stream coordinates, so the billows follow both bends instead of sliding past.
export const sugarCurrent = defineShape({
  name: 'sugar-current',
  about: 'A narrowing stream of cloudy solution carrying rolling pockets of syrup.',
  params: { bend: 0.36, breadth: 0.28, advance: 0, head: 1, tail: 0, phase: 0 },
  glsl: `vec4 shape(vec2 uv) {
    float s = uv.x * 0.55 + 0.5;
    float axis = (0.5 - s) * 0.64 + p_bend * sin(s * 6.2831853);
    float y = uv.y * 1.55 - axis;
    vec2 q = vec2(9.0 * (s - p_advance), y / p_breadth);
    float rolls = vnoise(q * vec2(1.4, 1.9) + p_phase);
    float flecks = vnoise(q * 3.7 + rolls * 1.3);
    float lobe = sqrt(0.53 + 0.47 * sin(q.x * 5.3 + 1.4 * rolls + 0.53 * q.y));
    float rim = (1.13 - 0.62 * s) * (0.4 + 0.55 * rolls + 0.54 * lobe + 0.13 * flecks);
    float neck = smoothstep(p_tail, p_tail + 0.16, s) * (1.0 - smoothstep(p_head - 0.12, p_head, s));
    float d = abs(y) - p_breadth * rim * neck;
    d = max(d, max(p_tail - s, s - p_head));
    float fold = 0.5 + 0.5 * sin(q.y * 5.1 + 4.0 * rolls + 0.73 * q.x);
    float milk = 0.43 * rolls + 0.24 * flecks + 0.33 * fold - abs(q.y) * 0.21;
    vec3 col = mix(c1, c0, smoothstep(0.13, 0.52, milk));
    col = mix(col, c2, smoothstep(0.45, 0.8, milk));
    float a = fillw(d, 0.46);
    if (EDGE > 0.2) a *= (0.49 + 0.5 * milk) * neck * (1.0 - smoothstep(-0.1, 0.12, d));
    return vec4(inked(col, d), a);
  }`,
});

// Two staggered lanes share a draw call, even for a concentrated solution.
export const syrupGrains = defineShape({
  name: 'syrup-grains',
  about: 'Small, tumbling lozenges advected along the syrup centreline.',
  params: { bend: 0.32, breadth: 0.3, head: 1, tail: 0, phase: 0, travel: 0, spacing: 3, grain: 0.08 },
  glsl: `vec4 shape(vec2 uv) {
    float s = uv.x * 0.55 + 0.5;
    float d = 2.0;
    float side = 0.0;
    for (int i = 0; i < 2; ++i) {
      float lane = float(i) - 0.5;
      float cell = floor((s - p_travel) * p_spacing + lane * 0.43);
      float r = hash21(vec2(cell + 24.0, p_phase + lane));
      float x = (cell + 0.35 + r * 0.3 - lane * 0.43) / p_spacing + p_travel;
      float y = (0.5 - x) * 0.64 + p_bend * sin(x * 6.2831853);
      y += lane * p_breadth * (0.46 + r) * (1.0 - x);
      float appear = smoothstep(p_tail, p_tail + 0.12, x) * (1.0 - smoothstep(p_head - 0.12, p_head, x));
      vec2 q = vec2((s - x) * ASPECT / 0.55, uv.y - y / 1.55);
      float a = r * 6.28 + p_travel * 2.0;
      vec2 b = vec2(q.x * cos(a) - q.y * sin(a), q.x * sin(a) + q.y * cos(a));
      float dist = abs(b.x) + abs(b.y) * 0.83 - p_grain * (0.62 + 0.54 * r) * appear;
      if (appear > 0.001 && dist < d) { d = dist; side = b.x; }
    }
    return vec4(mix(c0, c1, step(0.0, side)), fillw(d, 0.08));
  }`,
});

export const sugarFacet = defineShape({
  name: 'sugar-facet',
  about: 'An oblique sugar prism with a flat lozenge cap, growth steps and a polished bevel.',
  params: { glint: 0 },
  glsl: `vec4 shape(vec2 uv) {
    float x = uv.x;
    float y = uv.y - 0.14 * x;
    float side = abs(x) - 0.76;
    float cap = abs(y) + abs(x) * 0.46 - 0.83;
    float d = max(side, cap);
    float crown = y - 0.13 - abs(x) * 0.46;
    float base = -y - 0.71 + abs(x) * 0.46;
    float seam = abs(x) - 0.045;
    vec3 body = mix(c0, c1, smoothstep(-0.012, 0.012, x));
    float strata = fract((y - abs(x) * 0.46) * 4.8);
    body = mix(body, c2, 0.23 * smoothstep(0.82, 1.0, strata));
    body = mix(body, c2, 0.55 * fillw(seam, 0.09));
    body = mix(body, c1, 0.64 * smoothstep(-0.012, 0.012, base));
    vec3 top = mix(c0, c2, 0.54 + 0.34 * x);
    body = mix(body, top, smoothstep(-0.008, 0.008, crown));
    float edge = min(abs(crown), abs(d + 0.075));
    body = mix(body, c2, 0.75 * fillw(edge - 0.024, 0.05));
    float sheen = 1.0 - smoothstep(0.0, 0.18, abs(x - 0.44 * y - p_glint));
    return vec4(inked(mix(body, c2, 0.68 * sheen), d), fillw(d, 0.32));
  }`,
});
