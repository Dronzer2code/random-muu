# ART_AUDIO.md

> **Changed on Dec 22 2026, 14:20 IST.** This document describes the first version (hands reaching out, 70-second timer), kept in the git history up to commit 2862d84. The published game is turn-based: one caller at a time, questions, papers, no clock. See `README.md` and `src/talk/`. The safety rules in `DECISIONS.md` still apply.

## PURPOSE

Look, layout, motion and sound of **WHO'S ASKING?**, precise enough to be drawn in Canvas 2D code and synthesized in Web Audio without any image or audio file. For the agents that write `src/render/*`, `src/audio/audio.ts`, `src/ui/ui.css` and the hit areas in `src/input/input.ts`.

## DEPENDENCIES

- `docs/DECISIONS.md` is canonical (names, numbers, palette, budget). `docs/TRD.md` owns event names and types; events are described here in glossary words. `docs/GAME_DESIGN.md` owns every on-screen text. `docs/PROCESS_FLOW.md` defines when things happen.
- Hand recipe, layout, text widths and digit widths below were tested in a Chrome prototype. Sounds were not.

## RULES (MUST)

| Id | Rule | Check |
|---|---|---|
| A1 | **Legit and Scam look, move and sound the same until the answer is locked in.** Hand, Sleeve, path, speed, sound and timing depend only on channel, claimed name, wanted thing and Day. No "slightly wrong" logo or color | 1) Vitest: the same Contact with only the hidden truth changed gives the same events and Hand positions until the answer. 2) `src/render/` and `src/audio/` read the hidden truth only for answered Contacts (search the code). 3) Play muted with covered text: nobody can tell |
| A2 | **Clean and cozy.** Only the elements listed under LAYOUT exist. Nothing decorative moves except the steam. Calm until a Hand appears | Screenshot with no Contact: Check Sheet, Items and button are what the eye finds first |
| A3 | **Check Sheet and ID Tags are never covered.** They are drawn above Hands and panels, see DRAW ORDER | Screenshot with 2 Hands and with a panel open |
| A4 | Alarm red `#E4322B` only on the button and on exposed scammers. Theft, warnings, 1930 and costs use wall yellow, ink and paper | Search the code for the color |
| A5 | No purple gradients, glass effects, blur, glow, emoji, or generic app cards. Flat fills, ink outline, paper rim. No `shadowBlur` and no `filter` in the frame loop | Review |
| A6 | No flashing faster than 2 times per second. No information only in sound or only in color | Play muted, view in grey |

## PALETTE

Base from DECISIONS.md: desk `#1F5C4D`, teak `#8A4B2A`, wall `#E9B44C`, ink `#1B1B1E`, paper `#FFF8E7`, trust blue `#2B59C3`, alarm red `#E4322B`. Added: tag paper `#E8DCC0`, laptop grey `#5B6470`, steel `#B8BDC4`, glass `#DCEBE3`, skin `#B9774A` with crease `#9C5F38`, evening sky `#F2C48D`, leaf `#2F7D4F`. One skin color for ALL Hands, so that skin never hints at anything.

Text color by background (WCAG ratios, computed):

| Background | Ink text | Paper text | Use |
|---|---|---|---|
| paper `#FFF8E7` | 16.23 | - | Ink. Also trust blue 5.97 or teak 6.36 for labels |
| tag paper `#E8DCC0` | 12.63 | 1.29 | Ink |
| wall `#E9B44C` (highlight, 1930) | 9.08 | 1.79 | Ink |
| desk `#1F5C4D` | 2.21 | 7.36 | Paper |
| teak `#8A4B2A` (top strip) | 2.55 | 6.36 | Paper |
| trust blue `#2B59C3` (panel header, buttons) | 2.72 | 5.97 | Paper |
| ink `#1B1B1E` (PHONE, label plate) | - | 16.23 | Paper, or wall yellow 9.08 |
| alarm red `#E4322B` | 3.92 | 4.14 | **No text.** Both fail 4.5. The words SCAMMER ALERT stand on an ink plate beside the button |

