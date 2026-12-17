import { defineShape } from '../core/index.ts';

export const drumStand = defineShape({
  name: 'drum-stand',
  about: 'A pair of splayed bearing supports on a shared foot with a through axle.',
  params: { span: 0.52 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = vec2(abs(uv.x), uv.y);
  float h = clamp(-q.y / 0.7, 0.0, 1.0);
  float leg = max(abs(q.x - p_span - 0.24 - h * 0.086) - 0.05, abs(q.y + 0.34) - 0.35);
  float foot = max(q.x - p_span - 0.405, abs(q.y + 0.735) - 0.052);
  float axle = max(q.x - p_span - 0.335, abs(q.y) - 0.058);
  float cap = length(q - vec2(p_span + 0.24, 0.0)) - 0.098;
  float d = min(min(leg, foot), min(axle, cap));
  vec3 paint = mix(c1, c0, smoothstep(-0.76, -0.64, q.y));
  paint = mix(paint, c2, fillw(min(cap + 0.05, abs(q.y + 0.709) - 0.011), 0.04));
  return vec4(inked(paint, d), fillw(d, 0.16));
}`,
});

export const ribbedDrum = defineShape({
  name: 'ribbed-drum',
  about: 'A foreshortened cylinder with rolling cleats, a bolted flywheel and optional tumbling raffle slips.',
  params: { span: 0.52, turn: 0, ribs: 7, tickets: 0 },
  glsl: `vec4 shape(vec2 uv) {
  float y = uv.y / 0.54;
  float z = sqrt(max(0.0, 1.0 - y*y));
  float x = uv.x + 0.204*z;
  vec2 end = vec2((uv.x - p_span) / 0.204, y);
  float r = length(end);
  float d = (length(vec2(max(abs(uv.x)-p_span, 0.0) / 0.204, y)) - 1.0) * 0.32;
  float angle0 = p_turn + PLAY * 3.14159;
  float phase = asin(clamp(y, -1.0, 1.0)) - angle0;
  float rib = abs(fract(phase * p_ribs / 6.2831853 + 0.5) - 0.5);
  float shine = smoothstep(-0.9, 0.45, y) * (1.0 - smoothstep(0.55, 1.0, y));
  vec3 paint = mix(c1, c0, 0.14 + 0.68 * shine);
  paint = mix(paint, c2, 0.34 * fillw(abs(y - 0.46) - 0.13, 0.08));
  if (p_tickets > 0.5) {
    paint = mix(c1, c0, 0.15 + 0.18 * shine);
    for (int i = 0; i < 8; ++i) {
      float j = float(i);
      float angle = p_turn + j * 2.4;
      vec2 center = vec2((fract(0.24 + j*0.618) - 0.5) * (1.96*p_span - 0.28),
                         0.31 * sin(angle) - 0.072);
      vec2 slip = rot2(angle + j) * (uv - center);
      vec2 a = abs(slip);
      float paper = max(a.x - 0.113, a.y - 0.061);
      paper = max(paper, 0.023 - length(vec2(a.x - 0.113, a.y)));
      vec3 stock = mix(c2, c0, mod(j, 2.0));
      stock = mix(stock, c1, fillw(abs(slip.x - 0.053) - 0.009, 0.025));
      paint = mix(paint, stock, fillw(paper, 0.08) * step(j + 0.5, p_tickets));
    }
  }
  float band = abs(abs(x) - (p_span - 0.067));
  float bar = rib - (p_tickets > 0.5 ? 0.034 : 0.105);
  paint = mix(paint, c1, fillw(bar - 0.04, 0.055));
  paint = mix(paint, mix(c0, c2, 0.25 + 0.55*shine), fillw(bar, 0.045));
  paint = mix(paint, c1, fillw(band - 0.069, 0.09));
  paint = mix(paint, mix(c0, c2, shine), fillw(band - 0.041, 0.06));
  vec2 wheel = rot2(-angle0) * end;
  float spoke = min(abs(wheel.x), abs(wheel.y));
  vec3 hub = mix(c1, c0, 0.22 * shine);
  hub = mix(hub, c0, fillw(spoke - 0.096, 0.1));
  hub = mix(hub, c2, fillw(abs(r - 0.846) - 0.066, 0.09));
  hub = mix(hub, c0, fillw(r - 0.30, 0.21));
  hub = mix(hub, c2, fillw(r - 0.166, 0.1));
  hub = mix(hub, c2, fillw(length(abs(wheel) - vec2(0.442)) - 0.081, 0.09));
  paint = mix(paint, hub, fillw(r - 1.0, 0.17));
  return vec4(inked(paint, d), fillw(d, 0.21));
}`,
});
