import { defineShape } from '../core/index.ts';

// Each pass uses the same inverse transform about the nail, including the cast
// shadow. Distances in the print itself are in fractions of the paper height.
export const wallPrint = defineShape({
  name: 'wall-print',
  about: 'A wire-hung landscape with a cut mat, mitred rails and a slant of reflected light.',
  params: { pass: 0, angle: 0, drop: 0.8, span: 0.6, rail: 0.07, sun: 0.3, sky: 0.4, shine: 0 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 nail = vec2(0.0, 0.68);
    vec2 v = uv * 1.34 - nail;
    if (p_pass < 0.5) v -= vec2(0.045 + 0.055*p_angle, -0.063);
    float cs = cos(p_angle), sn = sin(p_angle);
    vec2 q = vec2(cs*v.x + sn*v.y, cs*v.y - sn*v.x);
    vec2 b = vec2(p_span, 0.44);
    vec2 pt = q + vec2(0.0, p_drop);
    vec2 edge = abs(pt) - b;
    float box = max(edge.x, edge.y);
    if (p_pass < 0.5) {
      return vec4(c0, fillw(box, 0.32));
    }
    if (p_pass < 1.5) {
      vec2 tip = vec2(b.x*0.76, b.y-p_drop-0.018);
      vec2 h = vec2(abs(q.x), q.y);
      float gap = length(h-tip*clamp(dot(h,tip)/dot(tip,tip),0.0,1.0));
      float pin = length(v);
      float wire = stroke(gap, 0.023);
      vec3 metal = mix(c0,c1,fillw(pin-0.048,0.06));
      metal = mix(metal,c2,fillw(length(v-vec2(-0.009,0.012))-0.024,0.03));
      return vec4(metal,max(wire,fillw(pin-0.059,0.06)));
    }
    if (p_pass < 2.5) {
      float side = edge.x > edge.y ? -sign(pt.x) : sign(pt.y);
      float depth = -box / p_rail;
      vec3 wood = mix(c1,c0,0.45+0.3*side);
      wood = mix(wood,c2,0.75*fillw(abs(depth-0.28)*p_rail-0.009,0.024));
      wood = mix(wood,c1,fillw(box+p_rail*0.78,0.05));
      wood = mix(wood,c2,fillw(box+p_rail,0.06));
      return vec4(inked(wood,box*1.9),fillw(box,0.09));
    }
    vec2 paper = b - vec2(p_rail+0.065);
    vec2 p = pt/paper;
    float cut = max(abs(pt.x)-paper.x,abs(pt.y)-paper.y);
    if (p_pass < 3.5) {
      vec3 printColor = mix(c0,c2,0.28*(1.0-p.y));
      float disc = length((p-vec2(p_sky,0.39))*paper/paper.y) - p_sun;
      printColor = mix(printColor,c2,fillw(disc*paper.y,0.065));
      float peak = 0.61-1.32*abs(p.x+0.39);
      float hill = max(peak,0.19-1.03*abs(p.x-0.05));
      hill = max(hill,0.08-0.96*abs(p.x-0.96));
      vec3 rock = mix(c1,c0,0.41+0.22*sign(p.x+0.39));
      float snow = 0.36+0.06*sin(25.0*p.x);
      rock = mix(rock,c2,fillw((snow-p.y)*paper.y,0.03));
      printColor = mix(printColor,rock,fillw((p.y-hill)*paper.y,0.048));
      float nearHill = -0.39+0.4*abs(p.x-0.14)+0.075*sin(7.0*p.x);
      printColor = mix(printColor,c1,fillw((p.y-nearHill)*paper.y,0.04));
      if (p.y < -0.47) {
        float streak = abs(fract(p.y*6.0)-0.5)-0.13;
        float sunPath = abs(p.x-p_sky+0.055*sin(33.0*p.y))-0.145;
        printColor = mix(c0,c1,0.22-0.42*p.y);
        printColor = mix(printColor,c2,fillw(max(streak*0.05,sunPath*paper.x),0.018));
      }
      return vec4(printColor,fillw(cut,0.05));
    }
    float ray = pt.x-0.42*pt.y-p_shine;
    float glint = min(abs(ray)-0.022,abs(ray-0.074)-0.007);
    return vec4(c0,fillw(max(cut,glint),0.032));
  }`,
});
