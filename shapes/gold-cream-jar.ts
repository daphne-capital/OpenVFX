import { defineShape } from '../core/index.ts';

// The shoulder, glass and contents share one profile so the surface can move
// all the way into the neck without slipping through the inside of the rim.
export const creamJar = defineShape({
  name: 'cream-jar',
  about: 'A shouldered glass pot with a rolling two-tone fill and a fluted cap.',
  params: { layer: 0, natural: 0, breadth: 0.72, level: 0.38, blendSpan: 0.34, swell: 0.06, phase: 0, flutes: 19, gleam: 0.08 },
  glsl: `vec4 shape(vec2 uv) {
    float x = uv.x / p_breadth;
    float y = uv.y;
    float ax = abs(x);
    float a = p_phase + PLAY*6.2831853;
    float bow = 0.068 * x*x;
    float h = y - bow;
    float shoulder = smoothstep(0.32, 0.55, h);
    vec2 q = vec2((ax - 1.0 + 0.19*shoulder)*p_breadth, abs(h + 0.10) - 0.70) + 0.135;
    float jar = length(max(q, 0.0)) + min(max(q.x,q.y),0.0) - 0.135;
    float wave = p_swell*(sin(a + 3.7*x) + 0.36*sin(2.0*a - 5.6*x));
    float top = p_level + wave*0.48;
    float depth = sqrt(max(0.0, 0.86 - x*x));
    float surface = y - top;
    float pool = max(jar + 0.063, surface - 0.085*depth);
    float edge = smoothstep(0.58, 1.02, ax);
    if (p_layer < 0.5) {
      float foot = stroke(h + 0.746, 0.021);
      float inner = stroke(jar + 0.055, 0.018);
      vec3 glass = mix(c1, c0, 0.16 + 0.52*edge + 0.21*foot);
      glass = mix(glass, c2, 0.72*inner + 0.24*foot);
      return vec4(inked(glass,jar), fillw(jar,0.2));
    }
    if (p_layer < 1.5) {
      float fold = h + 0.19 - wave - 0.15*sin(a) + 0.065*x;
      float t = smoothstep(-p_blendSpan, p_blendSpan, fold);
      float peak = max(max(c0.r,c0.g),c0.b);
      vec3 pearl = mix(c1, mix(c0,vec3(peak),0.76)*1.025, p_natural);
      vec3 milk = mix(c0, pearl,t);
      float meniscus = fillw(abs(surface) - 0.085*depth, 0.07);
      milk = mix(milk, mix(pearl,c0,0.25), meniscus);
      milk *= 1.0 - 0.25*edge - 0.20*(1.0-smoothstep(-0.74,-0.49,h));
      milk = mix(milk, c2, 0.30*edge + 0.13*(1.0-t));
      float lip = stroke(surface + 0.079*depth, 0.017);
      milk = mix(milk,pearl,lip*0.78);
      return vec4(milk,fillw(pool,0.13));
    }
    if (p_layer < 2.5) {
      float capY = y - 0.055*x*x;
      vec2 z = vec2((ax-0.88)*p_breadth,abs(capY-0.651)-0.132)+0.046;
      float metal = length(max(z,0.0))+min(max(z.x,z.y),0.0)-0.046;
      float disk = (length(vec2(x/0.88, (y-0.815)/0.078))-1.0)*0.078;
      float lid = min(metal, disk);
      float ribs = 0.5 + 0.5*cos(3.141593*p_flutes*x);
      float band = smoothstep(0.55,0.58,capY)*(1.0-smoothstep(0.704,0.73,capY));
      float roll = 0.5+0.5*cos(5.3*x+0.51*sin(a));
      vec3 alloy = mix(c1,c0,0.21+0.62*roll+0.17*ribs*band);
      alloy *= 0.63+0.37*ribs*band+0.25*(1.0-band);
      alloy = mix(alloy,c2,0.66*stroke(capY-0.554,0.022));
      alloy = mix(alloy,mix(c0,c2,0.52),fillw(disk,0.1));
      alloy = mix(alloy,c0,stroke(disk+0.023,0.012));
      return vec4(inked(alloy,lid*1.8),fillw(lid,0.15));
    }
    float slide = -0.69 + 0.09*sin(a) + 0.36*y*y;
    float strip = length(vec2((x-slide)*p_breadth, max(abs(y-0.06)-0.26,0.0))) - p_gleam*(0.43+0.65*y);
    float right = length(vec2((x-0.83+0.032*cos(a))*p_breadth, max(abs(y+0.28)-0.20,0.0))) - p_gleam*0.22;
    float d = max(jar+0.03,min(strip,right));
    vec3 glint = mix(c0,c1,0.24+0.2*sin(a));
    float shine = max(max(c0.r,c0.g),c0.b);
    return vec4(mix(glint,mix(c0,vec3(shine),0.86)*1.26,p_natural),fillw(d,0.06));
  }`,
});
