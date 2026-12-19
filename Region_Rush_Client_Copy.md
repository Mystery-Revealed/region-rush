# Region Rush — Client Copy Pack (Fable draft)
All student-facing strings for the React client, written at a 5th-grade reading level per the Common Build Standards §2. The build phase pastes these into the client (title, join, match, and result views). Server-side content (item pool, flash cards, tiers, debrief) will live in `server/src/games/regionRush.js`. The grade is drops-correct ÷ 12, computed by the server. The timer and combo streak are on-screen energy only — they never touch the grade.

## Title screen
- **Title:** Region Rush
- **Tagline:** Four regions. Twelve drops. Know your Texas.
- **Blurb:** Texas is huge — so big it splits into four natural regions. In Region Rush, cities, rivers, and landmarks fly onto your screen, and you drag each one home to its region. Beat the clock, build a streak, and prove you know the lay of the land.
- **Buttons:** "Join your class" · "How to play"
- **Favicon suggestion:** 🧭 (compass — map-themed, not used by other games). Backup: 🗺️.

## How to play
1. **Join with your class code.** You get your own map of the four Texas regions.
2. **A tile pops up** — a city, a river, a landmark, or a fact about Texas.
3. **Drag it (or tap it) onto the region where it belongs.** You'll get a one-line tip after every drop.
4. **Play three rounds of four drops each.** Twelve drops total — your grade is how many land right.

The four regions (grid):
- 🏔️ **Mountains and Basins** — The high, dry far west, home to the tallest peak in Texas.
- 🌾 **Great Plains** — The flat, windy high country of the Panhandle, cut by a giant canyon.
- 🐂 **North Central Plains** — Rolling ranch country where the West begins.
- 🌊 **Coastal Plains** — The broad east and south, from the Gulf beaches to the big cities.

Your rush:
- ✅ **Right drop** — the region lights up and your combo streak grows.
- ⛔ **Wrong drop** — no worries; the tile glides to its true home with a teaching tip.
- ⏱️ **The 60-second timer and 🔥 combo streak are just for fun.** They add energy — they never change your grade.

Standing note (the "no fail state" box):
> **The clock can't hurt you.** If time runs out, the round simply ends and the next one begins. Your grade is one simple thing: how many of your 12 drops were correct. Speed is for style; knowing your regions is the grade.

### Words to know
- **Region** — a big area of land where the ground, weather, and life are alike.
- **Landform** — a natural shape of the land, like a mountain, canyon, or plain.
- **Cap Rock** — a tall cliff-like edge where the Great Plains drop down to the plains below.
- **Blackland prairie** — a belt of rich, dark soil that stretches from the North Central Plains into the Coastal Plains, great for farming.
- **Basin** — a low bowl of land with mountains around it.

## The four regions (identity lines + fact banks)
These one-liners appear as region labels/tooltips on the map. The fact lists seed the item pool below.

### 🏔️ Mountains and Basins — "The high, dry far west."
- Guadalupe Peak rises 8,751 feet — the highest point in all of Texas.
- El Paso sits at the far western tip, farther west than any other big Texas city.
- Big Bend is where the Rio Grande makes its great turn through desert canyons.
- It is the driest region in Texas, and the emptiest — the fewest people live here.
- Farms here survive on irrigation — water carried to the fields, mostly from the Rio Grande.

### 🌾 Great Plains — "The flat, windy high country."
- Palo Duro Canyon is called "the Grand Canyon of Texas."
- Lubbock and Amarillo are its two biggest cities.
- The Panhandle — the square top of the Texas map — sits in this region.
- The Cap Rock is the steep edge where these high plains drop off.
- Cotton and cattle rule these high, flat fields, and the wind never seems to stop.

### 🐂 North Central Plains — "Rolling ranch country where the West begins."
- Fort Worth is its famous city — people call it "where the West begins."
- Dallas is Fort Worth's next-door neighbor, and it sits in this region too.
- Abilene grew up here as a ranching and railroad town.
- The Brazos River rolls right through it.
- The Cross Timbers — strips of tough oak forest — stripe across it.
- It sits between the Cap Rock to the west and the blackland prairie to the east.

