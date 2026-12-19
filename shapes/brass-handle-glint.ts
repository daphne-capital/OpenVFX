import { defineShape } from '../core/define.ts';

// The light pass uses the exact same profile as the hardware, including the keyway.
export const lever = defineShape({
  name: 'brass-handle-lever',
  about: 'Turned escutcheon, recessed keyway and a curved lever with a polished cylindrical grip.',
  params: { plate: 0.33, grip: 0.12, curl: 0.1, ribs: 4, phase: 0, beam: 0.17, travel: 0, polish: 0, tinted: 0 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = uv - vec2(-0.5, -0.055);
  vec2 oval = q / vec2(p_plate, 0.68);
  float r = length(oval);
  float d = (r - 1.0) * p_plate;
  float bevel = 0.5 + 0.5 * dot(oval / max(r, 0.001), vec2(-0.55, 0.83));
  float ring = 0.5 + 0.5 * cos(43.0 * (r - 0.95));
  float rim = mix(bevel, 1.0 - bevel, smoothstep(0.84, 0.91, r));
  float face = clamp(0.46 + 0.24 * oval.y - 0.17 * oval.x + 0.08 * cos(6.0 * oval.x + p_phase), 0.0, 1.0);
  float metal = mix(face, 0.13 + 0.8 * rim * ring, smoothstep(0.73, 0.76, r));
  float slot = min(length(q - vec2(0.0, -0.208)) - 0.073,
    max(abs(q.x) - 0.031 + 0.17 * (q.y + 0.24), abs(q.y + 0.31) - 0.091));
  metal = mix(metal, 0.97, stroke(slot - 0.014, 0.019));
  metal *= 1.0 - 0.96 * fillw(slot, 0.06);
  vec2 screw = vec2(q.x, abs(q.y) - 0.536);
  float head = length(screw);
  metal = mix(metal, 0.62 + 6.0 * screw.y, fillw(head - 0.041, 0.07));
  metal *= 1.0 - 0.87 * fillw(max(head - 0.034, abs(screw.y + 0.41 * screw.x) - 0.008), 0.03);

  vec2 pivot = uv - vec2(-0.5, 0.135);
  float hub = length(pivot);
  float spoke = 0.5 + 0.5 * dot(pivot / max(hub, 0.001), vec2(-0.6, 0.8));
  float turn = 0.5 + 0.5 * cos((hub - 0.2) * 89.0);
  metal = mix(metal, 0.09 + 0.86 * mix(spoke, 1.0 - spoke, turn), fillw(hub - 0.232, 0.16));
  float x = clamp(uv.x, -0.5, 0.737);
  float t = (x + 0.5) / 1.237;
  float h = 0.135 + p_curl * (smoothstep(0.5, 1.0, t) - 0.38 * sin(3.14159 * t));
  float w = p_grip * (0.72 + 0.36 * smoothstep(0.23, 0.46, t) + 0.18 * smoothstep(0.79, 0.97, t));
  float y = (uv.y - h) / w;
  float handle = length(vec2(uv.x - x, uv.y - h)) - w;
  float barrel = 0.26 + 0.18 * y + 0.32 * smoothstep(0.02, 0.22, y)
    + 0.33 * exp(-60.0 * (y - 0.56) * (y - 0.56)) + 0.47 * exp(-95.0 * (y + 0.69) * (y + 0.69));
  float cut = (0.5 + 0.5 * cos(6.28318 * p_ribs * (t - 0.21) / 0.19));
  float cuff = smoothstep(0.19, 0.21, t) * (1.0 - smoothstep(0.39, 0.41, t));
  barrel *= 1.0 - 0.78 * cut * cuff;
  barrel *= 1.0 - 0.76 * stroke(uv.x - 0.652, 0.024);
  barrel *= 1.0 - 0.65 * smoothstep(0.0, w, uv.x - x);
  metal = mix(metal * (1.0 - 0.55 * fillw(handle - 0.029, 0.04)), barrel, fillw(handle, 0.065));
  d = min(d, handle);
  float coverage = fillw(d, 0.16);
  if (p_polish > 0.5) {
    float sweep = uv.x - 0.26 * uv.y - p_travel;
    float beam = abs(sweep) / p_beam;
    float streak = max(1.0 - smoothstep(0.08, 1.0, beam), 0.72 * (1.0 - smoothstep(0.02, 0.14, abs(beam - 1.24))));
    float catchLight = clamp(0.2 + 0.86 * metal, 0.0, 1.0);
    float lit = streak * catchLight * (1.0 - fillw(slot, 0.055)) * (1.0 - 0.74 * cuff * cut * fillw(handle, 0.06));
    if (p_polish > 1.5) lit *= 0.81 * sin(3.14159 * U);
    vec3 reflection = mix(mix(c0, c1, streak), c2, smoothstep(0.54, 0.95, lit));
    return vec4(reflection, coverage * (EDGE > 0.2 ? lit : smoothstep(0.42, 0.49, lit)));
  }
  vec3 shade = mix(0.18 * c0, 0.72 * c1, p_tinted);
  vec3 brass = mix(shade, c0, clamp(metal * 1.36, 0.0, 1.0));
  brass = mix(brass, c2, smoothstep(0.68, 1.0, metal) * 0.82);
  return vec4(inked(brass, d * 2.6), coverage);
}`,
});

export const bevelStar = defineShape({
  name: 'brass-handle-star',
  about: 'A pin of light with four long concave points and a short crossing pair of rays.',
  params: { waist: 0.16 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 a = abs(uv);
  float r = length(uv);
  float d = min(a.x, a.y) - max(0.47 * PIXEL, p_waist * pow(max(0.0, 1.0 - r), 2.25) + 0.018);
  float crossRay = abs(uv.x + uv.y) * 0.707 - 0.045 * max(0.0, 1.0 - 2.0 * r);
  d = min(max(d, r - 0.93), max(crossRay, r - 0.43));
  float alpha = max(fillw(d, 0.08), EDGE * 0.55 * halo(r, 0.56));
  return vec4(mix(c2, mix(c1, c0, smoothstep(0.23, 0.82, r)), smoothstep(0.06, 0.31, r)), alpha);
}`,
});
