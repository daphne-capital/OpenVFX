import { defineShape } from '../core/define.ts';

// All three passes use the same pose. Fold only the armour, not the light direction.
export const bossProfile = defineShape({
  name: 'breathing-boss-profile',
  about: 'A horned helm and a mantle of overlapping plates, lit along the cut edges.',
  params: { pass: 0, lift: 0, nod: 0, span: 1, horn: 0.38, rim: 0.025, glare: 1, key: 0.5, tint: 0 },
  glsl: `vec4 shape(vec2 uv) {
  float x = abs(uv.x);
  float h = uv.y - p_nod;
  float y = uv.y - p_lift * smoothstep(-0.74, 0.02, uv.y);
  float w = x / (p_span + p_lift * 0.78);
  // Sloping eye slits come to a knifepoint at the bridge of the nose.
  if (p_pass > 1.5) {
    float dx = x - 0.084;
    float dy = h - 0.262 - dx * 0.36;
    float eye = abs(dy) + abs(dx) * 0.42 - max(0.031 * p_glare, 0.91 * PIXEL);
    eye = max(eye, abs(dx) - 0.069);
    float hot = fillw(eye + 0.017, 0.025);
    return vec4(mix(c0, c1, hot), max(fillw(eye, 0.04), EDGE * 0.68 * halo(max(0.0, eye), 0.047)));
  }
  // The cheeks narrow into a pointed chin. The horns hook out and then turn up.
  float helm = max(x - 0.193 + 0.33 * abs(h - 0.308), max(h - 0.492 + 0.48 * x, 0.043 - h + 0.64 * x));
  float t = clamp((h - 0.318) / p_horn, 0.0, 1.0);
  float bow = 0.138 + 0.282 * t * (2.0 - t);
  float horn = max((abs(x - bow) - 0.097 * (1.0 - t)) * 0.74, max(0.318 - h, h - 0.318 - p_horn));
  float crown = max(abs(x - 0.109) - 0.34 * (0.56 - h), 0.393 - h);
  float head = min(helm, min(crown, horn));
  // A heavy collar, a pair of swept pauldrons and a torn cloak, anchored at the hem.
  float neck = max(w - 0.168, y - 0.205);
  float chest = max(w - 0.60 - 0.18 * y, y - 0.205 + 0.52 * w);
  float cape = max(w + 0.29 * y - 0.538, y + 0.073);
  float hem = -0.824 + 0.49 * w + 0.13 * smoothstep(0.32, 0.76, w);
  float cut = max(0.0, 0.162 - 4.1 * abs(w + 0.2 * y - 0.25));
  float cloak = max(min(neck, min(chest, cape)), hem + cut - y);
  float plate = max(max(0.24 - w, w + 0.48 * y - 0.715), max(y - 0.164 + 0.46 * abs(w - 0.5), -0.248 - y + 0.54 * (w - 0.43)));
  float spur = max(max(0.341 - w, w - 0.47 * y - 0.531), y - 0.542 * w + 0.078);
  float d = min(head, min(cloak, min(plate, spur)));
  float lip = max(abs(y + 0.225 - 0.48 * (w - 0.39)) - 0.014, max(0.37 - w, w - 0.713));
  float jaw = max(abs(h - 0.043 - 0.64 * x) - 0.012, x - 0.132);
  float collar = max(abs(y + 0.227 - 0.59 * w) - 0.018, max(w - 0.332, 0.032 - w));
  float seam = min(collar, min(lip, jaw));
  float key = clamp(0.48 + p_key * uv.x + 0.44 * y, 0.0, 1.0);
  if (p_pass < 0.5) {
    float facet = smoothstep(0.0, 0.012, w + y * 0.54 - 0.18);
    float shade = 0.055 + 0.085 * facet + 0.15 * smoothstep(-0.138, 0.0, d);
    // With an explicit palette the mantle takes the second colour and the
    // raised shoulder plates catch the third, leaving the helm in shadow.
    float shoulder = smoothstep(0.31, 0.35, w) * smoothstep(-0.28, -0.22, y);
    vec3 cloth = mix(c0, c1, 0.16 + 0.35 * facet);
    vec3 dye = mix(cloth, c2, shoulder) * (0.64 + 0.18 * facet);
    vec3 metal = mix(mix(c0, c1, key * 0.57) * shade, dye, p_tint * smoothstep(-0.04, 0.0, head));
    return vec4(inked(metal, d), fillw(d, 0.14));
  }
  float tip = 1.0 - 0.74 * smoothstep(0.78, 1.0, t);
  float band = max(PIXEL * 0.72, p_rim * (0.54 + key) * tip);
  float edge = abs(d) - band;
  float line = min(edge, max(seam, d + band));
  float light = smoothstep(-0.68, 0.32, y + 0.35 * uv.x * p_key);
  vec3 colour = mix(c1, c0, light);
  colour = mix(colour, c2, smoothstep(0.56, 1.0, key) * fillw(edge + 0.56 * band, 0.028));
  float bloom = EDGE * 0.42 * halo(max(0.0, line), min(0.068, band * 2.15));
  return vec4(colour, max(fillw(line, 0.062), bloom));
}`,
});
