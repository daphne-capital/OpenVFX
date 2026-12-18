import { defineShape } from '../core/define.ts';

export const rainLeaf = defineShape({
  name: 'rain-leaf-blade',
  about: 'A cupped blade with a hooked petiole, branching veins and a low drip tip.',
  params: { breadth: 1, bend: 0.2, phase: 0 },
  glsl: `vec4 shape(vec2 uv) {
    float x = uv.x;
    float t = clamp((x + 0.78) / 1.58, 0.0, 1.0);
    float arc = sin(3.141593 * t);
    float rib = -0.025 - p_bend*x - 0.14*x*x;
    float y = uv.y - rib;
    float w = pow(max(arc, 0.0), 0.74) * (1.32 - 0.71*t) * p_breadth;
    float margin = w * (0.42 + 0.014*sin(24.0*x+p_phase) + 0.008*sin(54.0*x));
    float d = max(abs(y - 0.034*w) - margin, max(-0.78-x, x-0.8));
    float stem = max(abs(y - 1.7*pow(max(-0.75-x,0.0),2.0)) - 0.024, abs(x+0.837)-0.126);
    float side = abs(y) / max(0.001, margin);
    float v = (x - 0.55*abs(y) - 0.78*y*y)*4.6 + 0.1*sin(x*7.0+p_phase);
    float vein = abs(fract(v+0.5)-0.5) / 4.6;
    float branches = fillw(vein - 0.012, 0.025) * (1.0-smoothstep(0.68,1.0,side));
    float centre = fillw(abs(y)-mix(0.026,0.006,t),0.03);
    vec3 blade = mix(c1,c0,0.23 + 0.47*smoothstep(-0.24,0.31,y) + 0.11*cos(6.283185*v));
    blade *= 0.56 + 0.24*smoothstep(-0.02,0.02,y) + 0.15*side/(1.0+side);
    blade = mix(blade,c2,0.42*branches + 0.52*centre);
    blade = mix(blade,c0,0.55*fillw(abs(d+0.022)-0.009,0.05));
    if (stem < d) blade = mix(c1,c0,0.36 + 0.32*centre);
    float edge = min(stem,d);
    return vec4(inked(blade,edge*3.0),fillw(edge,0.22));
  }`,
});

export const leafBasin = defineShape({
  name: 'leaf-rain-basin',
  about: 'A convex meniscus with a travelling reflection and ripples from the last raindrop.',
  params: { level: 1, breadth: 1, phase: 0, ripple: 0, hit: 0, wave: 1 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 q = (uv - vec2(-0.105,0.047)) / vec2(0.485,0.178*p_breadth);
    q.x += 0.13*q.y;
    float r = length(q);
    float d = (r - p_level + 0.022*sin(10.0*q.x+p_phase)*sin(4.0*q.y+p_phase))*0.21;
    float lip = fillw(abs(d+0.015)-0.011,0.07);
    float crest = length((q-vec2(p_hit,0.08))*vec2(1.0,0.78));
    float ring = min(abs(crest-p_ripple),abs(crest-p_ripple*0.62));
    float wakes = fillw(0.2*ring-0.007,0.04)*p_wave;
    float sky = length((q-vec2(-0.23+0.07*sin(p_phase),0.48))*vec2(0.58,1.9));
    float gleam = fillw(sky-0.175,0.12);
    vec3 water = mix(c1,c0,smoothstep(-0.82,0.24,q.y));
    water = mix(water,c2,0.34*smoothstep(0.2,0.83,q.y));
    water = mix(water,c2,max(max(gleam,0.85*wakes),lip*(0.57+0.38*sin(7.0*q.x+p_phase))));
    return vec4(inked(water,d*3.0),fillw(d,0.13));
  }`,
});

export const leafRun = defineShape({
  name: 'leaf-spill-channel',
  about: 'A tapering stream follows the central vein and curls into a hanging bead.',
  params: { head: 1, bend: 0.2, width: 0.06, phase: 0, bead: 1 },
  glsl: `vec4 shape(vec2 uv) {
    if (p_width <= 0.0001) return vec4(0.0);
    float x = uv.x;
    float t = clamp((x-0.125)/0.675,0.0,1.0);
    float y = uv.y + 0.025 + p_bend*x + 0.14*x*x - 0.091*(1.0-t)*(1.0-t);
    y += 0.012*sin(12.0*t-p_phase)*sin(3.141593*t);
    float w = p_width * (1.55 - 0.95*t + 0.14*sin(16.0*t-p_phase));
    float endX = 0.125+0.675*p_head;
    float d = length(vec2(max(max(x-endX,0.125-x),0.0),y))-w;
    vec2 b = uv - vec2(0.8,-0.1146-0.8*p_bend-0.042*p_bead);
    float tip = length(b*vec2(1.0,0.74))-p_width*1.13*p_bead;
    float glint = fillw(abs(y-0.38*w)-w*0.18,0.042);
    vec3 stream = mix(c1,c0,smoothstep(-w,0.0,y));
    stream = mix(stream,c2,glint*(0.62+0.34*sin(13.0*t-p_phase)));
    if (tip < d) stream = mix(c0,c2,fillw(length(b-vec2(-0.015,0.012))-0.014,0.034));
    float edge = min(d,tip);
    return vec4(inked(stream,edge*5.0),fillw(edge,0.07));
  }`,
});
