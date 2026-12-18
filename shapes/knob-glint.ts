import { defineShape } from '../core/index.ts';

export const knobMetal = defineShape({
  name: 'knob-metal',
  about: 'Turned metal dial with a milled skirt, a polished bevel and an inset indicator.',
  params: { teeth: 32, bevel: 0.13, pointer: 1.1, angle: 0 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 q = uv / 0.68;
    float r = length(q);
    vec2 n = q / max(r, 0.001);
    float a = atan(q.y, q.x + 0.00001);
    float groove = 0.5 + 0.5 * cos(a * p_teeth + PLAY * 6.283185);
    float rim = 0.985 + 0.015 * groove;
    float d = (r - rim) * 0.68;
    float lightSide = dot(n, vec2(-0.6, 0.8));
    float shine = pow(max(0.0, cos(a - p_angle)), 9.0);
    vec3 skirt = mix(c1 * 0.32, c0, (0.24 + 0.72 * groove) * (0.66 + 0.31 * lightSide));
    float edge = 0.94 - p_bevel;
    float cut = (r - edge) / p_bevel;
    float facet = 0.5 + 0.5 * cos(a * 2.0 + 1.25);
    vec3 chrome = mix(c1, c2, clamp(0.12 + 0.63 * facet + 0.5 * shine, 0.0, 1.0));
    chrome *= 0.66 + 0.34 * smoothstep(0.0, 0.65, cut);
    vec3 metal = mix(skirt, chrome, fillw(r - 0.94, 0.08));
    float fan = abs(dot(n, vec2(0.68, 0.733)));
    float brush = 0.047 * sin(94.0 * r) * smoothstep(0.3, 1.0, SIZE.x) * (1.0 - smoothstep(0.005, 0.04, PIXEL));
    float polish = smoothstep(0.0, 0.28, r);
    vec3 face = mix(c1, c0, 0.44 + 0.2 * lightSide * r);
    face *= 0.86 + brush + polish * (0.18 * fan - 0.37 * pow(1.0 - fan, 3.0));
    face = mix(face, c2, (0.55 * pow(fan, 10.0) + 0.23 * shine) * polish);
    face *= 1.0 - 0.17 * stroke(r - edge + 0.068, 0.018);
    metal = mix(metal, face, fillw(r - edge, 0.06));
    metal = mix(metal, c1 * 0.32, stroke(r - edge, 0.025));
    vec2 dir = vec2(cos(p_pointer), sin(p_pointer));
    float mark = length(q - dir * clamp(dot(q, dir), 0.29, edge - 0.12));
    metal = mix(metal, c1 * 0.24, fillw(mark - 0.079, 0.08));
    metal = mix(metal, c2, fillw(mark - 0.042, 0.05));
    return vec4(inked(metal, d), fillw(d, 0.12));
  }`,
});

export const knobSweep = defineShape({
  name: 'knob-sweep',
  about: 'A tapered specular crescent with a finer reflection on the opposite lip.',
  params: { angle: 0, span: 1.4, radius: 0.6, width: 0.05 },
  glsl: `vec4 shape(vec2 uv) {
    float r = length(uv);
    vec2 head = vec2(cos(p_angle), sin(p_angle));
    vec2 t = vec2(dot(uv, head), dot(uv, vec2(-head.y, head.x)));
    float a = atan(t.y, t.x + 0.00001);
    float f = clamp((a + 0.12) / p_span, 0.0, 1.0);
    float w = p_width * (1.0 - f * f);
    float d = max(abs(r - p_radius) - w * 0.5, max(-a - 0.12, a - p_span + 0.12) * p_radius);
    float reflection = max(abs(r - p_radius + 0.045) - p_width * 0.22, t.x + p_radius * 0.89);
    vec3 color = mix(c2, c0, smoothstep(0.0, 0.44, f));
    color = mix(color, c1, smoothstep(0.44, 1.0, f));
    return vec4(reflection < d ? c0 : color, fillw(min(d, reflection), p_width));
  }`,
});

export const knobSpark = defineShape({
  name: 'knob-spark',
  about: 'Pinpoint reflection with curved rays and a soft pool of light at their junction.',
  params: { angle: 0, radius: 0.6, reach: 0.24, haze: 0.5 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 v = uv - vec2(cos(p_angle), sin(p_angle)) * p_radius;
    vec2 q = abs(vec2(v.x + 0.24 * v.y, v.y - 0.24 * v.x)) * vec2(1.23, 1.0);
    float d = q.x + q.y + 6.0 * q.x * q.y / p_reach - p_reach;
    float hot = fillw(d, 0.12);
    float haloLight = halo(length(v), p_reach * 1.28) * p_haze;
    vec3 color = mix(c0, c1, hot);
    color = mix(color, c2, fillw(d + 0.32 * p_reach, 0.06));
    return vec4(color, max(hot, haloLight));
  }`,
});
