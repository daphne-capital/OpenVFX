import { defineShape } from '../core/define.ts';

// Keep the foot at the bottom of the quad even when the valve closes mid-beat.
export const pressureJet = defineShape({
  name: 'pressure-jet',
  about: 'A narrow burner flame with a rolling mantle and a pair of curling side tongues.',
  params: { fuel: 1, curl: 1, phase: 0, waves: 6 },
  glsl: `vec4 shape(vec2 uv) {
  float h = (uv.y + 0.855) / (1.66 * max(0.001, p_fuel));
  float y = clamp(h, 0.0, 1.0);
  float t = U * 6.2831853 * p_waves + p_phase;
  float twist = sin(9.0*y - t) + 0.45*sin(17.0*y - 2.0*t + p_phase);
  float neck = 0.12 + 0.88 * smoothstep(0.0,0.18,p_fuel);
  float x = 1.36 * uv.x / neck - p_curl * y * 0.20 * twist;
  float rim = sin(19.0*y - 2.0*t + x*4.0) + 0.45*sin(31.0*y - 3.0*t - 6.0*x);
  float w = (0.29 + 0.29*smoothstep(0.0,0.29,y)) * (1.0 - y*y);
  w *= 1.0 + p_curl * (0.07 + 0.17*y) * rim;
  float d = max(abs(x) - w, 2.0*(h - 0.96 + 0.04*sin(t)));
  // Narrow flames break off the sides of the main column at different heights.
  for (int i=0; i<2; i++) {
    float side = float(i)*2.0 - 1.0;
    float b = 0.20 + float(i)*0.13 + 0.06*sin(t + side);
    float s = clamp((y-b)*2.3, 0.0, 1.0);
    float branch = side*(0.30 + 0.36*sin(s*2.4)) + 0.10*sin(6.0*s-t);
    float tongue = abs(x-branch) - 0.22*(1.0-s);
    d = min(d, max(tongue, max(b-h, h-b-0.38-0.05*cos(t+side))));
  }
  d = max(d, -h*3.0 + 0.18*x*x);
  float heat = -d + 0.23 - 0.48*y + 0.045*rim;
  float blend = 0.016 + EDGE * 0.14;
  vec3 col = mix(c2, c1, smoothstep(0.08-blend, 0.08+blend, heat));
  col = mix(col, c0, smoothstep(0.30-blend, 0.30+blend, heat));
  float heart = 0.15 - 0.32*y - abs(x - 0.06*twist);
  col += 0.55 * c0 * smoothstep(-blend, blend, heart);
  float a = max(fillw(d, 0.35), EDGE * 0.52 * halo(max(d,0.0),0.16));
  return vec4(inked(col,d), a * smoothstep(0.0,0.035,p_fuel));
}`,
});
