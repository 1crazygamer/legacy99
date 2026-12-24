# LEGACY 99 v4.0 — Architecture & Engineering Invariants

LEGACY 99 is a mobile-first, offline-capable NBA & FIBA career simulator PWA built with Vanilla HTML, CSS, and JavaScript ES Modules (zero external frameworks or build steps).

## 1. Directory Structure

```text
legacy99/
├── AGENTS.md                  # Architecture reference & engineering invariants
├── index.html                 # PWA shell, dynamic team aura, compact HUD, 48px Liquid Glass morphing orb + retractable 4-tab dock
├── manifest.json              # Web App Manifest (#000000 OLED standalone PWA, real PNG icons)
├── sw.js                      # Network-first Service Worker for instant updates & offline play
├── assets/                    # Concept 01 Athletic Monogram icon (SVG + 180/192/512 PNGs for iOS/PWA)
├── icons/                     # Synced legacy icon paths (SVG + 192px/512px PNGs)
├── styles/
│   └── main.css               # iOS 26 Liquid Glass × Apple Fitness × NBA 2K27 OLED theme (max-width: 520px)
└── src/
    ├── main.js                # App bootstrap, central state store, morphing bubble dock controller, router, event delegation
    ├── data/
    │   ├── archetypes.js      # Position-specific archetypes (PG/SG/SF/PF/C) & OVR formula
    │   ├── badges.js          # 2K-style badge definitions, thresholds, effects, ATTR_META, economy/dilemma catalogs
    │   ├── fiba.js            # 12 FIBA national teams, event calendar & national roster builder
    │   └── nbaRosters.js      # 30-team NBA seed (390 real 2026-27 players), 2K POT/salary curves, 3-yr draft picks
    ├── engine/
    │   ├── arenaEngine.js     # 30 NBA arenas, 5 seating tiers, SeatGeek Deal Scores, dynamic demand, rafters & retired jerseys
    │   ├── chemistryRivalry.js # 5-tier Team Chemistry engine (OVR/FG%/APG/TOV/4Q clutch/Duo) & Organic Franchise Rivalries
    │   ├── draftScoutingEngine.js # 60-prospect annual Draft Class, Lv.0-3 Scouting, NBA Lottery & Interactive Draft Room
    │   ├── dynastyEngine.js   # Retirement Ceremony, Path A (Head Coach & GM Mode + 4 Tactical Schemes), Path B (Next-Gen Heirs) & Dynamic NBA All-Time Records
    │   ├── freeAgencyEngine.js # AI contract yearsLeft, FA Pool, smart AI signings, AI trades, GM FA pitching & Transactions ledger
    │   ├── injuryEngine.js    # Realistic NBA Injury System (4 tiers, Bio-Lab medical bonus, Play Through Pain, DNP recovery)
    │   ├── simEngine.js       # Rotation builder (player & coach Starting 5), possession-budget detailed box scores, fast AI-vs-AI sim
    │   ├── seasonFlow.js      # Regular season, All-Star Weekend, Play-In, Playoffs, FIBA, Draft & Cap/Apron offseason
    │   ├── tradeEngine.js     # Player & draft pick valuation (with injury discount), Cap/Apron trades, Duo Workout
    │   └── storage.js         # localStorage autosave, v3->v6 migration, JSON/base64 export & import
    └── ui/
        ├── icons.js           # SF-Symbol SVG icon kit, 30-team OLED glow palette, 2K27 shields & injury badges
        ├── creator.js         # Prospect Creator with position-locked archetypes & 2K27 color-coded bars
        ├── careerView.js      # Career tab: Regular, Injury Recovery Card, Coach Dashboard delegation, All-Star, Play-In, Playoffs, FIBA, Draft/FA/Recap
        ├── leagueView.js      # League views: Standings/Bracket (nicknames + team dots), Rivalries, Roster, Injuries, MVP, Office
        ├── arenaView.js       # SeatGeek-style top-down SVG Arena Bowl, floating price pins, rafters/retired jerseys & Deal Score controls
        ├── draftScoutingView.js # In-Season Scouting Hub (Mock Board + Lv.0-3 Reports) & Interactive Offseason Draft Room
        ├── dynastyView.js     # Retirement Ceremony, Head Coach & GM Dashboard, Next-Gen Heir Creator, Family Dynasty Tree & NBA All-Time Records
        ├── transactionsView.js # Offseason Moves & Transactions Hub (Top 10 Moves / My Team Moves) + Sign Free Agents card
        ├── brandDealsView.js  # Business hub (Fashion Label + Endorsements segmented control) & Legacy trophies/dynasty tree/rivalries/history
        ├── navDrawer.js       # Single-source-of-truth Liquid Glass menu hub (Player/League/Office/Business/System) & minimal headers
        └── modals.js          # iOS bottom sheets: Chemistry Breakdown, Box Score (with DNP footer), Team Inspector, Badges, Backup
```

