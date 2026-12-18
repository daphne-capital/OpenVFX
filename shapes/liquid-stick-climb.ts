import { defineShape } from '../core/define.ts';

// The pool and both profiles share a waterline at y = -0.72.
export const dippingStick = defineShape({
  name: 'dipping-stick',
  about: 'A slender stir stick with longitudinal grain and a rounded cut end.',
  params: { tilt: 0.22, radius: 0.075 },
  glsl: `vec4 shape(vec2 uv) {
    float h = uv.y + 0.72;
    float x = uv.x - p_tilt * h;
    float end = max(0.075-h, h - 1.55);
    float d = length(vec2(x, max(end, 0.0))) - p_radius;
    float s = x / p_radius;
    float grain = sin(18.0*s + 1.8*sin(6.0*h + PLAY*6.28) + 2.0*h);
    float key = 0.32 + 0.44*(1.0-smoothstep(-0.6, 0.45, s)) + 0.09*grain;
    vec3 col = mix(c1, c0, key);
    col = mix(col, c2, 0.42*fillw(abs(s+0.57)-0.085, 0.06));
    float cut = length(vec2(s, (h-1.56)/(p_radius*0.46))) - 0.86;
    col = mix(col, mix(c0, c2, 0.48), fillw(cut, 0.08));
    return vec4(inked(col, d*2.6), fillw(d, 0.15));
  }`,
});

export const climbPool = defineShape({
  name: 'climb-pool',
  about: 'A shallow puddle with a rolled front edge and broken reflections around the root.',
  params: { radius: 0.75, phase: 0, shine: 0.85 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 q = vec2(uv.x / p_radius, (uv.y+0.72) / 0.17);
    float ripple = 0.042*sin(q.x*9.0 + PLAY*6.28 + p_phase) + 0.028*cos(q.y*7.0+q.x*5.0);
    float r = length(q) + ripple;
    float d = (r-1.0)*0.21;
    float lip = smoothstep(0.7, 0.92, r - 0.13*q.y);
    vec3 col = mix(c0, c1, 0.16+0.78*lip);
    float wave = length(q*vec2(1.0, 1.25)) + 0.035*sin(q.x*10.0+p_phase);
    float arc = stroke(wave-0.59-0.065*sin(p_phase), 0.075) * smoothstep(0.15, 0.36, abs(q.x));
    float glint = stroke(r-0.84, 0.085) * smoothstep(0.0, 0.5, q.y-q.x*0.52);
    col = mix(col, c2, clamp(p_shine*(glint+arc*0.68), 0.0, 1.0));
    return vec4(inked(col, d*2.8), fillw(d, 0.25));
  }`,
});

export const wetSleeve = defineShape({
  name: 'wet-sleeve',
  about: 'An advancing meniscus with a flared foot, travelling bulges and bent specular streaks.',
  params: { tilt: 0.22, radius: 0.075, film: 0.08, front: 1.1, phase: 0, lobes: 3, shine: 0.85 },
  glsl: `vec4 shape(vec2 uv) {
    float h = uv.y + 0.72;
    float x = uv.x - p_tilt*h;
    float a = h*p_lobes*6.283 + PLAY*6.283 - p_phase;
    float swell = (sin(a) + 0.35*cos(1.57*a + 1.4)) * min(1.0, 2.6/p_lobes);
    float lead = h - p_front;
    float foot = 0.29*exp(-10.5*max(h, 0.0));
    float collar = exp(-135.0*(lead+0.065)*(lead+0.065));
    float rad = p_radius + p_film*(0.8 + 0.26*swell + 0.64*collar) + foot;
    float offset = 0.24*p_film*cos(a*0.82);
    float s = (x-offset)/rad;
    float top = lead + 0.044*cos(3.3*s + p_phase*0.52) - 0.03*s;
    vec2 edge = vec2(abs(x-offset)-rad, max(top, -h-0.07+0.055*s*s));
    float corner = min(0.078, rad*0.55);
    vec2 b = edge+corner;
    float d = length(max(b, vec2(0.0))) + min(max(b.x,b.y),0.0) - corner;
    float shade = smoothstep(-0.3, 0.74, s+0.18*sin(a)) + 0.42*smoothstep(0.65,1.0,abs(s));
    vec3 col = mix(c0, c1, clamp(shade, 0.0, 1.0));
    float shineX = s + 0.46 + 0.1*cos(a) - 0.14*collar;
    float stripe = fillw(abs(shineX)*rad - max(0.018*p_shine, 0.55*PIXEL), 0.04);
    stripe *= smoothstep(-0.6, 0.05, sin(0.77*a+0.9)+0.38);
    float rim = stroke(top+0.031, 0.027*p_shine)*(1.0-smoothstep(0.48,0.94,abs(s)));
    float bounce = stroke((s-0.79)*rad, 0.014*p_shine)*smoothstep(-0.3,0.5,cos(a-0.4));
    col = mix(col, c2, max(max(stripe, rim), 0.72*bounce));
    return vec4(inked(col, d*2.8), fillw(d, 0.19));
  }`,
});
