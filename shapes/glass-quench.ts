import { defineShape } from '../core/define.ts';

// The hot interior, reflections and fracture front all share the same meniscus.
export const glassQuench = defineShape({
  name: 'glass-quench',
  about: 'A spreading glass lens with a shrinking hot heart and a travelling front of beveled cracks.',
  params: { layer: 0, seed: 1, heat: 1, spread: 1, lobes: 0.5, shine: 1, front: 0, cells: 3, seam: 0.015 },
  glsl: `vec4 shape(vec2 uv) {
  float a = atan(uv.y, uv.x + 0.00001);
  float r = length(uv);
  float flute = sin(5.0*a+p_seed) + 0.53*sin(8.0*a-1.3*p_seed) + 0.34*sin(11.0*a+0.5*p_seed);
  float rim = 0.765 + p_spread*(0.045*sin(3.0*a+p_seed) + p_lobes*(0.048*flute + 0.094*pow(max(0.0, sin(7.0*a-p_seed)), 6.0)));
  float d = r-rim;
  float edge = fillw(d, 0.16);
  float depth = -d;
  float t = r/rim;
  float wave = vnoise(uv*4.3+vec2(p_seed, p_heat*0.75));
  float heatD = length(uv-vec2(0.07,-0.045)) + 0.13*(wave-0.5) + 0.3*(t-r/0.765) - (p_heat*1.28-0.23);
  if (p_layer < 0.5) {
    float caustic = exp(-abs(depth-0.083)*22.0) * (0.5+0.5*cos(a*2.0+1.1));
    float haze = 0.5+0.5*sin(uv.y*11.0+3.5*wave+2.0*uv.x);
    vec3 glass = mix(c1,c0,0.15+0.48*haze);
    glass *= 0.095 + 0.18*haze + 0.12*wave + 0.18*p_heat;
    glass = mix(glass,c2,0.42*caustic+0.28*exp(-depth*36.0));
    glass += c0*0.34*(1.0-smoothstep(0.0,0.15,abs(heatD)));
    return vec4(inked(glass, d*1.8),edge);
  }
  if (p_layer < 1.5) {
    float fire = 1.0-smoothstep(-0.29,0.03,heatD);
    float heart = 1.0-smoothstep(0.0,0.58,abs(uv.y+0.1+0.065*wave)+0.52*abs(uv.x));
    vec3 hot = mix(c0,c1,fire*(0.28+0.72*heart));
    hot = mix(hot,c2,heart*fire*p_heat*0.83) * (1.0+0.24*heart*p_heat);
    float skin = min(heatD * -1.0,depth-0.042);
    float coverage = EDGE > 0.2 ? smoothstep(-0.11,0.08,skin) : fillw(-skin,0.09);
    return vec4(hot,edge*coverage);
  }
  if (p_layer < 2.5) {
    float bend = uv.y + 0.36*uv.x*uv.x - 0.41 + 0.05*p_heat;
    float strip = length(vec2((uv.x+0.24)*0.29, bend)) - 0.058*p_shine;
    float fleck = length((uv-vec2(0.075,0.39-0.05*p_heat))*vec2(0.75,1.3)) - 0.039*p_shine;
    float gleam = min(strip,fleck);
    float arc = abs(depth-0.05) - 0.017*p_shine;
    float mask = max(arc, 0.66-cos(a-2.22));
    mask = min(mask,max(abs(depth-0.115)-0.022*p_shine,0.72-cos(a+0.97)));
    vec3 glint = mix(c0,c1,0.55+0.4*sin(a+0.44));
    return vec4(mix(glint,c2,fillw(gleam,0.08)),edge*fillw(min(gleam,mask),0.08));
  }
  // The two closest stress centres define a fault. Their order flips across it,
  // so one lip catches the light and the opposite lip stays in shadow.
  vec2 bend = vec2(vnoise(uv*9.0+p_seed),vnoise(uv*12.0-p_seed));
  vec2 q = (uv+0.062*(bend-0.5))*p_cells+vec2(p_seed,0.37*p_seed);
  vec2 cell = floor(q);
  vec2 local = fract(q);
  float first = 8.0;
  float nextD = 8.0;
  vec2 nearPoint = vec2(0.0);
  vec2 farPoint = vec2(0.0);
  for(int j=-1;j<=1;j++) {
    for(int i=-1;i<=1;i++) {
      vec2 b = vec2(float(i),float(j));
      vec2 h = vec2(hash21(cell+b),hash21(cell+b+vec2(13.1,7.7)));
      vec2 site = b+0.09+0.82*h-local;
      float dist = dot(site,site);
      if (dist < first) {
        nextD = first;
        farPoint = nearPoint;
        first = dist;
        nearPoint = site;
      } else if (dist < nextD) {
        nextD = dist;
        farPoint = site;
      }
    }
  }
  vec2 across = farPoint-nearPoint;
  float gap = (nextD-first)/(2.0*p_cells*max(length(across),0.01));
  float arrival = length(uv+vec2(0.69,-0.21)) + 0.21*(wave-0.5);
  float advance = p_front*2.04 - 0.2 - arrival;
  float stress = smoothstep(-0.015,0.12,advance);
  float w = max(p_seam*1.45,PIXEL*0.65) * (0.76+0.46*wave);
  float lip = smoothstep(-0.15,0.13,dot(across,vec2(0.52,0.86)));
  vec3 glint = mix(c0,c2,0.62) * (0.82+0.42*lip);
  vec3 cut = mix(c1*0.055,glint,smoothstep(0.12,0.49,gap/w));
  cut = mix(cut,c2,0.8*(1.0-smoothstep(0.0,0.15,abs(advance))));
  float line = fillw(gap-w*stress,0.05) * (1.0-smoothstep(0.855,0.925,U));
  return vec4(cut,edge*line*fillw(-advance,0.06));
}`,
});
