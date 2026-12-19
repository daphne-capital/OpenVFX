import { defineShape } from '../core/define.ts';

// The wake stretches from the moving skirt to the last water crossed by the cable.
export const undertowVeil = defineShape({
  name: 'undertow-veil',
  about: 'A column of deep water with a split, curling upper edge and two shear lines.',
  params: { phase: 0, eddy: 0.12, drift: 0, density: 0.8 },
  glsl: `vec4 shape(vec2 uv) {
  float h = uv.y * 0.5 + 0.5;
  float t = p_phase;
  float stream = h * 8.0 - t;
  float x = uv.x - p_drift * h + p_eddy * (0.52 * sin(stream) + 0.3 * sin(1.85 * stream + t));
  float grain = vnoise(vec2(3.5 * x + PLAY, 6.0 * h - t * 0.5));
  float side = 0.49 + 0.19 * sin(3.14 * h) + p_eddy * (grain - 0.5 + 0.4 * sin(12.0 * h - t));
  float top = 0.72 - 0.64 * x*x + 0.075 * sin(9.0*x + t*0.6) + 0.12 * (grain - 0.5);
  float cap = max(uv.y - top, -uv.y - 0.92 + 0.63 * x*x);
  float d = max(abs(x) - side, cap);
  float curl = abs(x + 0.065 * sin(13.0*h - t)) - side * (0.63 + 0.13 * grain);
  float sheen = fillw(abs(curl) - 0.022, 0.08) * smoothstep(0.08, 0.42, h);
  float rim = smoothstep(-0.185, -0.015, d);
  vec3 deep = mix(c0, c1, 0.2 * grain) * (1.0 - p_density * (0.99 - 0.16 * grain));
  vec3 water = mix(deep, c1, 0.38 * rim + 0.24 * sheen);
  float current = smoothstep(-0.3, -0.075, d) * (0.48 + 0.42 * grain);
  water = mix(water, c2, current * (1.0 - 0.68 * p_density));
  float a = fill(d);
  if (EDGE > 0.2) a = max(a * (0.98 - 0.44 * h*h), 0.35 * halo(max(d, 0.0), 0.16));
  return vec4(inked(water, d), a);
}`,
});

export const bathysphereBell = defineShape({
  name: 'bathysphere-bell',
  about: 'Domed diving bell with a lifting eye, flared ballast shoe and a round glazed port.',
  params: { port: 0.29, lamp: 1 },
  glsl: `vec4 shape(vec2 uv) {
  float x = abs(uv.x);
  float y = uv.y;
  float hood = length(vec2(uv.x, max(0.0, y - 0.035))) - 0.625;
  float body = max(hood + 0.19 * min(y, 0.0), -0.54 - y);
  float shoe = max(x - 0.795, abs(y + 0.585) - 0.102);
  float eye = abs(length(uv - vec2(0.0, 0.725)) - 0.135) - 0.053;
  float d = min(eye, min(body, shoe));
  float shine = smoothstep(-0.65, -0.2, uv.x) * (1.0 - smoothstep(-0.2, 0.5, uv.x));
  vec3 metal = mix(c1 * 0.25, c0, 0.15 + 0.58 * shine + 0.2 * y);
  float rib = abs(x - 0.48 + 0.16 * min(y, 0.0) + 0.68 * pow(max(y, 0.0), 2.0));
  metal = mix(metal, c0, 0.78 * fillw(rib - 0.029, 0.08));
  metal = mix(metal, c1 * 0.19, fillw(abs(y + 0.41) - 0.038, 0.1));
  metal = mix(metal, mix(c1, c0, 0.32 + 0.65 * shine), fillw(shoe, 0.15));
  metal = mix(metal, c2, 0.85 * fillw(abs(y + 0.54) - 0.021, 0.05));
  metal = mix(metal, c0, fillw(eye, 0.15));
  vec2 q = uv - vec2(0.0, 0.025);
  float r = length(q);
  float port = r - p_port;
  metal = mix(metal, c1 * 0.13, fillw(port - 0.085, 0.25));
  metal = mix(metal, c0, fillw(port - 0.044, 0.2));
  metal = mix(metal, c1 * 0.16, fillw(port + 0.025, 0.2));
  vec3 glass = mix(c1 * 0.24, c2, p_lamp * smoothstep(-0.85, 0.55, -q.y/p_port + 0.14));
  glass = mix(glass, c2, fillw(length(q/p_port - vec2(-0.29, 0.28)) - 0.19, 0.2));
  metal = mix(metal, glass, fillw(port + 0.068, 0.18));
  return vec4(inked(metal, d), fillw(d, 0.32));
}`,
});
