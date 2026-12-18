import { defineShape } from '../core/define.ts';

/** A single flagged quaver or a rising beam joining two noteheads. */
export const songNote = defineShape({
  name: 'song-note',
  about: 'Slanted oval noteheads with a curled flag or a shared beam.',
  params: { pair: 0, weight: 1 },
  glsl: `vec4 shape(vec2 uv) {
  float stem = max(0.082 * p_weight, min(0.135, 0.76 * PIXEL));
  float x = mix(0.035, -0.32, p_pair);
  float top = mix(0.70, 0.49, p_pair);
  vec2 a = uv - vec2(x - 0.235, -0.54);
  vec2 head = vec2(a.x + 0.36*a.y, a.y - 0.36*a.x);
  float bulb = length(head * vec2(0.67, 1.0)) - 0.235 * p_weight;
  float pole = length(vec2(uv.x - x, uv.y - clamp(uv.y, -0.50, top))) - stem;
  float d = min(bulb, pole);
  if (p_pair > 0.5) {
    vec2 b = uv - vec2(0.375, -0.34);
    vec2 second = vec2(b.x + 0.36*b.y, b.y - 0.36*b.x);
    float other = length(second * vec2(0.67, 1.0)) - 0.235 * p_weight;
    float post = length(vec2(uv.x - 0.61, uv.y - clamp(uv.y, -0.30, 0.69))) - stem;
    vec2 beam = vec2(abs(uv.x - 0.145) - 0.465, abs(uv.y - 0.56 - 0.215*(uv.x - 0.145)) - 0.068*p_weight);
    float bar = length(max(beam, vec2(0.0))) + min(max(beam.x, beam.y), 0.0) - stem;
    d = min(d, min(bar, min(post, other)));
    head = bulb < other ? head : second;
    bulb = min(bulb, other);
  } else {
    float t = clamp((0.66 - uv.y) / 0.76, 0.0, 1.0);
    float arc = x + 0.44 * sin(t * 2.12);
    float flag = length(vec2((uv.x - arc) * 0.81, uv.y - (0.66 - 0.76*t))) - (0.15 - 0.12*t*t) * p_weight;
    d = min(d, flag);
  }
  vec3 paint = mix(c0, c1, smoothstep(-0.51, 0.54, uv.y));
  float shine = length((head + vec2(0.058, -0.095)) * vec2(0.5, 1.0));
  paint = mix(paint, c2, 0.76 * fillw(shine - 0.052, 0.08) * fillw(bulb, 0.2));
  float haze = EDGE * 0.32 * halo(max(d, 0.0), 0.135);
  return vec4(inked(paint, d * 1.45), max(fillw(d, 0.24), haze));
}`,
});
