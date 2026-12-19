import { defineShape } from '../core/define.ts';

/** Polar distance to the nearest winding, with round caps at the root and the tucked end. */
export const fleeceCurl = defineShape({
  name: 'fleece-curl',
  about: 'A tapered lock of wool with a ridged nap and a loose fringe along both edges.',
  params: { turns: 1.45, hand: 1, thickness: 0.14, fuzz: 0.08, grain: 0 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = vec2(-uv.x * p_hand, uv.y);
  float angle = atan(q.y, q.x + 0.00001);
  float arc = 6.2831853 * p_turns;
  float distanceToLock = 2.0;
  float across = 0.0;
  float along = 0.0;
  for (int i = 0; i < 3; i++) {
    float a = clamp(angle + float(i) * 6.2831853, 0.0, arc);
    float r = 0.71 - 0.615 * a / arc;
    vec2 radial = vec2(cos(a), sin(a));
    vec2 delta = q - r * radial;
    float w = p_thickness * (1.0 - 0.38 * smoothstep(0.44, 1.0, a / arc));
    float d = length(delta) - w;
    if (d < distanceToLock) {
      distanceToLock = d;
      across = dot(delta, radial) / w;
      along = a;
    }
  }
  float comb = along * 9.0 + p_grain + 0.37 * across;
  float tuft = vnoise(vec2(comb, 0.6 * across + p_grain));
  float hair = vnoise(vec2(comb * 4.7, across + tuft));
  float nap = 0.58 * tuft + 0.74 * hair - 0.52;
  float d = distanceToLock - p_fuzz * nap;
  float stripe = 0.52 + 0.37 * across + 0.2 * sin(along) + 0.38 * nap;
  vec3 wool = mix(c1, c0, smoothstep(0.04, 0.56, stripe));
  wool = mix(wool, c2, smoothstep(0.64, 1.12, stripe));
  float coverage = fillw(d, 0.16);
  return vec4(inked(wool, d * 2.6), coverage);
}`,
});
