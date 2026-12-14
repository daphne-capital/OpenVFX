[All domains](../README.md) · [Source data](../domains/sonar.json) · [Contribution guide](../../CONTRIBUTING.md)

# Sonar, Radar and Echolocation

Sensing by pulse and return, from radar scopes and sonar pings to bat calls, buried scans and invented probes.

64 concept briefs. Each suggests a visual event, rendering methods and adjustable controls.

- [Radar Sweep](#radar-sweep)
- [Sonar Ping](#sonar-ping)
- [Echolocation Calls](#echolocation-calls)
- [Ground Scans](#ground-scans)
- [Blip Trails](#blip-trails)
- [Sensing Pulses](#sensing-pulses)
- [Returns and Interference](#returns-and-interference)
- [Echo Rooms](#echo-rooms)

## Radar Sweep

Sweep a rotating beam across a dark scope and paint returns that glow, then fade behind the arm.

### Radar Sweep Arm

A bright arm rotates around a dark scope and leaves a glowing wedge behind it. Each returned blip flares when the beam passes, then slowly fades into the grid.

*observed · screen · loop*<br>
Suggested methods — motion, trails, lighting<br>
Controls — sweep speed, beam width, phosphor decay

### Weather Scope

A rain band on a weather scope glows from pale green to deep red as the returns grow stronger. Over several minutes the cells drift, merge and tear apart along the storm edge.

*observed · landscape · sustained*<br>
Suggested methods — volumes, color, noise<br>
Controls — cell density, reflectivity scale, drift speed

### Gain Dial

Turning the gain dial lifts every return on the scope at once, so faint targets surface and fade like stars at dusk. A thin threshold line marks the level below which nothing is drawn.

*designed · screen · reactive*<br>
Suggested methods — color, lighting, post<br>
Controls — gain level, threshold width, dial speed

### Harbor Ring

A radar mast turns above a harbor and the first contact flares far out on the water. Its wake streaks across the display as the sweep returns to the same spot.

*observed · landscape · once*<br>
Suggested methods — trails, lighting, geometry<br>
Controls — ring speed, sweep angle, blip size

### Sweep Afterglow

A bright sweep line dissolves into a long green afterglow that lingers after the arm has passed. The glow is a model of phosphor persistence, lifting slowly into darkness over several seconds.

*inferred · screen · transition*<br>
Suggested methods — trails, depth, feedback<br>
Controls — glow life, fade curve, hold time

### Doppler Stripe

Returns from an approaching plane tint toward blue while those from a receding one shift toward red. A moving stripe on the scope splits as a second target flies past.

*observed · screen · reactive*<br>
Suggested methods — color, motion, data<br>
Controls — shift scale, band width, speed gain

### Scan Lines Tilt

A radar sweep turns in an oblique plane so its scan lines tilt across the screen. Each revolution draws a slanted grid that slides sideways until it resets to upright.

*designed · screen · loop*<br>
Suggested methods — geometry, motion, texture<br>
Controls — tilt angle, line count, refresh rate

### Backward Sweep

A second sweep arm turns backward through time and paints returns from the previous revolution. Where the two arms cross, old blips bloom into the present as dim, drifting ghosts.

*imagined · screen · loop*<br>
Suggested methods — feedback, trails, distortion<br>
Controls — lag turns, ghost fade, arm count

## Sonar Ping

Show underwater pulses spreading outward, striking shapes and returning as readable echoes.

### Ping Ring

A single pulse leaves a sonar head and spreads through dark water as a pale expanding arc. The arc thins and dims as it travels, passing over a reef until nothing remains.

*observed · landscape · once*<br>
Suggested methods — fields, trails, depth<br>
Controls — ring speed, ping width, fade rate

### Shoal Return

A pulse crosses a dark shoal and returns as a cloud of bright specks. Each fish answers on its own beat, so the echo flickers and thickens as the pulse travels on.

*observed · landscape · once*<br>
Suggested methods — particles, reflection, trails<br>
Controls — shoal size, return delay, point spacing

### Bottom Lock

A steady ping keeps returning from the seabed, and each return traces a ridge line across the water column. As the boat moves, the ridge slides into a rolling terrain of contour lines.

*observed · landscape · sustained*<br>
Suggested methods — displacement, depth, lighting<br>
Controls — bottom depth, contour step, return gain

### Sonar Fan Scan

A fan-shaped sonar beam pivots from left to right across a dark display. Returns accumulate in a warm band that cools to blue as each sweep passes over the same bearing.

*designed · screen · loop*<br>
Suggested methods — fields, trails, color<br>
Controls — fan width, sweep period, palette shift

### Ping Silence

A loud ping fades into a quiet zone where the water appears empty. Its edge marks the distance the pulse has not yet reached, and it moves outward like a tide line.

*inferred · scene · transition*<br>
Suggested methods — volumes, fields, masking<br>
Controls — silence radius, quiet time, edge softness

### Echo Depth Column

A depth sounder prints a vertical column of returns as the hull passes over a ledge. Each new reading pushes the old ones down the strip, and a deeper echo leaves a darker stripe.

*observed · object · reactive*<br>
Suggested methods — data, geometry, lighting<br>
Controls — depth scale, column width, echo gain

### Twin Pingers

Two sonar heads ping in alternation and their expanding rings cross on the water. Each crossing blooms into a bright node that drifts toward the midline and dims with every new pulse.

*designed · landscape · loop*<br>
Suggested methods — fields, trails, color<br>
Controls — head spacing, pulse offset, ring speed

### Spiral Ping

A chirp climbs in pitch as it leaves the emitter, and its wavefront twists into a spiral that unwinds through the water. Each turn paints a band of color across the seabed.

*imagined · landscape · sustained*<br>
Suggested methods — ribbons, motion, color<br>
Controls — spiral pitch, turn count, band width

## Echolocation Calls

Visualize bat and dolphin clicks as they fan out, bounce back and build a picture of nearby space.

### Bat Fan

A bat's ultrasonic calls spread from its open mouth as a green fan that sweeps across a dark orchard. Each call is shorter than the last as the bat closes in on a moth.

*observed · scene · sustained*<br>
Suggested methods — fields, trails, color<br>
Controls — call rate, fan width, pulse tint

### Click Quickening

A row of tick marks speeds up as a bat's clicks quicken near its target. The final ticks merge into a continuous buzz that ends at the instant of capture.

*observed · body · loop*<br>
Suggested methods — data, trails, animation<br>
Controls — click rate, trail length, ladder step

### Dolphin Whistle Ring

A dolphin's clicks leave the snout as a train of translucent rings that expand through blue water. Each ring brightens when it strikes a fish and carries back a shadow of its shape.

*observed · landscape · once*<br>
Suggested methods — ribbons, fields, color<br>
Controls — whistle pitch, ring count, clicks per ring

### Clicks Around a Post

Clicks pulse outward from a pole in a murky tank and return with a dimmer halo at each edge. Over time the bright outline of the pole sharpens as the clicks keep arriving.

*observed · object · sustained*<br>
Suggested methods — fields, depth, lighting<br>
Controls — pole width, click rate, return dimness

### Cave Wing Map

A flying bat's calls fill a dark cave and return as pale contours of the walls. When it turns through a gap, the contours shift and the narrow passage lights up with returning echoes.

*observed · scene · reactive*<br>
Suggested methods — geometry, fields, noise<br>
Controls — cave width, call pitch, wing gap

### Pod Echo Field

A pod of dolphins hums through a dark bay and their overlapping clicks spread as a faint colored haze. Where the haze thickens, a school of fish shows up as a bright, moving cluster.

*observed · landscape · sustained*<br>
Suggested methods — fields, volumes, color<br>
Controls — pod size, ping rate, field reach

### Delay Ladder

A model of a bat's hearing draws each echo delay as a bright spot further from the mouth. The spots line up into a ladder, so a closer target climbs fewer rungs and glows sooner.

*inferred · body · loop*<br>
Suggested methods — data, lighting, geometry<br>
Controls — delay step, spot size, ladder height

### Echo Tint Veil

A night scene turns into a map where each echo paints the air a color chosen by its distance. The veil of tint thickens near the listener and settles over the room as the ordinary picture fades away.

*imagined · scene · transition*<br>
Suggested methods — color, fields, compositing<br>
Controls — tint range, veil depth, fade rate

## Ground Scans

Reveal buried layers, pipes and voids as a penetrating pulse crosses soil, rock and concrete.

### Ground Slice

A ground-penetrating scan moves across a field and paints a vertical slice of the soil below. Dark bands mark old plough lines, while a pale lens rises where the water table meets clay.

*observed · landscape · sustained*<br>
Suggested methods — volumes, depth, color<br>
Controls — slice depth, layer contrast, scan speed

### Pipe Hyperbola

As the scanner passes over a buried pipe, a bright arc appears in the profile and bends into a hyperbola. Its peak sits directly above the pipe and fades once the scanner moves beyond it.

*observed · scene · once*<br>
Suggested methods — geometry, fields, color<br>
Controls — pipe depth, arc width, fade time

### Rebar Grid

A pulse sweeps a concrete slab and reveals a grid of rebar as a set of bright crosses. Each cross sharpens where the bar sits near the surface and softens as it sinks deeper.

*observed · object · sustained*<br>
Suggested methods — geometry, lighting, volumes<br>
Controls — bar spacing, cover depth, pulse gain

### Void Under Floor

Walking across a tiled floor, the scanner reveals a dark hollow beneath the tiles. The hollow's roof glows where the scan passes, and its shape blurs into noise when the cover is wet.

*observed · scene · reactive*<br>
Suggested methods — volumes, noise, color<br>
Controls — void size, scan gain, noise level

### Layer Strata Stack

A cutaway of the crust stacks sediment bands in order of age, with the oldest deepest and darkest. A slow tilt lifts the layers at one end, revealing how the bands fold under pressure.

*inferred · planetary · sustained*<br>
Suggested methods — volumes, depth, color<br>
Controls — strata count, band tilt, dip scale

### Vein Glint

A ground scan makes hidden crystal veins flicker in step with its sweep. Each vein answers the pulse with a short glint, so the buried network reads as bright threads across dark rock.

*designed · object · loop*<br>
Suggested methods — lighting, texture, noise<br>
Controls — vein count, glint length, pulse rate

### Drone Scan Lattice

A drone flies back and forth over a site and its pass lines stitch into one sheet of subsurface color. Gaps between passes glow until the next crossing fills them in.

*designed · landscape · sustained*<br>
Suggested methods — fields, geometry, trails<br>
Controls — flight line, swath width, pass count

### Ping Through Bulkhead

A scanning pulse slides through a solid wall and reveals the rooms behind it as a stack of pale transparent floors. The wall fades to glass as the rooms rise and settle into place.

*imagined · scene · transition*<br>
Suggested methods — volumes, masking, depth<br>
Controls — wall thickness, reveal speed, fade depth

## Blip Trails

Trace moving targets as fading trails whose brightness and spacing record speed and recent history.

### Contact Trail

A moving contact leaves a dotted trail on the display, each dot brightening as the sweep revisits it. The trail stretches behind the target and fades to a faint scatter of old positions.

*observed · screen · sustained*<br>
Suggested methods — trails, motion, color<br>
Controls — trail length, dot size, hue shift

### Heading Vector

A short line projects ahead of each blip to show its heading and speed. When the operator turns the scope, every vector swings together and the trail ticks lengthen in step.

*designed · screen · reactive*<br>
Suggested methods — motion, trails, geometry<br>
Controls — vector length, heading step, tick spacing

### Flock Blip Cluster

A flock of birds on a weather radar shows up as a soft cluster that drifts across the map. Its trails bend together as it turns, then split when the flock breaks into smaller groups.

*observed · landscape · loop*<br>
Suggested methods — particles, trails, fields<br>
Controls — flock size, cluster drift, trail length

### Speed Comet Tail

A fast target leaves a bright comet tail on the display whose length matches its speed. The tail narrows as the target decelerates, and the head flares once before going dark.

*observed · screen · once*<br>
Suggested methods — trails, color, motion<br>
Controls — tail length, head glow, speed scale

### Track Splice

Two separate tracks run toward each other, then splice into a single trail when the blips cross. The merged trail then splits back into two colored lines as the targets pass apart.

*designed · screen · transition*<br>
Suggested methods — trails, feedback, masking<br>
Controls — merge delay, track count, fade width

### Ghost Blip Lag

A model of radar delay shows each blip leaving a series of ghosts at intervals matching the sweep period. The ghosts sit where the target was, bunched closer together when it moves slowly.

*inferred · screen · loop*<br>
Suggested methods — trails, depth, noise<br>
Controls — lag time, ghost count, jitter level

### Wake Blips

A ship's wake shows on the scope as a long fan of faint blips that widens and dims behind the hull. Each blip lingers where the wake was stirred, then melts into the surrounding haze.

*observed · landscape · sustained*<br>
Suggested methods — fluids, trails, lighting<br>
Controls — wake width, blip spacing, dissipation

### Trail Moths

A swarm of blips leaves trails that loop back and knit into a slow spiral of memory. The newest trails are bright and sharp, while older ones fold into dim lace that the next sweep redraws.

*imagined · abstract · loop*<br>
Suggested methods — ribbons, trails, feedback<br>
Controls — moth count, tail curl, memory depth

## Sensing Pulses

Imagine invented sensing waves that reveal hidden structure by answering surfaces in unusual ways.

### Lattice Pulse

A sensing pulse leaves a floating lattice of nodes and each node answers in a different color. The answers arrive as ordered rings that tighten into a map of the room's hidden corners.

*imagined · scene · once*<br>
Suggested methods — geometry, lighting, trails<br>
Controls — node spacing, pulse width, return glow

### Pulse Reversal

A pulse passes through a hand and returns inside out, so the fingers appear on the far side of the palm. Each new gesture sends a fresh reversed echo that bends the surrounding light.

*imagined · body · reactive*<br>
Suggested methods — distortion, refraction, feedback<br>
Controls — reversal delay, bend strength, echo count

### Tide Pulse

A sensing pulse crosses an ocean one hour at a time, leaving a visible front that slowly lifts the sea into a thin glass ridge. The ridge reflects back as it cools, shining over the horizon.

*imagined · planetary · transition*<br>
Suggested methods — displacement, fields, color<br>
Controls — tide reach, pulse period, rebound height

### Vision Through Stone

A pale pulse passes into a boulder and the rock turns briefly transparent in layers. Each layer glows with the moment the pulse reached it, so the stone reads like a slice of time.

*imagined · object · sustained*<br>
Suggested methods — refraction, volumes, depth<br>
Controls — stone depth, clarity, ripple speed

### Pulse Drawn Backward

A sensing pulse runs backward from its echoes, retracing every bounce until it returns to a bright point. The room folds back into an empty scene as the trails collapse toward the emitter.

*imagined · scene · transition*<br>
Suggested methods — feedback, trails, distortion<br>
Controls — rewind speed, path count, warp depth

### Shared Sense Net

Several sensor nodes ping in turn, and thin links light up between each pair that hears the same return. Add a node and the link web redraws itself around the new listener.

*designed · scene · reactive*<br>
Suggested methods — fields, ribbons, color<br>
Controls — node count, link width, pulse rate

### Inward Sensing Shell

A sensing shell wraps around a room and pulses inward, reading surfaces from the inside out. Each contraction draws a finer mesh of contours until the shell touches the middle and begins again.

*imagined · scene · loop*<br>
Suggested methods — geometry, fields, depth<br>
Controls — shell radius, pulse rate, inward speed

### Pulse Sculpture

A sensing pulse carves a sculpture out of the air around an object, filling each return with a solid form. The sculpture grows and hardens as more returns arrive, then slowly dissolves into fog.

*imagined · object · sustained*<br>
Suggested methods — sdf, volumes, lighting<br>
Controls — sculpt depth, return count, glow rate

## Returns and Interference

Show how overlapping pulses, clutter and noise change what a sensor can resolve on its display.

### Multipath Ghost

A signal bounces off a bridge and a second echo arrives a little later, creating a faint double image. The ghost slides further apart as the bridge's span widens and fades over a few sweeps.

*observed · landscape · reactive*<br>
Suggested methods — trails, depth, noise<br>
Controls — path count, ghost offset, fade rate

### Sea Clutter Storm

Waves on the sea fill the scope with bright speckle that rises and falls with each swell. Real targets sit in the gaps between crests, appearing only when the speckle momentarily thins.

*observed · screen · sustained*<br>
Suggested methods — noise, masking, color<br>
Controls — clutter level, speckle size, sea state

### Blind Spot Shadow

A tall mast on the radar casts a wedge of darkness across the scope. Targets inside the wedge vanish and reappear as the sweep carries them past the edge.

*observed · screen · sustained*<br>
Suggested methods — shadows, masking, geometry<br>
Controls — shadow angle, mast width, blind length

### Radar Beat

Two nearby radars share a frequency band and their sweeps beat against each other. Bright moire stripes crawl across the display, slow and fast by turns, until one radar shifts its band.

*observed · landscape · sustained*<br>
Suggested methods — fields, color, noise<br>
Controls — beat spacing, stripe tilt, noise floor

### Sweep Dropouts

Random dropouts punch holes in the returns while the operator adjusts the gain slider. The holes shrink and refill as gain rises, leaving a clean scene once the noise level drops below the targets.

*designed · screen · reactive*<br>
Suggested methods — masking, noise, displacement<br>
Controls — dropout rate, hole size, refill time

### Range Fold

A distant echo arrives after the next pulse has already left, so it folds back into the near field. Its false blip slides inward each time the repetition rate is tuned.

*observed · screen · once*<br>
Suggested methods — displacement, trails, geometry<br>
Controls — fold distance, fold count, return gap

### Grain Settle

A model of how noise averages over repeated sweeps shows speckled returns settling into a steady image. Each pass adds a little more signal, and the grain sinks until only consistent targets remain.

*inferred · screen · transition*<br>
Suggested methods — noise, fields, compositing<br>
Controls — grain size, settle time, signal gain

### Lone Target Lock

Select a target and a soft ring tightens around it while the surrounding clutter dims. The ring follows the blip through every sweep, leaving clean returns as the rest of the scene recedes.

*designed · screen · reactive*<br>
Suggested methods — masking, noise, color<br>
Controls — lock radius, filter width, target tint

## Echo Rooms

Let pulses fill architectural spaces, bounce between walls and paint their geometry over time.

### Hall Clap Map

A single hand clap fills a concert hall and sends pale rings bouncing off the balcony, walls and ceiling. Each reflection arrives later and dimmer, until the room hums with a soft, even glow.

*observed · scene · once*<br>
Suggested methods — fields, volumes, color<br>
Controls — hall length, bounce count, tint range

### Corridor Flutter

Footsteps down a tiled corridor trigger rapid flutters that bounce between parallel walls. Each flutter shrinks in step with the distance, and the ribbon of light folds back to the listener.

*observed · scene · loop*<br>
Suggested methods — ribbons, reflection, motion<br>
Controls — corridor length, flutter rate, ribbon width

### Stairwell Chirp

A chirp dropped down a stairwell returns in a descending ladder of pale echoes. Each landing adds a bright rung, and a door left open shows as a notch that breaks the pattern.

*observed · scene · reactive*<br>
Suggested methods — geometry, ribbons, lighting<br>
Controls — stair count, chirp rate, ribbon tilt

### Cathedral Bloom

A sustained organ note fills a cathedral and blooms beneath the high vault. Its color settles into a warm haze that lingers in the nave long after the sound has stopped.

*observed · scene · sustained*<br>
Suggested methods — volumes, scattering, fields<br>
Controls — dome height, decay time, bloom spread

### Tunnel Sonar Sweep

A tunnel is mapped by a slow pulse that runs from one portal to the other and paints the bore in graded bands. The bands sharpen as the pulse reaches each bend, then soften behind it.

*designed · scene · sustained*<br>
Suggested methods — fields, depth, trails<br>
Controls — tunnel length, sweep rate, bore width

### Reverb Mist

A model of reverberation fills a bare room with a slow mist that thickens where echoes pile up. The mist thins toward the windows, where the sound escapes and the reflections die away.

*inferred · scene · sustained*<br>
Suggested methods — volumes, noise, scattering<br>
Controls — room decay, mist density, tail length

### Mirror Hall Ping

A ping in a mirrored hall multiplies into rooms that stretch forever, each copy of the echo dimmer and bluer. The copies line up in a corridor of pale rings that repeats until the eye loses the far end.

*imagined · scene · loop*<br>
Suggested methods — reflection, geometry, trails<br>
Controls — mirror count, ping period, ripple width

### Echo Map of a Room

A room listens to a whisper and replies with a glowing copy that is shaped by the furniture it passes. The reply grows bolder each time a visitor speaks, until the walls seem to whisper first.

*imagined · scene · reactive*<br>
Suggested methods — feedback, fields, lighting<br>
Controls — answer delay, room size, reply tint
