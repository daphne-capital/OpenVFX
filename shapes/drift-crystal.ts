import { defineShape } from '../core/define.ts';

/** Fold a sector around one arm; the fork on either side repeats on all six arms. */
export const driftCrystal = defineShape({
  name: 'drift-crystal',
  about: 'A six-armed frost crystal with forked tips and a cut hexagonal heart.',
  params: { fork: 0.28 },
  glsl: `vec4 shape(vec2 uv) {
    float a = abs(mod(atan(uv.y, uv.x + 0.00001) + 0.523599, 1.047198) - 0.523599);
    vec2 p = 1.32 * length(uv) * vec2(cos(a), sin(a));
    float shaft = max(p.y - (0.15 - 0.098 * p.x), p.x + 0.7 * p.y - 0.96);
    vec2 b = p - vec2(0.45, 0.0);
    vec2 dir = vec2(0.60, 0.80);
    float tine = length(b - dir * clamp(dot(b, dir), 0.0, p_fork)) - 0.084;
    float hub = p.x - 0.265;
    float d = min(hub, min(shaft, tine));
    vec3 branch = mix(c1, c0, smoothstep(0.22, 0.78, p.x));
    vec3 gem = mix(c2, c0, step(0.13, p.x));
    return vec4(inked(mix(branch, gem, fillw(hub, 0.2)), d), fillw(d, 0.14));
  }`,
});
