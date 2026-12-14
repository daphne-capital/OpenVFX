[All domains](../README.md) · [Source data](../domains/spacesuits.json) · [Contribution guide](../../CONTRIBUTING.md)

# Spacesuits and EVA

Suited figures drift outside a craft, read their own visors and gauges, and show breath, frost and leaks inside the helmet.

64 concept briefs. Each suggests a visual event, rendering methods and adjustable controls.

- [Airlock Cycling](#airlock-cycling)
- [Spacewalk Drift](#spacewalk-drift)
- [Visor Glare](#visor-glare)
- [Frost on the Faceplate](#frost-on-the-faceplate)
- [Tethers and Lines](#tethers-and-lines)
- [Oxygen Gauges](#oxygen-gauges)
- [Suit Lights and Beacons](#suit-lights-and-beacons)
- [Breath Sounds and Leaks](#breath-sounds-and-leaks)

## Airlock Cycling

Show a chamber losing and regaining air, with doors, seals and pressure changes that mark each stage of a suit leaving or entering.

### Pressure Drop Door

As the inner door seals, a faint haze fills the chamber and drains out through a vent. The air thins until the outer hatch unlocks with a soft click.

*observed · scene · once*<br>
Suggested methods — volumes, fields, lighting<br>
Controls — drain rate, seal width, door speed

### Gasket Ring Seal

A rubber gasket glows faintly along its groove as the hatch swings shut. Light crawls around the loop until the seam goes dark and firm.

*observed · object · once*<br>
Suggested methods — lighting, depth, texture<br>
Controls — bead width, compression depth, glow rate

### Cycle Light Chase

Amber lamps around the airlock wall chase each other while the chamber fills. Each pass runs a little faster until the lamps turn steady green.

*observed · scene · loop*<br>
Suggested methods — animation, lighting, instancing<br>
Controls — chase count, cycle period, lamp spacing

### Vent Fog Column

Cold vapor pours from a floor vent as the chamber depressurizes. The column bends toward the outer hatch and hangs in a thin sheet at the seam.

*observed · scene · sustained*<br>
Suggested methods — fluids, volumes, scattering<br>
Controls — vent spread, column height, fog density

### Hatch Pressure Ghost

A pressure wave bends the far wall of the lock as the hatch opens. The bent view slides back into place while the ripples fade outward.

*inferred · scene · transition*<br>
Suggested methods — distortion, refraction, time<br>
Controls — ghost strength, hatch tilt, settle time

### Suit Fill Reverse

Air that vented into space returns in reverse and pulls thin streaks back through the open hatch. Each streak lands on a suit and reshapes the lock until the chamber sits full.

*imagined · scene · transition*<br>
Suggested methods — trails, feedback, time<br>
Controls — reverse speed, fill depth, memory length

### Chamber Stillness Lattice

A glowing lattice fills the lock wall and tightens around any figure stepping inside. When the door closes, the grid collapses inward and vanishes into a flat black plane.

*designed · screen · reactive*<br>
Suggested methods — geometry, depth, motion<br>
Controls — grid spacing, settle delay, pulse width

### Wrist Pressure Pulse

A gloved hand presses the lock control and a faint pressure ring radiates across the sleeve. The ring fades as the cuff display turns from red to green.

*observed · body · once*<br>
Suggested methods — fields, color, displacement<br>
Controls — pulse width, ring count, glow decay

## Spacewalk Drift

Follow suited figures as they float, jet and tumble away from a hull, with exhaust puffs and trails that show each change of motion.

### Tether Free Glide

A suited figure drifts away from a hull with arms loose and legs straight. A pale trail stretches behind as the curved horizon slides past the visor.

*observed · body · sustained*<br>
Suggested methods — motion, depth, trails<br>
Controls — glide speed, trail length, planet arc

### Jetpack Burst Plume

Two short nozzle bursts flicker at the shoulders of a suit. Each puff spreads into a cone of white crystals that drift away and vanish.

*observed · body · once*<br>
Suggested methods — particles, volumes, lighting<br>
Controls — jet count, plume length, fade time

### Maneuvering Unit Hover

A small maneuvering unit holds its pilot steady against a slow tilting sway. Its exhaust flares in a rhythm and each pulse nudges the figure back toward center.

*observed · body · loop*<br>
Suggested methods — motion, animation, lighting<br>
Controls — hover period, drift amplitude, thruster glow

### Hull Crawl Handhold

A gloved hand reaches from one rail to the next along a curved hull. Each grip brightens briefly, then the body swings forward and the next handhold appears.

*observed · scene · sustained*<br>
Suggested methods — animation, texture, motion<br>
Controls — handhold spacing, pull speed, hull curve

### Slow Roll Over Earth

A suited figure rolls slowly above a cloud layer while the blue arc of the planet tilts. The horizon sweeps across the frame until the figure appears upside down.

*observed · landscape · sustained*<br>
Suggested methods — motion, camera, depth<br>
Controls — roll rate, horizon tilt, cloud layer

### Mirror Tumble Recovery

A tumbling figure leaves echo copies of its own pose along each turn. The copies fold together into one body that slows and turns to face the craft.

*imagined · body · transition*<br>
Suggested methods — motion, feedback, trails<br>
Controls — tumble rate, ghost count, steady delay

### Thruster Petal Fan

Forty small thruster pods open like petals around a dim spacecraft. Each pod fires a brief jet and the jets braid into a bright ring that circles the hull and fades.

*imagined · scene · once*<br>
Suggested methods — particles, geometry, lighting<br>
Controls — pod count, fan angle, spark life

### Gyro Helix Wake

A suited figure swings a jetpack arm through open space and leaves a helix of colored dust. The helix tightens around the swing and loosens again as the arm comes to rest.

*imagined · scene · reactive*<br>
Suggested methods — trails, displacement, color<br>
Controls — helix pitch, wake width, color shift

## Visor Glare

Turn the curved faceplate into a mirror, lens and window, so reflected light, the planet and nearby figures appear inside the helmet.

### Sun Strip on Visor

A bright band of sunlight rides across a curved gold visor as the helmet turns. Reflected cabin lights slide beneath it and wrap around the bottom edge.

*observed · body · sustained*<br>
Suggested methods — reflection, lighting, refraction<br>
Controls — strip width, curve bend, glare strength

### Earth in the Faceplate

A blue globe appears small in a dark visor and grows as the figure moves toward the window. Its edge bends sharply around the curved glass and fills the whole faceplate.

*observed · body · sustained*<br>
Suggested methods — reflection, refraction, depth<br>
Controls — earth size, reflection blur, lens curve

### Double Glass Ghost

A helmet faces two parallel panes and shows a faint second image of the same face. The ghost slides sideways and dims until only one reflection remains.

*observed · object · once*<br>
Suggested methods — reflection, refraction, masking<br>
Controls — pane gap, ghost offset, fade time

### Mirror Visor Swap

A reflective visor swaps the view inside it with the scene behind the figure. Each tilt of the head flips the reflected landscape from left to right.

*observed · body · reactive*<br>
Suggested methods — reflection, displacement, masking<br>
Controls — swap speed, visor tilt, mask edge

### Visor Flare Sweep

Sunlight glances off the visor and throws a string of colored flares across the frame. The flares slide along one diagonal and vanish as the glare moves past the edge.

*observed · body · once*<br>
Suggested methods — lighting, distortion, color<br>
Controls — flare count, sweep angle, streak length

### Starfield in Glass

Stars inside the visor reflect against the faceplate and form a second sky. The reflected constellation slowly rotates in the opposite direction to the real one.

*imagined · body · loop*<br>
Suggested methods — reflection, particles, depth<br>
Controls — star density, drift speed, pane curve

### Visor Memory Frame

A figure looks into a visor and the reflection keeps the previous frames. Each older view stacks behind the next until the glass shows an earlier moment of the work.

*imagined · screen · transition*<br>
Suggested methods — feedback, reflection, time<br>
Controls — memory length, frame count, fade speed

### Reflected Crowd Lens

Tiny reflected figures line the curved visor as if standing in a ring around the wearer. Their stance changes when the wearer nods and the ring turns to match.

*imagined · body · sustained*<br>
Suggested methods — reflection, depth, geometry<br>
Controls — lens radius, crowd size, ring spacing

## Frost on the Faceplate

Trace fog, ice and clearing on the inside of a helmet, from warm breath and cold glass to the hand that wipes a clear path.

### Breath Fog Bloom

Warm breath clouds the inside of a faceplate in a soft white bloom. The fog pulls back from the eye line and leaves a clear circle near the center.

*observed · body · once*<br>
Suggested methods — fluids, scattering, masking<br>
Controls — fog spread, clear radius, fade speed

### Frost Fern Creep

Ice crystals creep across the inner glass in branching fern shapes. Each branch grows from a single point and stops where it meets another fern.

*observed · object · sustained*<br>
Suggested methods — growth, geometry, refraction<br>
Controls — frost spread, branch count, crystal size

### Lower Corner Frost

Frost gathers first in the lower corner of a helmet where the cold touches the glass. A ring of pale crystals thickens around the seal as the cold deepens.

*observed · body · sustained*<br>
Suggested methods — growth, masking, lighting<br>
Controls — frost edge, corner size, light tint

### Defog Wipe Path

A gloved finger draws a clear stroke through a fogged visor. The water film pulls into a ridge along the edge of the stroke and slowly settles back.

*observed · object · reactive*<br>
Suggested methods — masking, distortion, time<br>
Controls — wipe width, clear speed, smear length

### Heated Ring Melt

A warm heating ring along the helmet rim melts the frost from the inside. The white crust retreats in a glowing circle and leaves wet drops crawling downward.

*observed · object · transition*<br>
Suggested methods — color, fields, growth<br>
Controls — ring width, melt speed, drip count

### Thaw Glass Breath

A frosted pane turns clear as a path of tiny droplets sweeps across it. Clear glass slides under each droplet and the view snaps into focus.

*designed · screen · transition*<br>
Suggested methods — refraction, masking, particles<br>
Controls — thaw speed, drop size, glass tilt

### Frost Print Loop

Each breath prints a faint crystal pattern on the faceplate. The prints fade, then regrow in the same shape, so the cycle repeats with every breath.

*imagined · object · loop*<br>
Suggested methods — growth, feedback, time<br>
Controls — print depth, reset period, crystal fade

### Fog Layers Inside Glass

Stacked mist layers sit inside the helmet at different depths and drift when the wearer turns. Each layer separates into its own sheet and folds back into a single cloud.

*imagined · body · reactive*<br>
Suggested methods — volumes, depth, fields<br>
Controls — layer count, drift speed, reactive radius

## Tethers and Lines

Follow tethers from hook to hull as they snap, coil, sway and carry tension from one suited figure to the next.

### Tether Snap Tension

A taut tether snaps as the figure drifts past its limit. The loose line whips back toward the hull in a bright curve before going limp.

*observed · body · once*<br>
Suggested methods — motion, lighting, trails<br>
Controls — tension length, snap delay, recoil speed

### Coiled Line Reel

A tether unwinds from a reel in tight loops. Each loop lands on the one below and casts a thin shadow across the reel face.

*observed · object · sustained*<br>
Suggested methods — geometry, motion, shadows<br>
Controls — coil count, reel speed, shadow depth

### Slack Loop Drift

A slack tether hangs in a wide loop between two suited figures. The loop swells and tightens with each slow breath of the wearers.

*observed · body · loop*<br>
Suggested methods — ribbons, motion, depth<br>
Controls — loop diameter, slack period, sway amount

### Carabiner Click Chain

A clip slides along a rail and snaps into a hook. A short flash marks each lock as the chain of clips advances toward the hull.

*observed · object · once*<br>
Suggested methods — animation, lighting, sprites<br>
Controls — hook count, click delay, spark size

### Frayed Strand Glow

A tether with a fraying outer jacket shows inner strands catching the light one by one. Each lit strand glows faintly and goes dark as the wear spreads along the length.

*inferred · object · sustained*<br>
Suggested methods — fracture, lighting, depth<br>
Controls — strand count, fray length, glow decay

### Lifeline Ribbon Sway

Several tethers stretch from a hull into empty space and sway together. A gust bends the group into a shared arc before the lines settle back into parallel.

*observed · scene · sustained*<br>
Suggested methods — ribbons, fields, motion<br>
Controls — ribbon width, sway period, wind gust

### Tether Web Lattice

Tethers spread from one hull point into a radiating web. Each strand shifts color from white to blue as the web tightens into a single glowing point.

*imagined · scene · transition*<br>
Suggested methods — geometry, trails, color<br>
Controls — strand spacing, web density, color shift

### Strand Echo Braid

A tether pulled through a glove leaves faint echoes of its previous positions. The echoes stack into a braid and retract along the line as the wearer tugs.

*imagined · body · reactive*<br>
Suggested methods — feedback, trails, time<br>
Controls — memory length, echo count, retract speed

## Oxygen Gauges

Read the dials, bars and readouts that show how much breathable gas is left, and how the display signals a falling supply.

### Needle Sweep Dial

A needle sweeps across a round oxygen dial from full to low. As it crosses into the red wedge, the dial face shifts color and a ring pulses.

*observed · object · transition*<br>
Suggested methods — motion, color, geometry<br>
Controls — needle speed, dial arc, warning zone

### Bar Column Drain

A column of gauge segments empties from the top down. Each segment dims as it falls until only a thin strip at the bottom remains lit.

*observed · object · sustained*<br>
Suggested methods — fields, color, masking<br>
Controls — bar height, drain rate, level noise

### Digit Roll Counter

A numeric readout rolls its digits one by one toward a lower value. Each digit flips with a faint blur before locking into place.

*observed · screen · once*<br>
Suggested methods — typography, motion, masking<br>
Controls — roll speed, digit count, flip delay

### Tank Glass Level

A transparent cylinder shows a sloped fill line through its glass. Light bends at the edge and a faint ripple runs down the wall as the line drops.

*observed · object · sustained*<br>
Suggested methods — refraction, color, depth<br>
Controls — glass tint, fill line, ripple speed

### Low Flow Warning Pulse

A flow indicator pulses amber and then red at a steady rhythm. Each beat spreads a faint halo across the panel and fades before the next beat begins.

*designed · screen · loop*<br>
Suggested methods — color, animation, lighting<br>
Controls — pulse period, halo radius, color warn

### Gauge Glass Dust Film

Fine dust settles on a dial glass and hides the needle in a soft haze. A thin wiping path reveals the numbers beneath the film.

*observed · object · sustained*<br>
Suggested methods — texture, masking, noise<br>
Controls — dust density, smear width, scratch count

### Oxygen Spiral Readout

Remaining oxygen is shown as a spiral that winds inward for each minute left. The spiral tightens toward a bright center and unwinds again to start over.

*imagined · screen · loop*<br>
Suggested methods — geometry, color, data<br>
Controls — ring count, spiral speed, color shift

### Breath Rate Halo

Concentric rings grow and fade around a gauge with each breath the wearer takes. A faster rhythm draws more rings close together across the display.

*imagined · screen · reactive*<br>
Suggested methods — fields, geometry, color<br>
Controls — halo radius, breath rate, ring count

## Suit Lights and Beacons

Light the suit with lamps, strips and beacons that blink, chase, spill and signal across dark space.

### Helmet Lamp Cone

A helmet lamp throws a narrow cone through faint dust. Bright specks drift through the beam and flicker out as they leave its edge.

*observed · body · loop*<br>
Suggested methods — lighting, volumes, scattering<br>
Controls — beam angle, dust motes, lamp warmth

### Shoulder Beacon Blink

Two small beacons on the shoulders blink in alternating rhythm. Each blink leaves a soft halo that fades into the black.

*observed · body · loop*<br>
Suggested methods — lighting, color, sprites<br>
Controls — blink period, lamp count, halo size

### Chest Panel Chase

A row of chest panel lights runs in a slow chase from the collar to the belt. Each lit segment brightens and then dims as the next one takes over.

*observed · body · sustained*<br>
Suggested methods — animation, color, instancing<br>
Controls — panel segments, chase speed, glow depth

### Limb Strip Pulse

Strip lights along the arms brighten as the wearer reaches out. The glow shifts toward the hand and fades behind the elbow.

*observed · body · reactive*<br>
Suggested methods — lighting, motion, color<br>
Controls — strip length, pulse rise, arm angle

### Work Light Spill

A work light on a suit switches on and throws a long hard shadow across a hull panel. The shadow stretches as the figure leans toward the seam.

*observed · scene · once*<br>
Suggested methods — lighting, shadows, depth<br>
Controls — spill width, shadow length, fixture count

### Glow Stick Bloom

A small glow stick cracks and starts to bloom from a pale point. Its color settles into a steady green as the rim of light grows outward.

*observed · object · transition*<br>
Suggested methods — lighting, color, growth<br>
Controls — bloom radius, fade speed, tint shift

### Beacon Ping Radar

A beacon sends a pale ring outward at a fixed interval and each ring leaves a dotted trail. Rings reach distant suits and light them one by one as they pass.

*imagined · scene · loop*<br>
Suggested methods — trails, geometry, time<br>
Controls — ping interval, ring count, sweep angle

### Light Thread Signal

A suit lamp sends a thin ribbon of light toward a partner suit. When the partner answers, the thread folds back and glows in a second color.

*imagined · body · reactive*<br>
Suggested methods — ribbons, color, feedback<br>
Controls — thread length, signal count, echo delay

## Breath Sounds and Leaks

Make breath, radio sound and a small suit puncture visible, from the rings of each breath to the hiss and seal of a leak.

### Breath Wave Rings

Each breath becomes a ring of pale waves that spreads across the faceplate. The rings slow as they fade and leave a faint ghost at the center.

*observed · body · loop*<br>
Suggested methods — audio, ribbons, distortion<br>
Controls — wave count, breath speed, ring spread

### Inhale Spectrum Bars

Bars of light rise and fall across a small display in time with a steady breath. Their peaks widen as the breathing quickens and then settle into a calm band.

*designed · screen · sustained*<br>
Suggested methods — audio, color, geometry<br>
Controls — bar count, peak height, smoothing

### Radio Hiss Static

Static fills the speaker grill as a voice crackles through the helmet. The noise thins into a clear line when the speaker moves closer to the microphone.

*observed · screen · reactive*<br>
Suggested methods — noise, audio, color<br>
Controls — static density, hiss width, clear delay

### Puncture Hiss Plume

A small pinhole in suit fabric releases a thin white plume and a visible hiss. The plume bends along the surface and thins as the pressure falls.

*designed · object · once*<br>
Suggested methods — particles, volumes, audio<br>
Controls — hole size, plume length, hiss pitch

### Patch Seal Ripple

A fabric patch is pressed over a pinhole and light ripples outward from its edge. The ripple settles and the plume dies down to a faint seam line.

*observed · object · once*<br>
Suggested methods — texture, displacement, lighting<br>
Controls — patch size, ripple count, seal delay

### Seam Stress Lines

Stress lines spread across a stitched seam under a bright lamp. Each line glows along its length before it goes dark and holds steady.

*inferred · object · sustained*<br>
Suggested methods — fracture, color, depth<br>
Controls — line count, stress rate, glow width

### Breath Echo Chamber

A breath sound bounces through a narrow chamber and leaves echoing rings on each wall. The rings walk across the metal and merge into a single wide wave.

*imagined · scene · transition*<br>
Suggested methods — audio, feedback, time<br>
Controls — echo count, room width, decay time

### Sealed Sleeve Memory

A torn suit sleeve closes its scar whenever the wearer holds a breath. The scar fades in reverse order and leaves a colored outline that slowly disappears.

*imagined · body · reactive*<br>
Suggested methods — feedback, masking, color<br>
Controls — seal memory, fade rate, mend width
