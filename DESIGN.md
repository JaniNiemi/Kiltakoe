# Kiltakoe Design

## Document status

This is a working design document for the next version of Kiltakoe. It records decisions so that later implementation work does not silently change the game's direction.

Status labels used below:

- **Confirmed**: explicitly requested or approved by the project owner.
- **Proposed**: a recommended default that still needs owner approval.
- **Open**: unresolved; do not treat a proposed answer as settled.

The repository contains the Vue vertical slice; the unused classic-script prototype was removed with owner approval. Confirmed decisions are the implementation baseline; Proposed and Open entries remain unsettled.

## 1. Vision

Kiltakoe is a fantasy adventure inspired by D&D-style classes, party building, levels, and equipment. The player leads a group of adventurers. The guild provides contracts and a place to rest between quests.

The game has two connected play modes:

1. **Action phases** inspired by Vampire Survivors: the player moves around and avoids enemy attacks while the leader and companions attack automatically.
2. **Guild phases** inspired by Slay the Spire: the player chooses among randomly generated quests, manages the roster, buys equipment, hires adventurers, and decides how to invest limited resources.

The intended appeal is the combination of moment-to-moment survival, party composition, build crafting, and meaningful economic risk. Random offers should create adaptation and interesting trade-offs, not remove the player's ability to make informed decisions.

## 2. Confirmed design choices

| ID | Decision | What is settled |
| --- | --- | --- |
| D-01 | Player fantasy | The player leads an adventuring party that uses the guild’s services. The guild is a meeting place between contracts. Shared progression is called party level and party XP. The setting and characters take inspiration from D&D. |
| D-02 | Action-phase role | The player controls movement and a defensive dash while the leader and companions auto-attack. Damaging manual attacks are removed. Dash timing and invulnerability have a confirmed vertical-slice baseline in section 5A; additional utility input remains open. Class skills are automatic AI behaviors under D-19. |
| D-03 | Companion classes | The party is built from classed characters with different combat roles. |
| D-04 | Quest selection | Between action phases, the player chooses from 2 or 3 randomly generated quests on the guild quest board for the current concise scope. |
| D-05 | Quest rewards | Each quest offer stores and displays one exact generated Gold value and one exact Fame value, never a range. Difficulty and bounded seeded variation determine those values. Completion pays the stored values once without another random roll; the result screen may explain base plus variation. |
| D-06 | Between-quest spending | Earned gold can be spent on new adventurers and equipment for party members. |
| D-07 | Equipment slots | Each character has a weapon, boots, chest armor, gauntlets, helmet, necklace, and two ring slots. The original seven slots are retained and an eighth weapon slot was approved for staves and other weapons. |
| D-08 | Random offers | Hireable characters and equipment are randomly generated. A particular class, such as a healer, must not be guaranteed on a particular round. |
| D-09 | Speculative purchases | A powerful rare item can appear before a compatible character is available. For example, the player may buy a rare wizard staff and wait for a wizard, or skip it. |
| D-10 | Level unlocks | As the player gains levels, higher-level characters and better equipment become available between rounds. The exact leveling and unlock rules are open. |
| D-11 | Dojo | A dojo upgrades party-member levels using gold only. Training should be fairly expensive, creating a choice between improving current members and replacing them. |
| D-12 | Roster turnover | Dismissing or kicking out party members and hiring replacements is an intended strategic option. |
| D-13 | Run reset | For the current scope, a whole-party wipe or maximum Peril ends the run and resets everything. Leader loss alone does not end the quest while a companion lives. Persistent cross-run unlocks may be considered later, but are not part of the current design. |
| D-14 | Class and stat rules | Use original classes and a small stat system inspired by D&D, not the full D&D ruleset. Each class has level-unlocked skills; companion level-5 capstones are settled by D-44. Other exact class/stat list and skill details are open; activation is settled by D-19. |
| D-15 | Variable party cap | The party starts at 2 total characters (the leader plus one companion) and can grow to 5 total characters (the leader plus four companions) through player levels. The exact level thresholds are open. |
| D-16 | Questline run length | A run requires 10 completed main-questline contracts by default, followed by the final boss. Optional side contracts are bounded by Peril rather than a fixed total-quest count. The required amount is data-driven per questline so future lines can vary it. |
| D-17 | Paid rerolls | Both quest boards and shops can be rerolled with gold. The price escalates after each reroll in a hub; the base price, reset timing, and any limits are open. |
| D-18 | UI technology | Vue 3 with Vite and JavaScript ES modules is the confirmed application stack. The offline requirement remains open. |
| D-21 | Pixel-art presentation | Original 16-bit-style fantasy pixel art is confirmed: a 480x270 internal canvas, 16-pixel tiles, small sprite matrices, a limited palette, and nearest-neighbor scaling. |
| D-22 | Viewport-first interface | Party management and combat keep primary content and controls visible without page scrolling at the verified desktop sizes. Quest cards only select and align to the same top edge even when content heights differ; one framed Start Quest button sits in the center of guild navigation and explains its disabled state. Companion selection keeps eight gear slots and filtered inventory adjacent. Essential instructions must not be hidden to make content fit. |
| D-19 | Class-skill activation | Level-unlocked class skills trigger automatically through AI rather than requiring additional player input. Exact triggers, cooldowns, and targeting rules remain Proposed including the level-5 effects under D-44. |
| D-20 | Story selection | The player explicitly selects the main questline before run creation and cannot change it during that run. The initial Dragon, Necromancer, and Cult villains are independent. This replaces the former first-two-quest weighting rule; scene-weight values remain Proposed. |
| D-23 | Party continuity | Living companions follow stable, direction-aware role formation and retain automatic attacks and skills. While the leader lives, front-line roles approach the closest reachable enemy and backline roles locally kite nearby threats inside a dedicated hard player circle, returning to formation when no threat is near. Actual living-companion positions are constrained after movement and again after skills; the visible basic-attack ring is not this boundary. After leader loss, living companions pursue the objective autonomously and player movement/dash are unavailable. Quest defeat occurs only on a whole-party wipe; maximum Peril separately ends the run under D-42; objective success wins an exact same-checkpoint tie. Normal success preserves down flags on the result screen, then returning to the guild revives everyone at full HP and restores player control. |
| D-24 | Quest-driven scenes | Combat uses 12 original pixel-art scenes: `sewer`, `cave`, `hallway`, `castle-hallway`, `dragon-den`, `necromancer-main-room`, `cultist-ritual-room`, `forest`, `graveyard`, `arcane-library`, `sunlit-ruins`, and `mushroom-grotto`. Quest type, tier, tags, and revealed active story influence selection. Dragon, necromancer, and cult bosses use `dragon-den`, `necromancer-main-room`, and `cultist-ritual-room` respectively. Weight values remain Proposed. |
| D-25 | Sequential relics | Relic quests show one relic initially and at most one at a time. After collection, the next appears after a delay; the first vertical slice uses 2 seconds, with final tuning subject to playtest. Any living party member can collect by contact, including autonomous companions after leader loss. |
| D-26 | Combat readability | The living leader has a faint dashed basic-attack range ring; it is not the companion movement boundary. The vanguard visibly uses a spear and the rogue throws daggers. Skill AoE radii are independent of basic attack range. Numeric class and enemy ranges are Proposed pending playtest in section 5B. |
| D-27 | Difficulty-scaled objectives | Normal clear, collect, and survive quests store lower completion requirements for Recruit and higher requirements for Elite, with Veteran between them. Exact tier values are Proposed in section 5B. No additional enemy-toughness scaling was added in this revision, and the final boss remains a single-target objective. |
| D-28 | Gear resale | Players can sell unwanted items directly from the shared inventory at the merchant. Resale pays 40% of purchase price rounded down, with a 1-gold minimum for priced items and 0 for zero-price items. Equipped items cannot be sold directly. Removing the item precedes its exact one-time payout, so selling the same ID again fails. This preserves speculative-purchase risk while preventing a full-bag lockout. |
| D-29 | Development debug tools | F3 toggles the hidden debug panel in Vite development mode. There is no on-screen launcher. Leader AI is deterministic, opt-in, default off, and overrides manual movement/dash only while enabled by feeding the ordinary simulation input path. Debug cheats are explicit, with guild-only gold and fame grants and combat-only encounter commands. Audio previews are available in every phase without changing the run. Quest completion uses the normal objective and exact one-time reward path. New runs reset debug flags, and production does not render the menu. |
| D-30 | Actor art and hit feedback | Keep the 16-bit pixel grid. Distinguish allies, enemies and bosses with dark-fantasy silhouettes and hard cel-shaded light bands. Living party members briefly lean with the damage flash to make hits legible without moving hitboxes. |
| D-31 | Legendary gear | Expensive, high-impact merchant items compete with hiring and several smaller upgrades for the same gold. Existing bag, compatibility, equipment and resale rules apply. |
| D-32 | Close formation | Keep living companions closer to the leader to make dodging more predictable and improve front-line survivability. Retain the D-23 role behavior, leader-down autonomy and separate attack ring. Numeric tuning remains Proposed. |
| D-33 | Arena readability | Extend the dark fantasy cel shading to all 12 arenas. Keep floors muted, concentrate detail around the edges and separate hostile shots from the background. Scenery remains decorative. |
| D-34 | Early purchases | Increase quest gold modestly and make Common equipment cheaper with smaller bonuses so players can upgrade while saving for recruits. Preserve fame, hiring costs and the Legendary trade-off. See section 5B for provisional numbers. |
| D-35 | Visual guild interface | Reduce repeated instructions and use original dark fantasy pixel icons, story illustrations and the combat portraits in the guild. Keep objective amounts, prices, restrictions, stat explanations and exact payouts accessible. Clicking a card selects it. Only the central Start Quest control launches it. |
| D-36 | Sword favicon | Replace the letter-H favicon monogram with an original 16×16 pixel-art sword while retaining the existing frame and limited palette. This is a browser-identity change only and has no gameplay or layout effects. |
| D-37 | Placeholder audio | Simple original procedural Web Audio music and sound effects are confirmed for the current vertical slice: distinct loops for the guild, all 12 scenes, victory and defeat, plus effects for UI/actions, hits, party damage, healing, skills, dashes, relics, and quest outcomes. Audio is on by default, with one global Sound on/Sound off mute control in every phase. Browser autoplay rules require the AudioContext to remain uninitialized until the first click or keypress, which then starts the current music. These are iterable placeholders, not a final mix; pausing gameplay leaves music playing. Final volume, mix, accessibility, and whether to replace synthesis with recorded assets remain Open. |
| D-38 | Sound and combat feedback | Expand D-37 with a lute-led guild theme, scene arrangements, a boss chant, class and gear cues, and brief hit feedback. Keep threats legible in a full party by prioritizing enemy shots, limiting simultaneous numbers and sounds, and using small pixel effects for skills, dashes and deaths. Heavy hits can briefly stop action and shift the view. Respect reduced motion. Combat rules, hitboxes, seeded rolls and the global audio mute control remain unchanged. Mix and effect strengths are initial tuning. |
| D-39 | Main menu | Start on a title screen. New Game opens main-questline selection before run creation; Back returns to the title and the field guide remains available. Keep menu navigation outside the simulation. Terminal New Run returns to questline selection. |
| D-40 | Questline commitment | Dragon, Necromancer, and Cult are the initial independent main questlines. The chosen line is fixed for the run and determines its main offers, progress, scenes, final antagonist, and Hero title. Definitions are data-driven so additional lines can be added without changing the core rules. |
| D-41 | Main progress and side contracts | A questline defaults to 10 required main completions. Main offers use generated clear, collect, or survive objectives with authored milestones at quests 3, 6, 9, and 10. Every board and reroll guarantees at least one main offer; its difficulty is level-banded with bounded variation as Proposed tuning. Other lines appear only as side contracts, pay their full displayed Gold/Fame and normal XP, and never advance their own main tracks. |
| D-42 | Peril | Each completed side contract adds 1 Peril; main contracts and rerolls do not change it, and main contracts never reduce it. The current value and next consequence are visible before accepting side work. Proposed starting values add clearly announced final-boss modifiers at 4 and 8 Peril; 10 causes a distinct kingdom-falls terminal result and full run reset. Side-contract rewards are paid through the normal exact one-time path before this ending is applied. |
| D-43 | Hero recognition | Defeating the selected final antagonist declares the player a Hero with a path-specific title and a party-aware epilogue, including the conditional leader-revival text. The normal board closes when the boss unlocks, victory remains terminal with no post-game farming or persistent unlocks, and New Run returns to questline selection. |
| D-44 | Companion level-5 capstones | Owner approved one original automatic capstone for each of the five companion classes at character level 5, in addition to existing level 1/3 skills. Specific mechanics and values are proposed in section 5B. |

