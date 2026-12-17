import { defineShape } from '../core/define.ts';

export const gritOutlet = defineShape({
  name: 'grit-outlet',
  about: 'A chamfered metal plate with a rolled opening and two slotted bolts.',
  params: { rim: 1, bore: 0.34 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 q = uv * vec2(1.0, 0.48);
    float top = 0.40 * p_rim;
    vec2 side = vec2(abs(q.x) - 0.92, max(q.y - top, -q.y - 0.38));
    float d = max(max(side.x, side.y), (side.x + side.y + 0.09) * 0.707);
    float seam = min(top - q.y, q.y + 0.38);
    float gloss = 1.0 - smoothstep(0.03, 0.17, abs(q.x - q.y * 0.56 + 0.34));
    vec3 steel = mix(c1, c0, 0.28 + 0.32 * (q.y + 0.38) + 0.2 * gloss);
    steel = mix(steel, c1 * 0.42, 1.0 - smoothstep(-0.30, -0.28, q.y));
    steel = mix(steel, c2, fillw(seam - 0.05, 0.05) * (0.62 + 0.35 * gloss));
    steel = mix(steel, c2, gloss * 0.27);
    vec2 bolt = vec2(abs(q.x) - 0.72, q.y + 0.17 - 0.18 * p_rim);
    float r = length(bolt);
    steel = mix(steel, c1 * 0.34, fillw(r - 0.102, 0.08));
    steel = mix(steel, mix(c0, c2, step(0.0, bolt.y)), fillw(length(bolt - vec2(0.0, 0.012)) - 0.076, 0.07));
    steel = mix(steel, c1 * 0.32, fillw(max(r - 0.052, abs(bolt.x - bolt.y) - 0.018), 0.02));
    vec2 hole = vec2(q.x * 0.23 / p_bore, q.y);
    float h = length(hole) - 0.23;
    vec3 rim = mix(c1 * 0.26, c2, smoothstep(-0.14, 0.10, q.y + 0.55 * q.x));
    rim = mix(rim, c0, fillw(h - 0.037, 0.04));
    rim = mix(rim, c1 * 0.28, fillw(h, 0.04));
    rim = mix(rim, c1 * 0.075, fillw(length(hole + vec2(0.0, 0.046)) - 0.179, 0.04));
    steel = mix(steel, rim, fillw(h - 0.074, 0.05) * smoothstep(0.0, 0.56, p_rim));
    return vec4(inked(steel, d), fillw(d, 0.09));
  }`,
});
