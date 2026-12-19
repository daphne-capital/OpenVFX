import { defineShape } from '../core/define.ts';

export const banisterFish = defineShape({
  name: 'banister-fish',
  about: 'A striped fish with a beating forked tail, swept fins and a bright eye ring.',
  params: { beat: 0, fan: 1 },
  glsl: `vec4 shape(vec2 uv) {
  float x = uv.x * 1.24;
  float y = uv.y * 1.24 - p_beat * 0.19 * smoothstep(0.04, 0.96, -x);
  float h = abs(y);
  float belly = (length(vec2((x - 0.19) / 0.68, y / (0.355 + 0.13*x))) - 1.0) * 0.4;
  float stem = max(abs(x+0.42)-0.18, h-0.085);
  float fork = max(x+0.4, max(h - (0.12 - 0.87*(x+0.45))*p_fan, -x - 0.68 - 0.75*h));
  fork = max(fork, -x-0.94);
  float dorsal = max(abs(x + 0.68*y - 0.2) - 0.28 + 0.56*(y-0.29), abs(y-0.37)-0.17);
  float fin = max(abs(x - 0.67*y - 0.4) - 0.14 - 0.36*(y+0.28), abs(y+0.35)-0.16);
  float contour = min(min(belly,stem),min(fork,min(dorsal,fin)));
  vec3 scales = mix(c1, c0, smoothstep(-0.31, 0.09, y));
  float stripe = abs(x - 0.07 + 0.12*y - 0.6*y*y) - 0.086;
  scales = mix(scales, c2, fillw(min(stripe,abs(x+0.19-0.56*y*y)-0.045),0.12));
  scales = mix(scales, c2, fillw(abs(y-0.21+0.36*(x-0.22)*(x-0.22))-0.035,0.07));
  vec3 paint = mix(mix(c1,c2,smoothstep(0.09,0.43,h)), scales, fillw(belly,0.3));
  float eye = length(vec2(x-0.56,y-0.064));
  paint = mix(paint, c2, fillw(eye-0.128,0.13));
  paint = mix(paint, c1*0.22, fillw(eye-0.079,0.08));
  return vec4(inked(paint,contour),fillw(contour,0.34));
}`,
});
