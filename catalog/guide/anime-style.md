[All domains](../README.md) · [Source data](../domains/anime-style.json) · [Contribution guide](../../CONTRIBUTING.md)

# Anime Visual Language

Hand-drawn conventions that carry motion, feeling, place and pacing through exaggerated shape, timing and framing.

64 concept briefs. Each suggests a visual event, rendering methods and adjustable controls.

- [Motion Shorthand](#motion-shorthand)
- [Expression Marks](#expression-marks)
- [Chibi Interludes](#chibi-interludes)
- [Petal Openings](#petal-openings)
- [Sky Establishing](#sky-establishing)
- [Window Reflections](#window-reflections)
- [Rooftop Scenes](#rooftop-scenes)
- [Pacing and Hold](#pacing-and-hold)

## Motion Shorthand

Show how drawn speed, smear and in-between frames turn a moving figure into a readable burst of force.

### Dash Speed Streaks

A runner stays in place while dark streaks rush past the edges of the frame. The streaks thin to a few hairlines as the pose snaps back to calm.

*designed · body · transition*<br>
Suggested methods — trails, motion<br>
Controls — line density, burst angle, fade length

### Stretched Smear Frame

A head whips sideways and the drawing stretches into a single wedge of paint. Two faint copies of the face bracket the sharp pose for one flash before settling.

*designed · body · once*<br>
Suggested methods — animation, trails, distortion<br>
Controls — smear length, ghost count, stretch angle

### Inbetween Burst

Between two poses a run of rough hand-drawn in-betweens swells with uneven line weight. Each wobbling frame reads as a surge of force that pushes the figure forward.

*designed · body · once*<br>
Suggested methods — animation, motion, texture<br>
Controls — keyframe gap, inbetween count, wobble amount

### Swing Pan Streaks

The camera swings across a schoolyard and every background dissolves into horizontal streaks. The streaks collapse into a clean new scene exactly on the cut.

*designed · scene · transition*<br>
Suggested methods — camera, motion, compositing<br>
Controls — pan speed, blur width, cut point

### Afterimage Trail

A figure running past the camera leaves a stack of pale copies that slide back along its path. Each copy holds an older pose for a fraction of a second.

*inferred · body · sustained*<br>
Suggested methods — trails, motion, fields<br>
Controls — trail length, fade curve, offset spacing

### Ink Wind Rush

A gust of wind is drawn as thousands of thin ink strokes that pull a whole street one way. Each stroke bends around the characters and leaves a faint wake behind.

*imagined · scene · sustained*<br>
Suggested methods — ribbons, fields, noise<br>
Controls — gust width, ink density, stroke count

### Kinetic Stretch Field

A hillside stretches toward a passing train like warm taffy, then snaps back on a steady pulse. Each stretch lays a fresh ridge of blurred trees along the edge of the frame.

*imagined · landscape · loop*<br>
Suggested methods — distortion, animation, geometry<br>
Controls — stretch ratio, pulse period, horizon tilt

### Motion Line Radio

Each spoken syllable launches a short line that scatters outward in a radial burst. The lines carry the rhythm of the voice and fade as the speaker finishes.

*imagined · abstract · reactive*<br>
Suggested methods — audio, typography, geometry<br>
Controls — beat sensitivity, line spacing, glyph size

## Expression Marks

Describe the small drawn symbols that show sweat, irritation, delight and shifting mood on a face.

### Sweat Drop Bead

A single bead rolls down a face as a flat blue teardrop. It hangs at the chin for a beat, then flicks away as the character shrugs.

*designed · micro · once*<br>
Suggested methods — particles, motion, decals<br>
Controls — bead size, fall speed, splash count

### Anger Cross Marks

Four small cross marks snap onto a temple in a quick pop. They pulse twice in time with a clipped voice, then shrink away in a single tick.

*designed · body · once*<br>
Suggested methods — decals, geometry, motion<br>
Controls — cross size, pulse count, pop speed

### Sparkle Eye Burst

The eye fills with a sudden grid of bright glints that spin around the pupil. The glints drain into one white highlight as the expression softens.

*designed · micro · transition*<br>
Suggested methods — lighting, geometry, color<br>
Controls — star count, glint radius, iris brightness

### Gloom Cloud Overhead

A dark gray cloud hangs over a slumped head and drops single drops onto the hair. It thins as the character brightens and leaves only a faint bead behind.

*designed · body · sustained*<br>
Suggested methods — particles, decals, noise<br>
Controls — cloud size, drip rate, ink density

### Blush Bloom Wash

A pink wash blooms across the cheeks and spreads into faint bars over the nose. It fades back to skin tone as the eyes look away.

*designed · body · sustained*<br>
Suggested methods — color, sprites, depth<br>
Controls — blush size, bloom spread, soft edge

### Ear Steam Vent

Each time the character is provoked, thin steam curls out of both ears and spins into small spirals. The puffs thin to nothing as the argument cools.

*imagined · body · reactive*<br>
Suggested methods — particles, fluids, noise<br>
Controls — puff count, spiral tightness, rise speed

### Cold Sparkle Shake

A quick shiver sends a shower of bright specks off the hair and shoulders. They drift downward in a loop and wink out at different heights.

*designed · body · loop*<br>
Suggested methods — particles, lighting, motion<br>
Controls — shiver rate, spark count, drop height

### Shadow Eye Mask

A flat dark shape slides across the upper face to hide the eyes. A small highlight pricks through the shadow just before the mask wipes away.

*designed · micro · transition*<br>
Suggested methods — shadows, masking, color<br>
Controls — mask edge, shade depth, wipe time

## Chibi Interludes

Cover the squashed, simplified cutaways that drop a character into a comic aside before the main scene returns.

### Chibi Head Swap

A tall character shrinks into a round-headed version with tiny legs. The swap lands with a squash and a small hop before the scene snaps back.

*designed · body · once*<br>
Suggested methods — geometry, motion, animation<br>
Controls — head ratio, squash amount, swap delay

### Super Deformed Reaction

The face collapses into a flat round sketch with enormous eyes and a tiny mouth. It holds for three frames while a bold word pops above the head.

*designed · micro · once*<br>
Suggested methods — animation, typography, sprites<br>
Controls — face scale, jaw drop, hold frames

### Cutaway Gag Panel

The scene slices into a stack of small framed panels that each show a tiny doodle. Each panel slides in from a different side before the main shot returns.

*designed · screen · transition*<br>
Suggested methods — compositing, masking, typography<br>
Controls — panel count, cut speed, border width

### Doodle Shrink Chase

A line-drawn figure runs across a notebook page and shrinks with each lap until it is a dot. Its pen trail loops the page and restarts at full size.

*imagined · scene · loop*<br>
Suggested methods — sprites, motion, depth<br>
Controls — chase length, shrink rate, pen trail

### Chibi Stack Tower

Each reaction adds another tiny round head to a column on a desk. The column wobbles harder with every addition and topples once the count passes a fixed number.

*imagined · object · reactive*<br>
Suggested methods — instancing, geometry, motion<br>
Controls — stack count, wobble rate, topple delay

### Pastel Bubble Pocket

The background turns into a pastel dome of soft bubbles and characters float inside with oversized heads. The bubble walls wobble whenever someone speaks inside.

*imagined · landscape · sustained*<br>
Suggested methods — volumes, refraction, color<br>
Controls — bubble size, tint shift, wall thickness

### Miniature Cutaway Glow

A bright bloom shrinks the subject from full size to a palm-sized figure in one motion. The bloom fades as the figure settles onto a tabletop.

*designed · object · transition*<br>
Suggested methods — scattering, lighting, depth<br>
Controls — glow radius, scale speed, bloom decay

### Ink Hand Doodle

A hand drawing a tiny figure leaves a thin pen line that loops around the page. Each pass of the loop repeats with small changes in the jitter of the stroke.

*designed · body · loop*<br>
Suggested methods — ribbons, motion, texture<br>
Controls — hand speed, line jitter, loop length

## Petal Openings

Frame sakura-style petal drifts as slow opening shots that set season, place and mood before the story starts.

### Petal Drift Opening

Pale pink petals fall past a branch in layers at different depths. The scene slowly clears as the frame settles on the school gate.

*designed · landscape · sustained*<br>
Suggested methods — particles, fields, depth<br>
Controls — petal count, drift speed, depth spread

### Branch Gust Petals

A breeze shakes a branch and sends a flurry of petals across the frame. The flurry settles into scattered drops on the path below.

*observed · object · reactive*<br>
Suggested methods — particles, fields, motion<br>
Controls — gust strength, petal spread, return time

### Petal Wipe Transition

Petals sweep across the screen and carry the next scene in with them. Each petal reveals a patch of new image as it passes over the old one.

*designed · screen · transition*<br>
Suggested methods — masking, particles, compositing<br>
Controls — wipe speed, petal density, edge softness

### Petals on Water

Petals float on a narrow canal and gather into slow rings that turn with the current. Each ring drifts apart and reforms at a new spot on the water.

*observed · landscape · loop*<br>
Suggested methods — reflection, distortion, particles<br>
Controls — ripple spacing, petal count, current speed

### Blossom Cloud Storm

A soft storm of petals fills the street until it becomes one pink cloud. Sunlight pierces the cloud in narrow shafts that track the wind.

*imagined · scene · sustained*<br>
Suggested methods — particles, volumes, lighting<br>
Controls — cloud density, storm speed, sunlight gap

### Petal Count Ledger

Each petal that lands on a sheet is marked by a small number at its edge. The numbers stack into a tally that rolls over when a row is full.

*imagined · abstract · once*<br>
Suggested methods — data, typography, particles<br>
Controls — count rate, ledger spacing, tally speed

### Petal Vein Freeze

A single petal freezes mid-fall and its veins crack into fine lines. The cracks spread across the frame and reveal the next season beneath.

*imagined · micro · transition*<br>
Suggested methods — particles, growth, fracture<br>
Controls — vein count, fracture rate, fade speed

### Petal Fog Thinning

A pale pink haze covers the hillside at dawn and thins as the sun rises. The distant ridges appear one at a time through the thinning haze.

*designed · landscape · transition*<br>
Suggested methods — volumes, color, depth<br>
Controls — fog density, color shift, clear speed

## Sky Establishing

Set the sky and clouds as wide opening frames that carry time of day, weather and the mood of a town.

### Sky Dome Establishing

A tall blue gradient fills the top of the frame and a row of cloud shelves hangs across the middle. The camera tilts down slowly to meet the town below.

*designed · planetary · sustained*<br>
Suggested methods — volumes, color, depth<br>
Controls — sky gradient, cloud height, camera tilt

### Cloud Scroll Drift

Layered clouds slide past at different speeds to mark the passage of time. The layers loop back to their start as the sky shifts toward evening.

*designed · landscape · loop*<br>
Suggested methods — volumes, motion, texture<br>
Controls — scroll speed, cloud scale, layer count

### Sunset Cloud Edge

The lower edges of a cloud bank catch orange light in a thin bright seam. The seam moves toward the horizon as the sun sinks behind the rooftops.

*observed · landscape · sustained*<br>
Suggested methods — lighting, volumes, color<br>
Controls — edge glow, sun angle, band count

### Cumulus Tower Cut

A tall cumulus tower rises above the skyline and the camera cuts beneath it. The lit top of the tower stays bright while its base falls into shade.

*observed · landscape · once*<br>
Suggested methods — volumes, depth, lighting<br>
Controls — tower height, sun glow, cut angle

### Painted Sky Peel

The sky is peeled away like a painted sheet, revealing a second sky in a different color. The edge curls back in a clean arc to show the new layer beneath.

*designed · screen · transition*<br>
Suggested methods — masking, color, compositing<br>
Controls — peel speed, hue shift, edge curl

### Cloud Ring Planet

A ring of cloud circles a small planet above the town. The ring tilts across the sky once per cycle and throws a soft shadow onto the street.

*imagined · cosmic · loop*<br>
Suggested methods — volumes, geometry, lighting<br>
Controls — ring tilt, orbit speed, cloud count

### Sky Sea Inversion

The cloud layer flips and becomes a sea below the camera while the ground hangs above. The two views swap places in a slow turn of the frame.

*imagined · planetary · transition*<br>
Suggested methods — volumes, refraction, depth<br>
Controls — inversion speed, sea height, horizon tilt

### Cloud Grain Sketch

A cloud is drawn as a pencil sketch whose lines grow denser at the shadowed edges. The grain shifts gently as the wind moves the cloud.

*designed · micro · sustained*<br>
Suggested methods — texture, sprites, noise<br>
Controls — grain size, sketch density, edge rough

## Window Reflections

Show train glass as a second picture, where passing scenery, passengers and carriage lights layer over one another.

### Train Window Overlay

A passenger's face floats over a moving landscape in the train window. The two images slide against each other and the reflection sharpens as the train slows.

*designed · scene · sustained*<br>
Suggested methods — reflection, compositing, depth<br>
Controls — reflection opacity, pane count, pass speed

### Glass Tunnel Flash

Entering a tunnel turns the window into a dark mirror that flashes light between lamp posts. Each flash strips another layer of the outside scene away.

*observed · scene · transition*<br>
Suggested methods — reflection, lighting, motion<br>
Controls — flash rate, tunnel length, glass tint

### Platform Pass Copies

A train slides past a crowded platform and each window catches a brief copy of the people outside. The copies stream backward and fold into the glass as the train stops.

*observed · scene · once*<br>
Suggested methods — reflection, motion, depth<br>
Controls — platform speed, reflection width, stop time

### Rain Window Stream

Rain runs down a window in thin streams that bend the city lights behind the glass. The streams merge and split as the train speeds up.

*observed · object · sustained*<br>
Suggested methods — fluids, refraction, reflection<br>
Controls — drip count, refract strength, stream speed

### Reflected Hall Tilt

The reflected corridor in the window tilts toward the passenger as the train curves. Each curve folds the corridor to a new angle, then it unrolls to a straight hallway again.

*imagined · scene · loop*<br>
Suggested methods — reflection, geometry, depth<br>
Controls — tilt angle, hall width, loop length

### Glass Lantern Pair

Two warm carriage lamps reflect as a bright pair in the glass. Their reflections brighten when a door opens and dim again as the door closes.

*designed · object · reactive*<br>
Suggested methods — lighting, reflection, color<br>
Controls — lamp spacing, glow radius, flicker rate

### Unfolding Window City

A window reflects an entire city that unfolds like a sheet of paper, each layer sliding aside. The last layer shows the passenger from a view above the tracks.

*imagined · planetary · transition*<br>
Suggested methods — depth, reflection, instancing<br>
Controls — fold count, city spacing, unfold speed

### Mirror Panel Shimmer

The window splits into a grid of small panels that each tint the view a different color. The panels shimmer as the train passes through sunlit fields.

*imagined · abstract · sustained*<br>
Suggested methods — refraction, geometry, color<br>
Controls — shimmer rate, panel count, hue spread

## Rooftop Scenes

Set school rooftops as quiet and open places where wind, light and distance carry conversations and small events.

### Rooftop Wind Hair

Two students sit on a rooftop with hair lifted by a steady breeze. Each strand traces a clean arc and settles back in turn.

*designed · body · sustained*<br>
Suggested methods — motion, particles, animation<br>
Controls — hair lift, gust rate, strand count

### Fence Shadow Lines

A chain-link fence casts long diagonal shadows across the concrete. The shadows stretch as the sun lowers behind the school building.

*designed · scene · sustained*<br>
Suggested methods — shadows, depth, geometry<br>
Controls — fence spacing, sun angle, shadow length

### Lunch Box Focus

A small lunch box sits in the foreground while the sky fills the upper frame. The focus slides from the box to the distant horizon.

*observed · scene · once*<br>
Suggested methods — color, depth, masking<br>
Controls — frame width, sky share, focus depth

### Sunset Confession Band

Two figures stand in a band of sunset light at the roof edge. The band narrows to a single bright strip as the conversation turns serious.

*designed · body · transition*<br>
Suggested methods — lighting, color, compositing<br>
Controls — light angle, warm shift, fade time

### Empty Rooftop Loop

A rooftop with no people shows dust and leaves drifting across the tiles in an endless loop. Each leaf turns once before it falls out of frame.

*observed · scene · loop*<br>
Suggested methods — motion, depth, texture<br>
Controls — scroll speed, wind gust, stain count

### Pigeon Roof Lift

Pigeons on the roof lift off in a single arc when a door bangs open. They return in a loose ring and settle along the parapet.

*designed · scene · reactive*<br>
Suggested methods — instancing, motion, geometry<br>
Controls — flock size, scatter speed, return delay

### Rooftop Star Hatch

The rooftop opens into a hatch that shows a field of stars above the clouds. The hatch widens until the stars fill the whole frame.

*imagined · cosmic · transition*<br>
Suggested methods — particles, depth, lighting<br>
Controls — star density, hatch size, pull speed

### Rooftop Memory Slices

The rooftop breaks into slices that each show a different time of day. The slices slide back into one clean picture as the memory clears.

*imagined · abstract · transition*<br>
Suggested methods — fracture, motion, color<br>
Controls — slice count, memory blur, color drain

## Pacing and Hold

Show how frame rate, held poses, blank space and panel cuts set the rhythm of a shot.

### On Twos Stutter

A character moves in pairs of still frames so the motion stutters on a steady beat. Single frames drop out one at a time as the body slows.

*designed · body · loop*<br>
Suggested methods — animation, motion, time<br>
Controls — hold length, jitter rate, drop count

### Ma Pause Frame

A single held frame keeps a near-empty street with one sign and a drifting leaf. The quiet stretches across the frame until the next line of dialogue breaks it.

*designed · scene · sustained*<br>
Suggested methods — color, depth, compositing<br>
Controls — empty share, hold length, dust speed

### Eye Close Cut

The frame closes like a lid over one character's eyes and opens onto a new place. The black lid holds for a beat before the next scene slides into view.

*designed · body · transition*<br>
Suggested methods — masking, shadows, motion<br>
Controls — lid speed, cut point, hold time

### Blink Slat Shutter

Thin slats of the next scene flip open across the frame in quick succession. Each slat turns at a slightly different moment to leave a jagged seam.

*designed · screen · transition*<br>
Suggested methods — masking, geometry, compositing<br>
Controls — slat count, flip speed, gap width

### Still Petal Hold

Every petal in the shot stops for a long beat before drifting again. The stillness spreads from the nearest petal outward through the frame.

*imagined · micro · once*<br>
Suggested methods — time, particles, depth<br>
Controls — freeze time, drift resume, petal count

### Reverse Motion Ghost

A jump reverses briefly and leaves the figure's earlier poses hanging in the air like flip-book sheets. The ghosts sink back into the present pose one by one.

*imagined · body · reactive*<br>
Suggested methods — trails, time, animation<br>
Controls — rewind rate, ghost count, trail fade

### Frame Rate Shift

The scene switches between slow and fast frame rates across a sharp edge. Each side of the edge shows a different sense of time as the boundary sweeps the picture.

*imagined · scene · transition*<br>
Suggested methods — time, motion, post<br>
Controls — rate change, blur width, settle time

### Sequence Mosaic Stripe

The frames of a sequence line up as vertical stripes that each play a different moment. The stripes cycle left to right so the whole sequence reads at once.

*imagined · abstract · loop*<br>
Suggested methods — sprites, geometry, color<br>
Controls — stripe count, cycle rate, tint spread
