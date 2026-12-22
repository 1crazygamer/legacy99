# LEGACY 99 v4.0 — Architecture & Engineering Invariants

LEGACY 99 is a mobile-first, offline-capable NBA & FIBA career simulator PWA built with Vanilla HTML, CSS, and JavaScript ES Modules (zero external frameworks or build steps).

## 1. Directory Structure

```text
legacy99/
├── AGENTS.md                  # Architecture reference & engineering invariants
├── index.html                 # PWA shell, HUD, main container, bottom nav, modal mounts
├── manifest.json              # Web App Manifest (standalone portrait PWA, iOS Add to Home Screen)
├── sw.js                      # Service Worker for offline play & asset caching
├── icons/                     # PWA app icons (SVG + 192px/512px PNGs)
├── styles/
│   └── main.css               # Dark editorial theme, one-handed mobile layout (max-width: 520px)
└── src/
    ├── main.js                # App bootstrap, central state store, event delegation, render loop
    ├── data/
    │   ├── archetypes.js      # Position-specific archetypes (PG/SG/SF/PF/C) & OVR formula
    │   ├── badges.js          # 2K-style badge definitions, thresholds, effects, ATTR_META, economy/dilemma catalogs
    │   ├── fiba.js            # 12 FIBA national teams, event calendar & national roster builder
    │   └── nbaRosters.js      # 30-team NBA seed, 13-man roster hydration, 2K POT/salary curves, 3-yr draft picks
    ├── engine/
    │   ├── simEngine.js       # Rotation builder, detailed box scores (user games), fast AI-vs-AI sim
    │   ├── seasonFlow.js      # Regular season, All-Star Weekend, Play-In, Playoffs, FIBA, Draft & Offseason progression
    │   ├── tradeEngine.js     # Player & draft pick valuation, multi-asset trades, Duo Workout (10-game cooldown)
    │   └── storage.js         # localStorage autosave, v3->v4 migration, JSON/base64 export & import
    └── ui/
        ├── creator.js         # Prospect Creator with position-locked archetypes & attribute allocation
        ├── careerView.js      # Career tab: Regular, All-Star, Play-In, Playoffs, FIBA, Draft/FA, Train, Badges, Box Logs
        ├── leagueView.js      # League tab: Standings/Brackets, Roster, MVP Race/News, Front Office (Duo Workout + Trade Machine)
        ├── brandDealsView.js  # Brand (fashion empire), Deals (contract & sponsors), Legacy (trophies, history, backup)
        └── modals.js          # Full Box Score modal, Team Inspector modal, Export/Import backup & confirmations
```

## 2. Core Engineering Invariants

Every engine and UI module MUST preserve the following invariants:

### 2.1 User Rotation Guarantee (`buildRotation`)
- Whenever `includeUser === true` (NBA Regular Season, All-Star Game when selected, Play-In, Playoffs, and FIBA), the user player **MUST** be placed into the active 10-man rotation **FIRST**, before filling the remaining 9 spots with the highest-OVR teammates.
- The user player must **NEVER** be sliced out of a rotation regardless of how low their OVR is compared to teammates.
- Total team minutes in every detailed box score **MUST** sum strictly to `240` (NBA, All-Star, Play-In, Playoffs) or `200` (FIBA).

### 2.2 Box Score Accounting Integrity
- Every generated box score in `state.gameLogs` has teams `a` and `b` with `lines[]`, `q[0..3]`, and `score`.
- `team.lines.reduce((sum, l) => sum + l.pts, 0) === team.score` strictly.
- `team.q.reduce((sum, q) => sum + q, 0) === team.score` strictly, with every quarter `> 0`.
- For every player line: `pts === tpm * 3 + (fgm - tpm) * 2 + ftm`, `fgm <= fga`, `tpm <= tpa`, `tpm <= fgm`.
- Ties are resolved cleanly before finalization by crediting a clutch 2-point make (`pts += 2`, `fgm += 1`, `fga += 1`) to a top scorer on the winning side.
- Box score rendering supports both user games (`userSide === 'A' | 'B'`) and spectated games (`userSide === null`, e.g., All-Star Game when user is not selected).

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

### 2.6 NBA 2K-Style Potential (POT) & Duo Workout
- Active young prospects carry realistic `75–99` POT caps with clear development trajectories: rapid growth ages `19–24`, steady prime plateau ages `25–30`, and gentle veteran decline ages `31+`.
- **Duo Workout** (`DUO_WORKOUT_COOLDOWN = 10` official NBA games) lets the user pick one roster teammate and pay Cash to upgrade both the teammate (POT boost + youth OVR development progress + offseason growth edge) and the user (Training XP + targeted skill mastery based on the partner's position & OVR strength + `+2.5` Team Chemistry).

### 2.7 Negotiable Draft Picks & Real Draft Ownership
- Every one of the 30 NBA teams maintains tradable 1st and 2nd round picks for the next 3 upcoming drafts (`seasonYear`, `seasonYear + 1`, `seasonYear + 2`).
- Each pick tracks `{ id, year, round, origTeamId }`, allowing dynamic valuation based on `origTeamId`'s current standing/strength.
- The Trade Machine supports bundling multiple players and/or draft picks from both teams while enforcing roster bounds (10–15 players).
- The Offseason NBA Draft uses each team's actual owned picks for `seasonYear`, injecting drafted rookies onto the owning team's roster and replenishing `seasonYear + 3` picks for all 30 teams.

### 2.8 Language, Persistence & Event Hygiene
- All UI labels, news, awards, modals, and copy are 100% English.
- Game state auto-persists to `localStorage` under `legacy99_v4_save` (with automatic migration from `legacy99_v3_save`) and supports Export/Import JSON backup (plus v3 base64 import compatibility).
- UI interactivity uses event delegation (`data-action` attributes) rather than inline JS handlers to stay clean inside ES Modules and prevent string-escaping bugs.