## 2. Core Engineering Invariants

Every engine and UI module MUST preserve the following invariants:

### 2.1 User Rotation Guarantee & Injury Safety (`buildRotation`)
- Whenever `includeUser === true` and the user is **healthy** (or actively choosing *Play Through Pain* on a Day-to-Day/Minor injury), the user player **MUST** be placed into the active 10-man rotation **FIRST**, before filling the remaining 9 spots with the highest-OVR healthy teammates — the healthy user is **NEVER** sliced out regardless of OVR.
- When an AI player is injured (`p.injury.gamesLeft > 0`), they are excluded from the active rotation (`DNP - Injured`) and the next healthy bench player (11th–13th man) automatically steps up.
- When the user is injured and resting (`Rest & Heal 100%`), the user sits out cleanly (`DNP - Injured`, `box.userDnp = true`) without crashing `recordUserFromBox` or corrupting GP/averages, while 10 healthy teammates split the exact team minutes.
- Total team minutes in every detailed box score **MUST** sum strictly to `240` (NBA, All-Star, Play-In, Playoffs) or `200` (FIBA).

### 2.2 Box Score Accounting & Possession-Budget Integrity
- Every generated box score in `state.gameLogs` has teams `a` and `b` with `lines[]`, `q[0..3]`, and `score`.
- `simulateDetailedBoxScore` uses a shared team possession/scoring budget calibrated to `teamStrength - oppStrength` with unified user & AI usage shares, preventing inflated team scores or unrealistic 80-win streaks.
- `team.lines.reduce((sum, l) => sum + l.pts, 0) === team.score` strictly.
- `team.q.reduce((sum, q) => sum + q, 0) === team.score` strictly, with every quarter `> 0`.
- For every player line: `pts === tpm * 3 + (fgm - tpm) * 2 + ftm`, `fgm <= fga`, `tpm <= tpa`, `tpm <= fgm`.
- Ties are resolved cleanly before finalization by crediting a clutch 2-point make (`pts += 2`, `fgm += 1`, `fga += 1`) to a top scorer on the winning side.
- Box score rendering supports both user games (`userSide === 'A' | 'B'`) and spectated games (`userSide === null`, e.g., All-Star Game when user is not selected).
- Postseason awards (ROTY, MVP, All-NBA, Finals MVP) are decided by true league-wide / Finals series stats rather than auto-awarded to the user.

### 2.3 Simulation Speed & UI Reactivity
- Full 10-man detailed box scores are generated **ONLY** for games involving the user (plus the single mid-season All-Star Game).
- AI-vs-AI games across Regular Season, Play-In, and Playoffs use lightweight probability/leader simulation so `+1G`, `+5G`, `+15G`, and `Season` execute synchronously in milliseconds.
- Every state-mutating action calls `save()` and `renderAll()`, immediately refreshing the HUD, season averages, cash, fans, TP, Box Logs, and notification dots without requiring a tab switch.

