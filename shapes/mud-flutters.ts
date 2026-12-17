import { defineShape } from '../core/define.ts';

export const mudBank = defineShape({
  name: 'mud-bank',
  about: 'A low bank of mottled silt with wet shelves, or a folded piece of checked cloth.',
  params: { grain: 4, weave: 0, earth: 1 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = uv * vec2(1.0, 1.2);
  float clay = vnoise(q * p_grain + 4.0);
  float grit = vnoise(q * vec2(12.0, 26.0));
  float d = length(q) - 0.83 + (clay-0.5)*0.18 + (grit-0.5)*0.06;
  float depth = d + 0.22 + (clay-0.5)*0.65 + (grit-0.5)*0.14;
  vec3 bank = mix(c1, c0*0.46, p_earth*0.83);
  vec3 wet = mix(c2, c0, p_earth*0.74);
  vec3 mud = mix(c0*0.73, bank, smoothstep(-0.03,0.01,depth));
  mud = mix(mud, wet, 0.76 * smoothstep(0.19,0.35,-depth));
  mud = mix(mud, wet, 0.95 * (1.0-smoothstep(0.0,0.035,abs(depth+0.06))));
  mud *= (0.55 + 0.24 * grit + 0.18 * clay) * (1.0-0.48*smoothstep(-0.065,0.0,d));
  vec2 f = q + vec2(0.08*q.y,0.05*sin(7.0*q.x));
  float hem = max(abs(f.x),abs(f.y)) - 0.8;
  vec2 thread = smoothstep(vec2(0.55),vec2(0.6),fract(f * p_grain));
  vec3 cloth = mix(mix(c1,c0,thread.x),c2,thread.y*0.58);
  cloth *= 0.73 + 0.23 * cos(12.0*f.x + 2.5*f.y);
  float edge = mix(d,hem,p_weave);
  return vec4(inked(mix(mud,cloth,p_weave),edge),fillw(edge,0.17));
}`,
});

export const bankMoth = defineShape({
  name: 'bank-moth',
  about: 'Paired forewings and shorter hindwings folding close to an insect body.',
  params: { span: 1, light: 0 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = vec2(abs(uv.x)/p_span,uv.y);
  float front = length((q - vec2(0.425,0.17+0.44*(q.x-0.4))) * vec2(0.62,1.0))-0.245;
  float back = length((q - vec2(0.30,-0.22)) * vec2(0.8,1.0))-0.19;
  float body = length(uv*vec2(1.0,0.29))-0.117;
  float d = min(body,min(front,back)*p_span);
  vec3 rgb = mix(c0,c1,smoothstep(0.44,0.65,q.x));
  rgb = mix(rgb,c2,fillw(body,0.15));
  float bloom = p_light * EDGE * halo(length(uv),0.75);
  return vec4(rgb,max(fillw(d,0.32),bloom));
}`,
});
