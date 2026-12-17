import { defineShape } from '../core/index.ts';

// The shade and the light share a coordinate system with the air below them.
export const vaporLamp = defineShape({
  name: 'vapor-lamp',
  about: 'A pendant with a rolled lip, fluted enamel shade and exposed bulb.',
  params: { span: 0.28 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 q = vec2(abs(uv.x) * 0.28 / p_span, uv.y - 0.62);
    float cord = max(q.x - 0.012, abs(q.y - 0.23) - 0.104);
    float cap = max(q.x - 0.063, abs(q.y - 0.134) - 0.045);
    float shade = max(q.x + q.y * 1.08 - 0.221, abs(q.y - 0.028) - 0.092);
    float lip = length(vec2(max(0.0,q.x - 0.281), q.y + 0.064)) - 0.019;
    float bulb = length(vec2(uv.x,q.y + 0.063)) - 0.083;
    float shell = min(min(cord,cap),min(shade,lip));
    float d = min(shell,bulb);
    float rib = smoothstep(0.048,0.055,q.x + 0.51*q.y) * (1.0-smoothstep(0.104,0.11,q.x + 0.51*q.y));
    vec3 enamel = mix(c1,c0,0.18 + 0.5*rib + 0.28*smoothstep(0.0,0.22,q.x));
    vec3 col = mix(enamel,c0,1.0-smoothstep(0.0,0.012,lip));
    col = mix(col,c2,smoothstep(-0.001,0.008,shell));
    return vec4(col,fillw(d,0.11));
  }`,
});

export const vaporLight = defineShape({
  name: 'vapor-light',
  about: 'Light spreading under the shade, grazing two thin rays and a pool below.',
  params: { spread: 0.58, span: 0.28, power: 1 },
  glsl: `vec4 shape(vec2 uv) {
    float h = (0.55-uv.y)/1.31;
    float reach = mix(p_span*0.72,p_spread,clamp(h,0.0,1.0));
    float side = abs(uv.x) - reach;
    float disk = length(vec2(uv.x/p_spread, (uv.y+0.76)*10.0));
    float pool = (disk-0.92)*0.1;
    float cone = max(side,max(-h,h-1.0));
    float bulb = length(uv - vec2(0.0,0.53));
    if (EDGE > 0.2) {
      float lobe = halo(max(0.0,cone),0.085) * (1.0-smoothstep(0.0,1.12,h));
      float beam = lobe*(0.14+0.3*exp(-abs(uv.x)*5.0))+0.58*halo(bulb,0.39);
      float glow = halo(max(pool,0.0),0.045)*max(0.0,1.0-0.72*disk);
      return vec4(mix(c0,c1,clamp(h,0.0,1.0)),min(1.0,(beam+0.43*glow)*p_power));
    }
    float ray = abs(side+0.03) - 0.017*p_power;
    float shortRay = abs(side+0.108) - 0.012*p_power;
    float rays = min(max(ray,abs(h-0.29)-0.23),max(shortRay,abs(h-0.18)-0.12));
    float d = min(rays,abs(pool)-0.012*p_power);
    return vec4(mix(c0,c1,step(0.7,h)),fillw(d,0.06));
  }`,
});

// A column folds back on itself as it leaves the pool. Each sheet has a
// different travel phase so the lit edge unrolls ahead of the darker folds.
export const vaporFold = defineShape({
  name: 'vapor-fold',
  about: 'A rolling sheet of steam with a bright turning edge and a torn crown.',
  params: { travel: 0, curl: 0.17, breadth: 0.15, height: 1.18, shift: 0, thinning: 1 },
  glsl: `vec4 shape(vec2 uv) {
    float h = (uv.y+0.76)/p_height;
    float t = p_travel*6.2831853;
    float a = 9.8*h - t + PLAY*6.2831853;
    float fold = sin(a + 0.55*sin(1.9*h+2.0*t)) + 0.29*sin(2.0*a+0.8);
    float x = uv.x - p_shift - p_curl*(0.24+0.8*h)*fold;
    vec2 drift = vec2(cos(t),sin(t));
    float fleck = vnoise(vec2(uv.x*9.0,h*6.5)+drift + vec2(PLAY*9.0,0.0));
    x += (fleck-0.5)*0.095;
    float arch = max(0.0,sin(3.141593*clamp(h,0.0,1.0)));
    float w = p_breadth * (0.43+0.64*h+0.24*cos(a*2.0)+0.52*fleck) * sqrt(arch) * p_thinning;
    float d = max(abs(x)-w, max(-h,h-0.94-0.075*fleck));
    float edge = smoothstep(0.05,1.0,x/max(w,0.001));
    vec3 col = mix(c0,c1,smoothstep(0.08,0.92,h));
    if (EDGE > 0.2) {
      float volume = halo(max(0.0,d+w*0.53),0.11) * arch;
      float rim = halo(abs(x-w*0.49),0.044)*arch;
      return vec4(mix(col,c2,0.63*edge), (0.52*volume+0.3*rim)*p_thinning);
    }
    return vec4(mix(col,c2,step(0.46,edge)),fillw(d,0.13));
  }`,
});

export const vaporLoop = defineShape({
  name: 'vapor-loop',
  about: 'A hollow curl which opens into patches as its outer edge diffuses.',
  params: { age: 0, radius: 0.19, height: 1.18, curl: 0.17, angle: 0, thinning: 1 },
  glsl: `vec4 shape(vec2 uv) {
    float u = p_age;
    vec2 center = vec2(p_curl*sin(p_angle+u*5.8), -0.74 + (p_height-0.66*p_radius)*u);
    vec2 q = uv-center;
    float r = p_radius*(0.36+0.76*u);
    float noise = vnoise(q*11.0+vec2(p_angle,u*3.0));
    float d = length(q) - r*(0.9+0.2*noise);
    float life = smoothstep(0.0,0.14,u)*(1.0-smoothstep(0.54,1.0,u))*p_thinning;
    float w = r*(0.1+0.22*noise)*life;
    float fray = (smoothstep(0.56,1.0,u)-noise)*0.11;
    float band = max(abs(d)-w,fray);
    vec3 col = mix(c0,c1,smoothstep(-r,r,q.y));
    float mask = fillw(band,0.09);
    if (EDGE > 0.2) mask = life*(0.32*mask+0.46*halo(max(0.0,band),0.09))*(0.52+0.65*noise);
    return vec4(col,mask* smoothstep(0.0,0.09,life));
  }`,
});
