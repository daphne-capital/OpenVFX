import { defineShape } from '../core/index.ts';

// The belly, horizon reflection and narrow sun stripe follow each plate as it turns.
export const serpentPlate = defineShape({
  name: 'serpent-plate',
  about: 'A hinged barrel of polished metal with a recessed collar and a lit bearing.',
  params: { silver: 1, glint: 0 },
  glsl: `vec4 shape(vec2 coord) {
    vec2 uv = coord * 1.19;
    float x = uv.x;
    float y = uv.y;
    float rim = x + 0.23*y*y;
    float shell = max(abs(y) - 0.81 + 0.13*x, abs(rim) - 0.68);
    shell = max(shell, abs(rim) + abs(y)*0.7 - 1.07);
    float joint = length((uv-vec2(-0.54,0.0))*vec2(1.6,1.0))-0.56;
    float d = min(shell,joint);
    vec3 alloy = mix(c0,vec3((c0.r+c0.g+c0.b)/3.0),p_silver);
    vec3 deep = mix(c1,alloy*0.39,p_silver);
    float stripe = 0.42 + 0.12*x + 0.09*p_glint;
    vec3 paint = mix(deep,alloy,0.26+0.67*smoothstep(-0.46,0.08,y));
    paint = mix(paint,alloy*1.48,1.0-smoothstep(0.08,0.19,abs(y-stripe)));
    paint = mix(paint,deep*0.53,1.0-smoothstep(0.02,0.09,abs(y+0.27)));
    paint = mix(paint,alloy*0.84,1.0-smoothstep(0.04,0.12,abs(y+0.56)));
    paint = mix(paint,deep*0.47,smoothstep(0.39,0.46,rim));
    paint = mix(paint,deep*0.36,smoothstep(-0.085,-0.03,shell));
    float pin = length((uv-vec2(0.04,-0.02))*vec2(0.86,1.0));
    paint = mix(paint,c2,fillw(abs(y+0.47)-0.105,0.17));
    paint = mix(paint,deep*0.4,fillw(pin-0.32,0.25));
    paint = mix(paint,c2,fillw(pin-0.205,0.15));
    return vec4(inked(paint,d),fillw(d,0.48));
  }`,
});

export const serpentSkull = defineShape({
  name: 'serpent-skull',
  about: 'Plated viper profile with a swept brow, slit pupil, vent and hinged lower jaw.',
  params: { silver: 1, gape: 0 },
  glsl: `vec4 shape(vec2 coord) {
    vec2 uv = coord * 1.19;
    float x = uv.x;
    float y = uv.y;
    float crown = max(abs(x+0.07)-0.84,abs(y-0.13)-0.54);
    crown = max(crown,max(y+0.56*x-0.57,y-0.85*x-1.04));
    crown = max(crown,max(-y-0.29-0.18*x,-y+0.44*x-0.37));
    float jaw = max(abs(x+0.04)-0.76,abs(y+0.44+(0.12+p_gape)*(x+0.6))-0.15);
    jaw = max(jaw,-y-1.06-0.64*x);
    float fang = max(abs(x-0.53-0.17*y)+0.23*(-y)-0.125,abs(y+0.26)-0.29);
    float vent = max(abs(x+0.77+0.21*(y-0.38))-0.13,abs(y-0.5)-0.39);
    float hinge = length((uv-vec2(-0.62,-0.23))*vec2(1.24,1.0))-0.32;
    float d = min(hinge,min(min(crown,jaw),min(fang,vent)));
    vec3 alloy = mix(c0,vec3((c0.r+c0.g+c0.b)/3.0),p_silver);
    vec3 shadow = mix(c1,alloy*0.37,p_silver);
    vec3 paint = mix(shadow,alloy,smoothstep(-0.34,0.44,y));
    paint = mix(paint,alloy*1.52,fillw(abs(y+0.36*x-0.42)-0.085,0.17));
    paint = mix(paint,shadow*0.45,fillw(abs(x+0.51-0.29*y)-0.035,0.1));
    paint = mix(paint,alloy*0.85,fillw(jaw,0.26));
    paint = mix(paint,alloy*1.45,fillw(fang,0.12));
    paint = mix(paint,shadow*0.49,fillw(vent,0.22));
    paint = mix(paint,c2,fillw(max(vent,abs(y-0.74)-0.058),0.1));
    float socket = length(vec2((x+0.12)*0.7,y-0.12+0.31*x));
    paint = mix(paint,shadow*0.23,fillw(socket-0.24,0.19));
    paint = mix(paint,c2,fillw(socket-0.157,0.14));
    paint = mix(paint,shadow*0.16,fillw(abs(x+0.12)+abs(y-0.16)*0.31-0.046,0.06));
    paint = mix(paint,shadow*0.2,fillw(length(vec2(x-0.59,y-0.085))-0.058,0.08));
    return vec4(inked(paint,d),fillw(d,0.36));
  }`,
});
