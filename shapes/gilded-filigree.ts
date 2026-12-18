import { defineShape } from '../core/index.ts';

// Fold the sheet into pairs of facing scrolls. The wear field stays in sheet
// coordinates, so a pit can eat across neighbouring folds without repeating.
export const gildedFiligree = defineShape({
  name: 'gilded-filigree',
  about: 'Chased gold leaf with scrolls, pierced buds and a pitted advancing edge.',
  params: { petals: 6, width: 1, curl: 1, grain: 12, wear: 0, heart: 0 },
  glsl: `vec4 shape(vec2 uv) {
    float r = length(uv);
    float h = 3.14159265 / p_petals;
    float a = abs(mod(atan(uv.y, uv.x + 0.00001) + h, 2.0 * h) - h);
    vec2 q = r * vec2(cos(a), sin(a) * (0.523599 / h));
    float w = 0.022 * p_width + 0.16 * PIXEL;
    float d;
    if (p_heart > 0.5) {
      float petal = length((q - vec2(0.148, 0.0)) * vec2(0.48, 1.0));
      float rose = abs(petal - 0.049) - w * 0.86;
      d = min(rose, min(r - 0.063, abs(r - 0.27) - w * 0.72));
    } else {
      vec2 v = q - vec2(0.513, 0.139 * p_curl);
      float phase = atan(v.x, -v.y + 0.00001) * 0.159155;
      float radius = (0.142 - 0.088 * phase) * p_curl;
      float volute = min(abs(length(v) - radius), abs(length(v) - radius + 0.088 * p_curl));
      float scroll = max(volute - w, 0.302 - r);
      float stem = max(q.y - w * 0.68, abs(q.x - 0.51) - 0.247);
      float t = clamp((q.x - 0.594) / 0.336, 0.0, 1.0);
      float leaf = 0.102 * sin(t * 3.141593) * (1.25 - 0.58 * t);
      float bud = max(abs(q.y - leaf) - w * (1.4 - 0.6 * t), abs(q.x - 0.762) - 0.168);
      float lace = abs(r - (0.628 + 0.14 * cos(a * p_petals))) - 0.73 * w;
      float bead = length(vec2(r - 0.589, (h - a) * r)) - w * 1.84;
      d = min(min(scroll, stem), min(bud, min(lace, bead)));
    }
    vec2 grain = uv * p_grain + vec2(17.0, 11.0) * PLAY;
    float pit = 0.64 * vnoise(grain) + 0.36 * vnoise(grain * 3.4);
    float front = 0.48 + 0.31 * uv.x + 0.13 * uv.y + (pit - 0.5) * 0.85 - p_wear;
    float edge = max(d, -0.28 * front);
    float tarnish = 1.0 - smoothstep(0.0, 0.24, front);
    float facet = 0.5 + 0.5 * sin(17.0 * (uv.y - uv.x * 0.45) + 3.0 * pit - 5.0 * U);
    float lip = smoothstep(-0.022, 0.0, d);
    vec3 bevel = mix(c0 * (0.68 + 0.32 * pit), c2, 0.48 * lip + 0.13 * (1.0 - facet));
    vec3 foil = mix(bevel, c1, 0.74 * facet * facet * (1.0 - 0.55 * lip));
    foil *= 1.0 - 0.27 * lip;
    vec3 oxide = mix(c0 * 0.38, c2, smoothstep(0.12, 0.58, pit));
    return vec4(inked(mix(foil, oxide, tarnish), edge * 4.0), fillw(edge, 0.045));
  }`,
});
