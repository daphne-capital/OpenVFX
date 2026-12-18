# Hero effects

A hero effect is one players see often. It must say what happened, where it happened and how much it mattered, even the hundredth time. Use the same standard to make a candidate and to choose between two of them. The [gate](AUTHORING.md) checks whether the effect works. It cannot tell whether the picture makes the right promise.

## Read at a glance

Look at the busiest frame at play size, then at half that size. Cover the fine detail. A hit should still point to the contact, a projectile should have a front, and an aura should leave room for the player inside it. If all three become bright circles, change the silhouettes before adding particles.

Squint or take the colour away. Arrange a small, bright focus, a larger middle value that explains its shape and quiet gaps that separate it from the scene. Keep one focal point. On a pale floor it may take a dark edge rather than more light to hold that point.

## Timing beats

Anticipation shows where to look. A flash marks the instant of change. The body carries the action, then breaks up or thins as it dissipates. Let a smaller movement finish after the body goes. Try these starting times, not fixed limits. Times overlap; a frame here is about 17 ms at 60 frames a second.

| Action | Anticipation | Flash | Main body | Dissipation | Last motion |
| --- | --- | --- | --- | --- | --- |
| Hit | None on contact; let the swing warn first | 1 frame on contact | Wedge opens in 40–90 ms | Splits over 80–150 ms | A chip falls for another 60–120 ms |
| Explosion | 60–150 ms of compression if the game gives warning | 1–2 frames at ignition | Mass expands for 150–300 ms | Lobes roll apart over 300–600 ms | Cinders drift for another 0.3–1 s |
| Looped aura | Gather over 100–250 ms | Optional 1 frame on entry, never each lap | Breathe over 1.2–2.5 s per cycle | Unwind for 150–350 ms on stop | A few motes rise for another 100–250 ms |
| Projectile | Charge for 50–150 ms before launch if available | 1 frame at launch | Hold a clear head through flight, often 0.2–1 s | Tail shortens over 60–150 ms | Flecks coast for another 50–120 ms |

Do not delay a confirmed hit to fit in a wind-up. A loop must cross its seam without a hitch. Let a projectile's arrival belong to the impact, not to a second competing burst.

## Layers with a job

The **core** pins down the event. The **body** gives it weight and direction. **Sparks or debris** show speed and force. **Smoke or residue** tells us what was left behind. **Ground contact** places the action in space. **Light** ties it to nearby surfaces. A **screen response** can sell exceptional force when the host allows it. These are choices, not a shopping list. Name each layer and switch it off. If nothing useful disappears, leave it off.

The library has a tool for each job ([AUTHORING](AUTHORING.md#layers)). Draw the body and the residue with a [matter shape](AUTHORING.md#matter-shapes) (fireball, billow, flame, splash, scorch) rather than stacked flat rings. Use a [field](AUTHORING.md#fields-many-particles) when the number of particles is the look, [velocity stretch](AUTHORING.md#velocity-stretch) for fast sparks, a [mesh](AUTHORING.md#ground-meshes) for debris and ground that must look solid, and one short [lens shape](AUTHORING.md#lens-shapes) for the screen response of a heavy moment. Every one of them falls back by itself on a simpler host.

## Colour

Carry heat from a small, pale core through a stronger body to a cooler, quieter rim. Reverse the contrast for a dark effect but keep the order of attention. Use at most three distinct hues; vary value and saturation within them. Restyle the whole effect, including debris and light. Try a single colour, a contrasting pair and a flat theme. The beat and silhouette must survive all three.

## Scale and motion

Give the eye at least two scales of detail: broad torn shapes and a few fine slivers, for example. Group small marks, leave gaps and vary their size, launch angle, speed and lifetime. A heavy piece should not stop when a fleck stops. Avoid perfect symmetry and evenly spaced spokes. Even when a precise circle marks a game boundary, its surface and wake can move unevenly without shifting the boundary.

## Restraint and flash safety

Leave out the third ring, the permanent glow or the cloud that hides the next attack. Save shake and full-screen treatments for events that warrant them. Prefer a local change of shape to a large jump in brightness. Keep any flash to one or two frames; avoid repeated high-contrast or saturated red flashes. A short flash is not safe just because it is short: check rapid repeats and overlapping plays. In reduced motion, remove the flash and shake and keep a clear contact cue.

## Judge's checklist

Compare the same rows and times. Answer yes or no for each side. If the pictures cannot show something, flag it for a playback check rather than claiming it passed.

- Can I name the action and locate its focus at small size on light and dark backgrounds?
- Does the strongest beat land when the game needs it?
- Do the large shapes lead and the small movements finish, without a mechanical pattern?
- Can I tell what each visible layer contributes?
- Does the action survive a change of palette and drawing style?
- Is the next play readable, including with reduced motion?

Prefer the clearer game signal over the busier picture. Point to the frame or layer that decided the comparison.
