// Game genres mapped to OpenVFX effect categories, default art styles and search keywords.
// Shared by the static SEO site generator (tools/lib/site-seo.mjs) and the live gallery filter bar (site/app.ts),
// so new effects in any matching category appear in the right genres automatically.

export interface GenreDef {
  id: string;
  title: string;
  short: string;
  about: string;
  defaultTheme: string;
  defaultElement: string | null;
  categories: readonly string[];
  keywords: readonly string[];
}

export const GENRES: readonly GenreDef[] = [
  {
    id: 'action-rpg',
    title: 'Action RPG & Hack-and-Slash',
    short: 'Action RPG',
    about: 'Sword slashes, heavy hit sparks, area blasts, healing auras, magic shields, lightning strikes, portals and energy gathering for ARPG combat.',
    defaultTheme: 'neon',
    defaultElement: null,
    categories: ['impact', 'slash', 'explosion', 'heal', 'shield', 'lightning', 'portal', 'signature', 'buff', 'debuff', 'aura', 'holy', 'shadow', 'arcane', 'fire', 'ice'],
    keywords: ['action rpg vfx', 'hack and slash particle effects', 'arpg combat visual effects typescript', 'sword slash hit spark webgl'],
  },
  {
    id: 'shooter-arcade',
    title: 'Arcade & Bullet-Hell Shooters',
    short: 'Shooter',
    about: 'High-contrast projectiles, bullet impacts, chain explosions, graze spark absorption, energy shields and punchy arcade pickups.',
    defaultTheme: 'neon',
    defaultElement: null,
    categories: ['projectile', 'impact', 'explosion', 'signature', 'shield', 'pickup', 'lightning', 'transition', 'muzzle', 'beam', 'dash', 'screen', 'energy', 'tech'],
    keywords: ['bullet hell vfx javascript', 'arcade shooter particle effects', 'shmup explosion laser vfx', 'graze spark effect webgl'],
  },
  {
    id: 'platformer',
    title: 'Platformer & Metroidvania',
    short: 'Platformer',
    about: 'Crisp coin & gem pickups, melee slashes, hit sparks, atmospheric rain, healing shrines, warp portals and classic iris screen transitions.',
    defaultTheme: 'toon',
    defaultElement: null,
    categories: ['pickup', 'impact', 'slash', 'portal', 'weather', 'transition', 'heal', 'jump', 'footstep', 'dash', 'reward', 'celebration', 'nature', 'water'],
    keywords: ['platformer vfx phaser', 'metroidvania visual effects', 'coin pickup iris transition canvas 2d', '2d platformer game juice'],
  },
  {
    id: 'roguelike',
    title: 'Roguelike & Dungeon Crawler',
    short: 'Roguelike',
    about: 'Elemental spells, lightning strikes, room-clearing blasts, defensive bubbles, loot pickups, dungeon portals and reactive power charges.',
    defaultTheme: 'pixel',
    defaultElement: 'fire',
    categories: ['slash', 'projectile', 'explosion', 'impact', 'lightning', 'shield', 'heal', 'portal', 'pickup', 'signature', 'spawn', 'death', 'poison', 'fire', 'ice'],
    keywords: ['roguelike vfx library', 'dungeon crawler particle effects', 'elemental spell vfx typescript', 'roguelite combat juice'],
  },
  {
    id: 'fantasy-magic',
    title: 'Fantasy & Magic Games',
    short: 'Fantasy',
    about: 'Arcane portals, healing auras, protective barrier bubbles, thunderbolts, enchanted bolts, weather storms and 12 elemental palettes.',
    defaultTheme: 'neon',
    defaultElement: 'arcane',
    categories: ['heal', 'shield', 'portal', 'lightning', 'projectile', 'slash', 'weather', 'signature', 'arcane', 'holy', 'shadow', 'nature', 'summon', 'teleport', 'aura'],
    keywords: ['fantasy magic vfx javascript', 'rpg spell particle shaders', 'holy shadow arcane poison vfx', 'healing aura shield bubble webgl'],
  },
  {
    id: 'sci-fi-cyberpunk',
    title: 'Sci-Fi & Cyberpunk',
    short: 'Sci-Fi',
    about: 'Glowing neon plasma blasts, energy bolts, holographic shields, warp portals, electric arcs and crisp screen transitions.',
    defaultTheme: 'neon',
    defaultElement: 'lightning',
    categories: ['explosion', 'projectile', 'shield', 'portal', 'impact', 'lightning', 'signature', 'transition', 'beam', 'tech', 'energy', 'cosmic', 'screen'],
    keywords: ['sci-fi vfx webgl', 'cyberpunk neon particle effects', 'plasma shield energy bolt three.js', 'futuristic game vfx typescript'],
  },
  {
    id: 'casual-puzzle',
    title: 'Casual, Match-3 & Puzzle Juice',
    short: 'Casual & Puzzle',
    about: 'Satisfying coin bursts, floating score text, toon explosions, cheerful heal sparkles, smooth iris transitions and tactile hits.',
    defaultTheme: 'toon',
    defaultElement: null,
    categories: ['pickup', 'transition', 'explosion', 'heal', 'impact', 'weather', 'reward', 'celebration', 'ui', 'text'],
    keywords: ['casual game juice javascript', 'match-3 particle effects canvas 2d', 'puzzle game celebration vfx', 'toon coin burst pixijs'],
  },
  {
    id: 'retro-pixel',
    title: 'Retro & Pixel-Art Games',
    short: 'Retro Pixel',
    about: 'Every effect rendered with chunky art pixels, dithered fades, square sparks and stepped retro animation — zero pixel-art sprite hand-drawing.',
    defaultTheme: 'pixel',
    defaultElement: null,
    categories: ['impact', 'explosion', 'slash', 'projectile', 'pickup', 'heal', 'shield', 'portal', 'lightning', 'weather', 'transition', 'signature'],
    keywords: ['pixel art vfx javascript', 'retro game particle effects', 'pixel art explosion slash shader', 'pixel art game juice phaser'],
  },
  {
    id: 'strategy-tower-defense',
    title: 'Strategy & Tower Defense',
    short: 'Strategy & TD',
    about: 'Artillery blasts, homing bolts, chain lightning strikes, unit shields, area heals, weather overlays and gold reward pops.',
    defaultTheme: 'toon',
    defaultElement: null,
    categories: ['projectile', 'explosion', 'lightning', 'shield', 'heal', 'pickup', 'weather', 'impact', 'portal', 'buff', 'debuff', 'status', 'destruction'],
    keywords: ['tower defense vfx javascript', 'strategy game visual effects', 'rts explosion lightning projectile vfx', 'tower defense particle system'],
  },
];

/** Whether an effect category belongs to the given genre. */
export function genreMatchesCategory(genre: GenreDef, category: string): boolean {
  return genre.categories.includes(category);
}
