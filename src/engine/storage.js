import { NBA_SEED, calcPot, createTeamPicks, estimateSalary, hydrateSeedPlayer } from '../data/nbaRosters.js';
import { SPONSORS, MAX_ACTIVE_SPONSORS, MAX_BRAND_LEVEL, MAX_STAFF_LEVEL } from '../data/badges.js';
import { spawnSponsorOffer } from './simEngine.js';
import { ensureChemistryRivalryState, ensureNextOpponent } from './chemistryRivalry.js';
import { ensureInjuryState } from './injuryEngine.js';
import { ensureArenaState } from './arenaEngine.js';
import { ensureTransactionsAndFAState, deduplicateLeagueRosters } from './freeAgencyEngine.js';
import { ensureDraftScoutingState } from './draftScoutingEngine.js';
import { ensureDynastyAndRecordsState } from './dynastyEngine.js';

export const SAVE_KEY = 'legacy99_v4_save';
export const LEGACY_V3_KEY = 'legacy99_v3_save';

/**
 * Ensures any loaded or imported save (v3 or v4) conforms strictly to the latest v4 schema.
 */
export function migrateState(raw) {
  if (!raw || typeof raw !== 'object' || !raw.player || !Array.isArray(raw.league)) {
    return null;
  }

  const s = raw;
  s.version = 4;

  // Career stats migration
  s.player.careerStats = {
    gp: 0,
    pts: 0,
    reb: 0,
    ast: 0,
    rings: 0,
    mvps: 0,
    fmvps: 0,
    allStars: 0,
    allStarMvps: 0,
    allNba: 0,
    roty: 0,
    fibaGold: 0,
    fibaMedals: 0,
    fibaMvp: 0,
    ...(s.player.careerStats || {})
  };

  s.player.seasonStats = {
    gp: 0, min: 0, pts: 0, reb: 0, ast: 0, stl: 0, blk: 0,
    fgm: 0, fga: 0, tpm: 0, tpa: 0, tov: 0,
    ...(s.player.seasonStats || {})
  };

  s.player.skillProgress = {
    shooting: 0,
    finishing: 0,
    playmaking: 0,
    perimDef: 0,
    intDef: 0,
    athleticism: 0,
    ...(s.player.skillProgress || {})
  };

  // Season flow v4 fields
  if (typeof s.allStarDone !== 'boolean') {
    s.allStarDone = (s.gameDay || 0) >= 45;
  }
  if (!('allStar' in s)) s.allStar = null;
  if (!('playIn' in s)) s.playIn = null;
  if (typeof s.duoWorkoutCooldown !== 'number') s.duoWorkoutCooldown = 0;
  if (!Array.isArray(s.gameLogs)) s.gameLogs = [];
  if (!Array.isArray(s.sponsors)) s.sponsors = [];
  if (!Array.isArray(s.history)) s.history = [];
  if (!Array.isArray(s.news)) s.news = [];

  // Safely default v4.6 Chemistry/Rivalries, v4.7 Injuries, v4.8 Arena, v4.9 Free Agency, v5.0 Draft Scouting & v6.0 Dynasty/Records
  ensureChemistryRivalryState(s);
  ensureNextOpponent(s);
  ensureInjuryState(s);
  ensureArenaState(s);
  ensureTransactionsAndFAState(s);
  deduplicateLeagueRosters(s);
  ensureDraftScoutingState(s);
  ensureDynastyAndRecordsState(s);

  // Clamp staff & brand infrastructure to realistic max levels (prevents legacy infinite-farm saves)
  s.staff = {
    coach: Math.min(MAX_STAFF_LEVEL, Math.max(1, (s.staff && s.staff.coach) || 1)),
    analytics: Math.min(MAX_STAFF_LEVEL, Math.max(1, (s.staff && s.staff.analytics) || 1)),
    medical: Math.min(MAX_STAFF_LEVEL, Math.max(1, (s.staff && s.staff.medical) || 1))
  };

  s.brand = {
    unlocked: false,
    name: 'ATELIER ' + (s.player.jersey || '99'),
    design: 1,
    supply: 1,
    editorial: 1,
    flagships: 0,
    activeDrop: null,
    totalSoldOut: 0,
    totalRevenue: 0,
    dropsThisSeason: 0,
    dropCooldown: 0,
    ...(s.brand || {})
  };
  s.brand.design = Math.min(MAX_BRAND_LEVEL, Math.max(1, s.brand.design || 1));
  s.brand.supply = Math.min(MAX_BRAND_LEVEL, Math.max(1, s.brand.supply || 1));
  s.brand.editorial = Math.min(MAX_BRAND_LEVEL, Math.max(1, s.brand.editorial || 1));
  s.brand.flagships = Math.min(MAX_BRAND_LEVEL, Math.max(0, s.brand.flagships || 0));
  if (typeof s.brand.dropsThisSeason !== 'number') s.brand.dropsThisSeason = 0;
  if (typeof s.brand.dropCooldown !== 'number') s.brand.dropCooldown = 0;
  if (s.brand.activeDrop && typeof s.brand.activeDrop.gamesLeft !== 'number') {
    s.brand.activeDrop.windowGames = s.brand.activeDrop.windowGames || 18;
    s.brand.activeDrop.gamesLeft = 12;
  }

  // Migrate static forever-sponsors to dynamic time-limited activeSponsors + momentary sponsorOffers
  if (!Array.isArray(s.activeSponsors)) s.activeSponsors = [];
  if (!Array.isArray(s.sponsorOffers)) s.sponsorOffers = [];
  if (typeof s.sponsorCooldown !== 'number') s.sponsorCooldown = 8;

  if (!s.dynamicSponsorsV44) {
    if (s.activeSponsors.length === 0 && Array.isArray(s.sponsors) && s.sponsors.length > 0) {
      const legacyPicked = SPONSORS
        .filter((sp) => s.sponsors.includes(sp.id))
        .sort((a, b) => b.perGame - a.perGame)
        .slice(0, MAX_ACTIVE_SPONSORS);
      const seenCats = new Set();
      legacyPicked.forEach((sp, idx) => {
        if (seenCats.has(sp.cat)) return;
        seenCats.add(sp.cat);
        const rem = 32 + idx * 14;
        s.activeSponsors.push({
          id: `mig_${sp.id}_${idx}`,
          brandId: sp.id,
          name: sp.name,
          cat: sp.cat || 'Lifestyle',
          desc: sp.desc,
          dealType: 'Season Ambassador',
          perGame: sp.perGame,
          fansGame: sp.fansGame,
          bonus: sp.bonus,
          completionBonus: Math.round(sp.bonus * 0.6),
          totalGames: rem + 10,
          gamesLeft: rem,
          signedSeason: s.seasonNum || 1
        });
      });
    }
    if (s.sponsorOffers.length === 0) {
      spawnSponsorOffer(s, 'Agent Check-In');
    }
    s.dynamicSponsorsV44 = true;
  }

  // Ensure every NBA team has 3 future years of draft picks & NBA 2K POT bounds
  const baseYear = s.seasonYear || 2027;
  s.league.forEach((team) => {
    if (!Array.isArray(team.picks) || team.picks.length === 0) {
      team.picks = createTeamPicks(team.id, baseYear, 3);
    }
    if (Array.isArray(team.roster)) {
      team.roster.forEach((p) => {
        if (typeof p.pot !== 'number' || p.pot < p.ovr) {
          p.pot = calcPot(p.ovr, p.age || 25);
        }
        p.pot = Math.min(99, Math.max(p.ovr, p.pot));
        if (typeof p.duoDevXp !== 'number') p.duoDevXp = 0;
        if (typeof p.duoWorkouts !== 'number') p.duoWorkouts = 0;
      });
    }
  });

  // One-time upgrade for existing Season 1 saves: swap generated filler bench players for real 2026-27 NBA players
  if (!s.realRostersSynced && (s.seasonNum || 1) === 1) {
    const existingNames = new Set();
    s.league.forEach((t) => (t.roster || []).forEach((p) => existingNames.add(p.name)));

    s.league.forEach((team) => {
      const seedTeam = NBA_SEED.find((st) => st.id === team.id);
      if (!seedTeam || !Array.isArray(team.roster)) return;
      const missingReal = seedTeam.roster.filter((sp) => !existingNames.has(sp.n));
      let fillIdx = 0;
      team.roster = team.roster.map((p, idx) => {
        const isGeneratedBench = typeof p.id === 'string' && /_b\d+_/.test(p.id);
        if (isGeneratedBench && fillIdx < missingReal.length) {
          const realP = hydrateSeedPlayer(team.id, missingReal[fillIdx++], 20 + idx);
          existingNames.add(realP.name);
          return realP;
        }
        return p;
      });
      team.roster.sort((a, b) => b.ovr - a.ovr);
    });
    s.realRostersSynced = true;
  }

  // One-time contract normalization to rookie-scale / modern NBA salary curve for older saves
  if (!s.capRebalancedV42) {
    s.league.forEach((team) => {
      (team.roster || []).forEach((p) => {
        p.salary = estimateSalary(p.ovr, p.age || 25);
      });
    });
    s.capRebalancedV42 = true;
  }

  // Backfill box score metadata for older logs
  s.gameLogs.forEach((box) => {
    if (!box.type) {
      if (box.isFiba) box.type = 'fiba';
      else if (box.isPlayoff) box.type = 'playoff';
      else if (box.isPlayIn) box.type = 'playin';
      else if (box.isAllStar) box.type = 'allstar';
      else box.type = 'nba';
    }
  });

  return s;
}

