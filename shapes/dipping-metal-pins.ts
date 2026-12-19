import { defineShape } from '../core/define.ts';

export const contactPin = defineShape({
  name: 'dipping-contact-pin',
  about: 'Turned pin with a rolled cap, a split reflection and a chamfered contact point.',
  params: { gauge: 0.42, sweep: 0.3, stopY: -1 },
  glsl: `vec4 shape(vec2 uv) {
  float x = uv.x;
  float y = uv.y;
  float shaft = x / p_gauge;
  float taper = 0.3 + 0.7 * smoothstep(-0.94, -0.72, y);
  float body = max((abs(shaft) - taper) * p_gauge, max(-0.94 - y, y - 0.65) * 2.8);
  float cap = max(abs(x) - 0.86, abs(y - 0.69 + 0.065 * (1.0 - x*x)) * 3.4 - 0.38);
  float face = length(vec2(x / 0.86, (y - 0.8) / 0.119)) - 1.0;
  float d = max(min(body, min(cap, face)), (p_stopY - y) * 3.0);
  float q = mix(shaft, x * 1.15, step(0.51, y));
  float key = 1.0 - smoothstep(0.06, 0.39, abs(q + 0.32));
  float bounce = smoothstep(0.54, 0.83, q);
  vec3 steel = mix(c1, c0, 0.18 + 0.65 * (1.0 - smoothstep(-0.25, 0.53, q)) + 0.56 * bounce);
  steel = mix(steel, c2, key);
  float grooves = min(abs(y - 0.36), abs(y - 0.427));
  steel = mix(steel, c1, 0.85 * (1.0 - smoothstep(0.013, 0.023, grooves)));
  steel = mix(steel, c1, 0.64 * smoothstep(0.45, 0.51, y) * step(0.0, cap));
  float band = 1.0 - smoothstep(0.018, 0.13, abs(y - p_sweep - 0.074*q));
  steel = mix(steel, c2, band * 0.82);
  vec3 lid = mix(c0, c2, 0.22 + 0.7 * smoothstep(-0.42, 0.16, -x));
  lid = mix(c2, lid, 1.0 - smoothstep(-0.22, -0.12, face));
  steel = mix(steel, lid, fillw(face, 0.23));
  return vec4(inked(steel, d), fillw(d, 0.28));
}`,
});

export const pinSocket = defineShape({
  name: 'dipping-pin-socket',
  about: 'Bevelled socket with a recessed bore and a raised front rim.',
  params: { front: 0, count: 5, halfSpan: 2.5, widthRatio: 0.42 },
  glsl: `vec4 shape(vec2 uv) {
  float last = p_count - 1.0;
  float slot = uv.x * p_halfSpan + last * 0.5;
  float centre = clamp(floor(slot + 0.5), 0.0, last);
  vec2 v = vec2((slot - centre) / max(0.001, p_widthRatio), (uv.y - 0.21) * 1.42);
  float rim = length(v) - 0.89;
  float bore = length(v * vec2(1.63, 1.73)) - 0.92;
  float side = length(vec2(v.x, v.y - clamp(v.y, -0.55, 0.0))) - 0.89;
  float lip = max(side, max(v.y, -bore * 0.57));
  float d = mix(side, lip, p_front);
  vec3 metal = mix(c1, c0, 0.18 + 0.76 * (1.0 - smoothstep(0.08, 0.47, abs(v.x + 0.43))));
  metal = mix(metal, mix(c0, c2, smoothstep(-0.45, 0.4, -v.x)), fillw(rim, 0.36));
  metal = mix(metal, c1 * 0.38, fillw(bore, 0.34));
  return vec4(inked(metal, d), fillw(d, 0.38));
}`,
});

export const polishStar = defineShape({
  name: 'dipping-pin-polish',
  about: 'A sharp four-point specular spark with a bright centre.',
  params: {},
  glsl: `vec4 shape(vec2 uv) {
  vec2 a = abs(uv);
  float d = (a.x + 0.135) * (a.y + 0.135) - 0.136;
  float r = length(uv);
  vec3 shine = mix(c2, mix(c0, c1, smoothstep(0.23, 0.8, r)), smoothstep(0.13, 0.42, r));
  return vec4(inked(shine, d * 5.0), max(fillw(d * 2.0, 0.35), EDGE * 0.48 * halo(r, 0.58)));
}`,
});
