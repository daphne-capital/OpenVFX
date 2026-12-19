import { defineShape } from '../core/define.ts';

// The three slopes follow the fracture ribbon in the chime's local coordinates.
export const chimeGlass = defineShape({
  name: 'chime-glass',
  about: 'A hollow glass pipe with an elliptical lip, a moving reflection and a bitten-off end.',
  params: { split: 0, shine: 0, hand: 1, depth: 0.7, padX: 1, padY: 1 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 local = uv * vec2(p_padX, p_padY);
  float x = local.x * p_hand;
  float t = 0.5 - 0.5 * local.y;
  float rim = sqrt(max(0.0, 1.0 - x*x));
  float bottom = 0.956 + 0.032 * rim;
  float cut = p_depth + 0.11 * (x+1.0)/0.74 - 0.51821 * max(0.0,x+0.26) + 0.53206 * max(0.0,x-0.2);
  float edge = mix(bottom, cut, p_split);
  float d = max(abs(x)-0.96, 2.0 * max(0.045 - 0.033*rim - t, t-edge));
  float lip = abs(length(vec2(x, (t-0.045)/0.032))-0.84);
  float line = abs(x + 0.55 + p_shine*0.18);
  float face = t + 0.078*x - 0.08*p_shine;
  float beam = 1.0-smoothstep(0.035,0.046,abs(face-0.28));
  float gleam = max(beam*0.72, 1.0-smoothstep(0.082,0.125,line));
  gleam = max(gleam, 1.0-smoothstep(0.008,0.019,abs(t-edge+0.023)));
  gleam = max(gleam, 1.0-smoothstep(0.11,0.21,lip));
  vec3 body = mix(c1, c0, 0.17 + 0.78*smoothstep(0.0,0.84,abs(x-0.19)));
  body = mix(body, c1, 0.85*smoothstep(0.61,0.68,x));
  body = mix(body,c0,smoothstep(0.78,0.84,x));
  float glass = EDGE > 0.2 ? 0.48 + 0.52*max(gleam,smoothstep(0.26,0.76,abs(x))) : 1.0;
  return vec4(inked(mix(body,c2,gleam),d*1.6),fillw(d,0.14)*glass);
}`,
});
