// An organic churning pool of darkness on the floor (space: 'ground'), with undulating ink-blot edges,
// swirling internal shadow veins (c0), a menacing outer rim accent (c1), and an abyssal dark core (c2).
import { defineShape } from '../core/define.ts';

export const shadowPool = defineShape({
  name: 'shadow-pool',
  about: 'A churning dark pool on the floor with undulating shadow lobes, swirling c0 veins, a c1 rim and a c2 core.',
  params: {
    /** Outer radius as a fraction of quad half-size (keep <= 0.84 so undulating lobes stay inside the quad). */
    radius: 0.78,
    /** Swirling motion speed inside the pool (0 in reduced motion). */
    churn: 1,
    /** Lobe irregularity around the perimeter, 0..0.18. */
    lobes: 0.11,
  },
  glsl: `vec4 shape(vec2 uv) {
  float r = length(uv);
  float R = clamp(p_radius, 0.0, 0.84);
  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));
  float ang = atan(uv.y, uv.x);
  float spin = T * 1.15 * p_churn;

  // Undulating organic shadow-puddle lobes around the perimeter, seeded per play.
  float lobe = sin(ang * 5.0 + PLAY * 6.2831853 + spin) * 0.55
             + cos(ang * 3.0 - PLAY * 11.3 - spin * 0.7) * 0.45;
  float edgeR = R * (1.0 + clamp(p_lobes, 0.0, 0.18) * lobe);
  float d = r - edgeR;

  float quadGuard = 1.0 - smoothstep(0.88, 0.97, r);
  float visible = step(px * 2.0, R);
  float bodyA = fillw(d, 0.22) * visible * quadGuard;

  // Swirling shadow veins inside the abyssal pool.
  float swirlA = ang + 2.4 * (1.0 - clamp(r / max(R, 0.01), 0.0, 1.0)) - spin * 0.85;
  float vein = 0.5 + 0.5 * cos(swirlA * 4.0 + vnoise(rot2(spin * 0.3) * uv * 3.2 + PLAY * 7.0) * 3.0);
  float inPool = smoothstep(0.06, 0.72, r / max(R, 0.01));

  // Crisp menacing outer rim so the dark pool pops on dark, mid and light backgrounds and recolours cleanly.
  float rimDist = max(0.0, -d);
  float rimW = max(R * 0.16, 0.03);
  float rim = 1.0 - smoothstep(rimW * 0.35, rimW, rimDist);
  float soft = smoothstep(0.15, 0.5, EDGE);
  float outerHalo = soft * 0.35 * halo(max(d, 0.0), 0.13) * visible * quadGuard;

  // Palette: deep abyssal c2 core, sinister c0 shadow veins, menacing c1 rim accent.
  vec3 base = mix(c2, c0, (0.22 + 0.46 * pow(vein, 1.9)) * inPool);
  vec3 col = mix(base, c1, rim * 0.76);
  vec3 rgb = mix(c1, inked(col, d * 1.6), clamp(bodyA / max(max(bodyA, outerHalo), 0.001), 0.0, 1.0));
  return vec4(rgb, max(bodyA, outerHalo));
}`,
});