### Presentation trial · pending owner review

All guild tabs share one full-screen tavern to keep the party visible across activities. Roster and Merchant use wider panels to fit full inventories. Dojo adapts to party size. The sword in the header hides the scene for comparison. Fame adds keepsakes on the mantel. A brighter tavern arrangement accompanies the visit, with the old lute theme available through `?music=lute`. The trial adds no progression or ownership mechanics. Review visual density and the mood of the music before adopting either permanently.

## 3. Target core loop

```text
Main menu
  -> Main questline selection
  -> Guild hub
  -> Quest board (always includes a main offer)
  -> Select main or side contract
  -> Action phase
  -> Results, rewards, and any Peril consequence
  -> Party management
  -> Next quest board or final boss
  -> Hero recognition or kingdom-falls reset
```

### Guild hub

The hub is the between-quest decision space. It provides access to the quest board, roster, merchant, and dojo. The player should be able to inspect a character's class, level, stats, skills, equipment, and compatibility before committing resources. Both the board and shop offer rerolls for escalating gold prices.

### Quest board

The current scope generates 2 or 3 quest offers. Each offer communicates quest type, objective, difficulty, expected length, enemies or modifiers, and one exact generated Gold value and Fame value. Rewards are never displayed as ranges. Current quest types, difficulty tiers, and the reward formula are confirmed in section 5A; future modifiers remain open.

The current run requires 10 main-questline completions by default, followed by the final boss. Side contracts can provide additional resources and lore, but each adds Peril; the normal board closes once the boss unlocks. Future questlines can configure a different required amount.

### Story direction

The initial campaign antagonists are a threatening dragon, an evil necromancer, and a demon-worshipping cult. They are independent villains rather than facets of one shared secret. The player chooses one main questline before the run and keeps it for that run. Generated main contracts carry the selected line's story milestones; contracts from the other lines are optional side work that pays normal rewards but advances Peril for the selected villain.

### Action phase

The player moves the leader through an arena or encounter and avoids telegraphed danger. A defensive dash is available; damaging manual attacks are not part of the approved control scheme. The leader and living companions select targets and attack automatically according to their classes, stats, equipment, skills, and AI behavior.

Each companion class has level 1/3 skills and the D-44 level-5 capstone, while the leader retains five level-by-level skills; all trigger automatically through AI rather than additional player input. Existing tuning remains provisional in section 5B, with D-44 capstone conditions and values Proposed. Living companions use stable, direction-aware role formation as a fallback while the leader lives. During combat, front-line roles approach the closest reachable enemy and backline roles locally kite nearby threats inside a dedicated hard player circle, returning to formation when no threat is near. Actual living-companion positions are constrained after movement and again after skills; the visible basic-attack ring is not this boundary. After leader loss, living companions pursue clear, collect, survive, or boss objectives autonomously; player movement and dash are unavailable. Quest defeat occurs only on a whole-party wipe, and objective success wins an exact same-checkpoint tie; maximum Peril separately causes the kingdom-falls run ending under D-42. Relic quests show one relic at a time, with the next appearing 2 seconds after collection in the first vertical slice. Future companion positioning, focus-target controls, and additional utility input remain open.

### Results and rewards

