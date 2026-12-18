import { defineShape } from '../core/define.ts';

export const barkFlake = defineShape({
  name: 'coal-bark-flake',
  about: 'A torn flake of bark with vertical plates that part around a knot.',
  params: { grain: 10, heatX: 0, heatY: 0, heat: 0 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 q = uv + vec2(PLAY * 4.0, 0.0);
    vec2 knot = (uv - vec2(-0.43, 0.49)) * vec2(1.65, 1.0);
    float r = length(knot);
    float bend = knot.x * exp(-12.0*r*r) * 1.7;
    float grain = (q.x - bend + 0.1 * (vnoise(q * vec2(4.0, 2.6)) - 0.5)) * p_grain;
    float tooth = vnoise(vec2(grain * 1.65, q.y * 3.5));
    float chip = vnoise(q * vec2(27.0, 6.0));
    vec2 edge = abs(uv) - vec2(0.91, 0.83);
    edge.y += (tooth - 0.42)*0.28 + (chip-0.5)*0.1 + uv.x*uv.x*0.16;
    edge.x += (chip-0.5)*0.09 + uv.y*uv.y*0.12;
    float d = max(edge.x, edge.y);
    float h = fract(grain + 0.18 * chip);
    float valley = smoothstep(0.06, 0.18, h) * (1.0-smoothstep(0.81, 1.0, h));
    float plate = (0.16 + 0.76 * tooth) * valley + 0.22 * chip;
    float ridge = smoothstep(0.61, 0.79, h) * (1.0-smoothstep(0.79, 0.88, h));
    plate = mix(plate, 0.47 + 0.3*cos(r*96.0), 1.0-smoothstep(0.09,0.22,r));
    vec3 wood = mix(c0, c1, smoothstep(0.32,0.78,tooth)) * (0.12 + 0.44*plate);
    wood = mix(wood, c2*(0.22+0.34*plate), ridge*(0.4+0.6*chip));
    float burn = length((uv-vec2(p_heatX,p_heatY))*vec2(1.6,1.0));
    wood += c1 * p_heat * halo(burn, 0.42) * (0.45 + 0.44 * plate);
    return vec4(inked(wood,d), fillw(d,0.15));
  }`,
});

export const emberCut = defineShape({
  name: 'coal-bark-cut',
  about: 'Five connected incisions with a scorched bevel and a cooling luminous seam.',
  params: { ax: 0, ay: 0, bx: 0, by: 0, cx: 0, cy: 0, dx: 0, dy: 0, ex: 0, ey: 0, fx: 0, fy: 0, progress: 0, width: 0.07, heat: 1, bevel: 0 },
  glsl: `float cutDist(vec2 q, vec2 a, vec2 b, float t) {
    vec2 v = b-a;
    float along = clamp(dot(q-a,v) / max(dot(v,v),0.0001),0.0,clamp(t,0.0,1.0));
    return length(q-a-v*along) + (t < 0.0 ? 3.0 : 0.0);
  }
  vec4 shape(vec2 uv) {
    vec2 a = vec2(p_ax,p_ay);
    vec2 b = vec2(p_bx,p_by);
    vec2 c = vec2(p_cx,p_cy);
    vec2 d = vec2(p_dx,p_dy);
    vec2 e = vec2(p_ex,p_ey);
    vec2 f = vec2(p_fx,p_fy);
    float t = p_progress * 5.0;
    float line = min(cutDist(uv,a,b,t),cutDist(uv,b,c,t-1.0));
    line = min(line,cutDist(uv,c,d,t-2.0));
    line = min(line,cutDist(uv,d,e,t-3.0));
    line = min(line,cutDist(uv,e,f,t-4.0));
    float grit = vnoise(uv*vec2(24.0,17.0)+SEED*8.0);
    float w = max(p_width,PIXEL*0.54);
    float edge = line-w*(1.96+grit*0.72);
    float seam = fillw(line-w*(0.76+grit*0.49),0.055);
    float heart = fillw(line-w*(0.15+grit*0.45),0.038);
    if (p_bevel > 0.5) {
      vec3 bevel = c0*(0.055+0.13*grit) + c1*p_heat*0.31*halo(line,2.1*w);
      return vec4(bevel,fillw(edge,0.07));
    }
    vec3 coal = mix(c0,c1,0.28+0.72*p_heat) * (0.26 + 0.85*p_heat);
    vec3 hot = mix(coal,c2,heart*p_heat*(0.52+0.48*grit));
    return vec4(hot,seam);
  }`,
});

export const writingCoal = defineShape({
  name: 'coal-bark-ember',
  about: 'Chipped coal with a glowing contact edge and hot fault lines under the crust.',
  params: { heat: 1 },
  glsl: `vec4 shape(vec2 uv) {
    float n = vnoise(uv*4.0+SEED*6.0);
    float d = max(abs(uv.x)*0.93+0.37*abs(uv.y),abs(uv.y)+0.21*abs(uv.x)) - 0.61 + (n-0.5)*0.23;
    float cracks = abs(vnoise(uv*3.6+1.8)-0.5);
    float fault = 1.0-smoothstep(0.012,0.089,cracks);
    float rim = smoothstep(-0.23,-0.065,d);
    float heat = clamp((rim+fault*0.96+0.05-uv.y*0.58)*p_heat,0.0,1.0);
    vec3 col = mix(c0*(0.045+0.11*n), c1, heat);
    col = mix(col,c2,smoothstep(0.72,1.0,heat)*(0.76-uv.y*0.34));
    return vec4(inked(col,d),fillw(d,0.2));
  }`,
});
