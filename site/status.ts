// What is proven today, shown on the gallery's "Where it stands" table. Change a row only when the proof exists.
export interface HostStatus { name: string; state: 'yes' | 'wip'; note: string }

export const HOSTS: readonly HostStatus[] = [
  { name: 'Its own canvas', state: 'yes', note: 'hosts/canvas.ts' },
  { name: 'An overlay on any game canvas or web page', state: 'yes', note: 'hosts/overlay.ts; follows a 2D camera' },
  { name: 'Canvas 2D games', state: 'yes', note: 'hosts/canvas2d.ts; this page draws every preview through it' },
  { name: 'three.js games, 2D and 3D', state: 'yes', note: 'hosts/three.ts; every effect here draws the same as in WebGL2' },
  { name: 'Phaser 3 and 4, PixiJS 8', state: 'yes', note: 'hosts/phaser.ts, hosts/pixi.ts; above the game canvas, following its camera' },
  { name: 'OpenGames Canvas 2D and 3D stages', state: 'yes', note: 'hosts/opengames-canvas.ts, hosts/opengames3d.ts; same pixels as on this page' },
  { name: 'OpenGames WebGL2 2D stage', state: 'wip', note: 'hosts/opengames2d.ts works on an engine branch; the engine hook it needs is not merged yet' },
  { name: 'Sound with no audio files', state: 'yes', note: 'hosts/sound.ts; switch Sound on above to hear it' },
  { name: 'Other engines, from sprite sheets', state: 'wip', note: 'tools/bake.mjs writes a sheet with timing; checked in a Phaser page, not yet in Unity or Godot' },
];
