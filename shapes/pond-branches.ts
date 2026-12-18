import { defineShape } from '../core/define.ts';

// All passes use the same water coordinates. A crest shears both silhouettes
// sideways before it lays a narrow fleck of reflected sky across them.
const pond = `
float bank(vec2 q) {
  return length(q * vec2(1.03, 1.17)) - 0.945
    + 0.018 * sin(32.0*q.y + 3.0*q.x) + 0.012 * sin(53.0*q.y - q.x*5.0);
}
vec2 current(vec2 q, float t, float chop) {
  float a = sin(29.0*q.y + 3.0*q.x - t*2.0);
  float b = sin(51.0*q.y - 4.0*q.x + t*3.0);
  return q + chop * vec2(0.023*a + 0.012*b, 0.009*b + 0.007*a);
}
`;

export const pondSurface = defineShape({
  name: 'pond-branches-water',
  about: 'A pool with a scalloped edge and shelves of sky colour.',
  params: { phase: 0, chop: 1 },
  glsl: pond + `vec4 shape(vec2 uv) {
    vec2 q = current(uv, p_phase, p_chop);
    float d = bank(uv);
    float depth = q.y + 0.14*sin(3.8*q.x + q.y*4.0) + 0.06*sin(13.0*q.y + 2.0*q.x);
    float shelf = smoothstep(-0.34, 0.38, depth);
    float stripe = sin(23.0*q.y - 1.7*q.x + 1.3*sin(q.x*4.0 + p_phase));
    vec3 water = mix(c1, c0, 0.16 + 0.74*shelf);
    water = mix(water, c2, 0.22*smoothstep(0.55, 0.93, stripe) + 0.36*smoothstep(-0.065, -0.02, d));
    return vec4(inked(water, d*2.0), fillw(d, 0.21));
  }`,
});

const foliage = `
float leaf(vec2 q, vec2 start, vec2 reach, float w) {
  vec2 v = q - start;
  float l = length(reach);
  vec2 axis = reach / l;
  float s = clamp(dot(v,axis)/l, 0.0, 1.0);
  float arch = 4.0*s*(1.0-s);
  float across = dot(v, vec2(-axis.y,axis.x)) - 0.32*w*arch;
  return max(abs(across) - w*arch, abs(dot(v,axis) - 0.5*l) - 0.5*l);
}
float stalk(vec2 q, vec2 a, vec2 b, float w) {
  vec2 ab = b-a;
  float f = clamp(dot(q-a,ab)/dot(ab,ab), 0.0, 1.0);
  return length(q-a-ab*f) - w*(1.0 - 0.62*f);
}
`;

export const pondShade = defineShape({
  name: 'pond-branches-shade',
  about: 'A fan of bending twigs with paired leaves or long marsh blades.',
  params: { phase: 0, chop: 1, bend: 0.1, height: 1, breadth: 1, reeds: 0, count: 6, seed: 0 },
  glsl: pond + foliage + `vec4 shape(vec2 uv) {
    vec2 q = current(uv, p_phase, p_chop);
    float d = 2.0;
    float twig = 2.0;
    for (int i=0; i<8; ++i) {
      float k = float(i);
      if (k < p_count) {
        float f = k / (p_count-1.0);
        float h = 0.84 + 0.29*sin(f*3.14159) + 0.11*sin(k*4.1 + p_seed);
        vec2 root = vec2(mix(-0.56,-0.38,f) + p_reeds*(f-0.15)*0.83, -0.82);
        vec2 reach = vec2(mix(-0.32,0.55,f) * (1.0-0.65*p_reeds), h*p_height - 0.28*f);
        float above = clamp((q.y-root.y)/reach.y,0.0,1.3);
        float wind = sin(p_phase + 0.9*f) + 0.26*sin(2.0*p_phase + k*0.65);
        vec2 p = q;
        p.x -= above*above*(p_bend*wind + 0.07*(f-0.45));
        vec2 tip = root + reach;
        twig = min(twig, stalk(p,root,tip,0.022));
        vec2 left = vec2(-0.16,0.14) + reach*0.065;
        vec2 right = vec2(0.17,0.12) + reach*0.06;
        float w = 0.065*p_breadth;
        if (p_reeds > 0.5) {
          d = min(d,leaf(p,root + reach*0.25,vec2(-0.15,0.43)+0.2*reach,0.43*w));
          d = min(d,leaf(p,root + reach*0.41,vec2(0.16,0.31)+0.12*reach,0.33*w));
          d = min(d,stalk(p,tip-0.095*reach,tip+0.055*reach,0.044*p_breadth));
        } else {
          d = min(d,leaf(p,tip-0.055*reach,0.20*reach,w));
          d = min(d,leaf(p,root+0.82*reach,left,w));
          d = min(d,leaf(p,root+0.74*reach,right,0.94*w));
          d = min(d,leaf(p,root+0.57*reach,left*1.12,1.07*w));
          d = min(d,leaf(p,root+0.45*reach,right*1.14,1.08*w));
        }
      }
    }
    float edge = max(bank(uv), min(twig,d));
    vec3 shade = mix(c0*0.24, c1*0.42, smoothstep(-0.6,0.72,q.y));
    shade = mix(shade, c0*0.17, 1.0-smoothstep(-0.004,0.006,twig));
    return vec4(inked(shade,edge*6.0),fillw(edge,0.055));
  }`,
});

