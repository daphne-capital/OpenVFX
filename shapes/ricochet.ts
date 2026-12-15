// Metallic scrape flash for a ricocheting bullet: a sharp, one-sided hot core glint at the contact point
// with a swept forward lance along the bounce direction and a crisp surface-graze flare.
import { defineShape } from '../core/define.ts';

/**
 * Hard asymmetric ricochet flash centred at the scrape point (uv = 0,0) and pointing along +x (rotate the layer
 * to the reflected bounce angle).
 * `scale` 0..1 controls overall extent (take to 0 to end cleanly on flat themes without alpha ghosts);
 * `sharp` controls the forward wedge/lance stretch; `bloom` controls soft-theme halo strength.
 * c0 is the hot blinding core, c1 the bright metallic primary rim, c2 the outer grazing accent.
 */
export const ricochetFlash = defineShape({
  name: 'ricochet-flash',
  about: 'A sharp, one-sided metallic glance flash elongated along the ricochet direction.',
  params: {
    scale: 1,
    sharp: 1,
    bloom: 0.85,
  },
  glsl: `float segDist(vec2 p, vec2 a, vec2 b, out float along) {
  vec2 pa = p - a;
  vec2 ba = b - a;
  float h = clamp(dot(pa, ba) / max(dot(ba, ba), 1e-6), 0.0, 1.0);
  along = h;
  return length(pa - ba * h);
}

vec4 shape(vec2 uv) {
  float sc = max(p_scale, 0.0);
  float vis = step(0.004, sc) * (1.0 - smoothstep(0.84, 0.96, length(uv)));

  // 1. Forward reflected spark-lance shooting out along +x from the scrape origin.
  float tFwd;
  float dFwd = segDist(uv, vec2(-0.10 * sc, 0.0), vec2(0.80 * sc * p_sharp, 0.0), tFwd);
  float wFwd = sc * mix(0.26, 0.02, pow(tFwd, 0.7));
  float lance = dFwd - wFwd;

  // 2. Crisp surface-graze cross glint right at the metal contact point, slightly swept forward.
  float tCross;
  float dCross = segDist(uv, vec2(-0.08 * sc, -0.54 * sc), vec2(0.08 * sc, 0.54 * sc), tCross);
  float cMid = 1.0 - abs(tCross - 0.5) * 2.0;
  float wCross = sc * (0.024 + 0.16 * cMid * cMid);
  float crossD = dCross - wCross;

  // 3. Hot diamond contact core where the bullet kisses steel.
  vec2 cp = vec2((uv.x - 0.05 * sc) * 0.88, uv.y * 1.12);
  float coreD = (abs(cp.x) + abs(cp.y)) * 0.76 - 0.34 * sc;

  float dOuter = min(coreD, min(lance, crossD));
  float dInner = min(coreD + 0.12 * sc, min(dFwd - wFwd * 0.52, dCross - wCross * 0.48));

  float bodyA = fillw(dOuter, max(sc * 0.44, 0.08)) * vis;
  float coreA = fillw(dInner, max(sc * 0.30, 0.06)) * vis;
  float haloA = EDGE * p_bloom * 0.75 * halo(max(dOuter, 0.0), 0.22 * sc + 0.04) * vis;

  vec3 rimCol = inked(mix(c2, c1, smoothstep(-0.1, 0.35, uv.x)), dOuter);
  vec3 bodyCol = mix(rimCol, c0, clamp(coreA * 1.2, 0.0, 1.0));
  float a = max(bodyA, haloA);
  vec3 rgb = mix(c1, bodyCol, clamp(bodyA / max(a, 1e-4), 0.0, 1.0));
  return vec4(rgb, a);
}`,
});
