# LEGACY 99 v4.0 — Architecture & Engineering Invariants

LEGACY 99 is a mobile-first, offline-capable NBA & FIBA career simulator PWA built with Vanilla HTML, CSS, and JavaScript ES Modules (zero external frameworks or build steps).

## 1. Directory Structure

```text
legacy99/
├── AGENTS.md                  # Architecture reference & engineering invariants
├── index.html                 # PWA shell, dynamic team aura, compact HUD, floating Liquid Glass nav
├── manifest.json              # Web App Manifest (#000000 OLED standalone PWA, real PNG icons)
├── sw.js                      # Network-first Service Worker for instant updates & offline play
├── assets/                    # Concept 01 Athletic Monogram icon (SVG + 180/192/512 PNGs for iOS/PWA)
├── icons/                     # Synced legacy icon paths (SVG + 192px/512px PNGs)
├── styles/
│   └── main.css               # iOS 26 Liquid Glass × Apple Fitness × NBA 2K27 OLED theme (max-width: 520px)
└── src/
    ├── main.js                # App bootstrap, central state store, dynamic team theme, event delegation
    ├── data/
    │   ├── archetypes.js      # Position-specific archetypes (PG/SG/SF/PF/C) & OVR formula
    │   ├── badges.js          # 2K-style badge definitions, thresholds, effects, ATTR_META, economy/dilemma catalogs
    │   ├── fiba.js            # 12 FIBA national teams, event calendar & national roster builder
    │   └── nbaRosters.js      # 30-team NBA seed (390 real 2026-27 players), 2K POT/salary curves, 3-yr draft picks
    ├── engine/
    │   ├── simEngine.js       # Rotation builder, possession-budget detailed box scores, fast AI-vs-AI sim
    │   ├── seasonFlow.js      # Regular season, All-Star Weekend, Play-In, Playoffs, FIBA, Draft & Cap/Apron offseason
    │   ├── tradeEngine.js     # Player & draft pick valuation, Cap/Apron trades, Duo Workout (10-game cooldown)
    │   └── storage.js         # localStorage autosave, v3->v4 migration, JSON/base64 export & import
    └── ui/
        ├── icons.js           # SF-Symbol SVG icon kit, 30-team OLED glow palette & 2K27 shield-crest generator
        ├── creator.js         # Prospect Creator with position-locked archetypes & 2K27 color-coded bars
        ├── careerView.js      # Career tab: Regular, All-Star, Play-In, Playoffs, FIBA, Draft/FA, 2K27 Bars, Shields, Logs
        ├── leagueView.js      # League tab: Standings/Brackets, Cap-Aware Roster, MVP Race/News, Front Office
        ├── brandDealsView.js  # Brand (fashion empire), Deals (contract & sponsors), Legacy (Apple Fitness trophies, history)
        └── modals.js          # iOS bottom sheets: Box Score, Team Inspector, 2K27 Badge Detail, Export/Import
```

## 2. Core Engineering Invariants

Every engine and UI module MUST preserve the following invariants:

### 2.1 User Rotation Guarantee (`buildRotation`)
- Whenever `includeUser === true` (NBA Regular Season, All-Star Game when selected, Play-In, Playoffs, and FIBA), the user player **MUST** be placed into the active 10-man rotation **FIRST**, before filling the remaining 9 spots with the highest-OVR teammates.
- The user player must **NEVER** be sliced out of a rotation regardless of how low their OVR is compared to teammates.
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
1. `regular` (Games `0 -> 45`)
2. `allstar` (Mid-season All-Star Weekend after Game 45; sets `state.allStarDone = true` and resumes `regular` at Game 45 -> 82)
3. `playin` (NBA Play-In Tournament for seeds `7–10` in both conferences: `7v8` -> #7 seed; `9v10` winner vs `7v8` loser -> #8 seed)
4. `playoffs` (16-team Best-of-7 bracket: First Round -> Conf Semis -> Conf Finals -> NBA Finals)
5. `offseason` (`step`: `'fiba_invite'` -> `'fiba_play'` (if accepted) -> `'draft_fa'` -> `startNextSeason()` back to `regular`)

### 2.5 Position-Specific Archetypes
- Archetypes in `src/data/archetypes.js` are partitioned strictly by position (`PG`, `SG`, `SF`, `PF`, `C`).
- Switching position in the Player Creator automatically resets the selected archetype to a valid option for the new position.

### 2.6 Real 2026–27 NBA Rosters, NBA 2K POT & Duo Workout
- `NBA_SEED` in `src/data/nbaRosters.js` ships with **390 unique real 2026–27 NBA players** (13 real players per team across all 30 franchises, zero fictional Day-1 players).
- Active young prospects carry calibrated `74–98` POT caps (preventing multi-season 95+ OVR league inflation) with clear development trajectories: rapid rookie/sophomore growth ages `19–22`, prime development `23–25`, steady prime plateau `26–30`, and gentle veteran decline `31+`.
- **Duo Workout** (`DUO_WORKOUT_COOLDOWN = 10` official NBA games) lets the user pick one roster teammate and pay Cash to upgrade both the teammate (POT boost + youth OVR development progress + offseason growth edge) and the user (Training XP + targeted skill mastery based on the partner's position & OVR strength + `+2.5` Team Chemistry).

### 2.7 Salary Cap, Second Apron & Negotiable Draft Picks
- NBA CBA thresholds are enforced league-wide: `SALARY_CAP = $155M`, `LUXURY_TAX = $188M`, `SECOND_APRON = $215M`, with Rookie Scale contracts for ages `19–22` (`$2.5M–$13.5M`).
- Every one of the 30 NBA teams maintains tradable 1st and 2nd round picks for the next 3 upcoming drafts (`seasonYear`, `seasonYear + 1`, `seasonYear + 2`).
- Each pick tracks `{ id, year, round, origTeamId }`, allowing dynamic valuation based on `origTeamId`'s current standing/strength.
- The Trade Machine supports bundling multiple players and/or draft picks from both teams while enforcing roster bounds (10–15 players), salary-matching bands above the cap (`115% + $3M` / `125% + $6M`), and Second Apron outgoing-salary limits.
- Free Agency prioritizes suitors with real cap/tax room (plus incumbent Bird Rights), and `enforceLeagueSalaryCap` sheds excess high-salary veterans from over-apron clubs to under-cap teams every offseason.
- The Offseason NBA Draft uses each team's actual owned picks for `seasonYear`, injecting drafted rookies onto the owning team's roster and replenishing `seasonYear + 3` picks for all 30 teams.

### 2.8 Language, Persistence & Event Hygiene
- All UI labels, news, awards, modals, and copy are 100% English.
- Game state auto-persists to `localStorage` under `legacy99_v4_save` (with automatic migration from `legacy99_v3_save`, one-time real-roster sync for Season 1 saves, and contract cap-scale migration) and supports Export/Import JSON backup (plus v3 base64 import compatibility).
- UI interactivity uses event delegation (`data-action` attributes) rather than inline JS handlers to stay clean inside ES Modules and prevent string-escaping bugs.
