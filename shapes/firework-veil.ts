import { defineShape } from '../core/index.ts';

// A bank seen in silhouette. The corona catches only on the upper folds facing the shell.
export const fireworkVeil = defineShape({
  name: 'firework-veil',
  about: 'A low rolling bank of smoke with a briefly backlit scalloped rim.',
  params: { height: 0.3, billow: 0.1, light: 1, cover: 1 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 q = uv * vec2(1.0, 1.35);
    float x = q.x + 0.09 * U;
    float curl = vnoise(vec2(8.0*x + PLAY*10.0, 3.0*q.y - U));
    float detail = vnoise(vec2(25.0*x, 16.0*q.y - U*1.5 + PLAY*9.0));
    float edge = p_billow * (1.45*curl + 0.45*detail + 0.38*cos(16.0*x + PLAY*6.0) - 1.0);
    float end = abs(q.x) / (0.92 * max(0.001, p_cover));
    float across = sqrt(max(0.0, 1.0 - end * end));
    float depth = max(0.08, p_height + edge + 0.09*q.x) * across * p_cover;
    float d = abs(q.y + 0.51 - 0.12*depth + 0.04*(detail-0.5)) - 0.88*depth;
    d = max(d, abs(q.x) - 0.92*p_cover);
    float crest = smoothstep(-0.29, 0.0, q.y + 0.51 - depth);
    float lit = p_light * (0.13 + 0.87*crest) * (0.52 + 0.48*curl);
    vec3 ridge = mix(c1, c2, crest*(0.6 + 0.4*detail));
    return vec4(inked(mix(c0, ridge, lit), d), fillw(d, 0.16));
  }`,
});
