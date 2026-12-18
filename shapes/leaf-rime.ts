import { defineShape } from '../core/define.ts';

// The blade, frozen film and crystals use the same curved midrib coordinates.
export const leafRime = defineShape({
  name: 'leaf-rime',
  about: 'A veined blade with a branching ice front, faceted shell and six-point hoarfrost.',
  params: { layer: 0, breadth: 0.39, bow: 0.07, front: 0, grain: 5, rough: 0.1, flake: 0.1, phase: 0 },
  glsl: `vec4 shape(vec2 uv) {
    float s = uv.x / 0.9;
    float t = 0.5 + 0.5 * s;
    float y = uv.y * 0.62 - p_bow * (1.0 - s*s);
    float h = abs(y);
    float arc = max(0.0, 1.0 - s*s);
    float w = p_breadth * arc * (1.0 - 0.32*s);
    float teeth = abs(fract(t*15.0 + 0.12*sign(y)) - 0.5);
    float edge = max(h - w * (0.96 + teeth * 0.1), abs(uv.x) - 0.9);
    float pitch = (t - h * (0.45 + 0.16*h)) * p_grain + 0.18 * step(0.0,y);
    float rib = abs(fract(pitch + 0.5) - 0.5) / p_grain;
    float seam = min(h - 0.016*(1.0-t), rib * 1.35 + 0.022*h);
    float vein = fillw(seam - 0.018, 0.036);
    if (p_layer < 0.5) {
      float fold = smoothstep(-0.02, 0.02, y);
      float lit = 0.44 + 0.31*fold + 0.17*t + 0.08*fract(pitch);
      vec3 leaf = mix(c0*lit, c1, 0.1 + 0.13*fold);
      leaf = mix(leaf, mix(c0,c2,0.32), vein*0.87);
      return vec4(inked(leaf, edge*1.55),fillw(edge,0.38));
    }
    // Ice conducts along the veins first, then fills the spaces between them.
    vec2 cell = vec2(uv.x, y) * vec2(8.0,11.0) + p_phase;
    float grit = vnoise(cell) + 0.45*vnoise(cell*2.6);
    float arrival = t + h*0.48 + p_rough * (grit - 0.7) + min(0.09,seam*1.8);
    float dist = arrival - p_front;
    if (p_layer < 1.5) {
      float facet = fract(pitch + 0.2*grit);
      float plane = 0.06 + 0.23*step(0.0,y) + 0.23*facet + 0.09*grit;
      vec3 ice = mix(c0*(0.76+0.24*facet),c1,clamp(plane,0.0,1.0));
      float rim = max(fillw(abs(edge)-0.016,0.035),fillw(abs(dist)-0.027,0.05));
      ice = mix(ice,c2,max(rim*0.76,vein*0.58));
      return vec4(inked(ice,edge*2.3),fillw(max(dist,edge),0.25));
    }
    float reach = min(1.0,max(0.0,(p_front - t + 0.08)*6.0));
    float fork = abs(fract(3.0*pitch + 2.8*h) - 0.5);
    float twig = max(max(fork*0.14-0.007,rib-0.04),h-w);
    float lace = max(min(twig, seam-0.009),max(edge,dist-0.045));
    vec3 frost = mix(c0,c1,0.36 + 0.5*grit);
    float cover = fillw(lace,0.024);
    for (int i = 0; i < 3; i++) {
      float j = float(i);
      float a = 0.26 + j*0.275 + 0.046*sin(p_phase+j*2.1);
      float b = a*2.0-1.0;
      float side = i == 1 ? -1.0 : 1.0;
      float hy = clamp((1.0-b*b) * (p_bow + side*p_breadth*(1.0-0.32*b)*0.98), -0.435, 0.435);
      vec2 q = vec2(uv.x - 0.9*b, uv.y*0.62 - hy);
      float age = smoothstep(a+0.04,a+0.23,p_front);
      float r = p_flake * (0.86 + 0.22*sin(j*3.4+p_phase)) * age;
      float angle = atan(q.y,q.x+0.00001) + p_phase + j;
      float wedge = abs(mod(angle+0.523599,1.047198)-0.523599);
      vec2 arm = length(q)*vec2(cos(wedge),sin(wedge));
      float stem = max(arm.y-0.14*r,arm.x-r);
      float barb = max(abs(arm.y-0.88*(arm.x-0.45*r))-0.115*r,arm.x-0.84*r);
      float crystal = fillw(min(stem,barb),0.016)*age;
      frost = mix(frost,mix(c0,c2,0.82),crystal);
      cover = max(cover,crystal);
    }
    return vec4(frost,cover * reach);
  }`,
});
