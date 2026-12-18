import { defineShape } from '../core/index.ts';

export const swarmMoth = defineShape({
  name: 'swarm-moth',
  about: 'Two insects flying in loose formation with independently beating wings and banded abdomens.',
  params: { fold: 1, follow: 1, drift: 0 },
  glsl: `vec4 moth(vec2 point, float beat) {
    vec2 a = vec2(point.x, abs(point.y));
    vec2 w = vec2(a.x, a.y / beat);
    vec2 fore = w - vec2(0.12, 0.44);
    vec2 hind = w - vec2(-0.32, 0.33);
    float front = length(vec2((fore.x - 0.38*fore.y)*1.55, fore.y)) - 0.43;
    float back = length(vec2((hind.x + 0.42*hind.y)*1.42, hind.y)) - 0.30;
    float wing = min(front, back)*beat;
    float abdomen = length(vec2((a.x + 0.15)*0.38, a.y)) - 0.20;
    float head = length(a - vec2(0.38, 0.0)) - 0.20;
    float body = min(abdomen, head);
    float edge = min(wing, body);
    vec3 paint = mix(c0, c2, fillw(front + 0.32, 0.12));
    vec3 shell = mix(c1, c2, fillw(abs(a.x + 0.28) - 0.065, 0.12));
    paint = mix(paint, shell, fillw(body, 0.23));
    return vec4(inked(paint, edge), fillw(edge, 0.4));
  }
  vec4 shape(vec2 uv) {
    vec2 offset = vec2(0.32 + p_drift, 0.4 - 0.25*p_drift);
    vec4 lead = moth((uv - offset) / 0.46, p_fold);
    vec4 follower = moth(rot2(-0.38) * (uv + offset) / 0.36, p_follow);
    return mix(lead, follower, step(lead.a, follower.a));
  }`,
});
