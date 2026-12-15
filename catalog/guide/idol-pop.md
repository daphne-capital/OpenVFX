[All domains](../README.md) · [Source data](../domains/idol-pop.json) · [Contribution guide](../../CONTRIBUTING.md)

# Idol Pop and Pop Stage Shows

Synchronized group dance, arena light, member color, stage lifts, fancam framing and encore chants staged as one live pop show.

64 concept briefs. Each suggests a visual event, rendering methods and adjustable controls.

- [Synchronized Lines](#synchronized-lines)
- [Arena Lightstick Seas](#arena-lightstick-seas)
- [Member Color Spotlights](#member-color-spotlights)
- [Lifts and Confetti Drops](#lifts-and-confetti-drops)
- [Fancam Frames](#fancam-frames)
- [Comeback Teasers](#comeback-teasers)
- [Sparkle Fountains](#sparkle-fountains)
- [Encore Chants](#encore-chants)

## Synchronized Lines

Groups of performers move as one body, with formations that ripple, split and reassemble on each beat.

### Ripple Down the Line

A downbeat sends a wave down a row of dancers, each one lifting an arm a fraction later than the last. The wave reaches the final dancer and returns as a faint echo of the same gesture.

*observed · scene · once*<br>
Suggested methods — animation, instancing, time<br>
Controls — wave speed, gap count, beat delay

### Mirror Wall Split

A tight block of twelve figures splits down the middle, and each half turns to face the other. A shining strip of floor opens between them, and the mirrored halves keep moving as separate groups.

*designed · scene · transition*<br>
Suggested methods — geometry, motion, reflection<br>
Controls — split speed, mirror gap, hold time

### Lattice Fold

Thirty figures hold a ring that folds inward along invisible hinges. Their trails knit into a lattice of shifting tetrahedra that spins once and then opens back into a flat line of light.

*imagined · scene · loop*<br>
Suggested methods — geometry, instancing, trails<br>
Controls — lattice scale, fold rate, spoke count

### Shadow Wall Lag

A line of dancers stands before a pale backdrop and their shadows stretch to twice their height. When a spotlight swings, each shadow lags a beat behind its owner until the wall fills with trailing copies.

*designed · scene · reactive*<br>
Suggested methods — shadows, fields, depth<br>
Controls — shadow length, wall distance, lag time

### Round Canon Across the Floor

A phrase starts at the front of the stage and enters again in a second group, then a third, each round a few steps behind. Faint trails of earlier rounds hang on the floor while the newest stays bright.

*designed · scene · sustained*<br>
Suggested methods — motion, time, trails<br>
Controls — entry delay, round count, trail fade

### Chest Height Tide

Dancers standing in a line rise and fall in a slow sine of chest height, each one shifted a little in phase. Their outlines blur into a single wave of bodies whose crest travels along the formation.

*inferred · body · sustained*<br>
Suggested methods — displacement, fields, animation<br>
Controls — tide depth, tide period, phase offset

### Reversed Routine

A finished routine begins to run backward while the lights keep moving forward. Dancers slide back along their own paths until the formation rebuilds itself on an empty stage.

*imagined · scene · transition*<br>
Suggested methods — time, motion, compositing<br>
Controls — reverse speed, hold point, mix width

### Hand Chain Relay

A bright gesture passes hand to hand down a chain of seven dancers, each one turning as it arrives. The chain ends in a single raised hand that holds for the length of one sustained note.

*observed · scene · once*<br>
Suggested methods — motion, animation, trails<br>
Controls — relay gap, chain length, hand speed

## Arena Lightstick Seas

Thousands of handheld lights in a dark arena ripple into a sea that answers the stage and rolls around the seats.

### Lightstick Tide

Thousands of handheld lights in a dark arena pulse in a slow tide that rolls from the front rows toward the upper tiers. Each crest brightens the seats it passes and leaves them dim before the next one arrives.

*observed · landscape · loop*<br>
Suggested methods — particles, instancing, fields<br>
Controls — wave period, crest height, tide reach

### Single Color Wash

The whole crowd switches to one shared hue in a slow fade, the lights swinging from white toward a deep rose. Pockets of seats hold their old color a moment longer before the wash reaches them all.

*observed · scene · sustained*<br>
Suggested methods — color, fields, lighting<br>
Controls — hue shift, wash speed, dim level

### Wands Lift Together

On a single swelling chord thousands of arms lift together and the lights rise into a dense field. For one breath the arena looks like a flat sheet of glowing dots before it falls back into a scatter.

*observed · scene · once*<br>
Suggested methods — instancing, animation, audio<br>
Controls — raise delay, lift angle, hold time

### Crowd Star Chart

Each seat's light becomes a star in a night sky the crowd has drawn in the air. The roofline dissolves into a navigable field of lights that drifts slowly, and its constellations redraw with every chorus.

*imagined · landscape · loop*<br>
Suggested methods — particles, depth, geometry<br>
Controls — star count, drift speed, chart scale

### Seabed Through Light

Lights sink through the arena until the seats show beneath them like a clear reef. Strands of blue wash rise from the seabed and push the surface into slow swells that roll out over the stage.

*imagined · landscape · sustained*<br>
Suggested methods — refraction, fluids, depth<br>
Controls — water clarity, swell size, seabed depth

### Passing Row Wave

A single light starts in one corner and passes along each row in turn, the seats rising and sinking in a rolling curl. The curl completes a full circuit and dissolves in the far corner.

*observed · scene · once*<br>
Suggested methods — animation, trails, instancing<br>
Controls — row gap, wave speed, loop count

### Houselights Fade to Depth

As the house lights drop, the lightsticks become the only source of light and each row gives off a faint halo. Depth rises from the front rows, and the farthest seats recede into a dark gradient.

*observed · landscape · transition*<br>
Suggested methods — lighting, depth, fields<br>
Controls — dim speed, depth layers, halo size

### Chorus Answer Bloom

Each time the lead voice climbs, the arena lights answer with a bloom that travels outward across the seats. The bloom reaches the back wall and returns as a softer ring that fades before the next verse.

*designed · scene · reactive*<br>
Suggested methods — lighting, feedback, audio<br>
Controls — bloom radius, answer delay, fade rate

## Member Color Spotlights

Each performer claims a signature hue in narrow spotlights, and the colors blend, clash or fall away as the stage shifts.

### Signature Hue Cone

A narrow spotlight in one performer's signature hue cuts through haze and settles on their shoulders. Dust inside the beam catches the color, and the light warms slightly as the cone tightens.

*designed · body · sustained*<br>
Suggested methods — lighting, volumes, color<br>
Controls — cone width, hue strength, haze density

### Colors Meet Midair

When two spotlights cross, their colors blend into a third tone along the overlap. Pulling the beams apart splits the blend back into two hues that keep their own edges.

*designed · scene · reactive*<br>
Suggested methods — lighting, compositing, volumes<br>
Controls — overlap width, blend speed, hue spread

### Color Afterimage Trail

As a performer spins, their hue leaves a ribbon of afterimage that hangs in the air in the order of each pose. The ribbons stack into a column of color that the dancer can step back through.

*imagined · body · loop*<br>
Suggested methods — trails, color, feedback<br>
Controls — trail length, fade rate, echo count

### Hue Drains Away

When a member leaves the stage, their color drains from the spotlights and settles as a dim tint on the far wall. The stage keeps the remaining colors until the tint thins away.

*observed · scene · transition*<br>
Suggested methods — color, fields, depth<br>
Controls — drain speed, tint level, fall angle

### Silhouette Gauze Gallery

Each performer's color is projected through a gauze curtain as a separate silhouette. The silhouettes sit side by side on the fabric, then lean toward the middle one by one as the curtain sags.

*designed · scene · once*<br>
Suggested methods — shadows, color, masking<br>
Controls — silhouette count, curtain sag, color lag

### Glass Floor Glow

The stage floor turns translucent and each spotlight glows up through it from beneath. Lights sink slowly into the boards, and where two glows overlap the floor holds a deep shimmer for a moment.

*imagined · scene · sustained*<br>
Suggested methods — refraction, lighting, depth<br>
Controls — floor clarity, glow depth, sink speed

### Beam Tow Rope

A spotlight beam pulls its performer toward the light center like a taut rope. As the dancer resists, the beam bends and wobbles, then releases with a snap that throws them back to their mark.

*imagined · body · reactive*<br>
Suggested methods — fields, distortion, motion<br>
Controls — pull strength, rope width, release delay

### Hue Cascade Down the Line

A single color passes from one performer's spotlight to the next, left to right, each one shifting a shade as it lights. The cascade reaches the last member and holds there until the next cue lands.

*observed · scene · once*<br>
Suggested methods — lighting, animation, color<br>
Controls — cascade delay, member count, hue step

## Lifts and Confetti Drops

Platforms rise through the stage floor and paper rains down, shifting weight, scale and direction in one fast beat.

### Platform Rises Through Floor

A platform rises through a seam in the stage floor, its lit edge brightening as the top clears the boards. Shadows of the rim slide off the boards, and the performers on top turn toward the crowd.

*observed · scene · transition*<br>
Suggested methods — geometry, motion, shadows<br>
Controls — rise speed, lip glow, gap width

### Confetti Curtain Drop

A burst from the rigging releases a sheet of paper strips that flutters down in layers. The strips catch the spotlight one by one and fall in patches of white and color across the stage.

*observed · scene · once*<br>
Suggested methods — particles, motion, lighting<br>
Controls — drop density, flutter rate, fall speed

### Confetti on the Lens

A few strips of paper land on the camera lens and sit in soft focus across the frame. They drift to the edges one at a time, and the picture clears from the center outward.

*designed · screen · once*<br>
Suggested methods — particles, masking, depth<br>
Controls — strip count, blur amount, clear delay

### Weightless Lift Spin

A lifted performer's platform loses its weight and floats in a slow spin. Confetti near the top rises instead of falling, and the dancer reaches the reversal point before gently settling back down.

*imagined · body · loop*<br>
Suggested methods — motion, particles, time<br>
Controls — float height, spin rate, reversal point

### Confetti Rising Upward

Confetti falls upward into the rigging and vanishes into the dark. After a pause it reappears at the top of the frame and drifts down again, as if the sky above were raining it back.

*imagined · scene · loop*<br>
Suggested methods — particles, fields, time<br>
Controls — reversal height, lift speed, reentry delay

### Floor Seam Opens

The stage floor splits along a hidden seam into several sliding pieces. Light pours up through the gap as a platform emerges, and the pieces close back over its base like a lid.

*designed · scene · once*<br>
Suggested methods — geometry, fracture, masking<br>
Controls — seam width, split speed, piece count

### Three Tier Lift

Three performers stack on a rising platform in tiers, each one placing a hand on the shoulder below. The stack holds a moment of sway before the platform sinks and the top tier steps down first.

*observed · body · transition*<br>
Suggested methods — motion, geometry, animation<br>
Controls — tier count, lift height, balance sway

### Paper Drift Layers

Paper pieces that fell earlier pile into soft drifts across the floor. A draft sweeps them into a moving ridge that stops at the edge of the lit path.

*observed · scene · sustained*<br>
Suggested methods — particles, depth, fields<br>
Controls — layer depth, drift speed, settle angle

## Fancam Frames

Tight, tracking views follow one performer through the crowd, shifting focus and framing as if held in a fan's hands.

### Handheld Follow Shot

A tight shot follows one dancer across the stage, the frame jittering with each step. When the dancer turns, the camera swings late and the edges blur before settling on the face.

*observed · screen · sustained*<br>
Suggested methods — camera, motion, noise<br>
Controls — shake amount, follow lag, zoom level

### Focus Glide Between Members

Two performers stand at different depths and focus glides from the near one to the far one. The near figure softens into a pale bokeh disc that drifts off the edge of the frame.

*designed · screen · transition*<br>
Suggested methods — depth, camera, masking<br>
Controls — focus speed, bokeh size, pull delay

### Ghost Layers Recorder

The camera records in stacked layers so one performer appears at several moments at once. Each faint copy lags the last by a set gap, and the stack shifts into place whenever the dancer lands.

*imagined · body · loop*<br>
Suggested methods — time, trails, compositing<br>
Controls — layer count, time gap, ghost fade

### Peak Slow Motion

A high leap slows into a suspended beat. Motion blur smears the dancer's hair into arcs while the camera holds steady on the peak before time returns to full speed.

*observed · body · once*<br>
Suggested methods — time, motion, camera<br>
Controls — slow factor, peak hold, blur length

### Panel Inside the Frame

A handheld panel floats inside the shot and shows the dancer from another angle. Each panel tilts toward the stage, and as the dancer moves they step through a panel and reappear in the main frame.

*imagined · screen · loop*<br>
Suggested methods — compositing, reflection, geometry<br>
Controls — panel count, tilt angle, crop size

### Stage Seen Through the Dancer

The camera treats the dancer's silhouette as a window and the stage behind bends through it. As the arms sweep, the window widens, and the crowd appears upside down inside the bend.

*imagined · body · sustained*<br>
Suggested methods — refraction, distortion, depth<br>
Controls — window size, clarity, ripple rate

### Beat Zoom Pump

The frame zooms in on each beat and eases back out before the next one. Overshoot widens with the bass, so the performer's face swells and settles in a steady rhythm.

*designed · screen · loop*<br>
Suggested methods — camera, motion, audio<br>
Controls — zoom range, beat sync, overshoot amount

### Replay Mirror Pair

A moment from the performance replays on a split frame, one half running slow and the other mirrored. The two halves converge until they overlap into a single shot and the replay ends.

*observed · screen · once*<br>
Suggested methods — camera, time, compositing<br>
Controls — replay delay, mirror count, speed ramp

## Comeback Teasers

Short fragmented previews of a return build anticipation with glimpses, scrambled cuts, countdowns and a final reveal.

### Countdown Shards

A large number breaks along its strokes into bright shards that drift apart. The shards slide back together into a single word before the countdown ends and leave a thin line of light.

*designed · screen · once*<br>
Suggested methods — typography, fracture, motion<br>
Controls — shard count, reform delay, snap speed

### Scrambled Tile Cut

Frames from the coming reveal interleave in a checkerboard of small tiles. The tiles swap places at random, then settle one row at a time into a clear image of a single dancer.

*designed · screen · transition*<br>
Suggested methods — masking, displacement, time<br>
Controls — tile size, scramble rate, settle delay

### Narrow Reveal Strip

A tall strip of the stage opens in the dark and shows a single lit boot. The strip widens a little every few seconds, so the outline is revealed bit by bit before the frame goes black.

*designed · screen · sustained*<br>
Suggested methods — masking, lighting, shadows<br>
Controls — strip width, reveal speed, hold time

### Backwards Memory Teaser

A teaser plays in reverse through memory, and each cut brings back the previous gesture. Every step backward leaves an echo that fades, until the earliest frame sits alone in the center of the screen.

*imagined · screen · transition*<br>
Suggested methods — time, feedback, trails<br>
Controls — rewind speed, memory depth, echo fade

### Heavy Beat Flash

A single heavy beat shakes the frame, and the shake leaves a bright flash that runs across the top edge. The image snaps back into focus on the next bar while the title card stays still.

*designed · screen · once*<br>
Suggested methods — audio, post, distortion<br>
Controls — beat strength, shake decay, flash width

### Dust Map Outline

A dusty floor fills with lines that trace the outline of an unseen stage. The lines grow outward from a footprint, and each filled outline becomes a dim ring that shows the shape of the next venue.

*imagined · scene · transition*<br>
Suggested methods — decals, growth, time<br>
Controls — line speed, dust depth, outline scale

### Empty Stage Blink

An empty stage flashes on and off, and each flash leaves a dancer's silhouette on the curtain for an instant. The silhouettes come faster as the pulse grows until the teaser holds on one still figure.

*designed · scene · reactive*<br>
Suggested methods — lighting, shadows, time<br>
Controls — blink rate, shadow hold, fade speed

### Planet Stage Rise

At planetary scale a ring of stage light rises over a dark horizon like a slow moon. Its glow grows until the ring fills the sky, then narrows to one bright point that hangs above the land.

*imagined · planetary · transition*<br>
Suggested methods — lighting, depth, time<br>
Controls — horizon height, rise speed, ring count

## Sparkle Fountains

Cold sparkle jets rise from stage edges and arc into glittering curtains, with no flame, smoke or heat effects.

### Cold Jet Arc

Cold sparkle jets fire from the edge of the stage and arc up in a fan. Each jet leaves a short glitter trail that fades before the top of its arc.

*designed · scene · once*<br>
Suggested methods — particles, trails, lighting<br>
Controls — jet count, arc height, spark life

### Glitter Curtain Wall

A wide band of sparkle hangs across the stage and sways in a slow breeze. Nearer glitter catches more light than the far layers, so the curtain looks deep and bright without any heat.

*designed · scene · sustained*<br>
Suggested methods — particles, fields, depth<br>
Controls — curtain width, drift speed, sparkle density

### Fountain Rows Chase

Rows of small fountains switch on in sequence across the stage like a running light. Each row sprays for a beat and falls quiet, and the chase loops back to the first row after a short gap.

*designed · scene · loop*<br>
Suggested methods — instancing, animation, time<br>
Controls — row count, chase speed, reset gap

### Sparkle Splash Pool

A sparkle jet lands on the stage floor and splashes into a ring of glitter. The specks bounce and settle into a glowing pool that reflects the lights until the next step crosses it.

*observed · scene · reactive*<br>
Suggested methods — particles, fields, reflection<br>
Controls — splash radius, bounce height, puddle glow

### Glitter Galaxy Spiral

Sparkles drift together into a spiral that turns like a galaxy seen from above. Its arms are made of tiny jets that pulse outward from a bright core and curl back into the spiral as they fall.

*imagined · cosmic · sustained*<br>
Suggested methods — particles, geometry, depth<br>
Controls — spiral arms, spin speed, core glow

### Fountain Runs Backward

Glitter spray falls up from the stage floor and gathers into a tall sheet above the rigging. The sheet then pours back down the same arcs, each sparkle tracing its path in reverse until the floor is dark.

*imagined · scene · transition*<br>
Suggested methods — time, fluids, particles<br>
Controls — reverse speed, return height, pool depth

### Glass Crystal Lattice Rain

Sparkles fall as small crystal shapes that refract the stage lights into thin rainbow spokes. The crystals line up into a lattice above the stage, and each one lights up in turn like a passing signal.

*imagined · scene · sustained*<br>
Suggested methods — refraction, geometry, particles<br>
Controls — lattice pitch, crystal size, spoke count

### Sparkle Ring Burst

A performer raises both arms and a ring of cold sparkle bursts outward from their hands. The ring expands to the edge of the spotlight and fades in a single shimmering sweep.

*designed · body · once*<br>
Suggested methods — particles, geometry, lighting<br>
Controls — ring radius, spark count, fade delay

## Encore Chants

Crowd chants build from one voice to a full arena, shaping light, rhythm and shared pulses into the last call of the night.

### Call and Response Pulse

A single voice calls out a phrase and the arena answers in one rising shout. Each answer pushes a pulse of light outward from the crowd, and the pulse fades before the next call begins.

*observed · scene · reactive*<br>
Suggested methods — audio, lighting, fields<br>
Controls — call length, answer delay, pulse strength

### Chant Ring Expands

A chant starts at the center of the floor and sends out a ring of light with every word. The rings widen across the seats, overlap at the walls and fade into the upper tiers as the chant ends.

*designed · landscape · once*<br>
Suggested methods — audio, fields, lighting<br>
Controls — ring speed, ring count, fade rate

### Seat Wave Chant

Sections of seats rise and sit in time with the chant, each block a beat behind its neighbor. The pattern repeats for the length of the phrase, and the blocks move in a continuous loop around the bowl.

*observed · scene · loop*<br>
Suggested methods — instancing, animation, audio<br>
Controls — seat groups, wave period, sync tolerance

### Words Become Floating Light

Each word of the chant leaves a glowing letter that rises from the crowd and hangs in the air. The letters drift over the seats and fade one by one, leaving the last word lit longest over the stage.

*imagined · scene · transition*<br>
Suggested methods — typography, particles, time<br>
Controls — word size, float height, fade time

### Roof Heartbeat Pump

The whole arena roof swells and sinks with the shared heartbeat of the chant. Its steel ribs bend a little on each pulse, and a faint wave of light moves along the seams in step with the rhythm.

*imagined · landscape · loop*<br>
Suggested methods — displacement, fields, audio<br>
Controls — pump depth, pulse period, roof flex

### Last Chorus Bloom

On the final chorus a bright bloom grows outward from the stage in petal shapes. The petals open across the seats, spread into a golden haze, and hang for a moment before the house lights begin to rise.

*designed · scene · once*<br>
Suggested methods — growth, particles, lighting<br>
Controls — bloom spread, petal count, fade delay

### Chant Echo Sheet

When the chant stops, its voices stay behind as a faint sheet of shapes hanging above the seats. The sheet drifts slowly through the arena, thinning as it rises until the last shimmer reaches the roof.

*imagined · landscape · sustained*<br>
Suggested methods — ribbons, fields, time<br>
Controls — echo length, sheet height, decay rate

### House Lights Rise Slowly

After the encore, the house lights rise in a slow ramp that reveals the crowd row by row. The nearest seats brighten first and the upper tiers appear last, each one lit through a soft haze.

*observed · scene · transition*<br>
Suggested methods — lighting, depth, fields<br>
Controls — ramp speed, reveal depth, bloom size
