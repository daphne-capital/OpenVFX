import { defineShape } from '../core/index.ts';

// A stack seen slightly from above. All measurements below are in coin radii.
export const mintedStack = defineShape({
  name: 'minted-stack',
  about: 'Reeded coin edges beneath a polished face with a raised diamond stamp.',
  params: { layers: 3, sweep: 0, tilt: 0.42 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = uv * 1.12;
  float stepH = 0.215;
  float top = 0.5 * p_layers * stepH;
  float rim = sqrt(max(0.0, 1.0 - q.x*q.x));
  float edge = length(vec2(q.x, max(0.0, abs(q.y) - top) / p_tilt)) - 1.0;
  vec2 face = vec2(q.x, (q.y - top) / p_tilt);
  float r = length(face);
  float depth = (top - q.y - rim * p_tilt) / stepH;
  float band = fract(max(0.0, depth));
  float shine = q.x - 0.28*q.y - p_sweep;
  float gleam = fillw(abs(shine) - 0.115, 0.15);
  float reed = 0.5 + 0.5*cos(48.0*q.x);
  vec3 side = mix(c1, c0, 0.14 + 0.48*reed + 0.23*gleam);
  side = mix(side, c1, fillw(band - 0.18, 0.12));
  side = mix(side, c2, fillw(abs(band - 0.81) - 0.13, 0.1));
  side = mix(side, c2, 0.42 * gleam);
  vec3 coin = mix(c0, c1, 0.14 + 0.15*face.x);
  coin = mix(coin, c1, stroke(r - 0.76, 0.105));
  coin = mix(coin, c2, stroke(r - 0.90, 0.075) * (0.52 + 0.45*face.y));
  float stamp = abs(face.x) + 0.75*abs(face.y);
  coin = mix(coin, c1, fillw(stamp - 0.44, 0.4));
  coin = mix(coin, c2, fillw(stamp - 0.29, 0.3));
  coin = mix(coin, c2, 0.60*gleam);
  vec3 paint = mix(side, coin, fillw(r - 1.0, 0.32));
  return vec4(inked(paint, edge), fillw(edge, 0.36));
}`,
});
