import { defineShape } from '../core/define.ts';

// Use the same curved midrib, branching veins and fine ribs in both optical paths.
const tissue = `
float midrib(float x) {
  return 0.078 * (x*x - 0.31);
}
vec3 leafColour(vec2 q) {
  float y = (q.y - midrib(q.x)) / p_breadth;
  float h = abs(y);
  float branch = q.x - h * (0.68 + h * 0.72) + 0.12 + step(0.0,y) * 0.055;
  float fine = abs(fract((branch + 0.06 * sin(24.0*h)) / 0.056 + 0.5) - 0.5);
  float side = abs(fract(branch / 0.248 + 0.5) - 0.5) * 0.248;
  float ridge = 1.0 - smoothstep(0.012,0.035,side + 0.035*h);
  float spine = fillw(h - 0.022 + 0.014*q.x, 0.15);
  float sun = 0.24 + 0.32*step(0.0,y) + 0.33*h + 0.14*q.x;
  vec3 field = mix(c1, c0, sun + 0.12*smoothstep(0.0,0.36,fine)) * (0.72 + 0.28 * smoothstep(0.0,0.34,h));
  return mix(field,c2,max(spine,0.85*ridge));
}
`;

export const dewBlade = defineShape({
  name: 'dew-blade',
  about: 'A pointed leaf with a curved stem and a branching network of veins.',
  params: { breadth: 1 },
  glsl: tissue + `vec4 shape(vec2 uv) {
    uv.y *= 0.69;
    float v = abs(uv.y - midrib(uv.x));
    float t = (uv.x + 0.775) / 1.7;
    float w = 0.465 * p_breadth * pow(max(0.0, 4.0*t*(1.0-t)), 0.84) * (1.29 - 0.6*t);
    float blade = max(v - w, max(-t,t-1.0));
    float stem = max(v-0.03,abs(uv.x+0.79)-0.15);
    float d = min(blade,stem);
    return vec4(inked(leafColour(uv),d),fillw(d,0.35));
  }`,
});

export const dewLens = defineShape({
  name: 'dew-lens',
  about: 'A round bead with a magnified view, a dark contact edge and a crescent of focused light.',
  params: { x: 0, y: 0, breadth: 1, radius: 0.2, zoom: 2.3 },
  glsl: tissue + `vec4 shape(vec2 uv) {
    vec2 q = uv * 1.35;
    float r = length(q);
    float bend = mix(1.0/p_zoom,1.0,pow(min(1.0,r),4.0));
    vec2 sampleAt = vec2(p_x,p_y) + p_radius*q*bend;
    vec3 colour = leafColour(sampleAt);
    float lightSide = dot(q,vec2(-0.36,0.93));
    colour *= 0.97 - 0.42*smoothstep(0.54,0.94,r) - 0.18*lightSide;
    float pool = fillw(length(q-vec2(0.08,-0.16))-0.75,0.3) *
                 smoothstep(0.72,0.89,length(q+vec2(0.06,-0.18)));
    colour = mix(colour,mix(c2,c0,0.36)*1.24,pool*0.95);
    colour = mix(colour,c0,smoothstep(0.86,0.94,r));
    colour = mix(colour,c1*0.44,smoothstep(0.945,0.98,r));
    vec2 spot = q + vec2(0.24,-0.53);
    float gloss = fillw(length(vec2(spot.x-0.45*spot.y,1.45*spot.y))-0.24,0.14);
    gloss = max(gloss,fillw(length(q-vec2(-0.56,0.28))-0.085,0.12));
    colour = mix(colour,c2*1.35,gloss);
    return vec4(inked(colour,r-1.0),fillw(r-1.0,0.4));
  }`,
});

export const dewStar = defineShape({
  name: 'dew-star',
  about: 'A four-point sun reflection with tapering rays.',
  params: {},
  glsl: `vec4 shape(vec2 uv) {
    vec2 q = abs(uv)*vec2(1.2,1.0);
    float d = (q.x+0.15)*(q.y+0.15)-0.15;
    return vec4(mix(c0,c1,length(q)*0.55),fillw(d,0.16));
  }`,
});