export const pondSwallow = defineShape({
  name: 'pond-branches-swallow',
  about: 'A swallow seen from above, with swept wrists, sharp primaries and a forked tail.',
  params: { phase: 0, chop: 1, span: 1, travel: 0.17, flap: 0.2 },
  glsl: pond + foliage + `vec4 shape(vec2 uv) {
    vec2 p = current(uv, p_phase, 0.46*p_chop);
    float t = p_phase;
    p -= vec2(0.425 + p_travel*sin(t), 0.19 + 0.58*p_travel*cos(t));
    p /= p_span;
    p.y -= 0.23*p.x*cos(t);
    p.y = abs(p.y);
    float beat = p_flap*sin(4.0*t + 0.6);
    float body = length((p-vec2(0.012,0.0))*vec2(0.42,1.0))-0.058;
    float head = length(p-vec2(0.129,0.0))-0.045;
    float bill = max(p.y + (p.x-0.204)*0.45,0.14-p.x);
    float tail = leaf(p,vec2(-0.054,0.004),vec2(-0.195,0.091+0.039*beat),0.03);
    float s = clamp(p.y/(0.338+0.23*beat),0.0,1.0);
    float sweep = 0.02 + 0.11*sin(3.45*s) - (0.14+0.21*beat)*s*s;
    float wing = max(abs(p.x-sweep) - (0.105+0.025*sin(5.0*s))*(1.0-s*s), p.y-0.338-0.23*beat);
    float d = min(min(body,head),min(bill,min(tail,wing)));
    d = max(bank(uv), d*p_span);
    return vec4(inked(c0*0.16, d*5.0), fillw(d, 0.05));
  }`,
});

export const pondLight = defineShape({
  name: 'pond-branches-ripples',
  about: 'Broken horizontal gleams with expanding elliptical wavelets.',
  params: { phase: 0, chop: 1, seed: 0, width: 1, drift: 1 },
  glsl: pond + `vec4 shape(vec2 uv) {
    vec2 q = current(uv,p_phase,p_chop);
    float d = 2.0;
    float ring = 2.0;
    for (int i=0; i<8; ++i) {
      float k = float(i);
      float a = p_seed + k*2.4;
      float y = -0.62 + k*0.175 + 0.036*sin(a+p_phase)*p_drift;
      float x = 0.52*sin(a) + 0.081*cos(a+p_phase)*p_drift;
      float w = 0.14 + 0.068*sin(3.0*a+2.0*p_phase)*p_drift;
      vec2 f = q-vec2(x,y);
      d = min(d, length(f*vec2(0.014/w,1.0))-0.014*p_width);
      d = min(d, length((f+vec2(0.16,0.051))*vec2(0.153,1.0))-0.009*p_width);
    }
    vec2 r = (uv-vec2(0.32,-0.37))*vec2(1.0,2.15);
    for (int i=0; i<2; ++i) {
      float age = fract(p_phase*0.15915494 + float(i)*0.5);
      float radius = 0.22 + (age-0.5)*0.39*p_drift;
      float crest = abs(length(r)-radius) - 0.036*p_width*sin(3.14159*age);
      ring = min(ring,max(crest,0.22*radius-abs(r.y)));
    }
    float edge = max(bank(uv)+0.02,min(d,ring));
    return vec4(mix(c0,c1,smoothstep(-0.03,0.01,d)),fillw(edge,0.034));
  }`,
});
