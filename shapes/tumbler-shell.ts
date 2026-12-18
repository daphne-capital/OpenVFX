import { defineShape } from '../core/define.ts';

/** The painted latitude turns with the ball; the light stays in the room. */
export const tumblerShell = defineShape({
  name: 'tumbler-shell',
  about: 'Polished round shell with a weighted lower cup, piping and an inlaid upward chevron.',
  params: { lean: 0, belt: 0.12, ballast: 0.2 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 v = uv / 0.82;
  float r = length(v);
  float z = sqrt(max(0.0, 1.0 - dot(v, v)));
  float c = cos(p_lean), s = sin(p_lean);
  vec2 q = vec2(c*v.x - s*v.y, s*v.x + c*v.y);
  float seam = q.y + p_ballast + 0.14*z;
  vec3 paint = mix(c1, c0, fillw(-seam, 0.2));
  paint = mix(paint, c2, fillw(abs(seam) - p_belt, 0.13));
  paint = mix(paint, c1, fillw(abs(seam - p_belt - 0.062) - 0.021, 0.06));
  vec2 a = vec2(abs(q.x), q.y - 0.48);
  vec2 bar = vec2(0.32, -0.29);
  float arrow = length(a - bar*clamp(dot(a,bar)/dot(bar,bar),0.0,1.0));
  paint = mix(paint, c1, fillw(arrow - 0.125, 0.18));
  paint = mix(paint, c2, fillw(arrow - 0.075, 0.12));
  float light = dot(vec3(v,z), vec3(-0.48,0.59,0.65));
  float shade = EDGE > 0.2 ? 0.69 + 0.31*light : 0.75 + 0.25*step(-0.06,light);
  float rim = smoothstep(0.84,0.98,r) * smoothstep(0.1,0.8,v.x - v.y);
  vec3 col = mix(paint*shade,c2,0.54*rim);
  float d = length(uv) - 0.82;
  return vec4(inked(col,d),fill(d));
}`,
});
