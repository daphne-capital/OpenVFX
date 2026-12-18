import { defineShape } from '../core/index.ts';

// The blade, colonies and nap share a bent centre line so that even the outer
// hairs follow the silhouette when the player changes the leaf's proportions.
export const leafFuzz = defineShape({
  name: 'leaf-fuzz',
  about: 'A ribbed leaf with a creeping cover of down or open lace.',
  params: { layer: 0, breadth: 0.45, bend: 0.1, spread: 0.93, growth: 0.64, grain: 6, nap: 0.04, lace: 0, phase: 0 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 q = vec2(dot(uv, vec2(0.8, 0.6)), dot(uv, vec2(-0.6, 0.8)));
    float x = q.x;
    float y = q.y - p_bend * (0.34 - x*x);
    float t = clamp((x + 0.78) / 1.81, 0.0, 1.0);
    float arc = max(0.0, 4.0*t*(1.0-t));
    float radius = p_breadth * pow(arc, 0.78) * (1.3 - 0.65*t);
    float edge = max(abs(y) - radius, max(-0.78-x, x-1.03));
    edge += 0.008 * sin(68.0*x + sign(y)*1.7) * arc;
    float rib = abs(y) - mix(0.03, 0.003, t);
    if (p_layer < 0.5) {
      float stalk = max(rib, max(-1.07-x, x-0.62));
      float d = min(edge, stalk);
      float h = abs(y)/p_breadth;
      float vein = x - h*(0.23 + 0.2*h) + sign(y)*0.065;
      float twig = abs(fract(vein*3.85 + 0.5) - 0.5) / 3.85;
      float ribs = min(rib, twig - (0.017 - 0.014*h) + 0.04*smoothstep(0.67, 0.94, t));
      float shade = 0.25 + 0.37*step(0.0, y) + 0.23*h + 0.09*cos(vein*24.19);
      vec3 blade = mix(c1, c0, clamp(shade,0.0,1.0));
      blade = mix(blade, c2, 0.87*fillw(ribs,0.035));
      return vec4(inked(blade,d), fillw(d,0.16));
    }
    vec2 leaf = vec2(x, y*0.46/p_breadth);
    vec2 seed = vec2(p_phase, 3.1);
    float cloud = vnoise(leaf*5.0+seed);
    float fuzz = vnoise(leaf*19.0-seed);
    float spread = length((leaf-vec2(-0.38,0.09))*vec2(0.79,1.2));
    // T keeps counting across periods, so the colony stays grown until release.
    float age = clamp((T-0.1)/(2.0*p_growth),0.0,1.0);
    float front = mix(-0.16,p_spread,age*(1.7-0.7*age));
    float border = spread + 0.32*(cloud-0.5) + 0.12*(fuzz-0.5) - front;
    float cover = max(edge+0.036,border);
    vec2 field = leaf * p_grain + seed + vec2(cloud,fuzz)*0.36;
    field.x += 0.5*mod(floor(field.y),2.0);
    vec2 cell = floor(field);
    float h = hash21(cell);
    vec2 jitter = vec2(h,hash21(cell+2.7))-0.5;
    vec2 local = fract(field)-0.5 - jitter*mix(0.32,0.06,p_lace);
    float r = length(local);
    float a = atan(local.y, local.x + 0.00001);
    float petal = 0.365 + 0.073*sin(6.0*a+h) + 0.022*h;
    float gap = (petal-r)/p_grain;
    if (p_layer < 1.5) {
      float down = cover + 0.04 + (0.54-fuzz)*0.11 + 0.023*sin(a*11.0+h)*r;
      float mesh = max(cover, gap);
      float d = mix(down,mesh,p_lace);
      float loft = clamp(0.34 + 0.50*fuzz + 0.27*cloud - 0.48*r,0.0,1.0);
      vec3 cotton = mix(c1,c0,0.42 + 0.58*loft);
      cotton = mix(cotton,c2,smoothstep(0.56,0.91,loft));
      return vec4(cotton,fillw(d,0.055));
    }
    // Fine, tapered tufts radiate around staggered rosettes. In lace the
    // strokes outline the eyelets instead of closing over their centres.
    float tuft = abs(fract(a*2.55 + h + 0.24*r)-0.5)*r*0.39;
    float hair = max(tuft-0.036*(1.0-r),r-0.26-p_nap*p_grain*h);
    float trim = max(abs(gap)-0.012, cover);
    float d = mix(max(hair/p_grain,cover-p_nap), trim, p_lace);
    return vec4(mix(c0,c1,smoothstep(0.14,0.42,r)),fillw(d,0.018));
  }`,
});
