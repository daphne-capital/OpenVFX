import { defineShape } from '../core/define.ts';

export const puppetLamp = defineShape({
  name: 'puppet-lamp',
  about: 'A round pool of projector light, with a bright inner lip and a narrow coloured edge.',
  params: { rim: 0.045 },
  glsl: `vec4 shape(vec2 uv) {
    float r = length(uv);
    float d = r - 0.86;
    float beam = length(uv - vec2(0.19, 0.065));
    vec3 col = mix(c0, c2, 1.0 - smoothstep(0.17, 0.59, beam));
    col = mix(col, c1, smoothstep(0.51, 0.85, r));
    col = mix(col, c0, fillw(abs(d + p_rim) - 0.012, 0.035));
    return vec4(inked(col, d), fillw(d, 0.3));
  }`,
});

export const handJaws = defineShape({
  name: 'hand-jaws',
  about: 'A projected wrist, palm, two folded fingers and a long index finger snapping onto the thumb.',
  params: { gape: 0.9, ear: 0.55, fang: 0.09, rim: 0.02 },
  glsl: `float joint(vec2 p, vec2 a, vec2 b, float ra, float rb) {
    vec2 axis = b - a;
    float t = clamp(dot(p - a, axis) / dot(axis, axis), 0.0, 1.0);
    return length(p - a - axis * t) - mix(ra, rb, t);
  }
  vec2 hinge(vec2 p, float a) {
    float c = cos(a), s = sin(a);
    return vec2(c*p.x + s*p.y, c*p.y - s*p.x);
  }
  vec4 shape(vec2 uv) {
    vec2 pivot = uv + vec2(0.12, 0.0);
    vec2 top = hinge(pivot, p_gape * 0.39);
    vec2 low = hinge(pivot, -p_gape * 0.61);
    low.y -= (0.078 - 0.03 * smoothstep(0.2, 0.55, low.x)) * (1.0 - smoothstep(0.0, 0.29, p_gape));
    float palm = joint(uv, vec2(-0.98,-0.61), vec2(-0.32,-0.025), 0.235, 0.202);
    palm = min(palm, joint(uv, vec2(-0.38,-0.06), vec2(-0.19,0.11), 0.24, 0.236));
    float ear = joint(uv, vec2(-0.36,0.16), vec2(-0.49,p_ear-0.1), 0.109, 0.068);
    ear = min(ear, joint(uv, vec2(-0.21,0.23), vec2(-0.225,p_ear), 0.104, 0.059));
    float upper = joint(top, vec2(-0.03,0.164), vec2(0.255,0.15), 0.181, 0.134);
    upper = min(upper, joint(top, vec2(0.224,0.137), vec2(0.545,0.075), 0.122, 0.086));
    float thumb = joint(low, vec2(-0.047,-0.082), vec2(0.25,-0.114), 0.144, 0.089);
    thumb = min(thumb, joint(low, vec2(0.234,-0.115), vec2(0.535,-0.07), 0.093, 0.077));
    float tooth = max(abs(top.x - 0.48) * 1.8 - top.y - p_fang, top.y - 0.05);
    tooth = min(tooth, max(abs(top.x - 0.327) * 1.65 - top.y - p_fang * 0.68, top.y - 0.045));
    tooth = min(tooth, max(abs(low.x - 0.405) * 1.7 + low.y - p_fang * 0.78, -low.y - 0.05));
    float d = min(min(palm,ear), min(min(upper,thumb),tooth));
    vec2 eye = hinge(top - vec2(0.078,0.2), -0.29);
    float slit = length(eye * vec2(0.62, 1.0)) - 0.042;
    d = max(d, -slit);
    d = max(d, length(uv) - 0.857);
    float edge = smoothstep(-p_rim-0.009, -p_rim+0.009, d);
    vec3 shade = mix(c0 * 0.14, c1 * 0.32, smoothstep(-0.46,0.48,uv.y));
    vec3 col = mix(shade, c2, edge * (0.44 + 0.4 * smoothstep(-0.5,0.4,uv.y)));
    return vec4(col, fillw(d,0.095));
  }`,
});
