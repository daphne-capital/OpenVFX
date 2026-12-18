import { defineShape } from '../core/define.ts';

export const greaseFilm = defineShape({
  name: 'grease-film',
  about: 'An uneven film of molten fat with a rolled lip and broken streaks of reflected light.',
  params: { phase: 0, ripple: 0.06 },
  glsl: `vec4 shape(vec2 uv) {
    float t = p_phase + T * 5.0;
    vec2 q = uv;
    q.y += 0.07 * sin(5.0 * q.x + t) + 0.035 * sin(12.0 * q.x - t);
    float wave = sin(8.0 * q.x + 2.0 * q.y + t) * cos(5.0 * q.y - t);
    float d = length(q) - 0.82 + p_ripple * wave;
    float lip = length(q - vec2(0.0, 0.12)) - 0.76 + p_ripple * wave;
    float shine = stroke(lip + 0.1, 0.064) * smoothstep(0.08, 0.5, q.y - 0.33 * q.x);
    float streak = stroke(lip + 0.29, 0.048) * smoothstep(0.18, 0.43, -q.y + 0.17 * q.x);
    vec3 oil = mix(c0, c1, 0.19 + 0.13 * wave + 0.58 * smoothstep(-0.08, 0.02, lip));
    oil = mix(oil, c2, max(shine, streak));
    return vec4(inked(oil, d), fill(d));
  }`,
});

export const fatBubble = defineShape({
  name: 'fat-bubble',
  about: 'A glossy bubble with a heavy meniscus, a curved reflection and a pinpoint of light.',
  params: { tilt: 0 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 q = vec2(uv.x + p_tilt * uv.y, uv.y);
    float r = length(q);
    float d = r - 0.84;
    float edge = smoothstep(0.6, 0.8, r);
    vec3 shell = mix(c0, c1, 0.13 + 0.58 * edge + 0.22 * (0.5 - 0.5 * q.y));
    float crescent = stroke(r - 0.56, 0.14) * smoothstep(0.29, 0.48, dot(q, vec2(-0.69, 0.72)));
    float bead = fillw(length(q - vec2(0.19, 0.54)) - 0.082, 0.1);
    float base = stroke(r - 0.68, 0.073) * smoothstep(0.44, 0.62, -q.y);
    shell = mix(shell, c2, max(max(crescent, bead), base * 0.71));
    return vec4(inked(shell, d), fill(d));
  }`,
});
