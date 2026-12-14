[All domains](../README.md) · [Source data](../domains/security-ui.json) · [Contribution guide](../../CONTRIBUTING.md)

# Logins, Passwords and Verification

Visual moments of signing in, proving who you are and being turned away, from honest meters and scans to imagined rituals of trust.

64 concept briefs. Each suggests a visual event, rendering methods and adjustable controls.

- [Password Strength Meters](#password-strength-meters)
- [Face and Fingerprint Scans](#face-and-fingerprint-scans)
- [Two-Factor Code Entry](#two-factor-code-entry)
- [Locks and Unlocks](#locks-and-unlocks)
- [Verified Badges](#verified-badges)
- [Access Denied States](#access-denied-states)
- [Imagined Authentication Rituals](#imagined-authentication-rituals)
- [Session Timeouts and Expiry](#session-timeouts-and-expiry)

## Password Strength Meters

Show how a typed password gains or loses strength as characters, length and patterns change under the cursor.

### Bar Fill Ramp

Each keystroke pushes a segmented bar forward, and its color slides from red through amber to green as each new character lands.

*designed · screen · reactive*<br>
Suggested methods — motion, color, geometry<br>
Controls — fill speed, segment count, ease curve

### Crack Lines Spread

A short password shows hairline cracks spreading through a glassy panel with every common word typed. Strong characters seal the cracks with a bright solder line.

*designed · screen · reactive*<br>
Suggested methods — fracture, trails, color<br>
Controls — crack density, spread speed, fade time

### Scrambled Letter Pool

Letters from the password drift into a rough pile and reshuffle when a dictionary word is found. They settle into a fixed line when the password stops matching any known pattern.

*designed · screen · transition*<br>
Suggested methods — typography, motion, particles<br>
Controls — letter count, shuffle speed, settle delay

### Entropy Spark Trail

Sparks rise from the input field at a rate tied to how unpredictable the typed characters look. A dense burst of bright sparks marks a long mixed passphrase, while a short repeat leaves only a dull trickle.

*inferred · screen · sustained*<br>
Suggested methods — particles, trails, lighting<br>
Controls — spark rate, trail length, glow radius

### Meter Needle Sweep

A brass gauge needle swings from empty to full when a passphrase is accepted, overshoots slightly and bounces twice before resting on the top mark.

*observed · object · once*<br>
Suggested methods — motion, lighting, geometry<br>
Controls — needle travel, dial arc, bounce count

### Rule Checklist Ticks

Each rule in a checklist is a row that stays gray until the typed password meets it. A matching row ticks in with a small pop while an unmet row gives a short sideways shake.

*designed · screen · reactive*<br>
Suggested methods — motion, color, typography<br>
Controls — tick delay, check size, fail shake

### Hollow Strength Pillars

Each character becomes a stone pillar rising from a dark floor. Long passwords build a colonnade that hums with a low pulse, and a repeated letter collapses into a single broken column.

*imagined · scene · loop*<br>
Suggested methods — geometry, lighting, depth<br>
Controls — pillar height, sway rate, pillar count

### Glass Tube Gauge

A narrow glass tube fills with colored liquid as the password grows longer. The tint climbs from pale straw to deep green, and the liquid stops rising where the password stops gaining strength.

*designed · object · sustained*<br>
Suggested methods — fluids, lighting, color<br>
Controls — fill height, tube width, tint shift

## Face and Fingerprint Scans

Animate the moment a sensor reads a face or fingertip, shows progress and either accepts or rejects the reading.

### Fingerprint Ridge Sweep

A thin bright line travels down a dark fingerprint pad and fills the whorl ridges one band at a time. The ridges turn solid teal when the scan completes and the whole pad pulses once.

*observed · object · once*<br>
Suggested methods — lighting, masking, motion<br>
Controls — sweep speed, ridge spacing, glow width

### Face Mesh Grid

A translucent grid of points drapes over a face outline and tightens as the reading locks on. Points that fail to lock flicker at the edge while the rest hold a steady pale glow.

*designed · body · loop*<br>
Suggested methods — geometry, lighting, depth<br>
Controls — grid density, scan speed, mesh jitter

### Scanline Read Pass

A horizontal band of light rolls over a camera preview and reads the face one slice at a time. Each slice it passes leaves a faint afterglow that fades before the band reaches the chin.

*observed · screen · once*<br>
Suggested methods — shadows, lighting, motion<br>
Controls — scan height, band width, fade tail

### Ridge Fingerprint Bloom

Warm light blooms from a resting fingertip and each ridge lights up as the sensor reads it. Where the print is smudged, the light spreads into soft unfocused patches instead of crisp lines.

*inferred · object · sustained*<br>
Suggested methods — particles, fields, color<br>
Controls — bloom radius, pulse rate, ridge brightness

### Iris of Light

A circular lens iris closes around a faint aperture and opens again when the match is confirmed. The ring leaves a soft green halo behind as the sensor frame dissolves.

*designed · object · transition*<br>
Suggested methods — masking, lighting, geometry<br>
Controls — aperture size, ring count, close time

### Reading Fails Twice

A failed fingerprint read makes the pad jitter and flash a dull red twice. The pad then holds still with its ridges dimmed until the user lifts the finger.

*designed · object · reactive*<br>
Suggested methods — distortion, color, noise<br>
Controls — jitter amount, flash count, hold time

### Face Counter Ripple

Each person who enters the frame sends a faint ring across a shared camera view. Rings from several faces travel outward and cross, and each one fades out as its face is matched.

*observed · scene · reactive*<br>
Suggested methods — fields, color, trails<br>
Controls — ring count, ring speed, hold time

### Second Face Mirror

A scan reads a second face from the reflection in a wet puddle beside the user. The two faces trade expressions for a moment until the puddle shows only the water again.

*imagined · body · sustained*<br>
Suggested methods — reflection, refraction, particles<br>
Controls — mirror depth, ghost spacing, return speed

## Two-Factor Code Entry

Show the shape of a one-time code arriving, being typed into boxes, checked and accepted or refused.

### Digit Boxes Fill

Six empty boxes wait under a blinking cursor. Each typed digit drops into the next box with a small snap and the cursor hops to the box after it.

*designed · screen · sustained*<br>
Suggested methods — typography, motion, color<br>
Controls — box count, cursor blink, box gap

### Code Arrives as Dust

A six-digit code drifts down the screen as a scatter of pale dust. The grains gather into the boxes, one column at a time, and lock into place with a soft click.

*imagined · screen · transition*<br>
Suggested methods — particles, motion, fields<br>
Controls — dust count, drift speed, settle time

### Wrong Code Wobble

A rejected code makes the whole row of boxes shake side to side and flash a pale red. The digits clear after a beat and the cursor returns to the first box.

*designed · object · once*<br>
Suggested methods — motion, color, displacement<br>
Controls — wobble amplitude, flash count, clear delay

### Clock Ring Countdown

A thin ring around the code shrinks in steady ticks as the window runs down. In its last few seconds the ring shifts from calm blue to amber and then to red.

*observed · screen · sustained*<br>
Suggested methods — motion, color, geometry<br>
Controls — ring radius, tick count, warn threshold

### Key Tap Ripple

A small round key sinks under a finger and a pale ring spreads outward from its face. Each tap sends one more ring out and the rings fade before they reach the frame's edge.

*designed · object · reactive*<br>
Suggested methods — distortion, color, trails<br>
Controls — ripple count, tap depth, ripple speed

### Code Sent Across Air

A short burst of dots leaves the lock screen and arcs toward a second screen in a pale line. On arrival the dots fold into the code boxes and the line dissolves.

*inferred · screen · transition*<br>
Suggested methods — trails, particles, motion<br>
Controls — dot count, flight arc, landing glow

### Backup Code Stamp

A backup code is stamped onto the screen at a slight angle as if pressed by a rubber seal. Once it lands, the ink spreads into the edges of the letters and the seal lifts away.

*designed · screen · once*<br>
Suggested methods — typography, color, motion<br>
Controls — stamp angle, ink spread, stamp delay

### Sentinel Corridor of Digits

Tiny lights patrol a long corridor, each carrying one digit of the code. When the right digits meet at the far gate, the sentinels line up and the gate opens to a soft chime of light.

*imagined · scene · loop*<br>
Suggested methods — instancing, particles, lighting<br>
Controls — sentinel count, patrol speed, pulse period

## Locks and Unlocks

Animate padlocks, shackles and bolts as they close, open, jam and reveal what was behind them.

### Shackle Snap Shut

A padlock shackle swings down through its body with a sharp snap. A thin sheen of light slides across the steel and then the lock stays still.

*observed · object · once*<br>
Suggested methods — motion, lighting, geometry<br>
Controls — shackle arc, snap speed, shine sweep

### Bolt Slides Home

A door bolt slides across its frame and the slot lights from within. The seam of light narrows to a hairline as the bolt seats fully.

*designed · object · transition*<br>
Suggested methods — geometry, lighting, depth<br>
Controls — bolt length, slot depth, light seam

### Unlock Ring Flow

A padlock icon's shackle lifts and a green ring flows outward from its base. The trail thins out across the frame and the icon settles into an open position.

*designed · screen · transition*<br>
Suggested methods — motion, color, trails<br>
Controls — ring speed, trail length, flow curve

### Jammed Shackle Judder

Pushing a stiff shackle makes it shake in tiny steps that grow with each try. When it finally gives, the body springs open and rattles to a stop.

*observed · object · reactive*<br>
Suggested methods — displacement, motion, noise<br>
Controls — jam force, judder rate, release delay

### Vault Dial Rotation

A dial turns through its notches while inner tumblers glow one by one. A bright sheen drops into the slot as the last tumbler lines up.

*observed · object · sustained*<br>
Suggested methods — geometry, lighting, shadows<br>
Controls — dial speed, notch count, tumbler glow

### Keyhole Light Spill

A keyhole glows from inside a dark door and a thin beam shoots across the floor. The beam widens as the door swings in and the room behind it is revealed.

*observed · scene · once*<br>
Suggested methods — lighting, shadows, volumes<br>
Controls — beam width, key depth, spill length

### Padlock Chain Unlink

A chain of padlock links falls apart one link at a time. Each parting link throws off a few sparks and drops to the surface with a dull ring.

*designed · object · once*<br>
Suggested methods — geometry, motion, particles<br>
Controls — link count, link gap, spark count

### Lock Breathing Open

A closed padlock slowly inflates and deflates like a lung, each breath pushing a warm light deeper into its keyhole. On every fourth breath the shackle lifts a little higher until it floats free.

*imagined · object · loop*<br>
Suggested methods — volumes, animation, lighting<br>
Controls — breath period, breath depth, glow depth

## Verified Badges

Show a check mark or seal earning trust, being checked for authenticity and later losing its standing.

### Check Mark Draw

A green check draws itself stroke by stroke inside a round badge. It bounces once when the stroke closes and holds a steady glow.

*designed · screen · once*<br>
Suggested methods — motion, color, geometry<br>
Controls — stroke speed, stroke width, settle bounce

### Approval Seal Stamp

A wax seal drops onto a document and leaves a crisp imprint. A faint ring of shock lifts the paper for an instant before it settles back flat.

*designed · object · once*<br>
Suggested methods — shadows, texture, motion<br>
Controls — press depth, impact ring, ink spread

### Badge Authenticity Shimmer

A badge holds a foil sheen that shifts as the viewer tilts it. The shimmer breaks into a fine pattern when the badge is held at a flat angle, the way a forged copy would.

*observed · object · loop*<br>
Suggested methods — lighting, refraction, color<br>
Controls — sheen angle, shimmer rate, foil depth

### Trust Ribbon Unfurl

A verified ribbon unrolls beneath a profile name and its tail curls into a neat tab. The ribbon stops at its full length and stays lightly lit.

*designed · screen · transition*<br>
Suggested methods — motion, trails, color<br>
Controls — ribbon length, unfurl speed, tail curl

### Badge Revoked Crack

A verified badge gets a hairline crack when its key is revoked. The crack runs across the seal, its color drains to gray, and the check mark drops away.

*designed · object · reactive*<br>
Suggested methods — fracture, color, fields<br>
Controls — crack count, fade speed, fracture depth

### Trust Score Ring

A ring around an avatar fills to a level that reflects how much checking has passed. The fill slows near the top, as though each last verification costs more than the first.

*inferred · screen · sustained*<br>
Suggested methods — fields, color, geometry<br>
Controls — arc length, ring width, fill curve

### Gold Seal Flicker

A gold seal beside a profile flickers once as each new check passes. Its halo swells and fades just before the seal settles into a steady mark.

*observed · screen · reactive*<br>
Suggested methods — lighting, motion, color<br>
Controls — flicker rate, seal size, halo spread

### Badge Written in Frost

A verified badge is written onto a pane of frost as spreading crystal lines. Each line locks into the pattern, and once the check passes the frost clears to reveal a pale seal underneath.

*imagined · object · transition*<br>
Suggested methods — texture, refraction, particles<br>
Controls — frost spread, crystal size, melt time

## Access Denied States

Show refusals as clear, brief visual moments that stop the user without shaming them.

### Red Door Hold

A closed door glows a flat red and rattles in its frame for a moment. It settles back into its gray state once the lock has refused the attempt.

*designed · screen · once*<br>
Suggested methods — motion, color, shadows<br>
Controls — door shake, hold time, lock flash

### Iron Gate Clang

An iron gate swings shut against a stop bar and its shadow jumps across the gravel. A short flash of light runs along each bar and then the gate stays still.

*observed · scene · once*<br>
Suggested methods — displacement, shadows, lighting<br>
Controls — gate swing, bar count, flash length

### Forbidden Stamp Flash

A large red word appears in the middle of the screen, stamped at speed. It flashes twice, then fades to a dim outline that stays until the user moves on.

*designed · screen · once*<br>
Suggested methods — typography, color, motion<br>
Controls — stamp size, flash count, hold time

### Gentle Refusal Fade

The screen dims to a soft gray and a short, calm message slides up from the bottom edge. The surrounding content softens instead of disappearing, so the user can still see where they were.

*designed · screen · transition*<br>
Suggested methods — color, masking, motion<br>
Controls — fade speed, dim level, message delay

### Blocked Path Lattice

A row of steel bars rises across a path and casts stripes over the ground. A shadow dims the path beyond them for as long as the block holds.

*observed · scene · sustained*<br>
Suggested methods — geometry, lighting, shadows<br>
Controls — bar spacing, bar height, shade depth

### Access Tokens Shredded

An access badge is torn into thin strips that flutter down and land face up. Each strip shows a faded line of its old text before going blank.

*designed · object · once*<br>
Suggested methods — fracture, particles, motion<br>
Controls — strip count, tear speed, drift length

### Rate Limit Drain

A tall gauge drains slowly as more requests spend its allowance. Once the level reaches the bottom, the gauge stays dim with a small droplet still clinging to its base.

*observed · screen · sustained*<br>
Suggested methods — fluids, color, motion<br>
Controls — drain rate, level height, drip size

### Doorway That Forgets You

A doorway shimmers and bends away when an unknown hand reaches for it. Each refused hand leaves a faint trail in the air that the doorway reads back as a reason to stay shut.

*imagined · scene · reactive*<br>
Suggested methods — fields, distortion, trails<br>
Controls — memory length, warp strength, fade time

## Imagined Authentication Rituals

Invent symbolic gestures that prove identity through light, weather, sound-free ceremony and changing forms.

### Moon Key Pour

At dusk a thin silver stream of light pours from the moon onto a still lake. The surface rings in a pattern only one person's key can match, and the stream dries up as the pattern completes.

*imagined · landscape · once*<br>
Suggested methods — fluids, lighting, reflection<br>
Controls — pour width, pool depth, ripple count

### Breath Woven Pass

A person exhales and the breath hangs in the air as a fine ribbon of threads. The threads knot into a pattern unique to the breath, and the knot holds only while the breath stays warm.

*imagined · body · sustained*<br>
Suggested methods — ribbons, volumes, motion<br>
Controls — weave density, exhale length, thread count

### Mirror Choir of Hands

Several reflections raise a hand in unison at the entrance. Each raised hand leaves a faint echo that matches the next visitor's motion, and the chorus repeats until one echo lags.

*imagined · scene · loop*<br>
Suggested methods — reflection, instancing, motion<br>
Controls — hand count, echo delay, repeat rate

### Gate of Falling Petals

A gate of drifting petals opens when the right sequence of gestures is traced. The petals part in a clean arc and close behind the visitor like a curtain.

*designed · scene · once*<br>
Suggested methods — particles, motion, lighting<br>
Controls — petal count, fall speed, gate glow

### Silent Handshake Glyphs

Two people draw matching glyphs in the air and each stroke glows when it lines up. The matching strokes lock and the screen shows a single shared mark.

*inferred · screen · reactive*<br>
Suggested methods — typography, motion, color<br>
Controls — glyph count, trace speed, match glow

### Weather Seal Ritual

A storm cloud gathers above a traveler and its rain falls in the shape of a sigil. Once the sigil is complete, the clouds part and the sky holds a faint circle of light until nightfall.

*imagined · landscape · transition*<br>
Suggested methods — fields, particles, lighting<br>
Controls — cloud count, rain length, seal glow

### Heartbeat Lamp Sequence

Three lamps blink in a rhythm only the owner knows. When the rhythm matches, the lamps lock into a steady glow and the rhythm is shown as a bright line between them.

*designed · object · loop*<br>
Suggested methods — lighting, animation, time<br>
Controls — pulse rhythm, lamp count, hold time

### Shadow Oath Circle

Shadows of the people in a room stretch and join into a circle on the floor. The circle flares once with an ember of light, then each shadow returns to its owner and fades.

*imagined · scene · once*<br>
Suggested methods — shadows, geometry, lighting<br>
Controls — circle radius, shadow length, ember count

## Session Timeouts and Expiry

Show a login quietly running out of time, warning the user, and either renewing or closing the session.

### Sand Clock Session

A thin stream of sand fills the lower bulb of a small clock that marks the session's life. As the upper bulb empties, the sand grows finer and its glow slowly dims.

*designed · screen · sustained*<br>
Suggested methods — particles, motion, time<br>
Controls — grain count, flow rate, warn level

### Warning Dim Pulse

When a session is about to expire, the screen dims gently and a soft outline pulses twice. A prompt appears with a single button to continue.

*designed · screen · once*<br>
Suggested methods — lighting, color, motion<br>
Controls — dim level, pulse count, prompt delay

### Session Fuse Burn

A slow fuse burns along a line toward a small bright bead. Each bit of ash it leaves behind is smaller than the one before, and the spark slows as it nears the end.

*observed · object · sustained*<br>
Suggested methods — particles, lighting, motion<br>
Controls — fuse length, spark rate, ash trail

### Renewal Light Sweep

A bright band sweeps across the timeout gauge and resets it to full. The band fades out at the far edge and the gauge settles back into its calm color.

*designed · screen · transition*<br>
Suggested methods — lighting, motion, masking<br>
Controls — sweep speed, glow width, reset delay

### Session Ice Melt

A block of ice on a window sill melts from its edges and drips into a bowl below. The block grows thinner and clearer until only a small clear wedge remains.

*observed · object · sustained*<br>
Suggested methods — refraction, fluids, color<br>
Controls — ice thickness, melt rate, drip length

### Logout Door Latch

A door swings shut on a bright room and its light is cut to a thin line. The line narrows to nothing as the latch clicks into place.

*designed · object · once*<br>
Suggested methods — geometry, shadows, lighting<br>
Controls — latch angle, door gap, light cut

### Idle Breath Glow

A small glow beside the screen breathes slowly while nothing happens. Its rise and fall grows shallower as the idle time lengthens, until the glow barely moves at all.

*inferred · screen · loop*<br>
Suggested methods — lighting, animation, color<br>
Controls — glow period, glow width, fade depth

### Expired Key Dissolve

An expired key crumbles into grains of fine light that drift away from a dim ring. Each grain carries one minute of the old session back into the air until none are left.

*imagined · object · transition*<br>
Suggested methods — particles, fields, fracture<br>
Controls — grain size, dissolve speed, drift length