A completed quest pays the exact gold and fame stored on its offer, based on difficulty with a bounded seeded component resolved during generation. Fame is an unlock resource rather than a spending currency in the current scope; gold pays for hires, equipment, rerolls, and dojo training. The results screen shows the total earned and may explain base reward, variation, and level or unlock progress. Completion never rolls a second reward.

Normal success after leader loss preserves down flags on the result screen; returning to the guild revives everyone at full HP and restores player control. Main and side contracts both pay their exact displayed Gold/Fame and normal XP once. Completing a side contract then adds 1 Peril; reaching the proposed maximum of 10 replaces the normal result with the terminal kingdom-falls ending after that payout. A whole-party wipe also resets the run and its resources. The final boss declares a path-specific Hero title with a party-aware epilogue and conditional leader revival. Victory is terminal with New Run returning to questline selection, no post-game farming, and no persistent unlocks. Future campaigns, saves, and persistent progression remain open.

### Party management

Before the next quest, the player can:

- Hire a randomly offered adventurer.
- Dismiss a current companion.
- Buy randomly offered equipment, including equipment that is not immediately usable.
- Equip, replace, or move gear between compatible characters.
- Train a party member at the dojo using gold.
- Pay for approved rerolls.
- Review level and fame unlocks and choose the next quest.

## 4. Historical prototype notes

The removed classic-script prototype informed the Vue redesign but is not part of the current repository or rules baseline. Its fixed stages and offers, single-item equipment, role-based identity, manual damaging nova, and separate reward paths were replaced by the confirmed systems below. The current implementation is exclusively the Vue app described in section 8A.

## 5. Proposed defaults requiring approval

These are starting points for discussion, not settled decisions:

- Use seeded random generation for reproducible runs and tests. Random offers should be weighted by level and rarity, but no particular class should be guaranteed on a fixed round.
- Allow incompatible equipment to be purchased and stored, subject to an inventory limit, so speculative purchases like the rare wizard staff are possible.
- Make the two ring slots independent and allow their effects to stack unless a specific item says otherwise.
- Make dojo costs rise with the character's current level and make training meaningfully more expensive than an equivalent normal reward.
- Return a dismissed character's equipment to the shared inventory rather than destroying it, unless the owner prefers a dismissal penalty.

## 5A. Confirmed vertical-slice defaults

These values are **Confirmed** by owner approval of the full preset. They are the implementation baseline for the first playable vertical slice. Later balance or rules changes must be recorded here rather than made silently.

### Stack and presentation

- Use Vue 3, Vite, and JavaScript ES modules. Use npm scripts for development, production builds, and Node's built-in test runner; do not add TypeScript in the first migration.
- Use original 16-bit-style fantasy pixel art: a 480x270 internal canvas, 16-pixel tiles, small sprite matrices, a limited palette, and nearest-neighbor scaling. Vue owns the surrounding interface; canvas owns the action scene.

### Classes and action

- Keep a fixed Oathleader and add five original companion classes: Vanguard, Mender, Arcanist, Ranger, and Rogue. Allow duplicate classes with unique adventurer IDs.
- Use four small stats: Might, Agility, Spirit, and Intellect, generated in the 1-5 range. Class bases and equipment derive HP, damage, healing, movement, attack rate, and skill power.
- Give each companion class three automatic skills, unlocked at character levels 1, 3, and 5 under D-44; the fixed Oathleader retains its five level-by-level skills. Use nearest-target and role-based AI; no manual damaging ability.
- Use a 0.18-second dash with a 1.8-second cooldown and 0.28 seconds of invulnerability. P pauses.
- Living companions use stable, direction-aware role formation as a fallback and retain automatic basic attacks and unlocked skills. Vanguard/tank slots are ahead, melee slots ahead or flanking, and healer/caster/ranged slots behind. During leader-alive combat, front-line roles approach the closest reachable enemy and backline roles locally kite nearby threats. Combat targets and actual living-companion positions are constrained to a dedicated hard player circle, with the actual-position clamp applied after movement and again after skills; no-threat targets return to the base formation. Movement and dash direction rotate that formation; basic-attack facing does not. Followers catch up during normal movement and dashes. Downed allies retain their role ranks so remaining slots do not reshuffle. Exact formation offsets, catch-up speeds, and combat-positioning values are Proposed in section 5B.
- Leader loss does not fail the quest while a companion lives. Living companions switch to objective-aware autonomous AI, and player movement/dash are unavailable. A living leader continues solo when every companion is down. Quest defeat occurs only on a whole-party wipe; maximum Peril separately ends the run under D-42; objective success wins an exact same-checkpoint tie, and earlier resolved outcomes cannot be reversed.
- Normal quest success preserves down flags through the result screen. Returning to the guild revives everyone at full HP with `down: false` and restores player control. The continuation message is `Leader revived. The run continues.`
- The final boss remains a terminal victory with New Run returning to questline selection. Do not add a post-game board, farming, or persistent unlocks. Declare a path-specific Hero title and show a party-aware epilogue, including conditional revival text if the leader was downed.
- Show a faint dashed ring around the living leader using the current basic attack range, not a skill radius. Give the vanguard a visible spear and the rogue thrown-dagger projectiles. Skill AoE radii remain independent of basic range.

### Progression and economy

- Separate player levels from character levels. Player XP comes from quests, with level thresholds `[0, 25, 60, 110, 175, 255, 350]` for levels 1-7. Party cap is `min(5, 2 + floor((playerLevel - 1) / 2))`.
- Character levels range from 1-5. Quests grant character XP; the dojo grants one direct level for `60 * currentLevel` gold, capped at level 5.
- Fame tiers begin at 0, 15, 35, and 60 fame and unlock higher hire and equipment tiers. Player level also gates equipment level requirements.
- Start with 60 gold, the leader, and one random level-1 companion. Offer three hires and four shop items per hub, with a 12-item shared inventory.
- Price hires from class, level, and stats using `35 + 25 * level + 3 * totalStats` gold.
- Rerolls cost `10 + 10 * previousRerollsInHub` gold. Boards and shops share the hub reroll counter, which resets after each quest.

### Quests and story

- Use data-driven questline definitions with a default of 10 required main completions followed by the final boss. Offer 2 or 3 quests per board using clear, collect, and survive objectives, and always include at least one offer for the selected main questline, including after rerolls. Main progress advances only on successful completion of that line's contracts; authored milestones occur at main quests 3, 6, 9, and 10. Other lines are side contracts with full normal rewards and no main-track progress. Once the required main progress is reached, replace the normal board with the selected final boss.
- Use difficulty tiers 1-3. Normal clear, collect, and survive requirements scale by tier as confirmed in D-27; exact values are Proposed in section 5B, and the final boss target remains 1. The original preset base rewards are `20 + 15 * difficulty + 2 * questIndex` gold and `3 + 2 * difficulty` fame, with a bounded random variation from -20% to +20%, rounded and clamped to at least 1. The owner later requested a slight gold increase; the current base-gold multiplier is Proposed tuning in section 5B. Fame, variation bounds, and seeded draw order are unchanged. Resolve and store exact `reward.gold` and `reward.fame` values once during offer generation. The board shows those single values, never ranges, and completion pays them once without consuming another reward roll. Result details may show base and variation.
- Tag quests as dragon, necromancer, or cult, but select the main line explicitly before run creation rather than through story weights. The chosen line is fixed for the run and determines the final boss variant. Track `mainProgress` separately from `questIndex`: `questIndex` remains the total completed-contract count for reward scaling, while `mainProgress` alone drives story unlocks and existing encounter scaling. Side contracts therefore add their explicit Peril cost without silently increasing normal enemy toughness. Main-offer difficulty uses a level-banded rule with bounded variation; its exact formula is Proposed in section 5B.
- Use the 12 canonical scenes listed in D-24. Select once in `startQuest()` and assign the same ID to `activeQuest.sceneId` and `combat.sceneId`. Normal selection uses type/tier eligibility plus base, picked-quest-tag, and selected-main-questline weights; scene-weight values are Proposed in section 5B. Use a local RNG derived from `state.seed + quest.id` so scene selection does not consume gameplay RNG or change rewards/enemy spawns. Boss scenes are fixed by the selected line: dragon -> `dragon-den`, necromancer -> `necromancer-main-room`, cult -> `cultist-ritual-room`.
- Track Peril from completed side contracts only. Pay the contract's exact stored rewards and normal XP through the existing one-time completion path, then add 1 Peril. Proposed starting thresholds empower the final boss at 4 and 8 Peril; 10 causes the distinct kingdom-falls terminal result and full reset. Main contracts and rerolls leave Peril unchanged. Only the final boss receives these Peril modifiers; ordinary enemies retain their existing scaling based on `mainProgress`.
- Relic quests create one visible relic and keep later pre-generated positions in a hidden queue. After pickup, wait 2 seconds before revealing the next queued relic; never exceed one visible relic or respawn after the target. Preserving the original position draws keeps the seeded enemy sequence unchanged. Autonomous companions seek and collect both initial and delayed relics after leader loss. The 2-second value is initial tuning subject to playtest.

