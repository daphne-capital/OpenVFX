import { defineShape } from '../core/define.ts';

// The paper, capillary ridge and departing wavelets use the same bent edge.
// Offsetting the distance rounds the corners progressively out into the water.
export const paperMeniscus = defineShape({
  name: 'paper-meniscus',
  about: 'A dog-eared sheet with a refracting lip of water and broken outward wavelets.',
  params: { layer: 0, depth: 0.32, fold: 0.15, lip: 0.055, reach: 0.28, waves: 2, phase: 0 },
  glsl: `vec4 shape(vec2 uv) {
  float t = p_phase;
  vec2 q = uv;
  q.x -= 0.19 * q.y + 0.015 * sin(7.0 * q.y + t);
  q.y += 0.016 * cos(6.0 * q.x - t) + 0.012 * sin(3.0 * q.x + t);
  vec2 corner = vec2(0.52, p_depth);
  vec2 gap = corner - q;
  vec2 b = abs(q) - corner + 0.015;
  float box = length(max(b, vec2(0.0))) + min(max(b.x,b.y),0.0) - 0.015;
  float cut = (p_fold - gap.x - gap.y) * 0.7071;
  float d = max(box, cut);
  float sheen = sin(12.0*q.x + 7.0*q.y - t) + 0.55*cos(19.0*q.y - 2.0*t);
  if (p_layer < 0.5) {
    // Beyond the fold, water fans out from the two ends of the diagonal.
    float along = clamp(0.5*(gap.x-gap.y+p_fold),0.0,p_fold);
    vec2 nearest = gap - vec2(along,p_fold-along);
    float outer = cut > 0.0 && max(gap.x,gap.y) < p_fold ? length(nearest) : box;
    float away = outer - p_lip * 1.12;
    float z = away / p_reach;
    float travel = z * p_waves - t * 0.31831 + 0.05 * sheen;
    float wave = abs(fract(travel + 0.5) - 0.5) * p_reach / p_waves;
    float breaks = sin(7.0*q.x - 9.0*q.y + 2.0*t) + 0.58*sin(13.0*q.y + t + 4.0*z);
    float taper = smoothstep(0.0, 0.14, z) * (1.0 - smoothstep(0.55, 1.0, z));
    float weight = taper * smoothstep(-0.76, 0.52, breaks);
    float line = max(wave - max(0.022, 0.52*PIXEL)*weight, (0.16-weight)*0.12);
    vec3 water = mix(c1, c0, 0.66 + 0.28*cos(9.0*q.x + t));
    return vec4(mix(water,c2,0.24*weight), fillw(line,0.035));
  }
  if (p_layer < 1.5) {
    float width = p_lip * (1.0 + 0.16*sheen);
    float ridge = d / width;
    float light = smoothstep(-0.8, 0.95, sheen);
    float caustic = abs(ridge - 0.52 - 0.11*sin(15.0*q.x+t));
    float crest = 1.0-smoothstep(0.12, 0.36, caustic);
    vec3 water = mix(c1, c0, smoothstep(0.05,0.53,ridge));
    water = mix(water,c2,crest*(0.56+0.44*light));
    float edge = max(-d-0.005, d-width);
    float fringe = halo(max(edge,0.0),0.065) * EDGE * 0.38;
    return vec4(water,max(fillw(edge,0.075),fringe));
  }
  vec3 page = mix(c0,c1,0.18 + 0.16*smoothstep(-p_depth,p_depth,q.y));
  float damp = smoothstep(-0.15,-0.018,d+0.016*sheen);
  page = mix(page,c2,0.62*damp);
  // A short heading and uneven, slightly wavy pen strokes on the dry centre.
  vec2 st = vec2(q.x, q.y / p_depth);
  float row = (st.y-0.006*sin(25.0*st.x))*3.4;
  float n = floor(row+0.5);
  float endX = 0.24 + 0.10*sin(n*4.0+1.2) - 0.28*step(1.5,n);
  float lineD = abs(row-n)*p_depth/3.4 - (n > 1.5 ? 0.021 : 0.013);
  float writing = max(lineD, max(-0.39-st.x,st.x-endX));
  writing = max(writing, (abs(n)-2.5)*0.08);
  page = mix(page,c2,0.78*fillw(writing,0.03));
  float flap = max(max(gap.x,gap.y)-p_fold,cut);
  page = mix(page,c2,0.7*fillw(flap-0.014,0.04));
  page = mix(page,c1,fillw(flap,0.05));
  return vec4(inked(page,d*3.0),fillw(d,0.09));
}`,
});