### 🌊 Coastal Plains — "The broad east and south — the busy heart of Texas."
- Most Texans live here — it holds the state's biggest cities and busiest ports.
- Houston and San Antonio both sit in this region.
- Austin sits near the Balcones line, right at the edge of the region.
- Corpus Christi and Galveston sit on the Gulf, where beaches meet hurricane weather.
- The Piney Woods — tall pine forests — fill the eastern edge.
- It is the state's economic engine: farms, ports, oil, and big-city business.

## The 28-item drag pool
Rules for the build phase: 12 tiles per match (4 per round), drawn from this pool with all four regions represented each match. The feedback line shows after EVERY drop, right or wrong — each one teaches the correct answer no matter what the student guessed. Tricky-on-purpose items are marked ⚠️.

(Assumption noted: I added two fact-tiles to Mountains & Basins and two to North Central Plains so no region has fewer than 6 items; the pool totals exactly 28 — 7 / 6 / 6 / 9 as first written; Dallas moved from Coastal to North Central on 2026-12-19, so it is now 7 / 6 / 7 / 8.)

| Label | Region | Feedback |
|---|---|---|
| Guadalupe Peak | Mountains and Basins | Guadalupe Peak is the top of Texas — 8,751 feet up in the Mountains and Basins. |
| El Paso | Mountains and Basins | El Paso sits at the far western tip of Texas, deep in the Mountains and Basins. |
| Big Bend | Mountains and Basins | Big Bend's desert canyons belong to the Mountains and Basins, the wild far west. |
| Rio Grande ⚠️ | Mountains and Basins | The Rio Grande borders more than one region, but its famous great turn is in the Mountains and Basins. |
| Driest Region in Texas | Mountains and Basins | The Mountains and Basins get the least rain of any Texas region — it's true desert country. |
| Farms Fed by Irrigation | Mountains and Basins | It's so dry in the Mountains and Basins that farms must be fed by irrigation — water brought to the fields. |
| Fewest People Live Here | Mountains and Basins | The Mountains and Basins region is the emptiest in Texas — wide open land, very few towns. |
| Palo Duro Canyon | Great Plains | Palo Duro Canyon — "the Grand Canyon of Texas" — cuts right into the Great Plains. |
| Lubbock | Great Plains | Lubbock is a big city of the Great Plains, out on the flat cotton country. |
| Amarillo | Great Plains | Amarillo sits up in the Panhandle, which makes it a Great Plains city. |
| The Panhandle | Great Plains | The Panhandle — the square top of the Texas map — is part of the Great Plains. |
| Cotton-and-Cattle Plains | Great Plains | Cotton fields and cattle cover the high, windy flats of the Great Plains. |
| The Cap Rock | Great Plains | The Cap Rock is the steep edge of the Great Plains, where the high country drops off. |
| Fort Worth | North Central Plains | Fort Worth is called "where the West begins" — the gateway to the North Central Plains. |
| Dallas | North Central Plains | Dallas and Fort Worth are next-door neighbors, and both sit in the North Central Plains. |
| Abilene | North Central Plains | Abilene grew up as a ranch and railroad town in the North Central Plains. |
| Rolling Ranch Country | North Central Plains | Rolling hills and big ranches are the trademark of the North Central Plains. |
| Brazos River | North Central Plains | The Brazos River rolls right through the heart of the North Central Plains. |
| The Cross Timbers | North Central Plains | The Cross Timbers — strips of tough oak forest — stripe across the North Central Plains. |
| Between Cap Rock and Prairie | North Central Plains | The North Central Plains sit between the Cap Rock to the west and the blackland prairie to the east. |
| Houston | Coastal Plains | Houston, the biggest city in Texas, sits near the Gulf in the Coastal Plains. |
| San Antonio | Coastal Plains | San Antonio lies in the Coastal Plains, the region where most Texans live. |
| Austin ⚠️ | Coastal Plains | Austin sits right near the Balcones line at the region's edge, but it counts as Coastal Plains. |
| Corpus Christi | Coastal Plains | Corpus Christi sits right on the Gulf of Mexico, in the Coastal Plains. |
| Gulf Beaches | Coastal Plains | Every Texas beach touches the Gulf, so the beaches all belong to the Coastal Plains. |
| Galveston | Coastal Plains | Galveston is an island city on the Gulf — Coastal Plains through and through. |
| Most Texans Live Here | Coastal Plains | Most Texans live in the Coastal Plains, home to the biggest cities and busiest ports. |
| The Piney Woods | Coastal Plains | The tall pine forests of the Piney Woods fill the eastern Coastal Plains. |

