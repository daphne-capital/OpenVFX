import { defineShape } from '../core/define.ts';

// Top view, looking along +x. Folding the wing roots keeps them on the thorax.
export const lanternBeetle = defineShape({
  name: 'lantern-beetle',
  about: 'A winged firefly with feelers, a segmented lantern and a pair of veined wing cases.',
  params: { flap: 1, charge: 0 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = vec2(uv.x, abs(uv.y));
  vec2 w = q - vec2(0.04, 0.08);
  float span = 0.48 + 0.52*p_flap;
  w.y /= span;
  float along = dot(w, vec2(-0.53, 0.848));
  float across = dot(w, vec2(0.848, 0.53));
  float wing = (length(vec2((along-0.44)*0.46, across))-0.208)*span;
  float vein = abs(across + 0.04*sin(along*5.0));
  vec3 wingTint = mix(c0, c2, 0.22 + 0.55*smoothstep(0.25,0.9,along));
  vec3 col = mix(wingTint, c0, (1.0-smoothstep(0.01,0.034,vein))*0.7);
  float d = wing;
  vec2 a = q - vec2(0.38,0.09);
  vec2 stem = vec2(0.29,0.31);
  float feeler = length(a-stem*clamp(dot(a,stem)/dot(stem,stem),0.0,1.0))-max(0.024,0.45*PIXEL);
  float tip = length(a-stem)-0.055;
  if (min(feeler,tip)<d) col = tip<0.0 ? c2 : c1;
  d = min(d,min(feeler,tip));
  float belly = length(vec2((q.x+0.39)*0.61,q.y))-0.234;
  float stripe = abs(q.x+0.31)-0.039;
  vec3 lantern = mix(c0,c2,clamp(0.18 + p_charge*0.53 - 0.85*(q.x+0.39),0.0,1.0));
  if (belly<0.0) col = mix(c1,lantern,smoothstep(0.0,0.027,stripe));
  d = min(d,belly);
  float shell = min(length(q-vec2(0.015,0.0))-0.225,length(q-vec2(0.327,0.0))-0.184);
  float eye = length(q-vec2(0.36,0.103))-max(0.049,PIXEL*0.53);
  if (shell<0.0) col = mix(c1,c2,fillw(eye,0.07));
  d = min(d,shell);
  return vec4(inked(col,d),fillw(d,0.18));
}`,
});
