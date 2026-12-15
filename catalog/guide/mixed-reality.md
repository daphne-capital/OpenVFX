[All domains](../README.md) · [Source data](../domains/mixed-reality.json) · [Contribution guide](../../CONTRIBUTING.md)

# Augmented and Mixed Reality

Virtual objects, street overlays, passthrough, hands, scanned rooms, portals, boundary grids and shared spaces all share one real room or street with the viewer.

64 concept briefs. Each suggests a visual event, rendering methods and adjustable controls.

- [Anchored on Real Tables](#anchored-on-real-tables)
- [Streets and Overlays](#streets-and-overlays)
- [Passthrough Blending](#passthrough-blending)
- [Hands in the Frame](#hands-in-the-frame)
- [Scanned Rooms](#scanned-rooms)
- [Living Room Portals](#living-room-portals)
- [Boundary Grids](#boundary-grids)
- [Shared Holographic Spaces](#shared-holographic-spaces)

## Anchored on Real Tables

Virtual objects stay pinned to a physical tabletop while lights, viewers and the room around them keep changing.

### Pinned Cup Shadow

A hologram teacup stays fixed on the oak table while a window's light slides across it. Its shadow stretches over the grain and slips off the far edge.

*observed · object · sustained*<br>
Suggested methods — shadows, lighting, depth<br>
Controls — light angle, table tilt

### Anchor Slip

A virtual lamp slides a few centimeters off its table leg as tracking drifts. The anchor snaps back with a faint flicker and the base lands in its original ring of dust.

*observed · object · reactive*<br>
Suggested methods — motion, depth, masking<br>
Controls — drift speed, snap width

### Edge Roll

A virtual vase rolls toward the table edge as the viewer reaches for it. Where the wood ends the vase clips cleanly and drops out of view on a soft fade.

*designed · object · once*<br>
Suggested methods — motion, masking, depth<br>
Controls — roll speed, edge fade

### Ghost Placement

A translucent guide marks where a bowl will sit on the tabletop. As the hand nears the spot, the guide hardens into a solid bowl that settles onto the wood.

*designed · object · transition*<br>
Suggested methods — compositing, masking, fields<br>
Controls — ghost opacity, snap radius

### Tide on the Walnut

A virtual sea fills the whole tabletop and rolls over real walnut in long slow swells. Each wave pours off the nearest corner and falls into the air as a bright curtain.

*imagined · landscape · loop*<br>
Suggested methods — fluids, displacement, lighting<br>
Controls — wave height, tide period

### Table That Remembers

The wood replays the last dish placed on it as a pale ghost. Each old plate lingers in the grain and fades in order, oldest first, until only the current one glows.

*imagined · object · sustained*<br>
Suggested methods — trails, time, feedback<br>
Controls — memory length, fade rate

### Inverted Floor

The table turns over slowly until its underside becomes a glass ceiling and the chairs hang upside down. Light from the room pools on the new floor and the whole kitchen swings upright.

*imagined · scene · transition*<br>
Suggested methods — depth, refraction, compositing<br>
Controls — flip speed, horizon line

### Galaxy on the Kitchen Table

A small galaxy turns above a kitchen table, with thousands of dust-sized suns circling a bright lamp. Each one throws a sharp dark spot onto the real wood below it.

*imagined · cosmic · loop*<br>
Suggested methods — instancing, lighting, depth<br>
Controls — star count, orbit speed

## Streets and Overlays

Overlays read the street as a living map, from crosswalk paint and shop signs to traffic that passes through the frame.

### Crosswalk Ladder

A green overlay lights each white stripe of a crosswalk as the signal changes. The bars rise one by one from the curb while a pedestrian steps through the gaps.

*observed · scene · reactive*<br>
Suggested methods — geometry, lighting<br>
Controls — stripe spacing, walk signal

### Lamp Halo Pulse

A street lamp gains a soft halo in the headset feed that pulses with the buzz of its real bulb. The halo drags a faint tail behind it when a bus passes beneath.

*observed · scene · loop*<br>
Suggested methods — lighting, noise<br>
Controls — flicker rate, halo radius

### Shopfront Price Tags

Price tags float above shop windows and reshape their boxes to fit the lettering. As the viewer turns away, each tag folds flat against the glass and slides under the sill.

*designed · scene · reactive*<br>
Suggested methods — typography, compositing, depth<br>
Controls — sign height, label fade

### Route Ribbon Lift

A glowing route ribbon runs along the street and lifts into the air as the walker turns a corner. It hangs above the rooftops like a bright thread, then drops back to the curb.

*designed · landscape · transition*<br>
Suggested methods — ribbons, depth, trails<br>
Controls — ribbon width, route length

### Crowd Flow Arrows

Arrows drawn over a busy sidewalk show where each pedestrian is heading, based on recent steps. The arrows bend around a parked bicycle and merge into one stream past the lamp post.

*inferred · scene · sustained*<br>
Suggested methods — particles, trails, motion<br>
Controls — arrow density, flow speed

### Wet Asphalt Double

Wet asphalt mirrors the overlay signs in a shimmering double image. Each passing bus ripples the reflection apart, and the sign text reappears a moment later in the same spot.

*observed · landscape · sustained*<br>
Suggested methods — reflection, distortion, lighting<br>
Controls — puddle spread, ripple speed

### Sky Layer Peel

The overlay sky above the street peels away in translucent layers, revealing the next city's rooftops in the gap. Each layer keeps a faint print of the old skyline as it drifts down over the buildings.

*imagined · landscape · transition*<br>
Suggested methods — compositing, depth, masking<br>
Controls — layer count, peel speed

### Street That Walks Ahead

The street beneath the walker slides forward a few steps ahead of their feet, pulled by a mapped path. Each cobblestone arrives early, pauses for a breath and rolls back into its place.

*imagined · landscape · loop*<br>
Suggested methods — displacement, time, motion<br>
Controls — walk speed, lead distance

## Passthrough Blending

Passthrough blends camera pixels with rendered light so the real room and the virtual layer share one image.

### Edge Feather

A soft feather of camera pixels spreads outward from each virtual object until real wallpaper and rendered light meet. The seam is invisible on plain paint but shows a faint bloom where colors clash.

*designed · screen · sustained*<br>
Suggested methods — masking, compositing, depth<br>
Controls — feather width, fade curve

### Warm Room Match

A virtual lamp takes on the orange cast of the real room as the camera adapts to dim light. Its glow stops at the wall edge, where the cooler paint refuses to take on the same warmth.

*inferred · scene · reactive*<br>
Suggested methods — color, lighting, compositing<br>
Controls — warm shift, match speed

### Sensor Grain Shadow

A virtual bottle casts a shadow onto a real sofa, and camera sensor grain fills the dark edge with dithered dots. The shadow looks heavier in the grain than it does in the clean rendered layer.

*observed · object · sustained*<br>
Suggested methods — noise, shadows, lighting<br>
Controls — grain amount, shadow softness

### Window Bleed Halo

Bright light from a real window spills into the virtual screen as a warm halo. The halo swells and fades with each cloud that crosses the sun.

*observed · scene · loop*<br>
Suggested methods — lighting, refraction, texture<br>
Controls — bleed width, pulse rate

### Mirror That Lies

A virtual mirror shows the room behind the viewer, but its reflection is wrong. The image flips once, then slides into the correct place with a clean snap.

*designed · object · once*<br>
Suggested methods — reflection, compositing, depth<br>
Controls — mirror tilt, reveal delay

### Dimmed Room Veil

The real room darkens to a soft gray veil as a virtual screen comes forward. The veil lifts from the corners until the furniture reappears in full color behind the text.

*designed · screen · transition*<br>
Suggested methods — lighting, masking, color<br>
Controls — dim level, veil speed

### Color Borrowed From Walls

Every virtual object borrows a hue from the nearest real surface, and each borrowed color drifts back to its source. A blue sofa lends its tone to a pillow that answers with a slow pink ripple.

*imagined · abstract · reactive*<br>
Suggested methods — color, fields, feedback<br>
Controls — hue theft, return speed

### Passthrough Between Two Eyes

The passthrough picture differs slightly for each eye, and where the two images almost match a sharp ghost stripe hangs in the middle. Each stripe pulses as the viewer's pupils wander across it.

*imagined · micro · loop*<br>
Suggested methods — distortion, fields, depth<br>
Controls — eye gap, ripple rate

## Hands in the Frame

Real hands hide virtual things, leave trails of light and return to the same space when they move away.

### Fingertip Cutout

A real fingertip slips in front of a glowing virtual orb and the orb's edge disappears behind the skin. A moment later the outline catches up and the orb wraps neatly around the knuckle.

*observed · body · reactive*<br>
Suggested methods — masking, depth, compositing<br>
Controls — cutout edge, occlusion delay

### Palm Wake

A waving palm pushes faint light out of the gaps between its fingers in a repeating fan. Each wave leaves a short arc of sparks that fades before the next one forms.

*observed · body · loop*<br>
Suggested methods — trails, fields, lighting<br>
Controls — trail length, palm glow

### Knuckle Gap

The space between two knuckles reveals a thin wedge of virtual wall behind the hand. Where the fingers close, the wall shrinks to a sliver and then vanishes altogether.

*observed · body · sustained*<br>
Suggested methods — masking, geometry, shadows<br>
Controls — gap width, contour depth

### Pinch Lens

A pinch of thumb and finger creates a small lens that bends the floating menu beneath it. The text inside the lens enlarges as the pinch tightens and springs back when it lets go.

*designed · body · reactive*<br>
Suggested methods — distortion, masking, depth<br>
Controls — pinch radius, lens strength

### Clay Under Palms

A real hand shapes a pale virtual clay that follows every crease and nail. When the hand opens, the clay keeps the impression of each finger for a moment before it sags.

*designed · body · once*<br>
Suggested methods — meshes, volumes, masking<br>
Controls — hand scale, clay thickness

### Hand Without Edges

Where the tracker loses a hand, the occlusion boundary dissolves into soft grain. The grain takes the shape of the fingers from the last clear frame, then slowly fades.

*inferred · body · sustained*<br>
Suggested methods — fields, masking, noise<br>
Controls — edge blur, confidence band

### Ten-Fold Grip

Each finger throws out a thin strand of cold light that wraps the held virtual rope. A tighter grip twists the strands into a braid that threads back through the palm and lights it from within.

*imagined · body · reactive*<br>
Suggested methods — ribbons, geometry, feedback<br>
Controls — strand count, grip strength

### Palm Stack

A single hand is shown as a stack of thin translucent palms, each one slightly further back than the last. Every palm shows a different moment of the same gesture, and the stack breathes open and closed.

*imagined · micro · loop*<br>
Suggested methods — instancing, depth, texture<br>
Controls — layer count, stack spacing

## Scanned Rooms

Room scans turn walls, furniture and clutter into meshes that show their edges before the viewer looks at them.

### Scan Sweep Lines

A scanner sweep draws a faint wireframe across the room in a single pass. Edges appear first along the ceiling, then drop down the walls as the sweep passes each corner.

*observed · scene · once*<br>
Suggested methods — geometry, lighting, motion<br>
Controls — line density, sweep speed

### Sofa Under Dust

A sofa scan covers its cushions with pale particles wherever the depth data is thin. Dense patches of dust mark the spots the scanner never saw clearly.

*inferred · object · sustained*<br>
Suggested methods — meshes, particles, fields<br>
Controls — dust density, mesh coverage

### Hole in the Wall

A missed corner of wall shows as a dark hole in the room mesh until the scanner returns. When the patch fills in, the new surface arrives as a flat panel that slides into the gap.

*inferred · scene · reactive*<br>
Suggested methods — meshes, masking, geometry<br>
Controls — hole size, patch fill

### Clutter Peel

Clutter peels off the scanned room one layer at a time, leaving bare walls and a floor grid behind. Each object lifts in its own strip and folds into a stack on the sill.

*designed · scene · transition*<br>
Suggested methods — meshes, decals, displacement<br>
Controls — peel depth, peel speed

### Tile Grid Pulse

A grid of tile outlines pulses outward from the scanner's position across the floor. The lines glow brightest where the floor is flat and go dark where a rug breaks the plane.

*observed · scene · loop*<br>
Suggested methods — decals, lighting, geometry<br>
Controls — tile width, pulse period

### Room Inside a Lamp

The whole scanned room shrinks into a glass lamp shade and glows from its inner surface. Furniture hangs inside the glass in miniature, bending the light into faint rings across the ceiling.

*imagined · object · sustained*<br>
Suggested methods — meshes, volumes, refraction<br>
Controls — shade curve, glass depth

### Ceiling Breathing

The scanned ceiling rises and falls slowly, as if the room were breathing with the viewer. Each breath pushes the crown molding outward and then draws it back toward the beams.

*imagined · scene · loop*<br>
Suggested methods — meshes, animation, displacement<br>
Controls — breath rate, ceiling height

### Scan Ladder of Rooms

Scans taken on different days stack into a tall column of rooms, each shifted a little in time. The viewer slides down the column and watches the sofa glide from wall to wall in one slow move.

*imagined · scene · transition*<br>
Suggested methods — meshes, trails, time<br>
Controls — scan spacing, stack count

## Living Room Portals

Portals open through the couch and rug, showing rooms that do not exist or places that are far away.

### Rug Doorway

A rectangle of forest opens across the living room rug and glows along its edge. The doorway holds a sharp outline until a child steps over it and it collapses into a bright seam.

*designed · scene · once*<br>
Suggested methods — masking, depth, compositing<br>
Controls — doorway width, edge glow

### Sea Window in the Wall

A portal in the living room wall shows a rolling sea that spills faint spray onto the real carpet. Each wave rolls under the frame and returns, leaving a damp streak on the plaster.

*imagined · landscape · loop*<br>
Suggested methods — refraction, fluids, depth<br>
Controls — wave height, frame depth

### Sofa Tunnel

A sofa cushion opens into a long tunnel of violet ribbon that bends behind the armrest. Light from the far end draws the nearest threads toward the viewer's knee.

*imagined · body · sustained*<br>
Suggested methods — depth, masking, ribbons<br>
Controls — tunnel length, pull strength

### Kitchen Through the Lamp

A lamp shade becomes a round portal into a second kitchen where the pans hang in a different order. The portal grows from the shade until it covers the wall and the real room fades to its border.

*designed · object · transition*<br>
Suggested methods — compositing, depth, masking<br>
Controls — lamp radius, fade width

### Trapped Sunset

A sunset pours through a portal behind the couch, though the real room is lit only by a ceiling bulb. The orange band slides down the wall each cycle and resets in the dark corner.

*imagined · scene · loop*<br>
Suggested methods — lighting, color, time<br>
Controls — sun speed, sky warmth

### Stair of Pale Light

Steps of pale light climb from the hallway floor toward a portal above the door. Each step appears as a foot approaches and sinks back into the floor once the foot passes.

*designed · scene · reactive*<br>
Suggested methods — depth, geometry, shadows<br>
Controls — stair count, lean angle

### Spill Across the Threshold

A portal's light spills across the wood threshold and pools faintly on the far side. The spill tracks the viewer's position, so stepping closer brightens a path toward the glowing door.

*inferred · scene · reactive*<br>
Suggested methods — fluids, volumes, lighting<br>
Controls — spill height, light leak

### Portal Full of Other Hours

A living room window opens into a stack of earlier hours, each playing a different afternoon. Through the glass the sofa looks new, then old, and every pane shows another season.

*imagined · scene · sustained*<br>
Suggested methods — time, depth, motion<br>
Controls — hour offset, window count

## Boundary Grids

VR boundary grids warn the wearer about walls and furniture with lines that rise, fade and bend with the room.

### Wall Warning Lines

A grid of cyan lines rises from the floor as the viewer nears a real wall. The lines brighten in stripes, ripple sideways and settle into a steady border.

*designed · scene · reactive*<br>
Suggested methods — geometry, lighting, fields<br>
Controls — line spacing, warning distance

### Chair Ring

The boundary grid wraps a dining chair in a thin ring that rises from the floor. The ring dims at the seat and flashes along the back rail as the viewer leans in.

*observed · object · once*<br>
Suggested methods — geometry, fields, lighting<br>
Controls — ring radius, chair height

### Footstep Ripple Grid

Each footstep sends a ring of light across the boundary grid, and the lines bend upward at the point of impact. The ripple travels to the edge and folds into a soft wave that rolls back.

*designed · landscape · loop*<br>
Suggested methods — displacement, fields, lighting<br>
Controls — ripple speed, step height

### Cracked Floor Lines

Boundary lines crack along the floor when the headset loses tracking, forming jagged paths that trace the seams in the wood. The cracks fill with light again as tracking returns.

*observed · landscape · reactive*<br>
Suggested methods — fracture, geometry, lighting<br>
Controls — crack density, fade rate

### Walls That Thin Out

Walls the viewer approaches dissolve into a faint lattice of lines while the furniture behind them stays solid. The lattice slides off the wall and reforms across the open floor.

*designed · scene · transition*<br>
Suggested methods — masking, depth, fields<br>
Controls — wall fade, grid height

### Ceiling Grid Lowers

A ceiling boundary grid is inferred from the room scan and lowers as the viewer ducks under a beam. Each line tilts toward the beam's edge, forming a narrow gap the head passes through.

*inferred · scene · sustained*<br>
Suggested methods — depth, fields, geometry<br>
Controls — ceiling height, grid tilt

### Breathing Floor Grid

The boundary floor grid swells and shrinks like breathing in time with the viewer's heartbeat. Each swell leaves a faint pattern of dots that drifts outward before fading into the carpet.

*imagined · body · loop*<br>
Suggested methods — animation, noise, fields<br>
Controls — breath depth, grid pulse

### Cube of Quiet Air

A grid cube encloses the whole room, and its far corners run into a dark tunnel that grows slowly in each direction. Stars of light fall along the outer edges and roll into the ceiling corners.

*imagined · cosmic · loop*<br>
Suggested methods — geometry, depth, lighting<br>
Controls — cube size, edge glow

## Shared Holographic Spaces

Shared holographic spaces let several viewers see the same objects in the same spot, with each view slightly different.

### Two Headsets One Vase

Two viewers see the same holographic vase, though their copies sit a few centimeters apart. A faint seam between them closes when both viewers move back to the same corner.

*observed · object · sustained*<br>
Suggested methods — depth, reflection<br>
Controls — parallax gap, anchor lag

### Shared Pointer Ribbons

Each collaborator's pointer leaves a colored ribbon through the air above the model. Ribbons from different people braid together at shared points and fade one by one as the pointers move away.

*designed · screen · reactive*<br>
Suggested methods — trails, feedback, sprites<br>
Controls — trail length, fade rate

### Stranger's Shadow

A stranger walks through a shared hologram and casts a shadow on the virtual floor. The shadow lingers after the stranger leaves, then slides off toward the nearest window.

*observed · body · loop*<br>
Suggested methods — shadows, lighting, compositing<br>
Controls — shadow depth, visitor count

### Late Joiner Catch-Up

A new viewer walks into a shared room where the holograms have already moved on. Their copies run in fast-forward until they match the current state, then snap into step with the group.

*designed · scene · transition*<br>
Suggested methods — time, motion, feedback<br>
Controls — catch up speed, lag window

### Gathered Light

Each person in the room pulls a small blue light toward them, and the lights gather around the table in a bright disc. When someone steps away, their light slides back across the floor like a comet.

*imagined · abstract · loop*<br>
Suggested methods — fields, color, instancing<br>
Controls — light count, gather radius

### Shared Dream Map

A dream map of a whole city floats above the group, so each viewer sees a different street in the same small spot. The streets shift in color as each gaze crosses them, then settle into one shared plan.

*imagined · planetary · sustained*<br>
Suggested methods — fields, color, depth<br>
Controls — map scale, dream depth

### Sound Between Hands

Two hands held near each other shape a faint ribbon of sound that becomes visible as it passes between them. The ribbon breaks into grains that sing in pitch and fall into the room like dust.

*imagined · micro · reactive*<br>
Suggested methods — audio, ribbons, particles<br>
Controls — pitch spread, grain size

### Many Rooms Overlapping

Dozens of real and remote rooms overlap in one shared hologram, each drawn at a slightly different scale. The floor of one room becomes the ceiling of the next, forming a stack that turns slowly around the group.

*imagined · landscape · loop*<br>
Suggested methods — depth, instancing, compositing<br>
Controls — room count, overlap depth