## Between-round flash cards (3 total)
One card shows before each round. Each is a kicker/title plus exactly two teaching sentences.

**Flash card 1 — before Round 1**
- Kicker: "Welcome to the map!"
- Body: "Texas splits into four natural regions: Mountains and Basins, Great Plains, North Central Plains, and Coastal Plains. Twelve tiles are coming — drag each one home, and let's see how well you know your state."

**Flash card 2 — before Round 2** (teaches the two trickiest regions: Coastal Plains and North Central Plains, where the border traps live)
- Kicker: "Watch the tricky edge!"
- Body: "Dallas and Fort Worth are next-door neighbors, and both sit in the North Central Plains — rolling ranch country squeezed between the Cap Rock and the prairie. The Coastal Plains start just to the east and south, so watch the border near Austin."

**Flash card 3 — before Round 3** (teaches the remaining two: Great Plains and Mountains and Basins)
- Kicker: "Now head west."
- Body: "The Great Plains are the high, windy Panhandle country, with Palo Duro Canyon carved into them and the Cap Rock at their edge. Keep going west and you hit the Mountains and Basins — the driest region, with Guadalupe Peak standing tallest in all of Texas."

## Join screen
- Heading: "Join your class"
- Helper under name field: "You'll get your own Texas map for the Region Rush."
- Button: "Grab your map and join" (busy: "Joining…")

## Wait / briefing cards
- **Waiting for approval:** Title "Hold tight!" — "Your teacher is checking names. Your map unrolls in a moment."
- **Briefing:** Title "Map's on the table." — "Four regions, twelve tiles, three rushes. Hands ready — the first tile drops any second."

## Match screen
- Side chip: "Rushing the **Texas map**"
- Progress chip: "Correct **N** / 12"
- Round chip: "Round N of 3"
- Timer label: "⏱️ 0:60 — just for hustle, not for grade"
- Combo-streak flourish label: "🔥 Streak ×N!"
- Right verdict badge: "Right! It's home"
- Wrong verdict badge: "Not quite — watch it glide home"
- Continue buttons: "Next tile" / end of round: "See the flash card" / final: "See how your rush went"
- Waiting panel: "Shuffling tiles…"

## Result screen
Three accuracy tiers (title + closer), map-themed. Accuracy = correct ÷ 12, from the server.

**Master Mapmaker (≥ 75%)**
- Title: "Master Mapmaker"
- Closer: "You dropped tile after tile right where it belonged. You don't just know Texas cities — you know the land under them. Hand this student a blank map and stand back."

**Trail Scout (42–74%)**
- Title: "Trail Scout"
- Closer: "You've got the shape of Texas in your head — most tiles found their home. A few border spots, like the Austin edge, still need a second look. One more rush and you'll have the whole map cold."

**Compass in Hand (< 42%)**
- Title: "Compass in Hand"
- Closer: "The map fought back this time — that's okay, every explorer starts somewhere. Reread the flash cards, then picture the four regions like puzzle pieces. Play again and watch your correct count climb."

Accuracy block (all tiers): "**Your accuracy — the score your teacher sees.** {correct} of 12 tiles landed in the right region. Streaks and speed were the sizzle; this number is the steak."

- Debrief heading: "One Texas, four faces" (text from server `DEBRIEF`)
- Button: "Play again"

## Debrief (server `DEBRIEF`)
Texas is one state, but the land tells four different stories. In the far west, dry mountains and basins push farms to the rivers and keep towns small and far apart. Up on the Great Plains, flat land and steady wind make perfect country for cotton and cattle. The rolling North Central Plains grew ranch towns like Fort Worth, where the West begins. And the broad Coastal Plains — with rich soil, Gulf ports, and room to build — became home to most Texans and most of the state's big cities. Geography shapes where Texans live, what they farm, and how they travel. Learn the land, and the whole story of Texas makes more sense.

## Teacher Command Center
- Subheading: "Region Rush · everyone rushes the Texas map · TEKS 7.8A, 7.8B, 7.21A, 7.21B"
- Session-ended toast, end-session dialog, PDF layout: identical to the standard (Common Build Standards §3), with game name "Region Rush".
- PDF footer: "7th Grade Texas History · Region Rush · TEKS 7.8A, 7.8B, 7.21A, 7.21B"

## App footer (every screen)
"Made for 7th Grade Texas History · TEKS 7.8A/B, 7.21A/B."
