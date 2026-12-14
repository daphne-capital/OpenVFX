[All domains](../README.md) · [Source data](../domains/racing-games.json) · [Contribution guide](../../CONTRIBUTING.md)

# Racing Game Effects

Effects that make a race feel fast, readable and fair, from tyre smoke and boost flames to item hits, checkpoint gates, ghost cars and the final photo finish.

64 concept briefs. Each suggests a visual event, rendering methods and adjustable controls.

- [Drift Smoke and Rubber](#drift-smoke-and-rubber)
- [Boost and Nitrous Flames](#boost-and-nitrous-flames)
- [Kart Item Hits](#kart-item-hits)
- [Speed Lines and Stretch](#speed-lines-and-stretch)
- [Gates and Laps](#gates-and-laps)
- [Ghost Racers](#ghost-racers)
- [Slipstream Wake](#slipstream-wake)
- [Photo Finish](#photo-finish)

## Drift Smoke and Rubber

Show how sliding tyres throw up smoke, lay rubber stripes and heat the track surface through a corner.

### Tyre Smoke Bloom

A rear tyre breaks loose on a hard corner and a dense white bloom rolls off the rubber. The cloud thickens while the slide holds, then thins into a soft trail once the car grips again.

*observed · object · sustained*<br>
Suggested methods — particles, volumes, lighting<br>
Controls — smoke density, drift angle

### Rubber Stripe Print

A drifting wheel lays a black stripe across the asphalt with a ribbed pattern. Grit settles into the grooves within seconds, then the stripe fades as the next pack of cars passes over it.

*observed · object · once*<br>
Suggested methods — decals, texture<br>
Controls — stripe width, fade time

### Heated Track Shimmer

A long drift leaves a dull orange band on the asphalt in a thermal view. The band cools from its outer edges inward until only the first grip mark still glows at the apex.

*inferred · scene · transition*<br>
Suggested methods — distortion, color, depth<br>
Controls — glow depth, cool rate

### Chalk Line Smoke

A kart lays a pale smoke ribbon through a hairpin that hangs in the air for a lap. The ribbon wobbles in a steady rhythm, then breaks into pieces as each car crosses it.

*designed · scene · loop*<br>
Suggested methods — fluids, ribbons, motion<br>
Controls — line length, wind sway

### Wheel Spin Spiral

A spinning rear tyre winds its smoke into a spiral that rises as the driver lifts off. The coil tightens into a glowing ring above the car and drifts away like a halo.

*imagined · object · reactive*<br>
Suggested methods — fluids, trails, feedback<br>
Controls — spiral tightness, ring height

### Asphalt Ripple Wake

After a long slide the asphalt softens into a dark sheet that ripples under each tyre. The ripples travel away from the car and freeze into a row of grooves that hold the path for the next lap.

*imagined · landscape · transition*<br>
Suggested methods — distortion, displacement, depth<br>
Controls — ripple spacing, settle speed

### Lap Ledger Map

Each drift on a small track map draws a faint tyre stroke. After several laps the strokes overlap into a dense ledger that shows where every corner was taken hardest.

*designed · screen · sustained*<br>
Suggested methods — data, decals, typography<br>
Controls — stroke density, fade rate

### Puddle Spray Fan

A tyre cuts through a puddle at a shallow angle and throws a fan of droplets sideways. The water sheet folds back over the wheel arch before the spray runs off the bodywork.

*observed · object · once*<br>
Suggested methods — fluids, particles, displacement<br>
Controls — splash height, spray width

## Boost and Nitrous Flames

Give boost pads, nitrous bursts and exhaust flames a readable start, a bright peak and a fading tail.

### Boost Pad Chevrons

A glowing pad on the track flashes a row of chevrons that march toward the finish. Each kart that rolls across the pad lights the chevrons behind it in a brighter sweep.

*designed · object · loop*<br>
Suggested methods — animation, lighting, decals<br>
Controls — chevron count, pulse rate

### Nitrous Tail Flame

A blue jet of nitrous flares out of the exhaust pipe and stretches into a long flame. The flame sways with each bump in the road and shrinks to a ragged tail when the button is released.

*observed · object · sustained*<br>
Suggested methods — particles, lighting, distortion<br>
Controls — flame length, flicker rate

### Shock Diamond Row

Hot exhaust gas forms a row of bright diamonds that repeat down the pipe at a steady pace. Each diamond brightens at the nozzle and dims as it slides behind the rear wheel of the kart.

*observed · micro · loop*<br>
Suggested methods — lighting, scattering, geometry<br>
Controls — diamond spacing, flicker rate

### Boost Wake Haze

When a kart hits a boost pad, a warm haze bends the view behind it. The haze brightens over the first meter, then settles into a short ripple that fades into the track.

*designed · scene · reactive*<br>
Suggested methods — distortion, fields, color<br>
Controls — haze radius, wake length

### Bottled Lightning Boost

A driver who drifts long enough fills a glass canister on the roof with crackling light. Each release fires a fan of bright threads from the rear, and the canister empties into a dim glow.

*imagined · object · reactive*<br>
Suggested methods — particles, lighting, ribbons<br>
Controls — charge count, arc spread

### Flame Lane Corridor

A track lined with boost pads ignites a long corridor of flame that rises from the asphalt on both sides. Karts pass through the flame lane in one breath, leaving a flicker that burns on in the dust.

*imagined · landscape · sustained*<br>
Suggested methods — volumes, fields, depth<br>
Controls — lane length, flame height

### Afterglow Spine

When the boost ends, the glowing exhaust trail shifts from white to red and shrinks along the car's spine. The last flicker lingers above the rear spoiler before it goes out.

*observed · body · transition*<br>
Suggested methods — lighting, compositing, trails<br>
Controls — glow decay, tail length

### Scraping Exhaust Sparks

A scraping exhaust tip throws a fan of bright sparks across the asphalt. The sparks grow denser with each bump and stretch into thin streaks that vanish behind the kart.

*designed · object · reactive*<br>
Suggested methods — particles, lighting, motion<br>
Controls — spark density, streak length

## Kart Item Hits

Show item strikes, spins and spills as clear, readable moments that stay fair on screen.

### Shell Impact Burst

A homing shell reaches a kart and bursts in a short ring of bright shards. The shards spin outward while the kart tips sideways, and the ring fades before the car lands.

*designed · micro · once*<br>
Suggested methods — particles, fracture, lighting<br>
Controls — shard count, flash width

### Peel Slip Skid

A banana peel flips under a kart's front wheel and the tyre slides across it. A thin yellow smear marks the spot, then a short skid runs out to the edge of the track.

*designed · object · once*<br>
Suggested methods — decals, motion, fluids<br>
Controls — peel width, skid length

### Spin Out Arc

A struck kart spins on its axis and leaves a bright arc of afterimages around its body. The arc snaps shut as the kart comes to rest facing the wrong way down the track.

*designed · object · once*<br>
Suggested methods — motion, trails, lighting<br>
Controls — spin count, arc width

### Lightning Chain Halo

A storm cloud drops a jagged bolt on the leading kart, and the bolt jumps to the car behind. Each kart it touches keeps a dim halo above its roof for a moment before the glow drains away.

*imagined · object · once*<br>
Suggested methods — lighting, particles, displacement<br>
Controls — bolt jitter, halo height

### Shrink Bubble Pop

A small bubble wraps a kart in a translucent sphere and squeezes the car to half its size. The sphere pops with a sparkling flick and the kart stretches back out at full scale.

*imagined · body · once*<br>
Suggested methods — volumes, geometry, distortion<br>
Controls — bubble size, squeeze depth

### Coin Scatter Burst

A kart rolling over a coin pile throws gold discs across the track. Each disc spins in place and catches the light, then gets scooped up by the next car that drives through.

*designed · scene · once*<br>
Suggested methods — particles, motion, reflection<br>
Controls — scatter radius, spin speed

### Magnet Pull Ribbons

A magnetic item draws thin ribbons of light from a rival toward the kart holding it. The ribbons tighten as the gap closes and snap away the moment the target slips out of range.

*imagined · object · sustained*<br>
Suggested methods — ribbons, fields, motion<br>
Controls — pull strength, ribbon count

### Shield Shatter Web

A shield bubble meets an incoming projectile and cracks into a web of glowing lines. The cracks fall away in shards that catch the sun before the bubble vanishes.

*designed · object · once*<br>
Suggested methods — fracture, particles, lighting<br>
Controls — crack count, shard drift

## Speed Lines and Stretch

Build a sense of velocity with streaks, lens stretch and field-of-view change that stays comfortable.

### Radial Speed Streaks

Thin lines pour out from the center of the screen as a kart passes a boost pad. The lines lengthen with speed and fade at the edges until the view reads as a tunnel of light.

*designed · screen · sustained*<br>
Suggested methods — trails, masking<br>
Controls — streak count, fade depth

### FOV Stretch Pull

The field of view widens by a few degrees as the car crosses the start of a speed straight. The scene pulls outward toward the edges and eases back in once the speed drops.

*designed · screen · transition*<br>
Suggested methods — distortion, camera, motion<br>
Controls — stretch amount, ease time

### Tunnel Vision Vignette

A dark vignette closes in around the view at top speed and pulses in time with the engine. The edges drop away when the car brakes, leaving a clear frame around the track.

*designed · screen · loop*<br>
Suggested methods — masking, post, depth<br>
Controls — vignette size, pulse rate

### Roadside Blur Smear

Distant trees and fences streak sideways into a soft blur as the camera tracks a fast car. Nearby posts stay sharp for an instant before they smear too and trail a ghost behind them.

*observed · landscape · sustained*<br>
Suggested methods — motion, texture, depth<br>
Controls — smear length, roadside depth

### Time Stretch Tail

A rival's slipstream bends time for a moment so each frame of the kart leaves a stretched echo. The echoes shrink back into the car as the speed ramps down.

*imagined · screen · transition*<br>
Suggested methods — time, motion, feedback<br>
Controls — stretch factor, echo count

### Prism Speed Split

At top speed the picture splits into bands of slightly shifted color, like light through a shaken glass. The bands slide back into place as the car brakes into the next corner.

*imagined · screen · reactive*<br>
Suggested methods — refraction, color, displacement<br>
Controls — split width, prism angle

### Wormhole Dash Ring

A boost pad opens a ring of stars that wraps the kart in a long tunnel of light. The rings swallow the course as the car dives in and spit it back out at the finish line.

*imagined · cosmic · once*<br>
Suggested methods — geometry, depth, motion<br>
Controls — ring count, dive speed

### Dust Veil Snap

A sudden cut to a wide shot throws a dust veil across the lens as the field passes. The veil clears in a single snap, leaving each kart in crisp focus.

*designed · screen · once*<br>
Suggested methods — particles, masking, post<br>
Controls — veil density, snap time

## Gates and Laps

Mark checkpoints, lap changes and split times with gates, counters and flashes that sync with the car.

### Checkpoint Arch Pulse

A glowing arch across the track pulses once each time a kart passes beneath it. The pulse flares white on a valid pass and dims to a dull ring when the gate is missed.

*designed · object · loop*<br>
Suggested methods — lighting, geometry, animation<br>
Controls — arch height, pulse rate

### Split Time Banner

A split time slides in at the top of the frame as the car clears the gate. The numbers hold for a beat, then sink into the track layer as the next sector begins.

*designed · screen · once*<br>
Suggested methods — typography, motion, masking<br>
Controls — banner width, settle delay

### Lap Counter Flip

The lap number rolls over like a mechanical counter as the final gate is crossed. The old digit flips downward and the new one locks into place with a short metallic shine.

*designed · screen · transition*<br>
Suggested methods — typography, motion, depth<br>
Controls — flip speed, digit gap

### Final Lap Flare

On the last lap a bright flare fires over the track and lights the whole grid. The light shrinks into a narrow glow along the final straight, where sparks drift down onto the asphalt.

*designed · scene · once*<br>
Suggested methods — lighting, post, particles<br>
Controls — flare radius, spark count

### Ripple Gate Ring

A kart passing through a gate sends a visible ripple across the arch like a stone in still water. Each ring travels down the track and dims as it fades behind the car.

*imagined · object · reactive*<br>
Suggested methods — distortion, displacement, fields<br>
Controls — ring speed, wave count

### Sector Lantern Lift

Lanterns beside the course rise one by one when a sector is cleared. Each lantern climbs above the trackside, shifts to a new color, and settles into a faint glow.

*imagined · landscape · transition*<br>
Suggested methods — lighting, depth, motion<br>
Controls — lantern count, lift height

### Time Lag Ring

A minimap ring fills around the track as the car runs ahead of or behind its best lap. The gap widens in warm or cool color and tightens to a sliver when the driver catches up.

*designed · screen · sustained*<br>
Suggested methods — geometry, color, typography<br>
Controls — ring gap, lag length

### Laps Stacked in Light

Each finished lap leaves a thin ring of light stacked above the track like a spiral staircase. The rings glow briefly and sink into the asphalt when the next lap begins.

*imagined · cosmic · loop*<br>
Suggested methods — trails, lighting, depth<br>
Controls — lap spacing, fade rate

## Ghost Racers

Show translucent rival runs, recorded paths and the moment a ghost crosses the real car.

### Translucent Ghost Kart

A pale copy of the best lap drives beside the player, with its outline visible through the shadow of the real car. The copy shimmers whenever the real car takes a faster line through the corner.

*designed · object · sustained*<br>
Suggested methods — sprites, depth, fields<br>
Controls — ghost opacity, trail length

### Ghost Line Ribbon

The recorded line of a rival's lap is drawn as a soft ribbon that trails along the track. The ribbon glows brighter in corners where the rival braked less and dims along the straights.

*designed · scene · loop*<br>
Suggested methods — ribbons, lighting, trails<br>
Controls — ribbon width, fade length

### Ghost Overtake Ripple

When the player's kart passes a ghost, the ghost's outline bends like a window behind a moving drop. The bend settles into a faint halo that drifts away over the track.

*designed · object · reactive*<br>
Suggested methods — refraction, distortion, fields<br>
Controls — ripple width, pass delay

### Fading Pace Echoes

Several past runs of the same corner replay as faint echoes that trail each car. The echoes fade in order of age, and the oldest one blinks out on the final lap.

*imagined · scene · sustained*<br>
Suggested methods — time, trails, feedback<br>
Controls — echo count, echo spacing

### Ghost Slip Dissolve

A ghost car dissolves into thin smoke as it reaches the finish line and folds back into the track. The smoke rises from the lane and drifts off, leaving the empty lane clear.

*designed · object · transition*<br>
Suggested methods — fluids, volumes, motion<br>
Controls — dissolve speed, smoke lift

### Phantom Convoy Mirror

A convoy of translucent rivals runs along a wet road and mirrors each car below the surface. The reflections split apart at the first corner and close up again on the straight.

*imagined · landscape · loop*<br>
Suggested methods — reflection, refraction, volumes<br>
Controls — convoy length, mirror depth

### Hologram Scan Grid

A horizontal scan line sweeps the screen and turns a rival's car into a glowing wireframe grid. The grid fades to a solid color as the scan passes the front wheels.

*designed · screen · transition*<br>
Suggested methods — lighting, masking, texture<br>
Controls — scan speed, grid density

### Ghost Comet Tails

Each ghost racer becomes a comet dragging a fan of pale dust through the dark. The tails merge into one river of light as the ghosts pass the finish together.

*imagined · cosmic · sustained*<br>
Suggested methods — particles, trails, depth<br>
Controls — comet length, tail spread

## Slipstream Wake

Show the air pocket behind a leader, the pull of a following car and the moment the draft breaks.

### Slipstream Vacuum

Air flows around a leading kart and leaves a calm pocket behind it that draws dust inward. The following kart rides inside the pocket while loose debris trails toward its nose.

*observed · object · sustained*<br>
Suggested methods — fluids, fields, volumes<br>
Controls — pocket length, pull strength

### Draft Tow Ribbon

A thin ribbon of light links a trailing kart to the car in front while it sits in the pocket. The ribbon stretches as the gap grows and snaps back when the driver pulls out.

*designed · object · sustained*<br>
Suggested methods — ribbons, motion, fields<br>
Controls — tow length, ribbon tension

### Dust Pull Column

Loose dust lifts from the track and forms a narrow column behind each leader. The column sways with each gust and settles into the lee of the next car.

*observed · scene · loop*<br>
Suggested methods — particles, fluids, noise<br>
Controls — column width, settle time

### Wake Breakout Curl

A kart pulls out of a draft into clean air and a sudden swirl unfolds behind its wing. The swirl splits into a pair of turbulent curls that fall apart over the track.

*designed · object · once*<br>
Suggested methods — fluids, ribbons, animation<br>
Controls — curl count, breakout speed

### Wingtip Vortex

Air rolls off the tip of a spoiler and forms a spiral visible through a soft fog. The spiral tightens at high speed and widens the moment the car brakes hard.

*observed · object · reactive*<br>
Suggested methods — volumes, fields, lighting<br>
Controls — vortex tightness, fog density

### Air Tow Lane

The air behind a leading car forms a glowing lane across the track that pulls every following car inward. The lane sinks back into the asphalt when the leader drops its speed.

*imagined · landscape · sustained*<br>
Suggested methods — fields, ribbons, depth<br>
Controls — lane width, tow height

### Draft Burn Ember

A trailing kart that stays in the pocket too long sheds warm sparks from its rear wheels. The sparks fall away when the kart pulls out, and the glow fades to a cool silver.

*imagined · object · transition*<br>
Suggested methods — particles, lighting, feedback<br>
Controls — ember count, burn rate

### Sky Pocket Shell

A great invisible shell forms around the leader and bends the stars behind it into a glowing pocket. Any car that rides inside the pocket leaves a faint wake that spirals toward the horizon.

*imagined · cosmic · loop*<br>
Suggested methods — volumes, geometry, refraction<br>
Controls — shell radius, pocket depth

## Photo Finish

Freeze and sort the closest moments of a race with stills, slices, timers and a clean reveal.

### Slit Scan Strip

A thin vertical slit slides across the finish, and each car's image is stacked by its arrival time. The strip fills in from the left as the cars cross, and the slowest car lands last.

*observed · screen · transition*<br>
Suggested methods — masking, displacement, time<br>
Controls — slit width, scan speed

### Frozen Podium Frame

All karts freeze mid-motion as the winner crosses, and a white frame draws around the closest pair. The frozen frame holds for a beat before the cars resume and the frame slides away.

*designed · screen · once*<br>
Suggested methods — color, masking, typography<br>
Controls — freeze hold, frame margin

### Dead Heat Split

Two cars cross the line in the same frame and the picture tears into two halves at their wheels. A thin bright seam closes slowly as the halves slide back together over the finish.

*designed · screen · once*<br>
Suggested methods — masking, displacement, lighting<br>
Controls — split height, seam width

### Hundredth Tick Row

A row of hundredth-second ticks runs along the bottom of the frame while the cars close in. The ticks freeze as each car's nose passes the line, and the next tick begins.

*designed · screen · loop*<br>
Suggested methods — typography, motion, data<br>
Controls — tick rate, tick width

### Crossing Columns Reveal

The finishing cars stretch into tall columns that rise from the track like a stack of photographs. The columns slide into place in order of arrival and form a bright skyline.

*imagined · scene · transition*<br>
Suggested methods — geometry, motion, depth<br>
Controls — column count, rise speed

### Ghost of the Line

After the race the finish line glows and a faint copy of each car hovers over it for a moment. The copies fold into a ring of light and fade away above the arch.

*imagined · cosmic · once*<br>
Suggested methods — fields, time, lighting<br>
Controls — hover time, ring fade

### Strobe Finish Blur

A strobe of short frames splits the final sprint into a row of overlapping car outlines. The strobe slows near the line and each outline locks into one sharp car.

*designed · screen · sustained*<br>
Suggested methods — masking, compositing, time<br>
Controls — blur length, strobe rate

### Confetti Ledger

Confetti rains onto the finish arch in the exact frame where the winner's wheels cross the line. The flakes sort themselves into stacked piles by color as they settle onto the track.

*designed · scene · once*<br>
Suggested methods — particles, texture, noise<br>
Controls — flake count, settle speed
