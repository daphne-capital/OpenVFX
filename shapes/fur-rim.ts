import { defineShape } from '../core/index.ts';

// Coordinates are shared by the coat, the light and the foreshortened cast silhouette.
export const furRim = defineShape({
  name: 'fur-rim',
  about: 'Ruffled guard hairs catching a moving light along a seated cat’s back and ears.',
  params: { pass: 0, tuft: 0.04, comb: 32, width: 0.07, sun: 0.5, reach: 0.4, phase: 0, haloSize: 0.16 },
  glsl: `float furOval(vec2 q, vec2 r) {
    return (length(q/r) - 1.0) * min(r.x,r.y);
  }
  float furJoin(float a, float b, float k) {
    float t = max(0.0, 1.0-abs(a-b)/k);
    return min(a,b) - k*0.25*t*t;
  }
  float furCat(vec2 q) {
    vec2 h = q - vec2(-0.085,0.272);
    h.y -= 0.06*h.x;
    float head = furOval(h,vec2(0.322,0.253));
    float ear = max(abs(h.x)-0.318+0.13*h.y, (h.y-1.19*abs(h.x)-0.061)*0.64);
    ear = max(ear,0.048-h.y);
    head = furJoin(head,ear,0.045);
    vec2 b = q + vec2(0.018,0.19);
    b.x += 0.17*b.y;
    float back = furOval(b,vec2(clamp(0.306-0.195*b.y,0.17,0.435),0.433));
    float haunch = furOval(q-vec2(0.037,-0.37),vec2(0.425,0.257));
    float cat = furJoin(head,furJoin(back,haunch,0.115),0.085);
    vec2 t = q-vec2(0.404,-0.308);
    float arc = abs(length(t)-0.226)-0.094+0.027*t.y;
    arc = max(arc, min(-t.x,t.y));
    arc = min(arc,length(t-vec2(0.0,0.226))-0.087);
    return max(-0.61-q.y,furJoin(cat,arc,0.065));
  }
  vec4 shape(vec2 uv) {
    vec2 q = uv;
    if (p_pass < 0.5) {
      q *= 1.0+p_reach;
      float rise = (-0.596-q.y)/(0.19+0.095*p_reach);
      if (rise < -0.07 || rise > 1.38) return vec4(0.0);
      q = vec2((q.x-rise*p_reach)/max(0.85,1.0+0.12*rise),rise-0.61);
      float sd = max(furCat(q),max(-rise,rise-1.34));
      return vec4(c0*0.58,fillw(sd,0.22)*(EDGE > 0.2 ? 0.75-0.33*clamp(rise,0.0,1.0) : 1.0));
    }
    float d = furCat(q);
    if (d > (p_pass > 1.5 ? 0.12 : p_haloSize+0.09)) return vec4(0.0);
    float sweep = sin(6.2831853*U+p_phase);
    float side = smoothstep(-0.11,0.09,q.x+0.06)*2.0-1.0;
    float rake = q.y + abs(q.x+0.06)*(0.48+0.14*sweep) + 0.025*sin(13.0*q.y+p_phase);
    float grain = rake*p_comb + p_phase + d*2.0;
    float clump = sin(grain*2.23) + 0.46*sin(grain*4.46+1.1);
    float strand = sin(grain*7.31+1.7*clump+0.4*sweep);
    float fine = 1.0-smoothstep(0.012,0.052,PIXEL);
    float fuzz = p_tuft*(0.51*clump+fine*(0.38*strand+0.23*sin(11.9*grain)));
    float tips = smoothstep(-0.61,-0.44,q.y)*(1.0-0.82*smoothstep(0.38,0.63,q.y));
    float tail = smoothstep(0.31,0.47,q.x);
    float edge = d - fuzz*tips*(1.0-0.61*tail);
    vec2 ray = normalize(vec2(-1.0,p_sun));
    float facing = clamp((furCat(q+ray*0.047)-d)/0.047,0.0,1.0);
    float heat = smoothstep(0.03,0.95,facing);
    float band = p_width*(0.18+0.96*heat)*(1.0+0.18*clump);
    if (p_pass > 1.5) {
      float nap = 0.5+0.22*clump+0.13*strand;
      float bounced = smoothstep(-0.21,0.17,q.x+0.08+0.12*nap);
      vec3 wool = mix(c1,c0,0.12+0.78*bounced);
      float tuftLight = smoothstep(-0.17,-0.012,edge)*heat;
      vec3 coat = wool*(0.44+0.24*nap+0.08*heat);
      coat = mix(coat,c2,tuftLight*(0.29+0.22*nap));
      return vec4(inked(coat,edge),fillw(edge,0.19));
    }
    float strip = max(edge,-edge-band);
    float rim = fillw(max(strip,0.038*(0.15-facing)),0.087);
    float shine = smoothstep(0.38,0.92,heat+0.18*strand);
    float gleam = max(max(edge-0.004,-edge-band*0.33),0.04*(0.52-shine));
    float highlights = fillw(gleam,0.055);
    float aura = halo(max(0.0,edge),p_haloSize) * smoothstep(-0.03,0.0,edge);
    float a = EDGE > 0.2 ? aura*(0.07+0.62*heat) : fillw(edge-p_haloSize*0.21*heat,0.18)*step(-0.01,edge)*step(0.16,heat);
    vec3 lightBand = mix(c1,c0,0.54+0.46*heat);
    return vec4(mix(lightBand,c2,0.78*highlights),max(a,max(rim,highlights)));
  }`,
});
