[All domains](../README.md) · [Source data](../domains/metroidvania.json) · [Contribution guide](../../CONTRIBUTING.md)

# Metroidvania Exploration

Sealed doorways, filling maps and newly learned powers shape one connected world that the player keeps returning to.

64 concept briefs. Each suggests a visual event, rendering methods and adjustable controls.

- [Ability Gates](#ability-gates)
- [Map Unveiling](#map-unveiling)
- [Save Rooms](#save-rooms)
- [Movement Unlocks](#movement-unlocks)
- [Breakable Walls](#breakable-walls)
- [Backtracking Reveals](#backtracking-reveals)
- [Upgrade Stations](#upgrade-stations)
- [Area Transitions](#area-transitions)

## Ability Gates

Show barriers that only a newly learned power can open, from a frozen seal to a door tuned to a coloured lamp.

### Frost Seal

A pale crust of frost spreads over a sealed doorway when the ice charge strikes. The crust cracks into glassy plates that slide off and leave the threshold clear.

*designed · object · once*<br>
Suggested methods — fracture, lighting, particles<br>
Controls — shard count, melt delay, chill radius

### Color-Locked Door

A door carrying a faint red sigil ignores every touch until the player's lamp matches its hue. The glyph flares once and the panel rolls up into the ceiling.

*designed · object · reactive*<br>
Suggested methods — lighting, masking, color<br>
Controls — tint match, glow speed, seam width

### Grapple Anchor Bloom

Tethers of pale light sprout from a stone ring high above a chasm. Only when the hook is cast do the petals open, drawing a bright line that tightens into a swing.

*designed · scene · reactive*<br>
Suggested methods — ribbons, motion, lighting<br>
Controls — hook range, pull speed, petal count

### Rising Water Gate

A wall of water held upright by hidden rules stands across a flooded hall. When the swim charm is worn, the surface rears into a standing column and folds back in ripples behind the player.

*imagined · landscape · transition*<br>
Suggested methods — fluids, volumes, depth<br>
Controls — tide height, gate speed, ripple count

### Thorn Veil Curtain

A dense curtain of thorns covers an archway, its tips slowly receding as the fire lantern is lit. Each retreating vine leaves a glowing track across the stone floor.

*designed · scene · sustained*<br>
Suggested methods — growth, ribbons, lighting<br>
Controls — thorn density, bloom rate, dew glow

### Gravity Flip Chamber

A square room turns on its axis and the ceiling becomes the floor through a gate that only the inverted boot can pass. Dust falls upward across the change as the walls lock into place.

*imagined · scene · transition*<br>
Suggested methods — geometry, depth, motion<br>
Controls — flip speed, floor angle, dust drop

### Echo Lock

A stone panel stays sealed until the player sings the right three notes. Each tone sends a ring of pale grooves across its face until the lock springs apart.

*imagined · object · once*<br>
Suggested methods — audio, displacement, trails<br>
Controls — tone count, ring speed, lock release

### Sun Prism Gate

A tall prism stands in a socket above a sealed gate. When the beam aligns, its split rays strike three glyphs at once and the gate slides open on a brass track.

*imagined · scene · once*<br>
Suggested methods — lighting, refraction, geometry<br>
Controls — prism angle, beam count, gate glow

## Map Unveiling

Fill the map as rooms are entered, showing outlines, pulsing markers and the first glimpse of a hidden corridor.

### Blank Map Fill

A blank parchment grid lights up one square at a time as the player steps through a doorway. Each new room blooms in pale ink from its edges inward until its walls and gaps are clear.

*designed · screen · once*<br>
Suggested methods — fields, color, masking<br>
Controls — fill speed, edge glow, room count

### Pulsing Quest Marker

A small marker on the map breathes with soft light above the room where a key item waits. Its halo widens and fades in a steady rhythm until the item is collected.

*designed · screen · loop*<br>
Suggested methods — lighting, animation, color<br>
Controls — pulse rate, marker size, halo spread

### Hidden Corridor Sketch

A dotted line draws itself across an empty corner of the map and turns solid once the corridor is found. Ink drips slowly from the new passage down the margin of the page.

*designed · screen · transition*<br>
Suggested methods — typography, masking, trails<br>
Controls — sketch speed, corridor length, ink fade

### Scanning Sweep

A map scanner charm sends a bright band across the whole chart. Where the band passes, unseen walls shimmer into view and then fade back to a thin outline.

*designed · screen · once*<br>
Suggested methods — lighting, trails, motion<br>
Controls — sweep width, scan speed, signal count

### Ruined Atlas Pages

Torn atlas pages drift through a sealed library and reassemble into one long map. Each page takes a faint ink trail from the last room the player entered.

*imagined · object · sustained*<br>
Suggested methods — texture, decals, fracture<br>
Controls — page count, tear depth, ink spread

### Room Depth Layers

The map shows each room as stacked translucent layers. Walking through a doorway pushes the nearest layer forward while the older rooms slide away into shadow.

*designed · screen · reactive*<br>
Suggested methods — depth, geometry, shadows<br>
Controls — layer count, fade distance, parallax shift

### Fog of the Unmapped

A dark haze covers an unexplored chart and draws back from each footstep of the explorer. It leaves a cool patch of paper behind that slowly regrows its ink from the roots.

*imagined · abstract · transition*<br>
Suggested methods — noise, fields, color<br>
Controls — fog density, clear radius, edge noise

### Map Breathing Crown

A ring of rooms on the map grows outward like a flower that opens each time a room is entered. Its petals are corridors, and every petal that opens leaves a glowing seed on the margin.

*imagined · abstract · loop*<br>
Suggested methods — growth, particles, reflection<br>
Controls — bloom rate, crown width, petal speed

## Save Rooms

Show the quiet rooms where the player rests, records progress and returns to the world refreshed by warm light.

### Save Lantern

A small lantern at the end of a corridor breathes a steady warm flame. When the player kneels beside it, a ring of embers rises slowly and falls back into the base.

*designed · object · loop*<br>
Suggested methods — lighting, particles, color<br>
Controls — flame height, glow radius, ember rate

### Quiet Shrine Circle

A stone circle glows softly with pale candles set around its rim. Each candle flickers in turn as the stored progress is written into the floor between them.

*designed · scene · loop*<br>
Suggested methods — geometry, lighting, shadows<br>
Controls — ring radius, candle count, hum rate

### Breathing Save Pool

A shallow pool at the edge of a room reflects the player and swells with a faint blue light. Its surface folds into rings as the game is saved, then settles back into clear glass.

*designed · scene · sustained*<br>
Suggested methods — fluids, refraction, reflection<br>
Controls — pool width, ripple rate, glow depth

### Reset Hearth

A stone hearth catches a single ember and sends a warm fan of light across the room. The fire dims to a bed of coals once the player's health has been refilled.

*designed · scene · once*<br>
Suggested methods — fields, color, particles<br>
Controls — spark count, ember life, heat radius

### Rest Cocoon

A pale membrane of woven threads grows up around the resting hero from the floor. Each thread thickens with a soft glow until the figure is cocooned, then the membrane peels away in strips.

*imagined · body · transition*<br>
Suggested methods — ribbons, growth, lighting<br>
Controls — silk thickness, wrap speed, glow rate

### Memory Crystal

A crystal holds the player's last steps as tiny flickering pins inside its facets. Each new step adds one more pin that slowly drifts toward the core where the light is kept.

*imagined · micro · sustained*<br>
Suggested methods — refraction, lighting, data<br>
Controls — facet count, store rate, glow depth

### Checkpoint Tide

A quiet tide pool holds an echo of the last room visited. When the player touches the water the tide drains away and returns with the world reset to that moment.

*imagined · landscape · reactive*<br>
Suggested methods — fluids, time, reflection<br>
Controls — tide height, return time, pool count

### Sleeping Machine

A brass machine lifts its lid and steam rises from an empty cradle. When the cradle closes, the gears settle and a quiet pale band lights the seam around the lid.

*designed · object · once*<br>
Suggested methods — animation, lighting, texture<br>
Controls — lid angle, steam count, gear delay

## Movement Unlocks

Show a newly learned power as a sudden change in how the figure moves through rooms the player already knows.

### Feet Feather Second Jump

A new air jump bursts from the feet in a ring of pale feathers. The figure rises a second time above the spot where its first leap ended.

*designed · body · once*<br>
Suggested methods — particles, ribbons, motion<br>
Controls — feather count, lift height, spread angle

### Dash Afterimage

A quick dash streaks the figure across the room and leaves three fading copies behind. Each copy holds its pose for a moment before the blue trail dissolves into the floor.

*designed · body · reactive*<br>
Suggested methods — trails, color, animation<br>
Controls — afterimage count, dash length, fade time

### Wall Grip Scrape

Claws bite into a stone wall and throw up a fan of pale dust. The figure hangs for a heartbeat while thin scratches stay on the stone as a mark of the grip.

*designed · body · reactive*<br>
Suggested methods — particles, displacement, decals<br>
Controls — claw spacing, slide speed, dust spread

### Dash Under Spikes

A row of hanging spikes sweeps overhead as the dash begins. The figure slips beneath the blade in one low streak and the spikes rise again behind it.

*designed · scene · reactive*<br>
Suggested methods — motion, depth, masking<br>
Controls — spike height, gap width, dash timing

### Hover Glide

A cape of soft light opens behind the figure and catches a warm updraft. Silken ribbons of glow trail upward while the figure drifts across the room above the spikes below.

*imagined · body · sustained*<br>
Suggested methods — fields, ribbons, lighting<br>
Controls — glide speed, wing span, updraft rate

### Mid-air Ladder

Faint lines of light form a ladder that appears beneath each jump the figure makes. The rungs fade one by one behind the figure, as though each step were written only once.

*imagined · scene · loop*<br>
Suggested methods — geometry, procedural, trails<br>
Controls — step count, rung spacing, loop length

### Wings of Ember Air

Each time the figure leaps, a pair of embers stretch into temporary wings and flap twice. The wings fold away into a spark that drifts down and settles softly on the ground.

*imagined · body · loop*<br>
Suggested methods — particles, fields, color<br>
Controls — ember rate, wing length, flicker speed

### Charm of Quiet Steps

A charm flares around the figure's ankles and each footfall releases a faint ringing arc. Every step leaves a pale shadow in the floor that lingers a moment before it fades away.

*designed · body · once*<br>
Suggested methods — audio, motion, shadows<br>
Controls — step volume, shadow width, charm ring

## Breakable Walls

Reveal weak masonry, cracked stone and hidden crawlspaces that give way to a blow or a charged shot.

### Cracked Wall Seam

A cutaway shows hidden fault lines running through a rough stone wall. One charged shot strikes the center, the pale fault lines glow and spread into a web of fissures.

*inferred · object · once*<br>
Suggested methods — fracture, decals, particles<br>
Controls — crack count, chunk size, dust puff

### Bomb Wall Dust

A blast tears a hole in a brittle wall and a cloud of pale dust rolls across the room. Chunks of masonry clatter down the slope and leave a dark crawlway behind them.

*observed · object · once*<br>
Suggested methods — particles, fracture, lighting<br>
Controls — dust volume, rubble count, flash width

### Sand Block Trickle

A block of compacted sand loses its grip at one corner and trickles through a crack. The trickle widens into a slope and uncovers a low passage behind the stones.

*observed · object · sustained*<br>
Suggested methods — particles, fluids, displacement<br>
Controls — grain size, flow rate, pile height

### Glass Brick Shatter

A wall of glass-like bricks shatters into glittering shards when the spinning drill touches its center. The fragments scatter across the floor and throw bright fans of light onto the ceiling.

*designed · object · once*<br>
Suggested methods — fracture, refraction, lighting<br>
Controls — brick count, shard spread, light fan

### Breathing Stone Wall

A rock wall rises and falls in slow pulses as if it were asleep. When the player strikes it with a charged shot, a seam opens in its breath and widens into a doorway for a beat.

*imagined · object · loop*<br>
Suggested methods — displacement, sdf, noise<br>
Controls — pulse rate, crack depth, rock warmth

### Living Curtain Tear

A curtain woven from living light hangs across a crawl gap. When the thorn power strikes, its strands unravel backward into one long glowing thread that winds around the player's wrist and fades.

*imagined · object · once*<br>
Suggested methods — ribbons, fracture, growth<br>
Controls — strand thickness, tear speed, thread count

### Wall Growth Refill

A breached wall grows back over several seconds, its stone threads knitting shut from the edges inward. The doorway seals until the player returns with the power to break it open again.

*imagined · scene · transition*<br>
Suggested methods — growth, texture, time<br>
Controls — regrow speed, fill depth, moss spread

### Hidden Lamp Wall

A wall looks whole until a weak seam glows faintly under the player's lamp. A brief shimmer marks the spot and the stone cracks open the moment the drill power is used.

*designed · screen · reactive*<br>
Suggested methods — masking, lighting, distortion<br>
Controls — shimmer width, reveal delay, edge blur

## Backtracking Reveals

Show earlier rooms transforming when a new power lets the player return and see what had been out of reach.

### Returning Alcove Glow

A dim alcove seen earlier lights up when the player returns with a lamp. Hidden lamps wake in order and reveal a sealed chest set into the far wall.

*designed · scene · reactive*<br>
Suggested methods — lighting, masking, color<br>
Controls — glow radius, reveal delay, lamp count

### Ceiling Gone Dark

A low ceiling that once blocked a jump now shows a long hollow above it. Its shadow lifts away in slow bands as the player's new height lets them see past the edge.

*designed · scene · transition*<br>
Suggested methods — shadows, fields, depth<br>
Controls — shadow depth, lift speed, beam count

### Frozen Room Thaw

A room seen through a sheet of ice gains its color as the frost melts under the fire power. Blurred furniture sharpens from its base upward while the meltwater runs toward a drain.

*designed · scene · transition*<br>
Suggested methods — fields, refraction, color<br>
Controls — thaw speed, melt depth, drip rate

### Old Sign Repainted

A faded sign at a junction flickers and repaints itself with a new word once the player unlocks a route. The old letters bleach out and the arrow swings to point the other way.

*designed · screen · once*<br>
Suggested methods — typography, color, decals<br>
Controls — letter count, paint speed, fade time

### Repeating Room Echo

A room visited earlier replays its light pattern as a faint echo of the player's previous path. The echoes stack until the room shows every version of itself at once, then folds back to one.

*imagined · scene · loop*<br>
Suggested methods — feedback, time, lighting<br>
Controls — echo count, loop length, flicker rate

### Stream Reversal

A waterfall seen from above runs upward when the player returns with the new levitation charm. Its mist climbs back into the sky while the sunken pool beneath drains into a fresh trail.

*imagined · landscape · transition*<br>
Suggested methods — fluids, motion, depth<br>
Controls — flow speed, reverse time, drop height

### Vanished Stairs Return

An illustrative plan shows a stairway that was broken on the first visit. When the player steps on it, each missing tread slides into place and casts a crisp shadow.

*inferred · scene · reactive*<br>
Suggested methods — geometry, shadows, lighting<br>
Controls — step count, stair width, fade time

### Rewound Door Frame

A doorframe bent by an older timeline straightens as the player walks past it. The room behind the door grows larger in layers until it matches the version seen before.

*imagined · screen · transition*<br>
Suggested methods — distortion, time, geometry<br>
Controls — frame depth, warp speed, door size

## Upgrade Stations

Show shrines, benches and forges where collected fragments turn into tougher tools and longer reach.

### Shrine Fragment Seed

A collected fragment sinks into a stone shrine and a seed of light sprouts from the bowl. The seed grows into a slender stalk that holds the new shape of the upgrade.

*designed · object · once*<br>
Suggested methods — particles, lighting, growth<br>
Controls — seed count, glow lift, sprout height

### Forge Spark Choice

A hot ingot on a forge anvil takes the shape of the player's chosen upgrade. Each hammer blow throws a fan of sparks and the metal cools to a fresh blue edge.

*designed · object · reactive*<br>
Suggested methods — particles, color, motion<br>
Controls — hammer speed, spark spread, ingot glow

### Tailoring Bench Thread

A sewing bench threads a new pale strand through a worn cloak. Each stitch pulls the fabric into a stiffer pattern until the cloak reveals a hidden lining at the hood.

*designed · object · sustained*<br>
Suggested methods — ribbons, meshes, displacement<br>
Controls — thread count, stitch speed, fold depth

### Glass Tube Mixer

A tube of pale liquid swirls in a laboratory cabinet and shifts toward a brighter tint. Bubbles rise in a steady line, one at a time, as the new upgrade takes its shape.

*designed · object · loop*<br>
Suggested methods — fluids, refraction, color<br>
Controls — mix speed, tint depth, bubble rate

### Mirror Pool Rebuild

A still pool holds a reflection of the player that slowly rebuilds itself in new armor. Each ripple adds a plate to the reflected figure until the real figure matches it exactly.

*imagined · scene · sustained*<br>
Suggested methods — reflection, refraction, fields<br>
Controls — mirror depth, rebuild rate, ripple count

### Ancestor Tool Chorus

Carved figures on a shrine wall raise their chisels in turn to sculpt a new tool on the shelf below. Each chisel stroke sends a row of glyphs drifting upward into the air.

*imagined · screen · loop*<br>
Suggested methods — sprites, typography, audio<br>
Controls — glyph count, chant rate, stone glow

### Fragment Hand Grinding

A pair of gloved hands grinds three glowing shards into a fine powder. The powder rolls up the arms and settles into a bracer that glimmers when the next room is entered.

*imagined · body · once*<br>
Suggested methods — particles, fracture, motion<br>
Controls — shard count, grind speed, dust glow

### Cog Stack Upgrade

A stack of brass cogs locks into place around a stone pillar and lifts a new arm into view. The shadow of each cog slides across the floor until the mechanism settles with a click.

*designed · object · transition*<br>
Suggested methods — geometry, animation, shadows<br>
Controls — cog count, turn speed, reach length

## Area Transitions

Show doors, lifts and long corridors that change palette, parallax and title cards as the player crosses between regions.

### Iris Door Wipe

A circular door iris closes across the frame and opens onto a new region. Its edge holds a bright ring that paints the next room's palette along the boundary.

*designed · screen · transition*<br>
Suggested methods — masking, color, motion<br>
Controls — iris speed, door ring, edge glow

### Lift Descent Panel

A lift cage sinks through a dark shaft past lit windows of the rooms above. Each window passes a shadow across the cage walls until the floor under the lift steadies.

*designed · scene · transition*<br>
Suggested methods — depth, motion, lighting<br>
Controls — shaft depth, lift speed, floor count

### Title Card Stamp

A heavy stamp presses the name of a new region into the frame. Ink bleeds into the paper border and the letters hold for a moment before lifting clear again.

*designed · screen · once*<br>
Suggested methods — typography, decals, motion<br>
Controls — stamp size, ink spread, hold time

### Parallax Palette Shift

Distant layers of a cavern change hue one by one as the player walks toward a new region. The nearest rocks stay dark while the far mountains glow in an unfamiliar color.

*designed · landscape · transition*<br>
Suggested methods — color, depth, lighting<br>
Controls — layer count, hue shift, fade length

### Long Corridor Reveal

A long corridor lined with lamps stretches toward a distant door. Each lamp flickers on ahead of the player and dims behind, marking the path as the scene rolls forward.

*designed · scene · sustained*<br>
Suggested methods — depth, geometry, lighting<br>
Controls — corridor length, lamp spacing, vanish point

### Water Tunnel Veil

A flooded tunnel carries a shaft of sunlight down through its surface. Light scatters off the rippling water and paints moving patterns across the walls as the diver passes into the next region.

*observed · scene · sustained*<br>
Suggested methods — fluids, refraction, scattering<br>
Controls — tunnel depth, light shaft, bubble rate

### Gate Between Worlds

A rift between two regions widens and stretches the wall of the old room into a second scene. Each side bleeds a few colors into the other until the old room sits entirely in the new palette.

*imagined · scene · transition*<br>
Suggested methods — distortion, color, depth<br>
Controls — rift width, palette change, drift speed

### Cloud Stair Transit

A staircase of clouds climbs between two floating regions and reshapes itself beneath each passing traveler. The steps shift color as the traveler reaches the top, then drop back down toward the lower region.

*imagined · landscape · loop*<br>
Suggested methods — volumes, motion, color<br>
Controls — cloud count, step length, loop time
