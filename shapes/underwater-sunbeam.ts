import { defineShape } from '../core/index.ts';

// Measure across the shaft at the surface, before the rays fan out with depth.
export const sunShaft = defineShape({
  name: 'underwater-sun-shaft',
  about: 'Sunlight split into ribbons by moving wave lenses and absorbed with depth.',
  params: { drift: 0, width: 1, phase: 0, fan: 1, motion: 1 },
  glsl: `vec4 shape(vec2 uv) {
    float z = (0.94 - uv.y) / 1.88;
    float t = p_phase + 6.283185*PLAY;
    float spread = 0.42 + z * p_fan;
    float x = (uv.x - p_drift*z) / max(0.005, spread*p_width);
    float wave = p_motion*(0.074*sin(t + x*3.0) + 0.031*sin(2.0*t - x*7.0));
    float q = x + wave;
    float a = abs(q+0.085) - 0.105;
    float b = abs(q-0.129) - 0.046;
    float c = abs(q+0.331) - 0.027;
    float d = abs(q-0.267) - 0.018;
    float edge = min(min(a,b),min(c,d));
    float end = 0.86 + 0.082*cos(16.0*q+0.4) + 0.044*sin(q*39.0);
    float cuts = max(0.018-z,z-end);
    float tintBand = smoothstep(0.052,0.1,q);
    vec3 tint = mix(mix(c0,c1,tintBand),c2,smoothstep(0.15,0.92,z));
    if (EDGE < 0.2) {
      float point = 0.046*smoothstep(0.68,1.0,z);
      float body = max(edge+point-0.012,cuts);
      return vec4(tint,fillw(body,0.04));
    }
    float beam = halo(max(0.0,edge),0.068);
    float mist = halo(abs(x),0.52);
    float shine = halo(abs(q+0.13),0.048) + 0.62*halo(abs(q-0.108),0.028);
    float water = smoothstep(0.0,0.056,z)*(1.0-smoothstep(0.24,1.0,z));
    float rays = (0.48*beam + 0.28*mist + 0.23*shine)*water;
    return vec4(mix(tint,c1,shine*0.23),rays);
  }`,
});

export const waveLens = defineShape({
  name: 'underwater-wave-lens',
  about: 'Broken crests of reflected light around a refracting patch of surface water.',
  params: { phase: 0, motion: 1, width: 1 },
  glsl: `vec4 shape(vec2 uv) {
    float t = p_phase + 6.283185*PLAY;
    float x = uv.x / max(0.001,p_width*0.64);
    float y = (uv.y-0.87)*8.5 + 0.14*sin(8.0*x+0.3) + p_motion*(0.15*sin(5.0*x+t)+0.09*cos(13.0*x-2.0*t));
    float band = y + 0.082*sin(17.0*x-0.4);
    float r = length(vec2(x,y*0.74));
    float w = max(0.0,1.0-r*1.22);
    float a = abs(band)-0.24*w;
    float b = abs(y-0.39)-0.14*cos(7.0*x-0.8+p_motion*sin(t));
    float c = abs(y+0.4)-0.13*cos(8.0*x+1.2+p_motion*cos(t));
    float edge = max(r-0.87,min(a,min(b,c)));
    vec3 col = mix(c0,c2,smoothstep(0.12,0.81,r));
    col = mix(col,c1,1.0-smoothstep(0.03,0.18,abs(band)));
    float crest = fillw(edge,0.1);
    if (EDGE > 0.2) crest = max(crest,0.55*halo(r,0.84));
    return vec4(col,crest);
  }`,
});

export const reefPool = defineShape({
  name: 'underwater-reef-pool',
  about: 'A shallow oval of moving, interlocking caustic highlights.',
  params: { phase: 0, motion: 1, drift: 0, width: 1, shadow: 0 },
  glsl: `float twig(vec2 v, vec2 a, vec2 b, float thickness) {
    vec2 line = b-a;
    float s = clamp(dot(v-a,line)/dot(line,line),0.0,1.0);
    return length(v-a-s*line)-thickness*(1.0-0.48*s);
  }
  vec4 shape(vec2 uv) {
    vec2 p = vec2((uv.x - p_drift*0.9)/max(0.001,0.57*p_width), (uv.y+0.762-0.19*p_shadow)/(0.17+0.29*p_shadow));
    vec2 reef = p;
    float t = p_phase + 6.283185*PLAY;
    p.x += 0.067*sin(9.0*p.y+0.8) + p_motion*0.05*sin(6.0*p.y+t);
    p.y += 0.09*cos(11.0*p.x) + p_motion*0.06*cos(4.0*p.x-2.0*t);
    float r = length(p);
    float n = cos(10.0*p.x + p_motion*sin(t)) + cos(7.0*p.y + p_motion*cos(t)) + 0.72*sin(9.0*p.x+5.0*p.y);
    float web = stroke(n*0.09,0.038);
    vec3 col = mix(c0,c1,smoothstep(0.08,0.83,r));
    col = mix(col,c2,web*0.78);
    float mask = fillw(r-0.79,0.24);
    if (EDGE > 0.2) mask *= (0.54+0.46*web)*(1.0-smoothstep(0.28,0.84,r));
    if (p_shadow > 0.0) {
      vec2 v = mix(reef,p,0.27);
      v.x -= p_motion*0.18*(v.y+0.56)*sin(t+v.y);
      float branch = twig(v,vec2(-0.16,-0.62),vec2(-0.09,0.38),0.083);
      branch = min(branch,twig(v,vec2(-0.11,-0.21),vec2(-0.42,0.06),0.062));
      branch = min(branch,twig(v,vec2(-0.42,0.06),vec2(-0.45,0.35),0.046));
      branch = min(branch,twig(v,vec2(-0.34,-0.01),vec2(-0.29,0.26),0.046));
      branch = min(branch,twig(v,vec2(-0.1,0.12),vec2(0.13,0.48),0.05));
      branch = min(branch,twig(v,vec2(-0.14,-0.38),vec2(0.28,-0.06),0.068));
      branch = min(branch,twig(v,vec2(0.28,-0.06),vec2(0.26,0.3),0.053));
      branch = min(branch,twig(v,vec2(0.27,0.01),vec2(0.49,0.14),0.04));
      branch = min(branch,twig(v,vec2(0.49,0.14),vec2(0.49,0.32),0.036));
      mask *= 1.0-p_shadow*fillw(branch,0.035);
    }
    return vec4(col,mask);
  }`,
});
