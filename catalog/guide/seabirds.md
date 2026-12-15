[All domains](../README.md) · [Source data](../domains/seabirds.json) · [Contribution guide](../../CONTRIBUTING.md)

# Seabirds and Penguins

Seabirds dive through spray and glide on moving air while penguins huddle through storms and steer beneath the waves.

64 concept briefs. Each suggests a visual event, rendering methods and adjustable controls.

- [Penguin Colonies](#penguin-colonies)
- [Blizzard Huddles](#blizzard-huddles)
- [Gannet Plunge](#gannet-plunge)
- [Puffin Cliffs](#puffin-cliffs)
- [Albatross Gliding](#albatross-gliding)
- [Gull Flocks](#gull-flocks)
- [Underwater Flight](#underwater-flight)
- [Imagined Seabirds](#imagined-seabirds)

## Penguin Colonies

Crowded colonies slide and rotate along the shoreline as the season turns and chicks gather in warm pockets.

### Tobogganing Run

A penguin flops onto its belly at the ice lip and skids down a glossy chute. Snow sprays from its feet in a fan, slowing as the slope flattens.

*observed · body · once*<br>
Suggested methods — particles, fluids<br>
Controls — slide speed, snow spray, belly angle

### Colony Shuffle

Hundreds of birds on a rookery slowly rotate outward, each step opening a narrow gap that closes behind a wandering chick.

*observed · scene · sustained*<br>
Suggested methods — instancing, animation<br>
Controls — crowd density, drift speed, gap size

### Chick Creche

Downy chicks gather in a warm pocket between adult legs while the colony wind passes overhead and the crowd shuffles around them.

*observed · scene · sustained*<br>
Suggested methods — instancing, lighting<br>
Controls — chick count, huddle tightness, light angle

### Warmth Heat Map

A translucent heat map floats over the colony, glowing where birds pack tightly and fading wherever a bird steps out to the cold rim.

*inferred · scene · loop*<br>
Suggested methods — data, color<br>
Controls — heat scale, map opacity, cooling rate

### Penguin Parade

A line of penguins follows a worn path down a rocky slope, each footprint leaving a dark trail that fresh snow slowly fills back in.

*designed · landscape · loop*<br>
Suggested methods — trails, instancing<br>
Controls — walk length, trail fade, lane count

### Surf Breakout

A penguin bursts through a wave lip and leaves the shore, water sheeting off its back as it reaches a rookery ledge.

*observed · object · once*<br>
Suggested methods — fluids, particles<br>
Controls — wave height, sheet spread, ledge height

### Egg Balancing

A penguin lifts an egg onto its feet and draws a warm fold of skin over it, leaving a soft shadow beneath the bird's belly.

*observed · body · sustained*<br>
Suggested methods — geometry, shadows<br>
Controls — egg size, fold width, shadow depth

### Rotation Clock

A slow dial shows which birds on the colony edge will move inward next, sweeping around the rookery like a clock hand over the crowd.

*designed · scene · loop*<br>
Suggested methods — time, motion<br>
Controls — cycle length, ring count, pause ratio

## Blizzard Huddles

Penguins pack into rotating rings that trade the warm middle for the cold edge while snow drives across the ice.

### Ring Rotation

Emperor penguins press into a dense ring and slowly shuffle around it, moving each bird from the freezing edge toward the warm middle.

*observed · scene · loop*<br>
Suggested methods — instancing, animation<br>
Controls — rotation speed, ring radius, wind angle

### Snow Drift Mound

Wind-driven snow builds a smooth drift on the windward side of a huddle while birds on the far side stay lightly dusted and nearly still.

*observed · scene · sustained*<br>
Suggested methods — displacement, particles<br>
Controls — drift height, wind speed, dust density

### Feather Frost Rim

Breath from the crowd freezes into a pale rim around the ring's edge, thickening as the blizzard holds and cracking when the wind shifts.

*inferred · body · sustained*<br>
Suggested methods — particles, texture<br>
Controls — frost thickness, breath rate, crack spacing

### Whiteout Silhouette

Through heavy snow the huddle reads only as a dark mound, and each sudden gust opens a brief window that shows a single bird.

*observed · scene · reactive*<br>
Suggested methods — lighting, volumes<br>
Controls — fog density, flash rate, silhouette edge

### Heat Exchange Streams

Warm amber streams drift outward from the core as birds swap places, passing between bodies and fading before they reach the cold edge.

*designed · scene · sustained*<br>
Suggested methods — particles, color<br>
Controls — swap rate, stream width, heat decay

### Brood Pouch Shelter

A chick tucked beneath an adult's fold stays hidden while snow piles over the fold like a soft roof that sags when the bird shifts.

*observed · object · sustained*<br>
Suggested methods — geometry, shadows<br>
Controls — fold depth, chick size, roof height

### Ice Crust Shell

A thin ice shell spreads over a huddle from its own breath, and each cracked seam releases a ribbon of steam before the shell heals itself.

*imagined · body · transition*<br>
Suggested methods — fracture, trails<br>
Controls — shell thickness, crack speed, steam density

### Frost-Veil Dome

A shimmering dome of frozen air hangs over the huddle, bending the blizzard around it so snow slides down the outside while the inside stays calm.

*imagined · scene · loop*<br>
Suggested methods — refraction, noise<br>
Controls — dome radius, veil density, shimmer rate

## Gannet Plunge

Gannets fold their wings and drop from height into the water and leave spray rings and sudden bursts of silver bodies beneath the surface.

### Arrow Plunge

A gannet folds its wings into a narrow arrow and drops from height, a white streak trailing the bird until it breaks the surface.

*observed · body · once*<br>
Suggested methods — trails, fluids<br>
Controls — dive height, wing fold, splash spread

### Splash Crater

A plunging bird strikes the sea and drives a brief crater that closes around its body within a second and throws a fan of droplets.

*observed · scene · once*<br>
Suggested methods — fluids, particles<br>
Controls — entry speed, crater width, spray height

### Shoal Strike

Diving birds strike a fish shoal one after another, and each entry sends silver bodies scattering from the spray in a widening cloud.

*observed · scene · reactive*<br>
Suggested methods — fields, particles<br>
Controls — fish density, dive count, scatter radius

### Air Sac Bubble

A translucent bubble of trapped air clings to the gannet's head as it dives, showing the path of its descent through the cold water.

*inferred · body · once*<br>
Suggested methods — lighting, fluids<br>
Controls — bubble size, light glint, descent depth

### Dive Telemetry

A glowing path traces a plunge down the water column in steps, marking the depth reached at each second until the bird turns back.

*designed · scene · loop*<br>
Suggested methods — data, trails<br>
Controls — trace speed, depth scale, path tint

### Ripple Rings

Concentric ripples spread from a plunge point and bend the reflection of the sky on the flat surface as each ring passes.

*observed · scene · once*<br>
Suggested methods — fluids, distortion<br>
Controls — ring count, ripple speed, ring spacing

### Dive Cascade

Dozens of gannets dive along a stretch of water in staggered succession, each entry lagging the one before by a fraction of a second.

*observed · scene · sustained*<br>
Suggested methods — instancing, time<br>
Controls — dive gap, colony size, lag jitter

### Glass Dome Plunge

A gannet passes through the surface and the water folds into a glass dome around its body, bending the bird into a smear of light below.

*imagined · body · once*<br>
Suggested methods — refraction, fluids<br>
Controls — dome width, refract strength, dome hold

## Puffin Cliffs

Puffins and other cliff nesters pack burrows into rock faces and then launch from ledges in quick bursts of wing and wind.

### Burrow Doorways

Puffins in a cliff face pop up from burrow holes one after another, each returning with a beak full of small fish held in a neat row.

*observed · scene · sustained*<br>
Suggested methods — instancing, animation<br>
Controls — burrow count, pop rate, beak load

### Beak Bundle

A puffin's beak fills with silver sand eels in a tidy bundle, each fish angled head to tail as the bird turns toward its burrow.

*observed · object · once*<br>
Suggested methods — geometry, lighting<br>
Controls — fish count, bundle tilt, glint strength

### Cliff Launch

A puffin runs to the cliff edge, flaps twice and drops away until the air catches its body and carries it out over the water.

*observed · body · once*<br>
Suggested methods — animation, displacement<br>
Controls — edge run, wing beats, drop depth

### Ledge Tiers

Guillemots and kittiwakes fill narrow ledges in rising tiers, each row lit by a band of morning light that slides slowly down the rock.

*observed · landscape · sustained*<br>
Suggested methods — instancing, lighting<br>
Controls — ledge density, cliff height, light band

### Updraft Lines

Bands of rising air hug the cliff face, drawn as curved ribbons that show where updrafts lift and tilt each passing gull.

*inferred · landscape · loop*<br>
Suggested methods — fields, ribbons<br>
Controls — updraft speed, line spacing, lift tilt

### Nest Cutaway

A cutaway view runs down a puffin burrow to the nest chamber at the end while a ribbon of nest material fans out into the tunnel.

*designed · object · transition*<br>
Suggested methods — volumes, depth<br>
Controls — cutaway depth, chamber size, reveal speed

### Rock Sounding Board

Each returning puffin strikes the cliff and the stone answers with a color wave that rolls down the ledges as a low and rising tone.

*imagined · scene · loop*<br>
Suggested methods — audio, color<br>
Controls — wave speed, pulse hue, ledge reach

### Burrow Queue

Chicks at the back of a burrow row wait in turn as each returning parent lands, and the queue shuffles forward one chick at a time.

*observed · scene · loop*<br>
Suggested methods — instancing, time<br>
Controls — queue length, feed interval, ledge gap

## Albatross Gliding

Albatrosses ride the moving edges of ocean wind with long and nearly still wings and trade height for distance in sweeping arcs.

### Dynamic Soaring

An albatross sweeps low over a wave, then arcs upward into faster wind, its path tracing a repeating loop above the sea.

*inferred · landscape · loop*<br>
Suggested methods — fields, trails<br>
Controls — wind shear, arc width, climb rate

### Wingtip Shadow

A long wing shadow glides across rolling swell, stretching and bending over each crest as the bird banks slowly overhead.

*observed · scene · sustained*<br>
Suggested methods — shadows, lighting<br>
Controls — wing span, sun angle, shadow softness

### Surface Stripe

Wind raking the wave tops leaves a faint line of streaked foam that trails downwind as the albatross glides parallel to it.

*observed · landscape · sustained*<br>
Suggested methods — fluids, trails<br>
Controls — wind strength, stripe length, stripe fade

### Wind Layer Bands

Wind speed appears as stacked translucent bands over the sea, and the albatross's glide path cuts diagonally through each band.

*designed · landscape · sustained*<br>
Suggested methods — volumes, color<br>
Controls — layer count, wind speed, shear tint

### Stillness Glide

The wings barely move as the albatross banks across a gust, its outline settling into a long and almost still silhouette.

*observed · body · sustained*<br>
Suggested methods — animation, motion<br>
Controls — bank angle, wing pause, silhouette length

### Storm Edge Ride

A gliding bird rides the outer edge of a storm, where the sky folds into pale rolling bands that lift it higher on each pass.

*imagined · landscape · transition*<br>
Suggested methods — volumes, distortion<br>
Controls — band count, lift strength, sky swirl

### Distance Tally

A distance counter rises beside the albatross as it glides, ticking upward only while the bird holds its wings still.

*designed · screen · sustained*<br>
Suggested methods — data, typography<br>
Controls — tick rate, counter style, glide threshold

### Ghost Wake

The albatross leaves a long wake of faintly luminous wind lines that drift along its path for minutes before dissolving into the air.

*imagined · landscape · transition*<br>
Suggested methods — trails, noise<br>
Controls — wake length, line fade, wind jitter

## Gull Flocks

Gulls gather into loose and tight flocks that wheel above harbours and turn together before they scatter at the slightest disturbance.

### Harbour Wheel

Gulls over a harbour turn in unison, the whole flock flashing white on one side and dark grey on the other as it wheels around.

*observed · landscape · loop*<br>
Suggested methods — instancing, lighting<br>
Controls — flock size, turn rate, wing flash

### Chip Snatch

A gull dives out of the flock to snatch a dropped chip, and the flock splits briefly around its path before closing again.

*observed · scene · once*<br>
Suggested methods — particles, animation<br>
Controls — dive speed, split gap, close delay

### Gust Lean

A gust rolls across the harbour and the flock banks in a single rush, each bird tilting into the wind as it passes.

*observed · scene · reactive*<br>
Suggested methods — fields, noise<br>
Controls — gust strength, tilt spread, rejoin time

### Perch Counter

A bird count overlay tracks gulls leaving and landing on a roof perch, updating each time wings flare and birds settle.

*designed · screen · sustained*<br>
Suggested methods — data, typography<br>
Controls — count rate, perch capacity, overlay tint

### Chimney Chorus

Gulls on a row of chimneys call in turn, and each cry lights a small pulse on the bird's head as the sound rolls along the roofline.

*designed · scene · loop*<br>
Suggested methods — audio, lighting<br>
Controls — call spacing, pulse size, roofline length

### Scatter Burst

A sudden noise bursts the flock apart into loose birds, each peeling away in its own direction before the group slowly rejoins.

*observed · scene · once*<br>
Suggested methods — particles, distortion<br>
Controls — burst radius, scatter speed, rejoin delay

### Thermal Spiral

Gulls rise in a tight spiral on a warm updraft, drawn as a column of looping paths that tighten as the birds climb higher.

*inferred · landscape · loop*<br>
Suggested methods — trails, fields<br>
Controls — updraft width, spiral tightness, climb speed

### Gull Lattice

The flock draws a lattice of linked lines between birds, tightening into one shape when they turn and loosening into threads when they scatter.

*imagined · abstract · loop*<br>
Suggested methods — geometry, trails<br>
Controls — link count, tension speed, mesh tint

## Underwater Flight

Penguins steer through the water with flipper strokes and banking turns and trail air bubbles before bursting out onto the surface.

### Flipper Stroke Arc

A penguin swims through a clear water column, its flippers sweeping in wide arcs while a thin stream of bubbles follows its body.

*observed · body · loop*<br>
Suggested methods — animation, fluids<br>
Controls — stroke speed, arc depth, bubble rate

### Bubble Trail

Air bubbles stream from a penguin's feathers as it turns sharply, each one rising straight up until the column breaks into separate spheres.

*observed · body · sustained*<br>
Suggested methods — particles, fluids<br>
Controls — bubble size, trail length, rise speed

### Sea Breach Leap

A penguin bursts out of the water and arcs into the air, sheeting water off its back and catching the sunlight as it lands on the ice.

*observed · scene · once*<br>
Suggested methods — fluids, lighting<br>
Controls — breach height, sheet spread, glint strength

### Krill Swirl

A shoal of krill folds into a dense spiral as penguins sweep through it in a loose line, and the shoal reforms behind them.

*observed · scene · loop*<br>
Suggested methods — fields, particles<br>
Controls — krill density, swirl speed, reform delay

### Light Shafts

Sunlight falls in shafts through the water, and each penguin's passage shifts the shafts into moving bands across the seabed.

*observed · scene · sustained*<br>
Suggested methods — lighting, volumes<br>
Controls — shaft count, light tilt, band speed

### Wing Thrust Map

A cutaway shows a penguin's flipper tracing figure eights through the water, leaving a stroke pattern that marks where thrust builds.

*designed · object · loop*<br>
Suggested methods — geometry, trails<br>
Controls — stroke trace, loop span, thrust tint

### Bent Light Halo

A penguin pushes through the water and a faint halo of bent light moves with it, pressing the water aside into a clean curved lens.

*imagined · body · loop*<br>
Suggested methods — distortion, refraction<br>
Controls — halo radius, lens strength, halo speed

### Spiral Bubble Stair

A penguin fires a jet of water that holds its shape as a temporary spiral stair of bubbles, which the bird climbs before dropping away.

*imagined · body · transition*<br>
Suggested methods — fluids, time<br>
Controls — spiral height, step count, dissolve speed

## Imagined Seabirds

Invented seabirds follow rules that no living flock has shown and yet each stays legible as a bird that flies or dives or nests.

### Tide-Bell Gull

A gull with a glass throat rings a low tone at each wingbeat, and every ring lights a pale blue circle on the water below it.

*imagined · body · loop*<br>
Suggested methods — audio, lighting<br>
Controls — ring pitch, glow radius, beat rate

### Sky-Anchored Gannet

A gannet dropping toward the sea trails a rope of light from its tail, anchored to a fixed point so the dive can only run along the rope.

*imagined · scene · reactive*<br>
Suggested methods — volumes, fields<br>
Controls — rope length, anchor height, rope tension

### Mirror Flock

Each gull in a flock throws a mirror copy of itself into the sea below, and the copies swim upward to rejoin the flock in the air.

*imagined · landscape · loop*<br>
Suggested methods — reflection, instancing<br>
Controls — mirror depth, flock size, copy rise

### Inverted Burrow Entry

A puffin sinks into a cliff face and emerges from the rock inverted, its path bending through stone as if the cliff were water.

*imagined · object · transition*<br>
Suggested methods — depth, distortion<br>
Controls — entry angle, bend radius, emerge speed

### Ice-Feather Bloom

A huddled penguin grows a fan of crystal feathers that thicken through the blizzard and drop away as slivers when the storm passes.

*imagined · body · sustained*<br>
Suggested methods — growth, particles<br>
Controls — fan spread, growth rate, shed count

### Banded Stack Roost

A sea stack gains one band of color for each bird that roosts on its ledges, until the column is striped from base to summit.

*imagined · scene · sustained*<br>
Suggested methods — procedural, color<br>
Controls — stripe count, band saturation, growth rate

### Lantern Petrel

A storm petrel carries a row of small lanterns along its wings, and each lantern flares in turn when the bird's shadow crosses a wave.

*imagined · body · reactive*<br>
Suggested methods — lighting, ribbons<br>
Controls — lantern count, flare rate, tail length

### Tidal Hymn Colony

A penguin colony hums a slow chord that rises and falls with the tide, and each bird's voice lights a band of pale color across the ice.

*imagined · landscape · sustained*<br>
Suggested methods — audio, instancing<br>
Controls — song pitch, colony spread, wave phase
