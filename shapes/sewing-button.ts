import { defineShape } from '../core/define.ts';

// Work in the plane of the face. Only the holes and the little rim inlays
// turn with the button; the light reflected in the enamel stays overhead.
export const sewingButton = defineShape({
  name: 'sewing-button',
  about: 'Bevelled four-hole sewing button with a recessed centre and a luminous lip.',
  params: { angle: 0, hole: 0.106, rim: 0.15, charge: 1, depth: 0.06 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 face = uv / 0.82;
  float r = length(face);
  float base = length(face + vec2(0.0, p_depth)) - 1.0;
  float edge = min(r - 1.0, base);
  float key = dot(face, vec2(-0.46, 0.8));
  float well = r - (1.0 - p_rim);
  vec2 local = vec2(dot(face, vec2(cos(p_angle), sin(p_angle))),
                    dot(face, vec2(-sin(p_angle), cos(p_angle))));
  vec2 eye = abs(local) - vec2(0.245);
  float bore = length(eye) - p_hole;
  float warm = 0.34 + 0.66 * p_charge;
  vec3 shell = mix(c1, c0, 0.64 + 0.28 * key);
  shell = mix(shell, c1 * 0.46, fillw(abs(well + 0.035) - 0.035, 0.09));
  vec3 lip = mix(c1, c2, 0.64 + 0.32 * key);
  lip = mix(lip, c0, fillw(abs(local.y) - 0.059, 0.1));
  shell = mix(shell, lip, fillw(-well, 0.13));
  shell = mix(shell, c2, fillw(abs(r - 0.93) - 0.027, 0.06) * smoothstep(0.24, 0.53, key));
  shell = mix(shell, c2, fillw(bore - 0.041, 0.1));
  shell = mix(shell, c1 * 0.14, fillw(bore, 0.1));
  vec3 paint = mix(c1 * 0.48, shell, fillw(r - 1.0, 0.14));
  return vec4(inked(paint * warm, edge), fillw(edge, 0.3));
}`,
});
