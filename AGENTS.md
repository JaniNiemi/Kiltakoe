# Kiltakoe project instructions

## Read before working

- Read `DESIGN.md` before planning gameplay, economy, progression, or UI changes. It is the project's decision log.
- Read `LESSONS.md` if it exists. It is local and gitignored; record recurring project gotchas there, not one-off guesses.
- Read `README.md`, the relevant source files, and the tests that exercise them before editing.
- Respect the status labels in `DESIGN.md`: **Confirmed** decisions are requirements, **Proposed** decisions need approval, and **Open** questions must not be silently settled by implementation.
- Ask the owner before changing a confirmed design decision or making a material scope or technology change.

## Product direction

- The target game is an original, simplified D&D-inspired adventurer-guild leadership game. The player uses movement plus a defensive dash while the leader and companions auto-attack; damaging manual attacks are not part of the approved control scheme.
- Guild phases handle 2-3 randomly generated quest offers, hiring, equipment, escalating-gold rerolls for both boards and shops, and gold-only dojo training. Fame unlocks tiers; gold is the spending currency.
- Normal clear, collect, and survive objectives use the difficulty-scaled behavior confirmed in `DESIGN.md` D-27; exact tier values are Proposed in section 5B. Keep generated target/duration values, objective text, combat, UI, and tests aligned. The final boss stays at one target, and objective tuning must not silently add enemy-toughness changes.
- The current scope is 5-8 normal quests followed by an additional final boss, with a party that grows from 2 to 5 total characters through player levels and a full run reset on a whole-party wipe. Leader loss alone does not end a quest while a companion lives. Longer story campaigns and persistent cross-run features are future ideas, not current requirements.
- Each original class has a couple of level-unlocked skills, and those skills trigger automatically through AI. Initial quests shape the run's storyline and final antagonist; the current selection rule is confirmed in `DESIGN.md` section 5A, while disclosure details and unapproved weight values remain Open or Proposed.
- Living companions use stable, direction-aware role formation as a fallback: vanguard/front, melee/flanks, and ranged/back. While the leader lives, front-line companions approach the closest reachable enemy and backline companions locally kite nearby threats inside a dedicated hard player circle; with no nearby threat they return to formation. Constrain actual living-companion positions after movement and again after skills, not only their targets; the visible basic-attack ring is not this boundary. They catch up during normal movement and leader dashes while retaining automatic attacks/skills. Exact circle radius, formation, and combat-positioning values are Proposed tuning in `DESIGN.md` section 5B. Downed actors are exempt. After leader loss, living companions pursue objectives with the unchanged autonomous AI, movement/dash are unavailable, and the leader-alive circle no longer applies. Normal return revives everyone at full HP and restores control. The final boss is terminal New Run only, with a conditional revival epilogue and no post-game farming.
- Relic quests show one relic initially and at most one at a time, with the next appearing 2 seconds after collection in the current vertical slice. Autonomous companions must be able to collect initial and delayed relics after leader loss. The delay is initial tuning; the sequence is confirmed.
- Combat uses the 12 canonical scene IDs in `DESIGN.md` D-24. Keep config, selector, artwork, and tests aligned; do not invent aliases. Quest type/tier/tags and revealed story influence normal scenes, and boss scene mappings are fixed. Scene-weight values remain Proposed.
- Vue 3 with Vite and JavaScript ES modules is the confirmed application stack; do not substitute another framework.
- Original 16-bit-style fantasy pixel art is confirmed. Use a 480x270 internal canvas, 16-pixel tiles, small sprite matrices, a limited palette, and nearest-neighbor scaling; do not replace them with smooth vector-style artwork.
- Keep primary guild and combat content visible without page scrolling at the verified desktop sizes. Quest cards only select and align to the same top edge; one framed Start Quest button sits in the center of guild navigation and explains its disabled state. Roster keeps companion selection, eight gear slots, and filtered inventory adjacent, and provides an accessible Stat guide.
- Treat the content tables in `DESIGN.md` section 5B as **Proposed** pending balance review, including the difficulty-scaled objective requirements, base-gold multiplier, formation offsets, catch-up speeds, combat-positioning ranges and hard-circle radius, stat coefficients, numeric basic ranges, scene-weight values, and final relic-delay tuning. Do not present them as confirmed long-term rules or expand them without owner review. The one-relic sequence, canonical scene IDs, and independent skill AoE radii are confirmed separately.
- Do not assume that every target feature is already implemented. Check the current prototype before building on it.
- Equipment has eight independent slots: weapon, boots, chest armor, gauntlets, helmet, necklace, ring 1, and ring 2. Ring items fit either ring slot; weapon items use the approved weapon slot.
- Merchant selling follows `DESIGN.md` D-28: inventory-only resale at 40% with bounded minimum and zero-price handling. Use the shared `itemSellPrice()` helper for UI and engine values, remove the item before paying exactly once, and reject repeated sales of the same ID. Equipped items are excluded. Keep all 12 Sell controls visible and hit-testable at the verified desktop sizes.
- Preserve meaningful player agency when adding randomness. Random quests, hires, and equipment should create trade-offs, not arbitrary unwinnable states.

