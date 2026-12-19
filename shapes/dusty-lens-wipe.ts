import { defineShape } from '../core/define.ts';

export const opticRim = defineShape({
  name: 'optic-rim',
  about: 'Bevelled retaining ring with cut grips and two curved reflections on the glass.',
  params: { bezel: 0.115, shine: 0.5 },
  glsl: `vec4 shape(vec2 uv) {
    float r = length(uv);
    float a = atan(uv.y, uv.x + 0.00001);
    float t = (r - 0.78) / p_bezel;
    float edge = max(0.78 - r, r - 0.78 - p_bezel);
    float key = dot(uv, vec2(-0.72,0.69));
    float sheen = smoothstep(-0.6,0.8,key);
    float grip = step(0.62,cos(a * 64.0)) * step(0.5,t);
    vec3 metal = mix(c1,c0,0.16 + 0.65 * sheen - 0.13 * grip);
    metal = mix(metal,c1,1.0-smoothstep(0.07,0.24,abs(t-0.36)));
    metal = mix(metal,c2,step(0.72,t) * smoothstep(0.1,0.65,abs(key)));
    float rim = fillw(edge,0.08);
    float glass = max(abs(r-0.69)-0.036, 0.56-key);
    float bounce = max(abs(r-0.712)-0.022, 0.54+key);
    float inner = max(abs(r-0.59)-0.021, 0.54-key);
    float reflection = fillw(min(inner,min(glass,bounce)),0.04);
    return vec4(mix(mix(c0,c2,p_shine),inked(metal,edge*2.5),rim),max(rim,reflection));
  }`,
});

// The moving edge is a bowed chord. Both the powder and the folded hem
// measure distance from it, so they meet even when the sweep is rotated.
const contact = `
  float contactX(vec2 v) {
    return v.x - p_front + p_bow*v.y*v.y + 0.012*sin(25.0*v.y+p_salt);
  }`;

export const lensPowder = defineShape({
  name: 'lens-powder',
  about: 'Clumps and fine grit on the unwiped side of a circular lens.',
  params: { front: 0, bow: 0.25, salt: 1, grain: 12, load: 0.6 },
  glsl: `${contact}
  float grit(vec2 q, float scale) {
    vec2 cell = floor(q);
    vec2 offset = vec2(hash21(cell),hash21(cell+9.7));
    float d = length(fract(q)-0.5-(offset-0.5)*0.54);
    return fillw((d - scale*(0.08+0.29*hash21(cell+2.4))) / p_grain,0.03);
  }
  vec4 shape(vec2 uv) {
    float behind = contactX(uv);
    float margin = length(uv)-0.783;
    float mask = fillw(max(margin,-behind),0.05);
    vec2 q = uv*p_grain + vec2(p_salt,3.2);
    float cloud = vnoise(q*0.62) * 0.44 + vnoise(q*1.37)*0.36 + vnoise(q*3.25)*0.2;
    float fleck = grit(q,0.85+0.72*p_load);
    float fine = grit(q*2.37,0.55+0.66*cloud);
    float ridge = 1.0-smoothstep(0.012,0.075+0.05*cloud,behind);
    float haze = smoothstep(0.65-0.45*p_load,0.92-0.34*p_load,cloud);
    float dust = EDGE > 0.2 ? 0.13+0.64*haze : step(0.52,haze);
    vec3 col = mix(c1,c0,0.22+0.6*cloud);
    col = mix(col,c2,max(fleck,ridge*fine));
    col = mix(col,c1,0.72*fine);
    return vec4(col,mask*max(max(fleck,fine),max(dust,ridge)));
  }`,
});

export const lensHem = defineShape({
  name: 'lens-hem',
  about: 'Folded cleaning cloth with a stitched selvage pressed against round glass.',
  params: { front: 0, bow: 0.25, salt: 1, band: 0.18 },
  glsl: `${contact}
  vec4 shape(vec2 uv) {
    float x = -contactX(uv);
    float t = x / p_band;
    float fold = 0.012*sin(43.0*uv.y + p_salt);
    float d = max(max(-x-0.014,x-p_band-fold),length(uv)-0.79);
    float stitch = step(0.0,cos(92.0*uv.y))*step(abs(t-0.68),0.055);
    vec3 fabric = mix(c0,c1,smoothstep(0.14,0.75,t));
    fabric = mix(fabric,c2,max(stitch,1.0-smoothstep(0.04,0.16,abs(t-0.18))));
    return vec4(inked(fabric,d*2.0),fillw(d,0.09));
  }`,
});

export const polishStar = defineShape({
  name: 'polish-star', about: 'Four fine points with a bright polished centre.', params: { pinch: 0.24 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 q = abs(uv);
    float d = (q.x*q.y + p_pinch*(q.x+q.y-0.86))*0.8;
    return vec4(mix(c0,c1,smoothstep(0.0,0.48,length(q))),fillw(d,0.16));
  }`,
});
