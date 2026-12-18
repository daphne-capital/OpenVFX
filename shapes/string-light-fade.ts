import { defineShape } from '../core/index.ts';

const params = { span: 0.8, sag: 0.35, count: 7, radius: 0.055, halo: 0.21, width: 0.023, strands: 1, stagger: 0.48 };

// The strand and the fixed light centres use the same bowed line. An extra
// strand deepens the woven bowl without displacing the light above the rim.
const line = `
float bow(float x) {
  return p_sag * (x*x - 0.5 + 0.055 * sin(3.14*x + PLAY*6.28));
}
float warmth(float s) {
  float start = 0.12 + s*p_stagger;
  return 1.0 - smoothstep(start, start + 0.8 - p_stagger, U);
}
vec3 pearl(vec2 q, float offset) {
  float i = clamp(floor((q.x/p_span + 1.0)*0.5*p_count)+offset, 0.0, p_count-1.0);
  float s = (i + 0.5)/p_count;
  float x = s*2.0 - 1.0;
  float h = bow(x) + (p_strands-1.0)*p_sag*0.1 / p_count;
  return vec3(q - vec2(x*p_span, h), warmth(s));
}`;

export const stringBloom = defineShape({
  name: 'string-bloom', about: 'Spill from the hot thread and its pools of light.', params,
  glsl: `${line}
vec4 shape(vec2 uv) {
  vec3 dotLight = pearl(uv,0.0);
  float x = clamp(uv.x / p_span, -1.0, 1.0);
  float strength = warmth(x*0.5 + 0.5);
  float d = length(uv-vec2(x*p_span, bow(x)));
  float r = max(0.0001, p_halo * dotLight.z);
  float pool = halo(length(dotLight.xy), r)*dotLight.z;
  float border = length(dotLight.xy)-r*0.46;
  for (int j=0;j<2;j++) {
    vec3 nextLamp = pearl(uv,float(j)*2.0-1.0);
    float reach = max(0.0001,p_halo*nextLamp.z);
    pool = max(pool,halo(length(nextLamp.xy),reach)*nextLamp.z);
    border = min(border,length(nextLamp.xy)-reach*0.46);
  }
  float thread = halo(d, max(0.0001, p_halo * 0.36 * strength));
  float light = max(pool, thread*strength);
  vec3 tint = mix(c1*0.82,c0,0.12 + 0.68*light);
  if (EDGE < 0.2) {
    float edge = min(border, d-strength*p_width*1.35);
    return vec4(tint, fillw(edge, p_radius)*step(0.01,light));
  }
  return vec4(tint, light * 0.8);
}`,
});

export const stringFilament = defineShape({
  name: 'string-filament', about: 'Twisted hanging cord with loose overlapping strands.', params,
  glsl: `${line}
vec4 shape(vec2 uv) {
  float x = clamp(uv.x/p_span, -1.0, 1.0);
  float s = x*0.5+0.5;
  float lit = warmth(s);
  float end = 1.0-smoothstep(0.59+0.28*s, 0.68+0.28*s, U);
  float dist = 2.0;
  float ridge = 0.0;
  for (int j=0;j<6;j++) {
    float k = float(j);
    if (k < p_strands) {
      float phase = k*2.4 + PLAY*6.28;
      float weave = (0.22*sin(7.0*x + phase) + 0.1*sin(16.0*x + phase) - 0.12*k);
      float h = bow(x);
      if (k > 0.5) {
        h += p_sag*(weave + (1.0-x*x)*0.08*k);
        if (k > 3.5) h += p_sag*(1.0-x*x)*(0.68 + 0.28*(k-4.0));
      }
      float dy = (uv.y-h)/sqrt(1.0+4.0*x*x*p_sag*p_sag/(p_span*p_span));
      float d = length(vec2(uv.x-x*p_span,dy));
      if (d < dist) {
        dist = d;
        ridge = 0.5+0.5*sin(72.0*x + phase + 3.0*dy/p_width);
      }
    }
  }
  float w = max(p_width*end,PIXEL*1.15);
  vec3 strand = mix(c0*0.38,c1,0.18+0.65*ridge);
  vec3 tint = mix(strand,mix(c0,c1,0.26+0.45*ridge),lit);
  return vec4(tint,fillw(dist-w*0.5,p_width)*step(0.015,end));
}`,
});

export const stringPearls = defineShape({
  name: 'string-pearls', about: 'Pearls of light dwindling to fine hot centres.', params,
  glsl: `${line}
vec4 shape(vec2 uv) {
  vec3 lamp = pearl(uv,0.0);
  float r = max(PIXEL*1.05,min(p_radius,p_span*0.87/p_count)) * sqrt(lamp.z);
  float d = length(lamp.xy);
  float hot = 1.0 - smoothstep(0.18,0.82,d/max(0.0001,r));
  vec3 tint = mix(mix(c2,c0,lamp.z),c1,hot*lamp.z);
  return vec4(tint,fillw(d-r,p_radius)*step(0.012,lamp.z));
}`,
});