### Equipment

- Implement weapon, boots, chest, gauntlets, helmet, necklace, ring 1, and ring 2 as independent slots. Ring items fit either ring slot and their effects stack; staves and other weapons use the weapon slot.
- Generate item instances with rarity, level requirement, class restriction, price, and instance-level affixes. Include a rare Arcanist staff that can appear before an Arcanist is hired.
- Allow incompatible purchases with a warning. Check class, level, and slot compatibility on equip; returned or replaced gear goes back to the shared inventory.
- Sell unwanted bagged items from the merchant using the shared `itemSellPrice()` helper for both the displayed value and engine payout. Apply the confirmed D-28 rate and one-time removal rule; equipped items are not sold directly.

### Verification

- Test generation bounds, difficulty-scaled objectives, exact stored reward consistency, reroll escalation, party-cap growth, hiring and dismissal, all eight equipment slots, selling and full-bag recovery, dojo transactions, automatic skills, formation/combat positioning/autonomous AI, whole-party wipe/tie handling, revival, sequential relic timing and AI pickup, scene coverage, questline selection/main progress/guaranteed boards and rerolls, exact side rewards/Peril thresholds/kingdom-falls, final-boss modifiers/Hero epilogues, and run reset with Node tests. Run the Vue production build and browser smoke checks after integration.

### Development verification

- The debug menu renders only with `import.meta.env.DEV` and starts collapsed. `state.debug` defaults both flags to off, and `newRun` resets them. Normal manual input is unchanged while leader AI is off.
- Leader AI lives in `combat.js`, consumes no RNG, and generates ordinary movement/dash keys inside `tick()`. Vue only dispatches the toggle; the AI does not change stats, attacks, rewards, or the approved normal control scheme.
- `debug.js` owns the explicit `leaderAI`, `invulnerable`, `reviveParty`, `downLeader`, `defeatEnemies`, `completeQuest`, `addGold`, and `addFame` commands. Combat commands require an active quest. The guild-only grants share `DEBUG_GOLD_GRANT` (100) and `DEBUG_FAME_GRANT` (15) between UI and simulation. Fame leaves existing offers and RNG untouched.
- Debug completion sets the current objective through the existing combat helpers and uses the normal `checkObjective()`/`completeQuest()` path, preserving exact stored Gold/Fame values and one-time payout. Defeating enemies likewise uses the normal damage/kill path.
- Tests must cover debug defaults/reset, invalid commands and phases, manual-versus-AI input, RNG-free AI movement, ordinary dash behavior, initial and delayed relic collection, invulnerability, leader-down/revival and whole-party wipes, enemy defeat, exact payouts for every objective, and a live AI clear quest. Browser checks must cover the open/closed panel at every verified desktop size and confirm production does not render it.

## 5B. Provisional content tables pending review

The following values were needed to make the first vertical slice playable, but were not separately approved in the preset. They are **Proposed** implementation content, not confirmed long-term balance decisions:

- The existing level 1/3 skill names, effects, cooldowns, and AI triggers in `src/game/config.js` are provisional content for the six playable classes. D-44 confirms the automatic level-5 unlock. The mechanics below are proposed for playtesting.
- Normal quests award `15 + 5 * difficulty` player XP and `10 + 5 * difficulty` character XP. The final boss awards 50 player XP and 40 character XP.
- The roster Stat guide documents the current derived-stat coefficients; their final balance remains Proposed with these tables. Per point above 1: Might gives +2 damage; Agility gives +4 movement speed and +6% attack speed; Spirit gives +8 max HP and +2 healing power; Intellect gives +12% skill power and +1 healing power. Class bases, character level, and equipment affixes also affect final values.
- The owner requested difficulty-scaled completion requirements. Current Proposed values are Recruit: 10 kills, 3 relics, or 15 seconds; Veteran: 15 kills, 5 relics, or 25 seconds; Elite: 25 kills, 8 relics, or 40 seconds, depending on quest type. The final boss remains a single-target objective. This revision adds no enemy-toughness scaling; existing enemy stats and AI tuning remain provisional.
- Current base gold is `Math.round((20 + 15 * difficulty + 2 * questIndex) * 1.25)` before seeded variation. The proposed change from 1.10 to 1.25 raises base gold about 14% before rounding. Fame, variation bounds, seeded gold-then-fame draw order, and exact one-time payout are unchanged.
- Direction-aware formation geometry is Proposed initial tuning. `(forward, side)` slots are tank: `(26,0)`, `(24,-24)`, `(24,24)`, `(-24,0)`; melee: `(15,-14)`, `(15,14)`, `(4,-29)`, `(4,29)`; back: `(-20,-20)`, `(-20,20)`, `(-38,-11)`, `(-38,11)`. These compact slots preserve leader/ally sprite separation inside the current hard circle, keep the first vanguard and rogue in front, and keep backline roles behind.
- Follower catch-up is Proposed initial tuning: the distance-based multiplier starts at 1.25x and caps at 4x; during a leader dash, follower speed is at least 1.2 times leader dash speed. Post-leader-down autonomous movement uses normal actor speed. Movement and dash direction rotate formation; attack facing does not.
- Live-leader combat positioning is Proposed initial tuning: a 40px radial hard player circle; tank/melee notice ranges of 180px/120px from the actor; front-line standoff of `max(16, actor.range * 0.82)` with engagement only when the enemy is within circle radius plus attack range from the leader; and backline safe range of `clamp(actor.range * 0.82, 64, 112)` with a 40px local push cap and deterministic cardinal fallback when walls block clearance. Constraints apply to targets and actual living-companion positions, with the actual-position clamp applied after movement and again after skills so zero-speed actors and dash skills cannot escape. The visible leader basic-attack ring remains independent and unchanged. No-threat targets return to the compact base formation; post-leader-down autonomous AI and downed actors remain exempt, and movement consumes no RNG.
- Rarity weights by fame tier are `[70, 25, 5, 0, 0]`, `[34, 35, 20, 5, 6]`, `[15, 30, 35, 10, 10]`, and `[8, 20, 37, 20, 15]` for common, uncommon, rare, epic and legendary. The shop has a 12% chance to include the rare Arcanist staff.
- Vanguard and Rogue start from 190 and 125 base HP respectively. Party hit feedback leans up to two pixels over the 0.16s flash.
- Legendary items use one named bundle per slot type with three fixed bonuses and a fixed 240–300 gold price. Each instance still rolls its own requirements. The seven bundles and prices in `src/game/generator.js` are playtest values.
- Common gear uses a proposed 0.70 scale on generated bonuses before rounding and a 0.80 multiplier on the resulting price. Integer bonuses still grant at least one point. Explicit bonuses and the seeded draw sequence are preserved.
- Non-legendary item prices use slot base price plus `8 * levelRequirement` plus affix cost, multiplied by the rarity multiplier. Generated name and affix tables in `src/game/generator.js` are initial content.
- Basic attack ranges are provisional pending playtest: leader 38, vanguard 42, rogue 30, mender 105, arcanist 125, ranger 135; grunt 18, brute 24, shooter 145, and boss 34 nominal. Basic melee uses center-to-center `actor.range` without adding `target.r`; physical contact/charge and ranged projectile behavior remain separate. Equipment range affixes continue to stack. Do not derive skill AoE radii from these values.
- Scene base, quest-tag, and revealed-story weight values in `src/game/config.js` are Proposed. The canonical scene IDs, quest-driven selection requirement, and fixed boss scenes are Confirmed in D-24.
- The 2-second relic respawn delay is initial tuning and may change after playtest. The one-visible-relic sequence and autonomous pickup requirement are Confirmed in D-25.
- Main-offer difficulty is Proposed initial tuning: use `clamp(partyLevel, 1, 3)` as the base tier, add one seeded draw from -1, 0, or +1, and clamp the result to Recruit/Veteran/Elite. Side offers retain their existing random 1-3 difficulty. Elite main offers are possible but not guaranteed on every board.
- Peril thresholds 4/8/10 are approved starting values, not final balance. Proposed boss modifiers are: at 4 Peril, `Empowered` grants the final boss +25% maximum HP and +15% damage; at 8 Peril, `Relentless` grants +20% attack speed and +10% movement speed. Modifiers stack multiplicatively and apply only to the final boss. Their names, values, and later questline-specific variants remain Proposed pending playtest.
- Main milestone positions 3/6/9/10 are Confirmed in D-41. Draft milestone wording, Hero titles, and epilogue text in the questline definitions are Proposed pending owner review; additional questline-specific content remains Open.

