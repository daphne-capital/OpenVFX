import { defineShape } from '../core/define.ts';

// Both projectors use the same stage coordinates. The third pass is restricted to
// the intersection, so even opaque styles get a brighter patch as the beams meet.
export const stageShaft = defineShape({
  name: 'crossed-stage-shaft',
  about: 'A fan of light in haze, or the common volume lit by both fans.',
  thin: 'iris',
  params: { span: 1.5, toe: 1.1, shift: 0, radius: 0.9, side: 1, iris: 1, ribs: 5, phase: 0 },
  glsl: `vec4 shape(vec2 uv) {
    float t = clamp(0.5 - uv.y * 0.62, 0.0, 1.0);
    float endDist = abs(uv.y) - 0.5 / 0.62;
    float x = uv.x * SIZE.x - t * p_shift;
    float axis = mix(p_span, -p_toe, t);
    float w = p_radius * mix(0.095, 1.0, t) * p_iris;
    float joint = 1.0 - abs(p_side);
    float dx = mix(abs(x - p_side * axis), abs(x) + abs(axis), joint);
    float q = dx / max(0.001, w);
    float d = max((dx - w) / SIZE.x, endDist);
    float band = 0.5 + 0.5 * cos((x - p_side * axis) / max(0.001, w) * p_ribs * 3.141593 + p_phase);
    float rib = band * band * band;
    float hot = 1.0 - smoothstep(0.03, 1.0, q);
    float cap = smoothstep(0.0, 0.018, t) * (1.0 - smoothstep(0.96, 1.0, t));
    vec3 paint = mix(c1, c0, 0.35 + 0.5 * hot + 0.15 * rib);
    paint = mix(paint, c2, 0.55 * pow(1.0 - t, 4.0) + 0.4 * joint * hot);
    if (EDGE < 0.2) {
      vec3 stripes = mix(c1, c0, step(q, 0.8));
      float streaks = step(0.88, band) * step(q, 0.8) * (1.0 - joint);
      stripes = mix(stripes, c2, max(streaks * 0.42, joint * step(q, 0.74)));
      return vec4(stripes, fillw(d, 0.2) * step(0.001, w));
    }
    float haze = 0.25 + 0.41 * hot + 0.12 * rib + 0.18 * (1.0 - t);
    float cover = fillw(d, 0.39) * mix(haze, 0.32 + 0.53 * hot, joint);
    return vec4(paint, cover * cap * smoothstep(0.0, 0.11, p_iris));
  }`,
});

export const stageOval = defineShape({
  name: 'crossed-stage-oval',
  about: 'Light caught on a stage floor with a narrow, bright leading rim.',
  params: { focus: 0.6 },
  glsl: `vec4 shape(vec2 uv) {
    float r = length(uv);
    float d = r - 0.81;
    float rim = stroke(r - 0.73, 0.045);
    float heart = 1.0 - smoothstep(0.03, p_focus, r);
    vec3 paint = mix(c1, c0, 1.0 - smoothstep(0.45, 0.86, r));
    paint = mix(paint, c2, max(heart, rim * (0.45 - 0.39 * uv.y)));
    return vec4(paint, fill(d) * (EDGE < 0.2 ? 1.0 : 0.72 + 0.28 * heart));
  }`,
});
