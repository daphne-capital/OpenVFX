import { defineShape } from '../core/define.ts';

export const sweepFace = defineShape({
  name: 'sweep-face',
  about: 'A round face with a swept fringe, pinched eyes and flushed cheeks.',
  params: { squint: 0.5 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 q = vec2(abs(uv.x), uv.y);
    float ear = length((q - vec2(0.65, -0.09)) * vec2(1.0, 0.8)) - 0.15;
    float chin = length((uv + vec2(0.0, 0.06)) * vec2(1.05, 0.94)) - 0.66;
    float hair = min(length((uv - vec2(0.0, 0.32)) * vec2(0.83, 1.12)) - 0.61,
                     length(uv - vec2(-0.32, 0.56)) - 0.34);
    float d = min(min(ear, chin), hair);
    float fringe = 0.22 + 0.21 * uv.x + 0.09 * sin(7.0 * uv.x + 0.4) - 0.44 * smoothstep(0.47, 0.66, q.x);
    float cap = max(hair, fringe - uv.y);
    vec3 face = mix(c0, c2, smoothstep(-0.7, 0.54, uv.y + 0.17 * uv.x) * 0.8);
    float cheek = length((q - vec2(0.44, -0.2)) * vec2(0.78, 1.3)) - 0.1;
    face = mix(face, c0, fillw(cheek, 0.1));
    vec2 e = q - vec2(0.25, -0.025);
    float eye = length(vec2(max(abs(e.x) - 0.085 * p_squint, 0.0), (e.y - 0.38 * e.x) * (0.5 + p_squint))) - 0.047;
    float mouth = length((uv + vec2(0.0, 0.3)) * vec2(1.4, 1.0)) - 0.095;
    face = mix(face, c1 * 0.35, fillw(min(eye, mouth), 0.08));
    float sweep = abs(length((uv - vec2(-0.37, 0.19)) * vec2(0.87, 1.0)) - 0.53) - 0.034;
    vec3 locks = mix(c1 * 0.46, c1, smoothstep(0.22, 0.88, uv.y));
    locks = mix(locks, c0, fillw(max(sweep, uv.x + 0.12), 0.06));
    return vec4(inked(mix(face, locks, fillw(cap, 0.18)), d), fillw(d, 0.32));
  }`,
});

export const chimneyPot = defineShape({
  name: 'head-curl-chimney',
  about: 'A short brick chimney with a broad lip and a hollow elliptical mouth.',
  params: {},
  glsl: `vec4 shape(vec2 uv) {
    float x = abs(uv.x);
    float wall = max(x - 0.59, abs(uv.y + 0.2) - 0.65);
    float rim = max(x - 0.8, abs(uv.y - 0.48) - 0.2);
    float top = length((uv - vec2(0.0, 0.67)) * vec2(0.24, 1.0)) - 0.192;
    float d = min(wall, min(rim, top));
    vec2 brick = vec2(uv.x * 1.56, (uv.y + 0.85) * 2.68);
    brick.x += 0.5 * mod(floor(brick.y), 2.0);
    vec2 seam = abs(fract(brick) - 0.5);
    float mortar = smoothstep(0.43, 0.48, max(seam.x, seam.y));
    vec3 body = mix(c0, c1, 0.68 * mortar + 0.25 * smoothstep(-0.2, 0.6, uv.x));
    body = mix(body, c1, fillw(rim, 0.12));
    body = mix(body, c2, fillw(top, 0.09));
    body = mix(body, c1 * 0.28, fillw(top + 0.061, 0.06));
    return vec4(inked(body, d), fillw(d, 0.19));
  }`,
});

export const curlTuft = defineShape({
  name: 'chimney-curl-tuft',
  about: 'A folded smoke tuft with a rolling lip and a hollow in its lee.',
  params: { roll: 0 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 p = uv * 1.26 + 0.09 * sin(uv.yx * 5.0 + p_roll);
    float d = min(length(p + vec2(0.31, 0.08)) - 0.47, length(p - vec2(0.27, 0.04)) - 0.5);
    d = min(d, length(p - vec2(-0.04, 0.27)) - 0.49);
    float fold = length(p - vec2(0.02, -0.25)) - 0.54;
    vec3 col = mix(c2, c1, smoothstep(-0.4, 0.48, p.y));
    col = mix(col, c0, 0.66 * smoothstep(-0.11, 0.24, fold));
    float a = mix(fillw(d, 0.48), 1.0 - smoothstep(-0.48, 0.13, d), EDGE);
    return vec4(inked(col, d * 1.6), a);
  }`,
});
