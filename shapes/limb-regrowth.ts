import { defineShape } from '../core/index.ts';

// Coordinates run from elbow to fingertips. The softer joins are reserved for
// muscle and palm; a hard union keeps daylight between the fingers.
export const sproutingArm = defineShape({
  name: 'sprouting-arm',
  about: 'A tapering forearm budding into an open hand with a lit growing edge.',
  params: { front: 0, fan: 1, girth: 1, beat: 0, bend: 0 },
  glsl: `float segmentArm(vec2 v, vec2 a, vec2 b, float r, float tip) {
    vec2 axis = b - a;
    float t = clamp(dot(v-a,axis)/dot(axis,axis),0.0,1.0);
    return length(v-a-t*axis) - mix(r,tip,t);
  }
  float joinArm(float a, float b, float k) {
    float h = max(k-abs(a-b),0.0)/k;
    return min(a,b)-0.25*k*h*h;
  }
  vec4 shape(vec2 uv) {
    vec2 v = uv;
    v.y -= p_bend*(v.x+0.7) + 0.046*sin(3.6*v.x);
    float g = p_girth;
    float f = p_fan;
    float fore = segmentArm(v,vec2(-0.705,0.0),vec2(-0.065,0.0),0.209*g,0.122*g);
    float palm = segmentArm(v,vec2(0.09,0.0),vec2(0.285,-0.01),0.166,0.214);
    float arm = joinArm(fore,palm,0.095);
    float thumb = segmentArm(v,vec2(0.055,0.087),vec2(0.166,0.266),0.092,0.069);
    thumb = joinArm(thumb,segmentArm(v,vec2(0.166,0.266),vec2(0.315,0.344+0.06*f),0.065,0.047),0.027);
    arm = joinArm(arm,thumb,0.038);
    float digits = segmentArm(v,vec2(0.317,0.15),vec2(0.786,0.153+0.11*f),0.062,0.046);
    digits = min(digits,segmentArm(v,vec2(0.373,0.052),vec2(0.884,0.052+0.035*f),0.063,0.048));
    digits = min(digits,segmentArm(v,vec2(0.35,-0.054),vec2(0.807,-0.054-0.053*f),0.06,0.044));
    digits = min(digits,segmentArm(v,vec2(0.311,-0.157),vec2(0.68,-0.157-0.115*f),0.055,0.04));
    arm = joinArm(arm,digits,0.031);
    float edge = v.x-p_front+0.36*v.y*v.y+0.022*sin(v.y*29.0+v.x*6.0);
    float d = -joinArm(-arm,-edge,0.077);
    float shade = smoothstep(-0.145,0.135,v.y+0.035*sin(8.0*v.x));
    vec3 skin = mix(c1,c0,shade*0.85+0.1);
    float vein = segmentArm(v,vec2(-0.86,-0.012),vec2(-0.31,0.049),0.015,0.011);
    vein = min(vein,segmentArm(v,vec2(-0.31,0.049),vec2(0.177,-0.024),0.011,0.015));
    vein = min(vein,segmentArm(v,vec2(-0.54,0.021),vec2(-0.313,-0.086),0.011,0.003));
    vein = min(vein,segmentArm(v,vec2(0.06,0.0),vec2(0.177,0.25),0.012,0.003));
    vein = min(vein,segmentArm(v,vec2(0.177,-0.024),vec2(0.401,0.158),0.015,0.004));
    vein = min(vein,segmentArm(v,vec2(0.177,-0.024),vec2(0.444,-0.137),0.014,0.003));
    float heat = halo(abs(edge),0.13+0.12*p_beat);
    skin = mix(skin,c2,max(heat,fillw(vein-0.009,0.035)*(0.74+0.26*p_beat)));
    return vec4(inked(skin,d*1.9),fillw(d,0.2));
  }`,
});

export const budPulse = defineShape({
  name: 'bud-pulse',
  about: 'A soft heartbeat with an elliptical rim around the newly forming tissue.',
  params: { front: 0, beat: 0, radius: 0.3, bend: 0, band: 0.02 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 v = uv-vec2(p_front,p_bend*(p_front+0.7)+0.046*sin(3.6*p_front));
    v.x += v.y*0.14;
    float r = length(v*vec2(1.95,1.0));
    float shell = r-p_radius*(0.69+0.31*p_beat);
    float a = stroke(shell,p_band*(0.57+p_beat));
    float rim = halo(abs(shell),0.067)*0.7;
    float heart = halo(r,0.84*p_radius);
    float light = EDGE > 0.2 ? max(rim,heart) : 0.0;
    return vec4(mix(c1,c0,max(a,heart)),max(a,light*(0.47+0.53*p_beat)));
  }`,
});
