import { defineShape } from '../core/define.ts';

// Large curved bands stay legible even when a snowball covers only a few art pixels.
export const rolledSnow = defineShape({
  name: 'rolled-snow',
  about: 'Packed snow with a crescent of shade, coat buttons or a smiling pebble face.',
  params: { face: 0, turn: 0 },
  glsl: `vec4 shape(vec2 uv) {
  float d = length(uv) - 0.86;
  float lit = length(uv + vec2(0.16, -0.16));
  vec3 snow = mix(c0, c1, smoothstep(0.68, 0.72 + EDGE * 0.20, lit));
  snow = mix(snow, c2, smoothstep(0.88, 0.92 + EDGE * 0.09, lit));
  vec2 q = uv - vec2(p_turn, 0.0);
  float stones;
  if (p_face > 0.5) {
    vec2 eye = vec2(abs(q.x) - 0.275, q.y - 0.065);
    stones = length(eye * vec2(1.0, 0.77)) - max(0.083, PIXEL * 0.63);
    vec2 smile = vec2(abs(q.x), q.y + 0.36);
    float beads = min(length(smile), min(length(smile - vec2(0.16, 0.035)), length(smile - vec2(0.29, 0.115))));
    stones = min(stones, beads - max(0.047, PIXEL * 0.40));
  } else {
    stones = min(length(q - vec2(0.0, 0.28)), min(length(q), length(q + vec2(0.0, 0.28)))) - 0.08;
  }
  float shade = smoothstep(0.28, 0.53, c0.r * 0.3 + c0.g * 0.6 + c0.b * 0.1);
  snow = mix(snow, mix(c1, c2 * 0.17, shade), fillw(stones, 0.1));
  return vec4(inked(snow, d), fillw(d, 0.32));
}`,
});

export const woolCap = defineShape({
  name: 'snowman-wool-cap',
  about: 'A ribbed cuff and striped stocking cap with a snowy pompom.',
  params: {},
  glsl: `vec4 shape(vec2 uv) {
  float cuff = length(vec2(max(abs(uv.x) - 0.68, 0.0), uv.y + 0.46)) - 0.18;
  float cap = max(length((uv + vec2(0.0, 0.37)) * vec2(1.0, 0.81)) - 0.73, -uv.y - 0.44);
  float bobble = length(uv - vec2(-0.06, 0.64)) - 0.235;
  vec3 dye = mix(c0, c1, fillw(abs(uv.y - 0.06) - 0.085, 0.12));
  dye = mix(dye, mix(c1, c0, 0.23 * cos(uv.x * 41.0) + 0.23), fillw(cuff, 0.16));
  dye = mix(dye, c2, fillw(bobble, 0.22));
  float d = min(cuff, min(bobble, cap));
  return vec4(inked(dye, d), fillw(d, 0.28));
}`,
});

export const snowCowl = defineShape({
  name: 'snowman-cowl',
  about: 'Rolled wool draping lower at the centre of the neck.',
  params: {},
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = uv;
  q.y = q.y * 0.42 - 0.18 * q.x * q.x + 0.04;
  float d = length(vec2(max(abs(q.x) - 0.64, 0.0), q.y)) - 0.195;
  vec3 yarn = mix(c0, c1, smoothstep(0.24, 0.86, abs(q.x - 0.1)));
  yarn = mix(yarn, c2, 0.4 * fillw(abs(q.y - 0.08) - 0.025, 0.06));
  return vec4(inked(yarn, d * 1.6), fillw(d, 0.16));
}`,
});

export const snowTwig = defineShape({
  name: 'snowman-twig',
  about: 'A bent twig with two short forks.',
  params: { side: 1 },
  glsl: `float twigDist(vec2 q, vec2 a, vec2 b) {
  vec2 v = b - a;
  return length(q - a - v * clamp(dot(q - a, v) / dot(v, v), 0.0, 1.0));
}
vec4 shape(vec2 uv) {
  uv.x *= p_side;
  vec2 elbow = vec2(-0.14, -0.12);
  vec2 fork = vec2(0.38, 0.22);
  float d = min(twigDist(uv, vec2(-0.84,-0.32), elbow), twigDist(uv, elbow, fork)) - 0.108;
  d = min(d, twigDist(uv, fork, vec2(0.46, 0.62)) - 0.08);
  d = min(d, twigDist(uv, fork, vec2(0.84, 0.29)) - 0.085);
  return vec4(inked(c0 * 0.54, d * 2.0), fillw(d, 0.14));
}`,
});
