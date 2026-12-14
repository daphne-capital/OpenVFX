[All domains](../README.md) · [Source data](../domains/moba.json) · [Contribution guide](../../CONTRIBUTING.md)

# MOBA and Arena Games

Lane battles, towers, fog and streaks turn team strategy into readable spectacle, from skill aims to a fallen base.

64 concept briefs. Each suggests a visual event, rendering methods and adjustable controls.

- [Skillshot Lanes](#skillshot-lanes)
- [Tower Gaze](#tower-gaze)
- [Minion Tides](#minion-tides)
- [Veil and Reveal](#veil-and-reveal)
- [Ultimate Windups](#ultimate-windups)
- [Recall and Ascent](#recall-and-ascent)
- [Nexus Fall](#nexus-fall)
- [Streaks and Spoils](#streaks-and-spoils)

## Skillshot Lanes

Aim indicators that show where a projectile will travel, how wide it is and when it lands.

### Line Shot Trail

A thin glowing rule stretches from the caster toward the cursor and stops at the first hero it crosses. When the bolt fires, the rule dims and a bright comet races down that exact path.

*designed · scene · once*<br>
Suggested methods — trails, lighting, geometry<br>
Controls — line length, lane width, release speed

### Cone Breath Preview

A wedge of pale light fans out from a hero's hands and grows until it reaches full range. When the spell fires, the wedge folds inward and vanishes in a single warm flick.

*designed · body · transition*<br>
Suggested methods — volumes, fields, animation<br>
Controls — cone angle, reach distance, fade time

### Ring Drop Marker

A dashed ring hangs on the ground ahead of a targeted spell. The ring tightens slowly, and when it reaches the center a column of light drops from the sky.

*designed · landscape · sustained*<br>
Suggested methods — decals, lighting, animation<br>
Controls — ring radius, pulse rate, landing delay

### Bent Hook Arc

A glowing arc rises over the lane and bends toward a hero who has just changed direction. Each time the target turns, the preview curve reshapes itself in midair, pointing where the hook will land.

*imagined · scene · reactive*<br>
Suggested methods — ribbons, geometry, motion<br>
Controls — arc height, curve bias, land spread

### Ghost Lane Echo

Each aim line leaves translucent copies of itself behind, one for every hero who crossed the lane recently. The copies fade in sequence, like footprints in cooling sand, until the lane is clear again.

*imagined · scene · loop*<br>
Suggested methods — shadows, refraction, trails<br>
Controls — echo count, echo delay, ghost tint

### Reflected Bolt Path

A skillshot bounces off a crystal wall and the indicator splits into a fan of new paths. Each bounce draws its own line, and the final segment flares when it is about to hit a hidden target.

*designed · scene · reactive*<br>
Suggested methods — reflection, lighting, trails<br>
Controls — bounce count, wall angle, return speed

### Wide Wave Shadow

A broad ground shadow rolls forward ahead of a spell wave and dims the grass as it passes. Behind the shadow, the blades spring back up in a clean, widening band.

*designed · landscape · once*<br>
Suggested methods — shadows, displacement, fields<br>
Controls — wave width, ground dip, crest height

### Tracer Beads

A tracer round leaves a string of glowing beads that thins as the round slows down. The last bead flares for a moment at the end of the arc before the line goes dark.

*observed · object · once*<br>
Suggested methods — trails, lighting, motion<br>
Controls — tracer spacing, glow length, fade rate

## Tower Gaze

Beams and warning marks that show which hero a defensive structure has chosen to attack.

### Tower Gaze Beam

A pale beam rises from a stone tower and settles on the nearest hero in its lane. The beam pulses faster while the target stays inside, then steadies into a fixed column of light.

*designed · landscape · sustained*<br>
Suggested methods — volumes, lighting, fields<br>
Controls — beam width, pulse rate, lock strength

### Aggro Swap Flicker

When a tower switches targets, its beam sweeps across the ground in a bright arc toward the new hero. The old beam snaps off in a short flicker, and the arc lands on its new target with a soft ring.

*designed · scene · reactive*<br>
Suggested methods — lighting, motion, trails<br>
Controls — swap speed, beam tint, flicker count

### Warning Sweep Ring

A slow ring of light sweeps across the ground around a tower to show its attack range. Heroes who step into the ring see the lines grow sharper, and the ring thickens when it touches them.

*designed · landscape · loop*<br>
Suggested methods — decals, animation, lighting<br>
Controls — sweep speed, ring radius, warn color

### Stone Crown Ignition

A dormant tower crown lights up one spike at a time from the base to the tip. When every spike burns, the tower releases its first shot in a sharp, single burst of light.

*designed · object · once*<br>
Suggested methods — geometry, lighting, particles<br>
Controls — crown spikes, glow rate, ignition time

### Beam Refraction Prism

A tower beam strikes a crystal and splits into several weaker lines that each lock onto a separate target. The crystal hums with a visible tremor while every line stays on its chosen hero.

*imagined · object · sustained*<br>
Suggested methods — refraction, lighting, geometry<br>
Controls — prism facets, split count, bend angle

### Lantern Watch Column

A fire at the top of a watchtower throws a wavering column of light down the path. Moths drift into the column and orbit whatever stands inside it.

*observed · object · sustained*<br>
Suggested methods — volumes, lighting, noise<br>
Controls — flame height, flicker rate, column width

### Sky Lens Gaze

A great eye of pale glass hangs above the base and turns slowly toward whichever hero it has chosen. Its gaze forms a thin ray that reaches down through the clouds and rests on a single marked figure.

*imagined · landscape · sustained*<br>
Suggested methods — lighting, depth, refraction<br>
Controls — lens height, iris speed, focus spread

### Guard Tooth Sparks

Each hit on a tower's stone teeth throws a small burst of sparks that falls back in a curve. A heavy strike cracks the tooth in a thin glowing line before the sparks die out.

*designed · object · reactive*<br>
Suggested methods — particles, lighting, animation<br>
Controls — spark count, tooth height, hit flash

## Minion Tides

Lane crowds that march, clash and fall in waves, and the lane itself reacts to each advance.

### Lane March Column

A line of small figures carrying banners marches down the lane in a steady rhythm. Their paths leave faint dust trails, and the front of the column shimmers slightly as it reaches the next turn.

*designed · landscape · loop*<br>
Suggested methods — instancing, animation, trails<br>
Controls — column length, step rate, banner size

### Wave Spawn Gate

A glowing gate in the base wall opens and releases a ring of pale motes. The motes condense into a wave of creatures that marches out in a single tight pack.

*designed · scene · once*<br>
Suggested methods — geometry, lighting, particles<br>
Controls — gate glow, burst count, spawn delay

### Clash Front Line

Two opposing waves meet in the middle of the lane and push against each other along a shimmering line. Sparks fly up from the contact, and the line sways toward whichever side has more bodies.

*designed · scene · reactive*<br>
Suggested methods — particles, distortion, lighting<br>
Controls — clash width, spark density, push speed

### Crowd Tide Wash

A moving crowd flows over a broad field like a tide across wet sand. Where bodies pack tightly, the surface of the crowd bulges and sinks as small clusters break free and drift.

*observed · landscape · sustained*<br>
Suggested methods — fluids, noise, motion<br>
Controls — tide speed, crowd density, foam edge

### Creep Fall Burst

A fallen minion bursts apart into a cloud of light shards that scatter across the grass. The shards hover for a moment, then fall back into the ground and vanish one by one.

*designed · object · once*<br>
Suggested methods — particles, fracture, animation<br>
Controls — burst count, shard size, fade time

### Gold Coin Scatter

When a minion falls, small gold coins leap out of its remains and bounce across the lane. They spin in the light as they land and then slide toward the nearest hero who claims them.

*designed · object · once*<br>
Suggested methods — particles, motion, lighting<br>
Controls — coin count, scatter arc, glint rate

### Ghost Lantern Caravan

A caravan of drifting lanterns travels a path that only exists while the wave is passing. Each lantern leaves a bright trail behind, and the trails fade as soon as the caravan turns a corner.

*imagined · landscape · loop*<br>
Suggested methods — lighting, trails, depth<br>
Controls — lantern count, drift speed, trail length

### Living Shield Wall

Minions link arms into a living wall that rises from the lane and slides forward in one piece. Each figure joins a shimmering seam, and the wall sinks back into separate bodies when the push is over.

*imagined · scene · transition*<br>
Suggested methods — instancing, fields, geometry<br>
Controls — wall height, link strength, seam glow

## Veil and Reveal

Fog and shadow that lift in patches as vision spreads, then close again once a hero moves on.

### Fog Lift Patch

A patch of thick fog peels back in a soft circle as a hero moves into the area. The clear ground spreads outward and then closes behind the hero, returning the fog in a slow curl.

*designed · landscape · transition*<br>
Suggested methods — fields, masking, noise<br>
Controls — patch radius, lift speed, edge softness

### Ward Light Reveal

A placed ward gives off a warm light that pushes the fog back in a widening ring. Hidden figures and bushes appear one after another inside the ring as its edge passes over them.

*designed · scene · once*<br>
Suggested methods — lighting, shadows, depth<br>
Controls — ward radius, glow rate, reveal speed

### Bush Silhouette Drop

A thick bush hides a figure, and its leaves turn translucent when a hero walks past. The figure's outline appears in dark silhouette for an instant, then the leaves close back over it.

*observed · object · reactive*<br>
Suggested methods — shadows, masking, depth<br>
Controls — leaf density, shadow fade, silhouette edge

### Mist Fold Edge

Low mist rolls along a river valley and folds over itself at the boundary of a cleared zone. The fold moves slowly, and the cleared ground beyond it stays sharp and bright.

*observed · landscape · sustained*<br>
Suggested methods — noise, fluids, motion<br>
Controls — mist depth, drift speed, fold count

### Vision Cone Sweep

A bright cone of sight rotates around a hero and cuts a clean edge through the dark fog. The cone's rim shimmers as it passes, and the darkness behind it dims slowly.

*designed · scene · loop*<br>
Suggested methods — lighting, masking, motion<br>
Controls — cone width, sweep rate, reveal tint

### Cloud Lantern Lag

A fog veil remembers where a hero was a moment ago and shows a faint double of their outline. The ghost lags behind the real figure, then vanishes as the memory of that spot fades.

*imagined · body · transition*<br>
Suggested methods — depth, fields, distortion<br>
Controls — lag time, hum rate, ghost offset

### Map Fog Ledger

A scrolling ledger of fog patches floats above the battlefield, marking each area as seen, unseen or remembered. Rows slide over as the view changes, and remembered areas gradually tint from white to grey.

*imagined · abstract · sustained*<br>
Suggested methods — data, typography, color<br>
Controls — ledger height, row count, fade rate

### Dark Pool Hush

A dark pool of brush lies in the middle of the lane and absorbs the light around it. Leaves nearby rustle softly, and when a hero steps in, the pool goes quiet and their color drains away.

*designed · landscape · sustained*<br>
Suggested methods — shadows, fields, noise<br>
Controls — pool radius, hush depth, rustle rate

## Ultimate Windups

Long, readable wind-ups before a hero's ultimate, built so that opponents have time to see the threat coming.

### Ultimate Charge Ring

A hero's ultimate begins with rings of light that tighten around their body. The rings climb upward in stages, and the brightest ring stops at the crown of their head before release.

*designed · body · transition*<br>
Suggested methods — particles, lighting, geometry<br>
Controls — ring count, charge time, core glow

### Sky Mark Rain

Before the ultimate lands, a field of glowing marks appears on the ground across the lane. Each mark brightens slowly, and the whole field flashes at once as the spell strikes.

*designed · landscape · once*<br>
Suggested methods — decals, lighting, particles<br>
Controls — mark count, drop height, impact delay

### Interrupt Crack

If an enemy interrupts the ultimate, the charge cracks like thin glass around the hero. The rings shatter outward in bright shards, and the hero drops to one knee in a dim pulse.

*designed · body · reactive*<br>
Suggested methods — fracture, lighting, trails<br>
Controls — crack count, break speed, shard glow

### Ultimate Sigil Bloom

A sigil opens on the ground beneath the caster, unfolding petal by petal around a bright center. The sigil closes with a short snap, and the hero is lifted off the ground into the release.

*designed · scene · once*<br>
Suggested methods — geometry, decals, lighting<br>
Controls — sigil size, bloom time, petal count

### Charge Breath Column

A slow column of heated air wraps around the caster and carries pale sparks upward while the ultimate builds. The column bends toward the caster as their power rises, until it bursts into a shower of soft light.

*imagined · body · sustained*<br>
Suggested methods — volumes, distortion, lighting<br>
Controls — column height, breath rate, heat shimmer

### Echo Cast Stencil

A translucent copy of the hero's silhouette repeats behind them, each copy one beat later than the last. The copies drift along the ground toward the target point, showing where the ultimate will land.

*imagined · scene · loop*<br>
Suggested methods — shadows, animation, motion<br>
Controls — echo delay, stencil count, drift speed

### Star Chart Fall

A scatter of new stars appears in the sky above the battlefield and begins to fall in a slow spiral. Each star leaves a bright thread across the dark, and the threads converge on one point in a blinding flash.

*imagined · cosmic · once*<br>
Suggested methods — lighting, particles, trails<br>
Controls — star count, fall arc, strike delay

### Hero Lift Sigil

A hero rises slowly off the ground as a pale sigil spins in the air around them. The sigil brightens in steps until the hero holds still at full height and the glow pulls inward.

*designed · body · transition*<br>
Suggested methods — volumes, animation, lighting<br>
Controls — lift height, hum pitch, glow depth

## Recall and Ascent

Slow channels and sudden power gains, from a hero returning home to a level rising in the middle of a fight.

### Recall Beam Ascend

A channeling hero is wrapped in a soft column of light that rises from the ground to the sky. The column brightens slowly, and dust is pulled upward in its center as the channel nears completion.

*designed · body · sustained*<br>
Suggested methods — lighting, volumes, particles<br>
Controls — beam height, hum rate, climb speed

### Recall Ring Lift

A ring of pale light opens beneath the hero and lifts them off the ground. The ring shrinks as they rise, then vanishes in a faint shimmer as the hero is taken away.

*designed · body · transition*<br>
Suggested methods — geometry, motion, depth<br>
Controls — ring size, lift height, fade rate

### Recall Interrupt Fizzle

When the channel is cancelled by damage, the glowing column flickers and breaks into loose sparks. The ring stops turning, then collapses to a small bright dot that slowly drains away.

*designed · body · reactive*<br>
Suggested methods — particles, distortion, lighting<br>
Controls — fizzle count, ring tremor, spark loss

### Portal Home Thread

A thin silver thread unspools from the hero and reaches toward a distant gate in the base. The thread pulls tight, and a wide gate opens at the far end with a soft rippling of light.

*imagined · scene · once*<br>
Suggested methods — trails, depth, reflection<br>
Controls — thread length, gate width, settle time

### Level Burst Ripple

A sudden ring of golden light expands from the hero's feet after a level gain. Sparks fly up from the ring and settle over the body, then the ripple passes outward across the grass and fades.

*designed · body · once*<br>
Suggested methods — particles, lighting, geometry<br>
Controls — burst count, ripple width, flash time

### Rank Sigil Stamp

A bold level number appears above the hero's head and spins into place with a bright flash. It holds for a moment, shrinking as it settles, then fades into a small glowing badge.

*designed · screen · once*<br>
Suggested methods — typography, animation, lighting<br>
Controls — stamp size, hold time, fade speed

### Stat Bloom Petals

Small glowing petals open from the hero's chest as their new strength takes hold. Each petal carries a different hue, and the petals drift outward and dissolve into the air around them.

*imagined · body · once*<br>
Suggested methods — geometry, color, particles<br>
Controls — petal count, bloom speed, fade time

### Ancient Ember Surge

Rising embers gather at the base of the hero's weapon and form a thin heat band that climbs over their body. The band crests and falls back, leaving the hero glowing faintly along the outline for a few seconds.

*imagined · scene · sustained*<br>
Suggested methods — fields, volumes, noise<br>
Controls — surge height, ember rate, heat band

## Nexus Fall

The base core breaking apart in stages, from the first crack to the final collapse and the scatter of its light.

### Core Crack Spread

A crack of light runs across the great crystal at the center of the base. Each new fracture branches off the last, and the glow inside the crystal dims as the lines spread.

*designed · object · once*<br>
Suggested methods — fracture, lighting, trails<br>
Controls — crack count, spread speed, glow depth

### Nexus Shield Collapse

A translucent shield over the core ripples once and then folds inward. The shield drops in a single shudder, and its edges break into floating fragments.

*designed · object · transition*<br>
Suggested methods — distortion, fields, fracture<br>
Controls — shield ripple, drop time, shard count

### Pillar Topple Chain

Stone pillars around the core fall one after another in a chain, each crashing into the next. Dust rolls across the base floor as the last pillar strikes the ground.

*designed · scene · once*<br>
Suggested methods — displacement, fracture, motion<br>
Controls — pillar count, fall delay, dust height

### Core Implosion Pull

Motes of light are drawn inward from the whole base into the failing core. The core sucks in the light for a moment, then bursts outward in a ring of white shards.

*imagined · object · once*<br>
Suggested methods — volumes, motion, distortion<br>
Controls — pull radius, collapse time, inward flash

### Last Light Drain

A slow flood of light pours out of the broken core and spreads across the base floor. The flood pools in the cracks and drains away in a long, dimming glow.

*imagined · scene · sustained*<br>
Suggested methods — fluids, lighting, depth<br>
Controls — drain rate, pool width, ember fade

### Collapse Shockwave

A wide shockwave rolls outward from the falling base and lifts the grass in a ring. The wave carries pale dust across the lane until it dies out at the edge of the map.

*designed · landscape · once*<br>
Suggested methods — displacement, noise, lighting<br>
Controls — wave radius, ground lift, wave speed

### Ruined Core Smoke

After a stone core collapses, thick smoke rises from the rubble and bends in the wind. Embers glow in the dark under the grey column until they die out at dawn.

*observed · landscape · sustained*<br>
Suggested methods — volumes, noise, lighting<br>
Controls — smoke height, column count, ember glow

### Fragment Starfall

Fragments of the core rise into the sky and turn into a slow rain of tiny stars. Each star falls on its own arc across the map, and the sky stays bright for a while after the last one lands.

*imagined · cosmic · once*<br>
Suggested methods — particles, trails, depth<br>
Controls — shard count, fall arc, scatter span

## Streaks and Spoils

Kill streak announcements and jungle objective rewards, shown as bursts of color that raise the stakes for everyone on the map.

### Streak Banner Unfurl

A bold streak banner unrolls across the top of the screen with a snap of light. The letters scroll into place one at a time, then the banner fades out after a brief hold.

*designed · screen · once*<br>
Suggested methods — typography, animation, motion<br>
Controls — banner width, unfurl speed, hold time

### Streak Flame Crown

A hero who keeps winning gains a crown of small flames above their head. Each new kill adds a flame to the ring, and the flames sway together as they circle.

*designed · body · loop*<br>
Suggested methods — particles, lighting, animation<br>
Controls — flame count, crown height, flicker rate

### Streak Shock Ring

A bright ring blasts outward from a hero after a long streak ends. The ring knocks the grass flat in a wide arc and fades quickly, leaving the lane lit for a moment.

*designed · landscape · once*<br>
Suggested methods — displacement, lighting, geometry<br>
Controls — ring radius, flash time, ring thickness

### Crowned Echo Trail

A champion leaves a trail of faint copies of their own light as they run. Each copy stays in place for a beat, and the copies pile up into a glowing lane of previous positions.

*imagined · scene · loop*<br>
Suggested methods — trails, depth, reflection<br>
Controls — echo count, trail glow, echo spacing

### Jungle Totem Wake

A carved totem in the jungle lights up when its objective falls. A wide ring of green sparks spreads across the undergrowth and sinks into the roots of nearby plants.

*designed · landscape · once*<br>
Suggested methods — particles, lighting, fields<br>
Controls — totem glow, wake radius, ember count

### Spirit Beast Glow

A pale beast made of drifting light lies over the hero's shoulders and pulses in time with their steps. Its limbs lengthen as the buff grows, and the glow fades when the buff ends.

*imagined · body · loop*<br>
Suggested methods — volumes, animation, lighting<br>
Controls — glow height, pulse rate, limb count

### Grove Rune Ring

Glowing runes appear in a circle on the forest floor around a claimed spot. The rune marks brighten one after another and stay lit while a hero stands on the ring.

*designed · landscape · sustained*<br>
Suggested methods — decals, lighting, geometry<br>
Controls — rune count, ring glow, rune spacing

### Sap Vein Surge

Glowing sap rises through the roots of a jungle tree and fans out along the vines. The veins pulse in a bright net that eases the hero's path and dims once the surge is spent.

*imagined · landscape · sustained*<br>
Suggested methods — fluids, growth, lighting<br>
Controls — vein count, surge speed, sap glow