### 2.4 State Machine & Season Lifecycle
The `state.phase` state machine flows strictly along:
1. `regular` (Games `0 -> 45`, Trade Deadline at Game 52, in-season Scouting Points accrued every game)
2. `allstar` (Mid-season All-Star Weekend after Game 45; sets `state.allStarDone = true` and resumes `regular` at Game 45 -> 82)
3. `playin` (NBA Play-In Tournament for seeds `7–10` in both conferences: `7v8` -> #7 seed; `9v10` winner vs `7v8` loser -> #8 seed)
4. `playoffs` (16-team Best-of-7 bracket: First Round -> Conf Semis -> Conf Finals -> NBA Finals)
5. `offseason` (`step`: `'fiba_invite'` -> `'fiba_play'` (if accepted) -> `'draft_room'` (if GM/Draft authority unlocked & owns picks, else auto-sim) -> `'draft_fa'` -> `'recap'` -> `startNextSeason()` back to `regular`)

### 2.5 Position-Specific Archetypes & Build Ceilings
- Archetypes in `src/data/archetypes.js` are partitioned strictly by position (`PG`, `SG`, `SF`, `PF`, `C`).
- Switching position in the Player Creator automatically resets the selected archetype to a valid option for the new position.
- `getArchetypeCaps(pos, archetype)` enforces authentic NBA 2K-style per-attribute ceilings (peak build ceiling `94–96 OVR` with preserved off-archetype weaknesses around `78–84`), preventing 99-across-all-6-attributes builds.
- Elite training costs scale steeply above `83` and `91` (`getAttrCost`), and Duo Workout skill mastery applies diminishing returns at elite ratings while respecting archetype caps.

### 2.6 Real 2026–27 NBA Rosters, Playoff Parity & Duo Workout
- `NBA_SEED` in `src/data/nbaRosters.js` ships with **390 unique real 2026–27 NBA players** (13 real players per team across all 30 franchises, zero fictional Day-1 players).
- Active young prospects carry calibrated `74–98` POT caps (preventing multi-season 95+ OVR league inflation) with clear development trajectories: rapid rookie/sophomore growth ages `19–22`, prime development `23–25`, steady prime plateau `26–30`, and gentle veteran decline `31+`.
- **Duo Workout** (`DUO_WORKOUT_COOLDOWN = 10` official NBA games) lets the user pick one roster teammate and pay Cash to upgrade both the teammate (POT boost + youth OVR development progress + offseason growth edge) and the user (Training XP + capped targeted skill mastery + `+2.0` Team Chemistry).
- NBA Playoffs use authentic `2-2-1-1-1` home-court advantage (`+1.35` Team OVR home edge), tightened playoff pace/defensive parity, and capped Franchise Staff (`MAX_STAFF_LEVEL = 5`) so championships remain hard-earned rather than automatic multi-peat dynasties.

### 2.7 Economy: Seasonal Brand Collections & Dynamic Momentary Sponsorships
- **Fashion Brand (`Brand` tab):** Capped at `MAX_BRAND_LEVEL = 5` across Design, Supply, Editorial, and Flagships. Drops are limited to `MAX_DROPS_PER_SEASON = 2` (Fall/Winter & Spring/Summer) with a `25`-game studio cooldown and an `18`-game retail window where unsold inventory clears at a `45%` wholesale markdown, eliminating infinite drop farming.
- **Dynamic Endorsements (`Deals` tab):** Up to `MAX_ACTIVE_SPONSORS = 3` concurrent category-exclusive contracts, each lasting a finite game term (`18–150G`) with signing bonus, per-game pay/fans, and completion bonus upon finishing. Momentary offers arrive dynamically from an 18-brand pool on market cycles, `35+` PTS bursts, All-Star nods, Playoffs, and Preseason tip-off — and expire automatically (`6–9G`) if ignored.

### 2.8 Salary Cap, Second Apron & Negotiable Draft Picks
- NBA CBA thresholds are enforced league-wide: `SALARY_CAP = $155M`, `LUXURY_TAX = $188M`, `SECOND_APRON = $215M`, with Rookie Scale contracts for ages `19–22` (`$2.5M–$13.5M`).
- Every one of the 30 NBA teams maintains tradable 1st and 2nd round picks for the next 3 upcoming drafts (`seasonYear`, `seasonYear + 1`, `seasonYear + 2`).
- Each pick tracks `{ id, year, round, origTeamId }`, allowing dynamic valuation based on `origTeamId`'s current standing/strength.
- The Trade Machine supports bundling multiple players and/or draft picks from both teams while enforcing roster bounds (10–15 players), salary-matching bands above the cap (`115% + $3M` / `125% + $6M`), and Second Apron outgoing-salary limits.
- Free Agency prioritizes suitors with real cap/tax room (plus incumbent Bird Rights), and `enforceLeagueSalaryCap` sheds excess high-salary veterans from over-apron clubs to under-cap teams every offseason.
- The Offseason NBA Draft uses each team's actual owned picks for `seasonYear`, injecting drafted rookies onto the owning team's roster and replenishing `seasonYear + 3` picks for all 30 teams.

### 2.9 Language, Persistence & Event Hygiene
- All UI labels, news, awards, modals, and copy are 100% English.
- Game state auto-persists to `localStorage` under `legacy99_v4_save` (with automatic migration from `legacy99_v3_save`, one-time real-roster sync for Season 1 saves, contract cap-scale migration, and v4.4 dynamic sponsorship + level-cap migration) and supports Export/Import JSON backup (plus v3 base64 import compatibility).
- UI interactivity uses event delegation (`data-action` attributes) rather than inline JS handlers to stay clean inside ES Modules and prevent string-escaping bugs.
