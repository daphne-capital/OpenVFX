import { defineShape } from '../core/index.ts';

// Each depth follows the same front. The smaller contours lag behind its longest fingers.
export const bluePenumbra = defineShape({
  name: 'blue-penumbra',
  about: 'A foreshortened shadow with broad, interlocking lobes and a feathered leading edge.',
  params: { depth: 0.6, fingers: 7, reach: 0.15, drift: 0, feather: 0.1, inset: 0, shade: 1, tint: 0 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 q = vec2(uv.x, uv.y / p_depth);
    // A low light source displaces the deepest shadow toward the near edge.
    q += p_inset * vec2(0.32, 0.23);
    float r = length(q);
    float phase = PLAY * 6.2831853;
    float angle = atan(q.y, q.x + 0.00001) + phase;
    float curl = sin(3.0 * angle - p_drift) + 0.4 * sin(5.0 * angle + phase);
    float tip = cos(p_fingers * angle + curl + p_drift + 2.2 * r);
    float fringe = vnoise(q * 6.0 + vec2(phase, p_drift));
    float lobe = 0.44 * tip + 0.27 * curl + 0.5 * (fringe - 0.5);
    float d = r - 0.75 - p_reach * lobe + p_inset;
    float fog = smoothstep(-p_feather * 2.0, p_feather, d);
    float density = EDGE > 0.2 ? 1.0 - fog : 1.0;
    float contour = smoothstep(-0.34, 0.0, d + 0.09 * (fringe - 0.5));
    vec3 body = mix(c0, c1, 0.55 * contour);
    body = mix(body, c2, 0.32 * contour * smoothstep(0.0, 0.9, tip));
    body = mix(body, c2, p_tint);
    return vec4(inked(body * p_shade, d), fill(d) * density);
  }`,
});
