import { defineShape } from '../core/define.ts';

// In this view the near saw cut is on the left. The split follows the exposed
// flat face, while the lower edge of the bark still has its round profile.
export const cleftWood = defineShape({
  name: 'cleft-wood',
  about: 'A rising billet with a split through the end grain and a ridged bark underside.',
  params: { rise: 0.32, split: 0.05, phase: 0 },
  glsl: `vec4 shape(vec2 uv) {
  float x = uv.x;
  float y = uv.y - p_rise * x;
  float grain = sin(x * 9.0 + PLAY * 6.28) * 0.012 + sin(22.0 * x) * 0.006;
  float cut = length(vec2((x + 0.68) * 1.55, y + 0.04));
  float tip = length(vec2(max(x - 0.69, 0.0) * 1.55, y + 0.04));
  float side = max(-0.68 - x, tip - 0.405);
  float d = max(min(cut - 0.405, side), y - 0.245 - grain);
  float crack = abs(y - 0.115 - 0.022 * sin(9.0 * x + p_phase)) - p_split * (0.85 - 0.6 * x);
  float notch = abs(x + 0.68 + y * 0.35 + grain) - (0.02 + p_split * 0.55) * smoothstep(-0.15, 0.25, y);
  d = max(d, min(-notch, y + 0.08));
  float bands = y + grain * 1.6 + 0.028 * sin(x * 4.5 + y * 14.0);
  float bark = sin(54.0 * bands + 1.4 * sin(x * 7.0 + y * 32.0));
  vec3 rgb = c0 * (0.32 + 0.24 * smoothstep(-0.44, 0.04, y) + 0.13 * bark);
  rgb = mix(rgb, c1 * 0.73, smoothstep(0.65, 1.0, bark) * smoothstep(-0.4, 0.0, y));
  float plane = fillw(-0.035 + grain - y, 0.12);
  vec3 grainColor = mix(c1, c2, 0.32 + 0.15 * sin(75.0 * bands));
  rgb = mix(rgb, grainColor * 0.86, plane);
  rgb = mix(rgb, c0 * 0.22, fillw(crack, 0.09));
  float rings = length(vec2((x + 0.69) * 1.53, y + 0.055)) + grain * 0.55;
  vec3 face = mix(c1, c2, 0.44 + 0.2 * sin(rings * 55.0));
  face = mix(face, c0 * 0.32, smoothstep(0.318, 0.355, cut));
  float check = abs(x + 0.68 + y * 0.35 + grain) - 0.012;
  face = mix(face, c0 * 0.21, fillw(max(check, -y - 0.19), 0.05));
  rgb = mix(rgb, face, fillw(cut - 0.39, 0.17));
  return vec4(inked(rgb, d), fillw(d, 0.2));
}`,
});

export const firstTongue = defineShape({
  name: 'first-tongue',
  about: 'Curled flame with a windward spur and a tapering hot heart.',
  params: { curl: 0.3, phase: 0, padX: 1.24, padY: 1.24 },
  glsl: `vec4 shape(vec2 point) {
  vec2 uv = point * vec2(p_padX, p_padY);
  float h = clamp((uv.y + 0.91) / 1.78, 0.0, 1.0);
  float bend = p_curl * (sin(7.5 * h - p_phase) * h + 0.35 * h);
  float x = uv.x - bend;
  float w = 0.83 * sqrt(max(0.0, 1.0 - pow(1.0 - h, 6.0))) * (1.0 - h);
  float body = max(abs(x) - w, abs(uv.y + 0.02) - 0.89);
  float spur = max(abs(uv.x + 0.46 + 0.17 * h + bend * 0.3) - 0.53 * (0.62 - h), abs(uv.y + 0.22) - 0.44);
  float d = min(body, spur);
  float core = abs(x - 0.065) - w * (0.87 - h * 1.4);
  vec3 rgb = mix(c0, c1, fillw(body + 0.11 + h * 0.09, 0.55));
  rgb = mix(rgb, c2, fillw(core + 0.045, 0.35));
  float a = max(fillw(d, 0.32), EDGE * 0.42 * halo(max(d, 0.0), 0.21));
  return vec4(inked(rgb, d), a);
}`,
});