Ink outline on the desk has only 2.21. So every object gets the **cut-paper edge**: stroke 12 px paper, then stroke 7 px ink, then fill (`lineJoin: round`). Half of each stroke lies outside, which gives a 3 px ink line with a thin paper rim, readable on every background.

## LAYOUT

Checked by script: no two elements overlap, with at least 4 px between them; only LAPTOP and its base touch. Moved against DECISIONS.md: Check Sheet right edge -6, PHONE ID Tag -40/+4, Slip +15/+6. All else is unchanged or new.

| Element | x | y | Note |
|---|---|---|---|
| Top strip | 0-1280 | 0-56 | Teak, paper text: clock, Day, points, Streak, sound icon. Nothing else |
| Check Sheet | 16-330 | 66-396 | |
| LAPTOP lid / screen | 352-928 / 360-920 | 62-358 / 70-350 | |
| LAPTOP message / ID Tag | 370-640 / 650-910 | 90-340 | |
| LAPTOP base | 340-940 | 350-390 | |
| PHONE message (new) | 944-1272 | 62-222 | Paper card, only while a PHONE Contact is active |
| PHONE | 1010-1200 | 230-570 | |
| PHONE ID Tag | 660-950 | 400-510 | |
| Jar | 20-160 | 450-630 | Center (90,540) |
| PASSBOOK | 188-292 | 544-676 | Center (240,610) |
| CARD | 350-470 | 572-648 | Center (410,610) |
| IDCARD | 534-646 | 572-648 | Center (590,610) |
| CONTACTS | 718-822 | 564-676 | Center (770,620) |
| Slip | 913-997 | 546-606 | Center (955,576) |
| Button / label plate | center (1105,645), r 55 / 1178-1274 | - / 612-676 | |
| Panel (Recap and Inside Job) | 344-936 | 62-536 | Covers the LAPTOP only |
| Evening window | 960-1256 | 70-206 | Behind the PHONE message card, visible when it is calm |
| Plant / chai / steam | 1212-1272 | 236-340 / 420-500 / 356-418 | The only decoration |

**Draw order, back to front:** 1 static background; 2 LAPTOP, PHONE, messages, LAPTOP ID Tag; 3 Items, Slip, Jar, button; 4 Hands; 5 panel; 6 Slip and Items again while a panel is open or while dragged; 7 Check Sheet, PHONE ID Tag; 8 top strip, enlarged view, 1930 display. LAPTOP Hands leave below the screen, so they never cover the LAPTOP ID Tag.

**Light on the machine:** draw the static background (wall, window, desk, lamplight, plant, cup) once to an offscreen canvas and copy it each frame. Redraw it only on resize. Canvas resolution = shown size x `devicePixelRatio`, at most 2. Create paths and gradients once, not per frame. Fonts: Baloo 2 latin 500, 700, 800 and Kalam latin 700 = 80 KB. The latin files have no `₹`: use the font stack `"Baloo 2", system-ui, sans-serif`, the system font supplies that sign. Wait for `document.fonts.load()` of each weight before the first draw, because canvas does not repaint when a font arrives.

## STATIC BACKGROUND

- Wall `#E9B44C` y 56-212. Teak edge y 212-228. Desk `#1F5C4D` y 228-720 with one 2 px stitched line (paper, alpha 0.12) 14 px inside its edge.
- Evening window: teak frame 8 px, sky `#F2C48D`, half sun in paper at the lower edge, three flat ink-blue `#3E5063` rooftops, one cross bar.
- Lamplight: one radial gradient from `#FFE3A3` alpha 0.28 at (640,150) to alpha 0 at radius 640, over wall and desk. Corners: ink alpha 0.10, radial. No visible lamp.
- Plant: teak trapezoid pot 40x34, five leaf ellipses 34x12 `#2F7D4F` in a fan. Chai: small glass tumbler, trapezoid 40 to 32 wide, 50 high, tea `#B5713A`, saucer ellipse.
- Steam (the only animated decoration): two paper strokes, 3 px, alpha 0.35, sine shape, rising 60 px in 6 s.

## CHECK SHEET AND ID TAG

