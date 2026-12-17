import { defineShape } from '../core/define.ts';

export const swoopingSwallow = defineShape({
  name: 'swooping-swallow',
  about: 'Banking swallow seen from above with a split tail and swept primary feathers.',
  params: { beat: 0, bank: 0 },
  glsl: `vec4 shape(vec2 uv) {
  // Foreshorten each wing separately as the bird rolls into its turn.
  float reach = 0.78 + 0.12 * p_beat + sign(uv.y) * p_bank;
  float t = clamp(abs(uv.y) / reach, 0.0, 1.0);
  float sweep = 0.045 + 0.53*t - (1.12 - 0.13*p_beat)*t*t;
  float chord = (0.247 + 0.15*t)*(1.0-t*t);
  float feather = sin(t*34.0);
  float rear = sweep - chord + 0.034*feather*smoothstep(0.34,0.65,t);
  float wing = max(max(uv.x-sweep-chord, rear-uv.x), abs(uv.y)-reach);
  vec3 vanes = mix(c1,c0,smoothstep(-0.05,0.02,uv.x-rear-0.165+0.09*t));
  vanes = mix(vanes,c2,0.82*smoothstep(0.11,0.14,uv.x-sweep+0.13*t));

  float fork = clamp((-uv.x-0.22)/0.65,0.0,1.0);
  float tail = abs(abs(uv.y)-0.32*fork*fork)-0.146*(1.0-fork*fork);
  tail = max(tail,max(uv.x+0.22,-uv.x-0.87));
  float chest = (length((uv-vec2(0.015,0.0))*vec2(0.39,1.0))-0.173);
  float head = length(uv-vec2(0.419,0.0))-0.148;
  float bill = max(abs(uv.y)+0.46*(uv.x-0.69),0.49-uv.x);
  float body = min(chest,min(head,bill));
  vec3 plumage = mix(c0,c2,smoothstep(-0.10,0.09,uv.y+0.13*uv.x));
  plumage = mix(plumage,c1,fillw(head+0.011,0.16));
  plumage = mix(plumage,c2,fillw(bill,0.07));
  plumage = mix(plumage,c2,fillw(length(uv-vec2(0.46,0.059))-0.034,0.05));
  vec3 paint = mix(vanes,mix(c0,c2,fork),fillw(tail,0.18));
  paint = mix(paint,plumage,fillw(body,0.24));
  float d = min(wing,min(body,tail));
  return vec4(inked(paint,d*1.15),fillw(d,0.3));
}`,
});

export const swallowGlimmer = defineShape({
  name: 'swallow-glimmer',
  about: 'Four curved rays with a bright diamond at their crossing.',
  params: {},
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = abs(uv)*vec2(1.32,1.0);
  float d = max((q.x+0.13)*(q.y+0.13)-0.132,q.x+q.y-0.93);
  float shine = fillw(q.x+q.y-0.33,0.33);
  vec3 paint = mix(c0,c1,shine);
  return vec4(inked(paint,2.0*d),max(fillw(d,0.32),EDGE*0.52*halo(length(q),0.86)));
}`,
});
