[All domains](../README.md) · [Source data](../domains/retro.json) · [Contribution guide](../../CONTRIBUTING.md)

# Retro, Pixel and Lo-fi Styles

Pixel bursts, limited palettes, scanlines, dithered gradients and worn tape textures recreate early screen looks in generic styles only.

64 concept briefs. Each suggests a visual event, rendering methods and adjustable controls.

- [Pixel Blasts](#pixel-blasts)
- [Eight-Bit Palettes](#eight-bit-palettes)
- [CRT Scanlines](#crt-scanlines)
- [Dither and Halftone](#dither-and-halftone)
- [Sprite Flicker](#sprite-flicker)
- [Vector Arcade Glow](#vector-arcade-glow)
- [Tape and VHS](#tape-and-vhs)
- [Low-Poly and Demoscene](#low-poly-and-demoscene)

## Pixel Blasts

Explosions break into square chunks that scatter, settle and blink, keeping the grid visible through every stage of the burst.

### Grid Burst

A round blast punches out of a fixed pixel grid. Each cell in the ring snaps to a new color, then the square chunks drift outward and vanish one row at a time.

*designed · screen · once*<br>
Suggested methods — particles, displacement, color<br>
Controls — cell size, burst radius, fade speed

### Chunk Rain Settle

A toy crate shatters into square tiles that drop onto the floor. Each tile bounces once, stops on the grid and locks in place as the last one settles.

*observed · object · transition*<br>
Suggested methods — particles, motion, depth<br>
Controls — fall speed, cell count, bounce height

### Pixel Smoke Trail

Dark square puffs rise from a blast site and stay locked to a coarse grid. Their colors step down through four shades as they climb past a rooftop.

*designed · scene · sustained*<br>
Suggested methods — particles, trails, color<br>
Controls — smoke density, palette steps, drift speed

### Stepped Shockwave

A pixelated ring expands across the ground in hard steps, lifting each square of grass one notch higher. The ring stops when its outer edge reaches a fence line.

*designed · landscape · once*<br>
Suggested methods — displacement, texture, motion<br>
Controls — ring width, step count, wave speed

### Blink Core Debris

A small white core flashes on and off inside a ring of charred sprite fragments. The fragments jump one cell sideways on every blink until the core goes dark.

*observed · object · loop*<br>
Suggested methods — sprites, color, animation<br>
Controls — core blink, flash rate, sprite count

### Pixel Dust Collapse

A pixel figure is struck and breaks into loose dust cells. The dust gathers toward the nearest wall, then falls as a single curtain of square grains.

*designed · body · reactive*<br>
Suggested methods — particles, fracture, scattering<br>
Controls — hit force, dust count, gravity pull

### Backward Pixel Storm

Blast fragments fly back into a clean grid and form a glowing shell. Above the scene a second grid of squares rises from a plane outside the frame and bends the blast inward.

*imagined · cosmic · transition*<br>
Suggested methods — particles, feedback, time<br>
Controls — rewind speed, chunk size, shell radius

### Blocky Fire Column

A tall column of square flame cells climbs from a crater and flickers in a fixed grid. Each cell sheds a single dark square as it cools, leaving a pixel ash trail behind the rising column.

*designed · scene · sustained*<br>
Suggested methods — particles, noise, color<br>
Controls — column height, block size, flicker rate

## Eight-Bit Palettes

Colors are limited to small fixed sets that shift, cycle and remap, so each scene reads through the restrictions of an old console.

### Palette Swap Dawn

A flat sky changes from night blue to morning orange in a few visible steps. Each band of color swaps in place, so the mountains keep their shapes while only their palette moves.

*designed · landscape · transition*<br>
Suggested methods — color, texture, masking<br>
Controls — swap steps, sky bands, hue offset

### Cycling Shore Colors

A four color beach shimmers as the palette rotates through its eight slots. Water pixels step forward along the bank while the sand stays still and the loop closes on the first frame.

*designed · scene · loop*<br>
Suggested methods — color, animation, geometry<br>
Controls — cycle length, bank count, water tint

### Remap Night Tint

A daytime street is remapped to a dark green set of only four shades in one clean cut. Windows glow with the brightest shade while the rest of the frame drops into shadow.

*observed · scene · once*<br>
Suggested methods — color, post, compositing<br>
Controls — tint depth, band count, hold time

### Color Ramp Waterfall

A waterfall is painted with a seven step blue ramp that slides downward forever. Each slot passes the next, so the falling water seems to pour through a narrow strip of light.

*designed · landscape · loop*<br>
Suggested methods — color, animation, lighting<br>
Controls — palette speed, band height, sparkle count

### Indexed Ghost Glow

A pixel field stores one color index for every point in a space that has more than three dimensions. When a viewer moves, each index slides to a neighbor and reveals a hue no screen could display.

*imagined · abstract · reactive*<br>
Suggested methods — color, fields, noise<br>
Controls — index count, ghost strength, mix speed

### Palette Bleed Cascade

Colors leak from a saturated sign across a flat gray wall, each pixel taking the nearest index from its neighbor. The bleed runs in long drips until every surface holds only the four colors of the console.

*designed · scene · sustained*<br>
Suggested methods — color, texture, fluids<br>
Controls — bleed width, palette count, drip length

### Two-Tone Fog Memory

A gas cloud between stars is quantized into only two colors, each one remembering the hue it replaced. Across its edge the pair trades places in slow, shadowed steps that no eye has ever followed.

*imagined · cosmic · transition*<br>
Suggested methods — color, depth, scattering<br>
Controls — tone count, haze density, memory hue

### Palette Lock Swatches

A vertical strip of eight swatches sits at the edge of a bright screen. Each time the viewer selects one, the rest of the picture is rewritten into that swatch's family of colors.

*designed · screen · reactive*<br>
Suggested methods — color, texture, data<br>
Controls — swatch count, lock speed, strip width

## CRT Scanlines

Lines of light, curved glass and slow phosphor decay turn ordinary frames into a warm screen seen through its own glow.

### Scan Line Sweep

A bright horizontal bar rolls slowly down a still image, leaving dark gaps between the lines. Where the bar passes, the picture brightens and then fades back to its normal level.

*designed · screen · loop*<br>
Suggested methods — lighting, distortion, motion<br>
Controls — line gap, sweep speed, bar brightness

### Barrel Glass Bulge

A flat frame bends outward as if it sat behind a thick glass tube. Corners darken and a soft glare slides over the bulged surface, held in place until the picture is turned off.

*designed · screen · sustained*<br>
Suggested methods — distortion, lighting, reflection<br>
Controls — bulge amount, corner dark, glass glare

### Phosphor Ghost Trail

A white square moving across a dark room leaves a glowing ghost that fades over several frames. Each new step pushes the old ghost a little further along the same line.

*designed · scene · reactive*<br>
Suggested methods — feedback, trails, color<br>
Controls — decay time, ghost offset, trail tint

### Raster Band Shift

A broken signal makes a thin band of the picture slide sideways as the frame changes. The band snaps back line by line until the image sits square again on the glass.

*observed · screen · transition*<br>
Suggested methods — displacement, color, noise<br>
Controls — shift width, band count, settle time

### Mask Dot Grid Lift

A fine triad of red green and blue dots covers the glass and shows through a dark gray field. Lit dots bloom into soft columns, and the gaps between them open into thin black lines.

*designed · screen · sustained*<br>
Suggested methods — masking, texture, lighting<br>
Controls — dot pitch, mask contrast, glow spread

### Interlace Flicker Field

Fine horizontal lines alternate between two fields so a moving edge leaves a comb of teeth. The teeth shift and merge at each refresh and reform again within a single beat.

*observed · scene · loop*<br>
Suggested methods — motion, texture, time<br>
Controls — field rate, line offset, comb strength

### Scanline Seam of Time

Each scanline on a wide glass plain is drawn at a different moment, so the lines stretch across days. The seam between them bends the horizon into a curved wave that repeats forever.

*imagined · landscape · loop*<br>
Suggested methods — time, feedback, displacement<br>
Controls — seam count, lag frames, curve depth

### Tube Hum Ripple

A slow dark band crawls up the frame like a power hum, bending the rows beneath it. A thin bright line rides the band's upper edge while the picture keeps its colors.

*designed · screen · sustained*<br>
Suggested methods — noise, displacement, lighting<br>
Controls — hum speed, band height, ripple depth

## Dither and Halftone

Gradients are rebuilt from a few dots, ordered grids and error patterns that trade smoothness for a crisp, handmade look.

### Bayer Gradient Fade

A smooth sky turns into an ordered grid of black and white dots as the shading steps down. Each pixel switches on at its own threshold, so the fade looks like a checkered carpet.

*designed · landscape · transition*<br>
Suggested methods — texture, color, procedural<br>
Controls — grid size, level count, fade speed

### Error Diffusion Sweep

A photograph of a street is rebuilt one pixel at a time from scattered dots. Each dot pushes its rounding error onto its neighbors, so the gray road keeps a grainy rhythm.

*observed · scene · sustained*<br>
Suggested methods — texture, procedural, noise<br>
Controls — spread weight, dot scale, ink level

### Halftone Dot Ripple

A printed ball is drawn from rows of dots that grow and shrink with its shading. A ripple of larger dots runs across the surface once every beat, then settles back into a still grid.

*designed · object · loop*<br>
Suggested methods — texture, displacement, animation<br>
Controls — dot size, ripple speed, ink contrast

### Blue Noise Bloom

A dim lamp lights a sand dune drawn with blue noise dots spread evenly across the frame. Pressing the lamp raises the threshold, and a warm halo fills the empty spaces between the dots.

*designed · scene · reactive*<br>
Suggested methods — noise, texture, fields<br>
Controls — noise scale, bloom radius, threshold shift

### Checker Dither Corridor

A long corridor fades to black through a checkerboard of two-pixel tiles. The checker front moves one row at a time until only a single lit tile is left on the far wall.

*designed · scene · transition*<br>
Suggested methods — masking, texture, geometry<br>
Controls — checker width, corridor length, wall tint

### Dither Pattern Coin

A metal disk is pressed into a grid of dots that shows its shading in five steps. Light falls from one side and the dots thicken along the rim, then the pattern flips at the midline.

*observed · micro · once*<br>
Suggested methods — texture, lighting, shadows<br>
Controls — pattern density, coin diameter, rim width

### Floating Error Dust

A rounding error is given its own space where each lost shade drifts as a loose dot through extra dimensions. The dots gather into quiet fronts that no flat screen could ever show.

*imagined · abstract · sustained*<br>
Suggested methods — noise, fields, texture<br>
Controls — error scale, dust count, palette depth

### Shade Lattice Hum

A lattice of dots fills a dark sky wider than any galaxy. Each dot takes on one of five shades from a hidden pattern, and the whole sky hums with a slow dither of light.

*imagined · cosmic · loop*<br>
Suggested methods — texture, procedural, geometry<br>
Controls — lattice spacing, hum rate, shade count

## Sprite Flicker

Small figures blink, swap frames and split their colors on a fixed rhythm, showing how limited hardware tricks the eye.

### Blink Rate Ghost

A small pixel ghost fades in and out on a fixed beat while its outline stays sharp. Every third frame hides half of its body, so the figure seems to drop out of the room.

*designed · body · loop*<br>
Suggested methods — sprites, animation, masking<br>
Controls — blink rate, frame count, fade depth

### Sprite Overflow Shimmer

A crowd of sprites is drawn until the frame fills, then the extra figures flicker out in rotation. The ones that vanish come back on the next frame while others take their place.

*observed · scene · reactive*<br>
Suggested methods — sprites, instancing, time<br>
Controls — sprite limit, shimmer rate, dropout count

### Palette Split Cadence

A small hero sprite flips its colors along a horizontal split every few frames. The top half stays fixed, the bottom half swaps palettes, and the seam shakes in a steady beat.

*designed · object · sustained*<br>
Suggested methods — sprites, color, animation<br>
Controls — split line, swap rate, band count

### Frame Skip Stutter

A walking figure is shown only on alternate frames, so each stride jumps forward in a hitch. Faster movement skips more poses, and the limbs snap into place a beat late.

*observed · body · reactive*<br>
Suggested methods — animation, time, motion<br>
Controls — skip rate, pose count, step size

### Flicker Priority Drop

A crowded scene drops one layer of sprites at a time as the hardware runs out of room. Lower sprites wink out first, and the last figure to vanish is the one standing closest to the camera.

*designed · scene · transition*<br>
Suggested methods — sprites, depth, masking<br>
Controls — drop order, flicker count, layer gap

### Color Strobe Pair

A coin spins with two alternating colors that pulse in opposite directions on each frame. Where the hues overlap the edge flickers between them, leaving a thin third color along its rim.

*designed · object · loop*<br>
Suggested methods — color, animation, lighting<br>
Controls — strobe rate, pair gap, hue spread

### Sprite Afterlight Choir

Each sprite carries a light from a previous life, and a choir of them spans the dark between stars. Their flicker rises in a pattern that repeats across a field of frames too slow for any eye.

*imagined · cosmic · sustained*<br>
Suggested methods — sprites, noise, feedback<br>
Controls — choir size, sway rate, flicker depth

### Hidden Sprite Relay

A sprite is handed from one flicker to the next across an axis of time no clock can measure. Each handoff hides the figure for a moment, and the hidden copies return in a different order.

*imagined · abstract · reactive*<br>
Suggested methods — sprites, time, data<br>
Controls — relay steps, hidden count, handoff rate

## Vector Arcade Glow

Thin bright lines leave phosphor trails, bloom and wobble across black space, recreating a glowing wireframe look.

### Vector Line Draw

A square outline is drawn one edge at a time by a bright beam sweeping across black glass. Each corner lights up in turn, and the finished shape burns on for a moment before it dims.

*designed · screen · once*<br>
Suggested methods — trails, color, lighting<br>
Controls — draw speed, line count, glow width

### Wire Mesh Rotation

A wireframe cube turns slowly on a black field, its edges bright and soft around the corners. Back edges glow dimmer than front edges, so the cube seems to hang in deep space.

*designed · object · loop*<br>
Suggested methods — geometry, lighting, camera<br>
Controls — spin rate, edge glow, line count

### Beam Overshoot Bloom

A bright line flares wherever a turn is sharp and the beam slows down. The glow spills past the path, and a faint halo blooms over the neighboring edges.

*observed · scene · reactive*<br>
Suggested methods — lighting, trails, distortion<br>
Controls — beam power, bloom radius, overshoot count

### Phosphor Afterimage Stack

A moving line leaves a stack of fading copies in green and amber, each one dimmer than the last. The stack holds steady while the line runs, then thins out over several seconds.

*designed · screen · sustained*<br>
Suggested methods — feedback, trails, color<br>
Controls — decay rate, stack depth, tint shift

### Vector Ring Thrum

Three concentric rings of bright line pulse in and out while a dim dot sits at their center. The rings expand in turn with a steady thrum, each one brightening as it passes the core.

*designed · object · loop*<br>
Suggested methods — animation, lighting, geometry<br>
Controls — ring count, thrum rate, core glow

### Trail Wall Drop

A bright line moves across a flat black plain and drops a glowing wall behind it. Each turn builds a taller edge, and the wall fades from the bottom up once the line stops.

*designed · landscape · transition*<br>
Suggested methods — trails, lighting, motion<br>
Controls — wall height, trail length, turn count

### Wire Lattice Past Walls

A wire lattice spans a space with more directions than a room has walls. Its edges glow in a palette no screen has ever shown and fade into a depth no eye can reach.

*imagined · planetary · sustained*<br>
Suggested methods — geometry, lighting, depth<br>
Controls — lattice scale, edge count, glow falloff

### Vector Shard Pulse

A bright wireframe wall breaks into flat line shards that glow and drift apart. The shards keep their outlines as they go, and each one fades at its own speed.

*designed · scene · once*<br>
Suggested methods — fracture, lighting, geometry<br>
Controls — shard count, pulse speed, glow decay

## Tape and VHS

Worn tape adds tracking bands, color bleed, dropouts and jittering edges that make a clean picture feel recorded and aged.

### Tracking Band Roll

A thick gray band rolls slowly up a color picture and wobbles where the tape edge touches the head. Bright speckles crowd its bottom edge while the rest of the frame holds steady.

*observed · screen · loop*<br>
Suggested methods — displacement, noise, motion<br>
Controls — band height, roll speed, jitter amount

### Chroma Bleed Edge

A red car sits in a bright scene while its color bleeds sideways into the sky. The bleed holds a soft halo along every edge, and the outline stays blurred until the tape moves on.

*observed · scene · sustained*<br>
Suggested methods — color, distortion, compositing<br>
Controls — bleed width, hue shift, edge softness

### Dropout Snow Flash

A sudden burst of white flecks cuts across the picture and blocks a horizontal strip. The strip returns in a few frames, its colors faded, while the surrounding image holds steady.

*observed · screen · reactive*<br>
Suggested methods — noise, texture, masking<br>
Controls — dropout count, streak length, recovery time

### Rewind Smear Stretch

A figure moving across a room is smeared into a long band as the tape runs backward. The band snaps back to a normal shape when playback resumes at the same frame.

*designed · scene · transition*<br>
Suggested methods — motion, trails, time<br>
Controls — smear length, rewind speed, smear blur

### Head Switch Tear

A single tear slices through the picture at the point where the playback head switches. The top half slides sideways to meet the bottom half, then both lock back into place.

*observed · screen · once*<br>
Suggested methods — displacement, noise, texture<br>
Controls — tear height, switch line, tear offset

### Tape Edge Crinkle

A wrinkled tape ribbon wobbles across its own reel and its edge shows a colored sheen. Thin ripples travel along the surface, catching light at each crease for as long as the strip keeps moving.

*designed · micro · sustained*<br>
Suggested methods — displacement, texture, motion<br>
Controls — crinkle depth, wave speed, edge tint

### Magnetic Drift Ribbon

A magnetic ribbon crosses a field of stars and carries each picture from a past no recorder reached. Its tracking band slides through a grid of time, and the stars wobble in a rhythm no eye has seen.

*imagined · cosmic · sustained*<br>
Suggested methods — displacement, fields, time<br>
Controls — drift scale, ribbon length, fade depth

### Hiss Field Dissolve

A bright title card dissolves into a wash of gray hiss over several seconds. The grain thickens at the center first, leaving a dim outline of the card visible in the noise.

*designed · scene · transition*<br>
Suggested methods — noise, texture, compositing<br>
Controls — hiss level, dissolve speed, grain size

## Low-Poly and Demoscene

Faceted shapes, flat shading and tight code-era effects recreate the rhythm of compact real-time demos on cheap hardware.

### Facet Terrain Rise

A flat plain lifts from the ground into a field of triangular hills. Each facet catches one of four flat shades, and the shadows fall in hard bands as the surface settles.

*designed · planetary · once*<br>
Suggested methods — geometry, lighting, shadows<br>
Controls — facet count, rise height, shade steps

### Plasma Sine Field

Overlapping sine waves wash across the screen and turn the flat colors into a soft moving blanket. The pattern repeats after a fixed number of beats, so the loop closes without a visible seam.

*designed · screen · loop*<br>
Suggested methods — procedural, animation, color<br>
Controls — wave count, palette cycle, ripple speed

### Rotozoom Checker

A checkerboard turns and zooms toward the viewer, each ring of tiles shrinking into the center. The tiles keep their size at the horizon, so the floor seems to tilt on an invisible hinge.

*designed · screen · loop*<br>
Suggested methods — procedural, camera, texture<br>
Controls — zoom depth, spin rate, tile size

### Tunnel Twist Ribbon

A camera rushes down a tunnel built from twisting bands of flat color. Each band narrows as it turns, and the tunnel wall shifts through three colors before the camera leaves the far end.

*designed · scene · loop*<br>
Suggested methods — geometry, ribbons, camera<br>
Controls — tunnel radius, twist rate, ribbon count

### Bobbing Polygon Swarm

A cluster of low-poly spheres bobs in time with a steady beat across a dark stage. Each sphere spins at its own rate, and the group flashes with a single highlight every fourth bar.

*designed · scene · sustained*<br>
Suggested methods — instancing, motion, lighting<br>
Controls — swarm count, bob height, spin rate

### Copper Bar Sweep

Horizontal bars of color slide up and down the screen in a smooth wave, each bar tinting the one behind it. The wave stops at the top edge and drops back, so the effect repeats forever.

*designed · screen · loop*<br>
Suggested methods — color, animation, geometry<br>
Controls — bar count, sweep speed, bar thickness

### Starfield Warp Wall

Points of light stream toward the viewer from a single vanishing spot in the dark. Near stars stretch into short lines while distant ones stay as dots, and the whole field wraps around after a set time.

*designed · cosmic · loop*<br>
Suggested methods — particles, motion, depth<br>
Controls — star count, warp speed, trail length

### Faceted Cloud Morph

A low-poly mass changes its faces each time the viewer moves, bending through shapes with more sides than any mind has counted. Each facet keeps one flat shade as the cloud folds into a new form.

*imagined · abstract · reactive*<br>
Suggested methods — geometry, displacement, fields<br>
Controls — morph count, facet size, pull strength
