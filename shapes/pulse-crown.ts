import { defineShape } from '../core/define.ts';

/** Fold at the centre so both shoulders of the diadem meet the same valley. */
export const pulseCrown = defineShape({
  name: 'pulse-crown',
  about: 'Three bead-tipped points, a bowed circlet and a cut stone, with a matching contour for the pulse.',
  params: { peak: 0.61, valley: 0.02, bead: 0.077, jewel: 0.15, heat: 0, line: 0.035, layer: 0 },
  glsl: `float crownEdge(vec2 q, vec2 a, vec2 b) {
  vec2 v = b-a;
  return length(q-a-v*clamp(dot(q-a,v)/dot(v,v),0.0,1.0));
}
vec4 shape(vec2 uv) {
  vec2 q = vec2(abs(uv.x),uv.y);
  vec2 tip = vec2(0.0,p_peak);
  vec2 notch = vec2(0.34,p_valley);
  vec2 ear = vec2(0.76,0.39);
  vec2 foot = vec2(0.57,-0.47);
  float y = q.y - 0.17*q.x*q.x;
  float roof = max(mix(tip.y,notch.y,q.x/notch.x),mix(notch.y,ear.y,(q.x-notch.x)/(ear.x-notch.x)));
  float side = mix(foot.x,ear.x,(q.y-foot.y)/(ear.y-foot.y));
  float edge = min(crownEdge(q,tip,notch),min(crownEdge(q,notch,ear),crownEdge(q,ear,foot)));
  float body = (q.x <= side && q.y <= roof) ? -edge : edge;
  body = max(body,-y-0.525);
  float bead = min(length(q-tip)-p_bead,length(q-ear)-p_bead*0.9);
  float d = min(body,bead);
  if (p_layer > 1.5) {
    float flank = crownEdge(q,ear,foot);
    float base = length(vec2(max(q.x-foot.x,0.0),y+0.525));
    float taper = 1.0-smoothstep(0.11,0.36,q.y);
    float dist = min(flank,base);
    return vec4(mix(c0,c1,0.3*p_heat),stroke(dist,p_line*taper)*step(q.y,0.36));
  }
  if (p_layer > 0.5) {
    vec2 gem = vec2(q.x,q.y+0.125);
    float cut = (gem.x*1.22+abs(gem.y)-p_jewel)*0.64;
    float pin = length(vec2(q.x-0.36,y+0.36))-p_jewel*0.30;
    vec3 stone = mix(c1*0.48,c0,step(0.0,gem.y+0.42*uv.x));
    stone = mix(stone,c2,0.78*step(0.0,gem.y-1.1*uv.x)*step(0.0,gem.y));
    stone = mix(stone,c2,fillw(cut+p_jewel*0.39,0.1)*(0.35+0.65*p_heat));
    stone = mix(stone,c2,0.75*fillw(-cut-0.016,0.06));
    stone = mix(stone,c2,step(pin,cut));
    return vec4(stone,fillw(min(cut,pin),0.14));
  }
  float facet = step(0.34+0.55*(q.y-p_valley),q.x);
  float band = 1.0-smoothstep(-0.30,-0.28,y);
  float rim = fillw(-d-0.045,0.16);
  float rail = fillw(abs(y+0.292)-0.019,0.12);
  float lip = fillw(abs(y+0.465)-0.021,0.12);
  vec3 shade = mix(c0,c1,0.64*max(facet,band));
  shade *= 0.74+0.22*p_heat+0.13*uv.y-0.12*facet-0.13*band;
  vec3 metal = mix(shade,c0,0.45*p_heat);
  metal = mix(metal,c0,max(rim,max(rail,lip)));
  float polish = max(rail,max(rim*step(0.0,q.y-0.14*uv.x),fillw(bead+0.033,0.12)));
  metal = mix(metal,c2,polish*(0.22+0.40*p_heat));
  return vec4(inked(metal,d),fillw(d,0.32));
}`,
});
