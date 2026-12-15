[All domains](../README.md) · [Source data](../domains/survival-horror.json) · [Contribution guide](../../CONTRIBUTING.md)

# Survival Horror Games

Low-light corridors, fixed camera cuts, cramped inventory grids and warning audio, each turned into effects that show fear, scarcity and pursuit.

64 concept briefs. Each suggests a visual event, rendering methods and adjustable controls.

- [Flashlight Failing](#flashlight-failing)
- [Fixed Camera Cuts](#fixed-camera-cuts)
- [Safe Room Glow](#safe-room-glow)
- [Door Passages](#door-passages)
- [Limited Inventory Grids](#limited-inventory-grids)
- [Radio Static Warnings](#radio-static-warnings)
- [Sanity Slips](#sanity-slips)
- [Chase Pulses](#chase-pulses)

## Flashlight Failing

Show a flashlight beam stutter, dim and recover as its battery drains and darkness presses in from the edges.

### Stuttering Beam

When the battery sags, the beam jitters in short bursts and shrinks to a bright coin on the wall. Each stutter leaves a brief dark gap before the light catches again.

*observed · object · reactive*<br>
Suggested methods — lighting, noise, shadows<br>
Controls — battery level, flicker rate

### Hand Tremor Light

A tired hand holds the lamp at a shaking angle, so the pool of light wanders across the corridor floor. Doorframe shadows slide back and forth in step with each tremor.

*observed · body · sustained*<br>
Suggested methods — lighting, motion, shadows<br>
Controls — grip tension, sway amount

### Dying Cell Glow

Inside a nearly empty battery, a chemical glow warms the casing while the lens loses its white core. The beam turns from white to amber in a slow, uneven fade.

*inferred · object · sustained*<br>
Suggested methods — color, lighting, depth<br>
Controls — warmth drop, core loss

### Charge Bar Warning

A small charge bar in the corner blinks red as the picture narrows to a lit wedge around the beam. The wedge closes in from both sides until a single thin line of light remains.

*designed · screen · transition*<br>
Suggested methods — typography, lighting, masking<br>
Controls — charge readout, fade width

### Motes Pulsing in the Cone

Dust in the flashlight cone pulses bright and dim with each stutter, outlining the beam as it sputters down a basement stairwell. Between pulses the motes vanish into black.

*observed · scene · loop*<br>
Suggested methods — volumes, scattering, noise<br>
Controls — dust density, flicker period

### The Sunset Battery

A flashlight drains into a miniature sunset, and the beam blooms into a horizon over the hallway floor. Dusk climbs the walls until the room settles into a night of its own.

*imagined · landscape · transition*<br>
Suggested methods — color, depth, lighting<br>
Controls — sunset length, horizon height

### Light Drawn From Walls

Each stutter of the flashlight pulls warm color off nearby walls like a receding tide. The drained plaster stays grey until the beam steadies, then the patches slowly refill.

*imagined · scene · reactive*<br>
Suggested methods — lighting, fields, feedback<br>
Controls — draw radius, refill time

### Lens Flicker Edge

The outer frame of the picture chatters a half-beat behind the beam, as if a loose lens hood were rattling. Each flicker shows a thin dark arc along the screen edges.

*designed · screen · loop*<br>
Suggested methods — post, lighting, masking<br>
Controls — edge width, flicker lag

## Fixed Camera Cuts

Frame rooms from set camera positions, then cut between angles so each change of view tightens the threat.

### Corner Camera Cut

A fixed camera hangs high in a corner of a room. The picture cuts to a tighter angle beside the doorway, where a figure stands half-lit by the hallway.

*designed · scene · transition*<br>
Suggested methods — camera, depth, shadows<br>
Controls — cut angle, hold time

### Tilted Stairwell Frame

The view snaps to a low fixed angle that tilts the staircase into a steep diagonal. The lower steps fill the frame while the top landing shrinks into the distance.

*designed · scene · once*<br>
Suggested methods — camera, geometry, depth<br>
Controls — tilt angle, stair count

### Sightline Blocked

Walking into a fixed camera's sight line cuts the view to an angle where a bookshelf sits between lens and room. Only a slice of the room shows through the gaps between the books.

*designed · scene · reactive*<br>
Suggested methods — camera, shadows, masking<br>
Controls — sight line width, occluder count

### Painted Still Frame

The painted background holds steady while only the character moves inside a small patch of frame. Film grain and a faint vignette darken the room's corners around the still image.

*designed · screen · sustained*<br>
Suggested methods — texture, depth, color<br>
Controls — still grain, vignette depth

### Overhead Drop to Street

An overhead camera drops past a rooftop and cuts to the street below. Each wider angle reveals more of the fog-bound town until the grid of lamps fills the frame.

*designed · landscape · transition*<br>
Suggested methods — camera, depth, lighting<br>
Controls — overhead height, cut speed

### Vent Grille View

The picture shrinks into the grille of an air vent and looks out through its bars while the room turns. Each bar becomes a black stripe until the view slides into an unseen corridor.

*imagined · micro · transition*<br>
Suggested methods — camera, masking, depth<br>
Controls — grille spacing, zoom speed

### Mirror Camera Second Angle

A cut shows the room from a fixed angle, then a dark window reflects the same room from a second camera hanging in midair. The two views drift apart until the reflected one arrives first.

*imagined · scene · once*<br>
Suggested methods — reflection, camera, depth<br>
Controls — mirror angle, offset drift

### Relay of Stacked Feeds

Several fixed camera feeds appear as stacked panels, each lagging a fraction of a second behind the room. When the lag reaches zero, the panels merge into one view with no visible cut.

*imagined · abstract · sustained*<br>
Suggested methods — camera, feedback, compositing<br>
Controls — relay count, lag time

## Safe Room Glow

Show the warm refuge where the player saves, with lamp light, a soft music loop and quiet glow that marks each pause.

### Desk Lamp Halo

A green-shaded desk lamp throws a warm halo over a typewriter while the rest of the room stays dim. Dust in the halo drifts slowly upward as the room's music loops.

*observed · object · sustained*<br>
Suggested methods — lighting, volumes, color<br>
Controls — lamp warmth, halo radius

### Typewriter Strike Pulse

A typewriter key strikes the paper and leaves a bright pulse under each letter. The glow fades letter by letter until the sheet lies flat and pale again.

*observed · object · once*<br>
Suggested methods — lighting, animation, particles<br>
Controls — key speed, glow decay

### Drum Ripple on Glass

A rotating music drum sends faint ripples of light across a glass tabletop each time a tooth plucks a note. The ripples cross and fade at the table edge before the next loop begins.

*observed · object · loop*<br>
Suggested methods — ribbons, lighting, fields<br>
Controls — comb spacing, ripple speed

### Safe Dial Glow

A rotating dial on an old safe lights each number in turn with a soft green glow. When the final digit clicks, the whole lock flushes amber and the door unlatches with a warm light.

*designed · object · transition*<br>
Suggested methods — meshes, lighting, animation<br>
Controls — dial speed, glow hold

### Refuge Rug Glow

Lamplight pools on a worn rug and spreads to the bed frame. Beyond the pool the corridor stays a cold grey, marking the edge of the room like a shoreline.

*observed · scene · sustained*<br>
Suggested methods — fields, color, depth<br>
Controls — pool radius, warmth fall

### Calm Tint Breath

The screen's warm tint brightens and dims in time with the calm music, rising on each beat. When the player turns toward the door, the tint thins to a single cool line.

*designed · screen · loop*<br>
Suggested methods — post, audio, color<br>
Controls — breath period, tint depth

### Afterglow Lanterns

Each save leaves a fading afterimage of the lamp on the walls. The afterimages stack like soft lanterns and drift out through the doorway over several minutes.

*imagined · scene · loop*<br>
Suggested methods — feedback, lighting, trails<br>
Controls — recall length, glow decay

### The Room as a Lung

The walls of a safe room swell and sink on a slow breath, each swell spreading an amber tint across the plaster. As the breath slows, the tint rolls back toward the lamp.

*imagined · scene · loop*<br>
Suggested methods — fields, distortion, color<br>
Controls — breath period, warm depth

## Door Passages

Shape the slow opening of doors, the hush between rooms and the moment a doorway becomes a threshold.

### Door Crack Light

A heavy door creaks open a finger's width and a thin blade of hallway light slips across the floorboards. The blade widens with the hinge until the room's shadows are pushed back to the wall.

*observed · scene · transition*<br>
Suggested methods — lighting, volumes, shadows<br>
Controls — crack width, light spill

### Wipe in Vertical Panels

The picture slides away in vertical panels, like heavy doors swinging one after another across the frame. Each panel reveals a slice of the next room until the whole view is clear.

*designed · screen · transition*<br>
Suggested methods — masking, compositing, motion<br>
Controls — panel count, wipe speed

### Locked Door Rattle

A locked door shakes in its frame and the bolt jumps in the strike plate. Each shake knocks a little dust off the lintel, and the dust catches the flashlight beam before it falls.

*observed · object · reactive*<br>
Suggested methods — displacement, animation, lighting<br>
Controls — rattle force, bolt count

### Corridor Stretched by Doors

A corridor lined with doors bends slowly and stretches as each one opens, so the far end recedes with every swing. The rooms beyond all show the same unlit wall.

*imagined · scene · sustained*<br>
Suggested methods — geometry, depth, distortion<br>
Controls — door count, corridor bend

### Doorway Time Lag

When a door opens, the room beyond shows how it looked a few seconds earlier, before light entered. The delayed image catches up at the threshold and overlaps the live room.

*imagined · scene · reactive*<br>
Suggested methods — time, feedback, lighting<br>
Controls — lag length, echo speed

### Hinge Shadow Sweep

A door swings through the arc of its own shadow on the far wall. The shadow leads the door's edge and sweeps a dark band across the plaster, while the lit gap follows behind it.

*observed · object · transition*<br>
Suggested methods — shadows, lighting, motion<br>
Controls — sweep angle, hinge height

### Folding Door Seam

A doorway folds shut like paper, creasing along its frame until the room beyond becomes a thin dark seam. The seam closes, leaving plain plaster where the door stood.

*designed · object · transition*<br>
Suggested methods — geometry, fields, texture<br>
Controls — fold angle, crease count

### Night Beyond the Doorway

A door opens onto the same hallway, but the windows show a different night with the moon setting the wrong way. The scene slides into that night one frame at a time while the doorway dims.

*imagined · landscape · transition*<br>
Suggested methods — depth, color, time<br>
Controls — night shift, horizon height

## Limited Inventory Grids

Show a small grid of scarce items, where each slot counts and every stored round shows its wear and weight.

### Ammo Slot Count

A grid of small boxes shows each stored round as a brass dot, and empty slots remain as dark outlines. A slot flashes amber when its last round is about to be used.

*designed · screen · sustained*<br>
Suggested methods — typography, geometry, color<br>
Controls — slot count, low warning

### Last Cartridge Glint

A single brass cartridge rolls out of a cracked box and catches the light on its rim. It spins to a stop in a floor groove, flashing once before going dark.

*observed · object · once*<br>
Suggested methods — lighting, reflection, motion<br>
Controls — spin speed, glint width

### Slot Drop Forward

A stored item slides out of its square and falls into the scene, leaving an empty outline that dims slowly. The item lands on the floor and lies there, lit by the flashlight's cone.

*designed · screen · transition*<br>
Suggested methods — motion, masking, displacement<br>
Controls — slot height, drop speed

### Overstuffed Pack Bulge

A backpack stuffed with items bulges outward and its straps creak as each new item presses into the lining. The inner grid tilts as the bulge grows, and a bright seam splits along the pocket.

*imagined · object · reactive*<br>
Suggested methods — meshes, displacement, geometry<br>
Controls — item count, bulge amount

### Weight Cells Sag

Each stored unit lights a cell in a grid whose brightness shows its weight. As the cells fill, the whole grid sags toward its heaviest corner and pale warnings climb the empty border.

*imagined · abstract · sustained*<br>
Suggested methods — data, color, depth<br>
Controls — weight scale, cell fade

### Wear on Every Round

A close view shows a brass round dulling over time, with fine scratches and dark tarnish creeping across its rim. The tarnish spreads faster at the tip where it has rubbed against other rounds.

*observed · micro · sustained*<br>
Suggested methods — texture, color, depth<br>
Controls — wear depth, tarnish rate

### Ghost Count Overlay

After each shot, the number in the ammo box repeats as a faint ghost that trails behind the live count. The ghost climbs back toward the old total before fading, as if the grid remembers a fuller clip.

*imagined · screen · reactive*<br>
Suggested methods — typography, trails, feedback<br>
Controls — ghost delay, overlay fade

### Rounds Floating in Grid

Stored rounds float in a huge open grid above a flooded basement, each bobbing on its own slow rhythm. When one drifts out of line, the whole grid turns until it settles back into place.

*imagined · landscape · loop*<br>
Suggested methods — instancing, motion, depth<br>
Controls — slot spacing, bob period

## Radio Static Warnings

Show a handheld radio hissing louder as danger nears, its noise breaking up walls, floors and the picture itself.

### Hiss Rising Near Walls

A handheld radio hisses louder as the player nears a wall, and the grain thickens across the picture. The specks gather into a dark band behind the plaster where the threat waits.

*observed · scene · reactive*<br>
Suggested methods — noise, fields, audio<br>
Controls — hiss gain, wall proximity

### Needle Sweep Bars

A signal needle sweeps back and forth, and each peak lights a bar of static across the lower corner. The bars stack higher as the sweep quickens, then fall flat as it leaves the peak.

*designed · screen · loop*<br>
Suggested methods — noise, typography, motion<br>
Controls — sweep speed, peak height

### Static Ripple on Floor

Static spreads across the floor like interference rings, distorting the wood grain under each step. The ripple fades when the player steps back and the boards settle.

*observed · scene · reactive*<br>
Suggested methods — distortion, noise, fields<br>
Controls — ripple spacing, static reach

### Flake Cloud Toward Doorway

Distant static drifts as a cloud of white flakes that thickens toward a dark doorway. The flakes are brightest where the unseen thing stands and thin out wherever the player walks away.

*imagined · scene · sustained*<br>
Suggested methods — fields, noise, volumes<br>
Controls — snow density, fog depth

### Signal Through Walls

Each wall between the player and a threat bends the static into a pale curve that shows through the plaster. More walls stack these curves like broken waves until the signal blurs into one hiss.

*inferred · scene · reactive*<br>
Suggested methods — noise, refraction, depth<br>
Controls — signal strength, wall count

### Dial Tuning Sweep

A hand turns a radio dial and the camera tilts toward the sound as static sweeps across the frame. The sweep finds one clear whistle that holds the screen steady for a heartbeat.

*designed · body · once*<br>
Suggested methods — motion, noise, camera<br>
Controls — dial speed, hand tremor

### Crackle Edge Clearing

Each burst of crackle flashes a band of static around the picture edges and leaves a clear circle at the center. The clear circle shrinks as the static gets nearer the middle of the frame.

*designed · screen · reactive*<br>
Suggested methods — noise, post, masking<br>
Controls — pulse length, static edge

### Wind-Blown Static Flakes

Static flakes drift across a foggy field like snow blown by a wind that carries the radio's hiss. The flakes gather into a dense knot where the signal is strongest and scatter as the knot passes.

*imagined · landscape · loop*<br>
Suggested methods — particles, fluids, noise<br>
Controls — gust speed, flake density

## Sanity Slips

Show a mind losing its grip, with color drained, space doubled and familiar rooms repeating in broken fragments.

### Color Drain Rim

The corridor loses color from its edges inward, leaving grey walls framed in a dim red rim. The drain stops at the center, where a single lamp keeps its warm tint.

*designed · scene · sustained*<br>
Suggested methods — color, post, depth<br>
Controls — drain rate, edge darkness

### Doubled Vision Offset

The player's view doubles into a faint offset copy of the room that blinks in and out on a slow cycle. The copies separate when the player turns and drift back together when they stop.

*inferred · body · loop*<br>
Suggested methods — displacement, compositing, depth<br>
Controls — ghost offset, blink period

### Wallpaper Crawl

The wallpaper pattern slides along the wall when the player looks away and stops when they look back. Each stop leaves a slightly different pattern, as if the room is rearranging itself.

*imagined · scene · reactive*<br>
Suggested methods — texture, displacement, motion<br>
Controls — crawl speed, pattern scale

### Ticking Vignette

A dark vignette tightens and loosens around the center of the screen on each tick. At its tightest, the frame narrows to a pale slit that shows only the thing the player is most afraid to look at.

*designed · screen · loop*<br>
Suggested methods — post, color, audio<br>
Controls — vignette tightness, tick rate

### Starfield in the Ceiling

When sanity dips, the hallway ceiling opens into a field of stars that drifts past at walking speed. Each star is a tiny copy of the lamp, and they wheel back into the plaster once calm returns.

*imagined · cosmic · loop*<br>
Suggested methods — instancing, depth, motion<br>
Controls — star count, drift speed

### Unsteady Horizon

When sanity drops, the floor tilts gently and the horizon slides to one side of the frame. The tilt eases back to level only after the player has stood still for several breaths.

*designed · scene · reactive*<br>
Suggested methods — geometry, motion, camera<br>
Controls — tilt angle, recovery speed

### Mind Shards

The picture splits into square shards, each showing a scrap of text or a glimpse of a room that is not the one on screen. The shards drift back into a single frame as focus returns.

*imagined · abstract · once*<br>
Suggested methods — fracture, particles, typography<br>
Controls — shard count, drift speed

### Typed Note Smear

A typed note pinned to a wall blurs and jitters as if whispered, its letters folding into unreadable smears. Each smear clears briefly when the player stands still near it.

*designed · object · sustained*<br>
Suggested methods — typography, noise, distortion<br>
Controls — blur radius, whisper rate

## Chase Pulses

Show a pursuing threat through screen pulses, heartbeats of red light and surges that measure how close it is.

### Red Edge Heartbeat

A red border swells in from the screen edges on each heartbeat and lights the frame's corners as the chase closes in. The border holds at full width for a moment, then retreats in two short beats.

*designed · screen · loop*<br>
Suggested methods — post, color, depth<br>
Controls — pulse rate, edge width

### Footfall Camera Shake

Each heavy footstep of an unseen pursuer shakes the camera and ripples the grain across the picture. The ripple spreads outward from the bottom edge and fades before the next stride lands.

*observed · scene · reactive*<br>
Suggested methods — displacement, camera, noise<br>
Controls — stride rate, shake amount

### Dust Shiver on Stairs

Each pounding step on the staircase sends a shiver through the rails, lifting dust into the flashlight beam. The dust falls back in slow spirals and settles before the next step lands.

*observed · scene · reactive*<br>
Suggested methods — particles, displacement, lighting<br>
Controls — stair count, dust density

### Hallway Motion Streaks

Long streaks of motion blur pour along the hallway boards toward the player as the chase quickens, bending around the dark corners. The streaks thin out abruptly when the player reaches a door.

*designed · scene · sustained*<br>
Suggested methods — motion, trails, fields<br>
Controls — line density, speed bias

### Beat Shockwave Lamp

Each chase heartbeat sends a ring of distortion out from the lamp, bending floor and wall textures as it crosses the room. Where rings overlap, the walls warp into a brief pattern that matches the pursuer's stride.

*imagined · scene · loop*<br>
Suggested methods — fields, lighting, distortion<br>
Controls — ripple count, beat speed

### Tunnel That Breathes

Corridor walls pulse in a slow tunnel that narrows as the threat draws near and widens as it falls back. The walls breathe with the distance, and the far end shows as a thin strip of light.

*imagined · scene · sustained*<br>
Suggested methods — depth, motion, fields<br>
Controls — tunnel length, pulse speed

### Chase Replayed in Reverse

After a near miss, the chase replays backward in a pulse of color, and the pursuer retreats to a far door. The replay ends with the pursuer stepping through the doorway and freezing there.

*imagined · scene · transition*<br>
Suggested methods — time, feedback, motion<br>
Controls — rewind length, reverse speed

### Puddle Chase Rings

Each footstep of the pursuer sends rings across shallow puddles in a rain-soaked yard, breaking the reflected lamp into wobbling pieces. The rings meet and cancel in the middle of each puddle before the next step.

*observed · landscape · reactive*<br>
Suggested methods — reflection, displacement, fields<br>
Controls — ring spacing, puddle count
