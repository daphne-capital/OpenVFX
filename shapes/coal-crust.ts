import { defineShape } from '../core/define.ts';

// Two passes share the same field so the ash catches on the raised faces before it fills the cracks.
export const coalCrust = defineShape({
  name: 'coal-crust',
  about: 'A fractured bed of embers or the powder crust spreading across its facets.',
  params: { grain: 3.6, front: 0, roughness: 0.3, heat: 1, ash: 0, tint: 1, key: 0, clear: 0 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = uv + vec2(p_key, -p_key);
  float grit = vnoise(q * 47.0);
  float lump = vnoise(q * 8.0);
  vec2 stone = uv * vec2(1.0, 0.77) * p_grain + vec2(p_key) + 0.09 * vec2(lump, grit);
  vec2 cell = floor(stone);
  vec2 local = fract(stone);
  float first = 4.0;
  float second = 4.0;
  float id = 0.0;
  vec2 face = vec2(0.0);
  for (int j = -1; j <= 1; j++) {
    for (int i = -1; i <= 1; i++) {
      vec2 tile = vec2(float(i),float(j));
      vec2 h = cell + tile;
      vec2 delta = local - tile - 0.22 - 0.56 * vec2(hash21(h),hash21(h + 9.71));
      float r = dot(delta,delta);
      if (r < first) {
        second = first;
        first = r;
        face = delta;
        id = hash21(h + 3.4);
      } else {
        second = min(second,r);
      }
    }
  }
  float seam = sqrt(second) - sqrt(first);
  float bank = length(uv) - 0.79 + 0.17 * (lump - 0.5) + 0.19 * (sqrt(first) - 0.4) + 0.045 * (grit - 0.5);
  float d = max(bank, p_clear - 0.58 * lump - 0.28 * id - 0.14 * grit);
  float ridge = dot(face,vec2(-0.5,0.8));
  float run = uv.x + 0.21 * uv.y + p_roughness * (1.4 * (lump - 0.5) + 0.55 * (grit - 0.5) + id - 0.5);
  float boundary = run - p_front + 0.16 * (1.0 - smoothstep(0.01,0.32,seam));
  float light = clamp(0.45 + ridge + 0.33 * (grit - 0.5) + 0.33 * (id - 0.5),0.0,1.0);
  if (p_ash > 0.5) {
    float pits = 0.09 - seam - 0.15 * grit + 0.06 * (lump - 0.5);
    d = max(max(d,boundary),pits);
    float chalk = (0.18 + 0.73 * light) * (0.32 + 0.68 * smoothstep(0.01,0.23,seam));
    chalk += 0.13 * smoothstep(-0.055,0.0,boundary);
    vec3 dust = mix(mix(c1,c0,0.2),c2,clamp(chalk,0.0,1.0));
    dust *= 0.45 + 0.32 * lump + 0.29 * grit;
    float grey = 0.3 * dust.r + 0.59 * dust.g + 0.11 * dust.b;
    dust = mix(vec3(grey),dust,p_tint);
    return vec4(inked(dust,3.0*d),fillw(d,0.09));
  }
  float pulse = 0.91 + 0.09 * sin(13.0 * U + 24.0 * id);
  float burn = p_heat * pulse * (0.38 + 0.84 * lump) * (0.3 + 0.7 * smoothstep(-0.2,0.15,boundary));
  float fire = burn * (1.0 - smoothstep(0.0,0.48,seam)) + 0.13 * light;
  vec3 charred = c1 * (0.1 + 0.36 * light);
  vec3 hot = mix(charred,c0,smoothstep(0.14,0.74,fire));
  hot = mix(hot,c2,smoothstep(0.6,1.05,fire));
  return vec4(inked(hot,2.0*d),fillw(d,0.12));
}`,
});
