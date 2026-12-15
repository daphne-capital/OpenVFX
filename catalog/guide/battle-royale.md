[All domains](../README.md) · [Source data](../domains/battle-royale.json) · [Contribution guide](../../CONTRIBUTING.md)

# Battle Royale and Extraction

A last-stand match played across a shrinking map, showing storm walls, falling players, flares, rarity beams, revives, final squads and the signals that guide everyone home.

64 concept briefs. Each suggests a visual event, rendering methods and adjustable controls.

- [Closing Storm Walls](#closing-storm-walls)
- [Sky Drop and Glide Trails](#sky-drop-and-glide-trails)
- [Supply Drop Flares](#supply-drop-flares)
- [Loot Rarity Beams](#loot-rarity-beams)
- [Knockdown and Revive](#knockdown-and-revive)
- [Last Squad Standing](#last-squad-standing)
- [Extraction Countdown Flares](#extraction-countdown-flares)
- [Ping Markers in the Field](#ping-markers-in-the-field)

## Closing Storm Walls

Shrink a playable circle into a wall of weather, showing the edge advance, collapse and leave a clear ring behind.

### Gray Curtain Front

A gray curtain of storm rises from the horizon and creeps inward across the valley. Its leading edge darkens the grass as it passes, then rolls over the ridge in a slow wave.

*observed · landscape · sustained*<br>
Suggested methods — volumes, fields, motion<br>
Controls — wall height, advance speed, rain density

### Edge Collapse Ribbon

A section of the boundary wall breaks loose from its base and topples inward in one heavy slab. Dust and torn sheets of rain ride the fall, leaving a bare ridge where the storm stood.

*observed · landscape · once*<br>
Suggested methods — meshes, fracture, particles<br>
Controls — segment width, collapse delay, debris count

### Shrinking Ring Map

A glowing ring on a flat map contracts in three measured steps, each step sliding the old boundary outward as a dim, dotted outline. The label on the outline fades as the new circle settles.

*designed · screen · transition*<br>
Suggested methods — geometry, masking, typography<br>
Controls — ring radius, pulse rate

### Storm Eye Inversion

At the center of the closing circle the sky drops into a calm, inverted bowl. The storm wall curls around this quiet eye and pulls the whole sky down until the valley floor becomes the ceiling.

*imagined · landscape · transition*<br>
Suggested methods — depth, distortion, compositing<br>
Controls — eye diameter, inversion depth

### Walls That Fold Back

A player steps across the boundary and the storm wall folds back like a pleated screen. Each crease opens a little more clear sky until the wall unfolds again behind the runner.

*imagined · scene · reactive*<br>
Suggested methods — meshes, displacement, time<br>
Controls — fold count, retreat delay, fold depth

### Storm Sand Tide

Fine sand piles against the storm line and rolls over itself in a steady breaker. Each crest spills into the clear ground, then settles back into the same restless wave.

*observed · landscape · loop*<br>
Suggested methods — particles, fields, noise<br>
Controls — grain size, tide speed

### Lightning Behind the Wall

A distant bolt lights the storm wall from behind for a single brief instant. The wall turns into a sheet of translucent stone, and the silhouettes of ruined rooftops appear inside it.

*inferred · scene · once*<br>
Suggested methods — lighting, shadows, depth<br>
Controls — bolt spacing, flash width

### Ground Left Behind

Behind the retreating wall, the ground dries in pale concentric bands that mark each old boundary. The bands fade slowly as green grass returns from the center outward.

*observed · landscape · sustained*<br>
Suggested methods — decals, color, growth<br>
Controls — band count, fade speed, grass spread

## Sky Drop and Glide Trails

Show players falling from a transport, bending glide trails through clouds and opening into controlled descents toward the ground.

### Transport Door Plunge

A transport door slides open and a single figure drops into the bright open air. Thin white ribbons of cloud stream off the body as it turns over and stretches into a spread fall.

*observed · body · once*<br>
Suggested methods — ribbons, volumes, motion<br>
Controls — fall angle, trail length

### Glide Ribbon Trail

A glider leaves a braided trail that hangs in the sky after the body has passed. Each strand brightens where the wind catches it and fades in order from the oldest end.

*designed · body · sustained*<br>
Suggested methods — ribbons, trails, lighting<br>
Controls — braid count, fade rate

### Wind Current Lanes

Visible lanes of warm air flow across the map like rivers in the sky, each lane tinted differently. Divers who cross one drift faster, and the lane peels into bright spirals behind them.

*imagined · landscape · loop*<br>
Suggested methods — fields, fluids, color<br>
Controls — lane width, spiral count

### Parachute Bloom Pop

A canopy blooms open with a sudden puff of white and snaps taut against the sky. The falling figure swings beneath it while the trail behind the canopy thins and disappears.

*observed · body · once*<br>
Suggested methods — meshes, volumes, animation<br>
Controls — canopy width, snap time

### Altitude Cloud Cut

A dense cloud bank parts from the top down as a glider falls through it. Light pours through the cut and paints a bright tunnel that closes behind the figure in soft folds.

*observed · scene · transition*<br>
Suggested methods — volumes, masking, lighting<br>
Controls — cloud depth, cut width

### Drop Path Overlay

A thin dashed arc draws the planned descent across a satellite map of the island. As the drop begins the arc sharpens, grows a bright tip and shortens behind the moving marker.

*designed · screen · reactive*<br>
Suggested methods — geometry, trails, typography<br>
Controls — arc length, tip glow

### Shadow of the Fall

The shadow of each falling player races across the forest canopy ahead of it. Branches bend in the wind of the fall, then spring back once the shadow passes.

*observed · landscape · loop*<br>
Suggested methods — shadows, distortion, noise<br>
Controls — shadow offset, canopy sway

### Plunge Through Mirror Sky

A falling figure dives through a mirror-smooth layer of cloud and the surface closes behind in rings. Below, the whole valley appears upside down in the reflection until the figure lands.

*imagined · scene · transition*<br>
Suggested methods — reflection, refraction, depth<br>
Controls — layer thickness, ring spacing

## Supply Drop Flares

Mark a falling supply canister with colored smoke and flare light so nearby players can see where it lands and when it opens.

### Red Smoke Column

A flare fired from a rooftop throws a bright red plume into the evening haze. The column drifts sideways with the wind, widening into a pink haze that lights the nearby roofs.

*observed · landscape · sustained*<br>
Suggested methods — particles, volumes, lighting<br>
Controls — plume width, drift angle

### Canister Descent Glow

A supply canister falls under a slowing fan of light, its warm glow streaking upward behind it. Each time the fan flexes the glow flickers brighter before the canister settles on the grass.

*observed · object · sustained*<br>
Suggested methods — lighting, trails, motion<br>
Controls — fall speed, glow length

### Pistol Flare Turn

A pistol flare arcs over a crowd of players and everyone turns toward the same point. Their shadows swing in unison around the flare's landing point, each one pointing at the new supply drop.

*designed · scene · reactive*<br>
Suggested methods — lighting, shadows, motion<br>
Controls — arc height, turn delay

### Sphere of Signal Sparks

A flare breaks into a slow sphere of colored sparks that hangs above the drop zone. The sparks drift apart in layered rings, each ring tinted to show what kind of supply waits below.

*imagined · scene · sustained*<br>
Suggested methods — particles, color, geometry<br>
Controls — sphere radius, ring count

### Beacon Drift Across Fog

A red beacon hangs in fog and its light spreads into a soft halo. As the fog thins the halo tightens to a hard point, then loosens again as more mist rolls in.

*observed · landscape · loop*<br>
Suggested methods — scattering, volumes, lighting<br>
Controls — halo radius, fog density

### Landing Scorch Ring

A flare lands on wet gravel and burns in a hissing bright white circle. The ring dims where the grass is wet, then flares again as a fresh crate lowers into its center.

*observed · landscape · once*<br>
Suggested methods — decals, lighting, color<br>
Controls — ring radius, flare duration

### Flare Beam Reversed

A descending flare throws its beam up into the clouds. Each cloud glows where the light passes, and a second supply drop appears as a bright dot inside one of them.

*imagined · landscape · transition*<br>
Suggested methods — lighting, volumes, compositing<br>
Controls — beam length, cloud glow

### Flare Star Chart

A flare drop lights a constellation of tiny flares across the sky, each one marking a supply pod. Lines of light join them into a star chart that dims one point at a time as pods open.

*imagined · landscape · sustained*<br>
Suggested methods — lighting, geometry, time<br>
Controls — flare count, dim delay

## Loot Rarity Beams

Show rarity tiers as light columns over contested drops, read from far off by color, height, pulse and how they meet the terrain.

### Beam Seen Across Ridges

From across the valley a single column of light rises above a far ridge, its tint showing the item's tier. Hills hide its base, so only the bright top shows, like a star pinned to the horizon.

*designed · landscape · sustained*<br>
Suggested methods — lighting, depth, scattering<br>
Controls — beam height, haze density

### Contested Beam Pulse

A beam pulses faster while another squad moves toward the same spot, and its color drains toward gray as the claim weakens. Each pulse brightens the fog around the base.

*designed · landscape · reactive*<br>
Suggested methods — color, animation, fields<br>
Controls — pulse rate, drain speed

### Beam Behind Smoke

A beam rises through a smoke screen and blurs into a wide, soft column. The smoke lifts in one gust and reveals a sharp stripe of light that was hidden all along.

*designed · landscape · reactive*<br>
Suggested methods — volumes, masking, scattering<br>
Controls — smoke density, gust speed

### Beam Down a Well

A beam drops straight down into a dark well and lights the walls of its shaft in bands. Each band shows a floor below, so the column reads like a stack of rooms.

*imagined · scene · sustained*<br>
Suggested methods — depth, lighting, geometry<br>
Controls — shaft depth, band count

### Lighthouse Beam Sweep

A beam turns slowly like a lighthouse, sweeping its light across the map once each cycle. Wherever the sweep crosses a hillside, the ground lights in a bright stripe that lingers for a heartbeat.

*designed · landscape · loop*<br>
Suggested methods — lighting, motion, decals<br>
Controls — sweep speed, stripe width

### Beam Ripple on Water

A beam falls into a river and reflects twice, once from the water and once from the mist above it. Two bright columns meet at the surface and the ripples carry the color downstream.

*designed · landscape · sustained*<br>
Suggested methods — reflection, displacement, color<br>
Controls — ripple speed, reflect depth

### Beam Lattice Over Clearing

Dozens of thin beams rise from scattered drops and join into a lattice over the clearing. Anyone who walks through the lattice tilts the beams toward them, revealing a moving sightline that fades as they leave.

*imagined · landscape · reactive*<br>
Suggested methods — geometry, distortion, fields<br>
Controls — beam count, tilt angle

### Beam Dusk Fade

As night falls, beams darken from the bottom up and the tips burn on alone. The last light of each column lingers above the tree line, marking every open drop until morning.

*inferred · landscape · transition*<br>
Suggested methods — lighting, depth, time<br>
Controls — dusk speed, tip glow

## Knockdown and Revive

Show a downed player slumping, a teammate's reach and the slow climb back to standing, all readable from a distance.

### Knee Drop Ring

A player's legs fold and they sink to the ground in a soft, sudden collapse. A pale ring lights up beneath them and a thin line of light starts ticking upward from the body.

*designed · body · once*<br>
Suggested methods — animation, lighting, geometry<br>
Controls — ring radius, tick rate

### Reach and Hold

A teammate kneels and reaches a hand toward the fallen figure, and a bright thread links their fingertips. The thread holds steady while the channel fills, then snaps off as the revived player rises.

*designed · body · sustained*<br>
Suggested methods — ribbons, lighting, motion<br>
Controls — link length, channel fill

### Revive Pulse Halo

A pale halo of light spreads outward from the reviving player's hands, washing the fallen figure in a slow, warm pulse. The halo shrinks back to a bright point as the channel completes.

*designed · body · sustained*<br>
Suggested methods — lighting, fields, color<br>
Controls — halo radius, pulse period

### Downed Slump Against Wall

A downed figure slumps against a wall and slides slowly down its rough face. Dust drifts from the wall where the body meets the ground, then settles around the still shape.

*observed · body · once*<br>
Suggested methods — particles, animation, depth<br>
Controls — slide speed, dust count

### Rescue in Slow Time

A teammate's reach stretches time into a slow, glassy bubble. Inside it the fallen figure rises frame by frame, while the outside world keeps running at full speed around the bubble.

*imagined · body · transition*<br>
Suggested methods — time, refraction, distortion<br>
Controls — bubble radius, slow factor

### Downed Marker Beacon

A downed player leaves a small flickering beacon at the spot where they fell. It pulses faster as the revive channel nears completion, then vanishes in a quick white flash.

*designed · object · reactive*<br>
Suggested methods — lighting, animation, sprites<br>
Controls — pulse rate, flash length

### Teammates Shade the Fallen

Teammates stand in a ring around the fallen player, and their bodies cast overlapping shadows across the figure. Each new shadow grows darker, until the ring of shade hides the downed player completely.

*designed · scene · sustained*<br>
Suggested methods — shadows, masking, lighting<br>
Controls — ring size, shade depth

### Shared Channel Lift

A row of fallen players rise together as a shared channel of light lifts them off the ground. Their silhouettes stack upward into a single column, then separate and stand on their own.

*imagined · scene · transition*<br>
Suggested methods — displacement, motion, depth<br>
Controls — stack height, separation delay

## Last Squad Standing

Show the last squad shrinking into one shape, a count ticking down and the quiet moment when one team is left standing.

### Last Three Shadows

Only three figures remain on a torn stone plaza, and their shadows stretch toward one another across the cracks. Each step the squad takes shrinks the gap between the shadows until they touch at the center.

*designed · scene · sustained*<br>
Suggested methods — shadows, geometry, motion<br>
Controls — squad spacing, shadow length

### Huddle Under Signal Light

A squad gathers in a tight huddle around a single dim flickering signal light. Each member's breath rises as a faint plume, and the plumes lean together before drifting apart again.

*observed · scene · loop*<br>
Suggested methods — volumes, scattering, lighting<br>
Controls — huddle radius, plume lean

### Squad Blurs Into One Outline

As the last squad closes ranks, their outlines blur together into one wide silhouette that moves as a unit. Each member's stride stays visible as a ghost step that fades behind the group.

*imagined · scene · sustained*<br>
Suggested methods — fields, trails, masking<br>
Controls — blur amount, ghost count

### Victory Smoke at Dawn

When the final opponent falls, a single column of colored smoke climbs straight up into the first light of morning. Its base stays still while the top spreads out in a slow, sweeping arc.

*designed · landscape · once*<br>
Suggested methods — volumes, lighting, time<br>
Controls — column width, arc spread

### Camera Pulls Back to Three

The camera drifts up and away from the last three players until the whole arena fits inside one frame. The walls of the final ring fold inward around the tiny figures like the petals of a closing flower.

*designed · landscape · transition*<br>
Suggested methods — camera, geometry, motion<br>
Controls — zoom speed, petal count

### Survivor Count Ticker

A count in the corner of the screen ticks down one digit at a time. Each elimination flips the number with a bright hinge, and the final digit holds steady in a bold, saturated tone.

*designed · screen · reactive*<br>
Suggested methods — typography, animation, color<br>
Controls — digit speed, ticker glow

### Squad Met by Its Echoes

A final squad leaves faint copies of itself, each one delayed by a few seconds. The echoes walk the same path, and the lead figure turns to meet its own earlier selves.

*imagined · scene · loop*<br>
Suggested methods — time, feedback, sprites<br>
Controls — echo delay, echo fade

### Silhouette Without Light

A last player stands alone in an open field while a silhouette slowly fills the frame behind them. The silhouette has the same shape as the player, but it casts no light, and the grass bends away from it.

*imagined · landscape · sustained*<br>
Suggested methods — shadows, displacement, lighting<br>
Controls — silhouette size, bend radius

## Extraction Countdown Flares

Show the extraction zone as a beacon that counts down with flares, smoke and a pickup aircraft descending through the signal.

### Flare Ring on Pad

A landing pad is ringed by flares that burn down one at a time. When each one goes out, the light ring shrinks toward the center until a single flare remains at the heart of the pad.

*designed · landscape · sustained*<br>
Suggested methods — lighting, fields, time<br>
Controls — flare count, ring radius

### Smoke Clock Column

Colored smoke rises from the pad in measured puffs, one for each second left on the countdown. The puffs stack into a pale tower that leans in the wind and thins as the timer runs out.

*designed · landscape · sustained*<br>
Suggested methods — volumes, particles, time<br>
Controls — puff interval, tower lean

### Pickup Aircraft Descent

A pickup aircraft descends through the haze above the pad, its rotor wash blowing the flare smoke outward in a wide ring. Dust and the flare light stream around its skids as it settles.

*designed · scene · transition*<br>
Suggested methods — fluids, volumes, lighting<br>
Controls — rotor speed, wash radius

### Final Warning Glow

A final warning flare bursts above the pad in a bright, slow pulse. Its light ripples across the surrounding grass, and every shadow in range stretches toward the landing zone.

*designed · landscape · once*<br>
Suggested methods — lighting, shadows, displacement<br>
Controls — pulse width, ripple speed

### Mirror Bars Point Home

The pad's flare light bounces off a field of mirrored panels, which reflect it in long bars across the valley. Each bar points back toward the pad, so every lost player can follow the signal home.

*imagined · landscape · sustained*<br>
Suggested methods — reflection, geometry, lighting<br>
Controls — panel count, bar width

### Extraction Timer Bar

A thin bar along the top of the screen shrinks as the extraction window closes. Its color shifts from calm to warning as the last tenth fills, and small ticks mark each remaining flare.

*designed · screen · sustained*<br>
Suggested methods — typography, geometry, color<br>
Controls — bar length, tick spacing

### Pad Light Collapses

The pad's flares burn out in a final cascade, and the landing light collapses into a single point. The point stretches into a bright vertical line that rises through the haze and disappears.

*designed · landscape · transition*<br>
Suggested methods — lighting, motion, volumes<br>
Controls — cascade speed, line length

### Countdown Written in Smoke

Extraction flares spell out the remaining seconds in the sky, each digit written by a column of smoke that the wind slowly erases from the edges.

*imagined · landscape · sustained*<br>
Suggested methods — volumes, typography, fields<br>
Controls — digit size, erase rate

## Ping Markers in the Field

Show the quick marks players drop on the map and the world, from ground pulses to arrows that point through walls.

### Ground Ping Pulse

A quick ring of light blooms on the ground where a player taps to mark a spot. The ring expands twice, then settles into a small diamond that stays visible through nearby walls.

*designed · object · once*<br>
Suggested methods — lighting, animation, sprites<br>
Controls — pulse count, marker size

### Sightline Arrow Through Walls

A ping aimed at a hostile draws a thin arrow that shoots through a wall and fades on the far side. The arrow bends slightly around corners, pointing toward the spot where the target was last seen.

*designed · scene · reactive*<br>
Suggested methods — geometry, depth, trails<br>
Controls — arrow length, bend amount

### Minimap Ping Ripple

On the minimap, a ping appears as a bright ripple that spreads outward in a color chosen by its sender. Teammates see the ripple reach their own map edge and fade out in order.

*designed · screen · once*<br>
Suggested methods — sprites, animation, color<br>
Controls — ripple speed, sender tint

### Ping Flags on the Ridge

A ping marker planted on a hill leans into the wind and waves a flag of colored cloth that shows its message. Each new marker pushes the older ones into a line of fading flags along the ridge.

*designed · landscape · sustained*<br>
Suggested methods — ribbons, animation, motion<br>
Controls — flag count, flutter speed

### Marks Printed on Mist

A ping printed into fog hangs as a ring of luminous dots. Anyone who walks through the fog steers the dots apart, and they re-form into the marker's shape as the fog settles again.

*imagined · landscape · reactive*<br>
Suggested methods — particles, fields, depth<br>
Controls — dot count, settle time

### Ping in a Stone Tunnel

A ping sent into a narrow tunnel returns as a series of marks that step deeper into the rock. Each echo lands farther away than the last, carrying a faint outline of the room it bounced from.

*inferred · scene · once*<br>
Suggested methods — feedback, depth, trails<br>
Controls — echo count, echo fade

### Ping Decay Stages

A ping fades in stages. First its outline blurs, then the color drains, and at last only a small dot remains. The dot blinks once whenever a teammate passes it.

*designed · screen · transition*<br>
Suggested methods — animation, color, decals<br>
Controls — blur speed, blink delay

### Light Rungs Up the Ridge

A marker dropped at the bottom of a valley grows upward into a ladder of light reaching the nearest ridge. Each rung brightens when a teammate's sightline crosses it, and the ladder dims as they arrive.

*imagined · landscape · reactive*<br>
Suggested methods — geometry, fields, lighting<br>
Controls — rung count, dim rate