**Check Sheet.** Rounded paper (radius 8) with a steel clip 106x18 at the top center. Title in Kalam 700, 18 px, baseline y 98. Rows start at y 108; Row height = 284 / number of Rows, at most 72 (5 Rows: 56). A four-column table does not fit in 314 px, so each Row is a block with fixed places, and a "column" is the same place in every Row:

| Line in the Row (baseline from Row top) | Left x 28 | Right x 222-322 |
|---|---|---|
| 18 | NAME, 700 16 px, max 22 characters | REF, code cells, 700 16 px |
| 35 | FROM, 500 15 px, max 34 characters | |
| 52 | MAY ASK FOR, 500 15 px, max 34 characters | |

1.5 px ink line between Rows. With 3 or 4 Rows use 17 px and spread the lines. Marks only after an answer: done = ink tick left of the name, missed = ink cross, greyed out = text alpha 0.4 plus a strike line. **Highlight:** `#E9B44C` rectangle behind the tapped field in ALL Rows and on the ID Tag. Never mark a Row, an equal or an unequal value.

**ID Tag.** Tag paper `#E8DCC0`, radius 8, punched hole at the top left, three fields FROM, REF, ASKS separated by thin lines. Field label 700 15 px teak, value ink.

| | LAPTOP 260x250 | PHONE 290x110 |
|---|---|---|
| Field height | 83, label above value | 36, label x +12, value x +62 |
| FROM, ASKS | 500 18 px, max 30 characters | 500 17 px, max 30 characters |
| REF | code cells 700 24 px | code cells 700 20 px |

- Face down: plain back with a diagonal line pattern (teak alpha 0.25), a large ink eye-shape from two arcs, and a corner that lifts 4 px every 2 s as an invitation. Same back for every Contact.
- Turning, 0.6 s: horizontal scale 1 → 0 → 1 around its center, back until 0.3 s, front after. Ignored taps during turning.

**Codes and numbers.** Baloo 2 digits have different widths (a 1 is 7.3 px, a 0 is 11.8 px at 20 px), so `TC-4417` and `TC-4471` would not line up. Draw REF, phone numbers and amounts character by character, each centered in a cell of 0.62 x font size. Draw the mask character `•` as a filled circle of radius 0.14 x font size in its cell, because the font's own dot is too small. Avoid M, W, I, O, l in codes.

**Enlarged view** (canvas shown less than 500 px high, tap on an open ID Tag): two rounded cards side by side at x 24-506 and 514-996, y 66-386. Left: the ID Tag. Right: the Row with the same name; if no Row has that name, the plain list of all names on the Check Sheet. Header name 700 30 px, labels 700 22 px, values 500 30 px (30 characters fit), REF in code cells 36 px. That is 16 px on a 844x390 phone. The tapped field is highlighted in both cards, no tick, no color for equal or unequal. Tap anywhere on it, or the answer, closes it. Time keeps running; Items, button, PHONE and Hands stay free.

## DEVICES AND BUTTON

- **LAPTOP:** ink lid radius 12, paper screen, grey base radius 8 with one touchpad line. MAIL: small envelope outline beside the sender. VIDEO: a 90x60 frame above the message with a flat grey silhouette and a round ink dot, same for everybody. Idle: screen in tag paper with a slow ink cursor. Message: sender 700 20 px, lines 500 18 px, line height 22, width 254; if too long 16 px, never less.
- **PHONE:** ink body radius 24. Upper zone y 244-330 shows the channel: CALL = handset outline with two arcs that pulse once per ring, SMS = speech bubble outline, idle = the clock. Keypad always visible: 3 x 4 keys 52x50 at x 1022 + 56 i, y 340 + 54 j, paper, digits 700 24 px. Message card: sender 700 20 px, lines 500 18 px, line height 21, width 304. All lines together SHOULD stay under 170 characters; otherwise 16 px.
- **Golden Window:** the keys 1, 9, 3, 0 turn wall yellow, the next one to press has a 4 px ink ring. In the upper zone "1930" in 800 44 px yellow on ink; typed digits become paper. A yellow bar around the PHONE runs out in `GOLDEN_WINDOW`. The empty place of the stolen thing shows its dashed paper outline.
- **SCAMMER ALERT button:** ink base circle r 64 at (1105,650), red cap r 55 at (1105,645), one paper arc as a highlight, a paper open-palm shape (stop hand) on the cap, no text. Label plate: ink, two lines 800 19 px paper. Ready: the cap rises 2 px once every 3 s. Pressed: cap 8 px down for 0.12 s. Jammed: cap stays down and tilted 6°, two crossed paper tape strips, four short steel spring lines, a paper ring that refills in `JAM_TIME`. `DIGITAL_ARREST`: three small paper dots on the plate fill per press; they appear only after the first press.
- **Target ring:** around the Device, 8 px outside: 10 px ink stroke with a 5 px paper stroke on top, dashed 26/14, moving slowly. Drawn whenever a Contact is active. Never on a panel.

