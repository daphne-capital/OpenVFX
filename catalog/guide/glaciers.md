[All domains](../README.md) · [Source data](../domains/glaciers.json) · [Contribution guide](../../CONTRIBUTING.md)

# Glaciers and Ice Sheets

Slow rivers of ice calve, split, drain and record the climate in layers, from crevasse fields to ice shelves breaking at sea.

64 concept briefs. Each suggests a visual event, rendering methods and adjustable controls.

- [Calving Fronts](#calving-fronts)
- [Crevasse Fields](#crevasse-fields)
- [Moulins and Meltwater](#moulins-and-meltwater)
- [Blue Ice Caves](#blue-ice-caves)
- [Ice Core Archive](#ice-core-archive)
- [Sastrugi and Wind Crust](#sastrugi-and-wind-crust)
- [Retreat Time-Lapse](#retreat-time-lapse)
- [Ice Beyond Earth](#ice-beyond-earth)

## Calving Fronts

Show ice breaking off where glaciers meet water, from the first crack to the splash and the roll of a new iceberg.

### Calving Face Collapse

A vertical wall of blue-white ice splits along a hairline fissure. The upper block tilts forward, hangs for a moment and falls into the sea in one heavy plunge.

*observed · landscape · once*<br>
Suggested methods — fracture, displacement, particles<br>
Controls — ice height, crack angle, spray volume

### Iceberg Roll

A tabular berg rolls over in slow motion, exposing a dark underwater keel and a pale ridge that catches the sunlight. Its wake clears the surrounding water in a wide ring of foam.

*observed · landscape · transition*<br>
Suggested methods — geometry, fluids, lighting<br>
Controls — keel depth, roll angle, wake width

### Ice Shelf Crack Line

A thin dark seam creeps across a flat white ice shelf, its tip advancing in small jerks. Behind it the surface splits into long blocks that slowly tilt apart and settle.

*observed · landscape · sustained*<br>
Suggested methods — fracture, depth, lighting<br>
Controls — crack speed, shelf thickness, glint level

### Tidewater Splash Ring

A calving plunge sends a ring of white spray outward across the bay. The spray hangs in the air, then falls back as fine ice dust on the water.

*observed · scene · once*<br>
Suggested methods — particles, fluids, depth<br>
Controls — splash radius, spray count, ring speed

### Floating Tongue Ridges

As the tide rises, a floating glacier tongue flexes and ridges ripple along its surface. The ripples travel toward the front and fade just before the ice reaches the seaward cliff.

*observed · landscape · reactive*<br>
Suggested methods — displacement, geometry, motion<br>
Controls — tide height, flex amount, ridge count

### Fjord Event Overlay

A map of a fjord marks each calving event with an expanding ring. Rings fade over several seconds, and bigger events leave thicker outlines that stay on the coastline a while.

*designed · screen · reactive*<br>
Suggested methods — feedback, sdf, data<br>
Controls — event size, ring decay, depth scale

### Bergy Bit Fizz

A small chunk of old ice drifts in dark water. Trapped air escapes in a fizzing stream while the surface shimmers and the block shrinks to a thin rim.

*observed · object · sustained*<br>
Suggested methods — particles, refraction, fluids<br>
Controls — melt rate, bubble count, surface tilt

### Wave Against the Face

Swell rolls against a cliff of ice, each wave slapping upward and falling back in a repeating rhythm. Shadows of the cliff stretch and shorten across the water with every rise.

*observed · landscape · loop*<br>
Suggested methods — displacement, fluids, depth<br>
Controls — swell period, wave height, face angle

## Crevasse Fields

Reveal the cracks that open as ice bends over bedrock, and the bridges, seracs and ruptures that form along them.

### Crevasse Opening

As ice bends over a buried rock, a dark line opens along the surface. The gap widens slowly, and blue light spills down its walls.

*observed · landscape · once*<br>
Suggested methods — fracture, displacement, lighting<br>
Controls — bed bump, split width, light depth

### Snow Bridge Sag

A thin lid of snow spans a blue crevasse. Light filters through its layered grains, and the bridge sags a little as a sledge slides across.

*observed · landscape · sustained*<br>
Suggested methods — texture, lighting, displacement<br>
Controls — bridge thickness, span width, sag depth

### Serac Topple

A tower of broken ice leans out over the field, then slips free. It tumbles into a crevasse, throwing a white cloud of powder that hangs above the cracks.

*observed · landscape · once*<br>
Suggested methods — fracture, particles, motion<br>
Controls — tower height, fall angle, dust spread

### Stress Line Field

Curved cracks fan across a glacier, following invisible lines of stress. A field overlay shows each line tightening where the ice speeds up over a steep step.

*inferred · landscape · sustained*<br>
Suggested methods — fields, texture, lighting<br>
Controls — flow speed, curve tightness, line spacing

### Ridge Wave Migration

Long compression ridges bulge across the surface and move slowly downhill. Each crest lifts a line of cracks and then sinks back, leaving the field smooth again.

*observed · landscape · loop*<br>
Suggested methods — displacement, noise, motion<br>
Controls — wave length, crest speed, slope angle

### Radar Crevasse Sweep

A radar sweep crosses a crevasse map, and each crack lights up as the beam passes over it. The glow decays after the sweep, leaving a faint pattern of cracks behind.

*designed · screen · reactive*<br>
Suggested methods — sdf, feedback, data<br>
Controls — sweep width, ping decay, crack density

### Skier Trace on Strain

A skier leaves a line of tracks across a patterned slope. Each track fades within seconds while the strain cracks beside it stay visible.

*observed · body · loop*<br>
Suggested methods — trails, shadows, texture<br>
Controls — track spacing, trace fade, step length

### Crevasse Mouth Shadow

Low sun slides across a wide crevasse mouth, moving the shadow from the near lip to the far wall. The blue walls brighten in stripes as the light reaches deeper ice.

*observed · landscape · transition*<br>
Suggested methods — shadows, depth, lighting<br>
Controls — sun angle, mouth width, wall glow

## Moulins and Meltwater

Follow summer meltwater as it runs across the surface, plunges down vertical shafts and reaches the bed of the glacier.

### Moulin Swallow

A stream on the ice reaches a round hole and pours into the shaft. Water spirals down the walls, and its roar fades as the flow drops out of sight.

*observed · landscape · sustained*<br>
Suggested methods — fluids, volumes, depth<br>
Controls — shaft width, flow rate, spiral tightness

### Surface Stream Braid

Summer meltwater splits into many braided channels across a white plateau. Sunlight shifts each channel from pale turquoise to deep blue as the water deepens.

*observed · landscape · sustained*<br>
Suggested methods — fluids, distortion, texture<br>
Controls — braid count, channel depth, tint shift

### Ice-Dammed Lake Drain

A lake behind an ice dam starts to empty through a hidden tunnel. The surface drops steadily, leaving a bright rim of shoreline ice and a widening whirlpool over the outlet.

*observed · landscape · once*<br>
Suggested methods — fluids, displacement, lighting<br>
Controls — lake level, drain rate, tunnel width

### Subglacial Pulse Section

A cross section shows water pulsing through a channel under the glacier bed. Each pulse lifts the ice a little and then drains, so the surface rises and falls in a slow beat.

*inferred · scene · loop*<br>
Suggested methods — fluids, volumes, geometry<br>
Controls — pulse period, bed depth, lift height

### Rain Pit Ripples

Raindrops strike a shallow melt pool on the ice and carve small pits. Rings spread outward from each impact and collide, hiding the bright bottom of the pool.

*observed · object · reactive*<br>
Suggested methods — particles, displacement, lighting<br>
Controls — drop rate, pit depth, ripple speed

### Cryoconite Holes

Dark dust absorbs sunlight and melts small holes into the ice. Each hole holds a little pool under a thin lid, and light refracts through the water to its floor.

*observed · micro · sustained*<br>
Suggested methods — lighting, refraction, texture<br>
Controls — hole depth, dust albedo, lid thickness

### Meltwater Sheet Freeze

A thin sheet of meltwater spreads over the ice and mirrors the evening sky. As the sun drops, the sheet stiffens from its edges inward and the reflection breaks into a white crust.

*observed · landscape · transition*<br>
Suggested methods — fluids, reflection, lighting<br>
Controls — sheet depth, freeze time, reflection tint

### Melt Routing Map

A map traces surface meltwater as glowing lines that branch into a single outlet. Thicker lines carry more water, and the flow keeps moving as long as the view stays open.

*designed · screen · sustained*<br>
Suggested methods — trails, data, sdf<br>
Controls — branch count, flow speed, line width

## Blue Ice Caves

Light travels through dense, bubble-free ice and turns the inside of a cave into a saturated blue field.

### Sunlit Blue Cave

Sunlight enters a glacier cave through a narrow mouth and turns the walls a deep blue. The color grows richer with distance from the entrance until the far end is almost black.

*observed · scene · sustained*<br>
Suggested methods — lighting, refraction, color<br>
Controls — wall tint, light shaft, depth fade

### Ceiling Drip Lens

Meltwater drips from the cave roof, and each drop acts as a lens that gathers a bright point of light. The point brightens as the drop swells and vanishes when it falls.

*observed · scene · reactive*<br>
Suggested methods — refraction, particles, lighting<br>
Controls — drip rate, drop size, focus glow

### Bubble Layer Glow

Inside clear ice, rows of tiny bubbles form fine horizontal bands. Light from a lamp catches each band, making the stripes glow faintly against the dark interior.

*observed · micro · sustained*<br>
Suggested methods — particles, lighting, noise<br>
Controls — bubble density, layer spacing, glow depth

### Torch Along the Wall

A person walks along a cave wall holding a lamp. Their light sweeps the glossy surface in a moving pool, and their reflected shape glides beside them in the blue.

*observed · body · loop*<br>
Suggested methods — lighting, shadows, reflection<br>
Controls — torch angle, wall gloss, step length

### Icicle Growth Curtain

A thin icicle lengthens from the cave roof, its tip thickening drop by drop. Its glassy sheen catches the light and blends into the blue of the wall behind it.

*observed · object · transition*<br>
Suggested methods — growth, refraction, geometry<br>
Controls — growth rate, tip thickness, sheen level

### Cave Roof Light Shaft

A crack opens in the cave roof and a bright shaft pours through the gap. Loose grit drops into the beam and clouds it, then the shaft narrows back to a single sharp line.

*observed · scene · once*<br>
Suggested methods — fracture, lighting, depth<br>
Controls — crack width, beam count, dust cloud

### Clear Ice Focus Plate

A block of clear ice bends the lettering behind it, sharpening text at one focal distance. Moving the block changes which words come into focus and which blur away.

*designed · object · reactive*<br>
Suggested methods — refraction, typography, distortion<br>
Controls — block thickness, focus distance, edge bevel

### Lattice Cave Growth

A cave wall sprouts a lattice of blue struts that grow from fixed nodes until the chamber is enclosed. Each strut glows softly as it extends, and the cavity lights from within as the lattice closes.

*imagined · scene · transition*<br>
Suggested methods — geometry, lighting, growth<br>
Controls — lattice spacing, grow speed, glow tint

## Ice Core Archive

Treat a core of ice as a timeline, where trapped air bubbles, dust bands and layers show how the past was preserved.

### Core Layer Stripes

A cut ice core shows pale stripes of different thickness. Raking light brings out dark dust bands, each marking a season in the snow that formed the ice.

*observed · object · sustained*<br>
Suggested methods — texture, lighting, decals<br>
Controls — layer count, dust band width, core diameter

### Bubble Release

A drill exposes a trapped bubble of ancient air. The wall breaks, and a burst of tiny sparkles spreads out as the air escapes into the room.

*observed · micro · once*<br>
Suggested methods — particles, fracture, lighting<br>
Controls — bubble size, release count, pop delay

### Core Drill Bore

A hollow drill cuts into the ice and a cylinder rises out of the hole. The core comes up in sections that stack neatly, each one marked with depth lines.

*observed · object · transition*<br>
Suggested methods — geometry, meshes, motion<br>
Controls — drill speed, core length, section count

### Dust Timeline Scroll

A scroll moves down the image of a core, and dust spikes mark years of unusual air. Each spike gets a label, and the scroll pauses on the highest one before continuing.

*designed · screen · sustained*<br>
Suggested methods — typography, data, depth<br>
Controls — scroll speed, spike height, year band

### Bubble Air Tint

Under the microscope a bubble shows a faint colored tint. The tint shifts slowly as the trapped air warms, and a thin bright wall marks where the bubble meets the ice.

*inferred · micro · sustained*<br>
Suggested methods — refraction, volumes, color<br>
Controls — bubble size, air tint, wall glint

### Melt Layer Cut

A warm wire slices through a core and leaves a thin melt band. Small chips fall away from the cut, and the exposed face reflects a sharp white line.

*observed · object · reactive*<br>
Suggested methods — fracture, lighting, particles<br>
Controls — wire heat, cut width, chip count

### Freezer Core Rack

Rows of cores sit on racks in a cold store. Each core catches the light a little differently, and a slow sweep moves along the aisle from end to end.

*observed · scene · loop*<br>
Suggested methods — instancing, lighting, texture<br>
Controls — rack count, light tilt, core spacing

### Atmosphere Reconstructed

Bubbles pulled from ice drift together into a single glowing column of gas. Each one carries a trace of an old sky, and the column settles into a color that matches the past air.

*imagined · abstract · transition*<br>
Suggested methods — particles, feedback, color<br>
Controls — bubble count, join speed, memory length

## Sastrugi and Wind Crust

Carve wind-built ridges into snow and ice, showing how gusts, hardening crusts and sun change the surface over hours.

### Sastrugi Ridge Growth

Wind builds long ridges across a snowfield, one gust at a time. Each new ridge hardens on top and casts a thin shadow that grows as the sun lowers.

*observed · landscape · sustained*<br>
Suggested methods — displacement, growth, lighting<br>
Controls — ridge height, gust period, crust hardness

### Gust Scour Wave

A strong gust races over the surface and scours a row of scalloped ridges. Loose snow lifts from each crest and drifts downwind in a low white haze.

*observed · landscape · once*<br>
Suggested methods — displacement, particles, fields<br>
Controls — gust speed, scallop size, flake count

### Low Sun Ridge Shadows

Low sunlight rakes across ridges of wind-packed snow. Long shadows stretch and shorten through the day as the sun moves across the sky.

*observed · landscape · loop*<br>
Suggested methods — shadows, lighting, depth<br>
Controls — sun angle, ridge spacing, shadow softness

### Crust Break Under Skis

A skier pushes onto a hard wind crust and the surface breaks along a sharp line. Pieces of crust lift and scatter into a short shower of bright flakes.

*observed · body · reactive*<br>
Suggested methods — fracture, displacement, particles<br>
Controls — weight spread, crust thickness, spray count

### Wind Arrow Field

Arrows sketch the direction of wind over a snowy surface. Each arrow bends around the ridges it passes, and its trail fades behind as the gust moves on.

*inferred · screen · sustained*<br>
Suggested methods — fields, trails, data<br>
Controls — arrow density, gust strength, trail fade

### Sun Glaze Sheen

As the surface warms, a thin glassy sheen spreads over the crust. The reflection brightens into a pale band that moves with the sun.

*observed · object · transition*<br>
Suggested methods — color, lighting, reflection<br>
Controls — sheen depth, warm rate, glaze tint

### Snow Dune Cutting

A blade slices a block of wind-packed snow into a tilted dune. Snow spills off the cut face in small drifts until the block becomes a sharp ridge.

*observed · object · once*<br>
Suggested methods — geometry, displacement, particles<br>
Controls — block size, cut angle, drift count

### Ridge Ripple Pattern

An abstract view shows repeating ridges that flow like cloth in the wind. The pattern shifts gently and repeats, so every ridge returns to its starting shape.

*observed · abstract · loop*<br>
Suggested methods — noise, procedural, texture<br>
Controls — wavelength, noise scale, contrast

## Retreat Time-Lapse

Compress decades of glacier change into frames that show the terminus pulling back, moraines emerging and lakes filling.

### Terminus Pullback

A glacier front slides back across a valley in a compressed time-lapse. Each year leaves a new strip of bare rock, and a color band marks the old front line.

*observed · landscape · transition*<br>
Suggested methods — displacement, color, time<br>
Controls — frame rate, retreat speed, year marker

### Moraine Reveal

Gravel ridges appear as the ice pulls away and reveal bands of bare soil. Shadows stretch across each ridge as the light shifts through the seasons.

*observed · landscape · sustained*<br>
Suggested methods — texture, color, shadows<br>
Controls — ridge count, exposure speed, soil tint

### Proglacial Lake Fill

A new lake forms in the hollow behind the retreating ice and slowly fills with pale turquoise water. Its surface reflects the peaks, and the color deepens as more meltwater arrives.

*observed · landscape · sustained*<br>
Suggested methods — fluids, color, reflection<br>
Controls — lake depth, fill rate, tint shift

### Glacier Thickness Section

A cross section of a glacier thins year by year, its top line dropping toward the bed. Color bands show the loss, with the thinnest ice shown in the warmest tone.

*inferred · scene · sustained*<br>
Suggested methods — geometry, color, depth<br>
Controls — thinning rate, bed line, color scale

### Snowline Seasons

A snowline climbs a mountain in summer and falls back in winter. Each season moves the boundary across the slope, leaving the rock dark and wet below it.

*observed · landscape · loop*<br>
Suggested methods — color, lighting, time<br>
Controls — season length, snowline height, melt rate

### Satellite Outline Crossfade

A satellite view crossfades between two years, with the glacier outline drawn in a fine line. The old edge stays visible as a faint ghost while the new edge takes over.

*designed · screen · transition*<br>
Suggested methods — compositing, typography, color<br>
Controls — fade speed, outline width, year label

### Stranded Berg Shrink

A block of ice stranded on a beach slowly shrinks in warm sun. Meltwater spreads into a shallow puddle around its base, and the block turns smooth and rounded.

*observed · object · sustained*<br>
Suggested methods — fluids, particles, lighting<br>
Controls — shrink rate, puddle spread, sun angle

### Snow Patch Retreat

A patch of old snow shrinks on a rock slope through the summer. Its edges darken first, then pull away in a ring until only a small white core remains.

*observed · scene · loop*<br>
Suggested methods — texture, lighting, time<br>
Controls — patch size, melt speed, edge darkening

## Ice Beyond Earth

Imagine glaciers under other skies and in other materials, keeping each form legible while the physics bends.

### Glacier That Sings

A glacier tongue hums as ripples travel along its surface. Each crack rings out a note, and the pitch rises when ripples bunch up toward the front.

*imagined · landscape · loop*<br>
Suggested methods — audio, displacement, fields<br>
Controls — wave pitch, ripple spacing, crack rate

### Methane Sheet Under Low Gravity

On a distant moon, a pale methane sheet bends under weak gravity. Its cracks drift open slowly through a thin orange haze that colors the light falling on the ice.

*imagined · planetary · sustained*<br>
Suggested methods — fracture, lighting, depth<br>
Controls — gravity scale, crack slowness, haze tint

### Calving in Reverse

Icebergs lift off the sea and drift upward toward a cliff. Their broken edges fit together as they arrive, and the face rebuilds itself into one smooth sheet of blue.

*imagined · landscape · transition*<br>
Suggested methods — displacement, particles, fracture<br>
Controls — lift speed, merge count, face height

### Ice Ring Glacier

A glacier wraps around a planet like a narrow ring, its surface cracking in a slow procession. Each crack opens as its section passes the sunlit side and closes again in shadow.

*imagined · cosmic · loop*<br>
Suggested methods — instancing, depth, lighting<br>
Controls — orbit speed, ring width, crack spacing

### Retreat Reversed

A glacier front runs backward in time and slides forward over a valley, burying the bare rock. Each frame restores a lost moraine, and the lake shrinks back into the ice.

*imagined · landscape · sustained*<br>
Suggested methods — time, growth, texture<br>
Controls — reverse speed, front advance, moraine tone

### Meltwater Stair

Meltwater falls down a stair of translucent steps, each one filling and spilling into the next. The water pauses at every edge, then drops in a steady ribbon of light.

*imagined · abstract · loop*<br>
Suggested methods — geometry, fluids, motion<br>
Controls — step height, flow rate, stair count

### Glass Sea Sastrugi

A footstep on a glassy ice plain sends a ridge rippling outward. The ridge reshapes into a wave, rolls across the surface and flattens into smooth ice again.

*imagined · landscape · reactive*<br>
Suggested methods — displacement, procedural, sdf<br>
Controls — impulse width, decay time, ridge spacing

### Floating Ice Lantern

A lantern of ice floats in the dark and glows from within. Each facet catches the light, and the glow fades as the lantern melts into a bright bubble of mist.

*imagined · object · once*<br>
Suggested methods — lighting, volumes, refraction<br>
Controls — lantern count, glow hold, melt speed