These tables are isolated in the data/generator modules so they can be reviewed and balanced without rewriting the simulation or Vue screens.

### Level-5 companion capstone tuning

D-44 confirms automatic level-5 unlocks. The following mechanics and numbers are **Proposed** pending the owner's balance audit, not confirmed long-term balance values.

| Class | Capstone | Proposed trigger and effect | Bounded scaling and boss handling |
| --- | --- | --- | --- |
| Vanguard | Challenge | When 2+ enemies are within 58 px, taunt nearby non-boss enemies for 2.5s and grant the Vanguard 30% personal damage reduction for 3s. Cooldown 12s. | Reduction is capped at 50%; bosses are immune to the taunt. Failed pack conditions do not spend the cooldown. |
| Mender | Chain Mend | When 2+ living allies are below 72% HP, chain through up to 3 wounded allies within 64 px of the previous recipient. Base healing is 80% of healing power with 65% falloff per jump. Cooldown 12s. | Skill power caps at 1.6×; per-jump caps are 20/13/8.45 HP before missing-HP limits. Downed allies are excluded and healing never exceeds max HP. |
| Arcanist | Star Snare | When 3+ enemies cluster within 46 px of a target in 150 px cast range, deal 90% damage and set normal movement speed to 55% for 2s. Cooldown 12s. | Skill power caps at 1.5× and damage at 32. Bosses take 35% damage, capped at 5% max HP, and receive only 0.8s at 85% movement speed. |
| Ranger | Piercing Shot | Require Hunter's Mark on a target in 170 px range and at least one other enemy in the 6 px line corridor (plus enemy radius). Fire a 115% damage projectile through at most 3 enemies. Cooldown 10s. | Skill power caps at 1.6× and damage at 36 per target. Bosses take 45% damage, capped at 6% max HP; each target can be hit only once. |
| Rogue | Knife Fan | When 3+ enemies are within 42 px, deal 90% damage to each once and grant 0.35s invulnerability. Cooldown 10s. | Skill power caps at 1.5× and damage at 30 per target. Bosses take 40% damage, capped at 5% max HP. |

Capstone damage caps apply after critical-hit and Hunter's Mark multipliers. All random rolls use the run's seeded RNG. Existing basic attacks, level 1/3 skills, leader skills, formation constraints, progression, and Peril rules are unchanged.

## 6. Rules that still need specification

The confirmed preset in section 5A settles the first vertical slice. Only these broader or content-level questions remain open:

### Action and controls

- Should players get any companion positioning or focus-target control beyond the confirmed formation and post-leader-loss autonomous AI?
- What additional utility input, if any, should be added beyond movement and dash?
- What final difficulty-scaled objective requirements, base-gold multiplier, formation/combat-positioning tuning, stat coefficients, basic-range values, scene weights, relic delay, main-offer level band, and Peril boss-modifier values should be adopted after playtesting the Proposed values in section 5B?

### Classes, stats, and levels

- What final numeric tuning should be adopted for the existing level 1/3 skills and the Proposed D-44 capstone values after playtesting?
- What names, backgrounds, and stat distributions should generated adventurers use?
- What specific content belongs to each fame tier?

### Progression and saves

- Should settings or any unlocks be saved locally even though runs reset after a whole-party wipe, kingdom-falls ending, or terminal Hero victory?
- Must the final game remain fully offline, or are backend services allowed?
- What persistent cross-run features, if any, should be considered after the current scope is complete?

### Quest and story content

- Which additional quest modifiers and enemy variants should appear beyond the first clear, collect, survive, and boss encounters?
- What final writing belongs at the confirmed 3/6/9/10 milestones, and which additional independent questlines should be added?
- What changes when a future longer campaign is attempted?

### Roster, equipment, and economy

- Should salvaging exist alongside the confirmed gear-selling option, and what additional name and affix tables should generated content use?
- What class-specific dojo courses, if any, should exist beyond the approved direct-level training?
- What final audio mix, volume and accessibility options, animation, touch, and gamepad support are required beyond D-37's placeholders?

## 7. Next design decisions

The approved preset is sufficient for the first vertical slice. The next design pass should prioritize:

1. Playtest the Proposed difficulty-scaled objective requirements, gold multiplier, formation/combat-positioning and stat tuning, basic ranges, scene weights, 2-second relic delay, main-offer level band, and Peril boss modifiers before adopting final balance values.
2. Playtest the existing level 1/3 skills and Proposed D-44 capstone tuning before adopting final values.
3. Specific hire and equipment content unlocked at each fame tier.
4. Generated name and affix tables, plus whether salvaging should exist alongside selling.
5. Local saves, offline requirements, and input/accessibility scope beyond the confirmed terminal New Run flow.
6. Additional quest modifiers and the future longer campaign structure.

## 8. Implementation principles

- Keep simulation rules separate from DOM and canvas rendering.
- Use deterministic, seeded randomness for gameplay generation and combat.
- Give adventurers and equipment instances stable unique IDs; do not use class or item name as identity.
- Prefer data-driven definitions for classes, items, quests, skills, and rewards over scattered one-off conditionals.
- Drive displayed rewards and actual payouts from the same stored offer values; completion must pay those exact values once without another roll.
- Make random-generation and economy invariants testable, including slot limits, compatibility, reward bounds, reroll costs, and dismissal behavior.
- Implement thin vertical slices: one generated quest, one generated hire, one equipment slot model, and one dojo transaction before expanding content.
- Update this document whenever a decision is approved, changed, or rejected, including the reason for the change.

## 8A. Vue migration architecture

