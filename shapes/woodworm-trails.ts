import { defineShape } from '../core/index.ts';

export const timber = defineShape({
  name: 'woodworm-timber',
  about: 'A split shaving of timber with a bevel and growth lines flowing around two knots.',
  params: { grain: 9 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 a = uv - vec2(-0.44, 0.27);
    vec2 b = uv - vec2(0.35, -0.24);
    float knot = min(length(a * vec2(0.53, 1.0)), length(b * vec2(0.48, 1.0)));
    float wave = uv.y + 0.021 * sin(uv.x * 5.0 + PLAY * 6.28) + 0.009 * sin(uv.x * 13.0 + uv.y * 7.0);
    wave -= 0.79 * (a.y * exp(-32.0 * dot(a * vec2(0.52, 1.0), a * vec2(0.52, 1.0)))
                   + b.y * exp(-42.0 * dot(b * vec2(0.46, 1.0), b * vec2(0.46, 1.0))));
    float bands = wave * p_grain + PLAY;
    float fibre = vnoise(vec2(uv.x * 3.0, wave * 90.0));
    float ends = 0.86 + 0.068 * fibre + 0.019 * sin(uv.y * 49.0);
    float side = abs(uv.y + 0.014 * sin(uv.x * 6.2)) - 0.625 + 0.018 * sin(uv.x * 12.0 + uv.y);
    float d = max(abs(uv.x) - ends, side);
    float ridge = abs(fract(bands) - 0.5);
    float rings = 0.5 + 0.5 * cos(knot * 152.0);
    float grain = 0.17 + 0.32 * fibre + 0.10 * sin(6.283 * bands);
    grain *= 0.42 + 0.58 * smoothstep(0.02, 0.105, ridge);
    grain = mix(grain, rings * 0.52, 1.0 - smoothstep(0.08, 0.15, knot));
    vec3 wood = mix(c1, c0, grain) * (0.55 + 0.26 * fibre);
    float sapwood = smoothstep(0.20, 0.45, ridge + 0.12 * (fibre - 0.5));
    wood = mix(wood, c2 * (0.54 + 0.42 * fibre), sapwood * (0.37 + 0.38 * fibre));
    wood *= 0.4 + 0.6 * smoothstep(0.015, 0.048, knot);
    if (side > -0.038) wood *= uv.y > 0.0 ? 1.25 : 0.46;
    return vec4(inked(wood, d), fillw(d, 0.18));
  }`,
});

// Each grub and its excavated channel sample the same centreline, including at each joint.
const course = `
  float spine(float x) {
    float phase = p_phase + PLAY * 5.0;
    return p_lane + p_bend * (0.72 * sin(6.6 * x + phase) + 0.28 * sin(12.6 * x - phase));
  }
  float slope(float x) {
    float phase = p_phase + PLAY * 5.0;
    return p_bend * (4.752 * cos(6.6 * x + phase) + 3.528 * cos(12.6 * x - phase));
  }
`;
const courseParams = { phase: 0, lane: 0, bend: 0.1, direction: 1, head: 0, radius: 0.075 };

export const gallery = defineShape({
  name: 'woodworm-gallery',
  about: 'A scalloped cut through the fibres, with a recessed floor and small heaps of frass.',
  params: { ...courseParams, width: 1 },
  glsl: `${course}
  vec4 shape(vec2 uv) {
    float x = uv.x * p_direction;
    float t = clamp(x, -0.72, p_head);
    float dy = uv.y - spine(t);
    float m = slope(t);
    float r = p_radius * p_width;
    float chips = vnoise(vec2(66.0 * x, 86.0 * uv.y));
    float d = length(vec2(x - t, dy / sqrt(1.0 + m*m))) - r * (1.0 + 0.14 * chips + 0.047 * sin(x * 92.0));
    float pit = length(vec2(x + 0.72, uv.y - spine(-0.72))) - 1.27 * r;
    d = min(d, pit);
    vec3 rim = mix(c0, c2, 0.4 + 0.52 * chips);
    vec3 floorCol = c1 * (0.18 + 0.24 * chips + 0.12 * sin(x * 32.0));
    floorCol = mix(floorCol, c0, 0.7 * smoothstep(0.72, 0.87, chips));
    vec3 cut = mix(floorCol, rim, smoothstep(-0.37 * r, -0.26 * r, d));
    if (dy > 0.0) cut *= 0.65;
    return vec4(inked(cut, d * 3.0), fillw(d, 0.055));
  }`,
});

export const borer = defineShape({
  name: 'woodworm-grub',
  about: 'A curled pale grub with telescoping segments, a polished head and a pair of biting jaws.',
  params: { ...courseParams, chew: 0, pallor: 0 },
  glsl: `${course}
  vec4 shape(vec2 uv) {
    float x = uv.x * p_direction;
    float r = p_radius;
    float d = 2.0;
    vec3 paint = c0;
    for (int i = 0; i < 7; ++i) {
      float j = float(i);
      float cx = max(-0.73, p_head - r * (0.91 + j * 0.79 + 0.2 * sin(p_chew - j * 0.83)));
      float m = slope(cx);
      vec2 q = vec2(x - cx, uv.y - spine(cx));
      vec2 local = vec2(q.x + m*q.y, q.y - m*q.x) / sqrt(1.0 + m*m) / r;
      float girth = 0.99 - 0.029 * j - 0.19 * smoothstep(4.0, 6.0, j);
      vec2 oval = local * vec2(1.36, 1.0);
      float skin = length(oval) - girth;
      if (skin < d) {
        d = skin;
        float shade = smoothstep(-0.85, 0.3, local.y) * 0.36 + 0.57;
        vec3 shell = mix(c0, max(c0, 0.9 * c1), p_pallor);
        float peak = max(shell.r, max(shell.g, shell.b));
        shell = mix(shell, vec3(peak), 0.76 * p_pallor);
        shell *= 1.0 + 1.35 * p_pallor * (1.0 - smoothstep(0.12, 0.86, peak));
        paint = mix(c1, shell, shade - 0.38 * smoothstep(0.25, 0.72, abs(local.x)));
        paint *= 1.0 - 0.47 * smoothstep(-0.24, -0.02, skin);
        paint = mix(paint, c2, 0.85 * (1.0 - smoothstep(0.075, 0.16, length(local - vec2(0.0, -0.38)))));
      }
    }
    float m = slope(p_head);
    vec2 h = vec2(x - p_head, uv.y - spine(p_head));
    h = vec2(h.x + m*h.y, h.y - m*h.x) / sqrt(1.0 + m*m) / r;
    float jaw = length(vec2((h.x - 0.68) * 0.57, abs(h.y) - 0.32 + (0.2 + 0.16 * sin(p_chew)) * (h.x - 0.5))) - 0.13;
    float head = length(h * vec2(1.05, 1.0)) - 0.73;
    if (jaw < 0.0) paint = c2 * 0.32;
    if (head < 0.0) {
      paint = mix(c2 * 0.32, c2, smoothstep(-0.66, 0.45, h.y));
      if (length(vec2(h.x - 0.27, abs(h.y) - 0.34)) < 0.135) paint *= 0.13;
      if (length(h - vec2(-0.2, 0.34)) < 0.15) paint = c0;
    }
    d = min(d, min(jaw, head)) * r;
    return vec4(inked(paint, d * 3.5), fillw(d, 0.04));
  }`,
});
