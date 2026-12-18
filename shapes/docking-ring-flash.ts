import { defineShape } from '../core/index.ts';

// One sector per latch. Local x is distance along its rail, y across it.
export const dockingLatch = defineShape({
  name: 'docking-latch',
  about: 'A chamfered sliding jaw on a split annular track, with a recessed pin and a polished lip.',
  params: { jaws: 4, travel: 0, breadth: 0.14, reveal: 1 },
  glsl: `vec4 shape(vec2 uv) {
    float r = length(uv);
    float pitch = 6.2831853 / p_jaws;
    float angle = atan(uv.y, uv.x + 0.00001) + (PLAY - 0.5) * 0.28;
    float a = mod(angle + pitch * 0.5, pitch) - pitch * 0.5;
    vec2 q = vec2(cos(a), abs(sin(a))) * r;
    float span = p_breadth * p_reveal;
    float rim = max(abs(r - 0.665) - 0.048 * p_reveal, 0.032 - q.y);
    float seat = max(abs(r - 0.53) - 0.021 * p_reveal, 0.055 - q.y);
    vec2 box = abs(q - vec2(0.64 + p_travel, 0.0)) - vec2(0.175 * p_reveal, span);
    float jaw = max(max(box.x, box.y), (box.x + box.y + 0.047 * p_reveal) * 0.7071);
    float d = min(min(rim, seat), jaw);
    float x = q.x - p_travel;
    float pin = length(vec2(x - 0.725, q.y));
    vec3 rail = mix(c0, c1, step(0.68, r));
    vec3 metal = mix(c0, c1, step(0.012, -jaw) * step(0.65, x) * 0.72);
    metal = mix(metal, c2, step(x, 0.522) + step(0.024, pin) * step(pin, 0.044) * step(0.65, x));
    metal = mix(metal, c0, step(pin, 0.022));
    vec3 paint = mix(rail, metal, step(jaw, 0.0));
    return vec4(inked(paint, d * 3.0), fillw(d, 0.075) * step(0.001, p_reveal));
  }`,
});

export const dockingWave = defineShape({
  name: 'docking-wave',
  about: 'An uninked light front cast by the locking circuit.',
  params: { radius: 0.7, width: 0.1 },
  glsl: `vec4 shape(vec2 uv) {
    float d = abs(length(uv) - p_radius) - 0.5 * p_width;
    float beam = fillw(d, 0.085);
    float spill = halo(max(d, 0.0), p_width + 0.001) * EDGE * 0.36;
    return vec4(c0, max(beam, spill));
  }`,
});

export const dockingLamps = defineShape({
  name: 'docking-lamps',
  about: 'Banks of green running lights flanking the inward facing alignment chevrons.',
  params: { jaws: 4, banks: 3, travel: 0, breadth: 0.14, width: 0.08, reveal: 1, shine: 0 },
  glsl: `vec4 shape(vec2 uv) {
    float r = length(uv);
    float pitch = 6.2831853 / p_jaws;
    float angle = atan(uv.y, uv.x + 0.00001) + (PLAY - 0.5) * 0.28;
    float a = mod(angle + pitch * 0.5, pitch) - pitch * 0.5;
    vec2 q = vec2(cos(a), abs(sin(a))) * r;
    float gap = asin((p_breadth + 0.026) / 0.59);
    float section = (pitch - 2.0 * gap) / p_banks;
    float slot = mod(abs(a) - gap, section) - section * 0.5;
    float band = max(abs(r - 0.594) - p_width * p_reveal * 0.5, (abs(slot) - section * 0.45 * p_reveal) * 0.59);
    band = max(band, (gap - abs(a)) * 0.59);
    float tip = max(abs(q.x - p_travel - 0.55 - 0.58 * q.y) - 0.033 * p_reveal, q.y - p_breadth * 0.72 * p_reveal);
    float d = min(band, tip);
    float hot = (1.0 - smoothstep(0.0, p_width * 0.39, abs(r - 0.584))) * p_shine;
    vec3 lens = mix(c0, c1, hot * 0.74);
    float lit = fillw(d, 0.052);
    float spill = halo(max(0.0, d), 0.10) * EDGE * p_shine * 0.56;
    return vec4(mix(lens, c2, step(tip, 0.0) * 0.28), max(lit, spill) * step(0.001, p_reveal));
  }`,
});
