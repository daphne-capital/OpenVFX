[All domains](../README.md) · [Source data](../domains/theme-parks.json) · [Contribution guide](../../CONTRIBUTING.md)

# Amusement Parks and Rides

Lights, splashes and painted scenery turn fairground rides into moments that show motion, speed and the rhythm of a crowd.

64 concept briefs. Each suggests a visual event, rendering methods and adjustable controls.

- [Drops and Climbs](#drops-and-climbs)
- [Wheel Light Patterns](#wheel-light-patterns)
- [Carousel Glow](#carousel-glow)
- [Splash Run Water](#splash-run-water)
- [Dark Ride Scenes](#dark-ride-scenes)
- [Midway Games](#midway-games)
- [Parade Route](#parade-route)
- [Imagined Rides](#imagined-rides)

## Drops and Climbs

Show the rush of a coaster drop, the slow click of a climb and the rail sparks that mark a fast turn.

### Chain Lift Clicks

A train of cars ticks slowly up a steep incline while chain links flash past the rail. Each car lights a little brighter as it passes the crest of the hill.

*observed · scene · sustained*<br>
Suggested methods — motion, trails, lighting<br>
Controls — lift angle, car spacing, click rate

### Drop Tail Blur

The front car tips over the crest and its trailing light streaks down the track as a long ribbon. The ribbon thins toward the bottom until only a faint line of color marks the descent.

*observed · scene · once*<br>
Suggested methods — motion, trails, depth<br>
Controls — drop angle, blur length, fade time

### Sparks at the Rail

A brake pad presses against a steel rail and a shower of orange sparks spills from the contact point. The sparks fall in arcs, cool from white to red and vanish before they reach the ground.

*observed · object · reactive*<br>
Suggested methods — particles, lighting, trails<br>
Controls — brake force, spark count, spark life

### Loop Shadow Spin

A car rolls through a vertical loop and its shadow lifts from the path below to spin across the grass. The shadow shrinks to a dot as the track climbs out of the loop.

*observed · landscape · once*<br>
Suggested methods — shadows, camera, motion<br>
Controls — loop radius, sun angle, roll speed

### Hairpin Ribbon

A track bends through a tight hairpin and leaves a long ribbon of colored light that follows its curve. As the cars round the turn, the ribbon shifts hue from cool blue to warm amber.

*designed · landscape · loop*<br>
Suggested methods — ribbons, geometry, color<br>
Controls — turn radius, ribbon width, hue shift

### Gravel Run Dust

A train slows across a gravel run-out and kicks up a low pale cloud behind its wheels. The cloud hangs over the track for several seconds before the wind carries it sideways.

*observed · landscape · once*<br>
Suggested methods — particles, fields, texture<br>
Controls — run out length, dust height, settle time

### Rewind Down the Drop

Cars reverse down a drop and climb back up it, and their light trails retrace the same path in reverse. At the top the trails unwind into a bright spiral that returns the cars to where they started.

*imagined · scene · transition*<br>
Suggested methods — time, motion, trails<br>
Controls — rewind speed, climb height, trail count

### Fog Ridge Lamps

Fog rolls over a dark coaster ridge and the track lamps glow as faint halos through the mist. A single car crawls along the crest while its lights blur into the gray air below.

*inferred · landscape · sustained*<br>
Suggested methods — fields, volumes, depth<br>
Controls — fog depth, track curve, lamp spacing

## Wheel Light Patterns

Show a ferris wheel's rim lights, spokes and gondolas in patterns that rotate, chase and fade.

### Rim Chase

Bulbs along the rim of a ferris wheel light in a chasing sequence that circles the ring once per turn. Each bulb flares briefly and fades, so a bright arc travels continuously around the wheel.

*observed · object · loop*<br>
Suggested methods — lighting, animation, sprites<br>
Controls — bulb count, chase speed, pulse width

### Gondola Glow

Each gondola under the wheel casts a warm pool of light onto the ground as it swings past. The pools overlap into a soft line when the wheel slows and separate again as it picks up speed.

*observed · object · sustained*<br>
Suggested methods — lighting, reflection, color<br>
Controls — gondola count, glow radius, hue drift

### Spoke Strobe

A strobe flickers through the spokes of a turning wheel and freezes them into a still pattern for an instant. Between flashes the wheel smears into a faint circle of white light.

*observed · scene · loop*<br>
Suggested methods — shadows, lighting, motion<br>
Controls — spoke count, strobe rate, spoke width

### Lake Ring Reflection

The rim of a ferris wheel reflects in a flat lake and its light bends into a wobbling ring of color. Small ripples break the reflection into arcs that drift slowly toward the shore.

*observed · landscape · sustained*<br>
Suggested methods — reflection, refraction, color<br>
Controls — lake width, ring tilt, ripple speed

### Wheel Stop Count

A wheel slows to a halt and its bulbs go dark one by one from the top down. Each gondola locks in place with a single warm light as the last lamp goes out.

*observed · object · once*<br>
Suggested methods — animation, lighting, time<br>
Controls — stop delay, bulb count, fade time

### Lit Passage Silhouettes

Riders in gondolas cast silhouettes when the wheel passes through a spotlight beam. As each gondola swings through the light, its shadow stretches across the grass and recedes.

*observed · scene · reactive*<br>
Suggested methods — shadows, lighting, fields<br>
Controls — sway speed, silhouette count, beam spread

### Ring Spiral Stack

Rings of light rise from the wheel hub and stack into a spiral that climbs into the night sky. Each ring fades as the next one forms until the spiral seems to turn the sky itself.

*imagined · scene · transition*<br>
Suggested methods — lighting, geometry, motion<br>
Controls — spiral pitch, ring count, unwind speed

### Gondolas Off the Rim

Gondolas lift off the rim and drift in a loose orbit around the wheel with their lamps still lit. Each lamp leaves a short trail, and the cars drop back onto the rim as the orbit closes.

*imagined · scene · loop*<br>
Suggested methods — motion, trails, depth<br>
Controls — orbit radius, drift height, lamp trail

## Carousel Glow

Show painted horses, mirror panels and bulb rings turning under warm light, with the glow spreading to the people and the ground.

### Bulb Ring Turn

A ring of bulbs around a carousel's edge brightens in turn as the platform rotates. Each bulb flashes as it reaches the front, so the ring seems to roll forward in place.

*observed · object · loop*<br>
Suggested methods — lighting, animation, instancing<br>
Controls — bulb spacing, turn rate, flash width

### Mirror Panel Glint

Mirror panels on a carousel's inner wall catch the lights and throw bright glints across the painted horses. As the platform turns, each glint slides from one panel to the next.

*observed · object · sustained*<br>
Suggested methods — reflection, refraction, lighting<br>
Controls — mirror tilt, panel size, glint speed

### Brass Pole Shine

A brass pole on a painted horse catches warm light and shows a band of shine that slides along its length. The band moves up and down as the horse rises and falls with the music.

*observed · object · sustained*<br>
Suggested methods — lighting, texture, motion<br>
Controls — pole height, rise speed, shine width

### Organ Note Pulse

Each organ note sends a pulse of light through the carousel's rim bulbs and the pulse runs around the ring in time with the tune. Quiet passages let the glow sink back to a warm amber.

*designed · scene · reactive*<br>
Suggested methods — audio, lighting, fields<br>
Controls — note count, pulse depth, glow decay

### Canopy Halo

Light from the carousel canopy spreads into a dome of haze above the platform. The haze fades at its edges and sends a soft halo down toward the crowd below.

*observed · object · sustained*<br>
Suggested methods — lighting, volumes, depth<br>
Controls — canopy radius, halo height, fade edge

### Wet Ground Rings

Light from a turning carousel lands on wet pavement and forms rings that shift as the horses pass overhead. Each ring stretches into a loop and returns to its start on every turn.

*observed · landscape · loop*<br>
Suggested methods — reflection, lighting, distortion<br>
Controls — puddle depth, ring count, ripple speed

### Horse Mirror Hall

Mirrored walls of a carousel room repeat one painted horse until its reflections recede into a tunnel. Each echo is turned a little, so the line of horses curls back on itself.

*imagined · scene · loop*<br>
Suggested methods — reflection, depth, geometry<br>
Controls — hall depth, mirror count, echo decay

### Floor Tide of Color

The floor of a carousel shifts color in time with each note from the organ, so light runs under the horses like a tide. The color settles into one hue as the music ends.

*imagined · scene · transition*<br>
Suggested methods — audio, fields, color<br>
Controls — tone count, floor hue, hue travel

## Splash Run Water

Show water rides from the splash of a drop to the spray off a flume and the ripple left in a still pool.

### Flume Hump Spray

A log boat crests the hump of a flume and sends a fan of white spray over the rails. Droplets catch the sunlight in a brief glitter before falling back into the channel.

*observed · scene · once*<br>
Suggested methods — fluids, particles, lighting<br>
Controls — hump height, spray count, arc angle

### Lagoon Wake Vees

A boat leaves a pair of pale V-shaped wakes that widen across a flat lagoon. Where the wakes cross behind a bend they stack into a ridge of foam that slowly unravels.

*observed · landscape · sustained*<br>
Suggested methods — fluids, displacement, depth<br>
Controls — wake angle, boat speed, wave spacing

### Splash Crown

A log hits the pool and throws up a crown of water that hangs for an instant. The crown breaks into curved sheets, each falling back in a ring around the point of impact.

*observed · object · once*<br>
Suggested methods — fluids, meshes, particles<br>
Controls — drop height, crown count, crown life

### Drenched Lens

A camera lens behind a flume shows the riders as blurred shapes through running water. Each time the boat plunges the water sheet thickens and bends the view before it clears.

*observed · scene · reactive*<br>
Suggested methods — refraction, distortion, masking<br>
Controls — water density, blur radius, clear time

### Still Pool Rings

A pool lies still until a boat drops into its middle. Ripples spread in widening rings and bend the reflected lights until the surface goes flat again.

*observed · landscape · once*<br>
Suggested methods — fluids, reflection, depth<br>
Controls — ring count, ring spacing, settle time

### Mist Curtain Pull

A curtain of mist rises between the viewer and the flume, then pulls back to reveal the drop in one sweep. The edge of the mist curls outward as it clears the frame.

*designed · screen · transition*<br>
Suggested methods — volumes, masking, fluids<br>
Controls — curtain width, drift speed, clear width

### Rope Spine Coaster

Water runs along a rope-like track that loops above the park and drips from each arch in strands. The strands weave together into a wavy spine that repeats at every turn of the loop.

*imagined · scene · loop*<br>
Suggested methods — fluids, ribbons, geometry<br>
Controls — rope count, drip rate, arc height

### Splash Rising Back

A boat's splash lifts off the pool and climbs back into the sky, reversing its fall. The water hangs in a crown above the flume before folding back into the boat as it climbs the hill.

*imagined · scene · transition*<br>
Suggested methods — fluids, motion, time<br>
Controls — rise speed, reverse point, hold time

## Dark Ride Scenes

Stage the painted scenes inside a dark ride, where lit props, sudden doors and projected figures share one tunnel.

### Door Reveal

A cart rolls past a painted door, and the door swings open to show a lit room with a figure seated at a table. The room fades back into darkness once the cart passes the threshold.

*observed · scene · once*<br>
Suggested methods — lighting, masking, depth<br>
Controls — door width, reveal speed, lamp count

### Projected Face Flicker

A projected face flickers on a gray sheet as a cart passes. Its edges lose sharpness and a faint white haze rises above the sheet before the face repeats.

*observed · object · loop*<br>
Suggested methods — compositing, lighting, texture<br>
Controls — face scale, flicker rate, haze density

### Painted Star Ceiling

A painted ceiling of stars is lit from below so the dots glow one by one along the tunnel. Each star brightens as the cart passes and dims softly behind it.

*designed · scene · loop*<br>
Suggested methods — color, lighting, depth<br>
Controls — ceiling height, star density, fade band

### Prop Shadow Row

A cart passes a row of props and their shadows stretch across a backdrop in a single line. When the lamp angle changes, each shadow shifts and shortens by a different amount.

*observed · scene · reactive*<br>
Suggested methods — shadows, lighting, fields<br>
Controls — prop spacing, light angle, shadow length

### Lantern Row Tunnel

A row of hanging lanterns lights a long corridor through a thin haze. The light fades toward the far end, where a single dim lantern marks the next scene.

*observed · scene · sustained*<br>
Suggested methods — lighting, volumes, depth<br>
Controls — lantern spacing, haze depth, fall off

### Gallery of Mirrors

A cart passes through a gallery where framed mirrors repeat a lit portrait into an endless row. The frames pull apart as the cart moves on until a single doorway fills the view.

*designed · scene · transition*<br>
Suggested methods — reflection, depth, geometry<br>
Controls — mirror count, frame width, zoom speed

### Light Root Chamber

Glowing roots grow down from a dark ceiling and branch across the tunnel in slow pulses. Each pulse runs down a root and blooms into a small lamp at its tip before the roots retract.

*imagined · scene · loop*<br>
Suggested methods — ribbons, lighting, geometry<br>
Controls — root count, pulse rate, branch spread

### Room That Folds Flat

A tunnel room folds like a paper model as the cart enters and its walls turn into a flat sheet. The walls then unfold behind the cart so the next room opens from the same corner.

*imagined · scene · transition*<br>
Suggested methods — geometry, distortion, time<br>
Controls — fold count, flip speed, scene depth

## Midway Games

Show the flash and motion of games of skill and chance, from ring tosses to the spin of a prize wheel.

### Ring Toss Arc

A ring leaves a hand in a looping arc and lands over the neck of a bottle. A bright glint runs around the rim as the ring wobbles to rest.

*observed · object · once*<br>
Suggested methods — trails, lighting, motion<br>
Controls — toss height, spin rate, ring size

### Prize Wheel Ticks

A prize wheel spins with a visible tick at each peg and its colored segments blur together. The ticks slow down and the pointer stops on one segment, which lights up with a bright outline.

*observed · object · sustained*<br>
Suggested methods — motion, lighting, time<br>
Controls — wheel spokes, click rate, slow time

### Balloon Pop Burst

A dart strikes a row of balloons and each one bursts into a small puff of colored confetti. The confetti floats for a moment and then drifts down like slow snow.

*observed · object · once*<br>
Suggested methods — fracture, particles, lighting<br>
Controls — balloon count, burst spread, pop delay

### Water Gun Race

Two streams of water race toward a target that slides along a track. The first stream to fill the target lights a small bulb and the other stream cuts off.

*observed · scene · reactive*<br>
Suggested methods — fluids, trails, lighting<br>
Controls — jet count, target speed, stream width

### Strength Bell Strike

A hammer swings down on a striker pad and a column of light climbs a tower toward a bell. Sparks spray from the top as the strike rings the bell and flashes out.

*observed · object · once*<br>
Suggested methods — displacement, particles, lighting<br>
Controls — hammer force, bell rise, spark count

### Duck Row Gallery

A row of metal ducks glides across a dark stall at an even pace. Every few seconds a flash lights one duck, which drops down and then resets to the start of the row.

*observed · scene · loop*<br>
Suggested methods — motion, animation, compositing<br>
Controls — duck count, row speed, hit flash

### Ticket Stream

A pile of paper tickets unrolls into a stream that pours across the midway and wraps around the nearest booth. The stream thins until only a few tickets remain on the counter.

*designed · scene · transition*<br>
Suggested methods — ribbons, trails, color<br>
Controls — ticket count, stream width, unroll speed

### Bumper Score Columns

A ball bounces through a hall of glowing bumpers and each hit sends a column of numbers up into the sky. The columns stack into a score that hangs above the booth until the next ball drops.

*imagined · scene · reactive*<br>
Suggested methods — particles, lighting, data<br>
Controls — bumper count, score rise, bounce angle

## Parade Route

Move floats, costumed walkers and float lights along a street, with trails of confetti and ribbons that mark the procession.

### Float Light Wake

A lit float rolls down the avenue and leaves a faint wake of colored light across the wet pavement. The wake breaks into separate pools wherever a gap opens between floats.

*observed · scene · sustained*<br>
Suggested methods — lighting, trails, motion<br>
Controls — float spacing, trail length, wake fade

### Ribbon Sweep

A costumed dancer swings a long ribbon in wide arcs above the crowd. Each sweep lifts a lighter band of ribbon that hangs for a moment before it falls.

*observed · body · loop*<br>
Suggested methods — ribbons, motion, animation<br>
Controls — ribbon length, sweep arc, rise speed

### Confetti Canopy

A row of confetti cannons fires at once and fills the avenue with a tall curtain of paper. The curtain drifts slowly over the crowd and settles on the rooftops.

*observed · scene · once*<br>
Suggested methods — particles, fields, depth<br>
Controls — cannon count, burst height, drift speed

### Balloon Lift Off

A cluster of balloons lifts from a float and drifts upward as its tethers come loose. Each balloon catches the light on the way up until the group vanishes above the rooftops.

*observed · object · transition*<br>
Suggested methods — volumes, motion, lighting<br>
Controls — balloon count, tether length, lift speed

### Drum Line Pulse

A line of drummers beats in unison and each strike sends a wave of light down the street. Where the beats fall out of step the waves meet and cancel each other.

*designed · scene · reactive*<br>
Suggested methods — audio, lighting, fields<br>
Controls — drum count, pulse depth, beat spread

### Lantern Crowd Wave

Lanterns held by a crowd rise and fall in waves that roll down the street. Where a gap opens in the crowd a dark stripe runs through the glow and then closes again.

*observed · scene · sustained*<br>
Suggested methods — lighting, motion, depth<br>
Controls — lantern rows, wave speed, crowd gap

### Float Blossom Tower

A float closes like a flower at dusk and opens again into a tall lantern tower. Its petals fold into a stack and then unfold to show a new color on each side.

*imagined · object · transition*<br>
Suggested methods — geometry, motion, color<br>
Controls — petal count, open speed, fold depth

### Parade Echo Laps

A parade passes the same corner three times and each pass leaves a faint echo of the floats behind. The echoes drift a little further each lap until the floats seem to walk the street in several layers.

*imagined · scene · loop*<br>
Suggested methods — time, trails, depth<br>
Controls — lap count, echo spacing, fade rate

## Imagined Rides

Invent rides with unfamiliar physics, shapes and senses that still read clearly in a single frame.

### Beam Lift Ride

Cars rise along a vertical beam of light, each held by a thin ring that wraps around the column. At the top the ring tilts over and drops the cars into a slow arc toward the ground.

*imagined · scene · sustained*<br>
Suggested methods — lighting, trails, geometry<br>
Controls — beam width, car count, lift angle

### Soap Bubble Carousel

Riders sit inside a soap bubble that floats above the park and its curved wall shows a warped view of the crowd. The bubble turns slowly and its wall thins at the top, where a rainbow sheen slides down.

*imagined · object · loop*<br>
Suggested methods — refraction, reflection, fields<br>
Controls — bubble size, wall thickness, drift speed

### Reverse Loop Return

A coaster car speeds down a loop, reaches the bottom and runs back up it in reverse, with its trail reappearing ahead. The trail flips over the top and returns the car to where it started.

*imagined · scene · transition*<br>
Suggested methods — motion, time, trails<br>
Controls — reverse point, loop radius, trail fade

### Sound Ribbon Tunnel

Riders pass through a tunnel of colored ribbons that thicken and brighten with each musical note. The ribbons ripple outward and fade behind the car until the tunnel is quiet again.

*imagined · scene · reactive*<br>
Suggested methods — audio, ribbons, color<br>
Controls — tone count, ribbon thickness, hue band

### Tidal Track Pool

A ride track runs along the floor of a shallow pool that rises and falls like a tide. As the water lifts, the cars glow brighter and cast soft shadows across the tiles.

*imagined · landscape · sustained*<br>
Suggested methods — fluids, depth, lighting<br>
Controls — tide height, car glow, shadow softness

### Free Drift Lines

Cars glide over open lawn with no track and leave lines of light that settle into a glowing map. Each line fades as the cars pass, so the route looks like a drawing being erased.

*imagined · landscape · transition*<br>
Suggested methods — motion, trails, depth<br>
Controls — drift spread, hover height, line fade

### Folded Air Corridor

A ride car unfolds a sheet of air into a long pale corridor and bends the scenery into a crease. The corridor folds back into place once the car has passed through it.

*imagined · scene · once*<br>
Suggested methods — distortion, volumes, geometry<br>
Controls — fold count, air depth, release time

### Scent Current Ride

Riders glide through air that shows scent as colored currents, each cloud tinted by the flowers and bread ahead. A cloud brightens as the car passes and thins into the air behind it.

*imagined · landscape · reactive*<br>
Suggested methods — volumes, color, fields<br>
Controls — scent strength, cloud hue, spread speed
