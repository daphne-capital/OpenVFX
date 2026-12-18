import { defineShape } from '../core/define.ts';

export const eveningSky = defineShape({
  name: 'column-evening-sky',
  about: 'A sun descending through long wind-combed clouds towards two distant headlands.',
  params: { drift: 0, height: 0, offset: 0.23, sun: 0.3 },
  glsl: `vec4 shape(vec2 uv) {
  float y = uv.y + 0.32;
  float d = max(length(uv) - 0.94, -y - 0.015);
  vec2 v = uv - vec2(p_offset, p_height);
  float disk = length(v) - p_sun;
  float heat = 1.0 - smoothstep(0.0, 0.67, max(disk, 0.0));
  vec3 sky = mix(c0, c2, 0.68 * smoothstep(0.01, 0.93, y));
  sky = mix(sky, mix(c1, c2, 0.18) * 0.77, smoothstep(0.41, 1.16, y));
  sky = mix(sky, c0, heat * 0.55);
  sky = mix(sky, c0 * (1.3 + 0.22 * v.y / p_sun), fillw(disk, 0.13));
  vec2 q = vec2(uv.x * 2.2 - p_drift, uv.y * 16.0);
  float cloud = vnoise(q) + 0.36 * vnoise(q * vec2(2.3, 2.8));
  float streak = smoothstep(0.82, 0.92, cloud) * smoothstep(0.06, 0.3, y);
  sky = mix(sky, mix(c2, c1, 0.35) * 0.83, streak * (0.78 - 0.45 * heat));
  float coast = (0.06 + 0.23 * abs(uv.x) + 0.12 * vnoise(vec2(uv.x * 9.0, 4.0))) * smoothstep(0.22, 0.91, abs(uv.x - 0.12));
  sky = mix(sky, mix(c1, c2, 0.45) * 0.58, fillw(y - coast, 0.09));
  sky = mix(sky, c1 * 0.21, fillw(y - coast * 0.59 + 0.035, 0.08));
  return vec4(inked(sky, d * 3.0), fillw(d, 0.22));
}`,
});

export const eveningWater = defineShape({
  name: 'column-evening-water',
  about: 'A broken path of reflected sunlight narrowing into a dark horizon.',
  params: { drift: 0, light: 1, offset: 0.23, sun: 0.3 },
  glsl: `vec4 shape(vec2 uv) {
  float z = -uv.y - 0.32;
  float d = max(length(uv) - 0.94, -z);
  vec2 q = vec2(uv.x * 8.0, 34.0 * log(1.0 + max(z, 0.0) * 2.1));
  float wave = vnoise(q + vec2(p_drift, -p_drift * 3.0));
  float spark = vnoise(q * vec2(2.0, 1.6) - vec2(p_drift * 2.0, 0.0));
  float path = abs(uv.x - p_offset + (wave - 0.5) * 0.32);
  float glint = 1.0 - smoothstep(0.02, p_sun * 0.63 + z * 0.42, path);
  vec3 sea = mix(c0, c1, wave * 0.45) * (0.8 - 0.57 * z);
  sea = mix(sea, c2 * 0.76, (1.0 - smoothstep(0.0, 0.28, z)) * 0.66);
  sea = mix(sea, c2, p_light * smoothstep(0.83, 1.12, glint * 0.83 + wave * 0.64 + spark * 0.32));
  return vec4(inked(sea, (length(uv) - 0.94) * 3.0), fillw(d, 0.12));
}`,
});

export const flutedColumn = defineShape({
  name: 'column-fluted-stone',
  about: 'Stepped plinth, tapered flutes, rolled neck and projecting cap picked out by side light.',
  params: { shaft: 0.18, ribs: 6, rim: 0.7, height: 0, stone: 1 },
  glsl: `vec4 shape(vec2 uv) {
  float x = uv.x + 0.21;
  float y = uv.y;
  float w = p_shaft * (1.0 - 0.10 * y);
  float side = abs(x);
  float body = max(side - w, abs(y + 0.025) - 0.635);
  float neck = max(side - 1.06 * p_shaft, abs(y - 0.57) - 0.037);
  float bell = max(side - p_shaft * (1.0 + 3.8 * (y - 0.59)), abs(y - 0.635) - 0.05);
  float top = max(side - 1.49 * p_shaft, abs(y - 0.71) - 0.041);
  float foot = max(side - 1.28 * p_shaft, abs(y + 0.642) - 0.044);
  float base = max(side - 1.58 * p_shaft, abs(y + 0.73) - 0.055);
  float ledge = min(min(neck, bell), min(top, min(foot, base)));
  float shelf = -0.75 - 0.14 * abs(x) + 0.069 * vnoise(vec2(uv.x * 13.0, p_stone));
  float outcrop = max(max(y - shelf, x - 1.76 * p_shaft + 0.45 * (y + 0.75)), length(uv) - 0.94);
  float d = max(min(min(body, ledge), outcrop), length(uv) - 0.94);
  float t = clamp(0.5 + 0.5 * x / w, 0.0, 1.0);
  float flute = fract(p_ribs * t);
  float ridge = smoothstep(0.43, 0.91, flute) + 1.0 - smoothstep(0.0, 0.15, flute);
  float grain = vnoise(uv * vec2(55.0, 27.0) + p_stone);
  float grazing = 0.28 + 0.72 * t * t;
  vec3 rock = mix(c1, c0, 0.21) * (0.07 + 0.07 * grain);
  float shine = ridge * grazing * (0.52 + 0.29 * grain) + 0.065 * t;
  if (ledge < 0.0) {
    shine = 0.03 + 0.19 * grazing * (1.0 - smoothstep(0.0, 0.02, abs(ledge)));
    shine += 0.26 * fillw(abs(y - 0.676) - 0.007, 0.035);
  }
  float edge = (1.0 - smoothstep(0.0, 0.026, abs(d))) * smoothstep(0.0, w, x);
  float glint = 1.0 - smoothstep(0.0, 0.39, abs(y - p_height));
  vec3 col = rock + mix(c0, c2, 0.6) * p_rim * (shine + edge * (0.39 + glint));
  if (outcrop < 0.0 && base > 0.0) {
    col = rock * 0.6 + c2 * 0.14 * (1.0 - smoothstep(0.0, 0.025, shelf - y));
  }
  return vec4(inked(col, d * 7.0), fillw(d, 0.09));
}`,
});
