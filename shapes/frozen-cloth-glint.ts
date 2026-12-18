import { defineShape } from '../core/index.ts';

// All three passes share the hem in material coordinates. The ice grows out of
// the thread, so it still follows the seam when the folds or drape change.
export const frozenHem = defineShape({
  name: 'frozen-cloth-hem',
  about: 'Pleated fabric, fern ice along its seam and a grazing reflection on the frozen edge.',
  params: { pass: 0, folds: 4, depth: 0.6, sag: 0.19, crystals: 7, frost: 0.23, needle: 0.41, star: 0.17, travel: 0.5, open: 1 },
  glsl: `
float twig(vec2 v, vec2 tip) {
  return length(v - tip * clamp(dot(v, tip) / dot(tip, tip), 0.0, 1.0));
}
vec4 shape(vec2 uv) {
  float x = uv.x;
  float a = (x + 0.8) * 3.927 * p_folds + PLAY * 2.5;
  float crease = sin(a + 0.38 * sin(a));
  float seam = 0.22*x - p_sag*(1.0 - 1.5*x*x) + 0.036*crease;
  float y = uv.y - seam;
  float end = abs(x) - 0.79*p_open;
  float cut = max(end, abs(y) - 0.8*p_open);
  float grain = max(0.005, PIXEL*0.52);
  if (p_pass < 0.5) {
    float h = y / p_depth;
    float roll = a - 1.25*h + 0.45*sin(4.0*x + 2.1*h);
    float lit = 0.5 + 0.5*cos(roll + 0.55*sin(roll));
    float shade = 0.16 + 0.64*lit + 0.14*sin(roll*2.0 + 0.6);
    float weave = sin(146.0*x - 40.0*y)*sin(140.0*y + 27.0*x);
    vec3 cloth = mix(c0,c1,clamp(shade + 0.052*weave,0.0,1.0));
    cloth = mix(cloth,c2,0.44*smoothstep(0.76,1.0,lit));
    float edge = max(end + 0.12*y, max(-y-0.068, y-p_depth*(0.84+0.07*sin(roll)+0.09*x)));
    float hem = abs(y-0.054)-0.028;
    cloth = mix(cloth,c0,0.64*fillw(hem,0.05));
    float thread = max(abs(y-0.055)-grain,abs(fract(18.0*x - 0.65*y)-0.5)-0.29);
    cloth = mix(cloth,c2,0.84*fillw(thread,0.012));
    return vec4(inked(cloth,edge),fillw(edge,0.13));
  }
  if (p_pass < 1.5) {
    float col = (x+0.79)*p_crystals/1.58;
    float seed = hash21(vec2(floor(col),PLAY*12.0));
    float size = p_frost*(0.58+0.42*seed);
    vec2 v = vec2((fract(col)-0.5)*1.58/p_crystals + y*(seed-0.5)*0.32,-y);
    float stem = twig(v,vec2(0.0,size));
    v.x = abs(v.x);
    float reach = min(size*0.32,0.68/p_crystals);
    float fern = min(stem,twig(v-vec2(0.0,size*0.31),vec2(reach,size*0.29)));
    fern = min(fern,twig(v-vec2(0.0,size*0.60),vec2(reach*0.71,size*0.22)));
    float ridge = abs(y+0.012)-0.032-0.012*crease;
    float rime = min(fern-max(0.016,grain),ridge);
    float tip = abs(v.y-size) + v.x*1.7 - min(0.047,0.40/p_crystals);
    float d = max(cut,min(rime,tip));
    vec3 ice = mix(c0,c1,smoothstep(-0.06,0.025,y));
    ice = mix(ice,c2,0.75*step(0.0,x-p_travel+0.1)*step(x,p_travel+0.1)+0.2*step(tip,0.0));
    return vec4(ice,fillw(d,0.023));
  }
  float dx = x - p_travel;
  float beam = abs(dx + p_needle*0.22) / p_needle;
  float width = max(grain,0.017)*(1.0 - min(beam,1.0)*0.83);
  float line = max(abs(y)-width, (beam-1.0)*p_needle);
  float point = p_star*(0.92+0.08*cos(p_travel*17.0));
  vec2 b = abs(vec2(dx+0.16*y,y));
  float spike = min(3.5*b.x+b.y, b.x+4.2*b.y)-point;
  float gleam = min(line,spike*0.36);
  vec3 ray = mix(c1,c0,smoothstep(0.0,0.7,1.0-beam));
  ray = mix(ray,c2,1.0-smoothstep(0.0,0.055,length(b)));
  float shine = halo(max(gleam,0.0),0.034)*0.36*smoothstep(0.2,0.7,EDGE);
  return vec4(ray,max(fillw(gleam,0.018),shine)*fillw(cut,0.05)*smoothstep(0.001,0.025,p_needle));
}`,
});
