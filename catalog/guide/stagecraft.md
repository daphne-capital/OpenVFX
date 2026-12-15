[All domains](../README.md) · [Source data](../domains/stagecraft.json) · [Contribution guide](../../CONTRIBUTING.md)

# Theatre Scenery and Stage Machinery

Painted sets, moving flats, hidden trapdoors and follow spots shift a stage between scenes, and imagined machines reveal what the audience was not meant to see yet.

64 concept briefs. Each suggests a visual event, rendering methods and adjustable controls.

- [Curtain and Proscenium](#curtain-and-proscenium)
- [Flats and Fly Rigging](#flats-and-fly-rigging)
- [Scrim and Reveal](#scrim-and-reveal)
- [Trapdoors and Under-Stage](#trapdoors-and-under-stage)
- [Painted Backdrops](#painted-backdrops)
- [Follow Spots and Light Cues](#follow-spots-and-light-cues)
- [Revolving and Moving Stages](#revolving-and-moving-stages)
- [Imagined Stage Machines](#imagined-stage-machines)

## Curtain and Proscenium

Show how a curtain opens, closes and frames the stage picture as light and sound arrive.

### Velvet Hem Rise

A heavy velvet curtain lifts from its weighted hem in slow folds. Gold light spills under the rising edge and fans across the empty boards.

*observed · scene · transition*<br>
Suggested methods — meshes, motion, lighting<br>
Controls — hem weight, rise speed, fold depth

### Two-Way Parting

Two halves of a tabs curtain part at the center and slide into the wings. Each fold throws a long shadow that stretches until the stage is fully open.

*observed · scene · once*<br>
Suggested methods — meshes, motion, shadows<br>
Controls — seam gap, split speed, drape depth

### Proscenium Glow Frame

Footlights along the proscenium flare in a steady rhythm and throw warm light up the arch. Each pulse lifts the gilded edge and then falls back into the dark house.

*observed · scene · loop*<br>
Suggested methods — lighting, masking, color<br>
Controls — frame width, flicker rate, warm tint

### Drop Curtain Sag

A drop curtain bellies forward as a hand tugs its lower edge. Soft shadows slide down each fold until the surface settles back into straight, flat lines.

*designed · screen · reactive*<br>
Suggested methods — meshes, fields, shadows<br>
Controls — sag depth, pull speed, fold count

### Painted Iron Curtain

A steel safety curtain painted with a mural rises slowly into the flies. Its rivets catch the light one by one until the painted scene slides off the metal.

*imagined · screen · transition*<br>
Suggested methods — decals, texture, lighting<br>
Controls — rivet count, sheet thickness, fold delay

### Curtain Made of Radio

Each strand of a shimmering curtain sounds at its own pitch when a voice crosses the stage. Bright threads gather into a rising chord and fold back into the wings.

*imagined · scene · reactive*<br>
Suggested methods — audio, ribbons, lighting<br>
Controls — thread count, hum pitch, strand length

### Pinned Fabric Eclipse

A silk drape pulled across a lamp casts a moving dark bar over the stage. The bar sweeps off the lit wall, leaving a bright edge that trembles and fades.

*observed · object · once*<br>
Suggested methods — shadows, lighting, masking<br>
Controls — gap width, eclipse speed, fabric tilt

### Curtain of Falling Water

A falling sheet of water rises as an opening curtain, bending the stage behind it. Each drop holds a tiny inverted view until the water pulls upward and falls away.

*imagined · scene · transition*<br>
Suggested methods — fluids, refraction, lighting<br>
Controls — sheet speed, bead spacing, bend depth

## Flats and Fly Rigging

Trace painted flats sliding on tracks and cables lifting scenery into the flies above the stage.

### Flat Slide Ladder

Painted flats glide out on floor tracks one after another. Their overlapping edges cast a stepped pattern of shadows across the boards.

*observed · scene · sustained*<br>
Suggested methods — meshes, motion, shadows<br>
Controls — track spacing, slide speed, flat height

### Batten Lift Lines

A long batten of scenery rises on steel cables while its lower edge lags and swings. Its lines stay parallel until the batten locks against the grid above.

*observed · scene · once*<br>
Suggested methods — meshes, motion, lighting<br>
Controls — cable count, lift speed, batten length

### Cloth Drop from the Flies

A painted backcloth unrolls from the fly loft and falls into place. Ripples run across its surface and die out as the bottom edge meets the stage.

*observed · scene · once*<br>
Suggested methods — meshes, motion, lighting<br>
Controls — cloth width, drop speed, ripple count

### Cable Sway Gallery

Long flying cables swing gently when a door slams in the wings. Their shadows sweep across painted flats and tremble until the rigging returns to rest.

*observed · scene · reactive*<br>
Suggested methods — motion, shadows, fields<br>
Controls — cable length, sway amplitude, gust delay

### Hanging Garden Lift

A row of potted trees rises from the stage floor on a single cable. Each pot holds its leafy silhouette briefly before the grid above swallows the set.

*designed · scene · transition*<br>
Suggested methods — meshes, lighting, instancing<br>
Controls — pot count, lift height, leaf spacing

### Staggered Drop Lines

Battens of painted flats drop one after another in a repeating sequence. Each descent leaves behind a band of cool light that fades before the next batten arrives.

*observed · scene · loop*<br>
Suggested methods — motion, shadows, instancing<br>
Controls — drop delay, batten spacing, cycle length

### Fly Loft Shadow Map

Looking up from the stage, a grid of ropes and battens casts a cage of dark lines across the cyc. As the spotlight tilts, the lines slide across the painted sky.

*designed · scene · sustained*<br>
Suggested methods — shadows, geometry, lighting<br>
Controls — rope spacing, batten depth, light angle

### Accordion Village Flight

An entire village of flats folds upward like a paper accordion and rises into the flies. Each tier stacks above the last until the stage shows only the bare floor.

*imagined · scene · transition*<br>
Suggested methods — meshes, motion, depth<br>
Controls — tier count, fold angle, lift speed

## Scrim and Reveal

Show how a semi-transparent scrim hides, half-reveals and finally unveils a scene through changing light.

### Scrim Fade In

Behind a thin gauze, a dim room sits in shadow. As the front light fades up, the gauze turns transparent and the room sharpens into view.

*observed · scene · transition*<br>
Suggested methods — lighting, masking, refraction<br>
Controls — light balance, mesh density, hidden depth

### Gauze Half Veil

A gauze stretched across the stage shows a dancer in a faint haze. When the lights on the dancer rise, the veil turns clear around her sharp silhouette.

*observed · scene · reactive*<br>
Suggested methods — lighting, distortion, masking<br>
Controls — veil width, light ratio, sway speed

### Scrim Ripple Reveal

A slow wave passes across a gauze that hides a sleeping city. The ripple bends the skyline into soft curves that flatten again as the wave moves on.

*observed · scene · sustained*<br>
Suggested methods — distortion, ribbons, lighting<br>
Controls — wave length, pulse speed, mesh tint

### Dual Lit Scrim

A scrim becomes a mirror when the front light is bright and the back is dark. Once the back light rises, the reflection dissolves into a clear window onto the set.

*observed · scene · once*<br>
Suggested methods — lighting, compositing, depth<br>
Controls — front level, back level, crossfade time

### Painted Scrim Tear

A painted scrim tears open along a hand-drawn diagonal, letting white light pour through. The torn edges curl back and show the stage crew moving in the wings.

*designed · screen · reactive*<br>
Suggested methods — fracture, masking, lighting<br>
Controls — tear length, edge curl, light spill

### Shadow Scrim Silhouette

Actors pressed against a gauze cast crisp silhouettes that fall through to the audience. Each figure sharpens as it steps closer and blurs when it steps back.

*observed · body · sustained*<br>
Suggested methods — shadows, masking, lighting<br>
Controls — figure distance, edge softness, silhouette count

### Veiled Mirror Stage

A scrim tilts into a mirror that doubles the set and its actors. The reflection peels away and leaves the real scene standing on a silver floor.

*imagined · scene · transition*<br>
Suggested methods — reflection, refraction, depth<br>
Controls — mirror tilt, veil density, ghost offset

### Scrim That Breathes

A gauze that inhales and exhales widens its weave and then tightens it again. Each breath lets brief glimpses of the scene through before the fabric seals shut.

*imagined · abstract · loop*<br>
Suggested methods — fields, distortion, masking<br>
Controls — breath period, pore size, opacity swing

## Trapdoors and Under-Stage

Reveal how hidden hatches, lifts and cellar pits bring people and props up from below and drop them out of sight.

### Trapdoor Slow Open

A square trapdoor hinges upward from a dark stage floor. A column of warm light spreads over the boards as the lid stands vertical.

*observed · object · once*<br>
Suggested methods — geometry, lighting, shadows<br>
Controls — hinge count, door width, open speed

### Lift Rising Through the Floor

A small platform carries a performer up through a slot in the stage. Light rises beneath the feet and the body slides into view from the boards upward.

*observed · body · transition*<br>
Suggested methods — lighting, masking, shadows<br>
Controls — platform height, lift speed, cavity depth

### Gap in the Boards

Each footstep on a loose plank opens a thin line of light between the boards. The lines sink back into darkness as the weight shifts to the next plank.

*observed · micro · reactive*<br>
Suggested methods — masking, lighting, geometry<br>
Controls — plank gap, step weight, light width

### Smoke from the Cellar

Haze rises through a row of floor grates and spreads across the stage in a low band. Light from the trapdoor catches the drifting layers and fades as the smoke thins.

*observed · scene · sustained*<br>
Suggested methods — volumes, fields, lighting<br>
Controls — cellar depth, vent spacing, spill height

### Sink into the Pit

A performer descends into a pit, and the stage floor closes over the rim. A thin seam of light narrows to a point and vanishes.

*designed · body · once*<br>
Suggested methods — masking, shadows, geometry<br>
Controls — pit depth, descent speed, rim width

### Stacked Trap Cascade

A grid of trapdoors opens and closes in a rolling pattern across the stage. Each open hatch throws a bright rectangle that slides to the next one in turn.

*designed · scene · loop*<br>
Suggested methods — geometry, lighting, instancing<br>
Controls — trap count, cycle time, stagger delay

### Upward Cellar Stair

A staircase rises out of a trapdoor, each tread lifting into the air as the set above it turns. The stairs climb past the flies and vanish into the ceiling of the theatre.

*imagined · scene · transition*<br>
Suggested methods — geometry, depth, motion<br>
Controls — step count, stair height, climb speed

### Floor Without Bottom

A trapdoor opens onto a shaft that goes on forever, each lit hatch reflecting the one before it. The echoes recede into a pinpoint of light.

*imagined · screen · sustained*<br>
Suggested methods — masking, depth, feedback<br>
Controls — floor depth, hatch spacing, echo count

## Painted Backdrops

Show how painted surfaces shift scale, depth and mood through light, perspective and painted detail.

### Cloth Sky Dawn

A painted cyclorama goes from night blue to pale gold as the lights warm. The horizon brightens first and the painted hills seem to step forward.

*observed · landscape · transition*<br>
Suggested methods — color, lighting, decals<br>
Controls — horizon height, sky band, glow speed

### Sun Painted on Canvas

A flat painted sun catches a bright lamp and glints where the brush strokes are thickest. The glint slides across the canvas and dims at the edge.

*observed · scene · once*<br>
Suggested methods — color, lighting, texture<br>
Controls — paint thickness, sun radius, fade rate

### Perspective Road

A painted road leads from the footlights toward a distant hill. Its tiles grow smaller in steps until they merge into a single line at the vanishing point.

*observed · landscape · sustained*<br>
Suggested methods — depth, decals, geometry<br>
Controls — road width, vanish point, tile count

### Backdrop Shadow Puppet

A painted sky carries a cloud that drifts across it on a slow track. Its shadow falls on a second backdrop behind it and the two shapes never quite align.

*observed · scene · reactive*<br>
Suggested methods — shadows, masking, compositing<br>
Controls — cloud count, drift speed, shadow depth

### Moving Panorama

A long painted panorama scrolls past a boat sitting still on stage. Each band slides at its own pace until the scene returns to the first village.

*observed · landscape · loop*<br>
Suggested methods — motion, depth, texture<br>
Controls — scroll speed, band width, parallax depth

### Painted Lantern Night

A painted street lit by hand-painted lanterns fades into night. Their paint glows warmer as the sky darkens around them.

*designed · scene · sustained*<br>
Suggested methods — color, lighting, decals<br>
Controls — lantern spacing, glow radius, sky dark

### Painted Rain Run

A rainy painted scene drips paint down a wet canvas. Each run pulls a dark streak through the lower clouds until the sky washes clean.

*designed · scene · once*<br>
Suggested methods — particles, decals, color<br>
Controls — streak count, wash speed, paint run

### Canvas That Remembers Ink

A painted backdrop records the strokes an actor draws across its surface. Each stroke lingers in the paint and slowly sinks into the canvas as new marks appear.

*imagined · screen · reactive*<br>
Suggested methods — feedback, decals, color<br>
Controls — ink spread, memory length, fade curve

## Follow Spots and Light Cues

Show light beams, follow spots and cue fades that pick out performers, change color and shape the stage space.

### Follow Spot Chase

A follow spot pursues a dancer across the stage, lagging a half-beat behind each turn. The beam edge softens as it slides off the shoulders and onto the floor.

*observed · body · reactive*<br>
Suggested methods — lighting, shadows, motion<br>
Controls — beam width, pan speed, lag time

### Beam Through Haze

A narrow white beam cuts through stage haze and lights a column of drifting dust. The column brightens where the air is dense and fades into the dark above.

*observed · scene · sustained*<br>
Suggested methods — volumes, scattering, lighting<br>
Controls — haze density, beam angle, dust count

### Color Gel Crossfade

Two colored gels overlap on a painted wall and blend into a third hue. Their edges sweep across the set until one color replaces the other entirely.

*observed · scene · transition*<br>
Suggested methods — color, lighting, compositing<br>
Controls — gel hue, fade time, overlap width

### Iris Spot Closing

An iris shutter closes on a lamp and narrows the circular beam to a bright dot. The dot shrinks to a pinpoint and vanishes in a final flash of white.

*observed · object · once*<br>
Suggested methods — masking, lighting, geometry<br>
Controls — iris radius, close speed, edge softness

### Gobo Leaf Drift

A rotating metal stencil throws a pattern of leaves across the stage floor. The leaves slide in a slow loop and sharpen where the stencil edges pass through the beam.

*observed · scene · loop*<br>
Suggested methods — shadows, masking, lighting<br>
Controls — gobo size, rotation speed, pattern spacing

### Cross-Lit Silhouette

Two lamps placed at opposite angles throw a dancer's shadow in two directions. Where the shadows cross, the stage floor glows with a bright outline.

*designed · body · reactive*<br>
Suggested methods — shadows, compositing, depth<br>
Controls — lamp angle, shadow length, rim width

### Starlit Cyclorama

Small pinpoints of light fill the painted sky and blink in a slow wave. Each star flares once and dims, leaving a faint trail that fades back into the blue.

*imagined · landscape · loop*<br>
Suggested methods — lighting, instancing, color<br>
Controls — star count, twinkle rate, sky tint

### Lamp That Walks Upstage

A spotlight lifts off its stand and walks upstage on thin light legs. Its beam stays pointed at the actor and leaves a glowing trail across the floor.

*imagined · object · sustained*<br>
Suggested methods — lighting, motion, depth<br>
Controls — lamp speed, trail length, halo radius

## Revolving and Moving Stages

Trace turntables, wagons and lifts that carry sets through the audience's view and bring new scenes into place.

### Turntable Reveal

A revolving disc of set walls turns slowly beneath a lit doorway. As each house passes, its shadow falls across the next room.

*observed · scene · loop*<br>
Suggested methods — motion, shadows, depth<br>
Controls — disk diameter, turn rate, wall height

### Wagon Slide

A painted room rolls on a wagon from the wings into the playing area. The shadow of the arriving flat sweeps forward and settles across the floor.

*observed · scene · transition*<br>
Suggested methods — motion, meshes, shadows<br>
Controls — wagon speed, track gap, flat height

### Turntable Sunset

A turntable carries a painted hill past a warm lamp. Its color shifts as each slope turns out of the light and into the blue shadow.

*observed · landscape · sustained*<br>
Suggested methods — color, lighting, motion<br>
Controls — disk tilt, sunset width, horizon spin

### Staggered Wagon Chorus

Several wagons with painted houses move in step across the boards. When one stops suddenly, the others slide past and bunch against its edge.

*observed · scene · reactive*<br>
Suggested methods — instancing, motion, shadows<br>
Controls — wagon count, spacing width, cue delay

### Stage Turn Mirror

A mirror-faced platform turns on its axis and reflects the faces in the house. The reflections spin into blurred bands before the platform locks back into place.

*designed · scene · once*<br>
Suggested methods — reflection, motion, depth<br>
Controls — turn angle, mirror width, settle time

### Lift Stack Rise

Three tiers of a stage set rise one above another on hydraulic lifts. Each tier stops at a different height until the top tier forms a balcony.

*designed · scene · sustained*<br>
Suggested methods — meshes, motion, depth<br>
Controls — tier count, lift speed, step height

### Escalator Stage

A long moving floor carries furniture and actors in a conveyor loop across the stage. Each piece leaves at the far edge and returns from below, changing its painted color.

*imagined · scene · loop*<br>
Suggested methods — motion, instancing, depth<br>
Controls — belt speed, step count, drop delay

### Scenery That Turns Inside Out

A room folds its walls inward like a cube turning inside out. Each wall slides into the next until the set has become a hallway with a new door.

*imagined · scene · transition*<br>
Suggested methods — geometry, motion, depth<br>
Controls — fold count, turn speed, pocket depth

## Imagined Stage Machines

Let imagined machinery reshape the stage, move the audience's view or animate scenery that could never be built by hand.

### Gear Curtain Engine

A set of brass gears turns behind the proscenium and pulls a curtain open tooth by tooth. Each meshing tooth lights a new strip of the stage as the fabric rolls aside.

*designed · screen · loop*<br>
Suggested methods — instancing, motion, texture<br>
Controls — gear count, tooth depth, turn speed

### Clockwork Flat Orchestra

A line of painted flats swings in a rhythm like a row of metronomes. Each flat catches the light at its highest point, turning the whole wall into a wave of gold.

*imagined · scene · loop*<br>
Suggested methods — instancing, motion, lighting<br>
Controls — flat count, beat period, swing width

### Paper Machine Pivot

A folded paper engine unfolds on the stage floor into a full-size town. Its creases catch the light as each panel lifts into a building front.

*imagined · object · transition*<br>
Suggested methods — geometry, motion, texture<br>
Controls — fold count, pivot speed, hinge tilt

### Ropes That Weave a Stage

Long ribbons of painted cloth weave themselves into a stage floor in front of the audience. Each crossing locks down and the surface tightens until the boards are fully hidden.

*imagined · scene · sustained*<br>
Suggested methods — ribbons, motion, depth<br>
Controls — rope count, weave tightness, wind speed

### The Hinged Sky

The painted sky hinges open like a book, revealing a second sky that sits above it. Stars on the lower panels slide upward and gather in the new heavens.

*imagined · cosmic · transition*<br>
Suggested methods — geometry, lighting, depth<br>
Controls — hinge angle, sky panels, star glow

### Lever-Drawn Horizon

A stagehand pulls a lever and the horizon tips up into a steep ridge. Shadows from the ridge slide down the stage and collapse onto the orchestra pit.

*designed · landscape · reactive*<br>
Suggested methods — motion, shadows, texture<br>
Controls — lever count, horizon tilt, shadow drop

### Revolving Forest Engine

A drum of painted trees revolves inside the stage floor, each trunk rising through a slot as it passes. Shadows of the rising trunks stripe the boards in a steady rhythm.

*imagined · landscape · loop*<br>
Suggested methods — instancing, motion, shadows<br>
Controls — tree count, drum speed, canopy gap

### Light-Bending Ring

A ring of tilted mirrors above the house bends the stage light toward the seats. Every beam curves slightly before landing, so the stage seems to lean forward into the room.

*imagined · screen · sustained*<br>
Suggested methods — refraction, lighting, depth<br>
Controls — lens count, bend angle, focus spread
