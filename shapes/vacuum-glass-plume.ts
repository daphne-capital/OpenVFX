import { defineShape } from '../core/define.ts';

// A bell jar with a round shoulder, a thick glass foot and a stopcock on its crown.
export const vacuumBell = defineShape({
  name: 'vacuum-bell',
  about: 'Blown glass bell with a machined vacuum seal and travelling window reflections.',
  params: { radius: 0.58, rim: 0.038, base: 0, shine: 0 },
  glsl: `vec4 shape(vec2 uv) {
  float r = p_radius;
  float x = abs(uv.x);
  float y = uv.y;
  if (p_base > 0.5) {
    float w = r + 0.098;
    float a = uv.x / w;
    float h = sqrt(max(0.0, 1.0 - a*a));
    float top = length(vec2(uv.x, (y+0.68)*6.6)) - w;
    float block = max(x-w, max(y+0.68, -0.812-y-0.083*h));
    float d = min(block, top*0.22);
    float side = -y-0.68-h*w/6.6;
    float polish = smoothstep(-0.9, -0.38, a) * (1.0-smoothstep(-0.38, 0.63, a));
    vec3 col = mix(c0, c1, 0.14 + 0.5*polish);
    col = mix(col, c2, 0.7*stroke(side-0.018, 0.014));
    col = mix(col, c0, 0.78*stroke(side-0.073, 0.032));
    vec3 deck = mix(c1, c0, 0.66*(1.0-smoothstep(-0.2,-0.04,top)));
    deck = mix(deck, c2, 0.75*stroke((top+0.078)*0.25, 0.008));
    col = mix(col, deck, fillw(top*0.24, 0.08));
    return vec4(inked(col, d*3.0), fillw(d, 0.14));
  }
  float shoulder = 0.738-r;
  vec2 q = vec2(uv.x, max(y-shoulder, 0.0));
  float wall = length(q)-r;
  float edge = max(abs(wall)-max(0.6*p_rim,0.68*PIXEL), -0.685-y);
  float neck = max(x-0.057, abs(y-0.78)-0.066);
  float valve = max(x-0.119, abs(y-0.857)-0.039);
  float fitting = min(neck, valve)-0.009;
  float gloss = 0.5+0.5*sin(uv.x*6.0+y*4.0+p_shine);
  vec3 glass = mix(c1, c0, 0.24+0.74*gloss);
  glass = mix(glass, c2, 0.68*stroke(wall-0.009, 0.012));
  glass = mix(glass, inked(glass, edge*4.0), fillw(edge,0.08));
  float reflection = abs(wall+0.085+0.014*p_shine)-0.026;
  float left = max(reflection, max(abs(y-0.286)-0.275, uv.x+0.09));
  float chip = max(reflection, max(abs(y+0.083)-0.044, uv.x+0.09));
  float right = max(abs(wall+0.061)-0.012, max(abs(y+0.338)-0.22, -uv.x));
  float window = min(min(left, chip), right);
  glass = mix(glass, mix(c0,c2,0.83), fillw(window, 0.075));
  vec3 metal = mix(c1, c0, smoothstep(-0.11,0.055,uv.x));
  metal = mix(metal, c2, 0.88*stroke(y-0.875,0.015));
  glass = mix(glass, inked(metal,fitting*2.6),fillw(fitting,0.12));
  float d = min(min(edge, window), fitting);
  float tint = EDGE * (0.075+0.28*halo(abs(wall),0.18)) * fillw(max(wall, -0.68-y),0.1);
  return vec4(glass, max(tint, fillw(d,0.085)));
}`,
});

export const suspendedPlume = defineShape({
  name: 'suspended-plume',
  about: 'A floating flight feather with split barbs, a tapered quill and a twisting vane.',
  params: { span: 0.48, breadth: 0.17, lean: 0, flex: 0, roll: 0, drift: 0, bob: 0, barbs: 9, shaft: 0 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 v = uv-vec2(p_drift,p_bob);
  float s = sin(p_lean);
  float c = cos(p_lean);
  vec2 q = vec2(c*v.x-s*v.y,s*v.x+c*v.y);
  float t = clamp(0.5 + 0.5*q.y/p_span, 0.0, 1.0);
  float arch = 4.0*t*(1.0-t);
  float dx = q.x + arch*(0.061+p_flex*(t-0.26))-0.022;
  float rib = abs(dx)-max(mix(0.023,0.005,t),0.54*PIXEL);
  float stem = max(rib, max(-p_span-q.y,q.y-p_span*0.92));
  if (p_shaft > 0.5) {
    vec3 ivory = mix(c0,c1,smoothstep(-0.009,0.009,dx));
    return vec4(ivory,fillw(stem,0.045));
  }
  // A staggered row of diagonal splits on each side of the spine. The top barbs
  // stay together while the shorter ones near the quill lift clear of the vane.
  float a = clamp((t-0.17)/0.83,0.0,1.0);
  float side = step(0.0,dx);
  float b = abs(dx)/p_breadth;
  float strokeId = (a-0.2*b+0.045*b*b)*p_barbs+0.37*side;
  float tooth = abs(fract(strokeId)-0.5);
  float gap = min(0.26,0.135+PIXEL*1.9);
  float cut = 1.0-smoothstep(0.02,gap,tooth);
  float depth = 0.18+0.48*pow(0.5+0.5*cos(floor(strokeId)*2.45+side),2.0);
  float profile = pow(max(0.0,4.0*a*(1.0-a)),0.72)*(1.18-0.33*a);
  float twist = p_roll*(0.46+0.54*a);
  float wide = mix(0.86-twist,1.04+twist,side);
  float radius = p_breadth*profile*wide*(1.0-cut*depth);
  float d = max(abs(dx)-radius,max(-q.y-0.66*p_span,q.y-p_span));
  vec3 plume = mix(c1,c0,mix(0.18,0.86,side)+0.1*a);
  plume = mix(plume,c2,0.68*smoothstep(0.48,0.96,a+0.19*b));
  plume = mix(plume,c2,(0.16+0.21*b)*(1.0-smoothstep(0.04,0.15,abs(tooth-0.22))));
  return vec4(inked(plume, d*3.1),fillw(d,0.12));
}`,
});
