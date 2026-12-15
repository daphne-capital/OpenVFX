// A round fruit that ripens: the colour of the unripe skin (c0) is swept by the ripe colour (c1) from the bottom
// up with a ragged edge, a small star-shaped cap stays in the unripe colour and a pale highlight sits on the
// shoulder. Everything reads only parameters, so a once-effect can animate `ripe` from 0 to 1.
import { defineShape } from '../core/define.ts';

export const fruit = defineShape({
  name: 'ambient-fruit',
  about:
    'A round fruit: c0 unripe skin, c1 ripe skin that rises from the bottom as `ripe` goes 0 to 1; c2 the star cap; the highlight is the skin lightened. ' +
    'radius is the fruit as a share of the quad half-size.',
  params: { radius: 0.9, ripe: 0, cap: 0.24, shine: 1 },
  thin: '',
  glsl: `vec4 shape(vec2 uv) {
  float d = length(uv) - p_radius;
  // The ripening front: a tilted line that rises from below the fruit to above it, with a ragged edge.
  float wob = (vnoise(uv * 3.0 + PLAY * 17.0) - 0.5) * 0.4;
  float v = -uv.y * 0.9 - uv.x * 0.25 + wob;
  float front = mix(1.4, -1.4, clamp(p_ripe, 0.0, 1.0));
  float w = 0.03 + 0.12 * EDGE;
  float ripened = smoothstep(front - w, front + w, v);
  vec3 col = mix(c0, c1, ripened);
  // The pale highlight on the shoulder.
  vec2 h = (uv - vec2(-0.34, 0.36) * p_radius / 0.9) * vec2(1.0, 1.9);
  float dh = length(h) - 0.2 * p_radius / 0.9;
  col = mix(col, col + (1.0 - col) * 0.7, fillw(dh, 0.12) * p_shine);
  // The cap: a five-pointed star of the unripe colour, a little darker, at the top.
  vec2 q = uv - vec2(0.0, p_radius * 0.82);
  float lobe = pow(abs(cos(2.5 * atan(q.y, q.x))), 3.0);
  float dc = length(q) - p_cap * (0.5 + 0.5 * lobe);
  col = mix(col, c2, fillw(dc, 0.1));
  return vec4(inked(col, d), fill(d));
}`,
});