## ITEMS

| Thing | Recipe |
|---|---|
| Jar | Rounded rect 140x180 radius 26, glass `#DCEBE3`, teak lid 112x18. Fill = stacked coin ellipses in wall yellow with ink lines, height = money / 50000, at most 100%, at least one coin above 0. Pending loss = hatched band at the top of the fill. Label strip in Kalam with the savings goal. Dragging takes a stack of 3 coins with the asked amount |
| CARD | 120x76 radius 8, wall yellow, ink stripe, steel chip, flower of 5 paper petals, name of the bank. Back (hover or tap, turns in 0.2 s, enlarged to 240x152 above its place): ink stripe and the bank's line, 700 18 px |
| PASSBOOK | 104x132, trust blue cover, paper label, paper page edges on the right, flower as on the CARD |
| IDCARD | 112x76, paper, teak top band, grey head-and-shoulders shape, three ink lines, punched hole. No emblem, no real layout |
| CONTACTS | 104x112, plum `#7A3B69` cover, 5 steel rings on the left, three colored index tabs on the right |
| Slip | 84x60, paper with a zigzag lower edge, code in cells 700 18 px, a small line for what the code is. Slides out of the PHONE in 0.25 s |

Grab area: 12 px larger than the drawing. Pointer over: lifts 4 px. Dragged: scale 1.08, tilt 4°. Wanted things get no special mark beyond the Hand itself.

## THE HAND

One function for all Hands: path, progress 0 to 1, pose, Sleeve. Scale 0.9.

1. **Path:** cubic curve, walked at constant speed by arc length. The palm starts 90 px outside the Device and its fingertips touch the thing exactly when the time ends. Draw an ink slot 12 px wide across the exit so that the arm seems to come out of the screen.
2. **Forearm:** ribbon along the curve, 66 px wide at the Device to 46 px at the wrist, skin.
3. **Sleeve:** second ribbon on top, 78 to 64 px, ends 70 px before the wrist.
4. **Palm:** rounded rect 62x66 radius 22 in a frame that is rotated to the curve direction. Fingers: 4 capsules 17 px wide, starting at the front edge at offsets -23, -8, 8, 23. Thumb: capsule 20 px wide from the upper rear corner. Three short ink lines between the fingers, one crease arc. Stroke all parts with paper, then with ink, then fill all: they join into one shape.

| Pose | Finger angles ° | Finger lengths | Thumb angle, length | Palm | Used for |
|---|---|---|---|---|---|
| Open palm | -20 -6 7 22 | 46 54 50 38 | -62, 38 | 62x66 | Reaching |
| Grab | -9 -3 3 10 | 24 27 25 21 | -28, 30 | 64x60 | Taking, given a thing |
| Squashed | -46 -16 20 50 | 40 46 42 34 | -95, 38 | 54x84 | Device snapped shut |
| Sorry-note | -12 -4 4 12 | 30 32 30 26 | -40, 34 | 62x64 | Holds the paper note 150x64, Kalam 700 20 px |
| Pointing | -4 -3 4 11 | 62 22 21 18 | -24, 26 | 60x62 | `DIGITAL_ARREST` officer, Recap |

Paths (start, two control points, end near the thing):

