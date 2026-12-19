import { defineShape } from '../core/define.ts';

export const bambooPan = defineShape({
  name: 'bamboo-pan',
  about: 'A patch of sun with two planes of jointed bamboo shade and flexing leaf sprays.',
  params: { pass: 0, joint: 0, sign: 1, thickness: 0.063, foliage: 5, reach: 1, pan: 0, bow: 0, rustle: 0, tone: 1 },
  glsl: `float caneX(float y, float farPlane) {
  float h = (y + 1.0) * 0.5;
  float nearX = p_pan + p_sign * (0.22 * y - 0.12) + p_bow * h * (1.82 * h - 0.82);
  float farX = p_pan * 0.48 + p_sign * (0.44 - 0.24 * y) + p_bow * 0.32 * h * h;
  return mix(nearX, farX, farPlane);
}

float twig(vec2 q, vec2 tip) {
  float t = clamp(dot(q, tip) / dot(tip, tip), 0.0, 1.0);
  return length(q - tip * t) - max(0.52 * PIXEL, mix(0.024, 0.012, t));
}

// A blade is broad just past its root and curls down to a long, fine point.
float blade(vec2 q, vec2 tip, float curl) {
  float t = dot(q, tip) / dot(tip, tip);
  float s = clamp(t, 0.0, 1.0);
  float arch = s * (1.0 - s);
  float side = dot(q, vec2(-tip.y, tip.x)) / length(tip) - curl * arch;
  float w = (0.048 - 0.005 * max(0.0, p_foliage - 5.0)) * (1.4 - s) * arch * 4.0;
  return max(abs(side) - w, max(-t, t - 1.0) * length(tip));
}

float spray(vec2 q, float flip, float tilt) {
  q.x *= flip;
  q /= p_reach;
  vec2 stem = vec2(0.34, tilt + 0.032 * p_rustle);
  float d = twig(q, stem);
  for (int i = 0; i < 7; i++) {
    float f = float(i);
    float activeBlade = 1.0 - step(p_foliage, f);
    float side = mod(f, 2.0) * 2.0 - 1.0;
    float base = 1.0 - 0.133 * f;
    float angle = 0.09 + tilt + side * (0.16 + 0.2 * f) + p_rustle * (0.1 + 0.025 * f);
    vec2 tip = vec2(cos(angle), sin(angle)) * (0.46 - 0.029 * f);
    float leaf = blade(q - base * stem, tip, 0.18 + 0.068 * side);
    d = min(d, mix(2.0, leaf, activeBlade));
  }
  return d * p_reach;
}

vec4 shape(vec2 uv) {
  float edge = length(uv) - 0.93;
  float mask = fillw(edge, 0.45);
  if (p_pass < 0.5) {
    float wash = clamp(0.55 + 0.38 * uv.y - 0.35 * uv.x - 0.1 * p_pan, 0.0, 1.0);
    vec3 sun = mix(c0, c1, smoothstep(0.37, 0.88, wash));
    sun = mix(sun, c2, 0.82 * (1.0 - smoothstep(0.14, 0.61, wash)));
    return vec4(inked(sun, edge * 3.0), mask);
  }
  float farPlane = 1.0 - step(1.5, p_pass);
  float start = p_joint - 0.54 + 0.19 * farPlane;
  float pitch = 0.47 - 0.09 * farPlane;
  float level = (uv.y - start) / pitch;
  float y = start + floor(level) * pitch;
  // Interpolate between nodes rather than curving the rigid internodes.
  float axis = mix(caneX(y, farPlane), caneX(y + pitch, farPlane), fract(level));
  float node = abs(fract(level + 0.5) - 0.5) * pitch;
  float width = p_thickness * (1.0 - 0.18 * uv.y) * (1.0 - 0.38 * farPlane);
  float collar = 1.0 - smoothstep(0.012, 0.031, node);
  float d = abs(uv.x - axis) - width * (1.0 + 0.37 * collar);
  if (p_pass > 2.5) d = 2.0;
  if (p_pass > 2.5 || farPlane > 0.5) {
    for (int j = 0; j < 4; j++) {
      float h = start + float(j) * pitch;
      vec2 q = uv - vec2(caneX(h, farPlane), h);
      float flip = (mod(float(j), 2.0) * 2.0 - 1.0) * p_sign;
      float scale = (1.0 - 0.29 * farPlane) * (1.0 - 0.08 * float(j));
      if (abs(q.y) < 0.82 * scale * p_reach) {
        float tilt = 0.13 + 0.12 * flip + 0.11 * sin(2.4 * float(j) + 8.0 * p_joint + farPlane);
        d = min(d, scale * spray(q / scale, flip, tilt));
      }
    }
  }
  vec3 tint = mix(c0, c1, 0.15 + 0.23 * farPlane);
  if (p_pass > 1.5 && p_pass < 2.5) tint = mix(tint, c2, 0.58 * collar);
  float softness = 0.12 + 0.19 * farPlane;
  return vec4(inked(tint * p_tone, d * 5.0), mask * fillw(d, softness));
}`,
});
