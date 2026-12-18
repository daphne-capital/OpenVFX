import { defineShape } from '../core/index.ts';

// The same uneven contour registers the bark, the exposed end grain and the light under it.
export const heartwood = defineShape({
  name: 'heartwood',
  about: 'A cut bough with off-centre growth rings, radial checks and light leaking through the cut.',
  params: { layer: 0, rings: 7, rough: 1, reach: 0.6, heat: 1, width: 0.04, air: 0.14 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 q = uv * 1.48;
    float r = length(q);
    vec2 n = q / max(0.001, r);
    float a = atan(q.y, q.x + 0.00001) + PLAY*6.283185;
    float b = vnoise(7.0*n + PLAY*4.0);
    float rim = 0.96 + p_rough*(0.042*sin(3.0*a) + 0.025*cos(5.0*a) + 0.075*(b-0.5) + 0.012*sin(23.0*a));
    float edge = r - rim;
    float side = 0.6 + 0.4*dot(n, vec2(-0.6,0.8));
    if (p_layer > 1.5) {
      float w = p_width * (0.55 + p_heat) * mix(0.25+side, 0.78+0.3*b, p_rough);
      float line = stroke(edge*0.67, w*0.67);
      float aura = halo(abs(edge), p_air*(0.32+0.68*p_heat)) * (0.3+0.7*p_heat);
      float light = mix(side, 0.35+0.65*b, p_rough);
      vec3 ember = mix(c1, c0, light);
      vec3 shine = mix(ember, c2, line*light*p_heat);
      if (EDGE < 0.2) return vec4(shine * (0.45+0.55*p_heat), max(line,step(0.56,aura)));
      return vec4(shine, max(line, aura*0.75)*(0.4+0.6*p_heat));
    }
    vec2 v = q - vec2(-0.135,0.065)*p_rough;
    float h = length(v);
    float grain = h + 0.095*(vnoise(v*3.7+PLAY*5.0)-0.5) + 0.029*sin(11.0*v.y + v.x*6.0) + 0.012*sin(31.0*v.x-11.0*v.y);
    float count = min(p_rings, 0.23/max(0.001, PIXEL));
    float year = grain*count;
    float groove = abs(fract(year + 0.5) - 0.5);
    float fibres = vnoise(v*vec2(24.0,41.0)+PLAY);
    float check = 1.0;
    for (int i = 0; i < 6; i++) {
      float k = float(i);
      float t = k*1.0472 + PLAY*6.283185 + 0.31*sin(k*3.7+PLAY*6.28);
      vec2 along = vec2(cos(t),sin(t));
      float s = dot(v,along);
      float z = dot(v,vec2(-along.y,along.x)) + 0.038*sin(14.0*s+k) + 0.015*sin(35.0*s-k);
      float start = 0.08 + 0.4*fract(k*0.38);
      float tip = max(start-s, s-1.12);
      float fork = max(abs(z + (s-0.52)*0.5) + 0.009, max(0.52-s,s-0.81));
      check = min(check, min(max(abs(z),tip),fork));
    }
    if (p_layer < 0.5) {
      float bark = smoothstep(-0.124,-0.11,edge+0.045*(b-0.5));
      float bands = smoothstep(0.02,0.125,groove)*(0.6 + 0.4*fract(year));
      float wood = (0.16 + 0.31*bands + 0.085*fibres)*(1.0 - 0.72*bark);
      wood *= 0.35+0.65*smoothstep(0.019,0.033,check);
      vec3 cut = mix(c0, c1, 0.12+0.19*bands) * wood;
      float latewood = smoothstep(0.23,0.32,groove) * (1.0-bark);
      cut = mix(cut,c2*wood*0.78,latewood);
      cut += c2 * (0.09+0.18*side) * stroke(edge+0.101,0.02);
      vec3 sphere = c1*(0.04+0.23*side*pow(r,4.0));
      return vec4(inked(mix(sphere,cut,p_rough),edge*0.67),fillw(edge*0.67,0.12));
    }
    float depth = p_reach*(0.38+0.71*p_heat);
    float pool = halo(h,depth);
    float seam = stroke(check, p_width*(0.48+1.2*p_heat));
    float ring = stroke(groove/count, min(0.31/count, p_width*(0.32+0.56*p_heat)));
    if (PIXEL > 0.0) ring *= 1.0-step(0.18,groove);
    float wake = 1.0-smoothstep(depth*0.56, depth*1.26, h);
    float lines = max(seam*(0.25+0.45*p_heat+0.3*wake),ring*wake);
    float glow = max(halo(check,0.055+0.09*p_heat)*0.7, pool);
    float mask = fillw((edge+0.085)*0.67,0.14);
    vec3 radiance = mix(c1,c0,0.22+0.55*wake-0.2*ring);
    radiance = mix(radiance,c2,lines*p_heat*(0.45+0.55*pool));
    if (EDGE < 0.2) return vec4(radiance*(0.45+0.55*p_heat),step(0.29,lines)*mask);
    return vec4(radiance, max(lines,glow*0.72)*mask*(0.36+0.64*p_heat));
  }`,
});
