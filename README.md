# LCD Defender · 80 — World Update

A top-down survival shooter built as a tribute to old handheld LCD games
(think Game & Watch / early Nokia games). You control a small LCD figure
through a large world, defend yourself against waves of enemies with
different behaviors, and survive as many rounds as possible. The game is
built in plain HTML, CSS, and JavaScript &mdash; no frameworks, no build
tools, no external dependencies. Every character, enemy, bullet, and effect
is drawn with the Canvas API.

## Starting the game

Open `index.html` directly in a modern browser (Chrome, Edge, Firefox, or
Safari) &mdash; even via `file://`. No build or install step is needed. The
game runs fullscreen in the browser window; a HUD button (⛶) switches to
real fullscreen via the Fullscreen API.

## Game mode

The start screen has a game mode selector:

| Mode | Description |
| --- | --- |
| Waves | The original round-based mode: rounds, map rotation every 10th round, upgrade drafts. Unchanged. |
| Sandbox | An open, persistent map ("Wilderness") with finite rounds (an enemy target per round, a boss round every 5th round), regional enemy spawns, harvestable resources, crafting, buildable blocks, coins, and a purchasable upgrade shop between rounds. Ends when the player dies or chooses "Quit Game". |

The last-chosen mode is saved locally and suggested again next time.

## The world and the camera

Every map is a large game world (2200×1400 world units), significantly
larger than what fits on screen at once. A smoothly-following camera centers
on the player and is clamped to the map's bounds, so you never see outside
the world. Mouse direction is always recomputed from screen coordinates to
world coordinates, so aim stays correct regardless of where the camera is or
how the window is resized.

A translucent minimap (bottom-right corner, can be hidden via a HUD button)
shows the player's and enemies' positions relative to the whole map.

## Maps

Three hand-built maps are chosen on the start screen (or randomized):

| Map | Character |
| --- | --- |
| Depot | Open beginner map &mdash; wide lanes, crate clusters for cover, few dead ends. |
| Ruins | Broken walls, small corner rooms, an open courtyard in the middle, and a narrow, risky passage. |
| Bunker | Tight corridors, clear choke points, and at least two alternate routes between the main areas. |

The map changes automatically every 10th round (after the upgrade choice,
with a short transition banner) while the player's upgrades, score, and HP
carry over unchanged.

## Obstacles and cover

| Type | Blocks movement | Blocks bullets | Destructible |
| --- | --- | --- | --- |
| Wall | Yes | Yes | No |
| Crate | Yes | Yes | Yes |
| Barricade | Yes | Partially (bullets can pass through) | Yes |

The Rifle's Rail Slug upgrade can penetrate exactly one destructible
obstacle, but never walls. Enemies navigate around obstacles with
grid-based pathfinding (with caching and close-range steering) and never
get stuck on corners or narrow openings.

## Controls

Desktop and mobile drive the same game through the same shared actions
(`setMoveVector`, `setAimVector`, `setFiring`, `trySandboxInteract`,
`selectSandboxItem`, `cycleOwnedTool`, `toggleBuildMode`, `toggleQuickCraft`,
`openSandboxShop`, etc.) &mdash; keyboard, mouse, hotbar, touch buttons, and
joysticks only translate their own input into these, and shooting,
harvesting/picking up, building, crafting, and the shop all run through
exactly one implementation regardless of which input triggered them. Which
controls are **shown** is driven by whether the device actually has or is
using a touch-type pointer (`any-pointer: coarse`, or a real touch event)
&mdash; never by window/screen width alone, so a laptop with a touchscreen
keeps mouse and keyboard fully usable alongside touch. Global keyboard
shortcuts never fire while focus is on a button, field, or text box.

### Desktop

| Action | Control |
| --- | --- |
| Move | WASD, arrow keys, or the D-pad (held down) |
| Aim | The mouse position always drives aim direction, converted to world coordinates |
| Shoot | Left-click &mdash; hold for automatic fire at the weapon's rate |
| Precision aim | Hold the right mouse button for a graduated aim line from the weapon muzzle, up to ~900 world units or the first wall/resource/block, with distance marks and an endpoint marker &mdash; purely visual, never changes damage/range/spread |
| Switch weapon | Keys 1&ndash;4, or click the weapon in the side panel |
| Pause / resume | Space, Esc, or the pause button |
| Mute / unmute audio | The audio button (♪) |
| Fullscreen | The HUD button (⛶) |
| Side panel | The HUD button or the panel's collapse button (collapsible on narrow screens) |
| Harvest / pick up a block (Sandbox) | `E` |
| Build (Sandbox) | `B`, the HUD button (▦), or left-click in build mode to place |
| Switch tool (Sandbox) | The mouse wheel over the play field (only cycles owned tools) |
| Craft (Sandbox) | `C` or the HUD button (⚒) &mdash; a compact, non-modal panel that never freezes the game |
| Shop (Sandbox) | `U` or the HUD button ($) &mdash; a modal overlay that freezes the entire game world |

