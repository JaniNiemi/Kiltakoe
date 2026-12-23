# Kiltakoe · The Ember Oath

Kiltakoe is a pixel-art party adventure built with Vue 3, Vite, and JavaScript modules. Choose a main questline, lead a party through generated main and side contracts, build a roster, and earn a path-specific Hero title.

## Run the Vue app

```sh
npm install
npm run dev
```

Open the local URL printed by Vite. Create a production bundle with `npm run build` and preview it with `npm run preview`.

## GitHub Pages

Pushes to `master` run the tests and publish the built `dist` directory to [Kiltakoe](https://janiniemi.github.io/Kiltakoe/) through GitHub Actions. Keep the Pages source set to GitHub Actions. Production and preview use `/Kiltakoe/` while development runs at `/`.

## Verify

```sh
npm test
npm run build
```

The Node tests cover the deterministic simulation, generation, pixel renderer, and audio configuration/event mapping. The production build checks the Vue application and its imports. Browser smoke testing, audio scheduling checks, and layout measurements are run directly in the main agent session; these checks do not replace listening to and evaluating the mix.

## Development debug tools

When running `npm run dev`, press **F3** to open or close the debug panel. The shortcut is only active in development. The panel includes deterministic **Leader AI**, which is off by default and overrides manual movement/dash only while enabled. The panel also provides explicit testing cheats for party invulnerability, reviving the party, downing the leader, defeating enemies, completing the current quest, and adding 100 gold or 15 fame in the guild. Fame updates the tier immediately. Existing offers stay in place until refreshed. Combat cheats are available only during an active quest. Debug completion uses the normal objective and exact one-time reward path, and starting a new run resets all debug flags. These tools are for testing, not additional normal player controls.

Under **Debug**, choose **Music** or **Sound effect** and press the adjacent **Play** button. The first three tracks are the final boss arrangements. Effects play in isolation. **Resume**, closing the panel or changing game phase restores game audio. The global mute still applies. Previewing audio does not pause combat.

## Sound

Sound is **on by default**. Browser autoplay rules require a user gesture, so music starts after the first click or keypress rather than during page load. Select **Sound on** on the left edge to mute music and effects together; select **Sound off** to enable them again. Pausing keeps the music playing.

The experimental tavern theme plays across the guild tabs. Append `?music=lute` to the game URL to compare the previous slower tune. Both are original Web Audio arrangements without ambient noise. Each of the 12 arenas has a different motif. Final encounters add a faster drum pattern and a choral theme. Recruitment, legendary purchases, class attacks, healing and quest outcomes have distinct cues. Busy encounters prioritize objectives and defensive movement.

## Play

Choose **New Game**, then select **The Dragon's Shadow**, **The Hollow Crown**, or **The Ember Cult** as your main questline. Your choice is fixed for that run and determines its main contracts, final antagonist, and Hero title. Back returns to the title without creating a run. **How to Play** opens the field guide. Use the mouse or arrow keys and Enter; Escape goes back. The sound toggle also works on the title screen.

You lead a party of adventurers who meet at the guild. Every guild tab shows the party gathered at a tavern table. Click the sword beside the title to compare the original layout, then **Show room** to restore the tavern. The choice lasts until you reload. Reduced motion skips the title fade and keeps the room still. Party level governs equipment requirements and party capacity. Each adventurer also has a separate level for unlocking skills.

Between quests, use the guild tabs to hire or dismiss adventurers, buy generated gear, reroll offers, and train at the dojo. Select a quest card, then press the framed Start Quest button in the center of the navigation bar; it stays disabled with an explanation until a quest is selected. Every board and reroll includes one main offer for your chosen line; other offers are side contracts. Main difficulty is level-banded as Proposed tuning, and main milestones occur at quests 3, 6, 9, and 10. Complete 10 main quests to unlock the final boss and close the normal board. Side contracts pay their full displayed Gold/Fame and normal XP, then add 1 Peril. The header and board show main progress, current Peril, and the next consequence before you accept side work. Proposed starting rules empower the final boss at 4 and 8 Peril; 10 Peril causes a kingdom-falls terminal result and full reset. Every offer shows one exact Gold value and one exact Fame value, never a range, and completion pays those stored values once. Normal completion requirements scale by difficulty as initial playtest tuning: Recruit contracts require 10 kills, 3 relics, or 15 seconds; Veteran contracts require 15 kills, 5 relics, or 25 seconds; and Elite contracts require 25 kills, 8 relics, or 40 seconds, depending on quest type. The final boss remains a single-target objective. Guild screens fit the desktop viewport without page scrolling. Gold pays for purchases and training; fame unlocks higher tiers. A run resets after a whole-party wipe or kingdom falls.

In Roster, select a companion, one of their eight gear slots, and an inventory item. Numbers on gear slots count matching items in the bag. Select a slot to compare the equipped item with an inventory item. An exclamation mark flags a requirement mismatch. Choose Equip or Replace to apply the change. Hero and slot selections persist across tabs. The Stat guide button explains Might, Agility, Spirit, and Intellect, including their per-point bonuses.

The Oathleader gains one automatic skill per character level. Ember Slash, Life Aura, Rally Ward, Oathguard and Sunbolt unlock in that order. Life Aura pulses every three seconds, restoring up to three HP to each living party member within 32 pixels, including the leader. A dashed green ring signals recovery. At 65% HP or less on anyone within 36 pixels, Rally Ward automatically gives every living party member in that circle a blue shield for 3 seconds. Each shield blocks one hit. Dodging preserves it. Cooldown is 14 seconds. Brutes lock onto a reachable landing point before charging. Dodge sideways out of the dotted path and the red landing circle.

Companion classes keep their level 1 and 3 skills and gain one automatic capstone at character level 5: Vanguard **Challenge** taunts nearby minions when packed and grants limited personal protection; Mender **Chain Mend** chains capped healing between wounded living allies; Arcanist **Star Snare** damages and slows clustered enemies; Ranger **Piercing Shot** needs Hunter's Mark and a lined-up second target; Rogue **Knife Fan** retaliates when surrounded. Caps apply after critical and mark bonuses, bosses take reduced capstone damage and resist control, and Chain Mend cannot revive or overheal. Dojo and Roster skill tooltips explain the exact triggers and cooldowns; numeric tuning remains provisional pending balance review.

The Dojo shows each hero’s level and automatic skill unlocks. On the result screen, expand Reward details to see the base payout and variation.

At Merchant, every bagged item has a Sell button showing its exact resale value: 40% of purchase price rounded down, with a 1-gold minimum for priced items and 0 for zero-price items. Selling removes the item and pays once; trying to sell the same item again fails. Equipped items cannot be sold directly. This frees space in a full 12-item bag while preserving the risk of buying gear for a future recruit.

Quest gold has increased by about 14% on average. Common gear offers small, inexpensive upgrades while you save for recruits. A level-one Common ring with +1 Might costs 16 gold.

Starting at 15 fame, the merchant can offer orange Legendary items. Each costs 240–300 gold and grants three strong bonuses. For example, Oathbreaker costs 300 gold for +18 damage, 20% critical chance and 35% skill power. Selling it returns only 120 gold. These prices and bonuses are initial playtest values.

During action phases, move with WASD or the arrow keys. Space performs a defensive dash, and P or the on-screen Pause button pauses. The full map scales to the available viewport space. The leader and companions attack and use their unlocked class skills automatically; there is no manual damaging nova. Living companions use compact direction-aware formation as a fallback. In combat, vanguard and melee allies approach the closest reachable enemy, while mender, arcanist, and ranger allies locally move away from nearby threats. While the leader lives, every living companion is hard-clamped inside a dedicated player circle (currently 40px) after movement and class skills, and followers speed up to keep up, including during dashes. The faint ring around the leader shows only basic attack range (currently 38px); it is not the companion boundary, so allies may react outside that visible ring while remaining inside their own circle. The vanguard carries a spear, and the rogue throws daggers. Twelve original pixel-art scenes are selected from the quest and active storyline.

Relic quests show one relic at a time; the next appears 2 seconds after collection. If the leader falls while a companion lives, the companions pursue the objective autonomously, including relic collection, while player movement and dash are unavailable. Defeat requires a whole-party wipe. Normal success after leader loss preserves the down state on the result screen, then returning to the guild revives everyone at full HP and restores control. The final boss declares a path-specific Hero title and shows a party-aware epilogue, including conditional leader revival. Victory is terminal with no post-game farming or persistent unlocks; **Choose questline** returns to selection for the next run.

The action scene uses original dark fantasy pixel art with hard-edged shading and nearest-neighbor scaling. All 12 arenas use muted floors and shaded scenery. Enemy shots have dark outlines and bright highlights. Party members flash and briefly lean when hit. Their feet and collision positions stay fixed during the effect. See `DESIGN.md` for the confirmed rules, provisional balance values, and open design questions, and `AGENTS.md` for project workflow and architecture instructions.

## Reading the fight

Small numbers show normal damage in ivory, critical hits in gold, incoming damage in red and healing in green. A faint red border warns when the leader has at most a quarter of their health. A dotted path shows a brute's charge direction. Watch for an exclamation mark before a ranged attack or boss volley and leave red impact zones before they fill.

A dash leaves a short gold afterimage. Heavy hits briefly pause the action and nudge the view by one internal pixel. The system preference for reduced motion disables these two impact effects and keeps the low-health border steady.
