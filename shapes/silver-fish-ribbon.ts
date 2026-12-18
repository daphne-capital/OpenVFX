import { defineShape } from '../core/index.ts';

// A flexing crescent tail meets the narrow end of the body. The broad reflection
// moves down the flank as the fish banks, leaving the back in shade.
export const silverMinnow = defineShape({
  name: 'silver-minnow',
  about: 'A fork-tailed fish with a dark eye and a silver line along its side.',
  params: { beat: 0, roll: 0 },
  glsl: `vec4 shape(vec2 uv) {
  float x = uv.x * 1.18;
  float t = max(-x, 0.0);
  float y = uv.y - p_beat * t*t * 0.21;
  float q = (x - 0.16) / 0.73;
  float h = 0.355 * (1.0 + q*0.33) * max(0.0, 1.0-q*q);
  float body = max(abs(y) - h, abs(q)*0.73 - 0.73);
  float fork = max(max(x+0.34, -x-0.65-0.74*abs(y)), abs(y)*1.18 + x + 0.29);
  fork = max(fork, -x-0.92);
  float fin = max(abs(x-0.04+y*0.4) * 0.72 + y-0.47, 0.21-y);
  float d = min(body,min(fork,fin));
  float gleam = y + 0.06 - 0.09*p_roll - 0.025*q;
  vec3 paint = mix(c1,c0,1.0-smoothstep(0.10,0.26,gleam));
  paint = mix(paint,c2,0.69*(1.0-smoothstep(0.01,0.095,abs(gleam))));
  float eye = length(vec2(x-0.545,y-0.08)) - 0.089;
  paint = mix(paint,inked(c1,eye),fillw(eye,0.1));
  if (body > min(fork,fin)) paint = mix(c1,c0,0.58+0.24*p_roll);
  return vec4(inked(paint,d),fillw(d,0.32));
}`,
});

export const shoalCloud = defineShape({
  name: 'shoal-cloud',
  about: 'A scalloped bank of vapour with a shaded base and a lit lip.',
  params: { swell: 0 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 a = uv - vec2(-0.17,0.09);
  float d = length(a) - 0.45 - 0.04*p_swell;
  d = min(d, length(uv-vec2(0.29,0.015))-0.35);
  d = min(d, length(uv-vec2(-0.60,-0.10))-0.26);
  d = min(d, length(uv-vec2(0.60,-0.13))-0.23+0.025*p_swell);
  d = min(d, length((uv+vec2(0.01,0.23))*vec2(0.35,1.0))-0.25);
  float shade = smoothstep(-0.39,0.33,uv.y-0.11*sin(uv.x*8.0));
  vec3 col = mix(c1,c0,shade);
  col = mix(col,c2,smoothstep(-0.26,-0.025,d)*smoothstep(-0.16,0.24,uv.y)*0.83);
  return vec4(inked(col,d),fill(d));
}`,
});
