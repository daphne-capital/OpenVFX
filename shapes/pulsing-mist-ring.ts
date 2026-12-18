import { defineShape } from '../core/index.ts';

// Two moving scales of noise follow a closed path in the noise field. Sample
// on the unit circle so the rolls meet without a join at the angle wrap.
export const mistBank = defineShape({
  name: 'pulsing-mist-bank',
  about: 'An annular bank of vapour with a folded inner edge and detached wisps.',
  params: { width: 0.12, curl: 0.8, count: 9, drift: 1, fringe: 0, crest: 1 },
  glsl: `vec4 shape(vec2 uv) {
    float r = length(uv);
    vec2 n = uv / max(r, 0.001);
    float a = 6.2831853 * U;
    vec2 tide = vec2(cos(a), sin(a)) * p_drift;
    vec2 q = n * (p_count * 0.33) + vec2(7.0, 13.0) * PLAY;
    float offset = (r - 0.64) / p_width;
    vec2 tangent = vec2(-n.y, n.x);
    float roll = vnoise(q + tide * 0.64 + (n * 0.36 + tangent * 0.19) * offset);
    vec2 bend = tangent * (roll - 0.5);
    vec2 fold = q * 1.91 + n * offset + tide + 1.7 * bend;
    float lace = fbm(fold + vec2(roll, -roll));
    float foam = vnoise(2.8 * fold + 3.0 * lace - tide);
    float billow = (roll - 0.5) * 0.98 + (lace - 0.5) * 0.83 + (foam - 0.5) * 0.22;
    float axis = 0.64 + p_width * p_curl * billow;
    float body = r - axis;
    float w = p_width * (0.44 + 0.67 * lace + 0.26 * roll);
    float flatness = 1.0 - step(0.21, EDGE);
    if (p_fringe > 0.5) {
      float lip = body - p_width * (1.01 + 0.41 * roll + 0.17 * foam);
      float tatter = (0.62 * roll + 0.38 * lace - 0.39) * 1.52;
      float d = abs(lip) - p_width * tatter;
      float reach = 1.0 - smoothstep(0.88, 0.995, r);
      float veil = halo(max(d, 0.0), 0.68 * p_width) * smoothstep(-0.22, 0.48, tatter) * reach;
      d = max(d, r - (0.92 + 0.045 * lace));
      vec3 tint = mix(c1, c0, smoothstep(0.24, 0.8, lace));
      return vec4(mix(tint, c2, 0.24 * roll), mix(veil * (0.27 + 0.27 * p_crest), fillw(d, 0.13), flatness));
    }
    float d = abs(body) - w;
    float density = 1.0 - smoothstep(0.0, 1.62, abs(body) / w);
    float ridge = smoothstep(0.16, 0.88, lace + 0.24 * foam - 0.13 * offset);
    float pearl = clamp(density * 0.62 + ridge * 0.59 - 0.22, 0.0, 1.0);
    vec3 tint = mix(c1, c0, smoothstep(0.0, 0.52, pearl));
    tint = mix(tint, c2, smoothstep(0.31, 0.94, pearl));
    float haze = halo(max(d, 0.0), 0.68 * p_width);
    float opacity = (0.22 * haze + 0.77 * density) * (0.58 + 0.42 * p_crest);
    return vec4(mix(tint, inked(tint, d * 2.5), flatness), mix(opacity, fillw(d, 0.24), flatness));
  }`,
});

export const mistSeam = defineShape({
  name: 'pulsing-mist-seam',
  about: 'A pale circular thread with two tapering glints travelling around its inner lip.',
  params: { width: 0.016, crest: 1, drift: 1 },
  glsl: `vec4 shape(vec2 uv) {
    float a = 6.2831853 * (PLAY + U);
    float r = length(uv);
    vec2 n = uv / max(0.001, r);
    float sweep = dot(n, vec2(cos(a), sin(a)));
    float light = mix(0.52, sweep * sweep, p_drift);
    float w = p_width * (0.64 + 0.76 * light);
    float d = r - 0.64;
    float line = stroke(d, w);
    float gleam = stroke(d + 1.84 * p_width, w * 0.54) * smoothstep(0.72, 0.99, light);
    vec3 tint = mix(c0, c1, 0.48 + 0.46 * light);
    float alpha = max(line, gleam);
    if (EDGE > 0.2) alpha = max(alpha, 0.49 * halo(abs(d), 2.2 * w)) * (0.52 + 0.46 * p_crest);
    return vec4(tint, alpha);
  }`,
});