- `index.html` loads `src/main.js`, which mounts the Vue 3 application. Vite provides development, preview, and production builds.
- `src/game/config.js` owns approved classes, skills, stats, slots, level curves, fame tiers, economy helpers, data-driven questline definitions, main-progress helpers, and Peril thresholds/modifier data. `rng.js` owns seeded randomness and `id.js` owns stable generated IDs.
- `src/game/generator.js` creates adventurers, items, quests, boards, shops, deterministic scene selection, and exact stored offer rewards. Board generation guarantees a selected-line main offer with level-banded difficulty, including after rerolls. `src/game/engine.js` owns mutable run-state creation, guild actions, and the public `createRun`/`act`/`getPartyCap`/`getActorStats` API, re-exporting `tick`. `src/game/combat.js` owns encounter creation, combat simulation, formation/combat positioning/autonomous AI, sequential relic state, quest outcomes and exact one-time payout, main progress, side-contract Peril, final-boss Peril modifiers, kingdom-falls/Hero outcomes, and combat recovery. Neither engine module imports Vue or touches the DOM.
- `src/game/debug.js` owns debug flags, validated commands, and the shared gold and fame grants. `combat.js` owns deterministic leader-AI input and combat debug helpers. `DebugMenu.vue` renders only with `import.meta.env.DEV` and dispatches `act('debug', ...)`; it does not mutate simulation state directly.
- `MainMenu.vue` owns title, field-guide, and questline-selection navigation outside the simulation, emitting the chosen line only when a run should be created. `GuildHeader.vue` and `QuestBoard.vue` render selected-line progress, main/side labels, and Peril consequences from shared definitions. `RunResult.vue` renders normal rewards, kingdom-falls, and path-specific Hero recognition; terminal New Run returns to selection rather than creating an unchosen run.
- `src/audio/audio-config.js` owns the scene motifs, guild melody, boss chant and data-driven sound-effect recipes. `audio-events.js` prioritizes cues from state snapshots and typed combat effects; `game-audio.js` defaults to enabled but lazily creates/resumes the AudioContext only on the first click or keypress, schedules music ahead, throttles rapid effects, and handles mute/cleanup with deterministic noise. `App.vue` watches phase/scene/combat revisions and maps action results, while `AudioControls.vue` provides the global Sound on/Sound off mute and interaction unlock without overriding a mute. These modules do not mutate simulation state or consume its seeded RNG.
- `src/render/pixel.js` owns the 480x270 pixel-art canvas renderer, including the leader range ring, weapon visuals, semantic telegraphs, and downed sprites. `src/render/scene-data.js` owns the original matrices, palettes, landmarks, regions, and ambient data for the 12 canonical scenes. Vue components own screens, input, HUD, and animation-loop wiring; they dispatch actions rather than implementing guild rules in templates.
- `PixelArt.vue` draws small nearest-neighbor canvases from `src/render/guild-art.js` and the shared portraits in `src/render/pixel.js`. Decorative story banners consume no run RNG and do not predict arena selection. Equipment art represents the slot or weapon family, with rarity accents. Item IDs still determine selection and transactions.
- `App.vue` keeps guild panels mounted with `v-show` so companion and slot selection persist across tabs. Roster uses a compact selectable item grid with one detail/equip panel; Merchant uses a responsive bag grid so a full 12-item inventory remains visible at the verification sizes.
- `ActionScreen.vue` uses a ResizeObserver to fit the 480x270 canvas into the remaining viewport while preserving 16:9. Vue owns the quest/objective and instructional HUD, including autonomous-companion and unavailable movement/dash copy after leader loss; the canvas retains the boss health bar without duplicating the top HUD. Persistent down state is communicated by the downed sprite, empty HP bar, and Vue HUD rather than duplicate floating canvas labels.
- Node tests live under `tests/` and run with `npm test`; `npm run build` verifies the Vue production bundle. Browser smoke testing and layout measurements cover the integrated canvas and guild screens and are run directly by the main agent, not delegated to subagents.

## 9. Changelog

