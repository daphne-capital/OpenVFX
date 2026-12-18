import { defineShape } from '../core/define.ts';

/** The same thrown profile clips the slip painting and the reflection. */
export const clayCup = defineShape({
  name: 'painted-clay-cup',
  about: 'A thrown cup, its band of slip, a curved window reflection and a bead of light on the lip.',
  params: { layer: 0, taper: 0.21, handle: 0.25, band: 0.19, repeats: 5, travel: 0, beam: 0.16, gleam: 1, phase: 0 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = uv + vec2(0.14, 0.0);
  float y = q.y;
  float h = clamp((0.46 - y) / 0.97, 0.0, 1.0);
  float r = 0.65 - p_taper * h * h + 0.017 * sin(6.28318 * h);
  float x = clamp(q.x / r, -1.0, 1.0);
  float front = sqrt(max(0.0, 1.0 - x*x));
  float v = y + 0.145 * front;
  float side = abs(q.x) - r;
  float heel = smoothstep(0.457,0.55,-v);
  float base = mix(r,0.622-p_taper,heel);
  float body = max(abs(q.x)-base, max(y - 0.46, -0.588 - v));
  float lip = length(vec2(q.x, (y - 0.46) * 4.1)) - 0.667;
  float pot = min(body, lip * 0.5);
  vec2 grip = vec2((q.x - 0.63 - 0.17*y) / p_handle, (y - 0.025) / 0.311);
  float loopD = abs(length(grip) - 1.0) * p_handle - 0.077;
  float shade = clamp(0.12 + 0.83*front - 0.27*x - 0.29*h*h, 0.0, 1.0);
  if (p_layer < 0.5) {
    float clay = 0.94 + 0.06 * vnoise(vec2(5.0*q.x, 85.0*v) + p_phase);
    vec3 wall = mix(c1*0.40, c0, shade) * clay;
    wall *= 1.0 - 0.26 * fillw(v + 0.48, 0.11);
    vec3 handle = mix(c1*0.46, c0, clamp(0.51+0.44*grip.y+0.22*grip.x,0.0,1.0));
    handle = mix(handle, c2, 0.48*fillw(abs(length(grip+vec2(0.05,-0.11))-1.0)*p_handle-0.017,0.07));
    vec3 col = mix(handle, wall, fillw(pot, 0.16));
    float hollow = length(vec2(q.x, (y - 0.46)*4.65)) - 0.574;
    vec3 inside = mix(c1*0.23, c0*0.72, smoothstep(-0.10,0.095,y-0.46+q.x*0.07));
    vec3 rim = mix(c0, c2, 0.57-0.36*x);
    col = mix(col, mix(rim, inside, fillw(hollow*0.4,0.08)), fillw(lip*0.38,0.11));
    float d = min(pot, loopD);
    return vec4(inked(col, d*1.65), fillw(d,0.22));
  }
  float panel = max(side+0.012, max(v-0.428, -0.482-v));
  if (p_layer < 1.5) {
    float a = asin(x) * p_repeats + p_phase;
    float w = v + 0.025 + 0.009*sin(a*1.8);
    float stripe = abs(w) - p_band;
    float rule = abs(stripe - 0.051) - 0.013;
    float facet = abs(fract(a/3.14159 + 0.5)-0.5)*2.0 + abs(w)/p_band;
    float diamond = fillw((facet-0.81)*p_band,0.105);
    float seed = fillw((facet-0.34)*p_band,0.062);
    vec3 paint = mix(mix(c0,c1,diamond),c2,seed);
    paint = mix(paint,c1,fillw(rule,0.06));
    paint *= 0.54 + 0.46*shade;
    return vec4(paint, fillw(max(panel,min(stripe,rule)),0.09));
  }
  float axis = asin(x) - p_travel + 0.42*(v-0.12);
  if (p_layer < 2.5) {
    float span = p_beam * (0.85 + 0.36*v);
    float cut = abs(v-0.06) - 0.355;
    float pane = max(abs(axis)-span,cut);
    float echo = max(abs(axis+1.64*span)-0.22*span, abs(v-0.19)-0.15);
    float d = max(panel, min(pane,echo));
    float alpha = fillw(d,0.17);
    float edge = fillw(max(abs(axis+0.70*span)-0.19*span,abs(v-0.245)-0.14),0.07);
    vec3 shine = mix(mix(c1,c0,0.52),c2,0.27+0.73*edge) * (1.45+0.75*edge);
    if (EDGE > 0.2) alpha *= 0.34 + 0.39*edge + 0.26*halo(abs(axis),span);
    return vec4(shine,alpha);
  }
  float angle = clamp(p_travel-0.105, -1.48, 1.48);
  vec2 g = q - vec2(0.624*sin(angle), 0.46-0.142*cos(angle));
  float star = pow(sqrt(abs(g.x)*1.24)+sqrt(abs(g.y)*0.81),2.0) - 0.153*p_gleam;
  float bead = length(g) - 0.043*p_gleam;
  float d = min(star,bead);
  vec3 sparkle = mix(c1,c0*1.9,fillw(bead,0.08)) + 0.44*c2;
  return vec4(sparkle,fillw(d,0.13));
}`,
});
