import { defineShape } from '../core/define.ts';

/** The padded fist and the luminous impressions share the same cut line. */
export const flyingGlove = defineShape({
  name: 'flying-glove',
  about: 'Side view of a boxing glove with a rolled thumb, a bound wrist and a luminous edge.',
  params: { echo: 0, rim: 0.08, shine: 1 },
  glsl: `float glovePad(vec2 q, vec2 halfBox, float r) {
  vec2 b = abs(q) - halfBox + r;
  return length(max(b, vec2(0.0))) + min(max(b.x, b.y), 0.0) - r;
}
float gloveOval(vec2 q, vec2 r) {
  return (length(q/r) - 1.0) * min(r.x,r.y);
}
vec4 shape(vec2 uv) {
  // Leave a transparent gutter for the exterior glow even at the wide wrist.
  vec2 q = uv * 1.18;
  vec2 wrist = vec2(q.x + 0.61 + q.y * 0.09, q.y + 0.045);
  float cuff = glovePad(wrist, vec2(0.235,0.39),0.085);
  float palm = glovePad(q-vec2(0.18,0.065),vec2(0.655,0.54),0.415);
  float roll = gloveOval(q-vec2(0.05,0.16),vec2(0.535,0.51));
  float body = min(palm,roll);
  vec2 v = q-vec2(-0.075,-0.405);
  vec2 t = vec2(0.84*v.x-0.543*v.y,0.543*v.x+0.84*v.y);
  float thumb = glovePad(t,vec2(0.426,0.222),0.205);
  float d = min(cuff,min(thumb,body));
  float edge = stroke(d + 0.035, p_rim);
  float bloom = EDGE * halo(max(d,0.0),0.13);
  float seam = max(stroke(thumb,0.05)*fillw(body,0.25),stroke(cuff,0.045)*fillw(body,0.25));
  float band = fillw(abs(wrist.x+0.07)-0.061,0.19)*fillw(cuff,0.22);
  if (p_echo > 0.5) {
    float trace = max(edge,max(0.82*seam,band));
    vec3 tint = mix(c1,c0,smoothstep(-0.5,0.45,q.y));
    float haze = EDGE * (0.13 * fill(d) + 0.55 * halo(abs(d),0.15));
    return vec4(mix(tint,c2,0.53*trace),max(trace,haze));
  }
  float shade = fillw(q.y+0.12-0.46*q.x*q.x,0.4);
  vec3 paint = mix(c0,c1,0.82*shade);
  paint = mix(paint,c1,fillw(cuff,0.26));
  paint = mix(paint,c2,band);
  paint = mix(paint,mix(c0,c1,0.36),fillw(thumb,0.25));
  vec2 g = q-vec2(0.06,0.16);
  float polish = abs(gloveOval(g,vec2(0.43,0.385)))-0.043;
  float gleam = fillw(max(polish,max(-g.y+0.14,abs(g.x+0.12)-0.245)),0.18);
  gleam = max(gleam,fillw(gloveOval(q-vec2(0.305,0.46),vec2(0.061,0.042)),0.14));
  gleam = max(gleam,fillw(gloveOval(t-vec2(-0.04,0.087),vec2(0.19,0.034)),0.12));
  paint = mix(paint,c2,clamp(gleam*p_shine,0.0,1.0));
  paint = mix(paint,0.52*c1,seam);
  paint = mix(paint,c2,0.42*edge);
  return vec4(inked(paint,d),max(fill(d),0.48*bloom));
}`,
});
