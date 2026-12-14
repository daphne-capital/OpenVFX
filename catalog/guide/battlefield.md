[All domains](../README.md) · [Source data](../domains/battlefield.json) · [Contribution guide](../../CONTRIBUTING.md)

# Modern Battlefields and Armor

Ground marks, concealing clouds, night signals, churned mud, adaptive camouflage, radar sweeps and speculative armour kept legible as scenes.

64 concept briefs. Each suggests a visual event, rendering methods and adjustable controls.

- [Tread Marks](#tread-marks)
- [Smoke Screens](#smoke-screens)
- [Flares and Tracers](#flares-and-tracers)
- [Trench Mud](#trench-mud)
- [Camouflage Patterns](#camouflage-patterns)
- [Radar Sweeps](#radar-sweeps)
- [Future Plating](#future-plating)
- [Imagined Battlefields](#imagined-battlefields)

## Tread Marks

Show how heavy tracks grind into soil, throw up dust and leave a pattern that outlasts the vehicle.

### Track Links Turning

A row of steel track links wraps around a rolling wheel. Each link lifts, bends over the drive sprocket and lays flat again on the ground.

*observed · object · loop*<br>
Suggested methods — animation, instancing, lighting<br>
Controls — link count, drive speed, sprocket size

### Dust Behind the Sprocket

Fine tan dust rises in a curtain behind a tracked vehicle. Sunlight catches the cloud and it hangs in a long slope before the wind bends it sideways.

*observed · scene · sustained*<br>
Suggested methods — particles, fluids, lighting<br>
Controls — dust density, sprocket speed, wind drift

### Pressed Track Print

A tank rolls across damp earth and leaves a ribbed trench pattern. Shadows fall into each groove, and the cut edges crumble as the ridges settle.

*observed · landscape · once*<br>
Suggested methods — displacement, decals, shadows<br>
Controls — print depth, tread pitch, soil moisture

### Crossing a Dune Ridge

A tracked vehicle climbs a sand ridge and tips forward. The sand under the tread slides away in a small avalanche and settles into a smooth slope.

*observed · landscape · transition*<br>
Suggested methods — displacement, shadows, depth<br>
Controls — ridge height, tilt angle, sand slide

### Gravel Turn

A vehicle pivots on the spot and flings loose stones outward. Each stone lands and rolls until the gravel ring settles into a pale arc.

*observed · scene · reactive*<br>
Suggested methods — particles, motion, lighting<br>
Controls — pivot speed, stone count, scatter angle

### Mud Wake Lines

Two parallel tracks fill slowly with brown water. The rims shine, the centers darken and the ridges between them slowly rise back.

*observed · landscape · loop*<br>
Suggested methods — fluids, texture, depth<br>
Controls — wheel spacing, mud viscosity, wake fade

### Snow Compacted Path

A long stripe of packed snow forms behind a slow convoy. Each tread sinks into the drift and leaves a glassy strip that catches the low sun.

*observed · landscape · sustained*<br>
Suggested methods — displacement, texture, lighting<br>
Controls — compaction depth, snow glare, path width

### Armored Glide on Ice

A hovering hull skims over a frozen plain and leaves a clear channel behind. The ice beneath bends the reflections of the hull into a cool blue ribbon.

*imagined · landscape · sustained*<br>
Suggested methods — fluids, refraction, reflection<br>
Controls — grip level, hull glow, frost spread

## Smoke Screens

Lay down concealing clouds that drift, thin, roll over obstacles and open gaps for a moment.

### Canister Bloom

A cylinder hisses at the base of a hedge and spits out a white cloud. The cloud swells, pulls its edges into curls and slowly drifts toward the trees.

*observed · object · once*<br>
Suggested methods — volumes, particles, lighting<br>
Controls — cloud radius, ejection speed, fade time

### Screen Across the Road

A low bank of haze stretches across a road and hangs at head height. Headlights glow dimly through its middle while the far edge thins into wisps.

*observed · scene · sustained*<br>
Suggested methods — volumes, fields, depth<br>
Controls — screen length, wind angle, thin rate

### Smoke Over Water

A long grey screen rolls over a still harbour. Its underside mirrors in the water, and sunlight bleeds through the thinnest parts in pale stripes.

*observed · landscape · sustained*<br>
Suggested methods — volumes, reflection, scattering<br>
Controls — cloud height, surface calm, glow strength

### Gap in the Haze

A gust tears a narrow window through a smoke bank. The gap shows a row of trees for a moment, then the cloud folds shut from both sides.

*observed · scene · reactive*<br>
Suggested methods — volumes, masking, fields<br>
Controls — gust width, gap delay, recovery speed

### Wind Hinge

As the wind turns, a smoke screen pivots like a door on its anchor point. The lower edge swings first and the top lags behind, leaving a clean diagonal seam.

*observed · scene · transition*<br>
Suggested methods — fields, volumes, motion<br>
Controls — wind shift, hinge height, cloud speed

### Smoke on a Hillside

Smoke pours up a green slope in slow pulses. Each pulse flattens against the hill, rolls over the crest and falls into the valley shadows.

*observed · landscape · loop*<br>
Suggested methods — fluids, depth, lighting<br>
Controls — slope angle, draft pulse, plume count

### Layers at Dusk

Three smoke bands stack above a field at dusk. Each band takes a different orange tint from the setting sun and drifts at its own speed.

*observed · landscape · sustained*<br>
Suggested methods — scattering, lighting, depth<br>
Controls — layer count, dusk tint, haze spacing

### Screen That Thinks

A smoke screen reads the wind through thousands of tiny sensors suspended in it. Wherever a gust is coming, the cloud thins into a pocket that opens just before the breeze arrives.

*imagined · scene · reactive*<br>
Suggested methods — fluids, feedback, noise<br>
Controls — sensor count, thin speed, pocket size

## Flares and Tracers

Light the dark with rising signals and glowing arcs that show where light has traveled.

### Flare Drop

A parachute flare drifts down over a field and lights the ground in a white circle. Shadows of grass tufts stretch long and swing as the flare sways under its cloth.

*observed · scene · once*<br>
Suggested methods — lighting, shadows, motion<br>
Controls — drop height, glow radius, swing period

### Flare Cloud Lift

A cluster of flares hangs above a ridge and fills the valley with flat light. Each one fades at a slightly different rate, so the glow shrinks in uneven steps.

*observed · landscape · sustained*<br>
Suggested methods — lighting, scattering, depth<br>
Controls — flare count, haze level, fall rate

### Tracer Arc Ribbons

Bright green threads arch across a dark sky in a steady rhythm. Each thread bends downward in a slow curve and dims as it nears the far treeline.

*observed · scene · sustained*<br>
Suggested methods — trails, motion, lighting<br>
Controls — arc height, fire rate, trail fade

### Tracer Pattern Fan

A fan of glowing lines opens across a black panel on a steady beat. Each line draws a bright arc, shifts hue as it cools and vanishes before the next wave starts.

*designed · screen · loop*<br>
Suggested methods — trails, geometry, color<br>
Controls — fan width, gap spacing, hue shift

### Night Vision Glow

A dim field fades from black into a grainy green image as the eyes adjust. Bright sources flare first, then the grass and fence posts fill in around them.

*observed · scene · transition*<br>
Suggested methods — color, lighting, noise<br>
Controls — gain level, grain size, contrast shift

### Signal Flare Burst

A signal flare splits into three slow red stars that drift apart. Each star leaves a thin trail and dims at its own pace until only the afterglow remains.

*designed · scene · once*<br>
Suggested methods — lighting, compositing, particles<br>
Controls — burst count, flare color, spark life

### Light Stick Crease

A bent light stick glows along its length while its ends remain dark. The glow pools around the crease, where the chemicals mix most thickly.

*observed · object · sustained*<br>
Suggested methods — lighting, color, depth<br>
Controls — tube length, glow falloff, bend angle

### Ghost Signal Lattice

A web of glowing nodes sends pulses along thin lines to every other node. Each pulse leaves a faint echo that briefly brightens the line it has just crossed.

*imagined · screen · loop*<br>
Suggested methods — trails, instancing, feedback<br>
Controls — node count, echo delay, link brightness

## Trench Mud

Show clay that clings, churns, fills hollows and slowly settles back toward a level surface.

### Clay Boot Print

A heavy boot sinks into wet clay and the rim of the print lifts in a ridge. Water fills the bottom slowly, reflecting a pale sky inside the hollow.

*observed · object · once*<br>
Suggested methods — displacement, texture, shadows<br>
Controls — print depth, clay stick, rim height

### Churned Trench Floor

A trench floor is churned by many feet until the mud forms a rough field of ridges. Water pools in the low spots and the brown surface gleams where it catches the light.

*observed · scene · sustained*<br>
Suggested methods — displacement, fluids, texture<br>
Controls — churn depth, water spread, ridge count

### Sliding Bank

A clay bank cracks along a dry line and a wet slab slides into the trench. The loose mass spreads across the floor and buries the boardwalk in a smooth tongue.

*observed · scene · once*<br>
Suggested methods — fluids, displacement, fracture<br>
Controls — bank height, slide speed, crack spacing

### Drainage Channel

Muddy water runs down a shallow cut and picks up grey silt along the way. The silt drops in curved bars where the current eases, then the channel reopens.

*observed · scene · loop*<br>
Suggested methods — fluids, refraction, texture<br>
Controls — channel width, flow speed, silt load

### Muddy Footprint Trail

Each step leaves a dark wet impression on a grey plank. A soft wind dries the rim of each print first, while the centre stays glossy.

*observed · body · reactive*<br>
Suggested methods — displacement, shadows, decals<br>
Controls — step spacing, mud viscosity, trail fade

### Trench Water Climb

Rainwater rises slowly up the sides of a trench wall. A dark band of wet clay climbs with it until the water line reaches the top.

*observed · scene · transition*<br>
Suggested methods — fluids, depth, lighting<br>
Controls — water level, tide rate, wall height

### Settling Hollow Field

A field of old hollows sinks slowly as rain soaks the soil. Each hollow softens at its rim and fills with pale water that reflects the grass.

*observed · landscape · sustained*<br>
Suggested methods — displacement, noise, depth<br>
Controls — hollow spacing, settle rate, rim softness

### Mud That Remembers

Mud remembers every tread pressed into it and slowly smooths the ground back out. Old ruts return as faint grooves before the surface flattens into a clean sheet.

*imagined · scene · transition*<br>
Suggested methods — displacement, feedback, time<br>
Controls — memory depth, recall speed, tracks kept

## Camouflage Patterns

Break a silhouette into shifting blotches that match the ground and reshape as the viewer moves.

### Blotch Pattern Settle

A flat camouflage net drops over a parked vehicle and falls into place. Brown, green and tan blotches roll across its surface until the hull disappears into the scrub.

*observed · object · once*<br>
Suggested methods — color, masking, texture<br>
Controls — blotch size, edge softness, pattern count

### Hedgerow Breakup

A grey hull sits behind a hedge in mottled light. Light gaps and shadow patches break its outline into fragments that drift with the wind.

*observed · scene · sustained*<br>
Suggested methods — masking, color, depth<br>
Controls — leaf density, gap width, shade depth

### Net Sway

A net flaps softly over a crouched figure as wind passes. Loose strips lift and reveal glints of the ground before settling back over the shape.

*observed · body · loop*<br>
Suggested methods — motion, masking, texture<br>
Controls — sway period, net weight, flap speed

### Pattern Matched to Field

A camouflage pattern samples the colours of a wheat field and blends them into its spots. The mottled surface gradually matches the surrounding crop until the spots dissolve into the field.

*designed · landscape · transition*<br>
Suggested methods — color, procedural, masking<br>
Controls — sample radius, blend width, patch scale

### Edge Fade Test

A palette of camouflage swatches sits on a panel and each swatch fades as the cursor moves over it. Swatches that stay visible longest show which colours do the best job of hiding.

*designed · screen · reactive*<br>
Suggested methods — masking, color, depth<br>
Controls — contrast level, test spacing, fade rate

### Changing Shade

Cloud shadows roll across a camouflaged post and the colours appear to shift. Patches lighten in sun and darken in shade while the outline never quite settles.

*observed · scene · sustained*<br>
Suggested methods — color, lighting, shadows<br>
Controls — sun angle, patch count, shadow length

### Moving Viewpoint Match

As the camera slides sideways, the front patches move faster than the background. The pattern breaks apart and then regroups into a single shape at the end of the slide.

*observed · scene · reactive*<br>
Suggested methods — depth, masking, camera<br>
Controls — viewer speed, patch depth, parallax strength

### Chameleon Hull

A hull paints its own pattern from a field of tiny cells that read the surroundings. Each cell changes colour at its own pace and the whole surface slides toward the current backdrop.

*imagined · object · reactive*<br>
Suggested methods — texture, color, procedural<br>
Controls — sensor rate, pixel size, shift speed

## Radar Sweeps

Trace rotating scans, blips and fading returns as a sweep passes over a map.

### Sweep Arm Pass

A thin green arm turns around a dark dial and leaves a glow behind it. The glow fades in a steady wedge until the arm returns to its start.

*observed · screen · loop*<br>
Suggested methods — motion, trails, color<br>
Controls — sweep period, arm width, trail length

### Return Blip Fade

A small bright dot appears where the sweep touches an object and blinks twice. It dims slowly and leaves a faint ring on the display.

*observed · screen · once*<br>
Suggested methods — feedback, lighting, color<br>
Controls — blip size, fade time, blink count

### Map Contours Lit

A sweep crosses a relief map and lights each contour line in turn. Shadows of the ridges sharpen as the beam passes and fall back into soft grey afterward.

*observed · landscape · loop*<br>
Suggested methods — lighting, shadows, geometry<br>
Controls — contour spacing, sweep speed, relief height

### Scan Through Fog

A pale beam fans out through a fog bank and returns faint echoes. Brighter returns mark hard edges within the cloud and dim as the fog thickens.

*observed · landscape · sustained*<br>
Suggested methods — volumes, lighting, noise<br>
Controls — fog density, return count, beam angle

### Phased Array Lattice

A grid of small emitters steers a single bright beam by shifting its phase. The beam tilts toward a new heading and its lobe narrows as more elements join.

*designed · screen · loop*<br>
Suggested methods — instancing, lighting, geometry<br>
Controls — element count, steer angle, lobe width

### Ground Clutter Noise

Clutter fills the scope with grainy spots near the centre. A filter softens the spots into a grey haze and leaves only the distinct shapes sharp.

*observed · screen · sustained*<br>
Suggested methods — noise, fields, color<br>
Controls — clutter level, filter width, speckle size

### Blip Trail History

Each contact leaves a fading trail of dots that shows its recent path. The longest trails belong to the slowest contacts and the newest dots glow brightest.

*designed · screen · sustained*<br>
Suggested methods — trails, time, data<br>
Controls — history length, decay curve, dot spacing

### Scope of Future Sight

A scope shows a stack of faint ghost blips ahead of each real contact. The ghosts move along predicted paths and dim whenever a real contact changes course.

*imagined · screen · loop*<br>
Suggested methods — instancing, time, feedback<br>
Controls — predict span, ghost count, horizon steps

## Future Plating

Imagine armour that reshapes, ripples and reflects its surroundings in unfamiliar ways.

### Liquid Plate Ripple

A plate of silver liquid metal lies flat on a table. A tap sends ripples out across the surface and each wave bends the reflected room.

*imagined · object · reactive*<br>
Suggested methods — fluids, reflection, displacement<br>
Controls — ripple speed, plate thickness, bead count

### Scale Cascade

Overlapping scales slide over a figure in a wave from the shoulders downward. Each scale tilts to catch the light and settles into a smooth shell.

*imagined · body · transition*<br>
Suggested methods — meshes, animation, lighting<br>
Controls — scale count, fold speed, overlap depth

### Facet Reflection Sweep

A faceted hull reflects a sweep of light that crosses its surface and folds back. Facets flash in sequence and the reflected landscape briefly swaps places with the sky.

*imagined · object · loop*<br>
Suggested methods — reflection, lighting, geometry<br>
Controls — facet count, sweep speed, mirror tint

### Plate Breathing

A dark plate slowly swells and sinks as if breathing. Tiny pores open along its seams and glow a warm orange before closing again.

*designed · object · loop*<br>
Suggested methods — displacement, texture, color<br>
Controls — breath rate, pore depth, heat glow

### Morph Armour Panel

A flat panel unfolds into a curved shield and locks at its edges. Each hinge snaps shut in turn as the panels meet around the hull.

*imagined · object · transition*<br>
Suggested methods — meshes, animation, geometry<br>
Controls — panel count, hinge speed, fold depth

### Surface Heat Map

A hull shows its own temperature as a field of colour across its plates. A warm spot spreads across the surface and fades as the plate cools.

*designed · object · reactive*<br>
Suggested methods — color, fields, lighting<br>
Controls — sensor density, palette range, cooling time

### Hologram Skin

A translucent skin of layered light wraps around a figure and shimmers at the seams. Each layer rotates slightly so the outline seems to breathe in and out.

*imagined · body · loop*<br>
Suggested methods — sdf, color, depth<br>
Controls — skin layers, flicker rate, edge glow

### Armour That Grows Back

A dented plate lets go of its cracks and grows new layers over each dent. The metal surface smooths back into a shape just like the original.

*imagined · object · transition*<br>
Suggested methods — growth, fracture, particles<br>
Controls — regrowth speed, crack count, shard size

## Imagined Battlefields

Speculative scenes that push tread, smoke and sweep ideas into legible new forms.

### Mirror Field

A field of tilted reflective panels mirrors the sky and makes the horizon ripple. Each panel tilts slightly as the dust passes and reflects a different patch of cloud.

*imagined · landscape · sustained*<br>
Suggested methods — reflection, depth, fields<br>
Controls — mirror count, tilt angle, sky blend

### Hovering Tread Line

A line of tracked machines floats over the ground and casts shadows that never touch the earth. Each shadow stretches and shrinks as the machines pass over ridges.

*imagined · scene · loop*<br>
Suggested methods — motion, shadows, depth<br>
Controls — hover height, line count, drift speed

### Dust That Sings

Fine dust rises in tiers as a soft tone climbs through it. Each tier brightens when its pitch sounds and drops back when the tone falls away.

*imagined · scene · sustained*<br>
Suggested methods — particles, audio, fields<br>
Controls — grain size, pitch count, rise speed

### Cloud Forge Screen

A flat screen of smoke becomes a deep cloud as a hidden layer slides beneath it. The cloud thickens until the screen seems to hang in open air.

*imagined · screen · transition*<br>
Suggested methods — volumes, feedback, compositing<br>
Controls — cloud density, screen depth, blend speed

### Pattern Shifting Tiles

A patchwork of ground tiles shifts through camouflage patterns in a slow wave. Each tile pauses in a matching colour before moving on to the next pattern.

*designed · landscape · loop*<br>
Suggested methods — procedural, color, texture<br>
Controls — tile size, pattern speed, contrast level

### Anti-Dust Grid

A lattice of thin filaments hangs above a track and gathers rising dust into clumps. The clumps fall back to the ground in neat rows as soon as the track passes.

*designed · scene · reactive*<br>
Suggested methods — particles, fields, geometry<br>
Controls — grid spacing, pull strength, dust life

### Radar Forest

A forest of tall slender posts each sends a thin sweep of light across the valley. Every sweep crosses the others in a slow lattice of glowing lines.

*designed · landscape · sustained*<br>
Suggested methods — instancing, lighting, trails<br>
Controls — tree count, sweep speed, echo length

### Stone That Hears

Enormous grey boulders drift in a slow orbit and each pulses a faint signal into the void. The pulses meet at the centre of the orbit and send the boulders back out again.

*imagined · cosmic · loop*<br>
Suggested methods — data, lighting, depth<br>
Controls — mass count, pulse period, signal reach
