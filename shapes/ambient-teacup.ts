// A teacup on its saucer whose glaze washes through a colour that is not there.
import { defineShape } from '../core/define.ts';

/**
 * A side-on teacup, handle on the right, seen a little from above so its opening is an ellipse. It starts in the hot
 * colour c1 (the near-white of fresh glaze); a wash of c0 blooms down from the rim, reaching a share `reach` of the way
 * to the saucer, and deepens toward c2 by `deep`. A sheen of c1 sweeps across the bowl `shine` strong, and a halo of c0
 * sits round the whole cup `halo` strong (soft styles only). Flat styles take the wash in hard bands.
 */
export const teacup = defineShape({
  name: 'teacup',
  about: 'A teacup on a saucer: glaze that washes from c1 through c0 to c2 down from the rim, with a sweeping sheen and a halo.',
  params: { wash: 1, reach: 1, deep: 0.6, shine: 0.6, halo: 0.6 },
  glsl: `float sdEll(vec2 p, vec2 r) {
  float k0 = length(p / r);
  float k1 = length(p / (r * r));
  return k0 * (k0 - 1.0) / max(k1, 1e-4);
}
vec4 shape(vec2 uv) {
  // The cup fills the middle of the quad, leaving room for its halo before the quad's edge.
  vec2 p = uv * 1.4;
  vec2 q = vec2(p.x, (p.y - 0.22) * 1.15);
  float dBowl = max(length(q) - 0.52, p.y - 0.22);
  float dOpen = sdEll(p - vec2(0.0, 0.22), vec2(0.52, 0.1));
  vec2 fp = abs(p - vec2(0.0, -0.27)) - vec2(0.15, 0.05);
  float dFoot = length(max(fp, 0.0)) + min(max(fp.x, fp.y), 0.0) - 0.02;
  float dSauc = sdEll(p - vec2(0.0, -0.36), vec2(0.8, 0.1));
  vec2 hp = p - vec2(0.56, 0.07);
  float dHand = max(abs(length(hp) - 0.18) - 0.035, -hp.x - 0.1);
  float d = min(min(min(dBowl, dOpen), dFoot), min(dSauc, dHand));

  // How far down the cup, 0 at the rim and 1 at the saucer; the wash front moves down it.
  float h = clamp((0.3 - p.y) / 0.75, 0.0, 1.0);
  float front = -0.25 + p_wash * (0.25 + p_reach * 1.1);
  float n = vnoise(p * 6.0 + vec2(0.0, T * 0.5)) - 0.5;
  float cover = smoothstep(h - 0.12, h + 0.12, front + 0.2 * n);
  float bands = 1.0 - smoothstep(0.1, 0.3, EDGE);
  cover = mix(cover, floor(cover * 3.0 + 0.5) / 3.0, bands);

  vec3 col = c1;
  col = mix(col, c0, cover);
  float shade = smoothstep(0.55, 1.0, length(q) / 0.52 - p.x * 0.35);
  float deepen = cover * p_deep * (0.25 + 0.75 * smoothstep(0.0, 0.8, h)) + 0.3 * cover * shade;
  deepen = mix(deepen, floor(deepen * 3.0 + 0.5) / 3.0, bands);
  col = mix(col, c2, clamp(deepen, 0.0, 1.0));

  // The tea inside the opening, and the lit lip round it.
  float dIn = sdEll(p - vec2(0.0, 0.215), vec2(0.45, 0.074));
  col = mix(col, c2, fill(dIn) * (0.55 + 0.4 * cover));
  float lip = 1.0 - smoothstep(0.0, 0.03, abs(dOpen));
  col = mix(col, c1, lip * (0.35 + 0.65 * cover) * step(-0.001, -dOpen + 0.03));

  // A sheen sweeping across the bowl.
  float s = p.x * 0.8 + p.y * 0.5 - (U * 2.4 - 0.9);
  float sheen = exp(-s * s * 40.0) * cover * step(dBowl, 0.0);
  sheen = mix(sheen, step(0.5, sheen), bands);
  col = mix(col, c1, clamp(sheen * p_shine, 0.0, 1.0));

  float body = fill(d);
  float haloA = EDGE * 0.5 * p_halo * halo(max(d, 0.0), 0.3);
  float a = max(body, haloA);
  return vec4(mix(c0, inked(col, d), clamp(body / max(a, 1e-4), 0.0, 1.0)), a);
}`,
});
