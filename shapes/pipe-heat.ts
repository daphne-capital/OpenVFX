import { defineShape } from '../core/index.ts';

// A smooth step joins the straight runs. Correct its vertical distance by
// the local slope so the bore stays the same width through the bend.
export const pipeHeat = defineShape({
  name: 'pipe-heat',
  about: 'A bent pipe run with two socket collars, a heat mantle and a travelling reflection.',
  params: { span: 0.78, bore: 0.048, bend: 0.14, joint: 0.42, mode: 0, spread: 0.1, phase: 0, heat: 1, shut: 1, offset: 0 },
  glsl: `vec4 shape(vec2 uv) {
    uv.y -= p_offset;
    uv.x += p_offset * 0.85;
    float t = clamp(uv.x / 0.48 + 0.5, 0.0, 1.0);
    float slope = 25.0*p_bend*t*(1.0-t);
    float dy = (uv.y - p_bend*(2.0*t*t*(3.0-2.0*t)-1.0))/sqrt(1.0+slope*slope);
    float a = abs(uv.x);
    float x = abs(uv.x - p_offset*0.85) - p_span * p_shut;
    float w = p_bore * min(1.0, p_shut * 2.0);
    float joint = abs(a - p_joint);
    float band = 1.0 - smoothstep(w*0.62, w*0.85+0.0001, joint);
    float d = abs(dy) - w * (1.0 + 0.38 * band);
    float cut = max(d, x);
    float v = dy / max(w,0.0001);
    float thermal = 0.5 + 0.5*cos(6.2831853*(uv.x/p_span*0.74 - p_phase + PLAY));
    thermal *= thermal;
    float energy = p_heat * (0.44 + 0.56*thermal);
    if (p_mode < 0.5) {
      float plume = length(vec2(max(0.0,d),max(0.0,x)));
      float radius = p_spread * (0.65+0.35*thermal) * p_shut;
      if (EDGE < 0.2) {
        float rim = max(radius*0.28, PIXEL*p_shut);
        return vec4(c0 * (0.48 + energy*0.35), fillw(plume-rim, w));
      }
      return vec4(mix(c0,c1,thermal), halo(plume, max(radius,0.0001)) * energy);
    }
    if (p_mode < 1.5) {
      float roundness = max(0.0,1.0-abs(v-0.24)*0.8);
      float bevel = smoothstep(0.35,0.65,joint/max(w,0.0001));
      float shoulder = band * (0.4 + 0.6*bevel);
      vec3 metal = mix(c0,c1,smoothstep(0.0,0.45,v));
      metal *= (0.42 + 0.32*roundness + 0.23*shoulder);
      metal = mix(metal,c2*0.72,band*step(0.52,v)*0.7);
      return vec4(inked(metal,cut*3.0),fillw(cut,w));
    }
    float socket = 1.0-smoothstep(0.0,0.22,abs(joint/max(w,0.0001)-0.83));
    float edge = abs(dy + w*0.48);
    float line = max(edge - max(0.52*PIXEL*p_shut,w*(0.19+0.21*energy)),x);
    if (p_mode < 2.5) {
      float seam = max(abs(joint-w*0.83)-0.12*w, abs(dy)-1.17*w);
      float strip = max(line, w*0.66-joint);
      float dist = max(x,min(strip,seam));
      return vec4(mix(c0,c1,socket*0.6),fillw(dist,w*0.4));
    }
    float glint = max(abs(dy - w*0.37) - w*(0.1+0.22*thermal),x);
    glint = max(glint, w*0.9-joint);
    float mask = fillw(glint,w*0.4);
    if (EDGE < 0.2) mask *= step(0.21,thermal);
    else mask *= 0.12+0.88*thermal;
    return vec4(mix(c0,c1,thermal*0.6), mask);
  }`,
});
