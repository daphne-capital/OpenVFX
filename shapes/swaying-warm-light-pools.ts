import { defineShape } from '../core/define.ts';

// A swinging aperture projects an oval or a long, rounded slit. The two
// interruptions in the light are cast by the same frame as the aperture.
export const swayingPool = defineShape({
  name: 'swaying-pool',
  about: 'Soft spill, focused footprint and broken grazing reflection of a moving light.',
  params: { zone: 0, slit: 0, lean: 0, focus: 0.5, floorY: 0, turn: 0, unit: 1 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 q = uv;
    q.x *= 1.0 + 0.09 * uv.y * (1.0 - p_slit);
    vec2 corner = abs(q) - vec2(0.29, 0.43);
    float slot = length(max(corner, vec2(0.0))) + min(max(corner.x, corner.y), 0.0) + 0.43;
    float r = mix(length(q), slot, p_slit);
    float flatStyle = 1.0 - step(0.21, EDGE);
    float lamp = 0.5 + 0.5 * p_lean;
    float slant = q.x + (0.19 + p_lean * 0.16) * q.y;
    float frame = min(abs(slant - 0.36), abs(slant + 0.42));
    vec2 axis = vec2(sin(p_turn) - 0.18 * cos(p_turn), cos(p_turn) + 0.18 * sin(p_turn));
    float board = p_floorY + dot(uv * SIZE, axis) / max(0.001, p_unit);
    float seam = abs(fract(board * 2.45) - 0.5);
    float gap = 1.0 - smoothstep(0.018, 0.065, seam);
    float shade = 0.55 * halo(frame, 0.075 + (1.0 - p_focus) * 0.09) + gap;
    if (p_zone < 0.5) {
      float d = r - 0.70 + 0.11 * gap;
      float fog = halo(max(r - 0.30, 0.0), 0.67) * fill(r - 0.94);
      float a = mix(fog, fill(d), flatStyle);
      vec3 rgb = c0 * mix(0.98, 0.57, flatStyle) * (1.0 - 0.29 * shade);
      return vec4(rgb, a);
    }
    if (p_zone < 1.5) {
      float d = r - (0.58 + 0.08 * p_focus);
      float edge = 0.36 - 0.24 * p_focus;
      float a = mix(halo(max(d + edge * 0.53, 0.0), edge), fill(d), flatStyle);
      float beam = 1.0 - smoothstep(0.04, 0.72, length(q - vec2(0.15 * p_lean, 0.14)));
      vec3 rgb = mix(c0 * 0.76, c1, 0.18 + 0.78 * beam);
      return vec4(rgb * (1.0 - shade * (0.20 + 0.19 * p_focus)), a);
    }
    vec2 h = (q - vec2(0.16 * p_lean, 0.13)) * vec2(1.0, 1.8 - p_slit);
    float focus = length(h) - (0.31 - 0.09 * p_focus);
    float rim = max(abs(seam - 0.095) - 0.03, r - 0.44);
    float d = max(min(focus, rim), (0.045 - seam) * 2.5);
    float a = mix(halo(max(d, 0.0), 0.13 - 0.07 * p_focus), fillw(d, 0.25), flatStyle);
    return vec4(mix(c0, c1, (0.50 + 0.24 * lamp) * (1.0 - smoothstep(-0.24, 0.05, focus))), a);
  }`,
});
