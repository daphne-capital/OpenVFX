import { defineShape } from '../core/define.ts';

/** The fingertip is at (0.9,0.2); the effect pivots the glove about that point. */
export const pointingGlove = defineShape({
  name: 'pointing-glove',
  about: 'A cuff, tucked fingers and outstretched index with light catching the seam.',
  params: { charge: 0 },
  glsl: `float gloveStroke(vec2 q, vec2 a, vec2 b, float r) {
  vec2 v = b - a;
  return length(q - a - v * clamp(dot(q - a, v) / dot(v, v), 0.0, 1.0)) - r;
}
vec4 shape(vec2 uv) {
  vec2 q = uv;
  float palm = gloveStroke(q, vec2(-0.48,-0.12), vec2(-0.15,-0.06), 0.38);
  float finger = gloveStroke(q, vec2(-0.22,0.19), vec2(0.765,0.2), 0.135);
  float thumb = gloveStroke(q, vec2(-0.43,0.10), vec2(-0.16,0.46), 0.145);
  float body = min(min(palm, thumb), finger);
  float fold = min(gloveStroke(q, vec2(0.01,-0.07), vec2(0.22,-0.07), 0.124),
                   gloveStroke(q, vec2(-0.03,-0.285), vec2(0.15,-0.285), 0.119));
  fold = min(fold, gloveStroke(q, vec2(-0.14,-0.47), vec2(0.02,-0.47), 0.105));
  vec2 band = q - vec2(-0.726,-0.135);
  band.x += 0.09 * band.y;
  float cuff = length(max(abs(band) - vec2(0.087,0.365), 0.0)) - 0.075;
  float d = min(min(body, fold), cuff);
  vec3 col = mix(c1, c0, smoothstep(-0.44,0.24,q.y));
  col = mix(col, c2, 0.8 * fillw(finger + 0.045,0.1) * smoothstep(0.17,0.28,q.y));
  col = mix(col, c1, fillw(fold - 0.018,0.15));
  col = mix(col, c0, fillw(fold + 0.033,0.12));
  col = mix(col, c1, fillw(cuff,0.22));
  col = mix(col, c2, fillw(cuff + 0.05,0.15));
  col = mix(col, c2, p_charge * smoothstep(0.18,0.87,q.x));
  return vec4(inked(col,d),fillw(d,0.24));
}`,
});

export const receivingStar = defineShape({
  name: 'receiving-star',
  about: 'Five folded points with a bevel and a luminous centre that spreads onto the facets.',
  params: { power: 0, waist: 0.44 },
  glsl: `vec4 shape(vec2 uv) {
  float r = length(uv);
  float a = atan(uv.x,uv.y + 0.00001);
  float f = mod(a + 0.62831853,1.25663706) - 0.62831853;
  vec2 q = r * vec2(sin(abs(f)),cos(f));
  vec2 tip = vec2(0.0,0.91);
  vec2 side = p_waist * vec2(0.58778525,0.80901699) - tip;
  float d = dot(q - tip,normalize(vec2(-side.y,side.x)));
  float facet = smoothstep(-0.026,0.026,sin(5.0*a));
  vec3 body = mix(c1,c0,0.26 + 0.47 * facet + 0.24 * p_power);
  body = mix(c0, body, fillw(d + 0.058,0.09));
  float lit = 1.0 - smoothstep(-0.31,-0.02,d - 0.17 * p_power);
  body = mix(body,c2,lit * (0.08 + 0.86 * p_power));
  return vec4(inked(body,d),fillw(d,0.36));
}`,
});
