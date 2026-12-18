import { defineShape } from '../core/index.ts';

// The toe is semicircular. The two heels curve back in before flaring into short calks.
export const scoreShoe = defineShape({
  name: 'score-shoe',
  about: 'A bevelled horseshoe with punched nail holes and a travelling reflection.',
  params: { band: 0.155, shine: 0.5, aura: 0 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 q = vec2(abs(uv.x), uv.y + 0.04);
    float h = max(q.y, 0.0);
    float rail = length(vec2(q.x, min(q.y, 0.0))) - 0.535 + 0.31*h*h;
    vec2 endBox = vec2(abs(rail) - p_band, q.y - 0.59);
    float body = length(max(endBox + 0.04, 0.0)) + min(max(endBox.x, endBox.y) + 0.04, 0.0) - 0.04;
    vec2 heel = abs(vec2(rail, q.y - 0.59)) - vec2(p_band + 0.035, 0.058);
    float cap = length(max(heel, 0.0)) + min(max(heel.x, heel.y), 0.0) - 0.024;
    float edge = min(body, cap);
    if (p_aura > 0.0) {
      return vec4(c0, halo(max(edge, 0.0), p_aura));
    }
    float along = h - 0.535 * atan(max(-q.y, 0.0), max(q.x, 0.001));
    float notch = abs(clamp(floor((along + 0.49) / 0.27 + 0.5), 0.0, 3.0) * 0.27 - 0.49 - along);
    float cut = length(vec2(rail, notch * 0.86)) - p_band * 0.36;
    float d = max(edge, -cut);
    float face = smoothstep(0.018, 0.06, -edge);
    float toe = smoothstep(-0.29, -0.18, q.y - 0.16 * uv.x);
    vec3 metal = mix(c1, c0, face * toe);
    float rim = 1.0 - smoothstep(0.012, 0.035, abs(edge + 0.045));
    float beam = 1.0 - smoothstep(0.015, 0.14, abs(uv.x - uv.y * 0.44 - p_shine));
    metal = mix(metal, c2, max(rim * 0.86, beam * face));
    return vec4(inked(metal, d), fillw(d, 0.14));
  }`,
});

export const pointBonus = defineShape({
  name: 'shoe-point-bonus',
  about: 'A chunky plus-one emblem with a sloping flag and a small baseline.',
  params: {},
  glsl: `vec4 shape(vec2 uv) {
    vec2 q = abs(uv + vec2(0.41, -0.025));
    float plusMark = max(max(q.x, q.y) - 0.342, min(q.x, q.y) - 0.102);
    vec2 stem = abs(uv - vec2(0.425, 0.0)) - vec2(0.127, 0.576);
    vec2 foot = abs(uv - vec2(0.425, -0.477)) - vec2(0.329, 0.099);
    vec2 v = uv - vec2(0.125, 0.279);
    vec2 flag = vec2(0.294, 0.203);
    float tip = length(v - flag * clamp(dot(v, flag) / dot(flag, flag), 0.0, 1.0)) - 0.104;
    float one = min(tip, min(max(stem.x, stem.y), max(foot.x, foot.y)));
    float d = min(plusMark, one) - 0.035;
    vec3 face = mix(c0, c1, smoothstep(-0.087, -0.052, d));
    return vec4(inked(face, d), fillw(d, 0.18));
  }`,
});
