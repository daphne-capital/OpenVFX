import { defineShape } from '../core/define.ts';

// A billow turns inside out: the centre rotates further than the ragged outside.
export const frostFold = defineShape({
  name: 'frost-fold',
  about: 'A tumbling fold of mist with a curled hollow and a finely scalloped edge.',
  params: { turn: 0, phase: 0, fray: 0 },
  glsl: `vec4 shape(vec2 uv) {
    float r = length(uv);
    float twist = p_turn * (1.0 - smoothstep(0.05, 0.96, r));
    vec2 q = rot2(twist + p_phase) * uv;
    vec2 offset = vec2(p_phase, 0.17 * p_turn);
    float grain = fbm(q * 4.8 + offset);
    float swell = vnoise(q * 2.8 - offset);
    float fold = length(q - vec2(0.25, -0.12)) - 0.32;
    float d = r - 0.64 + (swell - 0.5) * 0.32 + (grain - 0.5) * (0.29 + 0.22 * p_fray);
    float curl = smoothstep(-0.12, 0.14, fold + 0.12 * (grain - 0.5));
    float depth = 0.64 + 0.27 * uv.y + 0.5 * (grain - 0.5) + 0.26 * (swell - 0.5) + 0.24 * (curl - 0.5);
    if (EDGE < 0.2) depth = floor(depth * 4.0 + 0.5) * 0.25;
    vec3 fog = mix(c2, c1, smoothstep(0.21, 0.63, depth));
    fog = mix(fog, c0, smoothstep(0.49, 0.79, depth));
    float coverage = fill(d);
    if (EDGE > 0.2) coverage *= (1.0 - smoothstep(-0.46, 0.22, d)) * (0.74 + 0.26 * grain);
    return vec4(inked(fog, d * 2.0), coverage);
  }`,
});

export const coldRim = defineShape({
  name: 'cold-rim',
  about: 'Side view of a frosted lip with a rounded bead and a recessed underside.',
  params: {},
  glsl: `vec4 shape(vec2 uv) {
    vec2 q = vec2(uv.x, uv.y * 0.22);
    vec2 cap = abs(q - vec2(-0.025, 0.065)) - vec2(0.87, 0.018);
    float d = length(max(cap, vec2(0.0))) + min(max(cap.x, cap.y), 0.0) - 0.055;
    float skirt = max(abs(q.x + 0.09) - 0.83, abs(q.y + 0.052) - 0.075);
    d = min(d, skirt);
    vec3 ledge = mix(c2, c1, smoothstep(-0.01, 0.07, q.y));
    ledge = mix(ledge, c0, smoothstep(0.075, 0.11, q.y));
    return vec4(inked(ledge, d * 4.0), fillw(d, 0.10));
  }`,
});
