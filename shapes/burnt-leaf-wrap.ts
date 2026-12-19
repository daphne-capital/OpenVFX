import { defineShape } from '../core/define.ts';

export const bakedParcel = defineShape({
  name: 'baked-parcel',
  about: 'A pillow of roasted grain with a browned lip and small rice-shaped highlights.',
  params: { toast: 0.5 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = uv / vec2(0.87, 0.64);
  float r = pow(dot(q*q, q*q), 0.25);
  float grain = vnoise(uv * 11.0 + PLAY * 8.0);
  float d = (r - 1.0) * 0.65 + 0.031 * (grain - 0.5);
  vec2 bed = uv * vec2(6.0, 9.0);
  bed.x += floor(bed.y) * 0.5;
  float fleck = hash21(floor(bed) + PLAY);
  vec2 rice = fract(bed) - 0.5;
  rice.y += (fleck - 0.5) * rice.x;
  float shine = fillw(length(rice * vec2(0.65, 1.2)) - 0.18, 0.15) * fleck;
  float top = 1.0 - smoothstep(0.56, 0.9, length(q * q) - q.y * 0.38 + 0.18 * grain);
  vec3 body = mix(c1 * 0.5, c0, 0.23 + 0.65 * top);
  body = mix(body, c2, top * (0.22 + 0.44 * grain + 0.26 * shine));
  body = mix(body, c1 * 0.38, p_toast * smoothstep(0.64, 1.02, r + grain * 0.16));
  return vec4(inked(body, d), fill(d));
}`,
});

export const brittleLeaf = defineShape({
  name: 'brittle-leaf-wrap',
  about: 'A curved blade with a central rib, branching veins and a perforated burn advancing from its tip.',
  params: { breadth: 0.45, curl: 0, loss: 0, heat: 0.7, grain: 0, bend: 0.1, tint: 0 },
  glsl: `vec4 shape(vec2 uv) {
  float x = uv.x / 0.91;
  float arch = 1.0 - x*x;
  float y = uv.y - p_bend * arch - p_curl * (x+1.0) * (x+1.0) * 0.19;
  float halfBlade = p_breadth * arch * (1.0 - 0.19 * x);
  vec2 field = vec2(x, y) + vec2(p_grain, 0.0);
  float coarse = vnoise(field * vec2(6.0, 8.0));
  float fine = vnoise(field * 26.0);
  float edge = abs(y) - halfBlade + 0.029 * (fine - 0.5);
  float front = x - 1.45 + p_loss * 2.98 + 0.57 * (coarse - 0.5) + 0.19 * (fine - 0.5);
  float d = max(edge, front * 0.55);
  float branch = abs(fract((x - abs(y) * 1.08 + y*y * 0.45) * 3.45) - 0.5) / 3.45;
  float rib = fillw(abs(y) - (0.029 - 0.013*x), 0.054);
  float veins = fillw(branch - 0.016, 0.032) * (1.0 - smoothstep(0.16, 0.49, abs(y)));
  float dry = clamp(0.42 + 0.3 * coarse + 0.18 * fine + 0.1 * sign(y), 0.0, 1.0);
  vec3 leaf = mix(c1, c0, dry) * mix(0.58, 1.0, p_tint);
  leaf = mix(leaf, c1 * 0.19, 0.8 * veins);
  leaf = mix(leaf, c0, 0.96 * rib);
  float soot = smoothstep(-0.19, -0.035, d + 0.13 * (coarse - 0.5));
  vec3 charred = c1 * mix(0.12, 0.62, p_tint) * (0.65 + 0.55 * fine);
  leaf = mix(leaf, charred, soot);
  float fire = fillw(abs(front + 0.074) - 0.052, 0.09);
  float cracks = veins * smoothstep(-0.46, -0.08, front) + rib * 0.65;
  float trim = fillw(abs(edge + 0.043) - 0.014, 0.045) * smoothstep(0.32, 0.72, coarse);
  leaf = mix(leaf, c2, clamp((fire + trim + cracks) * p_heat, 0.0, 1.0));
  return vec4(inked(leaf, d * 1.8), fillw(d, 0.32));
}`,
});
