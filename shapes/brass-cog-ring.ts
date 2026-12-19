import { defineShape } from '../core/define.ts';

// Fold the face into tooth sectors. Flat tips and straight flanks keep the
// gear legible even when there are only a few pixels between adjacent teeth.
export const brassPinion = defineShape({
  name: 'brass-pinion',
  about: 'A bevelled pinion with a raised collar and an open axle hole.',
  params: { teeth: 8, key: 0 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 faceUV = uv * 1.22;
  float r = length(faceUV);
  float a = atan(faceUV.y, faceUV.x + 0.00001);
  float pitch = 6.2831853 / p_teeth;
  float local = mod(a + 0.5 * pitch, pitch) - 0.5 * pitch;
  vec2 q = r * vec2(cos(local), abs(sin(local)));
  float tooth = max(q.x - 0.91, q.y + 0.07 * (q.x - 0.68) - 1.32 / p_teeth);
  float d = max(0.255 - r, min(r - 0.672, tooth));
  float sheen = 0.5 + 0.5 * cos(a * 2.0 + p_key);
  float collar = smoothstep(0.35, 0.39, r) - smoothstep(0.46, 0.5, r);
  float bevel = smoothstep(-0.12, -0.025, d);
  vec3 face = mix(c0, c2, 0.32 * pow(sheen, 4.0));
  face = mix(face, mix(c0, c1, 0.43) * 0.52, collar);
  vec3 lip = mix(c0 * 0.42, c2, smoothstep(-0.25, 0.8, sin(a + 0.5 * p_key)));
  return vec4(inked(mix(face, lip, bevel), d), fillw(d, 0.25));
}`,
});

export const brassRace = defineShape({
  name: 'brass-race',
  about: 'A machined ring whose notched plates lift away in order around the rim.',
  params: { count: 8, width: 0.18, release: 0 },
  glsl: `vec4 shape(vec2 uv) {
  float a = atan(uv.y, uv.x + 0.00001);
  float turn = fract(a / 6.2831853 + 0.5 / p_count) * p_count;
  float side = abs(fract(turn) - 0.5);
  float open = smoothstep(0.0, 1.0, p_release - floor(turn));
  float h = (length(uv) - 0.79) / p_width;
  float d = (abs(h) - 0.5) * p_width;
  float cut = (side - 0.485 + open * 0.56) * 4.96 / p_count;
  d = max(d, cut);
  float groove = smoothstep(0.19, 0.23, abs(h)) - smoothstep(0.29, 0.33, abs(h));
  float key = pow(0.5 + 0.5 * cos(3.0 * a - U * 4.0), 5.0);
  vec3 metal = mix(c0, c2, 0.54 * key + 0.26 * smoothstep(0.30, 0.48, h));
  metal = mix(metal, mix(c0, c1, 0.45) * 0.59, 0.71 * groove + 0.14 * (1.0 - key));
  return vec4(inked(metal, d * 2.7), fillw(d, 0.13) * (1.0 - step(0.99, open)));
}`,
});
