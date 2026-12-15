[All domains](../README.md) · [Source data](../domains/rhythm-games.json) · [Contribution guide](../../CONTRIBUTING.md)

# Rhythm and Music Games

Timed notes, judgment feedback and song-long rewards turned into light, motion and color for rhythm and music play.

64 concept briefs. Each suggests a visual event, rendering methods and adjustable controls.

- [Note Highway](#note-highway)
- [Hit Judgments](#hit-judgments)
- [Perfect Timing Bursts](#perfect-timing-bursts)
- [Combo Meters](#combo-meters)
- [Beat Pulses](#beat-pulses)
- [Miss Feedback](#miss-feedback)
- [Song Clear Sequences](#song-clear-sequences)
- [Imagined Rhythm Mechanics](#imagined-rhythm-mechanics)

## Note Highway

Lanes of notes travel toward a judgment line so timing reads as distance, speed and spacing.

### Lane Rush

Notes stream down four bright lanes toward a glowing line at the bottom. Each lane shifts its color as its next note nears the judgment line.

*designed · screen · loop*<br>
Suggested methods — geometry, motion, sprites<br>
Controls — lane count, note speed, lane gap

### Curved Highway

The note track bends like a ribbon of road around a rising wall. Notes slide along the curve and grow larger as they wrap toward the viewer.

*designed · scene · loop*<br>
Suggested methods — geometry, depth, motion<br>
Controls — curve radius, tilt angle, lane spacing

### Hold Tail Ribbon

A long held note stretches into a glowing ribbon whose tail follows the lane. The ribbon tightens and brightens while the player keeps holding it, then frays when released.

*designed · object · sustained*<br>
Suggested methods — ribbons, trails, lighting<br>
Controls — tail length, ribbon width, glow strength

### Stacked Chord Column

Three simultaneous notes stack into a single column that drops through the lanes as one. Their gleam lines up at the judgment line and flashes across all three at once.

*designed · scene · once*<br>
Suggested methods — instancing, lighting, depth<br>
Controls — chord height, stack gap, flash width

### Vanishing Gate Fence

Vertical gates glide into view across the lanes and only open where a note is due. Each gap widens just before its note arrives and seals back shut behind it.

*designed · screen · reactive*<br>
Suggested methods — masking, geometry, animation<br>
Controls — gate count, fence gap, fade time

### Looping Lane Tunnel

The highway wraps into a tunnel whose walls turn over as the song loops. Notes passing the far wall leave echoes that climb back up and reach the judgment ring from above.

*imagined · scene · transition*<br>
Suggested methods — depth, trails, geometry<br>
Controls — tunnel turn, lane twist, note echo

### Notes That Breathe

Each note swells and eases like a slow breath as it travels, with its surface rippling in time. The ripple grows stronger each time the note crosses a bar line.

*imagined · object · reactive*<br>
Suggested methods — displacement, animation, texture<br>
Controls — breath rate, wobble depth, surface grain

### Sky Highway

The note lanes run across a sea of clouds that parts where each note passes. Beyond the judgment line the clouds close in tufts, leaving a clear path of light.

*imagined · landscape · sustained*<br>
Suggested methods — volumes, refraction, depth<br>
Controls — cloud depth, lane slope, horizon glow

## Hit Judgments

Each strike against the judgment line flashes a verdict whose color, shape and motion match how close the timing was.

### Verdict Stamp

A verdict word slams onto the judgment line at the moment of impact. It tilts a few degrees, holds for a beat and then dissolves into a faint, fading outline.

*designed · screen · once*<br>
Suggested methods — typography, sprites, motion<br>
Controls — stamp size, hold time, tilt angle

### Early Late Arrow

A small arrow points back along the lane when a strike lands early, and points forward when it lands late. It flashes once beside the line and then falls away.

*designed · object · once*<br>
Suggested methods — sprites, motion, color<br>
Controls — arrow angle, offset size, flash time

### Timing Needle

A thin needle sweeps across a curved dial each time a note is struck. It lands on the center mark for a precise hit and trembles to one side for a looser one.

*designed · screen · reactive*<br>
Suggested methods — motion, sprites, geometry<br>
Controls — needle length, dial arc, settle time

### Judgment Ring Shatter

A glowing ring around the judgment line cracks into bright shards when a note is hit cleanly. The shards fly outward and fade in a fan, leaving the ring whole again.

*designed · object · once*<br>
Suggested methods — fracture, sprites, lighting<br>
Controls — shard count, ring radius, shard speed

### Afterimage Stripe

Every hit leaves a short afterimage stripe behind the lane. The stripe's color shifts by judgment, and a poor hit leaves one that fades faster than the rest.

*designed · object · sustained*<br>
Suggested methods — trails, compositing, color<br>
Controls — trail length, fade curve, stripe count

### Verdict Color Wash

Each judgment tints the whole screen for a moment, from clean white for a perfect strike to muddy amber for a stumble. The wash drains away over a fraction of a second as the next note approaches.

*designed · screen · reactive*<br>
Suggested methods — color, lighting, post<br>
Controls — wash strength, tint shift, fade time

### Hit Spark Count

A strike throws out a small fan of sparks along the lane. The count and spread grow with the judgment, so a clean hit bursts wider than a barely-caught one.

*designed · object · once*<br>
Suggested methods — particles, motion, instancing<br>
Controls — spark count, spark spread, spark life

### Judgment Inside Glass

Each strike drops a bead of light into a glass slab over the judgment line. The bead bends as it sinks, and its path through the glass shows how early or late it was.

*imagined · object · reactive*<br>
Suggested methods — refraction, depth, lighting<br>
Controls — glass thickness, bend strength, inner glow

## Perfect Timing Bursts

Flawless strikes release bright bursts whose size, spread and afterglow reward precision without drowning the lane.

### Perfect Starburst

A flawless strike blooms into a starburst with a crisp white core. Thin rays race outward from the core in an even ring, then slow and fade as the next note slides in.

*designed · object · once*<br>
Suggested methods — particles, lighting, motion<br>
Controls — ray count, burst radius, flare time

### Gold Petal Fan

A perfect hit unfolds a fan of gold petals that spreads from the lane. Petals flip edge-on as they rise and catch the light in a shimmer that lasts a moment.

*designed · object · once*<br>
Suggested methods — sprites, motion, color<br>
Controls — petal count, unfold speed, gold tint

### Ring Shock Pair

Two flat rings of light expand from a perfect strike and warp the air beneath them. The inner ring fades first while the outer one keeps bending the lane lines as it passes.

*designed · scene · once*<br>
Suggested methods — geometry, lighting, distortion<br>
Controls — ring count, wave speed, warp strength

### Afterglow Lantern

A perfect hit lights a soft lantern above the judgment line that stays warm for several beats. Its glow rises slowly and drifts across the lane as the sustain notes pass beneath it.

*designed · object · sustained*<br>
Suggested methods — lighting, volumes, fields<br>
Controls — glow radius, fade curve, core brightness

### Perfect Streak Shimmer

Consecutive flawless hits lay a faint shimmer across the playfield. Each new perfect adds one more grain of light until the whole field glitters in fine, drifting noise.

*designed · screen · reactive*<br>
Suggested methods — noise, lighting, post<br>
Controls — shimmer grain, streak length, pulse rate

### Spiral Confetti Burst

A perfect hit at a chord launches a spiral of paper-thin confetti. Each piece spins toward the camera, turns flat to catch the light and drifts down past the lanes.

*designed · scene · once*<br>
Suggested methods — particles, motion, depth<br>
Controls — confetti count, spiral turns, burst speed

### Time Stops at Perfect

A flawless strike freezes the lanes for a heartbeat while light blooms outward across the frame. When motion resumes, the notes arrive stacked in a bright, slightly compressed line.

*imagined · screen · transition*<br>
Suggested methods — time, lighting, feedback<br>
Controls — freeze length, bloom radius, resume speed

### Prism Burst Chamber

A perfect strike cracks a faceted crystal chamber and splits a single white beam into a rainbow of colored facets. Each facet slides out along its own lane and folds back into the chamber's far wall.

*imagined · object · once*<br>
Suggested methods — refraction, lighting, instancing<br>
Controls — facet count, split angle, chamber depth

## Combo Meters

Runs of successful hits fill a meter whose glow, rings and overflow show how long the streak has held.

### Glow Column Meter

A tall column beside the lane fills with light as each hit lands. The top edge brightens into a sharp line whose height matches the current run.

*designed · object · sustained*<br>
Suggested methods — lighting, volumes, animation<br>
Controls — column height, glow band, fill speed

### Combo Ring Stack

Concentric rings stack around the lane center, adding one each time the combo grows. The newest ring snaps into place with a bright edge while older rings sink slightly.

*designed · object · sustained*<br>
Suggested methods — geometry, lighting, depth<br>
Controls — ring count, ring gap, tilt angle

### Overflow Waterfall

When the meter overflows it spills over the top of the screen as a bright waterfall of light. The falling sheet thins into separate strands that land on the lanes and carry the glow downward.

*designed · scene · sustained*<br>
Suggested methods — fluids, ribbons, lighting<br>
Controls — overflow width, flow speed, spill glow

### Streak Flame Tongue

A combo counter becomes a small flame whose tongues rise as the streak builds. Each missed beat knocks a few tongues flat, and the flame keeps burning on the remaining ones.

*designed · object · sustained*<br>
Suggested methods — fields, lighting, noise<br>
Controls — flame height, flicker rate, tongue count

### Multiplier Lattice

A grid of glowing cells behind the lanes lights up one more row per multiplier step. The lit rows pulse together on each beat and dim again between hits.

*designed · scene · loop*<br>
Suggested methods — geometry, lighting, instancing<br>
Controls — cell count, pulse period, grid tilt

### Counter Odometer

The combo count rolls over on a column of digits, each wheel turning as its own number changes. The units wheel spins fast while the hundreds wheel moves only when a rollover carries into it.

*designed · object · reactive*<br>
Suggested methods — typography, motion, animation<br>
Controls — digit height, roll speed, settle time

### Meter as Weather Front

The combo meter is a weather front rising over the playfield. Each hit adds a layer of cloud, and a long streak charges the sky until a slow sheet of light flickers between the layers.

*imagined · landscape · sustained*<br>
Suggested methods — volumes, fields, depth<br>
Controls — cloud layer, storm charge, rain delay

### Meter as Breathing Sphere

The combo meter is a glass sphere that swells with each hit and shrinks after a miss. Light inside it refracts into layered shells, and the shells slowly breathe in and out as the streak continues.

*imagined · object · loop*<br>
Suggested methods — volumes, refraction, animation<br>
Controls — sphere radius, shell clarity, breath rate

## Beat Pulses

Each beat sends a visible pulse through the scene, so tempo can be seen as well as heard.

### Metronome Frame

A thin frame around the playfield brightens on every beat and fades before the next one. Its corners flare on the downbeat, so the start of each bar is visible at a glance.

*designed · screen · loop*<br>
Suggested methods — sprites, lighting, geometry<br>
Controls — frame width, pulse length, pulse hue

### Floor Lane Lights

Light tiles under each lane flash in sequence with the beat, marching across the track. Between pulses the tiles drop to a dim tint that keeps the lanes readable.

*designed · scene · loop*<br>
Suggested methods — lighting, reflection, color<br>
Controls — lane width, flash decay, tile count

### Expanding Beat Ring

A thin ring expands from the judgment line on every beat and dissolves at the edge of the playfield. Each ring carries slightly more distortion than the one before, so the pulse seems to gather strength.

*designed · object · loop*<br>
Suggested methods — geometry, distortion, motion<br>
Controls — ring speed, ring width, fade length

### Downbeat Dust Plume

On each downbeat a soft plume of dust lifts from the floor beneath the lanes. It hangs in the spotlight for a moment before drifting back down through the notes.

*designed · scene · reactive*<br>
Suggested methods — particles, displacement, lighting<br>
Controls — plume density, lift height, settle time

### Beat Grid Ripple

A grid floor stretches to the horizon beneath the lanes. Each beat sends a ripple across its intersections, bowing the lines as it passes and letting them settle flat behind it.

*designed · landscape · loop*<br>
Suggested methods — distortion, displacement, depth<br>
Controls — ripple count, grid tilt, ripple speed

### Snare Flash Edge

Every snare hit flashes a narrow stripe along the left and right edges of the screen. The stripes fade quickly, and a missed snare leaves the edge dark for one beat.

*designed · screen · reactive*<br>
Suggested methods — lighting, masking, post<br>
Controls — edge width, flash length, edge hue

### Beat Tide Under Ice

Each beat lifts a tide of light beneath a sheet of clear ice. The sheet bends the surge into long bright arcs, and the arcs roll back down into the dark water before the next beat.

*imagined · landscape · loop*<br>
Suggested methods — refraction, fluids, depth<br>
Controls — tide height, ice clarity, wave period

### Heartbeat Filament

A slack filament hangs in the middle of the screen and tightens on every beat. Between beats it sags into loose loops, and each tightening sends a bright pulse racing along its length.

*imagined · object · loop*<br>
Suggested methods — ribbons, animation, lighting<br>
Controls — filament count, pulse rate, slack length

## Miss Feedback

Missed notes answer with a clear, readable failure that dims, cracks or drains without punishing the eye.

### Grey Ghost Note

A missed note drains to a flat gray and trails a short smear as it passes the line. The ghost slides out of the lane and dissolves before it reaches the bottom of the screen.

*designed · object · once*<br>
Suggested methods — color, trails, compositing<br>
Controls — fade time, trail length, grey level

### Cracked Lane Glass

A miss spiders a crack across the lane glass beneath the judgment line. The crack glows faintly for a moment, then the glow fades while the lines stay visible as a warning.

*designed · screen · once*<br>
Suggested methods — fracture, decals, lighting<br>
Controls — crack count, crack spread, glow loss

### Dropped Disc Scatter

A missed beat makes the note's disc slip from its lane and shatter on the floor of the playfield. Its shards skid outward in short arcs and settle in a dull, scattered pattern.

*designed · object · once*<br>
Suggested methods — fracture, particles, displacement<br>
Controls — shard count, scatter radius, drop speed

### Stumble Shake

A missed beat jolts the performer's whole rig sideways for a moment. The motion decays in fast, shrinking swings until the figure rejoins the rhythm on the next step.

*designed · body · reactive*<br>
Suggested methods — displacement, motion, time<br>
Controls — shake amplitude, shake decay, stumble angle

### Static Snow Frame

A miss floods the playfield with a burst of static that hides the lanes for a heartbeat. Clean grain thins out row by row, and the notes reappear in the order they were struck.

*designed · screen · reactive*<br>
Suggested methods — noise, color, masking<br>
Controls — grain level, snow spread, clear time

### Lane Goes Quiet

When a lane misses several notes in a row its light drops out and a shadow crawls across the floor. The shadow stretches toward the next hit point and retreats as soon as a note is caught.

*designed · scene · once*<br>
Suggested methods — lighting, shadows, fields<br>
Controls — dim depth, fall speed, shadow length

### Rewinding Ghost Trail

A missed note rewinds along its own path, leaving a trail of faint copies behind it. Each copy shows the moment it might have been caught, then the trail collapses back into the empty lane.

*imagined · object · transition*<br>
Suggested methods — time, trails, feedback<br>
Controls — rewind length, trail count, replay speed

### Sound Drains to Ink

A missed beat drains the music's colors into a pool of ink that spreads across the lanes. The ink sinks slowly into the floor and leaves clear water behind as the next phrase begins.

*imagined · scene · transition*<br>
Suggested methods — fluids, color, distortion<br>
Controls — ink spread, drain rate, clear delay

## Song Clear Sequences

A finished track closes with rising light, sweeping rings and a final reveal that marks how the run went.

### Curtain of Rising Light

When the last note lands, a curtain of light rises from the bottom of the screen to cover the lanes. It stops a little above the top edge and holds there while the score appears behind it.

*designed · scene · transition*<br>
Suggested methods — lighting, masking, motion<br>
Controls — curtain speed, light height, hold time

### Ring Sweep Finale

Concentric rings sweep outward from the final note, one after another. Each ring lights the lanes it crosses and fades as the next one overtakes it.

*designed · screen · once*<br>
Suggested methods — geometry, motion, lighting<br>
Controls — ring count, sweep speed, ring glow

### Stamped Result Card

A clear card drops onto the screen and a rank stamp hammers into its center. The stamp flashes a bright ring around the letter as the card settles to its final angle.

*designed · object · once*<br>
Suggested methods — typography, lighting, motion<br>
Controls — card tilt, stamp speed, flash glow

### Lanes Fold into Ribbon

The lanes gather into a few wide ribbons that fold over one another like cloth. Each ribbon carries a glowing thread of the song's last phrase as it sweeps out of view.

*designed · screen · transition*<br>
Suggested methods — ribbons, motion, depth<br>
Controls — fold width, ribbon count, fold speed

### Confetti Ceiling Drop

Thousands of small tiles fall from above the playfield in a dense, shimmering sheet. They turn at different speeds as they descend, catching light until the screen is covered in bright specks.

*designed · scene · once*<br>
Suggested methods — particles, motion, depth<br>
Controls — drop count, fall speed, spin rate

### Afterglow Bloom

The final chord leaves a soft bloom that spreads over the whole frame. Feedback echoes keep it alive for several seconds, each echo a little smaller and cooler than the last.

*designed · screen · sustained*<br>
Suggested methods — lighting, compositing, feedback<br>
Controls — glow radius, bloom decay, trail count

### Hit Map Mosaic

The hits from the song assemble into a mosaic, one tile per note. Each tile takes the color of its judgment, so the finished picture shows the run's rhythm as a pattern.

*designed · screen · once*<br>
Suggested methods — instancing, color, geometry<br>
Controls — tile count, tile spacing, color spread

### Stage Folds Into Sky

The finished song folds the stage upward until the lanes become a ladder of lit stars. Each rung holds one hit from the run, and the ladder climbs into a night sky.

*imagined · landscape · transition*<br>
Suggested methods — geometry, depth, motion<br>
Controls — fold height, star count, climb speed

## Imagined Rhythm Mechanics

Speculative rhythm systems let time bend, notes fold into shapes and the music answers the player's own motion.

### Time Reversed Lanes

Halfway through the song the lanes flip and notes rise toward a judgment line placed at the top. Each note slows as it reverses, so the player meets each one from the far end.

*imagined · screen · transition*<br>
Suggested methods — time, motion, depth<br>
Controls — reverse speed, lane count, flip delay

### Origami Note Crane

A note is a sheet of paper that folds itself into a crane as it nears the line. Each crease lights up in sequence, and the crane opens back into a flat sheet the moment it is struck.

*imagined · object · sustained*<br>
Suggested methods — meshes, geometry, animation<br>
Controls — fold count, crease depth, unfold speed

### Gravity Beat Sled

A glowing sled rides down a slope whose angle is set by the rhythm. On each beat the slope tilts, and the sled leaves a trail that bends with every turn of the track.

*imagined · object · loop*<br>
Suggested methods — motion, trails, fields<br>
Controls — slope angle, sled speed, trail length

### Mirror Lane Duet

The lanes mirror themselves across a glassy floor, and each note struck on top is answered by its reflection below. When the player stops hitting, the reflection walks forward alone and strikes the line itself.

*imagined · scene · reactive*<br>
Suggested methods — reflection, shadows, depth<br>
Controls — mirror offset, echo delay, shadow split

### Body Sets the Tempo

A dancer's arm sweep sets the pace for the next bar. The path of the motion leaves a glowing arc in the air, and the notes arrive exactly where the arc ends.

*imagined · body · reactive*<br>
Suggested methods — motion, camera, animation<br>
Controls — sweep arc, glow trail, bar length

### Notes That Split Like Cells

A single note divides into two smaller notes that drift apart along the lane. Each pair reconnects at the judgment line, and a strike on the joined form merges them into one bright cell.

*imagined · micro · loop*<br>
Suggested methods — growth, instancing, geometry<br>
Controls — split rate, cell size, merge delay

### Rests Become Dark Matter

Empty beats in the chart open as dark voids that pull the surrounding lanes inward. Light from the lanes bends around each void, and the voids shrink as the next note fills the gap.

*imagined · cosmic · sustained*<br>
Suggested methods — depth, lighting, noise<br>
Controls — rest length, void radius, star glow

### Bar Lines Become Weather

Each bar line grows into a band of cloud that circles the planet-sized playfield. The clouds swirl faster as the tempo rises, and every downbeat drops a bolt of light through the bands.

*imagined · planetary · loop*<br>
Suggested methods — volumes, fields, motion<br>
Controls — bar spacing, storm speed, cell count
