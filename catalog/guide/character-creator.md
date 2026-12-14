[All domains](../README.md) · [Source data](../domains/character-creator.json) · [Contribution guide](../../CONTRIBUTING.md)

# Character Creation and Customization

Visual moments where a character takes shape through sliders, outfits, dyes, turntable previews and randomized looks.

64 concept briefs. Each suggests a visual event, rendering methods and adjustable controls.

- [Slider Sculpting](#slider-sculpting)
- [Outfit Swaps](#outfit-swaps)
- [Color Pickers](#color-pickers)
- [Turntable Previews](#turntable-previews)
- [Randomize Buttons](#randomize-buttons)
- [Dye and Skin Applies](#dye-and-skin-applies)
- [Avatar Systems](#avatar-systems)
- [Presets and Undo](#presets-and-undo)

## Slider Sculpting

Show a face or body reshaping as sliders are dragged, with each change leaving a readable trace of the adjustment.

### Brow Slider Sweep

A brow slider is dragged slowly upward and the forehead lifts in a soft ridge. The shading across the eye socket deepens as the metal track runs out.

*observed · body · sustained*<br>
Suggested methods — meshes, displacement, lighting<br>
Controls — brow height, slider travel, shadow depth

### Jaw Width Scrub

Scrubbing the jaw slider widens the lower face while the cheek contour follows a moment behind. Shadow lines beneath the chin shift and settle when the pointer is released.

*observed · body · reactive*<br>
Suggested methods — meshes, displacement, shadows<br>
Controls — jaw width, drag speed, ridge softness

### Snap-Back Preview

A character flicks between two saved proportions and a faint ghost of the old shape hangs over the new one. The ghost fades out in a quick wipe across the silhouette.

*designed · screen · transition*<br>
Suggested methods — masking, compositing, motion<br>
Controls — snap radius, ghost opacity, settle time

### Proportion Lock Ripple

Locking the limb proportions makes a dragged arm stretch and pull the matching leg along with it. A thin wave of deformation travels along the lock line and stops at the joint.

*designed · body · reactive*<br>
Suggested methods — geometry, fields, displacement<br>
Controls — lock strength, ripple length, limb count

### Caricature Stretch

A caricature slider pushes a nose outward while the head compresses to balance the frame. The stretched features snap into a steady exaggerated pose and hold there.

*observed · body · once*<br>
Suggested methods — distortion, meshes, lighting<br>
Controls — stretch factor, face span, squash time

### Clay Hands Recast

In a close view a sculpting tool smooths fingernail ridges into a rounder knuckle. Fine tool marks melt away from the edge inward as the slider settles.

*inferred · micro · sustained*<br>
Suggested methods — displacement, texture, depth<br>
Controls — knuckle scale, press depth, wipe speed

### Mirror Symmetry Crawl

A symmetry toggle lets one side of the face crawl across to match the other. The seam between the halves glows faintly and then dissolves into a single face.

*designed · body · loop*<br>
Suggested methods — geometry, reflection, motion<br>
Controls — mirror axis, sweep speed, seam width

### Morph Hall of Mirrors

A row of mirrors shows the same face at different slider settings, each pane bending the features further. Every pane repeats the motion one beat late so the whole row ripples like a wave.

*imagined · scene · loop*<br>
Suggested methods — reflection, instancing, distortion<br>
Controls — mirror count, warp curve, drift speed

## Outfit Swaps

Trace garments leaving and arriving on a figure, through reveals, stacks, fastenings and stitched seams.

### Coat Swap in Motion

A walking figure shrugs off a long coat and a short jacket slides on in its place. The sleeves trail for a beat before the hem swings back into a steady stride.

*observed · body · once*<br>
Suggested methods — meshes, animation, motion<br>
Controls — coat length, swap speed, sleeve lag

### Costume Wardrobe Carousel

A rail of hanging outfits turns slowly past a spotlight. Each garment brightens as it crosses the beam and dims again behind a pillar, so the rail keeps a steady rhythm.

*designed · scene · loop*<br>
Suggested methods — instancing, motion, lighting<br>
Controls — rack count, spin speed, spotlight width

### Helmet Peel Reveal

A helmet visor lifts away in one sheet and reveals the face beneath it. The seam where the visor met the collar glows briefly, then fades as the new outfit settles.

*designed · body · transition*<br>
Suggested methods — meshes, masking, compositing<br>
Controls — visor width, peel speed, seam glow

### Layered Fabric Stack

Scarves, vests and sleeves hang on a figure one above another. Each layer drapes a little lower into the shadow beneath, and the gaps between them open and close with breath.

*observed · body · sustained*<br>
Suggested methods — meshes, depth, shadows<br>
Controls — layer count, gap width, sag depth

### Armor Plates Snap On

Armor plates slide onto a bare frame one at a time, each clicking into place with a small bright glint. The last plate closes the chest and the whole suit lights up at once.

*designed · body · once*<br>
Suggested methods — meshes, motion, lighting<br>
Controls — plate count, snap delay, glint width

### Fabric Reveal Wipe

A diagonal wipe crosses the screen and each swatch of fabric replaces the bare figure beneath it. The boundary curls slightly as it passes, leaving the next outfit clean and flat.

*designed · screen · transition*<br>
Suggested methods — masking, texture, compositing<br>
Controls — wipe angle, texture scale, edge soft

### Thread Stitch Assembly

In a close view, thin threads race along a hem and pull the fabric edge into a tight seam. Each stitch locks a little tighter until the seam lies flat against the cloth.

*inferred · micro · sustained*<br>
Suggested methods — ribbons, geometry, lighting<br>
Controls — stitch length, thread tension, seam gap

### Dress Cage Unwinding

A figure's dress unwinds into a cage of thin rings that drift around the body. When the wearer turns the rings reform and fold the skirt into a new pattern.

*imagined · body · reactive*<br>
Suggested methods — ribbons, geometry, feedback<br>
Controls — cage rings, unwind speed, lift height

## Color Pickers

Show a picked hue spreading across a character, its palette and its surrounding interface as the choice is made.

### Hue Sweep Across Cloth

A color picker is dragged across a hue wheel and the coat on a standing figure shifts through each shade. A bright sheen follows the fold lines as the new tone spreads over the fabric.

*observed · body · sustained*<br>
Suggested methods — color, texture, lighting<br>
Controls — hue speed, saturation band, sheen depth

### Eyedropper Lift

An eyedropper touches a patch of skin and a small halo of the sampled tone spreads across the screen. The character's cheek takes on the same tint as the halo fades out to the edge.

*designed · screen · reactive*<br>
Suggested methods — color, masking, compositing<br>
Controls — sample radius, pick delay, halo width

### Palette Swatch Fan

A row of palette swatches fans out from a single chip and pops open one by one. Each swatch flashes the color it holds, and the whole fan folds away after the last tile lands.

*designed · screen · once*<br>
Suggested methods — instancing, color, motion<br>
Controls — swatch count, fan angle, pop delay

### Gradient Slider Ribbon

A two-stop gradient slider stretches into a glowing ribbon that follows the pointer. Each stop pulls its color into the ribbon and the band thickens where the two colors meet.

*designed · screen · sustained*<br>
Suggested methods — ribbons, color, depth<br>
Controls — ribbon length, stop count, glow spread

### Color Lock Pulse

Locking a jacket color sends a faint pulse across the other clothing so that it keeps a matched tone. The pulse travels from the locked piece outward and stops at the boundary of each garment.

*designed · body · reactive*<br>
Suggested methods — color, lighting, shadows<br>
Controls — lock width, pulse rate, tint depth

### Palette Ring Orbit

Color swatches orbit a central disc in a slow ring, and the disc takes on whichever swatch passes the front. The ring keeps turning while a new swatch replaces the one that leaves the front.

*designed · screen · loop*<br>
Suggested methods — instancing, color, motion<br>
Controls — orbit count, ring radius, spin rate

### Contrast Check Flash

A quick flash checks a chosen outfit against the background and marks any tones that look too close. Marked areas shimmer for a moment and then return to their normal color.

*designed · screen · once*<br>
Suggested methods — color, lighting, compositing<br>
Controls — flash width, contrast ratio, hold time

### Chromatic Skin Pulse

A character's skin shimmers with shifting colors that ripple outward from the wrists. Each pulse steps the hue one notch cooler, so the figure seems to change temperature with every beat.

*imagined · body · loop*<br>
Suggested methods — color, lighting, depth<br>
Controls — shimmer count, pulse period, hue depth

## Turntable Previews

Present a character on a rotating stage with lights, reflections and camera moves that show every angle.

### Turntable Spin Reveal

A figure rotates slowly on a round stage while a key light sweeps across its face. The shadow of an arm stretches and shortens as the figure completes each full turn.

*designed · object · loop*<br>
Suggested methods — lighting, shadows, motion<br>
Controls — spin speed, light angle, shadow length

### Spotlight Orbit Pass

A spotlight travels around a hovering character and each pass brightens one side of the outfit. The shadow it casts on the floor swings out and back in a steady oval.

*designed · scene · loop*<br>
Suggested methods — lighting, shadows, depth<br>
Controls — orbit radius, beam width, tilt angle

### Back Turn Hinge

The camera pivots around a standing figure, and its back comes into full view as the front fades. The edge of a cape trails behind for a moment before swinging into place.

*designed · body · transition*<br>
Suggested methods — motion, camera, depth<br>
Controls — pivot height, turn speed, fade depth

### Stage Floor Ring

A glowing ring lies flat under a figure on a turntable and tilts gently as the stage rotates. The ring's color shifts with the lighting as each new angle comes into view.

*designed · screen · sustained*<br>
Suggested methods — geometry, lighting, color<br>
Controls — ring radius, glow width, tilt angle

### Pose Settle Fan

A figure runs through several standing poses in a quick fan, holding each one for a beat. The shadow of the arm drags behind and catches up when the pose stops.

*designed · body · once*<br>
Suggested methods — motion, animation, shadows<br>
Controls — pose count, settle time, sway depth

### Mirror Floor Lock

A glossy floor reflects a turning figure as the camera rises above it. A soft band of fog masks the join between the reflection and the floor below.

*designed · screen · sustained*<br>
Suggested methods — reflection, depth, masking<br>
Controls — floor gloss, lift height, fade band

### Multi-Angle Filmstrip

Several small views of the same figure line up in a strip, each turned a few degrees further. The frames slide past one by one and loop back to the first view.

*designed · screen · loop*<br>
Suggested methods — instancing, compositing, motion<br>
Controls — frame count, strip speed, frame gap

### Turntable That Turns the Room

The turntable rotates the whole room instead of the figure. Walls and furniture spin around a still character, and their shadows swing across the floor while the hem stays perfectly still.

*imagined · scene · loop*<br>
Suggested methods — camera, geometry, lighting<br>
Controls — room speed, wall height, shadow drift

## Randomize Buttons

Show a randomized look arriving through rolls, shuffles, bursts and drifting walks that settle on a result.

### Dice Roll Face

A tap on the randomize button sends a face-shaped die tumbling across the screen. As it settles, the character's features snap to the number showing on the top face.

*designed · screen · once*<br>
Suggested methods — motion, meshes, lighting<br>
Controls — roll speed, face count, settle delay

### Shuffle Feature Grid

A grid of hair, eye and nose tiles shuffles in a quick stir and every tile tilts into a new position. One tile stays locked in place while the rest reshuffle around it.

*designed · screen · once*<br>
Suggested methods — instancing, motion, masking<br>
Controls — tile count, shuffle depth, lock width

### Gacha Pull Burst

A randomize press opens a short burst of colored light that reveals one look at a time. The brightest color lingers for a moment before the card settles on the final outfit.

*designed · screen · once*<br>
Suggested methods — particles, lighting, color<br>
Controls — burst count, rarity hue, pull delay

### Random Walk Morph

A random button makes the face drift through small slider changes, each step nudging the nose or brow a little further. The drift slows and stops at a balanced proportion.

*designed · body · sustained*<br>
Suggested methods — displacement, meshes, fields<br>
Controls — step size, wander depth, settle time

### Scramble Crossfade

Grainy static sweeps across the character and scrambles the outfit into blurred fragments. The fragments resolve into a new costume from the edges inward as the noise thins out.

*designed · screen · transition*<br>
Suggested methods — masking, compositing, noise<br>
Controls — scramble width, noise scale, fade speed

### Confetti Outfit Drop

A new outfit lands on the figure with a small shower of confetti that drifts down and fades. Each piece of confetti carries a sample of the new fabric's color.

*designed · body · once*<br>
Suggested methods — particles, motion, color<br>
Controls — drop count, confetti spread, hue mix

### Lottery Wheel Spin

A wheel of traits spins past a pointer that ticks at each slot. The wheel slows and stops on one trait, which lights up and pops into the character preview.

*designed · screen · once*<br>
Suggested methods — motion, texture, lighting<br>
Controls — wheel speed, slot count, stop delay

### Randomized Face Swarm

Each randomize press releases a swarm of tiny faces that orbit the preview. Every face tries a different feature set, and the closest one slips into the character as the swarm falls away.

*imagined · screen · loop*<br>
Suggested methods — instancing, fields, depth<br>
Controls — swarm count, drift speed, face spread

## Dye and Skin Applies

Follow paint, dye, sheen and marks as they settle onto skin, leather and cloth.

### Dye Spray Mist

A spray can of dye hisses across a jacket and leaves a fine mist of color behind. Drips form along the lower seams and trail downward while the sheen settles.

*designed · body · once*<br>
Suggested methods — particles, fluids, color<br>
Controls — spray width, mist density, drip count

### Stencil Tattoo Apply

A stencil is pressed to a forearm and a wash of color rises through its gaps. The lines sharpen as the paint sets, and the stencil lifts away to show the finished mark.

*designed · body · once*<br>
Suggested methods — decals, masking, lighting<br>
Controls — stencil scale, wash speed, line sharpness

### Glaze Coat Wipe

A glossy glaze spreads over a matte mask in a thin even layer. Light catches the edge as it runs, and the brushed grain beneath slowly fades into a smooth shine.

*observed · object · sustained*<br>
Suggested methods — color, lighting, reflection<br>
Controls — glaze depth, wipe speed, gloss shift

### Skin Sheen Pass

A soft sheen sweeps across a character's arm and makes the skin glow where the light falls. The sheen lingers briefly in the creases and fades as the pass moves on.

*designed · body · sustained*<br>
Suggested methods — lighting, texture, reflection<br>
Controls — sheen width, pass speed, oil depth

### Paint Dry Cracking

A fresh coat of dye dries on a leather boot and settles slightly darker. Fine cracks open across the surface in a web, then close again as the finish hardens.

*observed · object · transition*<br>
Suggested methods — decals, fracture, color<br>
Controls — dry time, crack spacing, finish depth

### Freckle Dot Scatter

Freckles are dotted across the nose and cheeks one at a time, each landing with a tiny soft pop. The dots spread outward from the bridge until the pattern looks naturally random.

*designed · body · once*<br>
Suggested methods — particles, decals, noise<br>
Controls — dot count, scatter radius, dot size

### Skin Tone Brushstrokes

A brush drags a stripe of warm tone along a shoulder and blends it into the cooler skin beyond. The edges of the stroke soften as the brush moves, and a faint blush appears where they meet.

*inferred · body · reactive*<br>
Suggested methods — displacement, color, texture<br>
Controls — stroke width, blend depth, drag speed

### Living Skin Dye

Dye sinks into the skin and travels along the veins like slow ink. Each pulse pushes the color a little further, then it recedes, so the skin changes tone with every breath.

*imagined · body · loop*<br>
Suggested methods — color, fields, lighting<br>
Controls — pulse rate, vein width, tint depth

## Avatar Systems

Imagine characters built from swappable parts, sequenced traits, echoing wardrobes and unusual forms of fitting.

### Modular Limb Swap

A figure's arm unclips at the shoulder and a different arm slides in on a sleek bar. The new limb locks into the socket with a soft click and begins to move at once.

*imagined · body · transition*<br>
Suggested methods — meshes, geometry, motion<br>
Controls — socket count, snap delay, clip speed

### Avatar Gene Sequencer

A string of bars appears above the avatar and each bar flips to a new trait when pressed. The body changes in step with the bars, so every flip shifts the figure's coloring and height.

*designed · screen · reactive*<br>
Suggested methods — fields, color, procedural<br>
Controls — bar count, flip speed, trait spread

### Wearable Memory Mirror

A mirror shows the character wearing every outfit it has worn, one echo behind another. Each echo fades in turn, and the newest outfit stays brightest at the front of the glass.

*designed · screen · loop*<br>
Suggested methods — reflection, feedback, depth<br>
Controls — memory depth, echo count, fade rate

### Shapeshifter Silhouette

A silhouette flows from one character design to another in a continuous wave. Each shape keeps its edge for a moment, then melts into the next form as the outline passes.

*imagined · body · transition*<br>
Suggested methods — distortion, masking, motion<br>
Controls — shape count, morph time, edge blur

### Avatar Bloom Stack

A bud of avatar parts blooms outward, each petal holding one trait such as a hat or a wing. The petals open at different speeds until the full character stands at the center.

*imagined · object · sustained*<br>
Suggested methods — instancing, growth, geometry<br>
Controls — petal count, bloom rate, stem height

### Gravity-Free Dress Fitting

A garment floats above a weightless figure and settles over it only when the wearer moves. The fabric flows like thick liquid into each fold before stopping at the wrists.

*imagined · body · reactive*<br>
Suggested methods — fluids, volumes, motion<br>
Controls — fit strength, drift speed, hem length

### Mirror-Twin Avatar

A character's reflection wears a different outfit and walks half a step behind. Whenever the real figure turns, the reflection turns the other way, and the two outfits trade places.

*imagined · body · loop*<br>
Suggested methods — reflection, meshes, time<br>
Controls — twin lag, turn speed, swap rate

### Infinite Closet Cube

A closet opens into a vast cube of outfits that stretches away in every direction. Each outfit glows in turn as the camera passes, and the cube edges keep folding inward on themselves.

*imagined · cosmic · loop*<br>
Suggested methods — instancing, depth, lighting<br>
Controls — cube count, spin rate, glow depth

## Presets and Undo

Show saved looks being stamped, rewound, loaded and shared as the character's history is kept.

### Save Slot Stamp

A save button stamps a faint outline of the current character into a numbered slot. The outline glows once, then settles into a small preview card beside the others.

*designed · screen · once*<br>
Suggested methods — motion, lighting, masking<br>
Controls — stamp size, press depth, glow decay

### Undo Rewind Unpose

An undo press rewinds the figure through its last few edits, one slider at a time. A faint trail shows where each change began before the body returns to its earlier shape.

*designed · body · reactive*<br>
Suggested methods — time, motion, meshes<br>
Controls — rewind speed, step count, ghost trail

### Load Preset Crossfade

A loaded preset dissolves the current character into a saved look across a soft diagonal wipe. Colors shift from the old palette to the new one within the same band of the wipe.

*designed · body · transition*<br>
Suggested methods — compositing, masking, color<br>
Controls — fade width, hold time, tint shift

### Pose Library Flip

A stack of saved pose cards flips past in a steady loop, each showing a small figure in its pose. The top card lifts away as the next one slides into view and lands on the pile.

*designed · screen · loop*<br>
Suggested methods — instancing, motion, depth<br>
Controls — card count, flip speed, stack depth

### Shared Look Ribbon

Two saved looks link together with a thin ribbon that carries a glow from one to the other. The ribbon brightens when a shared color is picked and dims when the link is broken.

*designed · screen · sustained*<br>
Suggested methods — ribbons, trails, color<br>
Controls — ribbon count, link width, drift speed

### Autosave Heartbeat

A small badge in the corner pulses softly each time the character is autosaved. Its glow spreads for a moment and then retreats to a faint dot until the next save.

*designed · screen · loop*<br>
Suggested methods — lighting, time, compositing<br>
Controls — pulse rate, glow radius, fade depth

### Copy Outfit Hover

A copied outfit lifts from the figure and hovers above the screen as a faint glassy copy. It drops neatly onto a new character and bends slightly as it lands.

*designed · screen · once*<br>
Suggested methods — motion, trails, refraction<br>
Controls — hover height, trail length, drop delay

### Infinite Undo Garden

Every undo grows a new branch of the character's past looks into a hedge that stretches across the horizon. Each branch blooms into a figure, and the hedge trims itself back when a new edit is made.

*imagined · landscape · loop*<br>
Suggested methods — growth, time, instancing<br>
Controls — branch count, regrow rate, bloom height