| From | To | Curve |
|---|---|---|
| LAPTOP | Jar | (440,350) (440,520) (270,500) (120,530) |
| LAPTOP | PASSBOOK | (450,350) (450,500) (260,430) (240,600) |
| LAPTOP | CARD | (500,350) (510,470) (410,440) (410,600) |
| LAPTOP | IDCARD | (540,350) (540,440) (590,470) (590,600) |
| LAPTOP | CONTACTS | (570,350) (570,560) (680,540) (760,610) |
| LAPTOP | Slip | (570,350) (570,600) (780,560) (940,576) |
| PHONE | Slip | (1010,262) (960,262) (985,440) (960,566) |
| PHONE | CONTACTS | (1010,552) (930,552) (840,540) (775,612) |
| PHONE | IDCARD | (1010,552) (860,552) (640,520) (592,602) |
| PHONE | CARD | (1010,552) (800,552) (440,500) (410,602) |
| PHONE | PASSBOOK | (1010,552) (760,552) (300,480) (245,600) |
| PHONE | Jar | (1010,552) (700,540) (420,560) (130,535) |

Drop area of a Hand: circle r 64 around the palm. Tapping any part of the arm targets it.

**Sleeves.** The Sleeve follows the claimed NAME, never the type or the truth. So a Scam that uses a name from the Check Sheet wears exactly the same Sleeve.

| Sleeve | Fill | Details | Claimed by |
|---|---|---|---|
| Courier | `#C9772E` | Teak cuff, tortoise patch (ellipse, 3 lines, head) | Tortoise Courier, customs desk |
| Bank | `#24365E` | Paper shirt cuff, yellow button, 5-petal flower | Gulmohar Bank, loan offers |
| Power board | `#5B6470` | Two yellow `#F2C230` bands, bolt patch | City Power Board |
| Uniform | `#A88B5A` | Darker cuff, brass button, two thin ink bands. No badge, star, emblem or text | The "officer", and gas delivery, so that it is not proof |
| Telecom | `#2F7D4F` | Steel cuff, patch with 4 rising bars, headset cable around the wrist (5 loops, steel on ink) | Phone company |
| Internet technician | `#5E86A8` | Rolled cuff (two bands), yellow cable looped over the wrist | Internet company |
| Shop | `#8E4A63` | Paper cuff, bag patch (square with a handle arc), headset cable | Online shop, "refund desk" |
| Hospital | `#FFF8E7` | Teal `#3E7C8C` piping, paper wrist tag. No cross | Hospital desk |
| Insurance | `#3A3F47` | Paper cuff, yellow cufflink, umbrella patch (half circle, hook) | Insurance company, investment group |
| HR shirt | `#A9C4E6` | Paper cuff, wristwatch | The player's office, employers, "boss" |
| Maa | `#7A3B69` | Yellow border, 5 bangles yellow and green | Maa, "Maa, new number" |
| Friend | `#3E7C8C` | Ribbed darker cuff, 3 thread bracelets | Friends, invitations |
| Landlord | `#F0E6D0` | Plain kurta cuff, key ring with 3 keys under the wrist | Landlord, "buyer" |
| Exposed | `#FFF8E7` | Red stripes every 36 px along the arm, 18 px wide, clipped to the Sleeve | Only after an answer: exposed scammers |

## REACTIONS

| Moment | Drawing | Time |
|---|---|---|
| Arrival | Device tilts 2° twice, Hand pushes out, message card pops from 0.9 to 1 | 0.35 s |
| Hand almost there (last 4 s) | Fingers wiggle ±6°, slowly to quickly. Same for all Contacts | |
| Win on a Scam | 0.12 s stop. Device shuts on the wrist: LAPTOP lid scales to 0.2 height and back, PHONE closes from both sides. Hand squashed, two paper stars. The Sleeve cloth falls down, turning, and leaves the striped Sleeve. The Hand is pulled in | Snap 0.1, fall 0.7, away 0.4, total 1.6 s |
| False Alert | Hand turns to the sorry-note pose, note swings up, slow retreat. The button jams | 1.6 s |
| Got Past | Grab, the thing shrinks 10% in the fist, quick retreat. A 16 px strip of red-white stripe shows under the cuff. The whole Desk darkens for 0.15 s (ink alpha 0.25) | 0.15 + 0.45 s |
| Win on a Legit | Hand holds the Item up, turns it, puts it home, thumb up. Yellow coin hops into the Jar | 1.2 s |
| Errand missed, withdrawal | Fingers drop, arm slides back | 0.6 s |
| Wrong thing to a Legit Hand | Palm turns up and pushes, the Item glides home | 0.3 s |
| Rescue | The thing flies home on an arc from the PHONE, small bounce | 0.5 s |
| Money changes | Kalam number floats up 40 px beside the Jar, ink on a paper strip | 0.9 s |

