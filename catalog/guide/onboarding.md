[All domains](../README.md) · [Source data](../domains/onboarding.json) · [Contribution guide](../../CONTRIBUTING.md)

# Tutorials and Onboarding

Teach new users with spotlights, ghost gestures, progress marks, welcome reveals and in-game prompts, plus imagined guides.

64 concept briefs. Each suggests a visual event, rendering methods and adjustable controls.

- [Spotlight Coach Marks](#spotlight-coach-marks)
- [Ghost Hand Gestures](#ghost-hand-gestures)
- [Step Progress Dots](#step-progress-dots)
- [First-Run Welcome Reveals](#first-run-welcome-reveals)
- [Tooltip Pulses](#tooltip-pulses)
- [Game Tutorial Prompts](#game-tutorial-prompts)
- [Imagined Teaching Guides](#imagined-teaching-guides)
- [Step Handoffs](#step-handoffs)

## Spotlight Coach Marks

Focus one control by dimming the rest of the screen and drawing a clear ring around the next thing to press.

### Iris Over the Menu

A dark veil slides across a crowded menu and an iris opens around the next button. The rest of the page stays dim, and the ring tightens once the cursor arrives.

*designed · screen · transition*<br>
Suggested methods — masking, lighting, compositing<br>
Controls — iris radius, dim level, ring width

### Pinhole Beam

A single theatre beam snaps onto one actor while the stage behind goes dark. Dust motes drift through the cone, then the beam narrows to a tight pool that holds still.

*observed · scene · once*<br>
Suggested methods — lighting, shadows, volumes<br>
Controls — beam width, dust density, fade time

### Ring Around the Save

A pale ring circles the save icon, expanding and fading like a slow heartbeat. Each pulse leaves a thinner halo, and the outline keeps its crisp edge on the button.

*designed · object · loop*<br>
Suggested methods — masking, animation, lighting<br>
Controls — ring pulse, ring thickness, halo spread

### Lens Cut-Out

A frosted panel hides the sidebar except for a curved clear window over one tab. Glass edges bend the labels inside the window while the frost around them stays smooth.

*designed · screen · sustained*<br>
Suggested methods — masking, depth, distortion<br>
Controls — lens curve, frost amount, edge soft

### A Dune That Points

A moonlit cone falls across a desert and lights one dune as the lesson target. Sand grains lift inside the beam and settle into bright ripples that point toward the next step.

*imagined · landscape · sustained*<br>
Suggested methods — lighting, fluids, volumes<br>
Controls — cone tilt, sand drift, grain glow

### Peeling Note Reveal

A paper note on the desk lifts at one corner and peels away, showing the single key beneath it. Its shadow slides across the wood and fades at the far edge.

*observed · object · once*<br>
Suggested methods — displacement, shadows, lighting<br>
Controls — peel angle, shadow softness, reveal size

### Blinds of Light

Horizontal shutters of light close over every panel except the one under the cursor. Each blade stops at the focused edge, and a click elsewhere reopens them in a rolling wave.

*imagined · screen · reactive*<br>
Suggested methods — masking, lighting, time<br>
Controls — blind count, open speed, edge glow

### Torch on the Cave Wall

A miner's lamp sweeps across a cave wall and stops on a carved sign. The rest of the rock darkens to a soft haze while the sign keeps a warm glow.

*observed · landscape · sustained*<br>
Suggested methods — lighting, shadows, texture<br>
Controls — beam speed, haze depth, sign glow

## Ghost Hand Gestures

Show a translucent hand performing the motion a person should copy, with trails and pulses marking each stage of the gesture.

### Pinch to Zoom Hand

A translucent hand pinches two fingertips apart over a photo and back together in a slow loop. A thin trail follows each fingertip and fades, so the motion reads even after the hand is gone.

*designed · screen · loop*<br>
Suggested methods — animation, trails, depth<br>
Controls — pinch gap, hand opacity, trail fade

### Swipe Ghost Lane

A ghost fingertip waits at a card's edge until the viewer starts dragging. Once they move, it glides in the same direction and leaves a soft ribbon that bends around the corner.

*designed · screen · reactive*<br>
Suggested methods — motion, trails, displacement<br>
Controls — swipe length, ghost opacity, lane glow

### Tap Ripple Hint

A single ghost fingertip taps a dim button and a ring of pale light radiates outward. Two smaller rings follow, each thinner than the last, then the hand slides off the screen.

*designed · screen · once*<br>
Suggested methods — animation, particles, color<br>
Controls — ripple count, ring spacing, fade time

### Wrist Turn Demo

A shadow of a wrist turns slowly in soft sunlight on a pale wall, showing the twist to copy. Its outline grows lighter at the far end of the turn and then begins again from the start.

*observed · body · loop*<br>
Suggested methods — animation, shadows, motion<br>
Controls — wrist angle, shadow sharpness, loop period

### Tracing Finger Ribbon

A ghost finger traces the outline of a letter in glowing ribbon, sharp at each corner. When the path closes, the ribbon thickens briefly and the inside fills with pale color.

*designed · screen · once*<br>
Suggested methods — trails, ribbons, geometry<br>
Controls — trace speed, ribbon width, corner count

### Phantom Hand Across Hands

Two faint hands the size of the viewer reach over a board and pass a glowing token between them. Each pass leaves a golden thread that lingers and knits a slow lattice above the playing surface.

*imagined · body · loop*<br>
Suggested methods — ribbons, fields, instancing<br>
Controls — thread count, hand spacing, lattice density

### Gesture Echo in Mist

A gesture drawn in the air leaves a cloud that holds its shape for a moment. Repeated copies drift out into the fog, each one dimmer and slightly out of step with the last.

*imagined · scene · transition*<br>
Suggested methods — fields, volumes, feedback<br>
Controls — echo count, fog depth, fade rate

### Pointing Shadow Arrow

The shadow of a pen points across a notebook page toward the next line. As the light shifts, the arrow stretches and sharpens to keep aiming at the sentence.

*observed · object · sustained*<br>
Suggested methods — shadows, lighting, geometry<br>
Controls — arrow length, light angle, edge hardness

## Step Progress Dots

Mark a sequence of steps with dots that fill, link and shift as the learner moves through each stage.

### Dot Row Fill

A row of hollow dots fills from left to right as each step is completed. The newest dot pulses once, then settles into the same solid shade as the earlier dots.

*designed · screen · once*<br>
Suggested methods — animation, color, geometry<br>
Controls — dot count, fill speed, dot spacing

### Thread Between Steps

A thin line drawn between two dots tightens as the learner passes the middle step. The line brightens from its start to its end, and both dots take a matching color.

*designed · screen · transition*<br>
Suggested methods — ribbons, color, motion<br>
Controls — thread tension, dot gap, pulse width

### Stepping Stones Path

Flat stones cross a stream and each one sinks slightly where a walker has stepped. Sunlight glints on the wet tops of the stones, showing how far along the path people have gone.

*observed · landscape · sustained*<br>
Suggested methods — texture, depth, lighting<br>
Controls — stone spacing, sun angle, wear depth

### Lanterns in Procession

Lanterns along a village lane light one after another as a procession passes. Each lantern holds its glow briefly and dims, leaving a row of pale embers behind the moving head.

*observed · scene · loop*<br>
Suggested methods — lighting, trails, depth<br>
Controls — lantern gap, dim delay, glow radius

### Breadcrumb Drift

Small crumbs of light float behind the cursor and settle into dots as the learner passes each checkpoint. A crumb that is skipped slides back down the page and dims.

*designed · screen · reactive*<br>
Suggested methods — particles, motion, feedback<br>
Controls — crumb size, drift speed, settle delay

### Clockwork Pips

A dial with a row of pips ticks forward one notch at a time. Each tick throws a short shadow across the face, and the pips reset to empty at the end of each cycle.

*observed · object · loop*<br>
Suggested methods — animation, texture, shadows<br>
Controls — pip count, tick length, face shade

### Stacked Coins Path

Each finished step stacks a small coin on a pillar that rises from the desk. The coins glow more warmly as the tower grows, and the top coin keeps a faint light.

*imagined · object · sustained*<br>
Suggested methods — geometry, lighting, growth<br>
Controls — coin stack, shine width, tower height

### Dots That Grow Roots

Finished progress dots push pale roots down into the page as the learner advances. Each root meets the next dot, and together they form one branching network under the lesson.

*imagined · abstract · transition*<br>
Suggested methods — growth, fields, color<br>
Controls — root depth, dot spread, bloom speed

## First-Run Welcome Reveals

Introduce a new screen with one reveal that opens the layout, names what matters and hands control back to the viewer.

### Curtain Opening Title

A dark curtain rises from the bottom of the screen and reveals a welcome title. The title brightens for a moment before the curtain slips out through the top edge.

*designed · screen · once*<br>
Suggested methods — masking, motion, lighting<br>
Controls — curtain width, lift speed, title glow

### Blueprint Unfold

Thin construction lines draw the outline of the main panels on a dark sheet. Each panel folds flat into place with a short line of light, then the sheet clears to show the live interface.

*designed · screen · once*<br>
Suggested methods — geometry, lighting, trails<br>
Controls — line count, draw speed, fold angle

### Morning Window Reveal

Morning sun crosses a bedroom through half-closed blinds and lights a desk. As the blinds open, the shadows shorten and the desk gains color one strip at a time.

*observed · scene · transition*<br>
Suggested methods — lighting, shadows, depth<br>
Controls — blind angle, light warmth, room depth

### Letters Settle Into Place

Welcome letters drop from above and land on a line of text, each bouncing slightly before it locks into place. A small dust cloud rises at each landing, then the sentence becomes sharp and readable.

*designed · screen · once*<br>
Suggested methods — typography, particles, motion<br>
Controls — letter drop, bounce height, dust count

### Lamp Switched On

A desk lamp is switched on in a dim room and its warm glow spreads across the table. Its reflection appears on the glossy wood a moment later and grows into a soft pool of light.

*observed · object · once*<br>
Suggested methods — lighting, volumes, reflection<br>
Controls — filament glow, shade glow, room dim

### Blossom Interface

A dark seed on the screen splits into a flower of interface panels. Each petal unfolds to show one feature, and the petals close back into a bud when the viewer clicks.

*imagined · screen · transition*<br>
Suggested methods — growth, particles, color<br>
Controls — seed count, bloom speed, petal spread

### Map Unfolding Itself

A paper map of the app's landscape unfolds on a table and its folds rise into hills. A glowing route runs from the first hill to the start button, and the hills flatten as the route is traced.

*imagined · landscape · once*<br>
Suggested methods — displacement, fields, depth<br>
Controls — fold count, relief height, route glow

### Wallpaper Greeting

A wallpaper pattern ripples outward the first time the viewer looks at it. The pattern then re-forms into a friendly arrow that points toward the main menu.

*imagined · scene · reactive*<br>
Suggested methods — texture, distortion, shadows<br>
Controls — pattern spacing, ripple width, fade distance

## Tooltip Pulses

Attach brief pulses and soft callouts to controls so one hint draws the eye without staying in the way.

### Halo on a Button

A pale halo flares around a settings button and collapses to its edge. Two smaller pulses follow, then the halo disappears so the button can be used normally.

*designed · screen · once*<br>
Suggested methods — lighting, animation, color<br>
Controls — halo radius, pulse count, fade time

### Speech Bubble Pop

A small speech bubble pops out of a toolbar icon and inflates to full size. Its tail wobbles once before it settles, and the bubble fades when the cursor moves away.

*designed · screen · once*<br>
Suggested methods — animation, depth, motion<br>
Controls — bubble scale, tail wobble, fade delay

### Firefly Near a Tool

A firefly circles a tool icon on a dusk lawn, lighting briefly each time it passes. Its trail hangs in the air for a moment, marking the spot without covering the icon.

*observed · scene · loop*<br>
Suggested methods — particles, lighting, trails<br>
Controls — firefly count, glow period, flight radius

### Echo Ring on a Lever

A brass lever is tapped and a bright ring spreads across its polished face. Each ring fades faster than the one before, and the shine returns to the lever edges last.

*observed · object · reactive*<br>
Suggested methods — animation, fields, lighting<br>
Controls — ring spacing, strike force, ring fade

### Shake of a Pinned Note

A pinned note jerks sideways when the cursor hovers near its pin. Its shadow lifts and softens with each jerk until the note settles flat again.

*designed · screen · reactive*<br>
Suggested methods — motion, shadows, depth<br>
Controls — shake amplitude, lift height, shadow spread

### Pulse Through the Field

A slow wave of pale color crosses a dark panel and brightens each tool it passes. The wave repeats every few seconds, and each tool returns to its dark resting tint once the wave passes.

*designed · screen · loop*<br>
Suggested methods — fields, noise, color<br>
Controls — wave speed, pulse width, field tint

### Moth That Points

A small moth carrying a glowing word lands on the control it describes and beats its wings slowly. Each landing leaves a short trail of light that fades as the moth lifts toward the next control.

*imagined · object · loop*<br>
Suggested methods — particles, trails, lighting<br>
Controls — wing beat, flight arc, glow trail

### Ink Drop Callout

An ink drop falls onto a menu item and spreads into a labelled pool. Thin ribbons of ink run downward from the pool and form an arrow that points at the control.

*imagined · screen · once*<br>
Suggested methods — fluids, ribbons, color<br>
Controls — drop size, ink spread, drip length

## Game Tutorial Prompts

Prompt a player with cues inside the game world, such as glowing paths, lit lamps and visible actions that teach the next move.

### Chalk Mark on the Floor

A child draws a chalk arrow on a stone floor pointing toward a door. The line fills in from its tail to its tip, and a small cloud of dust lifts at the arrowhead.

*observed · scene · once*<br>
Suggested methods — decals, texture, lighting<br>
Controls — chalk width, arrow length, dust count

### Pulse on the Jump Ledge

A ledge glows softly and a pale arc appears from the player's feet to its top. The arc pulses forward at a steady rate and resets each time the player stands still.

*designed · scene · loop*<br>
Suggested methods — lighting, trails, motion<br>
Controls — pulse rate, ledge glow, arc length

### Trail of Lamps

Floor lamps brighten one after another along the route the player should take. Each lamp dims behind the player as they walk past, so the next lit lamp always shows the way forward.

*designed · scene · reactive*<br>
Suggested methods — lighting, trails, depth<br>
Controls — lamp spacing, dim delay, glow radius

### Wind Pennant Cue

A long pennant on a castle wall ripples each time a gust crosses the courtyard. Its ripples travel toward a gap in the battlements and stop once the player passes through.

*observed · landscape · loop*<br>
Suggested methods — animation, fields, ribbons<br>
Controls — flag length, gust period, pennant count

### Prompt Bubble Above the Hero

A small bubble with a button symbol appears above the hero when the player comes near an interaction. The bubble bobs gently and vanishes as soon as the button is pressed.

*designed · body · reactive*<br>
Suggested methods — typography, compositing, motion<br>
Controls — bubble size, prompt delay, fade speed

### Ghost Route Walker

A translucent copy of the character walks the route ahead of the player at a slower pace. Each step lights the ground briefly, and the copy fades as the real player catches up.

*imagined · scene · sustained*<br>
Suggested methods — feedback, depth, lighting<br>
Controls — ghost speed, ground glow, fade distance

### Route Sketch Overlay

A world map is drawn in ink lines over the level and the active route thickens as play begins. The sketch then blurs into the game view and leaves only the traced path showing.

*designed · screen · transition*<br>
Suggested methods — geometry, masking, depth<br>
Controls — line weight, blur radius, route thickness

### Constellation Lesson

A constellation above the level rearranges into the pattern of the next puzzle. Each star lights as the player solves a step, and the finished shape drops down to form a bridge.

*imagined · cosmic · reactive*<br>
Suggested methods — instancing, lighting, motion<br>
Controls — star count, rearrange speed, bridge width

## Imagined Teaching Guides

Imagine teaching aids that behave like living objects, showing lessons through forms that do not exist in ordinary classrooms.

### Scroll That Writes Itself

A paper scroll unrolls on a desk and a glowing pen writes the first lesson into it. Each letter stays luminous briefly before it settles into ordinary ink.

*imagined · object · once*<br>
Suggested methods — typography, trails, lighting<br>
Controls — pen speed, ink glow, curl radius

### Tide Chart Teacher

A sandy shore carries a tide chart written in the foam. Each wave rewrites the next instruction across the sand and washes the older lines back into the water.

*imagined · landscape · loop*<br>
Suggested methods — fluids, displacement, color<br>
Controls — tide height, wave count, chart tint

### Book of Folding Pages

A closed book opens itself and its pages fold outward into a small stage. Each page becomes a three-dimensional diagram that the reader can turn before it folds back.

*imagined · object · transition*<br>
Suggested methods — meshes, geometry, lighting<br>
Controls — page count, fold depth, page spread

### Carved Tablet Lessons

A carved stone tablet lights each sign as its instruction is read aloud. Lines of symbols rise from the stone one at a time and sink back when the next line appears.

*designed · object · once*<br>
Suggested methods — lighting, texture, decals<br>
Controls — sign count, rise speed, sink delay

### Teacher's Hands in Paint

A pair of painted hands hovers above a canvas and draws each step in wet color. The paint spreads slowly, and the lines dry into a small diagram the learner can follow.

*observed · body · sustained*<br>
Suggested methods — fluids, color, fields<br>
Controls — paint flow, hand span, dry time

### Mapmaker's Lamp

A brass lamp moves over a paper map and lights each route as the mapmaker explains it. Old ink glows where the lamp lingers, then fades back into the paper grain.

*observed · object · sustained*<br>
Suggested methods — lighting, texture, depth<br>
Controls — lamp speed, ink glow, fade grain

### Lesson Tree Grows

A seedling becomes a guide that grows one branch per lesson. Each branch carries a small diagram among its leaves, and the leaves turn toward the learner as they study.

*imagined · scene · transition*<br>
Suggested methods — growth, lighting, instancing<br>
Controls — branch count, leaf turn, growth rate

### Light Bridge of Notes

Floating notes gather into a bridge of light that links one idea to the next. Once the learner understands the bridge, its arches lift and carry them toward the next subject.

*imagined · abstract · sustained*<br>
Suggested methods — particles, lighting, motion<br>
Controls — note count, arch height, bridge drift

## Step Handoffs

Move the learner from one instruction to the next with transitions that carry focus, context and the next goal.

### Page Turn Handoff

The current instruction turns over like a heavy page and reveals the next one beneath. A soft shadow falls across the new page as it lands flat and the text sharpens.

*designed · screen · transition*<br>
Suggested methods — depth, motion, shadows<br>
Controls — turn angle, shadow length, page speed

### Zoom Pass to Next Panel

The view pulls back from the finished panel and glides toward the next one. The frame edge sharpens as the camera settles, and the new panel fills the screen at full size.

*designed · screen · transition*<br>
Suggested methods — camera, motion, masking<br>
Controls — zoom depth, pan speed, frame edge

### Train Coupling

A train car rolls up to the next and locks into place with a short jolt. Shadows of the cars slide across the platform and join into one long shape.

*observed · object · transition*<br>
Suggested methods — motion, shadows, texture<br>
Controls — car count, coupling jolt, track spacing

### Camera Shutter Step

A camera shutter blinks open and the finished instruction fades into a photograph. The next instruction appears on the film, sharpened by the light passing through the aperture.

*observed · object · once*<br>
Suggested methods — masking, lighting, geometry<br>
Controls — blade count, exposure time, vignette depth

### Relay Baton Handoff

A runner passes a glowing baton to the next runner in a relay. A faint trail links the two runners at the handoff and fades as the second runner pulls away.

*observed · body · reactive*<br>
Suggested methods — trails, motion, lighting<br>
Controls — baton glow, hand gap, trail length

### Stairs That Rebuild

The stairs under the learner rebuild into a new flight as each step is completed. Old risers sink into the floor and fresh ones rise ahead, forming a path toward the next lesson.

*imagined · scene · transition*<br>
Suggested methods — geometry, growth, depth<br>
Controls — riser height, rebuild speed, path curve

### Paper Bird Courier

A paper bird folds out of the last instruction and flies to the next panel carrying its message. Where it passes, the air leaves a thin fold line that stays until the bird lands.

*imagined · landscape · reactive*<br>
Suggested methods — displacement, trails, ribbons<br>
Controls — wing span, flight curve, fold trace

### Tunnel of Turning Pages

A long tunnel of turning pages carries the learner from one lesson to the next. Each page lights briefly as it passes, and the last page opens onto a new room.

*imagined · abstract · transition*<br>
Suggested methods — depth, lighting, instancing<br>
Controls — page count, tunnel curve, light pulse
