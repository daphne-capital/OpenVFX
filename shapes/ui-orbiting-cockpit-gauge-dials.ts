import { defineShape } from '../core/define.ts';

export const cockpitTrack = defineShape({
  name: 'cockpit-orbit-track',
  about: 'A circular course line with tapered chase bands and an outer line of bearing marks.',
  params: { angle: 0, count: 4, width: 0.016 },
  glsl: `vec4 shape(vec2 uv) {
    float r = length(uv);
    float a = atan(uv.y, uv.x + 0.00001) - p_angle;
    float sector = fract(a * p_count / 6.2831853);
    float taper = 1.0 - smoothstep(0.18, 0.84, sector);
    float line = stroke(r - 0.8, p_width);
    float wake = stroke(r - 0.855, p_width * (0.65 + 1.7 * taper)) * step(0.08, sector) * step(sector, 0.74);
    float ticks = stroke(r - 0.748, p_width * 1.75) * step(0.86, fract(sector * 10.0));
    vec3 paint = mix(c0, mix(c1, c2, taper), wake);
    return vec4(paint, max(max(line, wake), ticks));
  }`,
});

export const cockpitGauge = defineShape({
  name: 'cockpit-orbit-gauge',
  about: 'Recessed instrument with a machined lip, major and minor divisions, a warning sector and a reading window.',
  params: { divisions: 8, limit: 1.26, readout: 0.5 },
  glsl: `vec4 shape(vec2 uv) {
    float r = length(uv);
    float a = atan(uv.x, uv.y + 0.00001);
    float scale = (a + 2.35) / 4.7;
    float div = scale * p_divisions;
    float major = abs(fract(div + 0.5) - 0.5);
    float minor = abs(fract(2.0 * div + 0.5) - 0.5);
    float lit = clamp(0.5 + 0.45 * uv.y - 0.3 * uv.x, 0.0, 1.0);
    vec3 paint = c1 * (0.22 + 0.24 * lit);
    float lip = fillw(abs(r - 0.85) - 0.064, 0.14);
    paint = mix(paint, mix(c1, c0, 0.24 + 0.76 * lit), lip);
    paint = mix(paint, c0, stroke(r - 0.768, 0.023));
    float range = step(abs(a), 2.39);
    float redline = range * step(p_limit, a) * stroke(r - 0.702, 0.095);
    paint = mix(paint, c2, redline);
    float tick = fillw(max(abs(r - 0.585) - 0.126, major * 0.39 - max(0.052, PIXEL * 0.49)), 0.09);
    float shortTick = fillw(max(abs(r - 0.647) - 0.05, minor * 0.18 - 0.018), 0.05);
    paint = mix(paint, c0, range * max(tick, shortTick));
    vec2 box = abs(uv - vec2(0.0, -0.485));
    float slot = max(box.x - 0.28, box.y - 0.086);
    paint = mix(paint, c1, fillw(slot, 0.17));
    float bars = step(0.22, fract((uv.x + 0.26) * 9.6)) * step(uv.x, p_readout * 0.52 - 0.25);
    paint = mix(paint, c2, bars * fillw(slot + 0.028, 0.08));
    float d = r - 0.936;
    return vec4(inked(paint, d), fillw(d, 0.15));
  }`,
});

export const cockpitPointer = defineShape({
  name: 'cockpit-orbit-pointer',
  about: 'Tapered sweep hand with a counterweight and a bright central pivot.',
  params: { length: 0.68 },
  glsl: `vec4 shape(vec2 uv) {
    float w = max(0.087 - 0.053 * uv.y, PIXEL * 0.56);
    float blade = max(abs(uv.x) - w, max(-0.245 - uv.y, uv.y - p_length));
    float r = length(uv);
    vec3 paint = mix(c0, c1, smoothstep(0.23, 0.47, uv.y));
    paint = mix(paint, c2, fillw(r - 0.143, 0.15));
    paint = mix(paint, c0, fillw(r - 0.079, 0.08));
    return vec4(paint, fillw(min(blade, r - 0.143), 0.10));
  }`,
});

export const flightReference = defineShape({
  name: 'cockpit-flight-reference',
  about: 'A fixed wing symbol against a banking pitch ladder with a split horizon.',
  params: { bank: 0 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 q = rot2(p_bank) * uv;
    float y = abs(q.y);
    float x = abs(q.x);
    float horizon = max(abs(x - 0.71) - 0.2, y - max(0.055, PIXEL * 0.55));
    float ladder = max(abs(y - 0.34) - 0.046, x - 0.32);
    float upper = max(abs(y - 0.56) - 0.043, x - 0.18);
    float lines = min(horizon, min(ladder, upper));
    float wingX = abs(uv.x);
    float wing = max(abs(uv.y - clamp(wingX - 0.095, 0.0, 0.13) + 0.09) - 0.078, wingX - 0.46);
    float hub = length(uv) - 0.095;
    float body = min(wing, hub);
    vec3 paint = mix(c0, mix(c1, c2, fillw(hub, 0.1)), fillw(body, 0.1));
    return vec4(paint, fillw(min(lines, body), 0.08));
  }`,
});
