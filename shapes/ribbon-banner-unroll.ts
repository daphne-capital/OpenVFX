import { defineShape } from '../core/index.ts';

// One coordinate system for both layers of cloth, their woven border and the
// two rolls. The exposed span grows while the radius of the wound cloth falls.
export const ribbonBanner = defineShape({
  name: 'ribbon-banner-unroll',
  about: 'A bowed sash with turned-back swallowtails and tightly rolled ends.',
  params: { layer: 0, span: 0.65, height: 0.2, tail: 0.24, roll: 0.06, arch: 0.06, ripple: 0.02, trim: 0.1 },
  glsl: `vec4 shape(vec2 uv) {
    float x = abs(uv.x);
    float h = p_height;
    float r = p_roll;
    float s = p_span;
    float t = min(x / s, 1.0);
    float bend = p_arch * (0.45 - t*t);
    float phase = 6.283185 * PLAY - 12.0 * U;
    float wave = p_ripple * sin(10.0 * uv.x + phase);
    float y = uv.y - bend - wave;
    float lightBand = sin(14.0 * uv.x + phase * 0.55);
    float d = max(x - s, abs(y) - h);
    if (p_layer < 0.5) {
      // The loose end passes behind the face, then kicks up at the points.
      float len = max(0.001, p_tail);
      float f = clamp((x-s)/len, 0.0, 1.0);
      float release = smoothstep(0.7, 2.4, len/r);
      float bottom = h * release * (0.68 + 0.26*sin(f*3.8) - 0.21*f);
      float v = (y + bottom - wave*f*release) / h;
      float cut = len * (0.36 * (1.0 - abs(v)/0.8));
      float cloth = max(max(s-0.3*len-x, x-s-len+cut), (abs(v)-0.8)*h);
      float fold = max(max(s-0.3*len-x, x-s), abs(y+h+0.15*h) - 0.4*h);
      float shade = smoothstep(0.0, 0.7, f);
      vec3 back = mix(c1, c0, 0.12 + 0.64*shade);
      back = mix(back, c2, fillw((abs(abs(v)-0.62)-p_trim*0.38)*h, 0.03));
      back *= 0.64 + 0.34*shade;
      back = mix(back, c1*0.42, fillw(fold, 0.08));
      return vec4(inked(back, cloth*2.0), fillw(cloth, 0.1));
    }
    if (p_layer < 1.5) {
      float side = smoothstep(0.62, 1.0, t);
      float sheen = 0.5 + 0.5 * lightBand;
      vec3 silk = mix(c0, c1, 0.14 + side*0.6 + 0.16*sheen);
      silk = mix(silk, c2, 0.17*pow(sheen, 5.0));
      silk *= 0.94 + 0.1 * y/h;
      return vec4(inked(silk, d*2.0), fillw(d, 0.15));
    }
    if (p_layer < 2.5) {
      float edge = abs(y)/h;
      float piping = (edge - 0.74)*h;
      float inset = s-x-r;
      vec2 q = vec2(inset/h-0.37, y/h);
      float gem = (abs(q.x) + abs(q.y)*0.67 - 0.235*smoothstep(0.6, 1.35, (s-r)/h))*h;
      float seam = stroke(piping, p_trim*h);
      float trim = max(seam, fillw(gem,0.05)) * fillw(max(-inset,d),0.04);
      vec3 thread = mix(c0, c1, 0.35 + 0.23*lightBand);
      return vec4(thread, trim);
    }
    // Elliptical cross-section at the top of the moving cylindrical lip.
    vec2 z = vec2((x-s)/r, (y-h)/(r*0.48));
    float lid = (length(z)-1.0)*r*0.48;
    float tube = max(abs(x-s)-r, max(y-h, -h-y-0.46*r*sqrt(max(0.0, 1.0-z.x*z.x))));
    float outline = min(tube,lid);
    float gleam = max(0.0, 1.0-abs(z.x+0.27));
    vec3 roll = mix(c1,c0,0.2+0.78*gleam);
    roll = mix(roll,c2,0.72*pow(gleam,4.0));
    float wrap = length(z)*12.0 - atan(z.y,z.x+0.0001) + 17.0*s;
    vec3 rim = mix(c1*0.5,c2,0.45+0.45*cos(wrap));
    roll = mix(roll,rim,fillw(lid,0.03));
    return vec4(inked(roll,outline*2.5),fillw(outline,0.07));
  }`,
});
