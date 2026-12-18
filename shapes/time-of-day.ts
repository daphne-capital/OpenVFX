import { defineShape } from '../core/define.ts';

const sky = { horizon: -0.39, altitude: 0, travel: 0, twilight: 0.39 };

export const air = defineShape({
  name: 'diurnal-air', about: 'A sky dome whose horizon catches the sun before the zenith does.',
  params: sky,
  glsl: `vec4 shape(vec2 uv) {
    float h = clamp((uv.y-p_horizon)/(1.0-p_horizon),0.0,1.0);
    float day = smoothstep(-p_twilight,0.65,p_altitude);
    float dusk = 1.0-smoothstep(0.0,p_twilight,abs(p_altitude));
    float nearSun = 1.0-smoothstep(0.0,1.7,abs(uv.x-p_travel));
    float band = pow(1.0-h,1.8);
    vec3 night = mix(mix(c1,c2,0.32)*0.42,c1*0.085,h);
    vec3 blue = mix(mix(c0,c2,0.51),mix(c1,c0,0.42),h);
    vec3 airColor = mix(night,blue,day);
    airColor = mix(airColor,c2,dusk*(0.36+0.62*nearSun)*(0.12+0.88*band));
    return vec4(airColor,1.0);
  }`,
});

export const nightStars = defineShape({
  name: 'diurnal-stars', about: 'Scattered four-point stars appear first at the top of the darkening sky.',
  params: { horizon: -0.39, altitude: 0, seed: 1, stars: 0.56, phase: 0 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 g = uv*vec2(ASPECT,1.0)*7.0;
    vec2 cell = floor(g)+p_seed;
    float pick = hash21(cell);
    vec2 q = abs(fract(g)-0.25-0.5*vec2(hash21(cell+2.1),hash21(cell+5.7)));
    float bright = hash21(cell+9.4);
    float flicker = 0.88+0.12*sin(3.0*p_phase+bright*23.0);
    float r = (0.027+0.082*bright*bright)*flicker;
    float d = min(length(q),0.42*max(q.x,q.y)+2.4*min(q.x,q.y))-r;
    float high = smoothstep(p_horizon,p_horizon+0.55,uv.y);
    float visible = high*(1.0-smoothstep(-0.52,0.03,p_altitude))*step(pick,p_stars);
    return vec4(mix(c1,c0,bright),visible*fillw(d/7.0,0.012));
  }`,
});

export const luminary = defineShape({
  name: 'diurnal-disc', about: 'A bright sun or cut-out crescent cresting the waterline, with a broad corona.',
  params: { horizon: -0.39, altitude: 0, travel: 0, moon: 0, radius: 0.137, halo: 2.4, calm: 0, backlit: 0 },
  glsl: `vec4 shape(vec2 uv) {
    float side = 1.0-2.0*p_moon;
    float height = mix(side*p_altitude,0.62,p_calm);
    vec2 centre = vec2(p_travel*side,p_horizon+height*(1.0-p_horizon)*0.68);
    vec2 q = (uv-centre)*vec2(ASPECT,1.0);
    float d = length(q)-p_radius;
    float cut = p_radius*0.91-length(q-p_radius*vec2(0.41,0.28));
    float edge = mix(d,max(d,cut),p_moon);
    float body = fillw(edge,0.1);
    float haze = halo(max(d,0.0),p_radius*p_halo)*(0.38-0.21*p_moon);
    float visible = smoothstep(-0.22,0.13,side*p_altitude)*fillw(p_horizon-uv.y,0.02);
    vec3 source = mix(c0,max(c0,c1)*1.52,p_backlit);
    vec3 lit = mix(source,c1,0.24*clamp(0.5-q.y/p_radius*0.5,0.0,1.0));
    return vec4(mix(c1,inked(lit,edge*5.0),body),max(body,haze)*visible);
  }`,
});

export const shoreline = defineShape({
  name: 'diurnal-lake', about: 'Two folded headlands frame a lake and a broken path of reflected light.',
  params: { ...sky, seed: 1, relief: 0.28, phase: 0 },
  glsl: `vec4 shape(vec2 uv) {
    float x = uv.x;
    float y = uv.y-p_horizon;
    float day = smoothstep(-p_twilight,0.65,p_altitude);
    float dusk = 1.0-smoothstep(0.0,p_twilight,abs(p_altitude));
    float farBank = p_relief*(0.23+0.52*abs(x+0.18)+0.22*sin(8.0*x+p_seed)+0.09*sin(21.0*x+p_seed));
    float nearBank = p_relief*(0.05+0.8*x*x+0.17*sin(6.5*x-p_seed)+0.07*sin(24.0*x));
    float depth = clamp(-y/(1.0+p_horizon),0.0,1.0);
    float row = floor(depth*38.0);
    float wave = hash21(vec2(row,p_seed));
    float ripples = sin(12.0*x+wave*45.0+p_phase*2.0);
    float offset = x+(wave-0.5)*(0.05+0.21*depth);
    float spread = 0.21+0.15*depth;
    float sunPath = 1.0-smoothstep(0.0,spread,abs(offset-p_travel));
    float moonPath = 1.0-smoothstep(0.0,spread,abs(offset+p_travel));
    float sunlight = smoothstep(-0.2,0.2,p_altitude);
    float glint = smoothstep(-0.5,0.8,ripples);
    vec3 water = mix(c1,c0,0.4+0.19*ripples)*(0.23+0.61*day)*(1.0-0.52*depth);
    water = mix(water,c2,(0.29*day+0.52*dusk)*(1.0-depth));
    water = mix(water,c0,moonPath*(1.0-sunlight)*glint*0.72);
    water = mix(water,mix(c0,c2,0.4+dusk*0.6),sunPath*sunlight*glint*0.87);
    vec3 ridge = mix(c1,c2,0.32*dusk)*(0.33+0.33*day);
    ridge = mix(ridge,c1*(0.13+0.18*day),fillw(y-nearBank,0.025));
    return vec4(mix(ridge,water,fillw(y,0.012)),fillw(y-max(0.0,max(nearBank,farBank)),0.035));
  }`,
});
