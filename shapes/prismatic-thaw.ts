import { defineShape } from '../core/define.ts';

export const thawFilm = defineShape({
  name: 'thaw-film',
  about: 'Snow crystals and diffracted light above the scalloped edge of a melting film.',
  params: { crystals: 2.55, streaks: 2.2, band: 0.56, slant: 0.53, boot: 0, phase: 0, front: 1.22, drift: 0, layer: 0, prism: 0 },
  glsl: `vec4 shape(vec2 uv) {
  float grain = vnoise(uv * 9.0 + p_phase) - 0.5;
  float ridge = vnoise(uv * vec2(5.0, 2.0) - p_phase) - 0.5;
  float ice = length(uv) - 0.83 + 0.14 * ridge + 0.08 * grain;
  // Split the sole at the arch and cut chevrons into the tread.
  vec2 sole = vec2(uv.x + uv.y * 0.1, uv.y);
  float toe = length(vec2((sole.x - 0.015) * (1.63 - 0.34 * sole.y), sole.y - 0.31)) - 0.57;
  float heel = length(max(abs(sole + vec2(0.03, 0.59)) - vec2(0.1, 0.09), 0.0)) - 0.18;
  float tread = abs(fract((sole.y + abs(sole.x) * 0.5) * 6.2) - 0.5);
  float printD = min(toe, heel) + grain * 0.045;
  printD = max(printD, min((0.10 - tread) * 0.16, -printD - 0.07));
  float line = uv.y - p_front + ridge * 0.45 + grain * 0.19;
  float d = max(mix(ice, printD, p_boot), line);
  if (p_layer < 0.5) {
    float shard = abs(fract(dot(uv, vec2(3.0, 5.0)) + ridge) - 0.5);
    vec3 body = mix(c0, c1, clamp(0.27 + grain * 0.55 + shard + ridge, 0.0, 1.0));
    body = mix(body, c2, 0.7 * smoothstep(-0.075, -0.02, d));
    return vec4(inked(body, d * 2.5), fillw(d, 0.14));
  }
  if (p_layer < 1.5) {
    float along = uv.x + p_slant * uv.y;
    float crossBand = uv.y - p_slant * uv.x + 0.075 * ridge + p_drift;
    float band = fract(crossBand * p_streaks + p_phase) - 0.5;
    float taper = smoothstep(0.08, 0.95, abs(along + 0.28 * sin(8.0 * crossBand + p_phase)));
    float wide = p_band * (0.53 + 0.09 * sin(4.2 * along + p_phase + crossBand * 4.0)) * (1.0 - 0.88 * taper);
    float edge = max(d + 0.02, (abs(band) - wide) / p_streaks);
    float t = clamp(0.5 + 0.5 * band / wide, 0.0, 1.0);
    vec3 light = mix(mix(c0, c1, min(t * 2.0, 1.0)), c2, max(2.0 * t - 1.0, 0.0));
    if (p_prism > 0.5) {
      // Rotate the coldest role around the neutral axis to disperse it into a spectrum.
      vec3 cold = c0.b > c2.b ? c0 : c2;
      vec3 axis = normalize(vec3(1.0));
      vec3 neutral = axis * dot(cold, axis);
      float angle = 3.48 - t * 5.9;
      light = clamp(neutral + 1.25 * ((cold - neutral) * cos(angle) + cross(axis, cold) * sin(angle)), 0.0, 1.0);
    }
    return vec4(light, fillw(edge, 0.11));
  }
  // Fold each crystal into a single arm with paired side branches.
  vec2 grid = uv * p_crystals + vec2(p_phase, 0.35);
  float cell = hash21(floor(grid));
  vec2 q = fract(grid) - 0.5 + vec2(cell - 0.5, sin(cell * 13.0)) * 0.14;
  float a = mod(atan(q.y, q.x + 0.0001) + cell * 3.0, 1.047198) - 0.523599;
  vec2 arm = length(q) * vec2(cos(a), abs(sin(a)));
  float end = (0.25 + 0.14 * cell) * (1.0 - smoothstep(-0.23, 0.0, line));
  float spine = max(arm.y - 0.043, arm.x - end);
  float fork = max(abs(arm.y - arm.x + end * 0.48) - 0.039, arm.x - end * 0.82);
  float flake = max(min(spine, fork) / p_crystals, d + 0.012);
  float rim = max(abs(line + 0.025) - 0.018, d);
  return vec4(mix(c0, c1, smoothstep(0.2, 0.4, length(q)) * 0.45), fillw(min(rim, flake), 0.055));
}`,
});
