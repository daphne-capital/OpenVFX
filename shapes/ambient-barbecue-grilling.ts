// A halo of curling smoke: up to three loose concentric rings whose edges wander and whose thickness drifts.
import { defineShape } from '../core/define.ts';

/**
 * Smoke rings round a point. radius, gap, width and wobble are fractions of the quad's half-size. `rings` says how
 * many rings show (a fraction fades the last one in). The edges wander with noise that moves in a circle as `ph`
 * goes 0 to 1, so a layer that loops once per period closes exactly. c0 is the smoke, c1 its pale hot line, c2 the
 * outer ring.
 */
export const smokeHalo = defineShape({
  name: 'barbecue-smoke-halo',
  about: 'Loose concentric smoke rings with wandering edges and uneven thickness; ph 0 to 1 is one seamless cycle.',
  params: { radius: 0.5, gap: 0.15, width: 0.08, wobble: 0.04, lobes: 2.5, rings: 2, ph: 0 },
  glsl: `vec4 shape(vec2 uv) {
  float r = length(uv);
  vec2 dir = uv / max(r, 0.0001);
  float t = p_ph * 6.2831853;
  vec2 drift = vec2(cos(t), sin(t)) * 0.9;
  float soft = smoothstep(0.15, 0.35, EDGE);
  float cover = 0.0;
  vec3 rgb = c0;
  for (int k = 0; k < 3; k++) {
    float fk = float(k);
    float wk = clamp(p_rings - fk, 0.0, 1.0);
    float wScale = mix(wk, 1.0, soft);
    float aScale = mix(step(0.08, wk), wk, soft);
    vec2 q = dir * p_lobes + drift + vec2(fk * 7.3, fk * 3.1);
    float n = vnoise(q) - 0.5;
    float m = vnoise(q * 1.7 + 11.0 + drift.yx);
    float w = p_width * wScale * (1.0 - 0.18 * fk) * (0.6 + 0.8 * m);
    float rk = p_radius + fk * p_gap + n * 2.0 * p_wobble;
    float d = abs(r - rk) - w * 0.5;
    // Soft themes see the smoke thin and thicken; flat themes get one solid band with a wandering edge.
    float dens = mix(1.0, 0.72 + 0.28 * m, EDGE);
    float vis = mix(step(max(PIXEL * 0.9, 0.008), w), smoothstep(0.0, 0.004, w), soft);
    float a = (fill(d) * dens + EDGE * 0.35 * halo(max(d, 0.0), w * 1.3 + 0.03) * clamp(w / 0.035, 0.0, 1.0)) * aScale * vis;
    float hot = 1.0 - clamp(abs(r - rk) / max(w * 0.5, 0.001), 0.0, 1.0);
    vec3 base = k == 0 ? mix(c0, c1, hot * 0.75) : (k == 1 ? mix(c2, c1, hot * 0.3) : mix(c0, c1, hot * 0.25));
    float inkD = d * max(1.0, 0.1 / max(w, 1e-4));
    vec3 col = inked(base, inkD);
    rgb = a > cover ? col : rgb;
    cover = max(cover, a);
  }
  return vec4(rgb, cover);
}`,
});
