import { defineShape } from '../core/define.ts';

// Mirror one fan at the spine. Each quill bows below its chord, then narrows to a swept tip.
export const wingPrint = defineShape({
  name: 'wing-print',
  about: 'A reflected pair of feather fans with a bowed leading edge and a carved trailing edge.',
  params: { beat: 0, plume: 1, weight: 1 },
  glsl: `float quill(vec2 p, vec2 a, vec2 b, float radius, float bow) {
    vec2 axis = b - a;
    float t = clamp(dot(p - a, axis) / dot(axis, axis), 0.0, 1.0);
    vec2 q = p - a - t * axis;
    q.y += bow * t * (1.0 - t);
    return length(q) - radius * (1.0 - t * t) * (0.8 + 0.35 * t);
  }
  vec4 shape(vec2 uv) {
    // Leave room beyond the longest quill for its soft edge at full flex.
    float x = abs(uv.x) * 1.16;
    vec2 p = vec2(x, uv.y * 0.87 - p_beat * x);
    float w = p_weight;
    float mantle = quill(p, vec2(0.075,-0.095), vec2(0.49,0.17), 0.108*w, -0.27);
    float wing = mantle;
    for (int i = 0; i < 6; i++) {
      float t = float(i) * 0.2;
      vec2 a = vec2(0.32 - 0.23*t, 0.114 - 0.246*t);
      vec2 b = vec2(0.94 - 0.65*t*t, 0.396 - 0.78*t);
      b.x = a.x + (b.x - a.x) * p_plume;
      float vane = quill(p, a, b, (0.098 - 0.03*t)*w, 0.33 - 0.22*t);
      wing = min(wing, vane);
    }
    float bar = quill(p, vec2(0.065,-0.094), vec2(0.65,0.18), 0.086*w, -0.29);
    wing = min(wing, bar);
    vec3 pigment = mix(c1, c0, smoothstep(-0.18,0.14,p.y+0.05*x));
    pigment = mix(pigment, c2, fillw(bar,0.12));
    float edge = fillw(wing,0.32);
    return vec4(inked(pigment, wing * 1.65), max(edge, EDGE * 0.32 * halo(max(wing,0.0),0.075)));
  }`,
});
