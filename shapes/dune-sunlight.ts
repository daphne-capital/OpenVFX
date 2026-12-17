import { defineShape } from '../core/index.ts';

// A windward slope and the steep slip face share a curved knife edge. The
// reflection field uses the same profile so grains stay planted as it changes.
export const duneLight = defineShape({
  name: 'dune-light',
  about: 'Wind ripples, a sunlit slip edge and pin reflections on the windward slope.',
  params: { layer: 0, height: 1, ripples: 9, count: 9, sparkle: 1, cycles: 2, calm: 0, flat: 0 },
  glsl: `vec4 shape(vec2 uv) {
    float x = uv.x / 0.93;
    float foot = -0.47 + 0.105*x*x + 0.022*sin(5.0*x);
    float peak = 0.18;
    float span = x < peak ? (x+1.0)/(1.0+peak) : (1.0-x)/(1.0-peak);
    float height = p_height * max(0.0,span) * (0.61 - 0.105*sin(5.0*span));
    float top = foot + height;
    float d = max(max(uv.y-top,foot-uv.y),abs(uv.x)-0.93);
    float h = clamp((uv.y-foot)/max(0.001,height),0.0,1.0);
    float crest = peak - 0.57*pow(1.0-h,1.5) + 0.085*sin(6.28318*h);
    float shade = smoothstep(-0.009,0.009,x-crest);
    float edge = 1.0-smoothstep(0.0,0.028,top-uv.y);
    if (p_layer < 0.5) {
      float line = (x + 0.38*h + 0.065*sin(h*5.0 + x*3.0))*p_ripples;
      float ridge = smoothstep(0.66,1.0,sin(line*6.28318));
      float grit = hash21(floor(uv*135.0)+PLAY);
      float run = smoothstep(0.0,0.16,h)*(1.0-smoothstep(0.68,1.0,h));
      vec3 sand = mix(c0,c2,0.10+0.30*h+0.19*run*ridge);
      vec3 lee = mix(c1,c0,0.14+0.27*(1.0-h)+0.08*ridge*run);
      vec3 col = mix(sand,lee,shade);
      col = mix(col,c2,0.86*edge);
      col *= 0.94+0.10*grit;
      return vec4(inked(col,d*2.8),fillw(d,0.14));
    }
    vec2 grid = uv*p_count;
    vec2 cell = floor(grid);
    float seed = hash21(cell+PLAY*17.0);
    vec2 local = fract(grid)-0.5+0.44*(vec2(seed,hash21(cell+9.3))-0.5);
    float phase = 6.28318*(U*p_cycles+seed+0.22*x);
    float flash = pow(max(0.0,cos(phase)),3.0);
    float shine = mix(0.08+0.92*flash,0.39+0.14*cos(phase),p_calm);
    vec2 q = abs(local);
    float radius = p_sparkle*(0.26+0.21*seed)*shine;
    float star = min(q.x*3.0+q.y,q.x+q.y*3.0);
    float facet = min(star,(q.x+q.y)*1.58);
    float point = fillw((facet-radius)/p_count,0.014);
    float aura = halo(length(local)/p_count,0.36/p_count)*shine*(1.0-p_flat);
    float mask = fillw(d+0.007,0.035)*(1.0-0.94*shade);
    // Broad, staggered catches along the curving lip outlast the fine glitter.
    float catchLight = 0.0;
    for (int i=0; i<4; i++) {
      float s = 0.29+0.21*float(i);
      float sx = s*(1.0+peak)-1.0;
      float sy = -0.47+0.105*sx*sx+0.022*sin(5.0*sx)
                 + p_height*s*(0.61-0.105*sin(5.0*s))-0.026;
      float wave = 0.5+0.5*cos(6.28318*(U*p_cycles+s+PLAY));
      float gleam = mix(wave*wave*wave,0.35+0.14*wave,p_calm);
      vec2 arm = abs(uv-vec2(0.93*sx,sy));
      float crossD = min(arm.x*4.0+arm.y,arm.y*4.0+arm.x);
      float flare = fillw(crossD-0.105*p_sparkle*gleam,0.022);
      catchLight = max(catchLight,flare*min(1.0,gleam*5.0));
    }
    return vec4(mix(c0,c1,max(shine,catchLight)),max(catchLight,max(point,aura*0.78)*mask));
  }`,
});

export const duneSun = defineShape({
  name: 'dune-sun',
  about: 'A low sun with a bright limb and a slowly opening fan of light shafts.',
  params: { layer: 0, radius: 0.15, reach: 1, spread: 1, flat: 0, calm: 0 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 v = uv-vec2(-0.44,0.49);
    float r = length(v);
    float beat = cos(6.28318*U)*(1.0-p_calm);
    float d = r-p_radius;
    if (p_layer < 0.5) {
      float rim = stroke(d-0.035,0.012);
      float mist = halo(max(d,0.0),p_radius*(1.72+0.16*beat));
      float a = max(fillw(d,0.12),mix(mist*0.65,rim,p_flat));
      return vec4(mix(c0,c1,smoothstep(-p_radius,0.035,d)),a);
    }
    float angle = atan(v.x,-v.y);
    float fan = (angle-0.48-0.028*beat)/p_spread;
    float lane = floor(fan*5.0+0.5);
    float id = hash21(vec2(lane,3.7));
    float tip = min(p_reach*(0.58+0.39*id+0.04*beat),0.79/max(0.25,cos(angle)));
    float w = (0.023+0.052*id)*(1.0+0.14*beat);
    float beam = (abs(fan-lane*0.2)-w)*r;
    float dist = max(max(beam,r-tip),max(p_radius-r,abs(fan)-0.76));
    float tail = clamp((tip-r)/max(0.01,tip-p_radius),0.0,1.0);
    float a = mix(fillw(dist,0.42)*tail*0.66,fillw(dist+0.012,0.05),p_flat);
    return vec4(mix(c1,c0,tail),a);
  }`,
});
