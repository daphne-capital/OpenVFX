import { defineShape } from '../core/define.ts';

export const leatherFinish = defineShape({
  name: 'leather-finish',
  about: 'A bevelled hide tag with saddle stitch, grain ridges and a drying wax reflection.',
  params: { height: 0.57, stitches: 16, grain: 22, width: 0.46, slope: 0.38, offset: 0, layer: 0, polish: 0, dyed: 0 },
  glsl: `vec4 shape(vec2 uv) {
  // A clipped shoulder at the eyelet end and a narrow bevel around the cut edge.
  vec2 q = abs(uv) - vec2(0.84, p_height - 0.1);
  float box = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - 0.1;
  float shoulder = (abs(uv.y) - uv.x - p_height - 0.62) * 0.7071;
  float rim = max(box, shoulder);
  float eye = length(uv + vec2(0.68, 0.0)) - 0.09;
  float d = max(rim, -eye);
  vec2 grainPos = uv * vec2(0.87, 1.31) * p_grain + PLAY * 19.0;
  float pebble = vnoise(grainPos + vnoise(grainPos * 0.46));
  float pores = vnoise(grainPos * 2.8);
  float ridge = smoothstep(0.32, 0.57, pebble) - smoothstep(0.57, 0.72, pebble);
  float crease = abs(uv.y + 0.26 * uv.x + 0.07 * sin(uv.x * 5.0) - 0.12 + 0.04 * pebble);
  float worn = 0.47 + 0.25 * uv.y + 0.23 * pebble + 0.09 * pores;
  vec3 hide = mix(c0, c1, worn) * (0.43 + 0.115 * ridge + 0.09 * pores);
  if (p_dyed > 0.5) {
    // Dye pools in the troughs; the rubbed crowns pick up the accent instead.
    vec3 dye = mix(c0, c1, smoothstep(0.29, 0.65, pebble));
    hide = mix(dye, c2, 0.68 * ridge) * (0.69 + 0.21 * pores);
  }
  hide *= 0.73 + 0.27 * smoothstep(0.0, 0.04, crease);
  if (p_layer < 0.5) {
    float edge = smoothstep(-0.09, -0.035, d);
    float emboss = smoothstep(0.006, 0.025, abs(rim + 0.166));
    hide *= 0.67 + 0.33 * emboss;
    hide = mix(hide, mix(c0, c2, 0.27) * 0.48, edge);
    hide += c1 * (0.22 * (1.0 - smoothstep(0.0, 0.021, abs(d + 0.053))));
    return vec4(inked(hide, d), fillw(d, 0.18));
  }
  if (p_layer < 1.5) {
    float along = abs(uv.y) - abs(uv.x) > p_height - 0.94 ? uv.x : uv.y;
    if (shoulder > box) along = (uv.x + abs(uv.y)) * 0.7071;
    float pitch = 1.88 / p_stitches;
    float stepPos = (fract(along / pitch + 0.5) - 0.5) * pitch;
    float line = rim + 0.113 + 0.19 * stepPos;
    float stitch = length(vec2(max(0.0, abs(stepPos) - pitch * 0.23), line)) - 0.012;
    float seam = min(stitch, abs(eye - 0.036) - 0.018);
    vec3 thread = mix(c0, c1, 0.54 + 0.31 * sin(120.0 * along));
    return vec4(mix(thread, c2, smoothstep(0.0, 0.013, seam)), fillw(seam - 0.004, 0.025));
  }
  // No travelling light: grain breaks up the outer reflection as its footprint contracts.
  float axis = uv.y - p_slope * uv.x - p_offset + 0.07 * sin(4.2 * uv.x);
  float pool = length(vec2((uv.x - 0.06) * 1.08, axis / p_width));
  float dry = 0.22 * (pebble - 0.5) + 0.13 * (pores - 0.5);
  float border = max(d + 0.16, 0.08 - eye);
  float feather = 1.0 - smoothstep(-0.15, 0.0, border);
  float strength = sqrt(p_polish);
  float shade = pool + dry - strength;
  if (p_layer < 2.5) {
    float soft = 1.0 - smoothstep(-0.84, 0.04, shade);
    vec3 wax = mix(c0, c1, 0.7 + 0.19 * pebble);
    wax = mix(wax, c2, 0.25 + ridge * 0.16);
    float coverage = soft * strength * (0.78 + 0.2 * ridge) * feather;
    if (EDGE < 0.2) {
      wax = mix(hide, wax, soft * strength * (0.68 + 0.25 * ridge) * feather);
      coverage = fillw(max(border + 0.026, shade + 0.12), 0.06);
    }
    return vec4(wax, coverage * step(0.001, p_polish));
  }
  float fleck = max(border, max(pool + dry - strength * 0.76, 0.77 - ridge * 0.54 - 0.56 * pores));
  vec3 shine = mix(mix(c0, c2, pebble), c1, 0.72);
  return vec4(shine, fillw(fleck, 0.028) * (EDGE < 0.2 ? 1.0 : strength) * step(0.001, p_polish));
}`,
});
