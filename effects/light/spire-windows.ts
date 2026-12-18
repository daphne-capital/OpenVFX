import { defineEffect, keys } from '../../core/index.ts';
import { spireWindows } from '../../shapes/spire-windows.ts';

export default defineEffect({
  id: 'light.spire-windows',
  title: 'Lit windows in a shadowed spire',
  category: 'light',
  use: 'Place at the foot of a distant checkpoint tower to let its windows kindle in waves above a long evening shadow.',
  find: {
    en: ['tall spire shadow windows light', 'tower silhouette with glowing windows', 'gothic steeple at night', 'castle watchtower', 'lamplight in arched windows'],
    zh: ['高塔尖顶窗灯', '夜色中的塔楼剪影', '城堡长影', '哥特式尖塔', '拱窗灯光'],
  },
  events: ['checkpoint'],
  timing: 'sustained',
  duration: 3,
  release: 0.6,
  extent: 2.5,
  center: [0, 2.2],
  extentMax: 3.4,
  kind: 'glow',
  objects: ['tower', 'shadow'],
  params: {
    height: { default: 2.5, min: 2.05, max: 2.95, about: 'Half-height of the tower frame, keeping the foot on the ground.' },
    breadth: { default: 1, min: 0.78, max: 1.38, about: 'Width of the masonry, buttresses and window bays.' },
    roof: { default: 0.61, min: 0.38, max: 0.73, about: 'Height of the pointed roof above the gallery.' },
    rows: { default: 3, min: 2, max: 5, about: 'Number of storeys under the three high lantern windows.' },
    pane: { default: 1, min: 0.67, max: 1.19, about: 'Width of the arched panes within their stone frames.' },
    reach: { default: 0.88, min: 0.46, max: 0.96, about: 'Length of the evening shadow to the right of the tower.' },
    warmth: { default: 1, min: 0.46, max: 1.45, about: 'Peak brightness of the lanterns during each wave of light.' },
  },
  variants: {
    watchtower: {
      about: 'A squat, broad guard tower with two rows of red signal lamps.',
      params: { height: 2.1, breadth: 1.35, roof: 0.4, rows: 2 }, colors: ['#7aa6cf', '#413d6d', '#ff5635', '#ffdb85'],
    },
    moonlit: {
      about: 'A slender silver steeple with narrow windows and a tall needle roof.',
      params: { height: 2.85, roof: 0.72, breadth: 0.8, pane: 0.78, rows: 4 }, colors: ['#9bcaff', '#393781', '#59deff', '#ffffff'],
    },
    lamplighter: {
      about: 'Golden lamps brighten five floors in a quick cascade at dusk.',
      params: { rows: 5, pane: 1.16, warmth: 1.4, reach: 0.52 }, speed: 1.6, colors: ['#db8277', '#5a385b', '#ffb02f', '#fffac2'],
    },
  },
  build(fx) {
    const { height, breadth, roof, rows, pane, reach, warmth } = fx.p as Record<
      'height' | 'breadth' | 'roof' | 'rows' | 'pane' | 'reach' | 'warmth', number>;
    const phase = fx.rand.next();
    const frame = {
      pos: [0, height * 0.88] as const, size: [2.5 * 1.22, height * 1.22] as const,
      close: { size: keys([0, 1], [0.26, 0.86], [0.61, 0.19], [0.7, 0]) },
    };
    const geometry = { breadth, roof, rows: Math.round(rows), pane, reach, phase, warmth: warmth * Math.sqrt(fx.intensity) };
    fx.shape(spireWindows, { ...frame, name: 'shadow', color: fx.recoloured('shadow') ? 'secondary' : 'dark',
      color2: 'primary', glow: 0, p: { ...geometry, layer: 0 } });
    fx.shape(spireWindows, { ...frame, name: 'tower', color: 'secondary', color2: 'primary', color3: 'accent',
      glow: 0, p: { ...geometry, layer: 1 } });
    fx.shape(spireWindows, { ...frame, name: 'windows', color: 'accent', color2: 'primary', color3: 'core',
      glow: 0.28, p: { ...geometry, layer: 2 } });
    fx.shape(spireWindows, { ...frame, name: 'beacon', color: 'primary', color2: 'core', glow: 0.68,
      p: { ...geometry, layer: 3 } });
    fx.sound('pop', { volume: 0.14, pitch: 0.7 });
  },
});
