import { defineShape } from '../core/define.ts';

export const luminousTick = defineShape({
  name: 'luminous-tick',
  about: 'A round pen follows a short downstroke and long rising stroke, with a separate pool of light.',
  params: { trace: 1, weight: 0.1, depth: 0.4, bloom: 0, sweep: 0, strength: 1 },
  glsl: `float penDistance(vec2 p, vec2 start, vec2 end, float t) {
  vec2 axis = end - start;
  float along = clamp(dot(p - start, axis) / dot(axis, axis), 0., t);
  return length(p - start - along * axis);
}
vec4 shape(vec2 uv) {
  vec2 a = vec2(-.57, .015);
  vec2 b = vec2(-.18, -p_depth);
  vec2 c = vec2(.58, .47);
  float first = min(1., p_trace * 3.);
  float last = max(0., (p_trace - 1./3.) * 1.5);
  float d = penDistance(uv, a, b, first);
  if (first >= 1.) d = min(d, penDistance(uv, b, c, last));
  float edge = d - p_weight;
  if (p_bloom > 0.) {
    float r = max(edge, 0.);
    float k = halo(r, p_bloom);
    float alpha = EDGE > .2 ? k * p_strength : fill(r - .32 * p_bloom * p_strength);
    return vec4(mix(c1, c0, .7 * k), alpha);
  }
  float inside = max(0., -edge / max(.001, p_weight));
  float shine = halo(abs(uv.x - .3 * uv.y - p_sweep), .14);
  vec3 body = mix(c1, c0, smoothstep(.0, .64, inside));
  float line = smoothstep(.5, .84, inside);
  body = mix(body, c2, min(1., .64 * line + shine * inside));
  return vec4(inked(body, edge * 2.2), fillw(edge, .19));
}`,
});

export const tickRays = defineShape({
  name: 'tick-rays',
  about: 'A fan of short tapered rays at the end of a pen stroke.',
  params: { count: 5, growth: 0.4, strength: 1 },
  glsl: `vec4 shape(vec2 uv) {
  float a = atan(uv.y, uv.x + .00001);
  float stepAngle = 2.65 / (p_count - 1.);
  float i = clamp(floor((a + .5) / stepAngle + .5), 0., p_count - 1.);
  float ray = i * stepAngle - .5;
  vec2 v = vec2(cos(ray), sin(ray));
  float x = dot(uv, v);
  float y = abs(dot(uv, vec2(-v.y, v.x)));
  float L = (.18 + .06 * cos(i * 3.14)) * p_strength;
  float d = max(abs(x - .34 - p_growth) - L, y - .079 * p_strength);
  return vec4(mix(c0, c1, smoothstep(.25, .8, x)), fillw(d, .1));
}`,
});