- Initial draft: captured the owner's guild-leadership, auto-combat, random quest, random roster/equipment, level-unlock, and dojo requirements. Added current-prototype constraints and open questions; no target systems are implemented by this document.
- Owner clarification: approved movement plus defensive dash with no damaging manual attacks; fame as unlock tiers; full run reset on defeat for now (later clarified as a whole-party wipe); original simplified classes with level-unlocked skills; variable party cap; 2-3 quest offers and 5-8 quests leading to a final boss; paid rerolls; gold-only dojo training; and permission to use dependencies. Added future story-campaign ideas and follow-up questions.
- Codebase review: recorded the need for unique adventurer/item identities, instance-level equipment effects, a single reward source of truth, and explicit RNG handling.
- Follow-up clarification: approved automatic AI class skills, initial quests shaping the storyline, a 2-to-5 total party cap driven by player levels, escalating-gold rerolls for both boards and shops, and a UI framework for the guild interface. Numeric rules remained open at that stage.
- Vue and pixel-art direction: confirmed Vue for the application and pixel-art graphics for the game. Proposed Vue 3 with Vite and JavaScript modules, plus a concrete vertical-slice rules preset in section 5A, submitted for approval before implementation.
- Prototype preset approval: approved the full section 5A preset, including Vue 3 with Vite and JavaScript modules, original 16-bit-style pixel art, and the specified class, progression, economy, quest, equipment, and verification defaults.
- Equipment clarification: approved an eighth weapon slot for staves and other weapons while retaining the original seven slots.
- Vue vertical slice: implemented the Vue 3/Vite application, data-driven generators, guild simulation, automatic combat, story progression, eight-slot equipment, and original pixel-art renderer. Integration review aligned guild-level equipment checks, header fields, result formatting, and live browser behavior.
- Integration review fixes: final-boss boards now reject rerolls so they cannot create out-of-scope normal-quest farming, and empty shops can still be rerolled after the last item is bought. Both engine and Vue button states enforce these rules.
- Verification: 26 Node tests pass, the Vue production build succeeds, and Playwright smoke checks cover guild tabs, purchasing, equip/unequip, dojo training, escalating rerolls, empty-shop rerolls, final-boss reroll locking, movement/dash/pause, defeat/reset, canvas size/scaling, and zero console errors.
- Provisional content review: the owner elected to keep the initial skill, XP, target, rarity, pricing, and related content tables in section 5B marked Proposed pending playtesting.
- Viewport UI revision: confirmed D-22. Reworked the guild shell, central Start Quest control, persistent companion/gear workflow, responsive merchant bag, compact inventory detail panel, and viewport-fitted combat canvas. Result screens no longer produce decorative-overflow scrollbars.
- Blind UI verification: three independent Playwright reviewers plus a follow-up pass covered 1024x768, 1280x720, and 1440x900. Forced long-content checks and maximum 5-companion/12-item cases verified visible controls, unclipped names, and no page or inventory scrolling. Final reviewer follow-up passed with zero gameplay console errors. Combat balance observations remain provisional and were not changed during this UI work.
- Exact rewards, scenes, and combat readability: offers now store and display one exact Gold/Fame value and pay it once. Added the 12 quest-driven scenes, deterministic scene selection, provisional class/enemy ranges, leader range ring, vanguard spear, and rogue daggers while keeping skill radii independent.
- Party continuity and relics: companions follow stable formation slots, pursue objectives autonomously after leader loss, and defeat requires a whole-party wipe. Normal return revives the party; final victory remains terminal with a conditional epilogue. Relic quests reveal one relic at a time with a 2-second initial respawn delay, including autonomous pickup after leader loss.
- Scene art revision and independent verification: replaced palette-dominant corridors with distinct landmarks and a natural forest. Independent gameplay and visual reviews covered rewards, mechanics, layouts, and readability. The visual review found duplicate persistent DOWN labels; the renderer now retains downed sprites/HP/HUD and one-shot event text without those duplicate labels. Follow-up accepted the fix, and main verified the event and faded states in Playwright. Final result: 75/75 Node tests, production build, syntax checks, and zero fresh-browser console errors.
- Remaining low-priority polish from blind visual review: story names can repeat across quest-card title/tag/description, and hire-stat separators can wrap untidily at 1024x768. These were not changed in this pass. Contracts 0 and party-count contradictions in main's staged captures were fixture artifacts, not live-rule findings.
- Balance and stat readability: the owner requested 15 clear kills, a slight gold increase, direction-aware catch-up formation, and in-game stat explanations. Exact values remain Proposed in section 5B. The roster gained an accessible Stat guide. Main verification passed 90/90 Node tests, the production build, live exact-payout/formation/dash/stat-guide checks, and independent blind review found no confirmed failures.
- Legacy cleanup: the owner approved removing the eight unreferenced classic-script and private utility files. The Vue app, current tests, and npm scripts had no consumers; obsolete architecture and workflow references were removed.
- Dynamic companion movement: the owner requested more dynamic party positioning. Front-line roles approached the closest reachable enemy; backline roles locally kited threats within a 96px goal-only player leash, with deterministic wall fallback and unchanged leader-down AI. Direct main-agent verification passed 97/97 Node tests, syntax checks, the production build, 150-frame live front-line/backline fixtures, and zero fresh console errors. This implementation was superseded by the hard-circle revision below.
- Quest alignment and browser workflow: the quest grid now uses `align-items: start` so variable-height cards share a top edge. Direct Playwright sampling covered nine boards across three viewport sizes with 0px top spread, no clipping or page overflow, and hit-testable Select Quest buttons. The owner directed that all browser tests be run directly by the main agent; `AGENTS.md`, `LESSONS.md`, and `README.md` were updated accordingly.
- Companion hard-circle revision: the owner rejected the visible 38px attack ring and soft/goal-only leashing as the companion boundary. While the leader lives, living companions now remain inside a dedicated 64px hard circle, clamped after movement and again after skills; compact formation slots preserve class reactions and sprite spacing. The visible attack ring and leader-down autonomous AI are unchanged. The radius and offsets remain Proposed in section 5B. Direct main-agent verification passed 99/99 Node tests, syntax checks, the production build, 150-frame frontline and 120-frame-per-class backline fixtures, real keyboard movement/dash, a final no-injection UI smoke, forced center/corner clamps at 64px or less, fully visible canvases at 1024x768, 1280x720, and 1440x900, and zero console errors.
- Difficulty-scaled objectives: the owner requested lower Recruit and substantially higher Elite completion requirements without adding enemy-toughness changes. Normal generation now stores Proposed Recruit values of 10 kills, 3 relics, or 15 seconds; Veteran values of 15/5/25; and Elite values of 25/8/40, depending on quest type. The final boss remains a single-target objective. Direct main-agent verification passed 99/99 Node tests, the production build, all nine live generation/combat combinations, exact 3/5/8 relic queues with one visible relic, natural-board checks, aligned cards and visible buttons without scrolling at 1024x768, 1280x720, and 1440x900, and zero console errors.
- Merchant gear resale: approved D-28 inventory-only selling at 40% of purchase price, rounded down with bounded minimum and zero-price handling. The shared `itemSellPrice()` helper drives both UI and engine, and item removal precedes the exact one-time payout. Direct main-agent verification passed 101/101 Node tests, the production build, all 12 Sell buttons visible and hit-testable without page scrolling at 1024x768, 1280x720, and 1440x900, a live 100-gold sale paying 40 exactly once, repeated-sale rejection, equipped-item exclusion, and a 10-gold replacement reusing the freed slot, with zero console errors.
- Full-run economy review: an accelerated automated simulation using real simulation actions and no stat/reward cheats completed five normal quests plus the boss on seed 7. The 113-gold speculative staff stayed unused for two hubs and the eventual staff-plus-Arcanist path cost 206 gold; a direct level-1 Arcanist offer cost 102 one hub earlier, so patience was stronger in this seed. The final victory was close, with the leader at 9.15/170 HP and both companions down. No balance changed; multi-seed or manual A/B playtests remain necessary before tuning.
- Combat module refactor: moved encounter creation, simulation, quest outcomes, and recovery from `engine.js` into `combat.js` while preserving the public engine API and gameplay. Direct verification passed 101/101 Node tests, syntax checks, and the 27-module production build. The seed-7 post-refactor full-run log matched the pre-refactor log exactly, including offers, IDs, rewards, and final HP. Direct Playwright checks at 1024x768, 1280x720, and 1440x900 passed guild hit-testing, full-canvas/document bounds, movement, held-key dash, pause/resume, and zero console errors.
- Development debug tools: approved D-29 with a development-only collapsed panel, deterministic opt-in leader AI, explicit phase-checked cheats, and normal exact-reward completion. Direct verification passed 112/112 Node tests, syntax checks, and the 31-module production build. At 1024x768, 1280x720, and 1440x900, direct Playwright checks covered panel bounds/hit-testing, gold and toggles, down/revive, enemy defeat, exact one-time completion payouts, and restored manual movement/dash. Without keyboard input, the built-in AI completed a 40-second survive quest, an 8-relic Elite collect quest, and a 15-kill clear quest. The open panel fit without scrolling after removing decorative pseudo-element overflow; the closed tab did not block game controls. Production preview rendered no debug UI and reported zero console errors.
- Dark fantasy revision (D-30–32). Redrew the six classes and six enemies, added a brief hit lean, introduced legendary purchases and tightened formation. Front-line targeting now filters unreachable enemies before comparing distances. Smaller slots and extra base HP address exposure during evasive movement.
- Arena and early economy revision (D-33 and D-34). Added scene-specific shadow, material and accent colors, revised ground and landmarks, and outlined hostile projectiles. Increased quest income and reduced Common prices and bonuses to allow small purchases before hiring.
- Guild redesign (D-35). Replaced letter placeholders and repeated explanations with portraits, equipment icons, illustrated contracts, difficulty markers and a route to the boss. Roster compares equipped gear with a selected bag item. Training shows skill unlocks, combat tracks portraits alongside HP and results put the payout breakdown under Reward details. No simulation or progression changes.
- Favicon revision (D-36). Replaced the H monogram with an original 16×16 pixel-art sword: pale stepped blade, gold crossguard and pommel, and ember grip inside the existing frame. The owner requested the sword rather than the letter shape; gameplay and layouts are unchanged. SVG parsing and the 33-module production build passed, the production file matched the source, and direct browser checks at 1024x768, 1280x720 and 1440x900 confirmed the new icon, hit-testable controls, no page overflow and zero console errors. The current suite passed 122/122 tests, and the enlarged render was inspected.
- Placeholder audio (D-37). Added original procedural Web Audio loops for the guild, all 12 canonical scenes, victory and defeat, plus synthesized interface, combat, skill, movement, relic, healing, and outcome effects. Sound is off by default and uses one global opt-in/mute control; pausing gameplay leaves music playing. Direct checks covered default-off/mute behavior, action and combat event triggering, every canonical scene scheduler, and toggle/layout behavior at 1024x768, 1280x720, and 1440x900 with zero console errors. The suite passed 134/134 Node tests. These are scheduling and triggering checks, not a subjective listening review; final mix and asset direction remain open for owner iteration.

- Sound and combat feedback (D-38). Eight-bar arrangements and a shared attack sound limit keep full-party combat intelligible. The renderer replaces routine combat labels with skill shapes, ash and a small set of non-overlapping numbers. Charge warnings use shared movement constants. Impact pauses and camera movement live in the presentation layer so no effect draws gameplay randomness or changes attack calculations.
- Guild mix (D-38). Removed synthesized rain, fire crackle and pluck noise because the background hiss was distracting in the guild and merchant screens. Purchase cues and battle percussion remain independent.
- Default-on audio (D-37 revision). The owner requested audio on by default. The enabled preference now starts on, while the AudioContext remains uninitialized until the first click or keypress required by browser autoplay rules. The global control still mutes and re-enables all audio, and the interaction unlock cannot override a mute. Gameplay and combat audio mapping are unchanged. Direct verification passed 142/142 Node tests, the 38-module production build and syntax checks. Playwright covered first-click/keypress startup, persistent mute/re-enable, first-click mute without context creation, a live combat scene transition and hit cue, and toggle/layout hit-testing at 1024x768, 1280x720, and 1440x900 with zero console errors.
- Party identity (D-01). The party earns levels and returns to a shared meeting place. Updated requirements, XP labels and result messages to clarify whom the player leads. The level thresholds and simulation remain unchanged. The room and tavern score are presentation trials.
- D-29 revision. Added fame for tier testing and isolated previews of all effects and music, including the three final boss arrangements. This allows listening without completing a run. Resume, closing the panel and phase changes end the preview. The global mute applies throughout.
- D-29 revision. Removed the permanent Debug tab to keep the game interface clear. F3 toggles the panel even while preview controls have focus.
- Main menu (D-39). The title screen and terminal restart call `requestNewGame()` in `App.vue`. The app holds only a menu phase before the first start. A future selection screen can be inserted here before dispatching `newRun`, so the initial party and board are generated only once. The existing contract-driven story and boss selection remain in effect.
- Quest board presentation trial. Fade the title into the tavern, reuse its moonlit valley through the window and keep animation away from contract text. Reduced motion skips the fade and idle motion. Quest selection, rewards, reroll pricing and the central Start Quest control are unchanged.
- Questlines and Peril (D-40–43, replacing D-16/D-20 story selection). The owner locked explicit main-menu questline selection, a run-long path commitment, ten default main completions, generated main contracts with 3/6/9/10 milestones, guaranteed main offers after rerolls, level-banded main difficulty, full-reward side contracts, bounded Peril, a kingdom-falls ending, and path-specific Hero recognition. The three initial villains remain independent. Peril 4/8/10, the main level-band formula, and boss-modifier strengths are Proposed starting tuning; persistent unlocks and a shared villain secret were not approved. Direct verification passed 171/171 Node tests, syntax checks, and the 44-module production build. Main-agent Playwright passes at 1024x768, 1280x720, and 1440x900 covered title/guide/Back/keyboard navigation, all three questlines, initial/rerolled/continued main offers, exact main/side payouts, milestone and boss unlocks, Peril-10 payout and repeat rejection, boss-only 4/8 basic/special cooldowns and later-wave minion isolation, Hero epilogues, terminal return without run creation, hit-testing, and zero overflow or console errors; captures were visually inspected. Result labels distinguish shared Party XP from Each hero XP, and the Hero screen shows the exact final-boss payout; five-character long-name layouts and payout visibility were verified at all three sizes.

