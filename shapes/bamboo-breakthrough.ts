import { defineShape } from '../core/define.ts';

// Measure from the tip, not the soil: each joint travels up with the shoot as the next one emerges.
export const bambooCulm = defineShape({
  name: 'bamboo-culm',
  about: 'A pointed bamboo shoot with alternating wrapped sheaths, fluted sides and rounded nodes.',
  params: { exposed: 1, nodes: 5, bend: 0.2, side: 1 },
  glsl: `vec4 shape(vec2 uv) {
  float t = (0.83 - uv.y) * p_exposed / 1.66;
  float x = uv.x - p_bend * (p_exposed - t);
  float profile = 0.71 * pow(clamp(t * 2.8, 0.0, 1.0), 0.74) * (0.67 + 0.33 * t);
  float z = x / max(profile, 0.015);
  float joint = t * p_nodes + 0.055 * min(z*z, 1.0);
  float ring = abs(fract(joint + 0.5) - 0.5);
  float lip = 1.0 - smoothstep(0.022, 0.095, ring);
  float side = p_side * (1.0 - 2.0 * mod(floor(joint), 2.0));
  float seam = fract(joint) - 0.51 - side * 0.43 * z;
  float sheath = smoothstep(-0.025, 0.025, seam);
  float radius = profile * (1.0 + 0.115 * lip + 0.09 * sheath * (1.0 - fract(joint)));
  float dist = max(abs(x) - radius, (abs(uv.y) - 0.83) * 2.5);
  float lightSide = 1.0 - smoothstep(0.18, 1.05, abs(z + 0.3));
  vec3 stalk = mix(c1, c0, 0.12 + 0.83 * lightSide);
  stalk = mix(stalk, c2, sheath * (0.23 + 0.39 * lightSide));
  stalk *= 0.955 + 0.045 * cos(19.0 * z + 4.0 * t + 0.6 * sin(11.0 * z));
  stalk = mix(stalk, c2, 0.24 * (1.0 - smoothstep(0.02, 0.12, abs(z + 0.48))));
  stalk = mix(stalk, c1 * 0.48, 0.84 * (1.0 - smoothstep(0.018, 0.054, abs(seam))));
  stalk = mix(stalk, c1 * 0.42, 1.0 - smoothstep(0.045, 0.094, ring));
  stalk = mix(stalk, mix(c0, c2, lightSide), 1.0 - smoothstep(0.017, 0.047, ring));
  return vec4(inked(stalk, dist), fillw(dist, 0.38));
}`,
});

export const tornClod = defineShape({
  name: 'bamboo-torn-clod',
  about: 'A tilted clod with a chipped upper crust and two fractured planes.',
  params: { slope: 0.2 },
  glsl: `vec4 shape(vec2 uv) {
  float roof = 0.56 + p_slope * uv.x - abs(uv.x + 0.24) * 0.32;
  float d = max(max(abs(uv.x + 0.18 * uv.y) - 0.79, uv.y - roof), -0.61 - uv.y + 0.23 * abs(uv.x));
  d = max(d, abs(uv.x) * 0.8 + abs(uv.y) * 0.66 - 0.8);
  vec3 face = mix(c1 * 0.52, c0 * 0.72, step(0.09, uv.x - uv.y * 0.43));
  face = mix(face, c2, smoothstep(roof - 0.37, roof - 0.31, uv.y));
  return vec4(inked(face, d), fillw(d, 0.52));
}`,
});
