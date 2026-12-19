import { defineShape } from '../core/define.ts';

// The same cut profile serves as the upper face and the recessed lower lip.
export const hoopFace = defineShape({
  name: 'tossed-hoop-face',
  about: 'A rounded band with wrapped stripes, shading across its bevel and a solid stone setting.',
  params: { width: 0.24, spin: 0, bands: 4, lip: 0 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = uv / 0.84;
  float a = atan(q.y, q.x + 0.00001);
  float rock = smoothstep(0.72, 1.0, p_width);
  float r = length(q) + rock * (0.035 * cos(3.0*a + PLAY) + 0.021 * sin(7.0*a));
  float d = max(r - 1.0, 1.0 - p_width - r - 0.12*rock);
  float h = clamp((1.0-r)/p_width, 0.0, 1.0);
  float lightness = 0.5 + 0.5 * sin(a - 0.7);
  float stripe = smoothstep(0.48,0.58,cos(p_bands * (a-p_spin) + h*0.85));
  float bevel = smoothstep(0.04,0.42,h) * (1.0-smoothstep(0.68,0.97,h));
  vec3 metal = mix(c0,c2,stripe);
  metal = mix(c1,metal,0.34 + bevel*0.66);
  metal = mix(metal,c2,0.68 * lightness * (1.0-smoothstep(0.0,0.15,abs(h-0.32))));
  float grain = vnoise(q*4.0 + PLAY*8.0);
  float plane = q.y*0.64 - q.x*0.23 + grain*0.4;
  vec3 slate = mix(c1,c0,smoothstep(-0.4,0.05,plane));
  slate = mix(slate,c2,0.75*smoothstep(0.49,0.56,plane));
  slate = mix(slate,c1,0.4*smoothstep(0.72,0.8,vnoise(q*16.0)));
  vec3 paint = mix(metal,slate,rock);
  paint = mix(paint,mix(c1,c0,0.35*lightness),p_lip);
  return vec4(inked(paint,d*1.65),fillw(d*0.84,0.24));
}`,
});
