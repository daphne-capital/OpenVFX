import { defineShape } from '../core/define.ts';

export const floatingPigment = defineShape({
  name: 'floating-pigment',
  about: 'A floating film with folded bands of pigment and a lacy, receding inner edge.',
  params: { reach: 0.7, width: 0.35, curl: 0.5, phase: 0, drift: 0, loss: 0, wave: 0 },
  glsl: `vec4 shape(vec2 uv) {
  float r = length(uv);
  float a = atan(uv.y, uv.x + 0.00001) + p_phase;
  float lobe = sin(3.0*a + p_drift) + 0.56*sin(5.0*a - p_drift) + 0.32*sin(9.0*a + 1.4);
  if (p_wave > 0.5) {
    float crest = r - p_reach * (1.0 + 0.009*lobe);
    float shine = sin(2.0*a + 1.8) + 0.36*sin(7.0*a + p_drift);
    float d = abs(crest) - p_width * (0.65 + 0.35*shine - p_loss);
    return vec4(mix(c0, c1, smoothstep(-0.65, 0.95, shine)), fillw(d, 0.035));
  }
  float turn = a + p_curl * (0.58*sin(2.0*a + 0.7) + 0.21*sin(6.0*a - p_drift));
  float fold = sin(5.0*turn + p_drift) + 0.45*sin(11.0*a - p_drift);
  float outer = p_reach * (1.0 + p_curl * (0.061*lobe + 0.021*fold));
  float thick = p_width * (1.0 + p_curl * (0.17*fold - 0.055*lobe));
  float t = (outer - r) / max(0.001, thick);
  float wash = vnoise(uv*8.0 + vec2(p_phase, p_drift));
  float cut = p_loss * (0.56 + 0.84*wash);
  float d = max(r - outer + 0.32*cut*thick, outer - thick - r + cut*thick);
  // Bend the colour boundaries back on themselves, like a comb dragged through a paint bath.
  float comb = t + p_curl * (0.19*sin(4.0*turn + t*5.8) + 0.12*sin(7.0*a - t*4.0 + p_drift) + 0.32*(wash - 0.5));
  float vein = cos(10.4*comb + 0.8*lobe);
  vec3 paint = mix(c0, c1, smoothstep(-0.38, 0.02, vein));
  paint = mix(paint, c2, smoothstep(0.05, 0.32, sin(7.1*comb + fold*0.62 - 0.8)));
  paint = mix(paint, c0, 0.85*(1.0 - smoothstep(0.006, 0.034, abs(comb - 0.34))));
  paint = mix(paint, c1, 1.0 - smoothstep(0.015, 0.05, t));
  return vec4(inked(paint, 3.4*d), fillw(d, 0.095));
}`,
});

export const pigmentThread = defineShape({
  name: 'pigment-thread',
  about: 'A tapering liquid thread that lands in a rounded foot and pinches off at the top.',
  params: { tip: 0, end: 1, width: 0.12, phase: 0 },
  glsl: `vec4 shape(vec2 uv) {
  float y = clamp(0.5 + uv.y*0.76, p_tip, p_end);
  float x = uv.x + 0.5*y*y + 0.026*sin(10.0*y + p_phase)*y;
  float w = 0.77*p_width*(0.9 + 0.27*y + 0.12*sin(16.0*y + p_phase) + 1.25*exp(-20.0*y));
  float d = length(vec2(x, (uv.y - (y - 0.5)/0.76)/ASPECT)) - w;
  vec3 col = mix(c0, c1, smoothstep(0.03, 0.88, x/w));
  col = mix(col, c2, 0.88*(1.0 - smoothstep(0.06, 0.27, abs(x/w + 0.42))));
  return vec4(inked(col, 1.6*d), fillw(d, 0.12));
}`,
});
