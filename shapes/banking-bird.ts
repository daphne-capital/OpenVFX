import { defineShape } from '../core/index.ts';

// A bird seen slightly from below. A bent leading edge and a scalloped
// trailing edge meet at the wrist, then taper out to the flight feathers.
export const bankingBird = defineShape({
  name: 'banking-bird',
  about: 'Swept wings roll to show their pale lining above a short, fanned tail.',
  params: { beat: 0, bank: 0, gleam: 0, silver: 1 },
  glsl: `vec4 shape(vec2 uv) {
    float side = sign(uv.x);
    float span = 0.91 - 0.14 * p_bank * (0.65 + side);
    float s = abs(uv.x) / span;
    float arch = 4.0 * s * (1.0 - s);
    float bend = 0.24 * arch + (0.11 + 0.36 * p_beat) * s - 0.03;
    float fan = smoothstep(0.40, 0.65, s) * (1.0 - smoothstep(0.84, 1.0, s));
    float vane = 0.026 * fan * sin(41.0 * s);
    float chord = (0.14 + 0.052 * arch + 0.065 * p_bank) * (1.0 - smoothstep(0.42, 1.0, s));
    float h = uv.y - bend;
    float wing = max(s - 1.0, max(h - chord, -h - chord + vane));
    float body = length(vec2(uv.x, (uv.y + 0.05) * 0.44)) - 0.107;
    float tail = max(abs(uv.x) - 0.046 + uv.y * 0.23, max(uv.y + 0.16, -uv.y - 0.39 + 0.38 * abs(uv.x)));
    float d = min(wing, min(body, tail));
    float panel = smoothstep(-0.045, 0.035, h - 0.035 + 0.055 * arch);
    vec3 plumage = mix(c1, c0, panel * (1.0 - smoothstep(0.58, 0.8, s)));
    plumage = mix(plumage, c2, p_gleam * (1.0 - smoothstep(0.65, 0.96, s)));
    if (min(body, tail) < wing) plumage = mix(c1, c0, smoothstep(-0.27, 0.09, uv.y));
    float value = (plumage.r + plumage.g + plumage.b) / 3.0;
    float shade = mix(0.49, 1.0, max(panel * 0.65, p_gleam));
    vec3 feathers = mix(plumage, vec3(value * shade), p_silver);
    return vec4(inked(feathers, d), fillw(d, 0.18));
  }`,
});
