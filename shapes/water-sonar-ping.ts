import { defineShape } from '../core/define.ts';

/** A thin wavefront seen through rippling water. Bright folds ride the inner skirt. */
export const sonarFront = defineShape({
  name: 'sonar-front',
  about: 'A refracted pressure ring with a sharp lip and a broken caustic reflection.',
  params: { width: 0.06, ripple: 0.02, phase: 0, drift: 1, decay: 1 },
  glsl: `vec4 shape(vec2 uv) {
    float r = length(uv);
    vec2 n = uv / max(0.001, r);
    float t = p_phase + p_drift * U;
    float a = sin(7.0*n.x + 4.0*n.y + t) * sin(6.0*n.y - t);
    float b = sin(12.0*n.y - 9.0*n.x + 2.0*t) * cos(11.0*n.x + t);
    float focus = 0.5 + 0.5 * sin(9.0*n.x + 3.0*n.y + 2.7*a + t);
    float d = r - 0.78 - p_ripple * (a + 0.38*b);
    float w = p_width * (0.68 + 0.64*focus);
    float line = stroke(d, w);
    float crest = stroke(d - 0.18*w, 0.32*w);
    float fold = d + p_width * (1.65 + 0.44*focus + 0.31*b);
    float reflected = stroke(fold, w*0.46) * smoothstep(0.27, 0.67, focus);
    float bloom = EDGE > 0.2 ? 0.54*halo(abs(d), 2.4*w) + 0.2*halo(abs(fold), 2.0*w) : 0.0;
    vec3 lip = mix(c0, c1, crest * (0.45 + 0.55*focus));
    vec3 paint = mix(c2, lip, max(line, 0.55*bloom));
    float cover = max(max(line, reflected), bloom) * (1.0 - smoothstep(0.88, 0.99, r));
    float breakup = smoothstep(0.0, 0.18, p_decay - 0.65*(1.0-focus));
    return vec4(paint, cover * breakup);
  }`,
});