## Technical constraints

- Vue 3 with Vite and JavaScript ES modules is confirmed. Keep the simulation independent from Vue and the canvas renderer, and record any further stack changes in `DESIGN.md` before making them.
- The Vue app is the only implementation; do not reintroduce unreferenced legacy copies. Whether the final game must remain fully offline is still open; do not add backend services without approval.
- Keep the simulation independent from Vue and the canvas renderer. Pixel-art rendering must use a low-resolution canvas, `imageSmoothingEnabled = false`, and CSS `image-rendering: pixelated` where scaling is applied.
- Use viewport-bound layouts rather than page growth or hidden overflow as a substitute for fitting content. `ActionScreen.vue` may scale the canvas display with ResizeObserver, but its internal resolution must remain 480x270 with a 16:9 ratio. Do not clip controls or hide essential instructions to make a layout fit.
- The Vue entry is `index.html` -> `src/main.js`. Update imports, loaders, and dependent tests together when module boundaries change.
- Keep gameplay simulation independent from DOM and canvas rendering. UI code should render state and dispatch player actions, not quietly own core rules.
- Use seeded, deterministic randomness for gameplay and generation. Do not introduce unseeded `Math.random()` into simulation code, and do not assume that overriding `Math.random()` in a test controls the run's RNG.
- Keep `combat.relics` to at most one visible relic. Store later positions in the hidden queue and use the simulation respawn timer; the renderer must draw only visible relics. When changing spawn sequencing, preserve intended seeded draws and verify enemy spawns and exact rewards remain unchanged.
- Give adventurers and equipment instances stable unique IDs. Do not use class/role or item name as identity; generated rosters may contain multiple adventurers of one class, and generated gear needs instance-level effects.
- Drive displayed quest rewards and actual payouts from the same stored offer values. Completion pays those exact Gold/Fame values once without another roll so the UI cannot promise a different reward from the simulation.
- Prefer data-driven class, item, quest, skill, and reward definitions. Avoid duplicating rules in UI templates.
- The Vue app uses the public module API in `src/game/engine.js`; `src/game/combat.js` owns encounter creation, combat simulation, quest outcomes, and combat recovery. Keep the engine facade and every caller/test aligned when that API changes.
- Development debug tooling follows `DESIGN.md` D-29: render the panel only with `import.meta.env.DEV`, keep it collapsed and leader AI off by default, and reset flags on new runs. AI input belongs in `combat.js` and must use the ordinary `tick()` movement/dash path; Vue only dispatches `act('debug', ...)` and never mutates combat directly. Keep cheats explicit and phase-checked, share the gold-grant constant, and preserve exact one-time quest rewards.
- Match the surrounding code's style and keep changes minimal. Do not rewrite working systems merely because a new design is larger.

## Verification and documentation

- Add or update tests for new mechanics, especially random-generation bounds, equipment-slot rules, selling and full-bag recovery, exact stored rewards, rerolls, hiring/dismissal, party-cap growth, dojo transactions, formation following, leader-down autonomous objectives, whole-party wipe/tie handling, revival, one-relic timing and AI pickup, scene coverage, debug defaults/AI/actions/exact payouts, and downed-sprite/label rendering.
- Companion-circle tests must measure actual actor-center distance, including stationary/outside fixtures, full dashes, arena edges, and post-skill movement; target-only assertions are insufficient.
- From the project root, run `npm test` for simulation and generation tests, `npm run build` for the Vue production build, and `node --check` on changed plain JavaScript files. Run a browser smoke check after integration and document any stack-specific equivalents.
- For UI changes, run Playwright MCP directly in the main agent session at 1024x768, 1280x720, and 1440x900. Measure document and element bounds, hit-test important controls, and exercise maximum party/inventory content where relevant. Run all browser tests yourself; do not delegate browser tests or blind reviews to subagents.
- Do not claim that a change is tested unless the relevant command was actually run and its output inspected.
- Update `DESIGN.md` when a design decision is approved, changed, or rejected; include the reason and any consequences for existing systems.
- Update `README.md` when player-facing controls, setup, or the core loop change.
- Do not commit or push unless the owner explicitly asks. Do not delete files, snapshots, or generated artifacts without an explicit request.
