import { defineShape } from '../core/define.ts';

export const trainStairs = defineShape({
  name: 'train-stairs',
  about: 'A flight seen from the side with bevelled nosings and receding tread surfaces.',
  params: { span: 3, run: 0.72, rise: 0.38 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 pt = uv * p_span;
  float below = -pt.y - 0.48 - p_rise * pt.x / p_run;
  float d = max(abs(pt.x) - 3.5 * p_run, abs(below - 0.78 * p_rise) - 0.72 * p_rise);
  vec3 paint = mix(c0 * 0.32, c1 * 0.55, smoothstep(1.12, 1.5, below / p_rise));
  for (int i = 0; i < 7; i++) {
    float n = float(i) - 3.0;
    vec2 q = pt - vec2(n * p_run, -n * p_rise - 0.48);
    float t = clamp(q.y / 0.21, 0.0, 1.0);
    float x = q.x - 0.25 * t;
    float side = abs(x) - 0.5 * p_run;
    float face = max(side, max(below - 1.42 * p_rise, max(-q.y - p_rise - 0.09, q.y - 0.21)));
    float nose = max(side - 0.036, abs(q.y + 0.024) - 0.045);
    float edge = min(face, nose);
    if (edge < d) {
      d = edge;
      float light = 0.24 + 0.23 * smoothstep(-p_rise, -0.12, q.y);
      paint = c0 * light;
      paint = mix(paint, mix(c0, c2, 0.68) * (0.8 - t * 0.24), step(0.0, q.y));
      paint = mix(paint, c1 * 0.55, fillw(nose / p_span, 0.06));
      paint = mix(paint, c2, fillw((abs(q.y) - 0.016) / p_span, 0.03));
    }
  }
  return vec4(inked(paint, d * 2.3), fillw(d / p_span, 0.12));
}`,
});

export const gatheredTrain = defineShape({
  name: 'gathered-train',
  about: 'Pleats fan out from the waist into a scalloped train with a travelling rebound and a diamond border.',
  params: {
    span: 3, run: 0.72, rise: 0.38, travel: 0, length: 2.18, height: 1.48,
    bounce: 0.44, lag: 0.88, folds: 5, trim: 0.09, phase: 0, border: 0,
  },
  glsl: `vec4 shape(vec2 uv) {
  vec2 pt = uv * p_span;
  float front = (clamp(p_travel, 0.0, 4.0) - 1.0) * p_run;
  float span = min(p_length, front + 3.42 * p_run);
  float s = clamp((front - pt.x) / span, 0.0, 1.0);
  float clock = clamp(p_travel - s * p_lag, 0.0, 4.0);
  float t = fract(clock);
  float lift = 4.0 * t * (1.0 - t) * p_bounce;
  float stepX = pt.x / p_run;
  float shelf = floor(stepX) + smoothstep(0.42, 0.99, fract(stepX));
  float ripple = sin(12.0 * s - 3.8 * clock + p_phase);
  float ground = -0.44 - p_rise * shelf;
  float hem = ground + lift * (0.57 + s * 0.5) + 0.052 * (1.0 + ripple);
  float waist = -0.44 - p_rise * (front / p_run) + p_height + lift * 0.5;
  float crest = mix(waist, -0.44 - p_rise * stepX + 0.66 + lift, smoothstep(0.055, 0.53, s));
  float thick = max(0.34, crest - hem + s * (0.05 + 0.09 * ripple));
  float v = clamp((pt.y - hem) / thick, 0.0, 1.0);
  float a = s * p_folds + 0.26 * ripple * s + 0.21 * v;
  float pleat = cos(6.2831853 * a);
  float scallop = (0.034 + 0.022 * s) * pleat;
  float base = hem + scallop;
  float top = hem + thick + 0.042 * pleat * s;
  float right = front + 0.07 + 0.17 * (1.0 - v) * (1.0 - v);
  float left = front - span + 0.32 * pow(abs(2.0 * v - 0.82), 2.0) + 0.04 * sin(v * 14.0 + p_phase);
  float sides = max(pt.x - right, left - pt.x);
  float edge = min(pt.y - base, -sides);
  float d = max(-edge, pt.y - top);
  float flute = 0.5 + 0.5 * cos(6.2831853 * (a + 0.38 * v * (1.0 - s)));
  vec3 silk = mix(c1, c0, 0.18 + 0.82 * smoothstep(0.0, 0.86, flute));
  silk = mix(silk, c2, 0.42 * pow(flute, 5.0) * (0.45 + 0.55 * v));
  silk *= 0.75 + 0.25 * smoothstep(0.0, 0.33, v);
  if (p_border > 0.5) {
    float stripe = abs(edge - 0.65 * p_trim) - max(0.47 * p_trim, PIXEL * p_span * 0.6);
    if (PIXEL * p_span < 0.032) stripe = min(stripe, abs(edge - 1.55 * p_trim) - 0.014);
    float belt = top - pt.y;
    stripe = min(stripe, max(belt - p_trim, s - 0.105));
    d = max(d, stripe);
    float gem = abs(fract(8.0 * s + 0.5) - 0.5) + 0.31 * abs(edge / p_trim - 0.64);
    silk = mix(c0, c1, 0.35 * flute);
    silk = mix(silk, c2, 1.0 - smoothstep(0.1, 0.17, gem));
  }
  return vec4(inked(silk, d * 2.6), fillw(d / p_span, 0.07));
}`,
});
