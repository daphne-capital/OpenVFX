import { defineShape } from '../core/define.ts';

/** The same pinched outline locates both the upholstery and its travelling light. */
export const cushion = defineShape({
  name: 'cushion-glow-panels',
  about: 'A plump piped cushion with corner folds and a recessed cloth button, or just its light.',
  params: { layer: 0, beat: 0.5, pinch: 0.12, cord: 0.035, tuft: 0.12 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 a = abs(uv);
  vec2 fold = smoothstep(vec2(0.12), vec2(0.52), a.yx) - 1.2*smoothstep(vec2(0.55), vec2(0.81), a.yx);
  vec2 hem = a - 0.758 + p_pinch * 0.56 * fold;
  vec2 q = hem + 0.125;
  float d = length(max(q, vec2(0.0))) + min(max(q.x, q.y), 0.0) - 0.125;
  float r = length(uv);
  float b = p_beat;
  if (p_layer < 0.5) {
    float shine = halo(max(d + 0.14, 0.0), 0.09 + 0.21*b);
    float edge = fillw(d + 0.015 - 0.095*b, 0.3);
    return vec4(mix(c1, c0, b), EDGE > 0.2 ? shine * (0.08 + 0.55*b) : edge);
  }
  float crease = abs(a.x - a.y * (0.92 + 0.13*uv.x));
  float folds = (1.0 - smoothstep(0.0, 0.018 + 0.065*max(1.0-r, 0.0), crease)) * smoothstep(0.4, 0.85, r);
  float pit = 1.0 - smoothstep(p_tuft * 0.6, p_tuft * 2.5, r + 0.27*crease);
  if (p_layer < 1.5) {
    float loft = smoothstep(0.0, 0.36, -d) * (0.76 + uv.y*0.38 - uv.x*0.17);
    float nap = clamp(0.19 + loft - folds*0.46 - pit*0.72, 0.0, 1.0);
    float light = b*(0.28 + 0.72*nap);
    vec3 cloth = mix(c1, c0, nap * (0.48 + 0.52*b));
    vec3 crest = max(c0, c2);
    cloth = mix(cloth, crest, light*light*0.65);
    cloth *= (0.39 + 0.69*b) * (0.6 + 0.4*nap);
    return vec4(inked(cloth, d), fillw(d, 0.23));
  }
  float piping = stroke(d + 0.065, p_cord);
  float thread = stroke(d + 0.133, p_cord * 0.48) * smoothstep(-0.2, 0.2, cos(36.0*atan(uv.y, uv.x)));
  float button = fillw(r - p_tuft, 0.1);
  float glint = fillw(length(uv + vec2(0.28, -0.32)*p_tuft) - p_tuft*0.36, 0.04);
  vec3 braid = mix(c2, c1, b*b*0.42);
  vec3 stitch = mix(braid, c0, thread);
  vec3 stud = mix(c2*0.6, c0, 1.0 - smoothstep(0.52*p_tuft, p_tuft, r));
  return vec4(mix(stitch, mix(stud, c1, glint), button), max(button, max(piping, thread)));
}`,
});
