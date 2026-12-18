import { defineShape } from '../core/index.ts';

// The quill is pinned at the origin. Both sides of its vane turn around it,
// exposing the reverse face as the bend travels out to the tip.
export const tailPlume = defineShape({
  name: 'tail-plume',
  about: 'A split flight feather with an exposed shaft, swept barbs and a tapered eye marking.',
  params: { fan: 0, bend: 0.1, roll: 5, phase: 0, width: 0.08, eye: 0.5, motion: 1, height: 0.6 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 local = vec2(0.465 + 0.49 * uv.x, uv.y * p_height);
    float s = clamp(local.x / 0.93, 0.0, 1.0);
    float time = 6.2831853 * U;
    float wave = p_phase - 5.0 * s;
    float flex = mix(sin(wave), sin(time + wave), p_motion);
    float drift = mix(cos(wave * 0.6), cos(time + wave * 0.6), p_motion);
    float spine = s * (p_fan * (1.23 - 0.23 * s) + p_bend * (flex + 0.42 * drift));
    float turn = p_roll * s + p_phase + p_motion * (1.5 * sin(time - 2.0 * s + p_phase) + 0.4 * sin(2.0 * time - 3.0 * s));
    float face = cos(turn);
    float y = local.y - spine;
    float crown = sqrt(max(0.0, 1.0 - pow(abs(2.0 * s - 1.0), 3.0)));
    float full = p_width * crown * smoothstep(0.055, 0.34, s) * (0.72 + 0.36 * smoothstep(0.6, 0.82, s));
    float span = full * (0.29 + 0.71 * abs(face));
    float across = y / max(span, 0.001);
    float v = abs(across);
    float row = 15.0 * s - 0.95 * v + (y > 0.0 ? 0.0 : 0.52) + p_phase;
    float split = smoothstep(0.35, 0.5, abs(fract(row) - 0.5)) * (0.09 + 0.3 * smoothstep(0.45, 0.98, sin(floor(row) * 3.8)));
    float shaft = max(max(0.009, p_width * 0.145) * (1.0 - 0.72 * s), PIXEL * 0.55 * (1.0 - s));
    float edge = abs(y) - max(shaft, span * (1.0 - split));
    float d = max(edge, max(-local.x, local.x - 0.93));
    float side = smoothstep(-0.13, 0.13, across * face);
    vec3 paint = mix(c1, c0, 0.1 + 0.86 * side);
    paint = mix(paint, c2, 0.28 * smoothstep(0.55, 0.97, fract(row)) + 0.18 * smoothstep(0.45, 0.9, v));
    float spot = length(vec2((s - 0.827) * 6.7, across * 1.24));
    paint = mix(paint, c2, p_eye * (1.0 - smoothstep(0.82, 0.94, spot)));
    paint = mix(paint, c1, p_eye * (1.0 - smoothstep(0.48, 0.58, spot)));
    paint = mix(paint, c0, p_eye * (1.0 - smoothstep(0.22, 0.32, spot)));
    paint = mix(paint, c2, (1.0 - smoothstep(shaft * 0.5, shaft * 1.3, abs(y))) * (1.0 - smoothstep(0.62, 0.79, s)));
    return vec4(inked(paint, d * 5.0), fillw(d, 0.045));
  }`,
});
