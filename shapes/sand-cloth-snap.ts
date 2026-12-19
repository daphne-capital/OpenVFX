import { defineShape } from '../core/define.ts';

export const sandBed = defineShape({
  name: 'snap-sand-bed',
  about: 'A shallow bank of speckled sand with a wind-shaped lip.',
  params: { phase: 0, depth: 0.14, spread: 1 },
  glsl: `vec4 shape(vec2 uv) {
    float x = uv.x / max(0.001, p_spread);
    float mound = max(0.0, 1.0 - x*x*1.12);
    float roll = sin(6.0*x+p_phase) + 0.42*sin(12.0*x-p_phase);
    float v = uv.y / max(0.001,p_depth);
    float top = mound * (0.54 + 0.23*roll);
    float bottom = -mound * (0.81 + 0.10*sin(8.0*x));
    float grain = hash21(floor(uv*vec2(74.0,13.0)) + floor(p_phase*9.0));
    float d = max((abs(x)-0.946)*p_spread, (max(v-top,bottom-v)+0.12*(grain-0.5))*p_depth);
    float lip = smoothstep(-0.04,0.03,v-0.26*roll+0.19*mound);
    vec3 sand = mix(c1, c0, 0.23 + 0.56*lip + 0.2*grain);
    sand = mix(sand,c2,0.68*step(0.88,grain) + 0.28*smoothstep(-0.16,0.0,v-top));
    return vec4(inked(sand,d*3.2),fillw(d,0.06));
  }`,
});

/** A crosswind pulls the slack out of a hem and sends a crease towards both corners. */
export const snapCanvas = defineShape({
  name: 'snap-canvas',
  about: 'A panel of striped sailcloth with a running stitch and a travelling fold.',
  params: { depth: 0.22, sag: 0.18, wave: 0, travel: 0, phase: 0, open: 1 },
  glsl: `vec4 shape(vec2 uv) {
    float x = uv.x / (0.95 * p_open + 0.001);
    float slack = max(0.0, 1.0 - x*x);
    float ridge = abs(x + 0.04*sin(p_phase)) - p_travel;
    float curl = p_wave * exp(-12.0*ridge*ridge);
    float y = uv.y + slack * (p_sag - curl + 0.023*sin(5.0*x + p_phase)) - 0.045*x;
    float depth = p_depth * p_open * (1.0 - 0.15*slack + 0.08*sin(8.0*x + p_phase + 3.0*y));
    float v = y / max(0.001, depth);
    float hem = abs(v);
    float endCut = abs(x + 0.019*v) - 0.976 + 0.031*(1.0-min(1.0,v*v));
    float d = max(endCut * p_open, abs(y) - depth);
    float pleat = 8.0*x + 1.8*v*sin(3.0*x) + 1.9*p_travel + p_phase;
    float folds = 0.51 + 0.28*sin(pleat) + 0.13*sin(2.0*pleat + 0.8) + 0.13*v;
    float light = mix(folds, floor(4.0*clamp(folds,0.0,1.0))/4.0, 1.0-EDGE);
    vec3 cloth = mix(c1, c0, smoothstep(0.03,0.72,light));
    cloth = mix(cloth, c2, 0.55*smoothstep(0.66,0.99,light));
    float edge = smoothstep(0.60,0.65,hem);
    float stitch = step(0.35,fract(20.0*x + 0.13*v)) * (1.0-smoothstep(0.035,0.065,abs(hem-0.82)));
    cloth = mix(cloth, mix(c1,c2,0.12+0.24*light), edge);
    cloth = mix(cloth,c2,max(stitch,1.0-smoothstep(0.042,0.063,abs(hem-0.6))));
    return vec4(inked(cloth,d*2.0),fillw(d,0.09));
  }`,
});
