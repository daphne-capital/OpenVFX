[All domains](../README.md) · [Source data](../domains/projectiles.json) · [Contribution guide](../../CONTRIBUTING.md)

# Projectiles and Ballistics

Objects in flight reveal their paths, wakes and marks, from a fletched arrow to a bolt of magic that curls back toward its caster.

64 concept briefs. Each suggests a visual event, rendering methods and adjustable controls.

- [Arrow Flight](#arrow-flight)
- [Thrown Arcs](#thrown-arcs)
- [Rockets and Homing](#rockets-and-homing)
- [Tracers and Sight Lines](#tracers-and-sight-lines)
- [Magic Bolts](#magic-bolts)
- [Near Misses](#near-misses)
- [Penetration](#penetration)
- [Ballistics Beyond Sight](#ballistics-beyond-sight)

## Arrow Flight

Follow shafts and fletching from the bow string to the ground, letting wind, spin and drag show in the path.

### Feather Spin

A shaft leaves the string and its feathers begin to turn, slowly at first and then in a blur. A pale dust trail hangs in the air behind it and fades once the spin settles.

*observed · object · sustained*<br>
Suggested methods — animation, trails, motion<br>
Controls — feather pitch, spin rate, trail fade

### Crosswind Drift

A long arrow rises over a grassy hill and is pushed sideways by a gust. Its arc bends into a curve while the camera follows the shadow sliding across the slope.

*observed · landscape · once*<br>
Suggested methods — geometry, motion, camera<br>
Controls — wind speed, arc height, drift angle

### Nocking Ring

The bowstring slides back to the anchor point while the shaft rises into a straight line. A thin ring of light around the nock tightens to a point as the arrow locks into place.

*designed · micro · transition*<br>
Suggested methods — geometry, depth, motion<br>
Controls — string tension, shaft length, draw length

### Arrow Through Rain

A fast arrow cuts through a column of falling rain and splits each drop into a glittering fan. The droplets part around the shaft and close again in a soft shimmer behind it.

*observed · scene · sustained*<br>
Suggested methods — particles, scattering, displacement<br>
Controls — rain density, shaft speed, splash radius

### Shadow Ahead of the Shaft

A shaft flies low over a sunlit meadow, and its dark shadow runs ahead of the arrow along the grass. Where the shaft dips, the shadow reaches the ground first and waits for the arrow.

*inferred · landscape · sustained*<br>
Suggested methods — shadows, geometry, motion<br>
Controls — dip angle, sun height, grass length

### Whistle Arrow Rings

A whistle-tipped arrow leaves a ring of pale light behind each turn of its shaft. The rings pulse in time with the note and spread outward until the flight ends.

*designed · object · loop*<br>
Suggested methods — ribbons, audio, animation<br>
Controls — ring spacing, note pitch, pulse rate

### Grey Morning Shot

An arrow flies out of a grey morning fog and leaves a cone of clear air around it. The fog closes back in behind, and the shaft shrinks to a dot before it vanishes.

*observed · landscape · once*<br>
Suggested methods — depth, scattering, lighting<br>
Controls — fog density, clear radius, fade distance

### Rapid Nock Loop

Three arrows are nocked, loosed and reset in one repeating motion. Each shaft leaves a short bright streak, and the streaks fan into a single arc before the cycle restarts.

*designed · object · loop*<br>
Suggested methods — animation, time, motion<br>
Controls — nock speed, streak length, reset gap

## Thrown Arcs

Trace tossed things from the hand to the ground, letting their spin, weight and height decide where they land.

### Coin Toss Tumble

A coin flips up from a thumb and turns over on its edge, catching light on each face. At the top of the arc it slows, then drops into a palm that closes around it.

*observed · object · once*<br>
Suggested methods — animation, lighting, motion<br>
Controls — spin count, toss height, catch delay

### Grenade Lob Arc

A lobbed canister rises in a high parabola above a walled yard, its dotted path glowing faintly. At the apex it tilts, then drops past the far side of the wall and rolls out of sight.

*designed · scene · once*<br>
Suggested methods — trails, geometry, shadows<br>
Controls — throw speed, arc height, wall clearance

### Boomerang Return

A wooden boomerang leaves the hand and carves a wide oval across an open plain. It curves back on a tilting path and drops into a catching hand while the camera circles.

*observed · landscape · loop*<br>
Suggested methods — trails, motion, camera<br>
Controls — blade angle, return radius, catch height

### Stone Skip Path

A flat stone skims across still water and leaves a row of rings that widen with each bounce. Every touch tilts the stone a little higher above the surface before it sinks.

*observed · landscape · sustained*<br>
Suggested methods — fluids, depth, ribbons<br>
Controls — skip count, stone tilt, ring spacing

### Dropped Feather Spiral

A feather released from the fingers spirals toward the floor as air pushes unevenly on one vane. The spiral tightens as the feather nears the ground and settles flat on the boards.

*inferred · object · transition*<br>
Suggested methods — geometry, motion, time<br>
Controls — drop height, spin tilt, spiral tightness

### Juggling Parabolas

Three balls rise and fall in a steady cascade, each one crossing the gap between two hands. Each parabola leaves a faint line that stays visible for a single beat before it fades.

*designed · object · loop*<br>
Suggested methods — geometry, motion, time<br>
Controls — throw count, hand gap, peak height

### Knife Spin Flight

A knife leaves the hand turning, and its blade flashes once for every revolution. The handle slowly rotates into view and points straight at the wall before the flight ends.

*observed · object · once*<br>
Suggested methods — motion, animation, lighting<br>
Controls — blade length, turn count, handle glint

### Ball That Forgets Gravity

A thrown ball rises in a steady line and stops falling once it passes the top of the tree. It hangs there, held by a field that exists only above the branch, until a gust pushes it on.

*imagined · scene · reactive*<br>
Suggested methods — geometry, fields, motion<br>
Controls — launch speed, gravity fade, settle height

## Rockets and Homing

Follow powered flight from the launch pad to a moving target, where exhaust, guidance and heat show what the missile is doing.

### Launch Pad Plume

A rocket lifts from the pad and a column of white steam bursts out sideways from its base. The steam billows and thins as the rocket climbs clear of the launch tower.

*observed · scene · transition*<br>
Suggested methods — particles, fluids, lighting<br>
Controls — plume width, lift speed, steam bloom

### Staging Flare Drop

A spent booster falls away from a rocket while its exhaust is still lit. Its flame cuts out at once, and the upper stage carries on along a clean, thinner trail.

*inferred · scene · once*<br>
Suggested methods — particles, trails, lighting<br>
Controls — stage gap, flame cutoff, trail thickness

### Guidance Lock Wobble

A targeting reticle locks onto a drifting drone and the missile heading corrects with a small wobble. The reticle tightens as the track bends toward the center of the rings.

*designed · screen · reactive*<br>
Suggested methods — geometry, noise, color<br>
Controls — lock radius, jitter rate, ring pulse

### Homing Curve Dodge

A homing missile banks hard to match a fleeing jet across a valley. Its track steepens into a tight curve, then straightens as the jet dives behind a ridge.

*designed · landscape · reactive*<br>
Suggested methods — trails, fields, motion<br>
Controls — turn rate, target speed, dodge angle

### Smoke Corkscrew

A missile leaves a corkscrew of white smoke behind its engine path. The spiral loosens near the top and the tail stretches thin across a sunlit sky.

*observed · object · sustained*<br>
Suggested methods — particles, fluids, lighting<br>
Controls — spiral pitch, smoke density, tail length

### Canard Fin Flicker

Small fins near the nose of a missile flip back and forth in quick jerks as it corrects. Their flat faces catch sunlight in a repeating flash that follows each small correction.

*observed · object · loop*<br>
Suggested methods — animation, lighting, depth<br>
Controls — flick rate, fin angle, flash width

### Lost Lock Drift

When the signal drops, the missile slides into a long straight drift and its tail begins to fade. The trail smears into a soft grey band before the flight path dissolves into the sky.

*inferred · landscape · transition*<br>
Suggested methods — trails, noise, motion<br>
Controls — signal loss, drift length, trail smear

### Plume Ring Orbit

A rocket hangs above a planet while its exhaust curls back and rejoins the nozzle. The plume becomes a ring that circles the engine, and each lap sends a bright pulse around it again.

*imagined · cosmic · loop*<br>
Suggested methods — fluids, fields, geometry<br>
Controls — ring radius, orbit speed, pulse gap

## Tracers and Sight Lines

Streaks of light and thin predicted lines show where a shot has been, where it is headed and how far its glow carries.

### Tracer Stitch

A line of tracer rounds streams across a dark field, each one leaving a glowing dash. The dashes fade in sequence, so the stitched line reads as one moving thread.

*observed · scene · sustained*<br>
Suggested methods — trails, color, motion<br>
Controls — round spacing, glow length, fade order

### Sight Line Dots

A dotted prediction line grows out of the cursor as the aim is pulled back. Each dot brightens when its path clears a wall and dims when it passes into shadow.

*designed · screen · reactive*<br>
Suggested methods — data, geometry, color<br>
Controls — aim angle, dot spacing, clear glow

### Glow Fade Behind

A night streak leaves a long glow that lingers and dims with distance. Its brightest point races ahead while the faded light it left behind slowly drifts apart.

*observed · scene · sustained*<br>
Suggested methods — trails, depth, lighting<br>
Controls — streak speed, glow radius, fade distance

### Phosphor Sweep Line

A bright dash crosses a radar display and leaves a sharp green line behind it. The line dims to nothing over a few frames as the sweep moves past it.

*designed · screen · transition*<br>
Suggested methods — trails, color, time<br>
Controls — sweep speed, line decay, trace width

### Lens Flare Streak

A passing shot leaves a sharp streak through the lens and throws a row of pale flares. Each flare drifts across the frame and fades as the streak leaves the edge.

*observed · screen · once*<br>
Suggested methods — lighting, camera, trails<br>
Controls — streak angle, flare count, edge fade

### Predicted Landing Ring

A targeting ring appears on the ground where a falling shot is predicted to land. The ring shrinks as the shot closes in and fills solid just before it arrives.

*designed · landscape · reactive*<br>
Suggested methods — geometry, color, data<br>
Controls — drop height, ring width, fill timing

### Afterimage of a Pass

A quick arrow leaves an afterimage on the viewer's eye, a faint trace that lingers after the shaft has gone. The trace shifts color as the shaft moves from sunlight into shade.

*observed · body · sustained*<br>
Suggested methods — color, motion, depth<br>
Controls — eye lag, pass speed, tint shift

### Line That Remembers

A bright tracer crosses the screen and leaves a line that stays where it was drawn. Each loop the frozen line fades a little while the new streak drags it back to full brightness.

*imagined · screen · loop*<br>
Suggested methods — time, trails, feedback<br>
Controls — ghost count, fade rate, restore glow

## Magic Bolts

Spell bolts carry color, weight and intent, bending around corners, splitting into shards and returning to the caster who sent them.

### Bolt Orbit Around Pillar

A glowing violet bolt circles a stone pillar before it leaves for the far wall. Its trail loops once around the column and then straightens into a bright line.

*designed · scene · loop*<br>
Suggested methods — trails, fields, lighting<br>
Controls — orbit radius, trail glow, lap count

### Shard Split

A magic bolt breaks into three smaller shards when it meets the first blue rune. Each shard takes its own curved path and carries a thin tail of matching light.

*designed · object · reactive*<br>
Suggested methods — particles, geometry, color<br>
Controls — split count, shard spread, tail length

### Returning Bolt

A bolt flies out, curves around a wall and returns to the caster's hand. Its trail grows brighter each time the bolt passes the same narrow gap.

*designed · scene · loop*<br>
Suggested methods — motion, trails, feedback<br>
Controls — return curve, trail brightness, wall gap

### Mana Tether Bolt

A gold thread runs from a caster's wrist to a bolt still in flight. The thread thins as the bolt pulls away and snaps when the bolt finally reaches its target.

*inferred · body · sustained*<br>
Suggested methods — trails, lighting, motion<br>
Controls — tether thickness, pull rate, snap threshold

### Bolt Weight Lag

A heavy bolt leaves the staff and a faint lag ripples through the air behind it. The disturbed air warps and then settles back into place once the bolt has passed.

*designed · object · transition*<br>
Suggested methods — motion, displacement, noise<br>
Controls — bolt mass, wake width, settle time

### Runes Guide Bolt

Small runes drift beside a bolt and nudge it back on course when it tilts away. Each rune flares as the bolt passes and dims as the next rune takes its place.

*designed · object · reactive*<br>
Suggested methods — fields, lighting, sdf<br>
Controls — rune count, guide strength, glow decay

### Hovering Bolt Choice

A bolt stops mid-air, hangs for a breath and then slides sideways into a new path. Its light dims while it waits and brightens again once it chooses a direction.

*imagined · scene · once*<br>
Suggested methods — motion, time, color<br>
Controls — hover length, choice count, branch glow

### Bolt Made of Night

A bolt of pure darkness cuts across the screen and erases the stars in its path. The gap it leaves refills slowly with stars drawn in from the far side of the frame.

*imagined · screen · sustained*<br>
Suggested methods — color, noise, compositing<br>
Controls — void width, star refill, edge softness

## Near Misses

Show the air, grass, dust and surfaces around a projectile that passes without touching them, so the miss is as visible as a hit.

### Grass Bowing Past

A shaft passes just above a meadow and the grass heads bend away into a clean lane. The lane closes slowly behind the arrow and the blades spring back in a rolling wave.

*observed · landscape · transition*<br>
Suggested methods — displacement, noise, motion<br>
Controls — pass height, lane width, spring rate

### Dust Shear Line

A fast round passes close to a dusty road and shears a thin groove through the cloud. The groove fills back in from both sides until only a clean line of stillness remains.

*observed · scene · once*<br>
Suggested methods — fluids, distortion, depth<br>
Controls — shear speed, groove depth, refill rate

### Hair Lift Pass

A bolt passes close to a face and lifts a few loose strands in a sudden draft. The strands settle back as the air calms and the shaft's shadow crosses the cheek.

*observed · body · sustained*<br>
Suggested methods — displacement, noise, shadows<br>
Controls — draft strength, strand count, settle time

### Leaf Wake Eddy

A thrown spear slices past a cluster of leaves and sets up a small eddy of swirling debris. The eddy spins fast for a beat and then breaks apart as the leaves drift down.

*inferred · scene · sustained*<br>
Suggested methods — fluids, motion, particles<br>
Controls — eddy speed, debris count, breakup rate

### Window Glass Hum

A passing projectile sets a pane of glass vibrating so the reflected sky wobbles. The ripples spread out from the wobble point and fade once the pane is still again.

*designed · object · loop*<br>
Suggested methods — reflection, distortion, motion<br>
Controls — pane tension, ripple speed, reflection width

### Pressure Ring Ghost

Along the flight path a faint pale ring marks where the air was pushed aside. Each ring fades in a fraction of a second, leaving a clear lane through the drifting mist.

*inferred · scene · loop*<br>
Suggested methods — distortion, depth, fields<br>
Controls — ring count, fade time, lane clearance

### Pond Skim Miss

A bolt misses a pond and dips its tip into the surface, leaving one narrow splash. The reflection of the sky bends toward the splash and then straightens out.

*observed · landscape · once*<br>
Suggested methods — fluids, reflection, displacement<br>
Controls — dip depth, splash width, reflection bend

### Cosmic Near Miss

A comet-like rock slips past a ringed moon at close range. Its ring particles lean toward the path and then relax back into their old orbit.

*imagined · cosmic · transition*<br>
Suggested methods — fields, lighting, distortion<br>
Controls — pass distance, ring lean, relax time

## Penetration

Follow a projectile through paper, water, glass, foam and cloth, showing how each layer slows it, bends it and leaves a channel.

### Paper Stack Channel

A thin dart pierces a stack of paper and leaves a neat tunnel through each sheet. The holes shift slightly as the dart passes, then their edges close into a tight line.

*observed · object · once*<br>
Suggested methods — displacement, fracture, depth<br>
Controls — sheet count, channel width, edge curl

### Water Column Slowdown

A dense pellet drops into a clear tank and bores a narrow cavity under the surface. The cavity narrows and collapses behind the pellet as it loses speed and stops.

*observed · scene · sustained*<br>
Suggested methods — fluids, motion, refraction<br>
Controls — drop depth, cavity width, collapse rate

### Glass Layer Rainbow

A bolt of light passes through a stack of colored panes and bends a little at each surface. Its tint changes with every layer until it leaves as a thin rainbow fan.

*observed · object · transition*<br>
Suggested methods — refraction, color, depth<br>
Controls — pane count, tint shift, bend angle

### Foam Slowing Track

A blunt dart pushes into a block of foam and presses its cells into a long funnel. The funnel tightens as the dart slows, then relaxes into soft foam once it stops.

*designed · object · transition*<br>
Suggested methods — motion, texture, displacement<br>
Controls — dart bluntness, funnel depth, recovery time

### Cloth Ripple Pass

A thrown stone passes through a hanging sheet and leaves a bulging ripple that slides along the cloth. The ripple flattens as it moves toward the edge and then disappears completely.

*observed · scene · once*<br>
Suggested methods — displacement, noise, shadows<br>
Controls — cloth tension, ripple height, edge speed

### Sand Plume Dig

A heavy bolt plunges into dry sand and throws a fan of grains into the air. The grains land in a ring around a narrow shaft that slowly collapses inward.

*observed · landscape · sustained*<br>
Suggested methods — particles, fluids, depth<br>
Controls — grain size, plume height, shaft width

### Wall Window Replay

A dart punches through a plaster wall and leaves a round window glowing in the surface. The window replays the dart's path in a continuous loop as the camera drifts around it.

*designed · object · loop*<br>
Suggested methods — masking, depth, camera<br>
Controls — window size, replay speed, plaster glow

### Needle Through Its Shadow

A needle pushes into a solid cube and emerges from its own shadow on the same face. The cube's surface folds inward along the path so the needle never seems to leave.

*imagined · object · loop*<br>
Suggested methods — geometry, masking, shadows<br>
Controls — cube size, fold depth, shadow offset

## Ballistics Beyond Sight

Projectiles that follow rules no human has seen, from paths that run backward in time to shots that fold through space.

### Arrow Flying Backward

An arrow lands in a target and then slides out of the wood, flying back toward the bow. The string draws itself on the way, and each feather reverses its spin until the arrow is held again.

*imagined · scene · loop*<br>
Suggested methods — time, motion, animation<br>
Controls — reverse speed, string pull, spin reversal

### Stone That Lands First

A stone is tossed and its shadow touches the ground before the stone even leaves the hand. The stone then arrives at the shadow's point and sinks into it with a soft, silent settle.

*imagined · landscape · reactive*<br>
Suggested methods — time, trails, geometry<br>
Controls — shadow lead, throw speed, lead time

### Curved Space Shot

A small bolt crosses a starfield on a path that folds back over its own line. Each lap it passes beside its earlier self, and distant stars bend toward every crossing.

*imagined · cosmic · sustained*<br>
Suggested methods — geometry, fields, distortion<br>
Controls — fold count, lap spacing, star bend

### Projectile Cage Copies

A projectile leaves a copy of its path each time it crosses a sensor line. The copies continue in parallel until the lines weave a wide cage across the screen.

*designed · screen · reactive*<br>
Suggested methods — feedback, motion, data<br>
Controls — sensor count, copy spacing, weave density

### Mirror Bolt Trade

A bolt of light enters a shield and leaves the back as a glowing bolt of the opposite color. The two colors trade places along the path and swap back again on each loop.

*designed · body · loop*<br>
Suggested methods — reflection, refraction, color<br>
Controls — shield width, trade rate, swap color

### Unlit Projectile

A dart glows brightly in the air, but its light never reaches its own shadow. That shadow grows darker than the surrounding dusk until the dart finally touches ground.

*imagined · object · transition*<br>
Suggested methods — shadows, lighting, masking<br>
Controls — glow strength, shadow depth, ground contact

### Flight Through Yesterday

A thrown bottle vanishes at the top of its arc and reappears a second earlier at the throw. The earlier path repeats as a faint outline behind the bright bottle until both meet.

*imagined · scene · once*<br>
Suggested methods — time, motion, depth<br>
Controls — rewind length, ghost opacity, arc height

### Arrow Waterfall

Arrows rise from a lake and form a glittering waterfall that falls back into the sky. Each arrow turns in midair to point at the same invisible target on the horizon.

*designed · landscape · sustained*<br>
Suggested methods — instancing, particles, fields<br>
Controls — arrow density, fall speed, horizon target
