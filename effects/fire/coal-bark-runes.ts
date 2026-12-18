import { defineEffect } from '../../core/index.ts';
import { barkFlake, emberCut, writingCoal } from '../../shapes/coal-bark-runes.ts';

// The tip and the incision use the same six vertices, including the return strokes.
const signs = [
  [-0.51, 0.27, 0, 0.69, 0.51, 0.27, 0, -0.12, 0, 0.69, 0, -0.68],
  [-0.48, -0.52, 0, 0.72, 0.48, -0.52, -0.48, -0.05, 0.48, -0.05, 0, -0.7],
  [-0.45, 0.52, 0, 0.12, 0.45, 0.52, 0, 0.12, 0, -0.66, 0.48, -0.24],
] as const;

function clamp(x: number) { return Math.max(0, Math.min(1, x)); }
function smooth(x: number) { const t = clamp(x); return t*t*(3-2*t); }

export default defineEffect({
  id: 'fire.coal-bark-runes',
  title: 'Coal burns runes into bark',
  category: 'fire',
  use: 'Place over a tree trunk as a glowing coal brands three protective symbols into the bark.',
  find: {
    en: ['glowing coal burns symbols bark', 'wood burning rune inscription', 'ember carving a tree', 'charred sigils', 'pyrography'],
    zh: ['炭火在树皮上烙出符文', '烧红的木炭刻符', '树干烙印', '木刻火纹'],
  },
  events: ['spell.cast'],
  timing: 'once', duration: 2.6, extent: 2.1, extentMax: 2.65,
  kind: 'glyph', objects: ['bark'], elemental: true,
  params: {
    span: { default: 1.95, min: 1.45, max: 2.35, about: 'Half span of the bark flake and its row of marks.' },
    grain: { default: 9, min: 4, max: 15, about: 'Number of raised bark ridges across half the flake.' },
    strokeSpeed: { default: 1, min: 0.83, max: 1.65, about: 'How quickly the ember draws the three signs.' },
    width: { default: 0.091, min: 0.062, max: 0.124, about: 'Thickness of the glowing cut through the wood.' },
    coalSize: { default: 0.36, min: 0.23, max: 0.48, about: 'Size of the burning lump at the head of each stroke.' },
    count: { default: 4, min: 2, max: 9, about: 'Sparks thrown at each turn of the coal.' },
    cooling: { default: 0.85, min: 0.38, max: 1.5, about: 'Seconds for an engraved mark to cool to a dull ember.' },
  },
  variants: {
    wildfire: { about: 'Cut thick fiery signs quickly with a shower of sparks.', colors: ['#ff671c','#a33514','#ffbd31','#fff4b0'], params: { width: 0.116, count: 8, strokeSpeed: 1.4, coalSize: 0.38 } },
    frostWard: { about: 'Etch long-lived ice blue wards with a fine point.', colors: ['#6bdaff','#294b79','#78fbff','#edffff'], params: { width: 0.066, cooling: 1.5, count: 2, grain: 13 } },
    oldOak: { about: 'Brand a broad, deeply fissured trunk with a slow green ember.', colors: ['#a3ed56','#76412a','#f8ce56','#fff6bf'], params: { span: 2.3, grain: 5, strokeSpeed: 0.84, cooling: 0.52 } },
  },
  build(fx) {
    const { span, grain, strokeSpeed, width, coalSize, count, cooling } = fx.p;
    const step = 0.52 / strokeSpeed;
    const start = 0.15;
    const size = span * 0.261;
    const height = span * 0.396;
    const spacing = span * 0.51;
    const k = Math.sqrt(fx.intensity);
    const sparkScale = fx.look.theme.pixel > 0 ? 0.74 : 1;
    const end = 2.52;
    const vanish = (t: number) => 1 - smooth((t - 2.04) / (end - 2.04));
    const tip = (index: number, phase: number): [number, number] => {
      const v = signs[index]!;
      const s = clamp(phase) * 5;
      const j = Math.min(4, Math.floor(s));
      const a = j * 2;
      return [(index - 1) * spacing + size * (v[a]! + (v[a+2]! - v[a]!) * (s-j)),
        height * (v[a+1]! + (v[a+3]! - v[a+1]!) * (s-j))];
    };
    const contact = (t: number) => {
      const phase = (t-start)/step;
      const i = Math.floor(clamp(phase/3)*2.99999);
      return tip(i,(phase-i)/0.87);
    };
    const barkSize = (u: number) => span * smooth(u*end/0.145) * vanish(u*end);
    fx.shape(barkFlake, {
      name: 'bark', dur: end, size: [barkSize, u => barkSize(u)*0.68],
      color: 'primary', color2: 'secondary', color3: 'accent', glow: 0,
      p: { grain, heatX: u => contact(u*end)[0]/span, heatY: u => contact(u*end)[1]/(span*0.68),
        heat: u => k * smooth((u*end-start)/0.1) * smooth((start+step*3-u*end)/0.15) },
    });
    for (let i = 0; i < signs.length; i++) {
      const at = start + step*i;
      const v = signs[i]!;
      const dur = end-at;
      const shrink = (u: number) => vanish(at+u*dur);
      for (const bevel of [1, 0]) {
        fx.shape(emberCut, {
          name: bevel ? 'char' : 'runes', at, dur, pos: u => [(i-1)*spacing*shrink(u),0],
          size: [u => size*shrink(u), u => height*shrink(u)],
          color: bevel ? 'secondary' : 'accent', color2: bevel ? 'primary' : 'accent', color3: 'core', glow: bevel ? 0 : 0.16,
          p: { ax: v[0], ay: v[1], bx: v[2], by: v[3], cx: v[4], cy: v[5], dx: v[6], dy: v[7],
            ex: v[8], ey: v[9], fx: v[10], fy: v[11], width, bevel,
            progress: u => clamp(u*dur/(step*0.87)), heat: u => 1-0.82*smooth((u*dur-step*0.85)/cooling) },
        });
      }
      fx.ribbon({
        name: 'afterglow', at, dur: step*1.22,
        path: s => tip(i,s), head: u => clamp(u*1.22/0.87), tail: u => clamp((u*1.22-0.35)/0.87),
        width: u => size*width*3.2*smooth(u/0.13)*smooth((1-u)/0.22),
        taper: s => 0.7 + 0.3*Math.sin(s*Math.PI), color: 'accent', glow: 0.69, segments: 30,
      });
      fx.shape(writingCoal, {
        name: 'coal', at, dur: step, pos: u => tip(i,u/0.87),
        size: u => coalSize*(0.75+0.25*k)*smooth(u/0.09)*smooth((1-u)/0.15),
        rot: u => i*1.7 + u*1.3, color: 'primary', color2: 'accent', color3: 'core', glow: 0.22,
        p: { heat: u => 1.08-0.3*smooth((u-0.75)/0.25) },
      });
      for (let j = 1; j <= 3; j++) {
        const phase = j*0.26;
        fx.sprites({
          name: 'embers', at: at+phase*step*0.87, from: { shape: 'disc', r: coalSize*0.32, at: tip(i,phase) },
          count: count*fx.intensity, sprite: 'mote', life: [0.31,0.5], speed: [0.44,1.45],
          gravity: -3.3, drag: 1.2, size: [0.055*sparkScale,0.094*sparkScale],
          sizeOver: u => (1-u)*(1+u*0.65), color: ['accent','secondary'], glow: 0.55,
        });
        fx.sprites({
          name: 'sparks', at: at+phase*step*0.87, from: { shape: 'point', at: tip(i,phase) },
          count: count*fx.intensity, sprite: 'spark', life: [0.23,0.43], speed: [1.25,3.15],
          dir: Math.PI/2, spread: 2.55, gravity: 3.1, drag: 1.35, size: [0.049*sparkScale,0.086*sparkScale],
          aspect: [1.6,3.2], sizeOver: u => 1-u*u, color: ['core','accent','primary'], glow: 0.83,
        });
      }
      fx.sound('sweep', { at, pitch: 1.15+i*0.12, volume: 0.23 });
    }
    fx.sound('pop', { at: start+step*2.86, pitch: 0.8, volume: 0.32 });
  },
});
