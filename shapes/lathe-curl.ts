import { defineShape } from '../core/define.ts';

// Unwrap a spiral into two adjacent turns. The cut faces at either end
// are perpendicular to the strip, rather than rounded like a wire.
export const latheCurl = defineShape({
  name: 'lathe-curl',
  about: 'A rolled shaving with a dark return, a bevel and a travelling specular line.',
  params: { turns: 1.2, gauge: 0.13, phase: 0, shine: 0.5 },
  glsl: `vec4 curlFace(vec2 uv, float turns, float phase) {
  float r = length(uv);
  float a = atan(uv.y, uv.x + 0.00001);
  float t = a / 6.2831853 + 0.5;
  float d = 2.0;
  float face = 0.0;
  for (int j = -1; j <= 2; j++) {
    float s = t + float(j) - 0.18;
    float f = s / turns;
    float side = r - (0.78 - 0.56*f);
    float w = p_gauge * (1.0 - 0.28*clamp(f, 0.0, 1.0));
    float cut = max(-s, s - turns) * 3.0;
    float band = max(abs(side) - w, cut);
    if (band < d) {
      d = band;
      face = side / w;
    }
  }
  float angle = a + phase;
  float light = 0.5 + 0.5*cos(2.0*angle - 0.6*face);
  float ridge = smoothstep(0.52, 0.85, face);
  float spec = smoothstep(0.72, 0.99, light) * (0.28 + 0.72*p_shine);
  vec3 metal = mix(c1*0.75, c0, smoothstep(0.22, 0.82, light));
  metal = mix(metal, c2, max(spec, ridge*0.73));
  return vec4(inked(metal, d*1.7), fillw(d, 0.14));
}
vec4 shape(vec2 uv) {
  vec2 p = uv * vec2(1.85, 1.52);
  vec4 left = curlFace(vec2(-p.y-0.33, p.x+0.83)*1.45, p_turns*0.72, p_phase+1.1);
  vec4 right = curlFace(vec2(p.y-0.24, 0.78-p.x)*1.38, p_turns*0.87, p_phase-0.8);
  vec4 mainCurl = curlFace(p, p_turns, p_phase);
  vec3 back = mix(left.rgb, right.rgb, right.a);
  return vec4(mix(back, mainCurl.rgb, mainCurl.a), max(mainCurl.a, max(left.a, right.a)));
}`,
});

export const swarfGlint = defineShape({
  name: 'swarf-glint',
  about: 'A pin of reflected light with four long tapered points.',
  params: { sharpness: 0.085 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 v = abs(uv);
  float r = length(v);
  float d = min(v.x, v.y) - p_sharpness * (1.0-r) * (1.0-r) - 0.12*max(0.0, 1.0-5.0*r);
  float pin = fillw(max(d, r-0.92), 0.12);
  float haze = halo(r, 0.54) * EDGE;
  return vec4(mix(c1, c0, max(pin, 1.0-r)), max(pin, 0.56*haze));
}`,
});
