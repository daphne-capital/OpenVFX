// Both passes use the same conservative screen rectangle. Near/far unprojection also works for ortho.
export const vertex = `
uniform vec4 bounds;
out vec2 uvScreen;
void main() {
  uvScreen = mix(bounds.xy, bounds.zw, position.xy);
  gl_Position = vec4(uvScreen * 2. - 1., 0., 1.);
}`;

const rays = `
in vec2 uvScreen;
uniform mat4 clipToBox, boxToClip;
uniform highp sampler2D sceneZ;
vec3 pointAt(float depth) {
  vec4 p = clipToBox * vec4(uvScreen * 2. - 1., depth * 2. - 1., 1.);
  return p.xyz / p.w;
}
vec2 interval(out vec3 p, out vec3 d) {
  p = pointAt(0.);
  float z = 1.;
#ifdef WITH_DEPTH
  z = texture(sceneZ, uvScreen).r;
#endif
  d = pointAt(z) - p;
  float dist = length(d);
  d /= max(dist, .000001);
  vec3 inv = mix(vec3(-1.), vec3(1.), greaterThanEqual(d,vec3(0.))) / max(abs(d),vec3(.000001));
  vec3 mid = -p * inv, lo = mid - abs(inv), hi = mid + abs(inv);
  return vec2(max(0., max(lo.x,max(lo.y,lo.z))), min(dist,min(hi.x,min(hi.y,hi.z))));
}`;

export const march = `${rays}
layout(location=0) out vec4 result;
uniform mat4 boxToWorld, worldToBox;
uniform vec4 paint[3], lights[8], clockSeed, recipe;
uniform highp sampler3D grain, baked;
uniform vec4 sampleFrames;
uniform int marchSteps;
uniform bool relief;
float voxel(vec3 p, float i) {
  vec3 tile = vec3(mod(i,4.),mod(floor(i/4.),4.),floor(i/16.));
  vec3 uv = clamp(p*.5+.5, .5/vec3(32,32,24), 1.-.5/vec3(32,32,24));
  return textureLod(baked, (tile+uv)/vec3(4.,4.,sampleFrames.w), 0.).r;
}
float noiseAt(vec3 p) { return textureLod(grain, p/32., 0.).r; }
float densityAt(vec3 p) {
  vec3 q = p * 2.8 + vec3(clockSeed.z * 71., -clockSeed.x * recipe.z, clockSeed.z * 89.);
  float n = noiseAt(q) * .64 + noiseAt(q * 2.3) * .26 + noiseAt(q * 5.2) * .1;
  if (relief) n += .16 * (noiseAt(q * 10.7) - .5);
  float edge = 1. - max(abs(p.x),max(abs(p.y),abs(p.z)));
  if(sampleFrames.w>0.) {
    float angle = clockSeed.z * 6.283185;
    float c=cos(angle), s=sin(angle);
    p.xz = mat2(c,s,-s,c)*p.xz;
    float mass = mix(voxel(p,sampleFrames.x),voxel(p,sampleFrames.y),sampleFrames.z);
    return mass * smoothstep(0.,.12,edge) * max(0.,1.+recipe.y*(n-.5)) * 3.5;
  }
  float body = .42 - dot(p,p) + (n - .5) * recipe.y * 1.02;
  return smoothstep(0.,.15,edge) * smoothstep(-.08,.32,body) * (.48 + n);
}
float transmittance(vec3 p, vec3 stepToLight) {
  float sum = 0.;
  for(int i=0;i<4;i++){ p += stepToLight; sum += densityAt(p); }
  return exp(-sum * length(stepToLight) * recipe.x * 2.2);
}
void main() {
  vec3 p, d;
  vec2 span = interval(p,d);
  result = vec4(0.);
  if(span.y <= span.x) return;
  float ds = (span.y-span.x)/float(marchSteps);
  p += (span.x + .5*ds)*d;
  for(int i=0;i<marchSteps;i++,p+=ds*d){
    float den = densityAt(p);
    if(den<.003) continue;
    float sky = transmittance(p,vec3(-.08,.16,.04));
    vec3 illumination = vec3(.63+.37*sky);
    vec3 world = (boxToWorld*vec4(p,1.)).xyz;
    for(int k=0;k<4;k++){
      vec4 light = lights[k*2];
      if(light.w<=0.) break;
      vec3 delta = light.xyz-world;
      float falloff = max(0.,1.-length(delta)/light.w);
      if(falloff<=0.) continue;
      vec3 path = mat3(worldToBox)*delta;
      float through = transmittance(p, path * min(.2,.19/max(.001,length(path))));
      illumination += .52 * lights[k*2+1].rgb * through * falloff * falloff;
    }
    float weight = (1.-result.a)*(1.-exp(-den * ds * recipe.x * 3.));
    if (relief) {
      // Store transmitted key + local light, the opacity centroid along this ray, and mass.
      // The authored full-resolution surface supplies albedo and gates every visible sample.
      float lamp = dot(illumination - vec3(.63+.37*sky), vec3(.21,.72,.07));
      result += weight * vec4(clamp(sky + lamp,0.,1.), (float(i)+.5)/float(marchSteps), min(den,1.), 1.);
      if(result.a>.995) break;
      continue;
    }
    float t = clamp(mix(.12+.84*sky-.21*den,den,recipe.w),0.,1.);
    vec3 color = mix(mix(paint[2].rgb,paint[1].rgb,min(1.,2.*t)),paint[0].rgb,max(0.,2.*t-1.));
    result += weight*vec4(color * (illumination + .45*recipe.w),1.);
    if(result.a>.995) break;
  }
}`;

