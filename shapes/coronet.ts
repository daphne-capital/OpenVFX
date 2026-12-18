import { defineShape } from '../core/index.ts';

export const coronet = defineShape({
  name: 'coronet',
  about: 'Three beaded points, a curved gold band and three faceted stones under a passing reflection.',
  params: { peak: 0.57, stone: 0.15, sweep: 0 },
  glsl: `float coronetEdge(vec2 q, vec2 a, vec2 b) {
    vec2 e = b - a;
    return length(q - a - e * clamp(dot(q - a, e) / dot(e, e), 0.0, 1.0));
  }
  vec4 shape(vec2 uv) {
    vec2 q = vec2(abs(uv.x), uv.y);
    vec2 tip = vec2(0.0, p_peak);
    vec2 notch = vec2(0.365, -0.008);
    vec2 outer = vec2(0.805, 0.34);
    vec2 foot = vec2(0.625, -0.49);
    float band = q.y - 0.16 * q.x * q.x;
    float roof = q.x < notch.x ? mix(tip.y, notch.y, q.x / notch.x)
                              : mix(notch.y, outer.y, (q.x - notch.x) / (outer.x - notch.x));
    float wall = mix(foot.x, outer.x, (q.y - foot.y) / (outer.y - foot.y));
    float d = min(coronetEdge(q, tip, notch), coronetEdge(q, notch, outer));
    d = min(d, min(coronetEdge(q, outer, foot), abs(band + 0.553)));
    if (q.y < roof && q.x < wall && band > -0.553) d = -d;
    float beads = min(length(q - tip) - 0.091, length(q - outer) - 0.079);
    d = min(d, beads);
    float rim = abs(band + 0.454) - 0.086;
    d = min(d, max(rim, q.x - 0.664));
    float fold = smoothstep(-0.018, 0.018, q.x - 0.365 + q.y * 0.26);
    vec3 metal = c0 * (0.78 + 0.22 * fold + 0.16 * uv.x);
    metal = mix(metal, mix(c0, c1, 0.58), 0.72 * fold);
    metal = mix(metal, c0 * 0.54, fillw(abs(band + 0.34) - 0.023, 0.12));
    metal = mix(metal, mix(c0, c2, 0.66), fillw(rim, 0.22));
    float edge = max(fillw(abs(d + 0.047) - 0.015, 0.1), fillw(abs(band + 0.406) - 0.013, 0.1));
    float gleam = 1.0 - smoothstep(0.0, 0.23, abs(uv.x - uv.y * 0.37 - p_sweep));
    metal = mix(metal, c1, 0.45 * edge + 0.48 * gleam);
    vec2 gem = vec2(uv.x, q.y + 0.115);
    float cut = abs(gem.x) + abs(gem.y) * 0.76 - p_stone;
    vec2 stud = vec2(q.x - 0.463, band + 0.186);
    float jewel = min(cut * 0.78, length(stud) - 0.47 * p_stone);
    metal = mix(metal, c0 * 0.43, fillw(jewel - 0.035, 0.14));
    vec3 stone = mix(c2 * 0.7, c2, step(0.0, gem.y - gem.x * 0.32));
    stone = mix(stone, c1, 0.54 * fillw(abs(gem.x + 0.034) + abs(gem.y - p_stone * 0.5) - 0.04, 0.08));
    metal = mix(metal, stone, fillw(jewel, 0.16));
    return vec4(inked(metal, d), fillw(d, 0.38));
  }`,
});