### Combat playtest — D-19 and D-26

The leader gains an automatic skill at each character level (1–5). Party XP and its seven capacity/progression levels are independent. Retain Ember Slash at 1. At 3 replace Rally healing with automatic Rally Ward to avoid stacking party heals. Each living recipient in range at cast gets one independent, non-stacking shield. The first damaging hit consumes it after invulnerability checks, before damage reduction. Add nearby regeneration at 2. Brute warnings and collisions must share one fixed reachable endpoint. A charge hits each living character at most once.

Proposed tuning for playtest:
- Rally Ward triggers at 65% HP or less on any living member within 36 px including the leader. Each shield lasts 3 s, cooldown 14 s. A blue badge follows each recipient.
- Life Aura restores 3 HP every 3 s within 32 px including self, without stat scaling, revival or overheal. Oathguard at 4 reduces personal damage by 25% for 2.5 s at half HP or less every 14 s. Sunbolt at 5 adds a 1.6× automatic projectile every 8 s.
- Mender basic healing uses 55% of healing power (base 7 before stats, 1.6 s before haste). Mend uses 90% every 6 s. Sanctuary uses 65% every 16 s below or at 55% health. Both skill multipliers cap at 1.6× and exclude attack damage to limit stacking. Basic healing and Mend still prioritize the lowest living health fraction in reach.
- Brutes initiate beyond 55 through 96 px, lock for 0.55 s and travel for 0.32 s. Body contact and the 24 px landing disk share one 1.25× hit per target. No detached delayed zone.
- Comparison fixture: Dragon, seeds 1–30, default leader plus one base-stat companion, no gear, both level 3, Elite survival (40 s), 30 ticks/s. Repeat right, up, left, down for 1.5 s each without dash. Surviving pairs (at least one alive) before → after: Mender 29 → 23, Ranger 0 → 1, Vanguard 0 → 9. This compares the combined changes, including Brute fixes, not isolated healing or player skill.

### Rendering caches, AoE targeting, and Brute landing alignment

- Renderer performance: `src/render/pixel.js` now caches static arena layers (base tiles, regions, edge shading, landmarks) per scene in a bounded LRU offscreen canvas (max 4), caches pre-rendered sprite/projectile/relic variants (max 256) and dashed leader-range rings (max 16), caches `shadeColor`, enemy palettes, and projectile palettes, and releases offscreen backing stores on eviction and `destroy()`. Pure `fillRect` mock environments gracefully fall back with caching disabled. Ambient particles and the border frame preserve exact original layer order. `ActionScreen.vue` now cancels its `requestAnimationFrame` loop while paused (settling shake to 0) and re-renders on state/combat/scene/reduced-motion updates while paused so visual updates still work without wasting frames.
- Self-centered AoE targeting: `ember_slash`, `shield_bash`, and `flame_nova` now require at least one living enemy within `radius + enemy.r` before firing, preventing wasted cooldowns on unreachable targets while preserving Flame Nova's 48 px defensive identity and target-centered `backstab`.
- Brute charge landing clarity: landing blast collision now checks exact `distance(enemy, ally) <= BRUTE_CHARGE.radius` (24 px) rather than adding `ally.r`, matching the displayed landing circle. In-transit physical body contact (`enemy.r + ally.r`), locked direction/endpoint, wind-up, duration, and one-hit-per-target remain unchanged. The warning adds a subtle translucent danger fill and 1 px ink outline around the 24 px disk.
- No changes were made to Mender healing, Life Aura, Rally Ward, enemy scaling, or final-boss balance.

### Level-5 companion capstones — D-44

- Owner approved original automatic capstones for Vanguard, Mender, Arcanist, Ranger, and Rogue at character level 5. Challenge, Chain Mend, Star Snare, Piercing Shot, and Knife Fan add pack control, chained triage, cluster control, marked-line piercing, and surrounded retaliation respectively. Existing leader skills, level 1/3 companion skills, progression, formation, and Peril remain unchanged.
- Capstone scaling is bounded after critical and mark multipliers. Bosses receive reduced damage and resist taunt/snare; Chain Mend excludes downed allies and uses the normal missing-HP healing cap. Numeric values remain Proposed in section 5B pending the owner's balance audit. Targeted simulation and pixel fixtures were added for owner-run verification; no test or browser result is claimed by this entry.

- Playtest audit: Chain Mend competed with Sanctuary at 55%. Raising its trigger to 72% while keeping the same healing caps increased casts from 3 to 13 across 90 simulated runs (30 seeds per recruitment policy, three side contracts before main progression, ordinary hires and gear). Total victories stayed at 48. This comparison measures automatic activation under scripted play, not human difficulty.

### Proposed boss opening-screen experiment

Independent audit against c7162dd. Use seeds 104729 × 1–90, rotate all three paths, take three side contracts then main contracts, hire by preference, buy affordable gear and train with surplus gold. Scripted movement uses a square route with dashes for clear/survive and leader AI for collect/boss. Of 270 runs per version, the same 125 reached and defeated a boss. Median boss seconds by recruitment preference changed from 8.75 to 9.47 (Vanguard/Rogue), 4.77 to 5.47 (Ranger/Arcanist), and 8.23 to 9.77 (Mender/Vanguard/Ranger). Sub-six-second wins fell from 52 to 37. The opening lasts longer, but the gap between melee and ranged medians remains about four seconds. This measures pacing under scripted inputs, not human difficulty.

- **Proposed, reversible:** Position only the two existing boss-opening escorts at grunt (232,110) and shooter (263,100), forming a loose front screen to intercept initial ranged bursts between the boss at (240,65) and party near (240,170). Preserve both random spawn calls and their RNG consumption, all later spawns, stats, HP, targeting, Peril, and timing. Rationale: post-c7162dd seeded runs (30 per recruitment preference, three sides then mains with gear) reached 16 ranged bosses at a 4.72 s median (13 under 6 s), versus 15 melee at 9.30 s (3 under 6 s); validate reduced opening ranged dominance without sponges before confirming.

### D-21 / D-30 — approved combat art direction

Use original 16-bit dark fantasy artwork with layered foliage, Gothic masonry, amber fire and turquoise spirit light. Wider silhouettes, hard cel-shaded facets and grounded shadows should separate combatants from quieter floors. Static decoration belongs in the arena cache. Silhouettes do not change collision radii, movement or ability reach. Keep the burgundy and gold guild presentation.

### D-21 / D-35 / D-39 - approved visual continuity

Carry the combat art direction across the title, guide, questline cards, guild and outcomes. Use the same valley for the menu, tavern window and results to connect the journey with the party's return. Keep the burgundy and gold panels legible against amber hearth light and cool shadows. Portraits and seated guests share the combat sprites. Scale the table separately so wide inventory panels leave room for the party. Cache static scenic art separately from fire and idle animation.
