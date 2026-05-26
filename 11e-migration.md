# 11th Edition Migration — Cross-Repo Strategic Tracker

This is the canonical strategic tracker for the consortium's migration to Warhammer 40K 11th edition. It covers cross-repo decisions, captured 11e intel, sequencing, and verification — the work surface that doesn't belong to any single repo.

Per-repo execution lives in each codebase:

- [`40kdc-data/11e-migration.md`](https://github.com/Tabletop-Developer-Consortium/40kdc-data/blob/main/11e-migration.md) — schema layer, canonical encoding for new mechanics
- [`shadowboxing/11e-migration.md`](https://github.com/wn-mitch/shadowboxing/blob/main/11e-migration.md) — bevy-deploy-helper / Shadowboxing app (coaching tool, replay analysis)
- [`army-assist/11e-migration.md`](https://github.com/wn-mitch/army-assist/blob/main/11e-migration.md) — pre-game prep / roster import tool

Each repo also carries a `10e-final` tag at its frozen 10e state.

## Context

GW is rolling out 11e in pieces. Migration spans three repos plus this consortium site. The data model is the spine — get `40kdc-data` right and the consumers fall in line. This doc enumerates the strategic surface, captured intel, and dependencies. It is not an execution plan.

**Decisions locked in:**
- **Edition strategy:** branch-and-freeze 10e per repo. Cut `10e-archive`, develop 11e on `main`, no compat code. Every repo carries a `10e-final` tag at the freeze point.
- **Save formats:** intentionally incompatible. 10e saves only load on the archived build; 11e gets its own format.
- **Data architecture:** `40kdc-data` ships as an **npm package + Rust crate**. Consumers depend on a pinned version; bumping the package = bumping the dataslate. No runtime-fetch question; it's package management.
- **Objectives:** the **terrain-feature footprint area IS the objective**. Linked-terrain pieces (via `link_group`) count as a single objective. Designation happens in the terrain editor with a visible map marker on the piece.
- **OC rule:** any model touching the footprint counts (option A). **OC is per-model, not per-unit** — current `ObjectiveOcTally` (per-unit-control) reshapes to a per-model count.
- **Territory (NEW from preview):** per-deployment-pattern shape that mirrors the deployment zone — e.g. for hammer-and-anvil, the defender's territory is the band between their deployment zone and the board midline. Territory has **scoring implications** referenced by cards (Plunder targets "a terrain area that is not within your territory"). Schema must let each deployment pattern define its own territory shapes.
- **Force disposition:** **detachment-tagged, not a free list-time pick.** Each detachment ships with one disposition; your army inherits ONE disposition at list-build from across the detachments you've taken. Asymmetric 5×5 matrix — each player derives their own primary mission from the (yours, theirs) pair. Three of five archetypes named (Priority Assets, Reconnaissance, Disruption); two TBC (skull = "Purge the Foe" per user, plus one unnamed). The **list-builder encoding** (how BattleScribe / Listforge / NR / Wahapedia tag a list with its disposition) is still TBD by GW. See 11e Intel section for the matrix.
- **Secondaries:** live in `40kdc-data`. Cards carry **original consortium-authored text**, single-author → maintainer review workflow. Card structure (revealed by Plunder preview) is multi-block with structured fields: `When Drawn` reshuffle/draw effects, primary action block (Starts, Units eligibility predicate, Use Limit, Completes, Effect), and zero-or-more conditional VP blocks (Trigger, When, VP award + condition). Cards can reference other cards by name, and effects can mark mutable per-turn state on terrain pieces (e.g. "plundered this turn"). Primary mission cards follow the same shape.
- **DSL primitives:** need an update, but GW's 11e is more standardized at the rules-text level, which makes the text→DSL mapping tractable. Treat as leverage rather than pure cost.
- **List→board velocity:** the real "jank" target. Concrete near-term want: **copy configuration (nicknames, strat reserves, assignments) from one list to another**. Native list builder is a fallback option — keep visible but uncommitted.

---

## Open questions / known unknowns

- [ ] **Force disposition list-builder encoding.** Disposition card shape is now partially known (see Playtest Intel — Game 1: asymmetric matrix, 5 archetypes, 2 captured). The remaining unknown is how list builders **tag** a list with its chosen disposition. When GW publishes the encoding, validate that BattleScribe / NR / Wahapedia all emit it consistently — if they diverge, parser hardening burden falls back on `shadowboxing` and `army-assist`.
- [ ] **Detachment Points (DP) economy.** Cost tiers known (Faction Focus = 1DP, Codex = 2–3DP). DP buys detachment rules, enhancements, stratagems, force disposition, unit keyword traits/auras. Unknown: total DP budget at 2000 points, whether disposition is restricted to detachments actually taken. ~70 detachments to enumerate in `40kdc-data`. See 11e Intel for confirmed costs.
- [ ] **Territory definition encoding.** Per-deployment-pattern. For each pattern, define: own-territory polygon and opponent-territory polygon, derived from the deployment zone shape. Schema slot in the deployment-pattern entry. Confirm whether territory polygon is exactly "everything outside deployment zones up to midline" or if special-case patterns carve it differently.
- [ ] **Card-state on terrain pieces.** Plunder marks a terrain area "plundered this turn." Means terrain entities need a per-turn state component (set of card-effect-state tags), cleared on turn rollover. Generalize beyond Plunder — other cards will likely paint similar transient state.
- [ ] **Card-to-card references.** Plunder mentions "Cleanse" by name. Card schema needs stable card IDs (`secondary_card_id`) referenced from other cards' `When Drawn` blocks.
- [ ] **OC tally reshape.** Current `ObjectiveOcTally` is per-unit attacker/defender control counts. Per-model means it's a count of qualifying models per side per objective — different data shape, different display. Audit save-format and timeline persistence.

---

## 11e Intel — Captured 2026-05-25 → 2026-05-26

Sources:
- **[G1]** Game 1 playtest, 2026-05-25 — Marines (Immovable Object) vs Orks (Unstoppable Force).
- **[Community]** Community intel doc, 2026-05-26 — sanitised stream-game notes + GW Faction Focus announcements covering Marines/Orks, Death Guard/Tau, Eldar/AdMech games. Other factions (Thousand Sons, Genestealers, Aeldari, Votann, AdMech full, Necrons) drop later in May / early June.

Pre-shaped for later lift into `40kdc-data` schemas. `[TBC]` = partial / awaiting confirmation. Source tags **[G1]** / **[Community]** mark provenance where it matters; unmarked items are confirmed by both / general 11e knowledge.

### Detachment economy (NEW)

- **Detachment Points (DP)** — new 11e currency at the detachment level, not VP. Detachments cost 1–3 DP each. [Community]
- **~70 new/reworked detachments** going into 11e. [Community]
- Cost tiers observed:
  - **Faction Focus detachments: 1 DP** (all confirmed). [Community]
  - **Codex detachments: 2–3 DP**, "mostly 2" per GW. [Community]
- Confirmed costs (faction → detachment → DP):
  - Space Marines → Ceramite Sentinels → 3 DP **[G1]**
  - Orks → Dread Mob → 2 DP **[G1]**
  - Tau → Kauyon → 2 DP [Community]
  - Death Guard → Take and Hold → 2 DP [Community]
  - Aeldari → Aspect Host → 3 DP [Community]
  - AdMech → Skitarii Hunter Cohort → 2 DP [Community]
- **What DP buys:** detachment rules, enhancements, stratagems, force disposition (detachment-tagged), unit keyword traits and auras. [Community]
- **Dispositions are detachment properties.** Each detachment ships with one disposition tag (e.g. Advanced Acquisition Cadre = Reconnaissance; Lords of the Forge = Reconnaissance). At list-build, your army picks ONE disposition from across the detachments you've taken. [Community]
  - **Schema implication:** `detachment.schema.json` gains `disposition: enum` (not a free list-time field).
- Open: total DP budget at 2000 points (no cap stated). Whether disposition is constrained to detachments actually taken vs free from all sourced detachments' tags.

### Rules clarifications & confirmations

- **Terrain & LoS:** all terrain treated as 10e Towering by default. A model toeing into a terrain footprint allows the unit it belongs to to draw LoS from inside / touching that terrain (bidirectional — you can see and be seen through it for that piece). Reinforces the objective-as-footprint work already planned.
- **Cover:** non-infantry still gain cover from terrain between attacker and target — unchanged from 10e.
- **Fast-rolling:** roll all saves at once, allocate failed saves to models in any order (e.g. take all 1s/2s on rank-and-file, put 4s onto a character with a 4++).
- **Indirect fire:** hits on 6s by default; restored to BS (4+ in the source example) if another unit from the firing army has LoS to the target.
- **Coherency:** 9" max bubble per unit (confirmed).
- **Consolidation:** no longer required to end closer to nearest objective; must end on an objective somewhere.
- **Leader vs Support attachments:** any unit may take both, max 1 of each type. Weirdboy and Librarian confirmed as **Leader** (not Support).
- **Gretchin still generate CP on 4+** (unchanged).
- **Rapid Ingress:** unchanged from 10e.
- **Unit attachments:** confirmed as a list-building-time decision in 11e. Schema implication: list builders must emit attachment relationships; `army-assist` and `shadowboxing` parsers can rely on that signal rather than inferring at deployment time.
- **Coherency (full rule):** every model within **2"** of at least one other model in its unit AND within **9"** of every other model in its unit. Measured base-to-base; effective bubble is 9" + base sizes. [Community]
- **Charge phase reorder:** charge targets are declared **after** the charge roll, not before. All charges are 1" longer because requirement is now base-to-base contact (was 0.5"). [Community] — Confirms `shadowboxing` "Charge phase reorder" migration item.
- **Overrun (new mechanic):** if a unit was eligible to fight at the start of the fight step but is no longer engaged (because another unit killed its opponents), it may make an **overrun fight**: pile in again and fight. [Community] — Replaces 10e Pile-in/Consolidate variants; aligns with the migration doc's existing `ActiveTool::Overrun` plan.
- **Engagement range during fighting:** 2" engagement only; base-to-base second-rank fighting requirement appears removed. [Community, implied]
- **Pivot movement costs:** appear removed in 11e. [Community, implied]
- **Scout + Infiltrate:** a unit with both abilities may use only one. [Community]
- **Hazardous:** 1 mortal wound on rolls of 1 or 2 for infantry; 3 MW on 1 for characters, vehicles, monsters. [Community]
- **Battle-shock:** tests trigger at **or below half-strength** (was "below half"). Once shocked, a unit must pass a test to recover — **Insane Bravery does not break out of battle-shock**. [Community]
- **Mixed defensive profiles:** when allocating saves across models with different profiles, you declare the order in which models take saves. [Community]
- **Enhancements (army-wide):** cap of 4 enhancements at 2000 points. [Community]
- **Unit upgrades (NEW):** a different category from enhancements — each takes 1 slot from the 4-enhancement cap but can be applied to up to 3 units. Some detachment-specific enhancements don't count toward the cap (e.g. Black Templars Anointed Champion). [Community]
- **Cover (non-infantry):** still requires terrain to obscure "some of the model" between attacker and target — unchanged structurally, confirmation only. [Community]
- **Display of Might** scoring changed (see Secondary mission updates below).

### Force-disposition matrix

Each player chooses a disposition during list-building. The pair (your disposition, opponent's disposition) determines **your** primary mission; your opponent reads their own card to derive theirs. Matrix is **asymmetric**.

Five archetypes — 3 of 5 names now known:

| Icon | Colour | Name | Source |
|---|---|---|---|
| Diamond | yellow | Priority Assets | confirmed (card) |
| Eye | teal | Reconnaissance | confirmed (card) |
| Skull | green | Purge the Foe | [TBC — user-supplied name, card not yet captured] |
| Sword or X | red / blue | Disruption | [Community] — name confirmed, icon mapping TBC |
| (one of Sword / X) | — | `[TBC]` | unnamed |

Quote from community doc: "Your disposition versus your opponent's one will decide what Primary Mission each of you play, and each side will be playing a different Primary Mission unless there's a disposition mirror match." [Community]

| Your disposition ↓ \ vs opponent → | Skull (Purge the Foe) | Sword | X | Eye (Reconnaissance) | Diamond (Priority Assets) |
|---|---|---|---|---|---|
| **Priority Assets (Diamond)** | Secure Asset | Vital Link | Extract Relic ✱ | **Vanguard Operation** ✱ | Sabotage |
| **Reconnaissance (Eye)**      | Reconnaissance Sweep | Triangulation | Surveil the Foe | Gather Intel | **Search and Scour** ✱ |
| **Purge the Foe (Skull)**     | `[TBC]` | `[TBC]` | `[TBC]` | `[TBC]` | `[TBC]` |
| **Disruption** (Sword or X)   | `[TBC]` | `[TBC]` | `[TBC]` | `[TBC]` | `[TBC]` |
| **(unnamed)**                 | `[TBC]` | `[TBC]` | possibly Locate and Deny ✱ | `[TBC]` | Locate and Deny ✱ (see below) |

✱ = full card text captured below.

**Triangulation [Community]:** In the Eldar vs AdMech game, AdMech played **Extract Relic** (which the matrix shows is Priority Assets vs X). So AdMech = Priority Assets, Eldar = X-icon disposition in that game. Eldar's primary in the same game is **Locate and Deny** — therefore the (X, Diamond) cell = Locate and Deny. The X-icon archetype could be Disruption or the still-unnamed one; the Locate and Deny → "operation marker" / counter-disruption mechanic *feels* like Disruption thematically. Marked tentatively.

Flavour text:
- **Priority Assets:** "You order your forces to prioritise the recovery, defence or destruction of strategic assets."
- **Reconnaissance:** "Only a fool blunders into the jaws of a trap. You deploy forward recon units to probe for threats and weaknesses."

### Primary mission cards (captured)

#### Vanguard Operation
Triggered when: **Priority Assets** player vs **Reconnaissance** opponent.

> "Striking deep beyond the front lines, your forces must employ speed and cunning to secure their objectives before the enemy responds."

- **Any battle round** — end of your turn:
  - **4 VP** — a friendly unit performed a vanguard operation this turn (see reverse).
  - **2 VP** — one or more enemy units were destroyed this turn.
- **Second battle round onwards** — end of your Command phase (or end of your turn in BR5):
  - **4 VP** — you control one or more objectives (excluding your home objective).
- **End of the battle**:
  - **10 VP** — you control your opponent's home objective.

**Reverse action — "Vanguard Operation"** [Community]:
- Started in the **shooting phase** by a friendly unit in a terrain area in your opponent's territory.
- **Succeeds** if no enemy units remain in that terrain area at end of your turn.
- Successful completion is what triggers the 4 VP "performed a vanguard operation this turn" award above.

#### Search and Scour
Triggered when: **Reconnaissance** player vs **Priority Assets** opponent.

> "Forward elements report enemy movement in this sector. Move out, locate the foes and halt their operation before it gathers momentum."

- **Any battle round** — end of your turn:
  - **3 VP** — you control one or more central objectives.
  - **2 VP** — one or more enemy units that started the turn within a terrain area are destroyed.
- **Second battle round onwards** — end of your Command phase (or end of your turn in BR5):
  - **4 VP per objective** — for each objective you control (excluding your home).
- **End of the battle**:
  - **5 VP** — no enemy units are wholly within your territory.

#### Extract Relic [Community]
Triggered when: **Priority Assets** player vs **X-icon** opponent. (Observed in AdMech vs Eldar game.)

Mission-specific mechanic — **Sensor Sweep action** + **operation marker**:
- One operation marker exists per battle, on a central objective.
- Your unit in range of the central objective performs **Sensor Sweep**; the marker is removed at end of your turn if you still hold the objective. Repeatable per turn for 4 VP.

- **Any battle round** — end of your turn:
  - **4 VP per Sensor Sweep action completed.**
  - **3 VP** — destroyed an enemy unit that started the turn in range of an objective.
  - **4 VP** — only one operation marker remains, you're on it, and no enemies are on its terrain.
- **Second battle round onwards** — end of your Command phase (or end of your turn in BR5):
  - **4 VP per objective** held (excluding your home).
- **End of the battle**:
  - **5 VP** — on the final marker with no enemies present.

Open: how Extract Relic differs structurally from Vital Link / Secure Asset / Sabotage in the Priority Assets row — all share the "asset recovery" theme but should have distinct mechanics.

#### Locate and Deny [Community]
Triggered when: **X-icon** player vs **Priority Assets** opponent. (Eldar's mission in the AdMech vs Eldar game.)

- **Any battle round** — end of your turn:
  - **4 VP** — destroyed an enemy unit that started the turn in range of an objective.
  - **4 VP** — only one operation marker remains, you're on it, and no enemies are on its terrain.
- **Second battle round onwards** — end of your Command phase (or end of your turn in BR5):
  - **4 VP per objective** held (excluding your home).
- **End of the battle**:
  - **5 VP** — on the final marker with no enemies present.

Note: Extract Relic and Locate and Deny share the operation-marker / single-marker-remaining mechanics. The difference is whether your side proactively removes markers (Sensor Sweep action — Extract Relic) vs reactively scores on enemy units starting in range of an objective (Locate and Deny's primary scoring). Pairs together cleanly.

### Battle-ploy / mission-tied secondaries (Game 1)

The two armies played opposed "ploy" secondaries — assumed tied to the mission pair, not drawn from the secondary deck.

#### Unstoppable Force (Orks, Game 1)
- **3 VP** — for a unit kill in your turn.
- **3 VP** — for taking an objective you didn't hold at start of your turn.
- **4 VP** — in your command phase (or end of turn in BR5) for each objective apart from your home.
- **5 VP** — at end of battle for holding one or more central objective.

#### Immovable Object (Marines, Game 1)
- **3 VP** — for holding one or more central objective at end of your turn.
- **5 VP per objective** — held apart from your home, in your 2nd–4th command phase (end of turn in 5th).

Open: are these "ploys" mission-tied or deck-drawn? Schema implication — might be a third card category alongside primary + secondary.

### Secondary mission updates

- **Centre Ground** — renamed from "Area Denial" (10e). Mechanics presumed unchanged pending confirmation.
- **Plunder**
  - **Action** on a terrain area not within your territory → **5 VP**. [Community]
  - **Card-to-card reference:** can be redrawn if you also have **Cleanse** active. [Community] — confirms cards reference other cards by name. Need stable `secondary_card_id` referenced from this card's `when_drawn` block.
  - Earlier preview: marks the terrain area "plundered this turn" — transient per-turn state on the terrain piece (cleared on rollover).
- **Forward Position**
  - **5 VP** for holding your opponent's home **or all expansion objectives** in BR1.
  - Can be **redrawn** in BR1 (standard secondary redraw mechanic).
  - Open: "expansion objectives" — user reading is "the expansion closest to your home that isn't the centre objective." Card text says "all expansion objectives." Wording discrepancy — confirm whether it's the single closest expansion or all non-centre non-home objectives.
- **Outflank** (tiered award — single award per scoring event, best tier wins)
  - **3 VP** — one or more friendly units within 6" of a battlefield edge and not in your territory.
  - **5 VP** — two or more friendly units on opposite battlefield edges (one may be in your territory).
- **Display of Might** (10e holdover, updated)
  - Same eligibility conditions as 10e.
  - Now scores **2 VP** in your turn or **5 VP** in opponent's turn.
  - Held-card semantics: you may hold rather than score in your own turn even when eligible. Schema implication — `awards` need optional held-trigger timing, not just "score on completion."
- **Burden of Trust** [Community]
  - Pick a unit to guard each objective.
  - **2 VP per objective** still guarded by the end of your opponent's turn (or end of battle).
  - Schema: card needs per-objective unit-assignment state tracked across turns.
- **Beacon** [Community]
  - Pick a unit on the battlefield (or in a transport) to be your beacon unit.
  - At the end of your opponent's next turn (or end of battle):
    - **3 VP** if beacon is on the battlefield and not in its deployment zone.
    - **5 VP** if beacon is on the battlefield and not in your territory.
  - Schema: single-target unit-binding (similar to "marked target" cards in 10e), with tiered award by spatial predicate.
- **Engage on All Fronts (revised)** [Community]
  - No longer has a 2-quarter score.
  - Now worth **3 or 5 VP** as a regular secondary (or **2 or 4 VP** if taken as Fixed).
  - Schema implication: cards expose both Tactical and Fixed VP values per award; `vp_fixed` / `vp_tactical` fields already match this shape.
- **Cleanse** [Community, referenced only] — name surfaced via Plunder's redraw clause. Mechanics TBC.

Open: are Plunder, Centre Ground, etc. universal or restricted by disposition pairing? Doc doesn't constrain them.

### Lift-to-`40kdc-data` checklist (next pass)

- [ ] Draft `force-disposition.schema.json` — 5 archetype enum (Priority Assets, Reconnaissance, Disruption, Purge the Foe `[TBC]`, 1 unnamed); asymmetric `(yours, theirs) → primary_mission_id` lookup table. Dispositions are detachment-tagged, not free.
- [ ] Add `disposition: enum` and `points: int` to `detachment.schema.json`. Backfill from the captured cost/disposition pairs (Ceramite Sentinels, Dread Mob, Kauyon, Take and Hold, Aspect Host, Skitarii Hunter Cohort, Advanced Acquisition Cadre, Lords of the Forge).
- [ ] Draft `primary-mission.schema.json` — multi-block card structure (VP-award blocks with `trigger`, `when`, `vp`). Fixtures: Vanguard Operation, Search and Scour, Extract Relic, Locate and Deny.
- [ ] Add **operation-marker** primitive to terrain / mission schema (Extract Relic / Locate and Deny). Single-marker-per-battle, removable-on-action mechanic.
- [ ] Add **per-mission action types** to the primary-mission schema: Sensor Sweep (Extract Relic), Vanguard Operation (the eponymous mission's reverse action). These are distinct from secondary-card actions but share the action structure.
- [ ] Draft `secondary-card.schema.json` (per existing migration-doc design) — fixtures: Outflank (tiered awards), Display of Might (held-card timing + Fixed/Tactical VP split), Forward Position (BR1 redraw), Plunder (action + redraw-if-Cleanse-active), Burden of Trust (per-objective unit-assignment state), Beacon (single-target unit-binding + tiered spatial award), Engage on All Fronts (Fixed/Tactical VP split).
- [ ] **Card-to-card references** as stable IDs — Plunder's "redraw if Cleanse active" forces this. Need `secondary_card_id` referenced from `when_drawn` blocks.
- [ ] Decide whether "battle ploy" mission-tied secondaries (Unstoppable Force, Immovable Object) are a third card category or share the secondary schema with a `mission_tied: true` flag.
- [ ] **Enhancements vs Unit Upgrades** as distinct schema entities. Enhancements cap 4 / 2000 pts army-wide; unit upgrades take 1 slot but apply to up to 3 units. Some detachment-specific enhancements bypass the cap.
- [ ] **Overrun** action type in the Ability DSL — "eligible-to-fight at start of fight step AND no-longer-engaged → may pile-in-and-fight again." Distinct from base fight.
- [ ] **Battle-shock revisions** in the unit/test DSL — trigger at "at or below half-strength" (not "below"), and "shocked → must pass test to recover" (no Insane Bravery override).

---

## Sequencing & dependencies

Strict ordering where dependencies exist; otherwise parallel.

1. **`40kdc-data`: schema audit + 11e `game-version` published as npm + Rust crate.** Gates everything downstream.
2. **`shadowboxing` (bevy-deploy-helper): cut `10e-final` tag.** Then in any order:
   - **Self-contained, no data dep:** charge reorder, Overrun migration, objective-as-footprint OC wiring, terrain-editor objective-marker UI, list-iteration UX (cross-list config copy is the headline), territory model. Useful early-progress beachhead — the bulk of the bevy work doesn't actually block on `40kdc-data` because it's mechanical/UI.
   - **Data-dependent:** mission/secondary migration, data pipeline swap to `40kdc-data` crate.
   - **GW-blocked:** force disposition (waiting on encoding format).
3. **`army-assist`: cut `10e-final` tag, swap data source.**
4. **Consortium site:** publish migration tracker once consumers land on `main`.

---

## Verification (cross-repo, before declaring 11e migration done)

- [ ] `shadowboxing`: `cargo test`, `cargo build`, `just check-wasm`, `just smoke-test` all pass. Round-trip a 10e save on the `10e-final`-tagged build and a fresh 11e save on `main` — confirm format separation.
- [ ] `shadowboxing`: drive a full 11e game in `just dev` — list build with disposition, mission select, deploy on terrain-area objectives, charge with roll-first flow, fight with Overrun, score with new primary + new secondaries.
- [ ] `40kdc-data`: `npm run validate` passes for all 11e content. Generated Rust + TS types compile in their consumers.
- [ ] `army-assist`: existing Cypress suite passes against 11e fixtures.
- [ ] Cross-repo: a single roster (e.g. `lists/world-eaters.txt`) loads identically into `shadowboxing` and `army-assist` with the same keyword/disposition derivation.
- [ ] Consortium site: migration tracker, reference consumers, contribution guide live.

---

## Out of scope (intentional)

- Effort/timeline estimates.
- Specific 11e rule contents — items reference categories flagged here; populate values when GW publishes.
- A single execution order across repos — sequencing above is the dependency graph, not a calendar.
- IP stance changes — `40kdc-data` already has a clear stance; secondary-card original-text fits the same model.
