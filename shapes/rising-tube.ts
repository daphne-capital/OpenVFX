import { defineShape } from '../core/index.ts';

// Each pass shares the same projected ellipses, including the moving waterline.
export const tubeFill = defineShape({
  name: 'tube-fill',
  about: 'A graduated cylinder, its curved liquid surface and the air caught underneath.',
  params: { pass: 0, radius: 0.34, height: 0.78, level: 0.5, wave: 0.04, phase: 0, rows: 4, bead: 0.04, bore: 0, shine: 0.5, group: 1 },
  glsl: `vec4 shape(vec2 uv) {
  float r = p_radius;
  float laneId = clamp(floor(uv.x/(2.7*r)+0.5*p_group),0.0,p_group-1.0);
  uv.x -= (laneId - 0.5*(p_group-1.0))*2.7*r;
  float flow = p_phase + laneId*2.17;
  float h = p_height;
  float lip = r * 0.25;
  float x = uv.x / r;
  float ax = abs(x);
  float edge = sqrt(max(0.0, 1.0 - x*x));
  float y = uv.y;
  float bed = -h - lip * edge;
  float sway = sin(4.2*x + p_phase + PLAY*6.28) + 0.4*sin(7.0*x - p_phase);
  float top = h * (2.0*p_level - 1.0) + p_wave * sway + 0.024*r*x*x;
  float front = top - lip*edge;
  float back = top + lip*edge;
  float wall = abs(uv.x) - r;
  float pool = max(wall, max(bed-y, y-back));
  float gap = r*p_bore;
  float inner = length(vec2(uv.x, (y-top)*4.0)) - gap;
  float hollow = max(abs(uv.x)-gap, max(y-front, -h-y));
  float cut = min(inner, hollow);
  if (p_bore > 0.0) {
    pool = max(pool, -cut);
    float footHole = length(vec2(uv.x, (y+h)*4.0))-gap;
    pool = max(pool, -footHole);
  }
  if (p_pass < 0.5) {
    // Deep edges, a broad refracted stripe and a second wave seen through the front.
    float light = 0.75 - 0.48*x*x - 0.21*x + 0.13*sin(9.0*y + 3.0*x - p_phase);
    float band = x + 0.48 + 0.06*sin(y*9.0 - p_phase + x);
    float seam = front - r*(0.22 + 0.13*sin(4.7*x - p_phase));
    vec3 col = mix(c1, c0, clamp(light, 0.0, 1.0));
    col = mix(col, c2, 0.45*fillw(abs(band)*r - 0.09*r, 0.07));
    col = mix(col, c1, 0.44*fillw(y-seam, 0.12));
    col = mix(col, c2, 0.63*fillw(front-y, 0.07));
    return vec4(inked(col, pool*2.5), fillw(pool, 0.18));
  }
  if (p_pass < 1.5) {
    // Staggered lanes of lens-shaped bubbles, clipped to the liquid at both ends.
    float a = 0.0;
    vec3 col = c0;
    for (int i=0; i<3; i++) {
      float lane = float(i) - 1.0;
      float stepY = 2.0*h/(p_rows*(1.0+lane*0.19));
      float z = (y+h)/stepY - flow*0.19*(1.0+lane*0.14) + 0.37*lane + PLAY;
      float cell = floor(z);
      float seed = hash21(vec2(cell + PLAY, lane + 4.0));
      float bx = lane*0.51 + 0.12*sin(2.1*cell + flow + lane) + 0.16*(seed-0.5);
      if (p_bore > 0.0 && abs(lane) > 0.5) bx = lane*p_bore + bx*(1.0-p_bore);
      vec2 q = vec2(uv.x - r*bx, (fract(z)-0.5)*stepY);
      float orb = smoothstep(0.16,0.21,p_bead/r)*smoothstep(1.0,3.0,p_group)*(1.0-smoothstep(0.0,0.3,p_bore));
      float rad = min(0.45*stepY, min(r*mix(0.22,0.46,orb), p_bead*(0.5+seed*0.69)*(1.0+orb)));
      rad *= 1.0-orb*abs(lane);
      rad = max(rad, 0.0001);
      float d = length(q) - rad;
      float rim = stroke(d + rad*0.18, rad*0.31);
      float dotLight = fillw(length(q-vec2(-0.29,0.36)*rad)-rad*0.29, 0.025);
      float face = fillw(d, 0.04);
      float weight = max(rim, face*mix(p_shine,1.0,orb));
      if (EDGE > 0.2) weight = max(weight, 0.56*orb*halo(max(d,0.0),rad));
      weight *= 1.0 - orb*abs(lane)*(1.0-step(0.01,p_bore));
      vec3 lens = mix(c1, c0, smoothstep(-rad,rad,q.y));
      lens = mix(lens, c2, max(dotLight, rim*0.55));
      col = mix(col, lens, step(a,weight));
      a = max(a,weight);
    }
    float inside = max(pool, y-front+0.01);
    return vec4(col, a*fillw(inside, 0.045));
  }
  if (p_pass < 2.5) {
    float rim = abs(y-front) - r*0.043;
    float farLip = abs(y-back) - r*0.024;
    float crest = min(rim, farLip);
    if (p_bore > 0.0) crest = min(crest, abs(inner)*0.42 - 0.011);
    float d = max(wall, crest);
    vec3 col = mix(c0, c1, smoothstep(-0.8,0.9,x));
    col = mix(col, c2, fillw(abs(x+0.38)*r-0.16*r,0.055));
    return vec4(col, fillw(d, 0.045));
  }
  // The glass stays open to the scene. Only its rolled lip, foot and reflected edges draw.
  float gx = abs(uv.x);
  float side = max(abs(gx-r*1.065)-max(0.54*PIXEL, r*0.058), abs(y)-h);
  float capY = abs(y)-h;
  float cap = length(vec2(uv.x, capY*4.0));
  float roll = abs(cap-r*1.075)-max(2.1*PIXEL,r*0.14);
  float foot = max(gx-r*1.10, abs(y+h+lip*0.60)-lip*0.52);
  float rail = min(side, min(roll*0.38, foot));
  float v = (y+h)/(2.0*h);
  float ticks = max(abs(fract(v*12.0+0.5)-0.5)*h/6.0-max(0.012,0.5*PIXEL), abs(v-0.5)-0.43);
  float tickWidth = mix(0.14, 0.24, step(0.8,cos(v*25.13274)));
  ticks = max(ticks, abs(uv.x-r*(0.94-tickWidth))-r*tickWidth);
  float glint = max(abs(uv.x+0.79*r)-0.052*r, abs(y-h*0.49)-h*0.32);
  glint = min(glint, max(abs(uv.x+0.79*r)-0.052*r, abs(y-h*0.06)-0.046*h));
  vec3 glass = mix(c1,c0,0.45-0.38*x);
  glass = mix(glass,c2,fillw(abs(x+0.59)*r-0.19*r,0.08));
  glass = mix(glass,c2,fillw(min(ticks,glint),0.04));
  return vec4(glass, fillw(min(rail,min(glint,ticks)),0.05));
}`,
});