export function loadState() {
  try {
    const raw = localStorage.getItem(SAVE_KEY) || localStorage.getItem(LEGACY_V3_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    const migrated = migrateState(parsed);
    if (migrated) {
      saveState(migrated);
    }
    return migrated;
  } catch {
    return null;
  }
}

export function saveState(state) {
  if (!state) return false;
  state.lastActive = Date.now();
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(state));
    return true;
  } catch {
    return false;
  }
}

export function clearSave() {
  try {
    localStorage.removeItem(SAVE_KEY);
    localStorage.removeItem(LEGACY_V3_KEY);
  } catch {
    // ignore storage errors
  }
}

export function exportStateJson(state) {
  return JSON.stringify(state, null, 2);
}

/**
 * Supports importing raw v4 JSON backup OR legacy v3 base64 save codes.
 */
export function parseImportedSave(rawText) {
  const trimmed = (rawText || '').trim();
  if (!trimmed) throw new Error('Empty save input.');

  let parsed = null;
  if (trimmed.startsWith('{')) {
    parsed = JSON.parse(trimmed);
  } else {
    // Support legacy v3 base64 string
    const decoded = decodeURIComponent(escape(atob(trimmed)));
    parsed = JSON.parse(decoded);
  }

  const migrated = migrateState(parsed);
  if (!migrated) throw new Error('Invalid LEGACY 99 save structure.');
  return migrated;
}
