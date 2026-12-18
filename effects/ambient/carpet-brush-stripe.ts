import { defineEffect, keys } from '../../core/index.ts';
import { brushedPile, knottedRug, scrubBlock } from '../../shapes/carpet-brush-stripe.ts';

export default defineEffect({
  id: 'ambient.carpet-brush-stripe',
  title: 'Clean carpet brush stripe',
  category: 'ambient',
  use: 'Play at the centre of a dusty rug when the player confirms a cleaning stroke to brush a stripe through the pile.',
  find: {
    en: ['clean carpet brush stripe', 'scrub a rug', 'carpet cleaning pass', 'brush dirt out of carpet', 'combed pile track'],
    zh: ['地毯刷出干净条纹', '刷洗地毯', '地毯除尘', '梳理绒毛'],
  },
  events: ['ui.confirm'],
  timing: 'once', duration: 1.8, extent: 2.3, extentMax: 2.95,
  kind: 'sweep', objects: ['rug', 'brush'],
  params: {
    length: { default: 2, min: 1.55, max: 2.6, about: 'Half the length of the fringed carpet in units.' },
    breadth: { default: 1.85, min: 1.4, max: 2.3, about: 'Half the width of the carpet including its loom margins.' },
    span: { default: 0.4, min: 0.24, max: 0.54, about: 'Fraction of the loom width covered by the brush.' },
    rows: { default: 12, min: 6, max: 19, about: 'Bristle bundles and the furrows they comb into the nap.' },
    yarn: { default: 19, min: 10, max: 28, about: 'Tufts per half width of fabric and fringe.' },
    soil: { default: 0.6, min: 0.27, max: 0.86, about: 'Diameter of the grit trapped in the pile.' },
    travel: { default: 0.55, min: 0.42, max: 0.63, about: 'Share of the play spent drawing the brush along the rug.' },
    lint: { default: 4, min: 1, max: 8, about: 'Loose specks kicked from the teeth at each stage of the stroke.' },
  },
  variants: {
    runner: { about: 'A narrow runner with a single long sweep down its centre.', params: { length: 2.55, breadth: 1.42, span: 0.32, travel: 0.61 } },
    deepClean: { about: 'A broad coarse brush drags a heavy roll of grit out of a doormat.', params: { length: 1.6, breadth: 2.24, span: 0.53, soil: 0.84, rows: 7, lint: 8 } },
    velvet: { about: 'A fine brush quickly grooms an almost spotless velvet pile.', params: { rows: 18, yarn: 27, travel: 0.43, soil: 0.29, lint: 1 }, hue: 80 },
  },
  build(fx) {
    const { length, breadth, span, rows, yarn, soil, travel, lint } = fx.p as Record<
      'length' | 'breadth' | 'span' | 'rows' | 'yarn' | 'soil' | 'travel' | 'lint', number>;
    const salt = fx.rand.range(1, 32);
    const count = Math.round(rows);
    const calm = fx.reduced;
    const finish = travel + 0.09;
    const stroke = (u: number) => Math.max(0, Math.min(1, (u - 0.09) / travel));
    const front = (u: number) => {
      const s = stroke(u);
      const pos = s*s*(3-2*s);
      return calm ? -0.35 - 0.5*pos : 0.78 - 1.63*pos;
    };
    const fold = keys([0, 0.08], [0.06, 0.94], [0.1, 1], [0.8, 1], [0.87, 0.89], [0.96, 0]);
    const wide = (u: number) => breadth * fold(u);
    const tall = (u: number) => length * fold(u);
    fx.shape(knottedRug, {
      name: 'rug', size: [wide, tall], color: 'secondary', color2: 'primary', color3: 'accent',
      p: { yarn, salt },
    });
    fx.shape(brushedPile, {
      name: 'stripe', size: [wide, tall], color: 'primary', color2: 'core', color3: 'secondary',
      p: { span, front, rows: count, soil, salt },
    });
    const head = keys([0, 0], [0.08, 1], [finish, 1], [finish+0.095, 0]);
    const height = 0.34 + 0.12*breadth*span;
    fx.shape(scrubBlock, {
      name: 'brush', color: 'core', color2: 'secondary', color3: 'accent',
      pos: u => [0, front(u)*tall(u) + 0.67*height*head(u)],
      size: [u => wide(u)*span*head(u)/0.87, u => height*head(u)],
      p: { rows: count, bend: u => calm ? 0 : 0.09*Math.sin(6*Math.PI*stroke(u)) },
    });
    for (let i = 0; i < 5; i++) {
      const u = 0.09 + (i+0.6)*travel/5;
      const sign = i%2 ? 1 : -1;
      fx.sprites({
        name: 'lint', at: u*fx.duration, sprite: 'mote', count: lint*fx.intensity,
        from: { shape: 'point', at: [sign*span*breadth*0.8, front(u)*length] },
        life: [0.17, 0.32], speed: calm ? [0.2, 0.6] : [0.9, 2.3], dir: sign > 0 ? 0.44 : Math.PI-0.44,
        spread: 1.1, drag: 2, gravity: 3.5, size: [0.038, 0.087], sizeOver: t => 1-t*t,
        color: ['accent', 'core', 'secondary'],
      });
    }
    fx.sound('sweep', { at: 0.15, volume: 0.38 });
  },
});
