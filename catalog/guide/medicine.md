[All domains](../README.md) · [Source data](../domains/medicine.json) · [Contribution guide](../../CONTRIBUTING.md)

# Medicine and Medical Imaging

Scanners, monitors and diagnostic tools make hidden bodies readable, while medicine travels through them as a visible, traceable flow.

64 concept briefs. Each suggests a visual event, rendering methods and adjustable controls.

- [X-ray Reveals](#x-ray-reveals)
- [Ultrasound Sweeps](#ultrasound-sweeps)
- [Heartbeat Monitors](#heartbeat-monitors)
- [MRI Slices](#mri-slices)
- [Dispersing Medicine](#dispersing-medicine)
- [Lab Diagnostics](#lab-diagnostics)
- [Surgery Interfaces](#surgery-interfaces)
- [Imagined Future Medicine](#imagined-future-medicine)

## X-ray Reveals

Show how radiographs build hidden structure from varying density, exposure and the soft shadows of overlapping layers.

### Chest Film Develops

A blank film sheet darkens from its edges inward as an unseen beam passes. Pale and dark tones settle into place, and the outline of the ribs slowly appears.

*observed · object · once*<br>
Suggested methods — lighting, masking, noise<br>
Controls — exposure time, grain size, fade speed

### Lead Apron Shadow

A lead apron slides across a glowing panel and cuts the beam in a dark band. Where the apron's edge passes, the image sharpens into a thin bright line of detail.

*observed · object · reactive*<br>
Suggested methods — shadows, masking, lighting<br>
Controls — shield width, beam angle, edge sharpness

### Fluoroscopy Loop

A dim living silhouette repeats a slow motion on a grainy screen. Each pass leaves a faint afterimage that fades before the next pulse starts.

*observed · body · loop*<br>
Suggested methods — animation, lighting, noise<br>
Controls — cycle rate, jitter amount, afterimage fade

### Dye Fills the Branches

A bright dye enters a branching network drawn in shadow. As the frame flashes, the lit channels spread outward and the empty spaces between them go dark.

*observed · body · transition*<br>
Suggested methods — fluids, trails, lighting<br>
Controls — flow speed, dye width, fade delay

### Hidden Fragment Glint

A cloth-covered tray shows only a dull outline until the beam passes. One small metal fragment flares brightly and leaves a dark halo around its edge.

*observed · object · once*<br>
Suggested methods — lighting, reflection, masking<br>
Controls — sparkle count, halo size, reveal delay

### Dental Arch Sweep

A sensor travels around a curved arch while a strip of image unrolls beside it. Each tooth appears as its nearest point crosses the middle of the strip.

*observed · object · sustained*<br>
Suggested methods — motion, geometry, lighting<br>
Controls — arc speed, strip width, curve depth

### Film Behind Gauze

A gauze wrap blurs a stack of film sheets behind it. Each time a hand passes near, the sheet edges snap sharp through the weave.

*inferred · object · reactive*<br>
Suggested methods — masking, noise, depth<br>
Controls — gauze density, layer count, focus depth

### Stacked Light Box

Several translucent scans stack on a light box and slide slowly apart. Overlapping edges brighten into one sharp outline, then fall back to separate ghosted sheets.

*observed · screen · loop*<br>
Suggested methods — compositing, color, depth<br>
Controls — layer count, overlap rate, tint spread

## Ultrasound Sweeps

Follow sound pulses through soft tissue and show how echoes, speckle and gel shape the image as the probe moves.

### Gel Ripple Probe

A probe glides over clear gel and leaves a wavering rim of light. Each slow stroke draws a fan of pulses that brightens where echoes return from soft layers.

*observed · object · sustained*<br>
Suggested methods — displacement, noise, fields<br>
Controls — probe speed, ripple width, gel clarity

### Echo Fan Build

A bright fan spreads from a point on the skin and fades outward in concentric rings. Returning echoes drop small bright dots into the cone, and each dot dims slowly.

*observed · body · loop*<br>
Suggested methods — trails, lighting, geometry<br>
Controls — fan angle, ping rate, echo decay

### Speckle Field

A gray field of grain shimmers as a beam crosses it. Speckles cluster and separate, and the strongest ones keep their place while the rest drift.

*observed · scene · sustained*<br>
Suggested methods — noise, texture, color<br>
Controls — grain scale, flicker rate, contrast band

### Doppler Pulse Stripe

A colored stripe lies over a gray sweep and widens with each heartbeat. A faint sound rises in pitch as the stripe narrows, then settles again when the rhythm slows.

*observed · body · loop*<br>
Suggested methods — audio, color, ribbons<br>
Controls — stripe width, pulse rate, pitch rise

### Depth Ruler Sweep

A depth scale runs down the side of a gray image as a cursor moves. Tick marks light up where the scan line meets a bright boundary and fade on the way out.

*designed · screen · reactive*<br>
Suggested methods — typography, geometry, color<br>
Controls — ruler spacing, marker width, cursor speed

### Gain Dial Clearing

A slider turns a murky gray image into a crisp one. Speckle fades in steps as the picture clears and the faint outlines come forward.

*designed · screen · transition*<br>
Suggested methods — post, color, noise<br>
Controls — gain level, noise floor, edge sharpness

### Freeze Frame Calipers

A still gray image freezes and two caliper arms close on a boundary. The measured length appears as a numeric label while the arms settle into place.

*designed · screen · once*<br>
Suggested methods — typography, geometry, masking<br>
Controls — caliper length, freeze time, label fade

### Echo Paints the Room

Each sound pulse leaves a glowing trace that returns as color. The room fills with a painted echo map as the sound passes through every layer of air and wall.

*imagined · scene · transition*<br>
Suggested methods — feedback, ribbons, color<br>
Controls — pulse count, paint depth, echo lag

## Heartbeat Monitors

Turn rhythm into light, line and sound so that beats, pauses and uneven spacing are easy to read at a glance.

### Trace Sweep

A bright dot sweeps across a dark grid and draws a sharp spiked line. Its trail fades behind it until the next beat begins at the left edge.

*observed · screen · loop*<br>
Suggested methods — geometry, lighting, trails<br>
Controls — sweep speed, peak height, trail fade

### Pulse Ring Chime

A round indicator flashes with each beat and throws a thin ring outward. Every ring carries a soft chime that rises in pitch when the rhythm speeds up.

*designed · object · reactive*<br>
Suggested methods — sprites, animation, audio<br>
Controls — ring count, chime pitch, ring speed

### Gap Warning Band

When the spacing between peaks grows too long, a warm band slides across the background and pulses. The tall peaks stay visible while a short warning line appears at the bottom.

*designed · screen · reactive*<br>
Suggested methods — color, motion, typography<br>
Controls — gap threshold, flash rate, band height

### Stacked Lanes

Several traces stack in parallel lanes, each drawn in its own tint. Peaks that line up vertically show when two signals agree in time.

*designed · screen · sustained*<br>
Suggested methods — geometry, depth, color<br>
Controls — lane count, lane gap, stack height

### Beat Heard in Light

A soft glow brightens with each thump of a recorded rhythm and dims over a short interval. Its brightness peaks line up with the beats heard through the speaker.

*observed · body · loop*<br>
Suggested methods — lighting, audio, sprites<br>
Controls — glow radius, beat rate, fade length

### Monitor in the Window

A bedside trace appears faintly in a nearby window. Light from the room bends over the glass and softens the line into a wavering ribbon.

*observed · scene · sustained*<br>
Suggested methods — reflection, noise, distortion<br>
Controls — glass tilt, trace blur, glare width

### Pulse Room Glow

The walls of a quiet room brighten in slow waves that match a visitor's heartbeat. Each wave travels across the ceiling and fades before the next one starts.

*imagined · scene · loop*<br>
Suggested methods — lighting, fields, color<br>
Controls — room glow, pulse span, fade curve

### Rhythm Bloom

Each heartbeat sends out a petal of colored light that grows over a minute. Irregular intervals bend the petals so the whole bloom holds the rhythm's history.

*imagined · abstract · transition*<br>
Suggested methods — growth, color, data<br>
Controls — petal count, bloom rate, spacing hue

## MRI Slices

Show how stacked magnetic resonance slices form a volume, how contrast shifts between tissue types and how the viewer moves through depth.

### Slice Stack Scroll

Thin gray slices stack in a column and slide past one another as a wheel turns. Each slice brightens as it crosses the viewing plane and dims once it moves away.

*observed · object · reactive*<br>
Suggested methods — compositing, depth, masking<br>
Controls — scroll speed, slice spacing, fade depth

### Contrast Tint Bloom

A grayscale slice fades into a tinted version where soft tissues separate into distinct hues. Fine grain settles away as the color channels align.

*observed · scene · transition*<br>
Suggested methods — lighting, color, noise<br>
Controls — contrast level, tissue tint, noise floor

### Spin Tilt Relaxation

Tiny magnetic arrows in a volume tip out of line with each pulse. Their tips leave faint trails as they settle back toward the field direction.

*inferred · scene · loop*<br>
Suggested methods — fields, trails, motion<br>
Controls — pulse rate, tilt angle, relax time

### Coil Pulse Ring

A ring of coil windings lights up in sequence around a cylinder. The glow sweeps once around, then fades while a faint halo lingers inside the bore.

*observed · object · once*<br>
Suggested methods — fields, ribbons, lighting<br>
Controls — coil turns, pulse length, ring glow

### Orthogonal Slice Sync

Three perpendicular slices of one volume meet at a movable crosshair. Dragging the crosshair updates all three views together, so each one shows the same point from a different side.

*designed · screen · reactive*<br>
Suggested methods — geometry, compositing, camera<br>
Controls — plane tilt, crosshair size, sync delay

### Volume Glide

A camera glides through a stack of translucent slices at a steady pace. Slices grow dim as they recede and leave a soft haze of tissue behind the lens.

*designed · scene · sustained*<br>
Suggested methods — depth, camera, texture<br>
Controls — glide speed, slice gap, haze density

### Scan Static Settling

A scan begins as a burst of static that gradually becomes an image as successive passes average out. Bright structures appear first while the fine grain thins over several seconds.

*observed · screen · once*<br>
Suggested methods — noise, post, time<br>
Controls — noise level, settle time, grain size

### Time Fold Stack

Slices taken at successive moments stack into one continuous fold that can be turned like paper. Layers that changed most leave bright seams where the fold bends.

*imagined · abstract · transition*<br>
Suggested methods — depth, time, data<br>
Controls — fold count, time step, seam brightness

## Dispersing Medicine

Follow a dose as it dissolves, spreads through fluid, passes a barrier and thins into an even background.

### Tablet Dissolves

A white tablet drops into a glass of water and softens from its edges. Pale threads of color fan out from the crumbling core until the whole liquid takes an even tint.

*observed · object · transition*<br>
Suggested methods — fluids, particles, color<br>
Controls — dissolve time, tint spread, crumble size

### Dose Plume Front

A clear dose leaves a narrow tube and forms a sharp bright front. The front slows in a wider tank and spreads into a soft cloud before it fades.

*observed · object · once*<br>
Suggested methods — fluids, volumes, refraction<br>
Controls — tube width, front speed, cloud spread

### Timed Release Capsule

A capsule releases its contents in slow pulses while the fluid around it carries color outward. The release slows as the reservoir empties and the capsule shell turns translucent.

*observed · object · sustained*<br>
Suggested methods — particles, fluids, depth<br>
Controls — release rate, pulse gap, reservoir fade

### Membrane Sieve

A thin membrane sorts a cloud of drifting dots as the flow crosses it. Smaller dots slip through the mesh while larger ones bunch up and slide along the surface.

*observed · scene · reactive*<br>
Suggested methods — particles, masking, displacement<br>
Controls — mesh size, flow speed, pile height

### Diffusion Gradient

A colored drop released into still water spreads into a soft gradient. Its edges blur slowly, and the color thins to a lower density as time passes.

*observed · scene · sustained*<br>
Suggested methods — fields, color, noise<br>
Controls — spread rate, edge softness, grain level

### Twin Lane Confluence

Two colored streams meet inside a branching channel and split at a junction. Each lane keeps its own tint as they pass, then both settle into one mixed hue.

*designed · scene · reactive*<br>
Suggested methods — ribbons, fluids, shadows<br>
Controls — lane gap, junction angle, mix length

### Dose Meter Fill

A vertical gauge fills with a colored level as concentration rises. A horizontal tick marks the target range, and the level pauses there before climbing again.

*designed · screen · sustained*<br>
Suggested methods — geometry, color, data<br>
Controls — meter height, fill rate, range tick

### Route Memory Dose

A drop of dose leaves a colored line wherever it travels through the fluid. The line brightens where the drop lingered, and the whole path builds into a map of its own route.

*imagined · abstract · transition*<br>
Suggested methods — trails, feedback, color<br>
Controls — trail length, memory fade, route glow

## Lab Diagnostics

Show how samples are spun, separated, stained, counted and compared, turning small differences into readable patterns.

### Spin Tube Bands

A spinning tube separates a cloudy sample into bands within seconds. Heavier layers settle toward the bottom while a clear band rises to the top.

*observed · object · once*<br>
Suggested methods — motion, fluids, depth<br>
Controls — spin speed, band count, clear height

### Strip Wicking Bands

A drop of dye wicks up a paper strip and separates into colored bands. Each band climbs to its own height before the front stops at the strip's edge.

*observed · object · sustained*<br>
Suggested methods — fluids, color, masking<br>
Controls — climb rate, band spacing, front stop

### Grid Count Highlight

A grid of tiny dots fills a square field under a microscope view. Each counted dot lights up in turn while a running total climbs in the corner.

*observed · screen · sustained*<br>
Suggested methods — sprites, geometry, data<br>
Controls — grid size, highlight delay, total speed

### Color Test Strip

A plastic strip changes color pad by pad as a drop covers each one. Every pad settles toward its final tint over a few seconds and holds that shade.

*observed · object · reactive*<br>
Suggested methods — color, lighting, fluids<br>
Controls — pad count, settle time, hue depth

### Color Match Scale

A reference scale of color bars sits beside a sample. When the sample's tint matches a bar, that bar pulses and holds its label in place.

*designed · screen · reactive*<br>
Suggested methods — color, typography, geometry<br>
Controls — bar count, match tolerance, label hold

### Row Scan Markers

A glass slide is scanned row by row and detections flash across the field. Each detection leaves a small marker that stays visible until the sweep ends.

*observed · screen · once*<br>
Suggested methods — trails, sprites, data<br>
Controls — row height, marker size, hold time

### Assay Plate Wells

A plate of wells shifts from clear to tinted as readings arrive. Wells above a set threshold keep their color while the rest fade into neutral gray.

*designed · screen · transition*<br>
Suggested methods — color, data, geometry<br>
Controls — well count, fade curve, threshold level

### Results Weather Map

Each sample becomes a small cloud whose tint shows how its readings compare with the rest. Over a week the clouds drift together into a slow weather map of the whole lab's results.

*imagined · abstract · transition*<br>
Suggested methods — data, color, motion<br>
Controls — cloud size, drift rate, tint spread

## Surgery Interfaces

Show how guidance overlays, tool paths and planning views help a team see a procedure without depicting injury.

### Guide Line Overlay

A thin cyan path appears across a grayed frame and follows the planned route. When the tool tip drifts from the line, the path flickers brighter until the tip returns.

*designed · screen · reactive*<br>
Suggested methods — geometry, lighting, masking<br>
Controls — guide width, path glow, fade delay

### Tip Trail Marker

A small cross marks the instrument tip on a navigation view. Its faint trail shows the last few seconds of movement and fades behind it.

*designed · screen · sustained*<br>
Suggested methods — sprites, trails, geometry<br>
Controls — marker size, trail length, trail fade

### Depth Slider Planes

A stack of translucent planes slides forward and back on a slider. Each plane fades in as the slider reaches it and fades out after it passes.

*designed · screen · reactive*<br>
Suggested methods — depth, compositing, camera<br>
Controls — plane depth, layer fade, slider speed

### Safe Zone Boundary

A pale boundary line marks the region the tool may enter. As the tip nears the edge, the boundary shifts to amber and begins a slow pulse.

*designed · screen · reactive*<br>
Suggested methods — geometry, color, masking<br>
Controls — zone radius, edge tint, pulse rate

### Hand Motion Scaling

A gloved hand makes broad motions above a panel and the view scales each one into a smaller step. Tiny tremors are damped so the cursor glides smoothly across the plan.

*designed · body · reactive*<br>
Suggested methods — motion, camera, geometry<br>
Controls — scale factor, smoothing, tremor filter

### Checklist Stepper

A checklist advances one step at a time as the team confirms each item. Each confirmed line turns green and slides up, leaving the next task highlighted.

*designed · screen · once*<br>
Suggested methods — typography, color, motion<br>
Controls — step count, check delay, highlight width

### Phase Timeline Strip

A horizontal strip shows colored phases of a planned procedure in order. A marker moves along the strip, and the phase under it enlarges slightly.

*designed · screen · sustained*<br>
Suggested methods — data, geometry, color<br>
Controls — segment count, scrub speed, phase width

### Plan Lattice in Air

A surgical plan hangs in the air as a loose lattice of light that the team can walk around. Each strand turns to face the viewer until the lattice locks into one stable shape.

*imagined · scene · transition*<br>
Suggested methods — geometry, camera, lighting<br>
Controls — lattice density, lock speed, strand glow

## Imagined Future Medicine

Speculative views that stretch scanning, monitoring and dosing into forms no clinic has built, kept legible through clear rules of light and motion.

### Breath Light Map

A soft lamp passes over a sleeping visitor and maps each breath as a rising cloud of light. Warmer tints mark quick exhales while long slow breaths settle into a calm rolling pattern.

*imagined · body · sustained*<br>
Suggested methods — scattering, lighting, fields<br>
Controls — exhale rate, cloud spread, tint shift

### Ring Scanner Unfold

A ring hovers above a padded bed and unfolds into a thin web of light. As it lowers, each strand snaps into a flat slice and the whole web melts into a warm glow.

*imagined · object · transition*<br>
Suggested methods — geometry, lighting, motion<br>
Controls — ring count, unfold speed, strand glow

### Dose Clock Rings

A glass dial ticks through the day's doses as colored rings shift hue at each scheduled time. When a dose comes due, the rings converge into one halo that fades before the next day.

*imagined · object · loop*<br>
Suggested methods — geometry, time, color<br>
Controls — dial count, ring spacing, hue shift

### Sealed Case Lens

A sealed case glows softly as a lens of bent light moves across its surface. Each pass sharpens a faint outline of the contents until a stable shell of light holds still.

*imagined · object · reactive*<br>
Suggested methods — lighting, refraction, fields<br>
Controls — lens focus, outline glow, pass count

### Remote Review Hologram

A translucent scan hangs between two distant rooms as a soft three-dimensional body. When a viewer leans closer, the scan turns so each slice faces them while distant layers fade.

*imagined · scene · transition*<br>
Suggested methods — compositing, depth, camera<br>
Controls — slice spacing, view angle, fade edge

### Fog Dispensary

A bottle releases a low fog that gathers into a fixed shape above a tray. Excess mist drifts off the edges while the shape firms into a steady pale form.

*imagined · scene · once*<br>
Suggested methods — particles, fields, motion<br>
Controls — fog density, settle time, shape lock

### Shared Vital Constellation

Each patient's readings become a point of light and nearby points link into a constellation. When one reading drifts, its star dims and the linked lines bend toward the rest of the group.

*imagined · abstract · loop*<br>
Suggested methods — sprites, lighting, data<br>
Controls — star count, link brightness, drift rate

### Glance Trail Wall

A soft line of light follows where a clinician's attention rests on a wall of readings. Frequently checked panels brighten and older readings fade into the background.

*imagined · scene · sustained*<br>
Suggested methods — trails, feedback, color<br>
Controls — trail length, panel glow, fade rate
