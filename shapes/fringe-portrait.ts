import { defineShape } from '../core/define.ts';

/** Optional portrait under the fringe. The eyelids follow the passing gust. */
export const fringePortrait = defineShape({
  name: 'fringe-portrait',
  about: 'A rounded hairline framing a face with blinking eyes and a small smile.',
  params: { blink: 0, glance: 0 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 q = vec2(abs(uv.x), uv.y);
    float cap = length((q - vec2(0.0, 0.14)) * vec2(1.03, 1.0)) - 0.76;
    float temple = length((q - vec2(0.60, 0.02)) * vec2(1.0, 0.36)) - 0.134;
    float jaw = length(vec2(q.x * (1.07 + 0.26 * max(0.0,-q.y)), (q.y + 0.084) * 0.98)) - 0.70;
    float ear = length((q - vec2(0.61, -0.18)) * vec2(1.0, 0.76)) - 0.117;
    float outer = min(min(jaw, ear), min(cap, temple));
    vec3 hair = mix(c1, c2, 0.24 * (1.0 - smoothstep(0.18, 0.72, q.y)));
    vec3 skin = mix(c0, c2, 0.12 + 0.28 * smoothstep(0.32, 0.64, q.x - 0.19*q.y));
    float brightness = skin.r * 0.21 + skin.g * 0.72 + skin.b * 0.07;
    float contrast = 1.0 - smoothstep(0.16, 0.48, brightness);
    vec3 pen = mix(c1 * 0.28, mix(c2, c1, 0.32) * 1.55, contrast);
    vec3 rgb = mix(hair, mix(c2,c0,0.5), fillw(ear, 0.12));
    rgb = mix(rgb, skin, fillw(jaw, 0.22));
    vec2 eye = q - vec2(0.285, -0.193);
    float lid = 0.052 - 2.6 * eye.x * eye.x + 0.10 * eye.x - p_blink * 0.09;
    float line = max(abs(eye.y - lid) - 0.023, abs(eye.x) - 0.15);
    vec2 pupil = vec2(uv.x - sign(uv.x)*0.285 - p_glance, eye.y + 0.02);
    float iris = max(length(pupil * vec2(1.0, 0.61)) - 0.079, eye.y - lid);
    float gleam = length(pupil - vec2(-0.021,0.032)) - 0.023;
    vec3 eyeColor = mix(pen, c1, 0.74 * smoothstep(0.04, 0.14, -pupil.y));
    eyeColor = mix(eyeColor, c0, fillw(gleam, 0.03));
    rgb = mix(rgb, eyeColor, fillw(max(iris, -eye.y - 0.16 + p_blink * 0.15), 0.09));
    float brow = max(abs(eye.y - 0.218 + 1.65*eye.x*eye.x + 0.06*eye.x) - 0.014, abs(eye.x) - 0.122);
    float smile = max(abs(q.y + 0.518 - 1.48*q.x*q.x) - 0.014, q.x - 0.112);
    rgb = mix(rgb, pen, fillw(min(smile, min(line, brow)), 0.045));
    float blush = length((q - vec2(0.399,-0.358)) * vec2(0.48,1.0)) - 0.044;
    rgb = mix(rgb, c2, 0.64 * fillw(blush,0.08));
    return vec4(inked(rgb, outer * 1.6), fillw(outer, 0.23));
  }`,
});
