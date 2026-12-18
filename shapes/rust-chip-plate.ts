import { defineShape } from '../core/define.ts';

export const rustChipPlate = defineShape({
  name: 'rust-chip-plate',
  about: 'Chamfered strip of brushed steel with a broken, receding oxide skin.',
  params: { skin: 0, front: 0, rough: 1, shine: 0, neutral: 0 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 a = abs(uv);
  float edge = max(max(a.x - 0.94, a.y - 0.87), (a.x + 0.5*a.y - 1.27)*0.89);
  vec2 q = uv + PLAY * 5.0;
  float scale = vnoise(q * vec2(9.0, 5.0));
  float grit = vnoise(q * vec2(45.0, 23.0));
  float damage = (scale-0.5)*0.34 + (grit-0.5)*0.15;
  float cut = p_front - uv.x + p_rough * (damage + 0.13*uv.y);
  float bolt = length((a - vec2(0.795,0.55))*vec2(1.85,1.0));
  if (p_skin > 0.5) {
    float d = max(max(edge+0.045, cut), 0.126-bolt);
    float scaleTone = smoothstep(0.21,0.83,scale*0.72+grit*0.28);
    vec3 oxide = mix(c1, c0, 0.22 + 0.56*scaleTone) * (0.26+0.49*grit);
    oxide = mix(oxide, c2, 0.36*smoothstep(0.72,0.88,grit));
    oxide *= 0.63 + 0.37*smoothstep(0.035,0.09,abs(scale-0.44));
    oxide = mix(oxide,c0,0.64*(1.0-smoothstep(0.0,0.044,-cut)));
    return vec4(inked(oxide,d),fillw(d,0.24));
  }
  float grain = vnoise(vec2(q.x*3.5, q.y*85.0));
  float stripe = abs(uv.x - 0.23*uv.y - p_shine);
  float spec = 1.0-smoothstep(0.018,0.18,stripe);
  float band = 0.5 + 0.5*sin(uv.y*4.8 + uv.x*0.6);
  vec3 metal = mix(c1,c0,0.22+0.58*band);
  metal = mix(metal,c2,0.17+0.19*grain+0.51*spec);
  metal = mix(metal,vec3(dot(metal,vec3(0.3333))),p_neutral);
  metal *= 0.62 + 0.22*grain + 0.38*spec;
  metal *= mix(1.0,uv.y > 0.0 ? 1.24 : 0.48,smoothstep(-0.09,-0.055,edge));
  metal *= 1.0-0.54*(1.0-smoothstep(0.0,0.11,abs(cut)));
  float stud = 1.0-smoothstep(0.106,0.126,bolt);
  vec3 dome = mix(c1,c2,smoothstep(-0.08,0.08,uv.y-sign(uv.y)*0.55));
  metal = mix(metal,dome*(0.36+0.62*(1.0-smoothstep(0.068,0.1,bolt))),stud);
  return vec4(inked(metal,edge),fillw(edge,0.35));
}`,
});
