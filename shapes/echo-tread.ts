import { defineShape } from '../core/define.ts';

// One tread seen obliquely. At a given x, the near and far limits of the
// extrusion give the silhouette, with the front lip between the two faces.
export const echoTread = defineShape({
  name: 'echo-tread',
  about: 'A luminous stair block with a bevel along the nosing and a shaded end face.',
  params: { lip: 0.12, depth: 0.42, gleam: 0.5 },
  glsl: `vec4 shape(vec2 uv) {
  float run = 1.68 - p_depth * 1.65;
  float x = uv.x + 0.84;
  float back = clamp(x / 1.65, 0.0, p_depth);
  float front = clamp((x - run) / 1.65, 0.0, p_depth);
  float h = 0.78 - p_depth * 0.5;
  float y = uv.y - h + p_depth * 0.5;
  float top = y - back;
  float base = front - 2.0*h - y;
  float d = max(max(top,base), abs(uv.x)-0.84);
  float lip = y - front;
  vec3 riser = mix(c1, c0, 0.18 + 0.54 * smoothstep(-2.0*h,0.0,lip));
  vec3 wall = mix(riser, c1, smoothstep(run-0.018,run+0.018,x));
  vec3 paint = mix(wall, c0, smoothstep(-0.015,0.015,lip));
  float edge = min(abs(lip), abs(top) + 0.055);
  float rim = stroke(edge, p_lip);
  float glint = 1.0 - smoothstep(0.0,0.38,abs(uv.x-p_gleam));
  paint = mix(paint, c2, max(rim, glint * 0.7 * halo(abs(lip),0.28)));
  return vec4(inked(paint, d * 1.6), max(fillw(d,0.32),EDGE*0.28*halo(max(0.0,d),0.14)));
}`,
});
