import { SHEET_FS } from '../../core/flipbook-glsl.ts';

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
vec2 interval(out vec3 p, out vec3 d, out float exitBox) {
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
  exitBox = min(hi.x,min(hi.y,hi.z));
  return vec2(max(0., max(lo.x,max(lo.y,lo.z))), min(dist,exitBox));
}`;

const grid = `
uniform bool automatic;
uniform highp sampler3D baked;
uniform vec4 sampleFrames;
float voxel(vec3 p, float i) {
  vec3 tile = vec3(mod(i,4.),mod(floor(i/4.),4.),floor(i/16.));
  vec3 uv = clamp(p*.5+.5, .5/vec3(32,32,24), 1.-.5/vec3(32,32,24));
  return textureLod(baked, (tile+uv)/vec3(4.,4.,sampleFrames.w), 0.).r;
}
// The sheet baker projects from solver z=0; local positive Z faces the camera.
float massAt(vec3 p) {
  p.z = -p.z;
  float m = mix(voxel(p,sampleFrames.x),voxel(p,sampleFrames.y),sampleFrames.z);
  float edge = 1.-max(abs(p.x),max(abs(p.y),abs(p.z)));
  return max(0.,m-.007)*smoothstep(0.,.09,edge);
}`;

export const march = `${rays}${grid}
layout(location=0) out vec4 result;
uniform mat4 boxToWorld, worldToBox;
uniform vec4 paint[3], lights[8], clockSeed, recipe;
uniform highp sampler3D grain;
uniform int marchSteps;
float noiseAt(vec3 p) { return textureLod(grain, p/32., 0.).r; }
float densityAt(vec3 p) {
  vec3 q = p * 2.8 + vec3(clockSeed.z * 71., -clockSeed.x * recipe.z, clockSeed.z * 89.);
  float n = noiseAt(q) * .64 + noiseAt(q * 2.3) * .26 + noiseAt(q * 5.2) * .1;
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
  float exitBox;
  vec2 span = interval(p,d,exitBox);
  result = vec4(0.);
  if(span.y <= span.x) return;
  if (automatic) {
    // Integrate optical depth on both sides of the first opaque surface. Store
    // the visible centroid along the ray and the visible share of the column.
    float stepSize = (exitBox-span.x)/float(marchSteps);
    float stop = (span.y-span.x)/stepSize;
    float total = 0., visible = 0., moment = 0.;
    p += (span.x + .5*stepSize)*d;
    for (int i=0;i<marchSteps;i++,p+=stepSize*d) {
      float tau = massAt(p)*stepSize*11.;
      total += tau;
      float a = (1.-visible)*(1.-exp(-tau*clamp(stop-float(i),0.,1.)));
      visible += a;
      moment += a*(float(i)+.5)/float(marchSteps);
    }
    result = vec4(moment/max(.0001,visible), visible/max(.0001,1.-exp(-total)), min(total,1.), visible);
    return;
  }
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
    float t = clamp(mix(.12+.84*sky-.21*den,den,recipe.w),0.,1.);
    vec3 color = mix(mix(paint[2].rgb,paint[1].rgb,min(1.,2.*t)),paint[0].rgb,max(0.,2.*t-1.));
    result += weight*vec4(color * (illumination + .45*recipe.w),1.);
    if(result.a>.995) break;
  }
}`;

export const composite = `${rays}${grid}
#define VOLUME_SHEET
uniform mat4 boxToWorld, worldToBox;
uniform sampler2D uTex;
uniform vec4 uTexUv;
uniform float cursor, sideView;
uniform vec3 tint, markCenter, markU, markV;
vec3 site;
${SHEET_FS}
// Short shadow rays from the visible scattering centre, in the same grid as the view ray.
float volumeShadow(vec3 delta) {
  vec3 path = mat3(worldToBox)*delta;
  vec3 h = path*min(.25,.18/max(length(path),.001));
  float tau = 0.;
  for (int i=1; i<=4; i++) tau += massAt(site+float(i)*h);
  return mix(.24,.9,smoothstep(.12,.82,sideView))*exp(-tau*length(h)*6.);
}
layout(location=0) out vec4 pc_fragColor;
#define gl_FragColor pc_fragColor
uniform sampler2D image;
uniform vec3 opacityAddGain;
void main(){
  vec3 p,d;
  float exitBox;
  vec2 span=interval(p,d,exitBox);
  if(span.y<=span.x) discard;
  vec4 clip = boxToClip*vec4(p+d*span.x,1.);
  gl_FragDepth = clamp(.5+.5*clip.z/clip.w,0.,1.);
  vec4 v = texture(image,uvScreen);
  if (automatic) {
    // Keep the front projection's fine coverage and heat. As the camera moves
    // around the box, sample the actual visible fold and use integrated opacity.
    float side = smoothstep(.12,.75,sideView);
    float mid = mix(span.x,exitBox,v.r);
    site = p+d*mid;
    // The billboard can be pitched relative to world up, even at zero yaw.
    // Reproject its original mark for the head-on view rather than stretching
    // a slice of the world box. This also preserves in-plane rotation and tint.
    vec3 o = (boxToWorld*vec4(p,1.)).xyz-markCenter, dir = mat3(boxToWorld)*d;
    vec3 normal = cross(markU,markV);
    float denom = dot(normal,dir);
    float front = abs(denom)>1e-10 ? -dot(normal,o)/denom : mid;
    vec3 hit = o+dir*front;
    vec2 flatUV = vec2(dot(hit,markU)/dot(markU,markU),dot(hit,markV)/dot(markV,markV));
    vec2 uv = side >= 1. ? site.xy : mix(flatUV,site.xy,side);
    vSheetPos = (boxToWorld*vec4(site,1.)).xyz;
    vSheetCenter = boxToWorld[3].xyz;
    vSheetU = vec4(boxToWorld[0].xyz,1.);
    vSheetV = boxToWorld[1].xyz;
    foldAngle = side;
    foldMass = v.a;
    vec4 paint = sheetPixel(uv,cursor);
    if (max(abs(uv.x),abs(uv.y))>1.) paint=vec4(0.);
    float share = v.g;
    if (span.y >= exitBox) share = 1.;
    else share = mix(smoothstep(-.07,.07,span.y-front),share,smoothstep(0.,.035,v.b));
    // No disconnected slivers from the front image outside a grazing ray's column.
    float support = mix(1.,smoothstep(0.,.08,v.b),smoothstep(.1,.6,side));
    float a = mix(paint.a*share*support, v.a*(.66+.44*paint.a), side);
    v = vec4(foldColor*tint*a,a);
  }
  if(v.a<.001) discard;
  float a=v.a*opacityAddGain.x;
  pc_fragColor=sRGBTransferEOTF(vec4(v.rgb/v.a,1.));
  pc_fragColor.rgb *= mix(1.,opacityAddGain.z,opacityAddGain.y);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  pc_fragColor=vec4(pc_fragColor.rgb*a,a*(1.-opacityAddGain.y));
}`;