The game pauses automatically when the tab loses focus or when switching
to/from fullscreen. A compact controls strip above the hotbar shows: `WASD`
Move · `LMB` Shoot/build · `RMB` Aim · `Wheel` Tool · `E` Interact · `B`
Build · `C` Craft · `U` Shop · `1`&ndash;`4` Weapon · `Space` Pause
(collapses into a "Controls" toggle button on every screen size), plus a
full list in the side panel.

### Mobile (touch)

Two compact joysticks at the bottom of the play area (respect the phone's
safe area/notch, each with its own `pointerId`, so both can be held at
once):

| Action | Control |
| --- | --- |
| Move | Left stick (analog movement) |
| Aim / shoot | Right stick &mdash; past about 35% of its radius it fires automatically |
| Harvest / pick up a block | The INTERACT button &mdash; a quick tap picks up a block, hold to harvest |
| Switch tool | The TOOL button (cycles through owned tools) |
| Build | The BUILD button toggles build mode, then tap in the world to place |
| Select tool/block | Tap the hotbar (can be swiped horizontally without tapping through) |
| Craft | The CRAFT button opens crafting as a bottom sheet (freezes the world, has a close button) |
| Shop | The SHOP button opens the shop as a larger bottom sheet (freezes the world) |
| Pause | The pause button |

INTERACT, BUILD, and TOOL are grouped above the right stick. A third finger
can always use these buttons while both sticks are held. Block placement on
touch only commits on release (`pointerup`), and only if the finger hasn't
moved more than about 10px since press &mdash; a swipe or a stick drag
never places a block by accident. Movement, shooting, harvesting, and every
stick/button's `pointerId` are always reset on `pointerup`,
`pointercancel`, `lostpointercapture`, `blur`, `visibilitychange`, pause, a
blocking overlay, or screen rotation &mdash; rotation is never required to
keep playing.

The same balance (enemy HP, damage, count, coin reward) applies on mobile
as on desktop; only purely visual costs are lowered on touch/small screens
(`devicePixelRatio` capped at 2, fewer particles/damage numbers).

### Quitting the game

The pause menu and the game over screen have a "Quit Game" button that
cancels the current run and returns to the start screen. From the pause
menu, a confirmation is shown first ("Quit the current game?") so a run in
progress is never ended by accident &mdash; Esc in the confirmation chooses
"Keep Playing". A quit run is never saved as a new record.

## Enemies

| Type | Behavior | HP | Unlocks |
| --- | --- | --- | --- |
| Walker | Walks straight at the player | 30 | Round 1 |
| Runner | Walks straight at the player, high speed | 20 | Round 3 |
| Gunner | Keeps distance and fires projectiles | 35 | Round 3 |
| Tank | Walks straight at the player, high HP | 100 | Round 5 |
| Charger | Telegraphs and rushes in a straight charge | 40 | Round 5 |
| Splitter | Splits into three Crawlers on death | 75 | Round 6 |
| Bomber | Rushes in, ticks, and explodes near the player | 25 | Round 6 |
| Shield Bearer | Blocks damage frontally within a directional shield arc | 70 | Round 8 |
| Field Medic | Periodically heals nearby enemies &mdash; kill it first | 90 | Round 8 |
| Sniper | Laser-telegraphs, fires one heavy shot, then repositions | 70 | Round 9 |
| Grenadier | Throws a delayed danger zone toward the player's movement direction | 110 | Round 10 |
| Juggernaut | 70% frontal damage reduction, vulnerable from behind, ground slam | 260 | Round 11 |
| Saboteur | Plants a charge on built blocks (can be interrupted) | 130 | Round 12 |
| Berserker | Rage below 40% HP: +45% speed, +50% damage | 170 | Round 13 |
| Phase Hunter | Telegraphed teleport toward the player's recent direction | 150 | Round 14 |
| Commander | Grants nearby enemies an aura (speed/damage/cooldown) | 220 | Round 15 |
| Hive | Spawns small flying drones, max 6 at once | 260 | Round 16 |
| Burrower | Digs underground (untargetable), telegraphs, and emerges | 210 | Round 17 |
| Reflector | Periodic frontal shield that deflects shots | 240 | Round 18 |
| Necromancer | Revives up to two dead enemies (telegraphed ritual) | 300 | Round 20 |
| Siege Golem | Prioritizes structures, mortars, and heavy melee | 450 | Round 22 |
| Storm Mage | Creates telegraphed electrical ground zones | 280 | Round 24 |

