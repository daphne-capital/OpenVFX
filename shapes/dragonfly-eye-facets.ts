import { defineShape } from '../core/define.ts';

/** The cuticle, lenses and their two reflections share a projection so light stays inside each lens. */
export const dragonflyEyes = defineShape({
  name: 'dragonfly-eyes',
  about: 'Paired compound eyes with foreshortened hexagonal facets, a chitin bridge and moving catchlights.',
  params: { layer: 0, height: 0.54, pitch: 7, seam: 0.06, phase: 0, turn: 0, beats: 4, scatter: 0.5, shine: 0.25, motion: 1, reflection: 1 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 q = vec2(abs(uv.x), uv.y);
    float side = sign(uv.x);
    float wave = sin(p_turn + p_phase);
    if (p_layer < 0.5) {
      // Tapered face plate and two short, jointed feelers growing above the brow.
      vec2 head = (q - vec2(0.0, -0.105)) / vec2(0.42 + 0.18*q.y, 0.53);
      float plate = (length(head)-1.0)*0.37;
      float jaw = (length((q-vec2(0.0,-0.48))/vec2(0.225,0.185))-1.0)*0.18;
      float t = clamp((q.y-0.24)/0.49,0.0,1.0);
      float stem = q.x - (0.055+0.056*t+0.13*t*t);
      float horn = max(abs(stem)-mix(0.021,0.007,t), max(0.24-q.y,q.y-0.73));
      float d = min(horn,min(jaw,plate));
      float border = abs(q.y + 0.43 - 0.75*q.x*q.x);
      vec3 paint = mix(c1,c0,0.18+0.59*smoothstep(-0.61,0.03,q.y));
      paint *= 0.32+0.54*smoothstep(0.0,0.27,-plate);
      paint = mix(paint,c2,0.78*fillw(border-0.018,0.05));
      float dotD = min(length(q-vec2(0.082,-0.275))-0.037,length(q-vec2(0.0,-0.18))-0.043);
      paint = mix(paint,c2,fillw(dotD,0.06));
      return vec4(inked(paint,d*2.0),fillw(d,0.19));
    }
    // Tip both long axes towards the crown. The lower inside edges leave room for the face.
    vec2 eye = q - vec2(0.458,0.045);
    vec2 n = vec2(eye.x*0.966+eye.y*0.259,eye.y*0.966-eye.x*0.259);
    n /= vec2(0.438+0.036*n.y,p_height);
    float r = length(n);
    float edge = (r-1.0)*0.44;
    float depth = sqrt(max(0.0,1.0-r*r));
    // Stretch the grid near the limb before sampling to compress the outermost rows.
    vec2 grid = n * vec2(1.0,p_height/0.438) * (1.0+0.34*r*r) * p_pitch;
    vec2 span = vec2(1.0,1.7320508);
    vec2 a = mod(grid,span)-0.5*span;
    vec2 b = mod(grid+0.5*span,span)-0.5*span;
    vec2 local = dot(a,a)<dot(b,b) ? a : b;
    vec2 cell = floor((grid-local)*2.0/span+0.5)*0.5*span;
    float h = max(abs(local.x),dot(abs(local),vec2(0.5,0.8660254)));
    float seed = hash21(cell + vec2(11.0*side,p_phase));
    float lens = 1.0-smoothstep(0.45-p_seam,0.5,h);
    float band = sin(p_turn+p_phase+0.8*side)*p_motion;
    vec2 spot = vec2(-0.23*side+0.21*band,0.36+0.08*wave*p_motion);
    float catchD = length((n-spot)*vec2(0.88,1.25));
    if (p_layer < 1.5) {
      float facing = clamp(0.65*depth+0.34*n.y-0.14*n.x*side+0.16*(seed-0.5),0.0,1.0);
      vec3 glass = mix(c1,c0,smoothstep(0.18,0.75,facing));
      glass = mix(glass,c2,0.78*smoothstep(0.26,0.84,n.y+0.21*seed));
      float bevel = clamp(0.56+0.53*local.y-0.23*side*local.x,0.0,1.0);
      float rim = smoothstep(0.87,0.95,r)*(1.0-smoothstep(0.95,0.99,r));
      vec3 base = glass*(0.27+0.68*depth)*(0.32+lens*(0.32+0.62*bevel));
      // Lenses aimed at the viewer absorb the incident light: the dark pseudopupil moves by whole cells.
      vec2 gaze = vec2(-0.22+0.26*band*side,0.06+0.14*wave*p_motion);
      float pupil = 1.0-smoothstep(0.15,0.49,length(cell/p_pitch-gaze));
      base *= 1.0-0.84*pupil;
      base = mix(base,c0,0.56*rim);
      return vec4(inked(base,edge*2.4),fillw(edge,0.23));
    }
    if (p_layer < 2.5) {
      // Each hexagon blinks at its own phase; a broader reflection recruits neighbouring rows.
      float pulse = 0.5+0.5*cos(p_turn*p_beats+6.2831853*seed+cell.y*0.28);
      float stripe = 1.0-smoothstep(0.08,0.46,abs((cell.x+0.53*cell.y)/p_pitch-0.91*band));
      float power = mix(0.33+0.52*seed,pulse,p_motion)+0.23*stripe;
      float spark = smoothstep(1.02-0.36*p_scatter,1.19-0.28*p_scatter,power);
      float d = max(edge+0.022,(h-(0.44-p_seam)*sqrt(spark))*0.44/p_pitch);
      vec3 flash = mix(c0,c1,seed);
      flash = mix(flash,c2,smoothstep(0.72,1.0,spark)*0.78);
      return vec4(flash*p_reflection,fillw(d,0.028)*smoothstep(0.0,0.15,spark));
    }
    float reflection = min(catchD-p_shine,length(n-spot-vec2(0.29*side,-0.22))-0.34*p_shine);
    float d = max(edge+0.024,0.43*reflection);
    vec3 sheen = mix(c0,c1,0.24+0.45*lens+0.2*seed);
    float gloss = 0.48+0.42*lens+0.1*seed;
    return vec4(sheen*gloss*sqrt(p_reflection),fillw(d,0.10));
  }`,
});
