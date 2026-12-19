import { defineShape } from '../core/define.ts';

export const lintKnot = defineShape({
  name: 'lint-knot',
  about: 'An uneven wad of matted fluff with curled threads caught around the edges.',
  params: { phase: 0, fuzz: 1, turn: 0 },
  glsl: `vec4 shape(vec2 uv) {
  float cs = cos(p_turn), sn = sin(p_turn);
  vec2 q = vec2(cs * uv.x - sn * uv.y, sn * uv.x + cs * uv.y);
  vec2 offset = vec2(p_phase, 2.7);
  float grain = vnoise(q * 12.0 + offset);
  float wad = length(q * vec2(0.97, 1.13)) - 0.47;
  float thread = 2.0;
  float tufts = 2.0;
  for (int i = 0; i < 8; i++) {
    float k = float(i);
    float a = k * 0.785398 + 0.18 * sin(k * 7.6 + p_phase);
    vec2 v = vec2(cos(a), sin(a));
    vec2 b = vec2(dot(q, v), dot(q, vec2(-v.y, v.x)));
    float h = sin(3.8 * k + p_phase);
    float lobe = length(b - vec2(0.408 + h * 0.055, 0.0)) - (0.195 + 0.044 * h);
    tufts = min(tufts, lobe);
    float reach = (0.60 + 0.104 * h) * p_fuzz;
    vec2 loop = b - vec2(reach, 0.072 * h);
    loop.y += loop.x * (0.54 + 0.42 * h);
    float arc = abs(length(loop * vec2(0.71, 1.23)) - 0.124);
    thread = min(thread, arc);
  }
  float d = min(wad, tufts) + (grain - 0.5) * 0.135 * p_fuzz;
  float fibre = vnoise(q * 26.0 + offset * 2.1);
  float coat = 0.56 + uv.y * 0.69 - uv.x * 0.27 + (grain - 0.5) * 0.54 + (fibre - 0.5) * 0.32;
  vec3 wool = mix(c1, c0, smoothstep(0.06, 0.55, coat));
  wool = mix(wool, c2, smoothstep(0.57, 1.04, coat));
  float coverage = fillw(d, 0.42);
  float curls = stroke(thread, 0.043);
  vec3 rgb = mix(mix(c0, c2, 0.45), inked(wool, d), coverage);
  return vec4(rgb, max(coverage, curls));
}`,
});

export const lintTread = defineShape({
  name: 'lint-tread',
  about: 'A cutaway tread with a slim nosing and a recessed stair riser.',
  params: { drop: 0.6, last: 0 },
  glsl: `vec4 shape(vec2 uv) {
  float cap = max(abs(uv.x) - 0.90, abs(uv.y - 0.69) - 0.105);
  float face = max(abs(uv.x - 0.721) - 0.071, abs(uv.y - (0.67 - p_drop)) - p_drop);
  float d = min(cap, mix(face, 2.0, p_last));
  vec3 paint = mix(c1, c0, smoothstep(0.63, 0.74, uv.y));
  paint = mix(paint, c2, smoothstep(0.73, 0.79, uv.y));
  return vec4(inked(paint, d * 1.9), fillw(d, 0.12));
}`,
});