Every enemy type shares one of a small set of core behaviors in the engine
(chase / ranged / charger / bomber / shieldBearer / support / sniper /
areaCaster / summoner / teleporter / siege / burrower / shieldedHeavy /
boss) instead of a unique update function per type. The count and
composition of enemies per round is driven by a budget that grows with the
round number. Every telegraphed attack (lines, circles, color changes,
animations) can be avoided by reacting to the warning.

**Late-round scaling:** beyond HP and speed, enemy damage now also scales
(`+6%/round, capped at +150%`), attack cooldown (`-1.8%/round, floored at
55% of the base value`), and projectile speed (`+2%/round, capped at
+50%`) &mdash; stored per enemy at spawn time so nothing is ever scaled
twice. Telegraph durations are left unscaled so they stay fair to react to.

**Elites:** from round 12 onward (10%, ramping to a 15% cap by round 20) a
normal enemy (never a summon, split, or revival) can become an elite with
exactly one random trait &mdash; Fortified (+75% HP, -25% damage taken),
Frenzied (+25% speed, -25% cooldown), Vampiric (heals on damage dealt),
Explosive (telegraphed explosion on death), or Commanding (a smaller aura).
Elites have a colored ring, a name prefix, and grant double coins in
Sandbox.

**Groups:** from round ~15 onward the director may spawn a coordinated
group (e.g. Juggernaut + Field Medic, Shield Bearer + two Snipers) instead
of individual enemies &mdash; at most one group at a time, always falling
back to a normal spawn if the group doesn't fit.

**Health bars:** every visible, living enemy shows a compact health bar
above it, drawn directly on the canvas (no DOM elements per enemy). The
fill goes from dark green at full HP through pale green to nearly white at
low HP (never red), and the width shrinks with HP so it reads without
relying on color alone. Elites get an extra colored ring, the Iron Colossus
shows three armor segments, and the Reflector's active shield is shown
separately.

## Weapons

You start with the Pistol. Other weapons are unlocked through upgrade
choices and apply for the rest of the run.

| Weapon | Damage | Cooldown | Bullet Speed | Pellets | Pierce |
| --- | --- | --- | --- | --- | --- |
| Pistol | 30 | 280 ms | 520 | 1 | 0 |
| SMG | 12 | 90 ms | 540 | 1 | 0 |
| Shotgun | 12 | 650 ms | 450 | 5 | 0 |
| Rifle | 60 | 700 ms | 700 | 1 | 2 |

## Rounds

Enemy count, health, speed, damage, and attack rate increase each round
according to a budget formula. A round is cleared once every enemy in it has
been spawned and killed, after which a brief pause shows the next round
number before the game continues.

### Boss rotation

Every 5th round (Sandbox) or every 10th round (Waves, unchanged interval),
the next boss is picked from a rotating list instead of always being the
Warden:

| Round | Boss | HP | Signature attacks |
| --- | --- | --- | --- |
| 5 | Warden | 500 | Radial volley, charge, summons reinforcements; phase 2 below 50% HP |
| 10 | Broodmother | 900 | Lays eggs that hatch unless destroyed, charge attack |
| 15 | Iron Colossus | 1300 | Three visible armor plates protect the core, ground slam, charge, volley |
| 20 | Storm Queen | 1050 | Radial volley, short dashes, electrical ground zones; more zones below 50% HP |
| 25 | Void Reaper | 1500 | Two illusions, telegraphed ground fractures; more fractures below 40% HP |

After round 25 the rotation continues, and each new lap raises boss HP and
damage by roughly 20&ndash;30% and gives the boss exactly one elite-like
trait. Every boss attack is clearly telegraphed (lines, circles, color
changes, audio) before it triggers.