**Panels.** One function draws both the real Recap and every Inside Job. Paper rect radius 8 at 344,62, 592x474; trust-blue header band 84 px high; title 800 40 px paper, centered, baseline y 118; small X in a 28 px circle at (912,86), hit area 60x60. Drops in from above in 0.35 s with one small overshoot.
- Recap body: "Today's scam" line 700 20 px, then one line per Contact: Sleeve color dot, name 700 18 px, REAL or SCAM stamp (tilted ink frame), the Mismatch 500 16 px. Up to 9 lines, height 34. Next button trust blue 200x44, bottom center.
- Inside Job body: one line of text 700 22 px, then a dashed place 200x120 at (380,250) in the shape of the wanted thing. Keep x 660-936, y 390-520 empty, because the PHONE ID Tag may lie there.
- **Obeyed:** 0.1 s stop, a zigzag hole tears open around the dashed place, the Hand (striped Sleeve, grab pose, scale 1.4) shoots out and closes on the thing in 0.3 s, goes back through the hole in 0.3 s, both panel halves fall off the screen in 0.5 s.
- **Alerted:** the panel folds shut on the fingers like a Device, its blue front slides off and shows stripes.

**CLEANED_OUT:** the same Desk with dashed outlines where the Items were, empty Jar with one dust line, evening window now dark blue `#3E5063` with a paper moon, chai without steam. Results on the panel recipe.
**DOM screens** (TITLE, PROMISE, CASE_FILES): desk color as background, one centered paper card (radius 16, 3 px ink border, max width 640 px, padding 32 px), one blue main button at least 48 px high, others as text buttons. The TITLE card has an open Hand reaching up from the lower edge.

## SIZES, TOUCH, REDUCED MOTION

- Minimum 15 px on Check Sheet and ID Tags, 16 px elsewhere at 1280x720. At 960x540 that is still 11 to 12 px. Below 500 px shown height the enlarged view replaces reading the small text; message lines then use 20 px where they fit.
- Touch: everything tappable has at least 60x60 logical px, except keypad keys and ID Tag fields. During a Golden Window the hit areas of 1, 9, 3 and 0 grow 40 px beyond the PHONE edge. A dragged Item is drawn 40 px above the finger. `touch-action: none` on the canvas.
- `prefers-reduced-motion`: the Hand still reaches, because it is the clock. Off: steam, tilts, wiggle, floating numbers, darkening, ring movement. Snap, costume, burst and panel drop become a 0.15 s cross-fade between first and last picture. All rule timings stay the same.

## SOUND

Create the AudioContext on the first pointer or key press and call `resume()`; until then, and if it fails, the game runs silent. Chain: voices → groups (effects, tension) → master 0.7 → limiter (DynamicsCompressor) → output. M or the sound icon fades the master to 0 in 20 ms and is saved. Paused or hidden: `suspend()`. Envelope = attack / decay in ms, exponential to 0.001. At most 12 voices at once. No background music.

