import { defineEffect, fall } from '../../core/index.ts';
import { mazePassage } from '../../shapes/maze-passage.ts';

function corridor(still: boolean): Parameters<typeof defineEffect>[0]['build'] {
  return fx => {
    const { radius, lens, height, rows, gap, lamp, sway, pace } = fx.p as Record<
      'radius' | 'lens' | 'height' | 'rows' | 'gap' | 'lamp' | 'sway' | 'pace', number>;
    const start = fx.rand.range(0, 4);
    const phase = fx.rand.range(0, Math.PI * 2);
    const size = radius * Math.sqrt(fx.intensity);
    const close = { size: fall(0.02) };
    const p = {
      lens, height, rows: Math.round(rows), gap, lamp,
      travel: (u: number) => start + (still ? 0 : 4 * u + pace * Math.sin(2 * Math.PI * u)),
      eye: (u: number) => sway * Math.sin(phase + (still ? 0 : 2 * Math.PI * u)),
    };
    fx.shape(mazePassage, {
      name: 'tiles', size, close, color: 'primary', color2: 'secondary', color3: 'accent', glow: 0,
      p: { ...p, layer: 0 },
    });
    fx.shape(mazePassage, {
      name: 'walls', size, close, color: 'primary', color2: 'secondary', color3: 'accent', glow: 0,
      p: { ...p, layer: 1 },
    });
    fx.shape(mazePassage, {
      name: 'guideLights', size, close, color: 'accent', color2: 'primary', color3: 'core', glow: 0.34,
      p: { ...p, layer: 2 },
    });
    fx.sound('hit', { when: 'stop', volume: 0.16, pitch: 0.68 });
  };
}

export default defineEffect({
  id: 'ambient.retro-3d-maze-walls',
  title: 'Retro 3D maze walls',
  category: 'ambient',
  use: 'Centre this moving first-person view in an arcade display or portal to show a run through a brick maze.',
  find: {
    en: ['retro 3d maze walls', 'first person labyrinth', 'raycast brick corridor', 'arcade dungeon passage', 'maze screensaver'],
    zh: ['复古三维迷宫墙壁', '第一人称迷宫', '砖墙走廊', '街机地下城', '迷宫屏保'],
  },
  events: ['portal.open'],
  timing: 'loop', duration: 4, release: 0.58,
  extent: 3.2, extentMax: 4.4,
  kind: 'lamprow', objects: ['walls', 'tiles'],
  params: {
    radius: { default: 3.2, min: 2.2, max: 4.4, about: 'Half-width of the maze display in world units.' },
    lens: { default: 0.78, min: 0.55, max: 1.15, about: 'Focal length from a wide angle to a long view down the passage.' },
    height: { default: 0.68, min: 0.43, max: 0.91, about: 'Distance from eye level to the floor and ceiling.' },
    rows: { default: 6, min: 3, max: 9, about: 'Number of courses of staggered brickwork on a wall.' },
    gap: { default: 1.4, min: 0.75, max: 2.15, about: 'Width of each opening into a side passage.' },
    lamp: { default: 0.065, min: 0.025, max: 0.14, about: 'Thickness of the inset strips of guide lights.' },
    sway: { default: 0.14, min: 0.025, max: 0.29, about: 'How far the camera leans toward the side passages.' },
    pace: { default: 0.22, min: -0.48, max: 0.48, about: 'Shift the fastest part of the stride from mid-loop toward the ends.' },
  },
  variants: {
    crypt: { about: 'Slow amber lamps over coarse stone for a low dungeon.', colors: ['#b88561', '#493450', '#ffbe42'], speed: 0.62, params: { rows: 4, height: 0.48, lamp: 0.04 } },
    mainframe: { about: 'Fine cyan courses and broad pink lights for a fast digital maze.', colors: ['#26d8ff', '#27338b', '#ff5098'], speed: 1.4, params: { rows: 8, lamp: 0.12, lens: 0.58 } },
    vault: { about: 'Tall jade walls with narrow openings for a fortified passage.', colors: ['#79ecb4', '#195e72', '#ffee83'], params: { height: 0.89, gap: 0.84, lens: 1.1, sway: 0.04 } },
  },
  build: corridor(false),
  reduced: corridor(true),
});
