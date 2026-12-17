import { defineShape } from '../core/index.ts';

export const sunPlate = defineShape({
  name: 'sun-plate',
  about: 'A bevelled dial plate with a chased inner circle and revolving raking light.',
  params: { rim: 0.12, bearing: 1 },
  glsl: `vec4 shape(vec2 uv) {
    float r = length(uv);
    float d = r - 0.94;
    float lip = 0.94 - p_rim;
    vec2 sun = -vec2(cos(p_bearing), sin(p_bearing));
    float side = dot(uv, sun);
    float grain = vnoise(uv * 19.0 + PLAY * 6.0);
    vec3 face = mix(c0,c2,0.32 + 0.21 * side + 0.09 * grain);
    float etch = min(abs(r-0.34),abs(r-0.37));
    face = mix(face,c1,0.58 * stroke(etch,0.011));
    vec3 metal = mix(c1,c0,smoothstep(-0.6,0.75,side));
    metal = mix(metal,c2,0.65 * stroke(abs(r-0.90),0.022));
    metal = mix(metal,c1,stroke(abs(r-lip-0.01),0.024));
    vec3 rgb = mix(face,metal,fillw(lip-r,0.12));
    return vec4(inked(rgb,d),fillw(d,0.22));
  }`,
});

export const solarHours = defineShape({
  name: 'solar-hours',
  about: 'Diamond hour indices, fine divisions and an inner compass rose.',
  params: { count: 12, rim: 0.12, depth: 0.16 },
  glsl: `vec4 shape(vec2 uv) {
    float r = length(uv);
    float a = atan(uv.x,uv.y + 0.00001);
    float period = 6.2831853 / p_count;
    float arc = abs(fract(a/period + 0.5) - 0.5) * period * r;
    float divisions = p_count > 14.0 ? 2.0 : 4.0;
    float sub = abs(fract(divisions*a/period + 0.5) - 0.5) * period * r / divisions;
    float t = 0.91 - p_rim - r;
    float major = max(arc - 0.037,abs(t-p_depth*0.5)-p_depth*0.5);
    float minor = max(sub - 0.012,abs(t-p_depth*0.17)-p_depth*0.17);
    float gem = arc + abs(t-p_depth)*0.75 - 0.059;
    float spoke = abs(fract(a/0.78539816 + 0.5)-0.5)*0.78539816*r;
    float star = max(spoke + r * 0.23 - 0.073,0.115-r);
    float d = min(min(major,minor),min(gem,star));
    vec3 rgb = mix(c0,c1,fillw(min(gem,star),0.06));
    rgb = mix(rgb,c2,fillw(gem+0.019,0.03));
    return vec4(rgb,fillw(d,0.055));
  }`,
});

export const dialShade = defineShape({
  name: 'dial-shade',
  about: 'A triangular cast shadow with a widening penumbra away from its foot.',
  params: { bearing: 1, reach: 0.8, foot: 0.23, softness: 0.05 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 axis = vec2(cos(p_bearing),sin(p_bearing));
    float x = dot(uv,axis);
    float y = dot(uv,vec2(-axis.y,axis.x));
    float u = clamp(x/p_reach,0.0,1.0);
    float wing = 0.06 + 0.54 * p_foot * abs(axis.x);
    float ridge = 0.5 * p_foot * axis.x * (1.0-u);
    float w = mix(wing,0.014,u);
    float d = max(abs(y-ridge) - w,max(-x-0.025,x-p_reach));
    float blur = p_softness * (0.15 + u);
    float edge = smoothstep(-blur,blur,d);
    float alpha = EDGE > 0.2 ? (1.0-edge) * (0.98-0.15*u) : fillw(d-blur*0.32,0.12);
    vec3 rgb = mix(c0,c1,0.12 + 0.45*u + 0.25*edge);
    return vec4(rgb,alpha);
  }`,
});

export const dialPin = defineShape({
  name: 'dial-pin',
  about: 'A foreshortened triangular brass fin set into a bevelled pivot.',
  params: { foot: 0.23, bearing: 1 },
  glsl: `vec4 shape(vec2 uv) {
    float r = length(uv);
    float h = uv.y / p_foot;
    float ridge = uv.x + 0.028*h;
    float blade = max(abs(ridge) - 0.075*(1.0-h),max(-uv.y,uv.y-p_foot));
    float d = min(blade,r-0.10);
    float side = smoothstep(-0.008,0.008,ridge);
    vec3 fin = mix(c1,c0,0.35+0.32*cos(p_bearing)*(1.0-2.0*side));
    fin = mix(fin,c2,fillw(abs(ridge)-0.014,0.032));
    vec3 boss = mix(c1,c0,fillw(r-0.077,0.07));
    boss = mix(boss,c2,fillw(length(uv-vec2(-0.012,0.015))-0.042,0.05));
    return vec4(mix(fin,boss,fillw(r-0.10,0.06)),fillw(d,0.08));
  }`,
});