| Event | Sound source | Frequency Hz | Envelope | Gain |
|---|---|---|---|---|
| CALL arrives | Triangle, two notes alternating, 2 bursts of 0.4 s | 660 / 880, 12 changes per s | 5 / 60 | 0.18 |
| SMS arrives | Sine, 2 notes 90 ms apart | 1175, 1568 | 3 / 180 | 0.20 |
| MAIL arrives | Soft noise sweep, then triangle | Noise band 900 → 2400, 523 | 10 / 250 | 0.16 |
| VIDEO arrives | Sine, 3 rising notes 120 ms apart | 392, 523, 659 | 5 / 200 | 0.18 |
| ID Tag turns | Noise tick at start, low tap at the end | Band 3000, sine 180 | 2 / 50 | 0.12 |
| Field tapped, Target changed | Sine blip | 880 | 2 / 40 | 0.08 |
| Slip printed | 6 short noise ticks in 0.25 s | High-pass 2500 | 1 / 25 | 0.10 |
| Item picked up / home | Noise tap | Low-pass 700 / 450 | 2 / 60 | 0.12 |
| Button pressed | Sine drop plus noise click | 160 → 60 | 1 / 120 | 0.35 |
| Win on a Scam: siren | Sawtooth through low-pass 1800, sine sweep 3 per s, 1.1 s | 600 to 1100 | 20 / 200 | 0.16 |
| Device snaps shut | Noise burst plus square drop | Low-pass 3000, 120 → 50 | 1 / 90 | 0.40 |
| Costume falls | Sine slide whistle, 0.5 s | 900 → 250 | 10 / 80 | 0.14 |
| False Alert, jam | Square with 14 Hz tremolo, then 3 metal ticks | 92; 1900, 1450, 1100 | 5 / 350 | 0.18 |
| Press while jammed | Dull noise | Low-pass 300 | 1 / 50 | 0.20 |
| Got Past, theft | Noise swoosh, then two falling triangles | Band 2000 → 300; 330 → 110 | 5 / 350 | 0.30 |
| Golden Window tick | Sine, once per second, twice per second in the last 3 s | 1000 | 1 / 30 | 0.12 |
| 1930 keys | Triangle, a rising tune: 1, 9, 3, 0 | 523, 659, 784, 1047 | 3 / 160 | 0.22 |
| Other keys, wrong digit | Sine | 220 | 3 / 80 | 0.15 |
| Rescue | Triangle arpeggio, 70 ms apart, plus reversed swoosh | 523, 659, 784, 1047 | 5 / 260 | 0.24 |
| Window closed, loss final | Two low triangles | 196, 147 | 10 / 500 | 0.22 |
| Win on a Legit | Two triangles 80 ms apart | 1318, 1760 | 2 / 260 | 0.18 |
| Errand missed | Two falling sines | 392, 311 | 10 / 260 | 0.16 |
| Panel drops in (Recap and Inside Job, same call) | Soft thud, 3 triangles | 90; 523, 659, 784 | 5 / 300 | 0.20 |
| Panel tears open | Long noise rip, then theft sound | Band 800 → 4000, 0.3 s | 2 / 300 | 0.35 |
| Clock, last 10 s of every Day | Sine tick once per second | 700 | 1 / 25 | 0.07 |
| Cleaned Out | 4 slow falling triangles | 392, 330, 262, 196 | 20 / 700 | 0.20 |

- The 1930 tune is musical on purpose and does not use real telephone key tones: the game must not dial anything.
- **Tension layer:** one sine that follows the Hand that is closest to its goal, in its last 4 s: 55 → 73 Hz, pulses 2 → 6 per s, gain 0 → 0.16, off within 80 ms after the answer. It reads only the remaining time, so it is the same for Legit and Scam. No tension for an Inside Job.
- During an Inside Job the clock tick goes on. During the real Recap it is silent. That is a fair hint.

## VALIDATION

- [ ] The three checks of A1 pass.
- [ ] Screenshots at 1280x720, 960x540 and 844x390: Check Sheet or enlarged view readable, `TC-4417` and `TC-4471` line up digit under digit.
- [ ] Screenshot with 5 Rows, both Contacts active, both ID Tags open and both Hands at 90%: no text covered.
- [ ] Headers of the Recap and of `FAKE_RESULTS` are the same picture.
- [ ] Muted, a watcher still recognises Win, False Alert, Got Past and Errand missed.
- [ ] Performance panel: the background is copied, not redrawn; 60 fps with two Hands.
