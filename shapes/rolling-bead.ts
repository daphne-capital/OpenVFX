import { defineShape } from '../core/index.ts';

// The bore turns with the bead, while the softbox and the light focused on the floor stay put.
export const rollingBead = defineShape({
  name: 'rolling-bead',
  about: 'A drilled glass sphere with a turning bore, a pool of transmitted light and a curved reflection.',
  params: { turn: 0, bore: 0.2, shine: 1, layer: 0, glass: 0.25 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = uv * 1.14;
  float r = length(q);
  float d = (r - 1.0) / 1.14;
  if (p_layer > 1.5) {
    vec2 a = rot2(-0.58) * (q - vec2(-0.36, 0.51));
    float spot = length(a * vec2(0.64, 1.3)) - 0.155 * p_shine;
    float pin = length(q - vec2(-0.64, 0.16)) - 0.072 * p_shine;
    float arc = max(abs(r - 0.84) - 0.036 * p_shine, abs(q.x + 0.28) - 0.29);
    arc = max(arc, 0.57 - q.y);
    return vec4(c0, fillw(min(spot, min(pin, arc)), 0.085));
  }
  float z = sqrt(max(0.0, 1.0 - r*r));
  float sky = smoothstep(-0.38, 0.18, 0.8*q.y - 0.55*q.x + 0.08*z);
  vec3 body = mix(c1 * 0.90, c0, 0.12 + 0.85 * sky);
  float lens = length((q - vec2(0.24, -0.48)) * vec2(0.86, 1.16));
  float focus = (1.0 - smoothstep(0.1, 0.63, lens)) * smoothstep(0.04, 0.4, z);
  body = mix(body, c2, focus);
  body = mix(body, c1 * 0.48, smoothstep(0.76, 0.96, r));
  body = mix(body, c2, stroke(r - 0.92, 0.05) * (0.44 + 0.5 * p_glass));
  vec2 local = rot2(p_turn) * q;
  vec2 hole = (local - vec2(0.43, 0.0)) * vec2(1.13, 1.0);
  float lip = length(hole) - p_bore;
  body = mix(body, c1 * 0.55, fillw(lip - 0.078, 0.16));
  body = mix(body, c2, fillw(lip - 0.058, 0.12));
  body = mix(body, mix(c1 * 0.21, c0 * 0.56, smoothstep(-p_bore, p_bore, hole.x)), fillw(lip, 0.14));
  float window = smoothstep(0.08, 0.46, z) * (1.0 - focus) * smoothstep(0.0, 0.12, lip);
  return vec4(inked(body, d), fillw(d, 0.3) * (1.0 - p_glass * window * 0.46));
}`,
});