## Sandbox mode

Sandbox is played on a persistent map, the "Wilderness" (3200×2200), split
into four regions each with its own enemy types and resources:

| Region | Enemies | Resource |
| --- | --- | --- |
| Meadow | Walker, Splitter, Field Medic, Berserker | Tree |
| Forest | Runner, Gunner, Sniper, Phase Hunter, Hive, Commander | Tree |
| Quarry | Tank, Charger, Juggernaut, Saboteur, Burrower, Siege Golem | Stone |
| Mine | Bomber, Shield Bearer, Grenadier, Reflector, Necromancer, Storm Mage | Mineral |

### Rounds, coins, and boss rounds

Sandbox is played in finite rounds, like Waves mode, but on the open map
with regions, resources, and buildings intact between rounds. Each round has
an enemy target (`6 + round × 2`, capped at 60) and a cap on enemies alive
at once (`6 + round ÷ 2`, capped at 18); enemies are always chosen from the
player's current region and scale in HP/damage/speed with the round number
just like in Waves. An enemy culled for being too far away is never counted
as killed &mdash; its slot is freed and a new enemy appears later, so a
round can never get stuck. Every 5th round (5, 10, 15, ...) is a **boss
round**: the next boss in the rotation appears as an extra target, and the
round only ends once the boss is defeated.

Killing real round enemies grants **coins** based on enemy type; elites
grant double and summoned units grant none. Coins are kept until a new game
is started. Once the round target and any boss are cleared, "ROUND N CLEAR"
is shown, followed by a **round bonus** (`5 + round × 2` coins), and then
the shop opens automatically.

**Shop:** a purchasable upgrade shop opens between rounds (also reachable
mid-round via `U` or the HUD button $). It shows 4&ndash;5 randomized
upgrades from the same pool as Waves mode's upgrades, with name, rarity,
current/next level, and price (increasing ~20% per level already bought);
"Max Level" is shown once nothing more can be bought. Two one-time
purchases per shop visit are also available: Field Aid (restores 30% of max
HP, 8 coins) and Shield Charge (+20 shield, 10 coins), plus "Reroll Offers"
(5 coins, max once per round). Between rounds, "Start Next Round" must be
pressed to continue; during a round, `U`/Esc closes the shop again. The
shop freezes the entire game world while open, and unused coins carry over
to the next round.

**Harvest and pick up:** hold `E` (keyboard) or the "INTERACT" touch button
near a resource (within ~60 world units) to harvest it over time &mdash; a
progress bar is shown. The Axe doubles harvest speed on trees; stone
requires a pickaxe, mineral requires a stone pickaxe. Resources respawn
after 90&ndash;180 seconds, never near the player or on a built spot. If a
placed block is the closest target instead, a single `E` press (or an
INTERACT tap) instantly picks up exactly one block of that type into
storage &mdash; no tool required, no waiting. A block destroyed by an enemy
never returns materials.

**Hotbar:** a row at the bottom shows owned tools (Basic Pickaxe, Axe, Stone
Pickaxe &mdash; unowned tools are gray and inactive) and every buildable
block (Wood Wall, Stone Wall, Reinforced Wall, Campfire, Spike Trap) with
the count owned. Clicking an owned tool equips it and leaves build mode;
clicking a block with a count &gt; 0 selects it and enters build mode
(clicking again exits build mode). Tools have no durability in this
version.

**Switch tool with the mouse wheel:** when the mouse is over the play
field, the wheel cycles between owned tools (pickaxe → axe → stone pickaxe
→ back around); unowned tools are skipped, and the wheel does nothing if
fewer than two tools are owned.

**Crafting:** a compact, non-modal panel in the top right &mdash; the
player can keep moving and shooting while it's open. Toggled with `C` or
the HUD button (⚒), collapsed by default on narrow screens. Recipe cards
show name, material cost, count already owned, and are disabled when
materials are missing or (for tools) already owned; unaffordable recipes
state exactly what's missing (e.g. "Requires 4 Wood and 8 Stone").

**Building:** `B` toggles build mode (HUD button ▦), or select a block
directly from the hotbar. Desktop: left-click places on a 40×40 grid with a
green/red preview. Touch: select a block and tap a free spot. Blocks can't
be placed on the player, enemies, resources, other obstacles, or in a way
that fully seals the player in. Bullets and explosions never damage built
blocks. A single `E`/INTERACT press picks a nearby block back up (see
above). Enemies that can't find a path may slowly attack the nearest built
block instead of getting stuck &mdash; a block destroyed this way returns
no materials.
The Campfire heals 2 HP/s within 90 units after four seconds without taking
damage. The Spike Trap damages nearby enemies every 0.7 seconds and loses
four durability per hit.

