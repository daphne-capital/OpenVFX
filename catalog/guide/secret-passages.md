[All domains](../README.md) · [Source data](../domains/secret-passages.json) · [Contribution guide](../../CONTRIBUTING.md)

# Secret Passages and Hidden Rooms

Walls, floors and bookcases swing, slide or unfold to reveal spaces that were hidden a moment ago, with dust and light marking each seal that breaks.

64 concept briefs. Each suggests a visual event, rendering methods and adjustable controls.

- [Hinged Bookcases](#hinged-bookcases)
- [Levers and Chains](#levers-and-chains)
- [Sliding Walls](#sliding-walls)
- [Unfolding Stairs](#unfolding-stairs)
- [Dust and Broken Seals](#dust-and-broken-seals)
- [Floors That Lie](#floors-that-lie)
- [Hidden Chambers](#hidden-chambers)
- [Trick Passages](#trick-passages)

## Hinged Bookcases

Show doors disguised as shelves that swing on hidden pivots to open dark passages behind the books.

### Pivot Shelf

A tall bookcase pivots on a hidden hinge as a thin dark gap opens along one edge. Dust drops from the top shelf and a cool draft spills across the carpet.

*observed · object · once*<br>
Suggested methods — animation, shadows, displacement<br>
Controls — swing angle, pivot height

### Spine Latch

Pulling a faded spine forward releases a brass catch hidden deep inside the shelf. A warm line of lamplight widens beneath the books as the door drifts open.

*designed · object · reactive*<br>
Suggested methods — sprites, animation, lighting<br>
Controls — latch depth, glow speed

### Revolving Stack

A whole wall of shelves rotates like a revolving door and carries the bookcase on one side into the room. Shadows slide across the floor as the stack completes its half turn.

*observed · scene · once*<br>
Suggested methods — animation, depth, shadows<br>
Controls — stack height, turn speed

### Ladder Track

A rolling ladder runs along a curved rail that bends the bookcase outward into a doorway. Light from the new opening fans across the shelves as the gap grows wider.

*designed · object · transition*<br>
Suggested methods — motion, geometry, lighting<br>
Controls — track length, glide speed

### Double-Sided Stack

Books on both faces of a swinging bookcase reflect in a mirrored panel as it turns. Each half turn shows a different room behind the stack before the shelves settle again.

*observed · scene · loop*<br>
Suggested methods — reflection, depth, compositing<br>
Controls — stack width, flip rate

### Index of Hidden Doors

Each book title glows when touched and the whole shelf rearranges into a map of hidden doors. Pages flip toward the chosen spine and a door opens where the lettering gathers.

*designed · scene · reactive*<br>
Suggested methods — data, typography, lighting<br>
Controls — index reach, page glow

### Shelf That Reads the Room

When a visitor stops before the shelves, the spines rearrange into a silhouette that matches their outline. The bookcase swings open only at the height where that silhouette stands.

*designed · scene · reactive*<br>
Suggested methods — data, fields, motion<br>
Controls — sensing radius, book count

### Breathing Library

The bookshelves rise and fall slowly like a chest, letting a passage appear each time the wall exhales. Between breaths the books press flat against each other and the gap closes.

*imagined · scene · loop*<br>
Suggested methods — displacement, fields, texture<br>
Controls — breath rate, wall sway

## Levers and Chains

Trace the pull, chain and gear train that carries a motion from a handle to a hidden wall.

### Torch Lever

A wall torch is pulled down like a lever and the sconce tilts back into the stone. A low grinding climbs through the floor as a panel at the far end begins to rise.

*observed · object · once*<br>
Suggested methods — motion, geometry, shadows<br>
Controls — lever arc, pull force

### Chain Through the Ceiling

Iron links run out of a slot in the ceiling as a torch is pulled. The chain drops taut and its last link vanishes behind a sliding panel in a long diagonal drop.

*observed · scene · once*<br>
Suggested methods — motion, shadows, texture<br>
Controls — chain length, link count

### Gear Train Reveal

Brass gears behind a wall turn in a chain reaction, each tooth driving the next. The last gear pushes a stone block aside and uncovers an alcove full of old dust.

*observed · object · transition*<br>
Suggested methods — geometry, motion, depth<br>
Controls — gear count, mesh speed

### Counterweight Shaft

A heavy weight falls down a shaft behind the wall and its cable hauls a stone panel upward. The panel rises slowly and casts a moving bar of light down the corridor floor.

*designed · scene · sustained*<br>
Suggested methods — motion, depth, shadows<br>
Controls — weight mass, drop speed

### Rope Through the Pulley

A rope loops over a wooden pulley inside the wall and tugs a hidden door in regular pulses. Each pass leaves a faint line of dust hanging in the gap until it drifts away.

*observed · scene · loop*<br>
Suggested methods — motion, trails, depth<br>
Controls — rope tension, pulley radius

### Lever Echo

A pull on one lever travels through the house and returns as a delayed set of clicks from far away. Each echo moves a panel in a different room before the last one comes home.

*imagined · scene · once*<br>
Suggested methods — time, audio, feedback<br>
Controls — echo delay, return speed

### Ink Lever

A lever is pulled and ink-black threads unspool from its handle and stretch across the room. The threads draw a hidden door shut, then slowly retrace their path back into the handle.

*designed · object · sustained*<br>
Suggested methods — ribbons, trails, time<br>
Controls — ink length, draw speed

### Door Made of Pulls

Dozens of tiny brass handles grow out of a plain wall as hands approach them. Each handle that is pulled slides one stone brick back until a complete doorway stands open.

*designed · scene · reactive*<br>
Suggested methods — instancing, motion, lighting<br>
Controls — pull count, handle spacing

## Sliding Walls

Show panels that slide, stack and lock as the floor plan rearranges itself around a new room.

### Panel Slide

A stone panel slides sideways in a shallow groove and stops with a short grinding edge. Dim light escapes through the seam and outlines the grit that drops from its top.

*observed · object · once*<br>
Suggested methods — motion, shadows, depth<br>
Controls — slide distance, slide speed

### Stacked Panels

Three wall panels slide one behind another, each leaving a narrow shadow gap before it stops. The stack retracts until the corridor reads as one clean line again.

*observed · scene · transition*<br>
Suggested methods — motion, depth, fracture<br>
Controls — panel count, stack depth

### Lock Pins

Wooden pins drop into holes along the panel edge as it slides into place. Each pin lights a small amber mark as it seats until the whole edge glows evenly in the dark.

*designed · object · once*<br>
Suggested methods — geometry, animation, lighting<br>
Controls — pin count, lock speed

### Floor Plan Shift

A house of rooms slides sideways like tiles in a puzzle, each wall carrying its furniture along. The doors line up in a new sequence that no one could have predicted from the old layout.

*designed · scene · transition*<br>
Suggested methods — geometry, depth, masking<br>
Controls — room count, shift speed

### Moving Corridor

A hallway glides past like a moving walkway while its walls keep their painted stripes. The stripes stay still at the far end where the panels finally stop and lock.

*designed · scene · sustained*<br>
Suggested methods — motion, depth, texture<br>
Controls — corridor length, belt speed

### Walls That Fold Like Paper

A tall wall folds into a zigzag of panels like a paper screen and lays itself flat on the floor. The folded panels cast striped shadows that pass slowly across a hidden doorway.

*designed · scene · transition*<br>
Suggested methods — geometry, motion, shadows<br>
Controls — fold count, fold angle

### Sliding Ceiling

When someone steps beneath a low beam, the ceiling slides upward and reveals a dark gallery above. Light spills from the new gap and the beam drifts back down behind the visitor.

*designed · scene · reactive*<br>
Suggested methods — depth, motion, lighting<br>
Controls — ceiling height, slide delay

### Wall That Remembers

A wall slides to the place it held a minute earlier and then slides back again. Each pass leaves a faint ghost of the panel in its old position that fades slowly over time.

*designed · scene · loop*<br>
Suggested methods — time, feedback, motion<br>
Controls — memory length, loop period

## Unfolding Stairs

Reveal staircases that rise, turn and fold out of solid surfaces.

### Stair from the Floor

Steps unfold upward from a flat floor one after another, each tread snapping level with a soft clack. A dark shadow pours down into the opening as the last step locks into place.

*observed · object · once*<br>
Suggested methods — geometry, motion, shadows<br>
Controls — step count, rise speed

### Staircase in the Wall

A flight of stairs slides out of a wall like a drawer and leaves a sharp outline in the plaster. Lamplight runs down each tread until the lowest step catches the glow last.

*observed · scene · once*<br>
Suggested methods — depth, geometry, lighting<br>
Controls — stair width, emerge speed

### Spiral Stair Uncoils

A tight spiral staircase uncoils from a central post, each turn sliding out and folding back. The coil pulses in a slow rhythm, opening and closing the view down to the floor below.

*designed · object · loop*<br>
Suggested methods — motion, geometry, ribbons<br>
Controls — spiral turns, unwind speed

### Steps That Turn Over

A flight of stairs flips over on its edge and its treads turn to form a ramp down the wall. The shadow of each tread slides across the landing as it passes overhead.

*designed · scene · transition*<br>
Suggested methods — motion, depth, lighting<br>
Controls — tread spacing, turn angle

### Hidden Flight Below

Dusty air hangs above a descending flight of hidden stairs as a cellar door creaks open. Faint light falls down the top few steps while the lower ones dissolve into shadow.

*observed · scene · sustained*<br>
Suggested methods — volumes, lighting, depth<br>
Controls — flight depth, fog density

### Stair Built of Sound

Each step sounds a note as a foot touches it, and a stair made of sound rises to meet the climber. The notes fade behind the climber, leaving the next step solid enough to bear weight.

*imagined · scene · reactive*<br>
Suggested methods — audio, geometry, sprites<br>
Controls — tone pitch, step length

### Stairs Climbing Sideways

A staircase slowly leans to one side and keeps climbing, so the landing turns into a wall. A climber walks along the flat face of the stairs as if it were an ordinary floor.

*imagined · scene · loop*<br>
Suggested methods — geometry, motion, depth<br>
Controls — tilt angle, climb rate

### Ladder That Is Also a Stair

A rope ladder folds itself into a short stair as it is climbed and rolls back into a dangling ladder. Each rung hangs in midair where a step should be and holds its place as weight passes.

*designed · scene · transition*<br>
Suggested methods — geometry, instancing, fields<br>
Controls — rung count, fold angle

## Dust and Broken Seals

Stir dust and grit as old seals crack and stale air rushes out of a long-sealed room.

### Hidden Seal Breaks

A plaster seal along the door frame cracks in a thin zigzag. A fine gray cloud bursts out of the gap and hangs in the light from the hallway behind it.

*observed · object · once*<br>
Suggested methods — fracture, particles, lighting<br>
Controls — crack count, dust puff

### Stale Air Rush

When the wall opens, a long plume of stale air leaves the room in one slow push. Grains of dust streak through the doorway and spread into a faint haze along the corridor.

*observed · scene · transition*<br>
Suggested methods — volumes, particles, depth<br>
Controls — gap width, rush speed

### Dust Ribbon

A thread of dust rises from the edge of a broken seal and winds slowly around a rafter. Specks drift in and out of the light as the thread stretches and thins out.

*observed · object · sustained*<br>
Suggested methods — ribbons, particles, motion<br>
Controls — ribbon length, stir speed

### Dust Wake

A hand sweeps across a shelf and a wave of dust lifts and rolls ahead of its fingers. The swirling dust settles into long pale lines wherever the palm has passed.

*observed · scene · reactive*<br>
Suggested methods — fluids, particles, trails<br>
Controls — wake width, settle time

### Hairline Seal Lines

Thin pale lines spread across an old wax seal, branching at each joint. Every few seconds one branch lengthens, releases a puff of grit and then holds still again.

*observed · object · loop*<br>
Suggested methods — decals, fracture, time<br>
Controls — crack spacing, crack speed

### Sealed Breath

A closed jar exhales a long sigh of dust as its lid lifts, and the dust briefly keeps the outline of the jar. The outline thins into a soft gray arch above the table.

*designed · object · once*<br>
Suggested methods — volumes, particles, animation<br>
Controls — breath volume, sigh length

### Dust Map

Undisturbed dust on the floor draws a map of rooms that were sealed long ago. Each footstep disturbs a fresh patch of grit and uncovers a room the dust had been hiding.

*inferred · scene · reactive*<br>
Suggested methods — particles, time, data<br>
Controls — layer thickness, erase rate

### Grit That Sees the Seal

A thin cloud of grit gathers along any seam where a seal is about to break. Its specks flicker in a slow pulse and settle back into the crack once the seam holds.

*inferred · micro · loop*<br>
Suggested methods — sdf, particles, feedback<br>
Controls — grit density, seal radius

## Floors That Lie

Show a floor that looks solid but gives way, tilts or lifts to expose a void beneath.

### Floorboard Hinge

One floorboard tips up at its end like a seesaw and exposes a narrow black slot. Light from the room falls into the gap and flattens across the bare joists below.

*observed · object · once*<br>
Suggested methods — geometry, motion, shadows<br>
Controls — board width, tilt angle

### Tile Trapdoor

A single tile sinks under the weight of a foot and the surface ripples around its edges. The tile swings open to reveal a dark space with cold air rising through the crack.

*observed · object · reactive*<br>
Suggested methods — geometry, lighting, motion<br>
Controls — tile size, hinge speed

### Sinking Carpet

A thick carpet dips in a slow bowl as a heavy chest settles onto a hidden floor. Its woven pattern bunches at the edge of the dip and smooths out on the far side.

*observed · scene · sustained*<br>
Suggested methods — displacement, fields, texture<br>
Controls — sink depth, fabric wave

### Floor That Lifts

A flat floor rises along one edge like a sheet lifted from a table. The shadow beneath the raised edge widens until a dark stair shows through the gap.

*designed · scene · transition*<br>
Suggested methods — displacement, depth, shadows<br>
Controls — lift height, edge sharpness

### Glass Floor Over Cellar

A pane of glass in the floor clears from opaque to transparent as a viewer stands on it. Cellar lamps glow up through the glass and their light bends through the ripples in the pane.

*designed · scene · sustained*<br>
Suggested methods — refraction, depth, lighting<br>
Controls — glass clarity, cellar glow

### Void Under the Rug

A rug slides aside to reveal a floor that is a painting of a deeper room. Each step the viewer takes brings the painted room closer until it becomes the room they stand in.

*imagined · scene · once*<br>
Suggested methods — depth, texture, motion<br>
Controls — rug edge, drop depth

### Floor Made of Still Water

A wooden floor softens into a still pool that holds the hidden room beneath it. Each step sends rings across the pool that show the furniture below at a new angle.

*imagined · scene · loop*<br>
Suggested methods — fluids, reflection, displacement<br>
Controls — surface tension, ring spacing

### Stepping Stones of Night

Each bright tile a visitor steps on casts a shadow shaped like a missing floor. Stones stay solid only while the light above them stays strong, so the path behind fades out.

*designed · scene · reactive*<br>
Suggested methods — shadows, lighting, fields<br>
Controls — stone count, fade delay

## Hidden Chambers

Imagine enclosed spaces that exist only in the viewer's mind, revealed by light, sound or a changed angle.

### Room Behind the Mirror

A wall mirror tilts forward to show a room that its reflection never contained. The reflected room grows until the viewer can step through the glass into it.

*designed · scene · transition*<br>
Suggested methods — reflection, depth, refraction<br>
Controls — glass tilt, room depth

### Corridor in the Painting

A landscape painting on a wall becomes a corridor leading into the picture. Paint layers peel back as the viewer walks, and each layer reveals a lit room set in a different season.

*designed · scene · sustained*<br>
Suggested methods — depth, texture, compositing<br>
Controls — canvas width, corridor length

### Vanishing Cabinet

A cabinet fades into the wall from its edges inward until only a faint outline remains. The outline lingers briefly and then a door shape is cut into the plaster beside it.

*designed · object · once*<br>
Suggested methods — masking, depth, motion<br>
Controls — cabinet width, fade speed

### Echo Chamber

A clap sends a ring of light across a bare wall and the returning sound reveals concealed outlines. Each hidden room answers with its own glow, fading slowly as the ring spreads outward.

*designed · scene · reactive*<br>
Suggested methods — fields, ribbons, lighting<br>
Controls — echo radius, ring spacing

### Lit Corner Room

A flashlight beam sweeps a dim corner and reveals a small room hidden behind the wall. Its furniture appears one piece at a time as each shadow edge crosses it.

*observed · scene · once*<br>
Suggested methods — lighting, shadows, geometry<br>
Controls — corner angle, beam count

### Maze of Attics

A house turns inside out so that every attic opens into the next through a narrow hallway. Each loop along the roofline reveals a new floor that connects back to the starting room.

*designed · landscape · loop*<br>
Suggested methods — geometry, instancing, depth<br>
Controls — attic count, stair pitch

### Room Folded Into Ink

A sheet of ink on the wall folds itself into a room, leaving thin black walls and colored windows. The room unfolds again as the ink dries and loses its outline.

*designed · scene · transition*<br>
Suggested methods — trails, compositing, color<br>
Controls — ink spread, fold count

### Hall Without an Exit

An endless hall runs off into darkness, its doorways stacked one behind another at every scale. Each doorway opens onto a smaller copy of the same hall, shrinking toward a single point of light.

*imagined · cosmic · sustained*<br>
Suggested methods — depth, fields, instancing<br>
Controls — corridor spacing, doorway count

## Trick Passages

Show passages that appear, close or reroute when the viewer looks away, with clear before and after states.

### Passage Behind a Turn

A wall section turns around a vertical pin and reveals a narrow passage through the stone. The new opening catches the light of the lamp that was carried along the hall.

*observed · scene · once*<br>
Suggested methods — depth, lighting, masking<br>
Controls — turn angle, passage width

### Hallway That Forgets

A hallway loses its door when the viewer looks away and the wall closes flush. When the viewer looks back, the door returns as a faint outline and slowly grows solid.

*designed · scene · reactive*<br>
Suggested methods — masking, fields, motion<br>
Controls — forget radius, return delay

### Lantern Wake

A lantern carried through a dark passage leaves a trail of warm light on the stone. Each cell of the trail brightens for a moment and then dims as the lantern moves on.

*observed · object · sustained*<br>
Suggested methods — lighting, trails, shadows<br>
Controls — trail length, flicker rate

### Reversed Passage

A passage turns inside out at its midpoint so the floor becomes the ceiling. The viewer walks through the reversed hall and emerges facing the opposite direction.

*imagined · scene · transition*<br>
Suggested methods — geometry, motion, depth<br>
Controls — reverse speed, mirror angle

### Map Made of Shadows

A dimmed plan of a house shows walls that cast shadows toward rooms not yet seen. Each shadow ends in a short label that lights up when the path nearby is opened.

*designed · screen · sustained*<br>
Suggested methods — shadows, data, typography<br>
Controls — shadow length, label count

### The Torch Passage

A torch carried down a narrow stone passage lights each pillar and crack in turn. Shadows fall away at the end of its reach and leave an opening darker than the rest.

*observed · scene · once*<br>
Suggested methods — lighting, depth, fracture<br>
Controls — torch reach, pillar count

### Passage Between Heartbeats

A doorway opens into a passage on every heartbeat and closes again before the next. A faint pulse of light marks the threshold, and the passage keeps its shape only in the gaps between beats.

*imagined · body · loop*<br>
Suggested methods — sprites, displacement, lighting<br>
Controls — pulse rate, gate depth

### Secret Written Into Walls

Lines of text drawn into the walls rearrange to show a passage whenever a reader's finger traces the words. The passage closes when the reader stops, and the text returns to its plain form.

*designed · screen · reactive*<br>
Suggested methods — typography, geometry, feedback<br>
Controls — ink reach, reveal speed