export const composite = `${rays}
layout(location=0) out vec4 pc_fragColor;
#define gl_FragColor pc_fragColor
uniform sampler2D image;
uniform vec3 opacityAddGain;
void main(){
  vec3 p,d;
  vec2 span=interval(p,d);
  if(span.y<=span.x) discard;
  vec4 clip = boxToClip*vec4(p+d*span.x,1.);
  gl_FragDepth = clamp(.5+.5*clip.z/clip.w,0.,1.);
  vec4 v = texture(image,uvScreen);
  if(v.a<.001) discard;
  float a=v.a*opacityAddGain.x;
  pc_fragColor=sRGBTransferEOTF(vec4(v.rgb/v.a,1.));
  pc_fragColor.rgb *= mix(1.,opacityAddGain.z,opacityAddGain.y);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  pc_fragColor=vec4(pc_fragColor.rgb*a,a*(1.-opacityAddGain.y));
}`;

/** A promoted layer is still drawn by the original shape/sheet program. Only the lighting field
 * is reduced; neither coverage nor the material colour ramp is filtered through the march target. */
export const relief = `
uniform sampler2D uRelief;
uniform vec4 uReliefView, uReliefParams, uReliefBounds;
vec4 vfxFold;
vec2 vfxSurface(vec2 uv) {
  vfxFold = vec4(0.);
  if (uReliefParams.z == 0.) return uv;
  vec2 st = (gl_FragCoord.xy - uReliefView.xy) / uReliefView.zw;
  if (any(lessThan(st,uReliefBounds.xy)) || any(greaterThan(st,uReliefBounds.zw))) return uv;
  vec2 size = vec2(textureSize(uRelief,0));
  vec2 xy = st*size - .5;
  vec4 ref = texelFetch(uRelief,ivec2(floor(xy+.5)),0);
  if (ref.a < .01) return uv;
  vec4 field = ref;
  if (uReliefParams.w > 1.) {
    vec2 f = fract(xy);
    vec4 sum = vec4(0.);
    float norm = 0.;
    for (int i=0;i<4;i++) {
      vec2 off = vec2(i&1,i>>1);
      vec2 coord = floor(xy)+off;
      vec2 tap = (coord+.5)/size;
      if (any(lessThan(tap,uReliefBounds.xy)) || any(greaterThan(tap,uReliefBounds.zw))) continue;
      vec4 s = texelFetch(uRelief,ivec2(coord),0);
      vec2 w = 1.-abs(f-off);
      float dz = abs(s.g/max(.01,s.a)-ref.g/ref.a);
      float weight = w.x*w.y / (1.+64.*dz*dz+12.*abs(s.a-ref.a));
      sum += weight*s; norm += weight;
    }
    field = sum/max(.0001,norm);
  }
  vfxFold = vec4(field.rgb/max(.01,field.a),field.a);
  float fade = 1.-smoothstep(.78,1.,max(abs(uv.x),abs(uv.y)));
  // Oblique views separate the near face from the rear, without stretching the outer rim.
  float grazing = smoothstep(.2,.8,length(uReliefParams.xy));
  return uv + uReliefParams.xy * (.5-vfxFold.g) * (.55+.75*grazing) * field.a * fade;
}
void vfxShade(inout vec3 rgb, inout float a) {
  if (vfxFold.a <= 0.) return;
  float strength = uReliefParams.z * vfxFold.a;
  float fold = clamp(1.24*(vfxFold.r-.45)+.33*(vfxFold.b-.5),-.38,.48);
  rgb *= 1.+strength*fold;
  a *= 1.-strength*.13*(1.-smoothstep(.0,.55,a))*(1.-vfxFold.b);
}
`;