The pause menu, round banners ("ROUND N" / "ROUND N CLEAR"), the shop, the
quit confirmation, and game over always freeze the entire game world
(enemies, bullets, spawn/round logic, resource regrowth, harvesting,
sandbox time); the hotbar and crafting panel are non-modal on desktop; on
touch it freezes the world since the panel covers the movement controls.

## Upgrades and builds

After every cleared Waves round the game pauses and you choose one of three
options (click or keys 1&ndash;3). A free "Reroll" option (key R) gives
three new choices, but only once per upgrade screen. Every screen mixes one
offensive, one defensive/player, and one special or weapon-unlock option,
and shows a clear before/after preview of the actual effect.

### Rarities

| Rarity | Chance |
| --- | --- |
| Common | 70% |
| Rare | 25% |
| Legendary | 5% |

After round 10, 20, 30, and so on, at least one of the three options is
guaranteed to be Rare or Legendary.

### Synergies

Beyond common, rare, and legendary upgrades, there are five Synergy
upgrades that only appear once you've already invested in the right
combination of earlier choices:

| Synergy | Requires |
| --- | --- |
| Fragmentation | Explosive Rounds (level 2) + Multishot |
| Frost Nova | Freezing Ammo (level 2) + Explosive Rounds |
| Fortress | Reinforced Armor (level 2) + Round Shield |
| Gun Runner | Fleet Feet (level 2) + Quick Trigger (level 2) |
| Drone Commander | Weapon Drone (level 2) |

The build's dominant direction (e.g. explosive, rapid-fire, defense) is
shown in the side panel and affects which future choices are weighted
higher, so a build can feel cohesive rather than random.

Already-unlocked weapons, maxed-out upgrades, and healing at full HP are
never offered. Chosen upgrades, their rarity, and level are shown in the
side panel's history, and the build's active traits are shown in their own
side panel section that only lists what you actually have.

## Side panel

Next to the game console, live stats are shown for the player and the
current weapon, active traits, a list of unlocked weapons with keyboard
shortcuts, and a history of chosen upgrades. The panel is docked to the
side on wide screens and becomes a collapsible overlay on narrow
screens/mobile, so it never blocks the play field or the start button.

## Records

Highest score and highest round reached in Waves are saved locally in the
browser (`localStorage`) as two global records, not per map. Sandbox has
separate records for total real round enemies killed and active survival
time. Records are shown on the game over screen when broken.


## Technical structure

- `index.html` &mdash; page structure, HUD, overlays, minimap, and side panel.
- `styles.css` &mdash; all visual design (retro LCD device, fullscreen
  layout, camera/HUD overlay, responsive/collapsible panel).
- `maps.js` &mdash; map data (Depot/Ruins/Bunker): obstacles, spawn zones,
  player start, and theme, as plain data with no game logic.
- `enemies.js` &mdash; enemy data: types, behavior keys, HP/speed/damage,
  and unlock rounds, as plain data with no game logic.
- `upgrades.js` &mdash; upgrade data: every choice, tags, rarities,
  prerequisites, and draft weighting, as plain data with no game logic.
- `sandbox.js` &mdash; sandbox data: regions, resource types, recipes, and
  building blocks, as plain data with no game logic (`window.LCDDefender.Sandbox`).
- `game.js` &mdash; game engine: game loop, camera, controls, pathfinding,
  collision, weapons, enemy behaviors, rounds/difficulty budget, upgrade
  drafting, Sandbox mode (harvesting/crafting/building), audio, and record
  storage.

All five scripts share the `window.LCDDefender` namespace and load as
plain `<script>` tags (no ES module syntax), in the order
`maps.js → enemies.js → upgrades.js → sandbox.js → game.js`, which lets
the game run directly via `file://` with no server or build step.

The game loop runs as a single `requestAnimationFrame` loop started once
when the page loads. A new game fully resets enemies, bullets, particles,
obstacles, camera, pathfinding cache, all upgrades, weapons, and controls
&mdash; no new timers or event listeners are created, so the game can be
restarted any number of times without leaks.
