import { defineShape } from '../core/define.ts';

/** Sunlight skims the upper lip of the iron and catches one polished spot. */
export const roundShot = defineShape({
  name: 'sunward-round-shot',
  about: 'A backlit cast-iron sphere with a curved reflection and a small glint.',
  params: { heat: 0 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = uv / 0.88;
  float d = length(uv) - 0.88;
  float z = sqrt(max(0.0, 1.0 - dot(q,q)));
  float key = clamp(dot(vec3(q,z), vec3(-0.45,0.78,0.35)), 0.0, 1.0);
  float rim = smoothstep(0.73,0.95,length(q - vec2(0.09,-0.14))) * smoothstep(-0.3,0.7,q.y);
  float glint = fillw(length((q-vec2(-0.39,0.49))*vec2(0.78,1.25))-0.125,0.14);
  vec3 iron = c0 * (0.12 + 0.38 * key * key + 0.19 * (1.0-z));
  float bounce = smoothstep(0.79,0.97,length(q)) * smoothstep(0.0,0.6,-q.y);
  iron = mix(iron,c1,0.25*key*key + 0.62*rim + p_heat*0.1 + 0.52*bounce);
  iron = mix(iron,c2,max(glint,rim*(0.6+0.4*p_heat)));
  return vec4(inked(iron,d),fillw(d,0.38));
}`,
});

export const solarFace = defineShape({
  name: 'sunward-solar-face',
  about: 'A granular sun with a hot rim and convection rolling across its face.',
  params: { drift: 0.5, flare: 0 },
  glsl: `vec4 shape(vec2 uv) {
  float r = length(uv);
  vec2 p = uv * (3.8+1.4*r*r) + vec2(PLAY * 12.0, -U*p_drift);
  float cell = vnoise(p + vec2(vnoise(p*1.7), U*p_drift));
  float d = r - 0.83 - 0.035 * (cell - 0.5);
  float limb = smoothstep(0.66,0.81,r);
  float hot = smoothstep(0.12,0.95,0.98-r + (cell-0.5)*0.64 + p_flare*0.4);
  vec3 surface = mix(c0,c1,hot);
  surface = mix(surface,c2,0.68*limb + 0.21*(1.0-hot));
  return vec4(inked(surface,d),max(fillw(d,0.45),EDGE*0.6*halo(max(0.0,d),0.12)));
}`,
});
