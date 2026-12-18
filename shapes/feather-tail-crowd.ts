import { defineShape } from '../core/index.ts';

// Work in a common square around the fan hinge so the two tiers fold together.
export const paradePlumes = defineShape({
  name: 'parade-plumes',
  about: 'A tier of bending feathers with split vanes, pale quills and nested eyes.',
  params: { count: 7, spread: 1, reach: 1, wave: 0.1, phase: 0, drift: 0, breadth: 1 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 q = uv + vec2(0.0, 0.32);
    float cover = 0.0;
    vec3 paint = c0;
    for (int i = 0; i < 8; i++) {
      if (float(i) < p_count) {
        float side = 2.0 * float(i) / (p_count - 1.0) - 1.0;
        float beat = p_phase - 4.6 * side;
        float a = side * p_spread + p_drift + p_wave * 0.36 * sin(beat);
        vec2 axis = vec2(sin(a), cos(a));
        float len = p_reach * (1.0 - (0.155 + 0.088 * smoothstep(0.94, 1.16, p_spread)) * side * side + p_wave * 0.56 * cos(beat));
        float y = dot(q, axis);
        float t = clamp(y / len, 0.0, 1.0);
        float x = dot(q, vec2(axis.y, -axis.x)) - len * t * t * (0.055 * side + p_wave * sin(beat - 3.8 * t));
        float w = p_breadth * len * (p_spread / (p_count - 1.0) + 0.019);
        float vane = sqrt(max(0.0, 4.0 * t * (1.0 - t))) * (0.32 + 0.78 * t);
        float slit = abs(fract(6.2 * t - 0.49 * abs(x) / w + 0.14 * side) - 0.5);
        float nick = (1.0 - smoothstep(0.01, 0.1, slit)) * (1.0 - smoothstep(0.69, 0.76, t));
        float edge = abs(x) - w * vane * (1.0 - 0.39 * nick);
        float d = max(edge, max(-y, y - len));
        vec3 rgb = mix(c1, c0, smoothstep(-0.02, 0.02, x) * 0.54 + 0.38 * t);
        float shaft = (1.0 - smoothstep(0.56, 0.8, t)) * max(0.008, 0.083 * w);
        rgb = mix(rgb, c2, fillw(abs(x) - shaft, 0.035) * (1.0 - smoothstep(0.7, 0.76, t)));
        vec2 eye = vec2(x / (0.61 * w), (t - 0.78) / 0.147);
        float r = length(eye) * w;
        rgb = mix(rgb, c2, fillw(r - w, 0.08));
        rgb = mix(rgb, c1, fillw(r - 0.68 * w, 0.055));
        rgb = mix(rgb, c0, fillw(length(eye - vec2(0.0, -0.12)) * w - 0.34 * w, 0.04));
        float mask = fillw(d, 0.11);
        paint = mix(paint, inked(rgb, d * 3.5), mask);
        cover = max(cover, mask);
      }
    }
    return vec4(paint, cover);
  }`,
});

export const paradeCrowd = defineShape({
  name: 'parade-crowd',
  about: 'A row of cheering silhouettes with raised arms and a travelling bounce.',
  params: { count: 9, phase: 0, bounce: 0.1, row: 0, seed: 0, cheer: 1 },
  glsl: `vec4 shape(vec2 uv) {
    float stepX = 1.78 / p_count;
    float index = floor(uv.x / stepX + 0.5 * p_count);
    float h = hash21(vec2(index + 1.0, p_seed + p_row));
    float beat = p_phase - 0.67 * index + 1.45 * h + 1.8 * p_row;
    float jump = 0.5 + 0.5 * sin(beat);
    float shoulder = -0.55 - 0.17 * p_row + (h - 0.5) * 0.09 + p_bounce * jump;
    float x = uv.x - (index + 0.5 - 0.5 * p_count) * stepX;
    float y = uv.y - shoulder;
    float unit = stepX * (0.88 + 0.15 * h);
    vec2 pt = vec2(x, y) / unit;
    float head = length(pt - vec2(0.0, 0.441)) - 0.256;
    float body = length(vec2(pt.x * (1.0 + 0.32 * smoothstep(0.0, 0.6, -pt.y)), max(0.0, pt.y + 0.1))) - 0.302;
    float raised = smoothstep(0.14, 0.6, 0.47 + 0.45 * sign(x) * cos(beat + 5.0 * h));
    float armY = p_cheer * (0.28 + 0.36 * jump + 0.58 * raised);
    vec2 hand = vec2(0.385 + 0.039 * sin(beat), armY);
    vec2 elbow = vec2(0.345, 0.12);
    vec2 arm = vec2(abs(pt.x), pt.y);
    vec2 line = hand - elbow;
    float k = clamp(dot(arm - elbow, line) / dot(line, line), 0.0, 1.0);
    float sleeve = length(arm - elbow - line * k) - 0.075;
    float fist = length(arm - hand) - 0.096;
    float upper = length(arm - vec2(0.27, 0.0) - vec2(0.1, 0.12) * clamp(dot(arm - vec2(0.27, 0.0), vec2(0.1, 0.12)) / 0.0244, 0.0, 1.0)) - 0.088;
    float neck = length(vec2(pt.x, pt.y - clamp(pt.y, 0.06, 0.31))) - 0.119;
    float d = min(min(head, min(neck, body)), min(upper, min(sleeve, fist))) * unit;
    d = max(d, max(abs(uv.x) - 0.89, -0.85 + 0.15 * uv.x * uv.x - uv.y));
    vec3 rgb = mix(c0, c1, 0.12 + 0.76 * h);
    rgb = mix(rgb, c2, 0.78 * fillw((abs(pt.y - 0.495) - 0.044) * unit, 0.025) * (1.0 - step(0.24, abs(pt.x))));
    return vec4(inked(rgb, d * 5.0), fillw(d, 0.055));
  }`,
});
