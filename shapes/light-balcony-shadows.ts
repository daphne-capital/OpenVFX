import { defineShape } from '../core/define.ts';

// All passes share the same local coordinates, including during the closing scale.
export const balconyCast = defineShape({
  name: 'balcony-cast',
  about: 'Raised lights illuminate a balcony and project its balusters back onto the wall.',
  params: { pass: 0, count: 7, bars: 9, sway: 0.05, reach: 0.85, bulb: 0.05, spread: 0.4, pulse: 0.6, phase: 0, pace: 1, thickness: 0.018 },
  glsl: `float balconyRod(float x, float h) {
  float pitch = 1.68 / p_bars;
  float dx = abs(fract(x / pitch + 0.5) - 0.5) * pitch;
  float collar = 1.0 - smoothstep(0.01, 0.055, abs(h - 0.42));
  return dx - p_thickness * (1.0 + 0.86 * collar);
}
vec4 balconyScene(vec2 uv) {
  float x = uv.x;
  float y = uv.y;
  float pitch = 1.72 / p_count;
  float cell = clamp(floor((x + 0.86) / pitch), 0.0, p_count - 1.0);
  float edge = abs(x) - 0.87;
  if (p_pass == 2.0) {
    float h = (y + 0.16) / 0.24;
    float uprights = max(balconyRod(x, h) - 0.006, abs(y + 0.04) - 0.12);
    float cap = abs(y - 0.08) - 0.025;
    float sill = abs(y + 0.18) - 0.046;
    float d = min(max(uprights, edge), max(min(cap, sill), edge - 0.045));
    float trim = min(abs(y - 0.099), abs(y + 0.147));
    vec3 col = mix(c1, c0, 0.18 + 0.55 * smoothstep(-0.22, 0.12, y)) * 0.38;
    col = mix(col, c2, fillw(trim - 0.009, 0.018));
    return vec4(inked(col, d * 4.0), fillw(d, 0.045));
  }
  float light = 0.0;
  float shade = 0.0;
  float nearest = 2.0;
  float people = 2.0;
  float gleam = 0.0;
  vec3 tint = vec3(0.0);
  vec3 lamp = c0;
  for (int i = -1; i <= 1; i++) {
    float j = cell + float(i);
    if (j >= 0.0 && j < p_count) {
      float angle = p_phase + j * 2.4;
      float wave = U * 6.2831853 * p_pace;
      float swing = sin(wave + angle);
      float power = 1.0 - p_pulse * (0.5 + 0.5 * cos(wave - j * 0.91));
      float base = (j + 0.5) * pitch - 0.86;
      float side = mod(j, 2.0) * 2.0 - 1.0;
      float lx = base + p_sway * swing;
      float ly = -0.39 + 0.048 * cos(angle) + 0.52 * p_sway * cos(wave + angle);
      vec2 delta = uv - vec2(lx, ly);
      if (p_pass < 1.5) {
        float t = clamp(delta.y / (p_reach - ly), 0.0, 1.2);
        float w = 0.042 + p_spread * min(1.0, pitch * 2.25) * t;
        float fan = length(vec2(delta.x / w, max(0.0, t - 0.69) / 0.31));
        float beam = (1.0 - smoothstep(0.65, 1.0, fan)) * smoothstep(-0.06, 0.04, delta.y);
        float strength = beam * (0.16 + 0.84 * power) * (1.0 - 0.34 * t);
        light += strength;
        tint += strength * mix(c0, c2, 0.5 + 0.5 * cos(angle));
        // Reverse the perspective fan to intersect the rail at the casting plane.
        float depth = max(0.0, y - 0.08) / (0.08 - ly);
        float cut = lx + delta.x / (1.0 + depth);
        float bar = balconyRod(cut, depth * 0.88);
        float crossbar = abs(depth - 1.04) - 0.065;
        float shadow = min(bar * (1.0 + depth), crossbar * 0.48);
        shade = max(shade, sqrt(strength) * fillw(shadow, 0.045));
      } else if (p_pass < 3.5) {
        float hx = base - side * min(0.031, pitch * 0.11);
        float hy = -0.626 + 0.052 * sin(angle) + 0.18 * p_sway * swing;
        vec2 q = uv - vec2(hx, hy);
        float head = length(q * vec2(1.0, 0.88)) - min(0.079, pitch * 0.37);
        float torso = length((q + vec2(0.0, 0.22)) * vec2(1.0, 0.8)) - min(0.164, pitch * 0.73);
        vec2 a = vec2(hx + side * 0.065, hy - 0.12);
        vec2 v = vec2(lx, ly) - a;
        float arm = length(uv - a - v * clamp(dot(uv - a, v) / dot(v, v), 0.0, 1.0)) - 0.025;
        people = min(people, min(arm, min(head, torso)));
      } else {
        float r = p_bulb * (0.64 + 0.62 * power);
        vec2 q = abs(delta);
        float d = min(length(q) - r, (q.x + q.y + 2.7 * min(q.x, q.y)) - r * 1.8);
        if (d < nearest) {
          nearest = d;
          lamp = mix(c0, c1, 0.5 + 0.5 * sin(angle));
        }
        gleam = max(gleam, halo(length(q), r * 2.7));
      }
    }
  }
  if (p_pass < 0.5) {
    float d = max(edge, 0.115 - light);
    vec3 rgb = mix(c1, tint / max(light, 0.001), smoothstep(0.06, 1.13, light));
    float coverage = EDGE > 0.2 ? smoothstep(0.0, 0.55, light) * fillw(edge, 0.13) : fillw(d, 0.05);
    return vec4(rgb, coverage);
  }
  if (p_pass < 1.5) {
    float density = shade;
    float d = max(max(edge, 0.08 - y), max(0.12 - light, (0.39 - density) * 0.2));
    return vec4(mix(c0, c1, 0.16 * density), fillw(d, 0.042));
  }
  if (p_pass < 3.5) {
    float d = max(people, max(-0.89 - y, edge - 0.04));
    vec3 rgb = mix(c1, c0, smoothstep(-0.9, -0.45, y)) * 0.42;
    return vec4(inked(mix(rgb, c2, 0.55 * fillw(abs(d) - 0.012, 0.018)), d * 5.0), fillw(d, 0.055));
  }
  float body = fillw(nearest, p_bulb);
  vec3 rgb = mix(lamp, c2, fillw(nearest + p_bulb * 0.22, p_bulb));
  return vec4(rgb, max(body, EDGE * gleam));
}
vec4 shape(vec2 uv) {
  vec4 scene = balconyScene(uv);
  // T continues through the loop, so the still scene fades in only once.
  if (p_pace != 0.0) return scene;
  float arrival = smoothstep(0.0, 0.85, T);
  float brightness = p_pass == 0.0 ? 0.36 : 0.68;
  return vec4(scene.rgb * brightness, scene.a * arrival);
}`,
});
