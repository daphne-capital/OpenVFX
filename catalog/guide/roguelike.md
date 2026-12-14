[All domains](../README.md) · [Source data](../domains/roguelike.json) · [Contribution guide](../../CONTRIBUTING.md)

# Roguelike Runs and Procedural Dungeons

Single-life dungeon runs unfold room by room, with fog that lifts, a branching map, choice screens, a grim restart and unlocks that carry into later attempts.

64 concept briefs. Each suggests a visual event, rendering methods and adjustable controls.

- [Room Reveals](#room-reveals)
- [Run Map Nodes](#run-map-nodes)
- [Upgrade Choice Cards](#upgrade-choice-cards)
- [Death and Restart](#death-and-restart)
- [Meta Progression Unlocks](#meta-progression-unlocks)
- [Dungeon Generation](#dungeon-generation)
- [Run Modifiers](#run-modifiers)
- [Shrines and Rest Stops](#shrines-and-rest-stops)

## Room Reveals

Show a room coming into being as fog lifts, walls slide in and hidden doors announce themselves to the player's eye.

### Dust Veil Drain

A torch flares in a stone chamber and a gray veil of dust drains off the flagstones. Each brick of the far wall appears as the veil thins and slides away.

*observed · scene · transition*<br>
Suggested methods — masking, particles, depth<br>
Controls — dust density, drain speed, edge softness

### Fog of War Ring

Around the hero's light a soft ring of revealed floor pushes outward through black fog. Where the ring meets an unexplored wall, the stone brightens for an instant before fading back.

*designed · screen · reactive*<br>
Suggested methods — masking, fields, lighting<br>
Controls — ring radius, fade delay, edge glow

### Door Behind Lichen

Green lichen creeps across a blank wall and stops at a seam in the stone. The seam sharpens into a narrow door outline that the moss had been hiding all along.

*observed · scene · once*<br>
Suggested methods — growth, masking, color<br>
Controls — lichen spread, door width, reveal delay

### Sliding Floor Plates

Floor tiles slide apart one by one, each opening a narrow gap that glows amber. The gaps link into a full room outline before the lights settle onto the new floor.

*designed · object · once*<br>
Suggested methods — geometry, motion, lighting<br>
Controls — plate count, slide distance, gap glow

### Lantern Sweep

A lantern swings along a corridor and drags a bright cone across hidden alcoves. Each cone reveals a shallow recess before plunging it back into shadow as the light moves on.

*observed · scene · sustained*<br>
Suggested methods — lighting, shadows, depth<br>
Controls — sweep speed, beam width, shadow length

### Revealed by Echo

Each sound in an empty room ripples out as a visible ring that marks the walls it strikes. The rings leave thin lines of stone that hold their shape for a few seconds before fading.

*imagined · scene · reactive*<br>
Suggested methods — fields, ribbons, lighting<br>
Controls — ping rate, echo radius, wall tint

### Room Folds Open

A square room unfolds from a single point like a paper cube opened in slow motion. Its walls keep their corners as each panel swings outward until the floor locks flat beneath the viewer.

*imagined · scene · transition*<br>
Suggested methods — geometry, distortion, depth<br>
Controls — fold count, unfold speed, corner stretch

### Ink Spreads Room

A black ink line runs around an empty room outline on the map screen. Where the ink passes, gray speckles turn into a crisp floor plan with each chamber labeled in neat type.

*designed · screen · transition*<br>
Suggested methods — typography, masking, noise<br>
Controls — ink spread, stroke width, grain size

## Run Map Nodes

Depict a branching route of rooms and encounters, with paths that light up, fork, lock and fade as a run advances.

### Path Ignites

From the chosen node a thin line of light runs forward along the map. At each fork the line splits into two dim paths, and only the one the player picks stays bright.

*designed · screen · sustained*<br>
Suggested methods — lighting, trails, geometry<br>
Controls — branch count, pulse speed, node glow

### Locked Branches Fade

Paths the player can no longer reach drain of color from their far end toward the current node. Their stone icons turn gray and stop pulsing, leaving only the open route glowing.

*designed · screen · transition*<br>
Suggested methods — masking, fields, color<br>
Controls — lock count, fade speed, dim level

### Mist Over the Map

Cloud banks drift across a map of hills and rooms, hiding the nodes ahead. Each clearing opens as the mist parts, showing a small marker sitting on a ridge.

*observed · landscape · sustained*<br>
Suggested methods — volumes, depth, scattering<br>
Controls — cloud density, drift speed, peak height

### Stars Between Nodes

Each node on the route is a small star that drags a thread of light toward the next one. The threads braid into a constellation that rotates slowly and reforms whenever the run changes course.

*imagined · cosmic · loop*<br>
Suggested methods — particles, trails, sprites<br>
Controls — node count, orbit speed, trail length

### Seal Drops on Path

A stone seal drops over a passage on the map and cracks along its edge. Its light flickers out in a clean line, marking that the route behind the player is closed for good.

*designed · screen · once*<br>
Suggested methods — motion, lighting, fracture<br>
Controls — seal height, drop speed, crack count

### Rolling Route Tapestry

A woven map unrolls slowly, its threads glowing in the order the run took them. Old routes stay pale on the cloth while the newest stitches shine along its lower edge.

*observed · object · loop*<br>
Suggested methods — ribbons, motion, texture<br>
Controls — thread count, roll speed, pattern scale

### Node Gravity Well

Each node bends the map grid toward itself like a heavy weight on a stretched sheet. A traveler marker slides down the nearest slope and hangs in the well until the next choice pushes it free.

*imagined · abstract · reactive*<br>
Suggested methods — fields, distortion, trails<br>
Controls — pull strength, well count, drift decay

### Trail Sketch on Vellum

A hand-drawn route appears on old vellum as a fine brown line of ink. The line dries from its start point onward, and each finished node receives a small ringed stamp.

*observed · object · transition*<br>
Suggested methods — particles, trails, masking<br>
Controls — line width, ink pool, fade time

## Upgrade Choice Cards

Show three upgrade offers appear, get weighed, get chosen and seal the chosen boon into the hero's profile.

### Three Offers Rise

Three upgrade panels rise from the bottom of the screen one after another. Each carries a glowing sigil and a short title before settling into a neat row.

*designed · screen · once*<br>
Suggested methods — animation, lighting, masking<br>
Controls — offer count, rise speed, stagger delay

### Hover Lift

A hovering cursor tilts one panel toward the viewer and casts a deeper shadow beneath it. The other two dim slightly and pull back toward the dark background.

*designed · screen · reactive*<br>
Suggested methods — animation, shadows, lighting<br>
Controls — lift height, shadow spread, tilt angle

### Pick Seal

The chosen panel stamps a wax-red seal and sends a ring of sparks outward. The other two panels slide off screen while the picked boon sinks into the hero's outline.

*designed · screen · transition*<br>
Suggested methods — particles, lighting, motion<br>
Controls — seal size, burst count, fade speed

### Cracked Offer

A rejected offer cracks like old glass and its shards hang in the air for a moment. Each shard shows a fragment of the upgrade's icon before drifting into the dark.

*imagined · screen · once*<br>
Suggested methods — fracture, lighting, typography<br>
Controls — crack count, crack speed, glow color

### Rerolled Panel

A panel flips over to show its back, then flips again with a different upgrade on its face. The blurred edge of the old offer ghosts behind the new one for a beat.

*designed · screen · transition*<br>
Suggested methods — animation, motion, masking<br>
Controls — flip speed, blur amount, reroll count

### Lantern Sorting

Three paper lanterns hang in a row, each glowing a different tint. When the hero reaches for one, the others dim their glow and the chosen lantern holds steady.

*observed · scene · sustained*<br>
Suggested methods — lighting, shadows, depth<br>
Controls — lantern count, sort gap, light tint

### Boon Crystals Resonate

Three crystal offers pulse at different rates whenever the hero moves near them. The crystal whose rhythm matches the hero's step lights its inner facets and stays bright.

*imagined · object · reactive*<br>
Suggested methods — fields, sprites, lighting<br>
Controls — hum rate, glow radius, resonance width

### Offer Ledger Page

A record page lists every offer the hero has passed on during this run. Passed entries fade to pale ink while the chosen boon is written in bold at the bottom.

*designed · screen · sustained*<br>
Suggested methods — typography, texture, masking<br>
Controls — ledger lines, ink fade, page curl

## Death and Restart

Show the end of a single life as a readable moment, with a quiet fade, a run summary and a return to the starting room.

### Lantern Gutters

A lantern beside the fallen hero sinks to a small blue point and winks out. The room darkens in a slow fall that leaves only its outline on the stone.

*observed · scene · transition*<br>
Suggested methods — lighting, shadows, fields<br>
Controls — flame height, dim time, smoke curl

### Run Summary Ledger

A summary card lists rooms cleared, gold kept and bosses defeated, one line at a time. The last line receives a stamp that reads run over before the card slides away.

*designed · screen · sustained*<br>
Suggested methods — typography, masking, animation<br>
Controls — line count, tally speed, stamp size

### Ash Scatter Restart

The hero's last stance breaks into gray motes that drift into the dark. The motes gather again at the entrance of the first room and form a new figure ready to go.

*imagined · screen · transition*<br>
Suggested methods — particles, displacement, masking<br>
Controls — ash count, scatter radius, reform time

### Ghost Route Replay

The path of the failed run replays as a faint ghostly line across the map. Each room lights for a moment in the order it was walked before the line sinks beneath the floor.

*imagined · scene · once*<br>
Suggested methods — trails, lighting, fields<br>
Controls — replay speed, ghost opacity, fade length

### Rewind to Doorway

The screen pulls back through the room's door and shrinks to its frame. The door closes with a soft outline, and the first room waits behind it, lit and quiet.

*designed · screen · transition*<br>
Suggested methods — depth, motion, masking<br>
Controls — zoom speed, door width, blur radius

### Pale Flash Restart

A white flash clears the screen in two short pulses before the next run begins. Its afterimage lingers as a faint outline of the starting room's walls.

*designed · screen · once*<br>
Suggested methods — lighting, color, feedback<br>
Controls — flash width, flash count, fade time

### Frost Sheet Breaking

A thin layer of frost covers the hero's frame and cracks in slow spiderweb lines. The pieces lift away from the edges and reveal the clean first room underneath.

*observed · object · transition*<br>
Suggested methods — fracture, texture, lighting<br>
Controls — crack count, sheet thickness, shard drop

### Memory of Losing

The hero's silhouette repeats as a few faint copies that drift back from the place of defeat. Each copy fades a little more slowly, and they gather in a loop before dissolving.

*imagined · body · loop*<br>
Suggested methods — volumes, color, trails<br>
Controls — echo count, ache period, trail fade

## Meta Progression Unlocks

Show permanent unlocks arriving between attempts as new rooms, tools and paths that persist into every later run.

### Hub Shelf Fills

An empty shelf in the hub fills one slot at a time as each unlock is earned. Each new item lights its slot and slides into place with a small click of motion.

*designed · screen · transition*<br>
Suggested methods — animation, lighting, sprites<br>
Controls — shelf count, slot glow, fill speed

### Key Hangs on Wall

A brass key falls onto a bare nail and swings until it stops. Its shadow lands on a plaque etched with the name of the route it unlocks.

*observed · object · once*<br>
Suggested methods — lighting, motion, shadows<br>
Controls — key size, hang angle, glow delay

### Path Opens in Hub

A new corridor slides out from the hub wall, its stone blocks settling one after another. A faint lamp at the far end lights as the path locks into its place.

*designed · scene · transition*<br>
Suggested methods — geometry, lighting, depth<br>
Controls — path width, stone count, reveal delay

### Talent Tree Grows

A branching tree grows as the player earns unlocks, sprouting one limb at each node. Finished branches glow softly while locked branches remain thin and unlit.

*designed · screen · sustained*<br>
Suggested methods — trails, lighting, geometry<br>
Controls — branch count, growth rate, leaf glow

### Mosaic Completion

A mosaic of run results fills in tile by tile as each attempt is recorded. The full image appears only once every tile is placed and the border glows gold.

*designed · screen · reactive*<br>
Suggested methods — particles, color, masking<br>
Controls — tile count, fill speed, border glow

### Inherited Lantern

A lantern lit in one run passes its flame to the next lantern each time a new run begins. The flame changes color at each step, showing how every attempt has carried forward.

*imagined · object · sustained*<br>
Suggested methods — lighting, trails, fields<br>
Controls — lantern count, flame carry, inherit delay

### Ancestral Ink Lines

Faint ink lines from past attempts drift across the hub wall and link into a shared map. Each line brightens as it touches the path it helped unlock before settling back to pale.

*imagined · scene · loop*<br>
Suggested methods — trails, ribbons, color<br>
Controls — line count, ink speed, fade length

### Gate Unlocked by Memory

A sealed gate shimmers as it recalls the rooms the player has cleared. The gate's frame ripples open in steps until the path behind it lies bare and waiting.

*imagined · screen · once*<br>
Suggested methods — distortion, lighting, geometry<br>
Controls — gate count, ripple width, unlock delay

## Dungeon Generation

Make procedural layout visible, from first room placement and corridor growth to hazard seeding and the final check that every room connects.

### Room Seeds Scatter

Points of light scatter across a dark grid and each grows into a rectangular room. The rooms push one another apart until they settle into a loose, non-overlapping layout.

*designed · abstract · once*<br>
Suggested methods — geometry, particles, motion<br>
Controls — seed count, scatter radius, settle time

### Corridor Growth

Thin corridors creep out from room walls like roots seeking open ground. Each time a corridor reaches another room it bends and locks into a clean joint.

*designed · abstract · sustained*<br>
Suggested methods — trails, geometry, fields<br>
Controls — growth rate, turn chance, corridor width

### Vault Crystal Growth

A crystal grows in a stone cavity from a few seed points, adding flat facets in a steady rhythm. Its edges sharpen as the cavity fills until only narrow gaps remain.

*observed · object · sustained*<br>
Suggested methods — growth, texture, lighting<br>
Controls — facet count, growth rate, vein width

### River Carving Stone

Water runs over soft rock and carves channels that branch into quieter side streams. Each channel cuts deeper at the bend where the flow runs fastest.

*observed · landscape · sustained*<br>
Suggested methods — fluids, depth, texture<br>
Controls — river width, cut depth, bank curl

### Hazard Spread Grid

A tile in a grid marks itself as hazardous, and nearby tiles fade to a warning tint. Stepping on a tile sends the warning outward so the player can read the danger in advance.

*designed · abstract · reactive*<br>
Suggested methods — fields, color, animation<br>
Controls — spread rate, trap count, warning tint

### Connectivity Ghost Walk

A ghost walker traces every route in the new dungeon from the entrance. Any room the walker cannot reach flashes red, and the layout regenerates in a quick shuffle.

*imagined · abstract · once*<br>
Suggested methods — trails, lighting, feedback<br>
Controls — path count, check speed, fail flash

### Run Blueprint Opens

A blueprint sheet unfolds across the screen as its walls draw in with thin pen lines. Each room receives a label as the lines finish and the sheet holds still.

*designed · screen · transition*<br>
Suggested methods — geometry, motion, masking<br>
Controls — sheet count, unfold speed, grid density

### Dungeon from Thrown Cubes

Six glowing cubes tumble across a bare table and stop where they land. Each cube grows into a room, and the gaps between them become corridors joining the blocks together.

*imagined · scene · once*<br>
Suggested methods — motion, geometry, particles<br>
Controls — cube count, tumble time, block spacing

## Run Modifiers

Show invented rules that bend a run's light, gravity and tempo, each one visible at the moment the player first notices it.

### Gravity Tilts Rooms

At the start of a run the whole dungeon tilts slowly toward one corner. Loose stones slide across the floor and pile against the low wall until the room reaches its new angle.

*imagined · scene · transition*<br>
Suggested methods — geometry, motion, depth<br>
Controls — tilt angle, slide speed, floor drift

### Colorless Corridor

Every corridor loses its color except for one gem the hero carries. Warm light pulls color back in a small ring around the gem and fades again as the hero moves on.

*imagined · screen · sustained*<br>
Suggested methods — color, masking, lighting<br>
Controls — saturation loss, edge glow, hue anchor

### Echo Doubles Rooms

Each room repeats as a faint second copy shifted a few steps to one side. The copy moves on its own loop, so it sometimes appears to walk through the hero.

*imagined · scene · loop*<br>
Suggested methods — volumes, depth, trails<br>
Controls — echo offset, copy opacity, drift period

### Time Lapse Corridor

Monsters in this run move at a different tempo from the hero. Their slower trails drag behind them like long exposures while the hero stays crisp.

*imagined · scene · sustained*<br>
Suggested methods — time, motion, trails<br>
Controls — tempo ratio, ghost count, fade length

### Dimmer Each Step

Light dims a little with each step the hero takes and a warm pool follows the hero. The pool grows back over a short pause before the darkness creeps in again.

*designed · screen · reactive*<br>
Suggested methods — lighting, fields, masking<br>
Controls — dim rate, radius floor, step recover

### Rain Through Ceilings

Rain falls through the ceiling of every room in this run. Drops splash on the flagstones and leave ripples that bend the reflected light of the nearby torch.

*imagined · scene · loop*<br>
Suggested methods — particles, fluids, lighting<br>
Controls — drop rate, pool width, splash scale

### Sound Shapes Walls

Every footstep sends a ring of colored light through the walls it passes. The ring holds the walls' shape for a moment and reveals hidden doors as it crosses them.

*imagined · scene · reactive*<br>
Suggested methods — fields, distortion, ribbons<br>
Controls — wave speed, wall glow, ring width

### Rooms Breathing Slowly

The walls of this run inhale and exhale on a slow loop. Cracks open a little on each breath and close again so the map shifts with every cycle.

*imagined · scene · loop*<br>
Suggested methods — displacement, texture, motion<br>
Controls — breath period, wall swell, floor tilt

## Shrines and Rest Stops

Depict the quiet rooms of a run, where the hero rests, reflects and steels themselves before the next danger begins.

### Campfire Ring

A campfire in a stone chamber throws warm light outward in a steady ring. Embers drift upward and fade as the ring swells and shrinks with the breath of the flame.

*observed · scene · sustained*<br>
Suggested methods — lighting, shadows, particles<br>
Controls — flame height, ember rate, ring radius

### Shrine Candle Relight

A row of dark shrine candles relights one at a time as the hero steps close. Each flame brightens to a warm halo that merges with its neighbors into a soft glow.

*designed · object · once*<br>
Suggested methods — lighting, color, masking<br>
Controls — candle count, relight delay, halo radius

### Hot Spring Mist

Warm mist rises from a shallow pool in a quiet room. Ripples spread from the center and the mist parts around each one before closing again.

*observed · scene · loop*<br>
Suggested methods — volumes, depth, scattering<br>
Controls — mist density, ripple rate, glow spread

### Gift from the Stone

A bare stone pillar grows a cluster of glowing buds in front of the hero. The buds open into small lamps, and each lamp offers a faint choice of light.

*imagined · object · once*<br>
Suggested methods — growth, lighting, particles<br>
Controls — bloom count, petal glow, offer delay

### Quiet Table Rest

A wooden table holds a lamp and a folded cloth in a quiet room. The lamp slowly warms and the hero's shadow stretches across the cloth before the scene dims.

*designed · scene · sustained*<br>
Suggested methods — shadows, lighting, texture<br>
Controls — table width, cloth fold, lamp tint

### Mirror of Choices

A tall mirror in the rest room shows a faint copy of each choice the hero made. Touching the glass sends ripples through the copies, which fade as they reach the frame.

*imagined · object · reactive*<br>
Suggested methods — reflection, distortion, trails<br>
Controls — mirror width, ripple speed, echo count

### Bells Beneath the Floor

Stepping on a floor plate rings a buried bell in a visible ring of light. The ring rises through the room and lingers at the ceiling before it fades out.

*imagined · scene · reactive*<br>
Suggested methods — fields, ribbons, lighting<br>
Controls — bell count, tone radius, ribbon length

### Doorway Lantern Watch

A soft lantern glows at the threshold as the hero prepares to leave the room. The rest room fades from its edges while the next doorway brightens in front of the hero.

*designed · screen · transition*<br>
Suggested methods — lighting, masking, motion<br>
Controls — lantern width, watch time, door fade
