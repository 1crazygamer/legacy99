/**
 * LEGACY 99 v6.0 — Retirement Ceremony, Head Coach & GM Mode,
 * Multi-Generational Dynasty Engine & Dynamic NBA All-Time Records
 */
import { calcPlayerOVR, getArchetypeCaps, getArchetypeSpec, getDefaultArchetype } from '../data/archetypes.js';
import { BADGES, fmt } from '../data/badges.js';
import { SALARY_CAP, SECOND_APRON, makeDraftPick } from '../data/nbaRosters.js';
import {
  getPlayerOVR,
  getMyTeam,
  getTeamOVR,
  getTeamPayroll,
  getBrandValuation,
  spawnSponsorOffer
} from './simEngine.js';
import { adjustChemistry, applyOffseasonCoreChemistry, pickNextOpponentId } from './chemistryRivalry.js';
import { isPlayerInjured, processOffseasonRecovery } from './injuryEngine.js';
import { ensureArenaState, resetSeasonArenaCounters } from './arenaEngine.js';
import { recordTransaction, getTeamStatusProfile } from './freeAgencyEngine.js';
import { resetSeasonDraftClass } from './draftScoutingEngine.js';

export const RETIREMENT_MIN_AGE = 34;
export const RETIREMENT_MIN_SEASON = 8;
export const RETIREMENT_REMINDER_AGE = 38;
export const COACH_DEV_COOLDOWN = 10;

// ================================================================
// HEAD COACH & GM TACTICAL SCHEMES
// ================================================================

export const TACTICAL_SCHEMES = [
  {
    id: 'pace_space',
    name: 'Pace & Space',
    shortName: 'Pace & Space',
    color: '#38BDF8',
    rgb: '56, 189, 248',
    tagline: '5-out spacing, high 3PT volume & transition triples',
    buffSummary: '+1.2 OVR • +5.0 PPG • +1.8% FG% • +8% 3PT',
    ovrMod: 1.2,
    paceMod: 5.0,
    oppPtsMod: 1.8,
    fgMod: 0.018,
    threeShareMod: 0.08,
    astMult: 1.07,
    rebMod: -0.4,
    tovMod: -0.1,
    clutchMod: 0.4
  },
  {
    id: 'grit_grind',
    name: 'Grit & Grind',
    shortName: 'Grit & Grind',
    color: '#FF3B30',
    rgb: '255, 59, 48',
    tagline: 'Physical half-court defense, paint control & glass dominance',
    buffSummary: '+1.4 OVR • -5.5 Opp PPG • +2.4 REB • -0.3 TOV',
    ovrMod: 1.4,
    paceMod: -3.2,
    oppPtsMod: -5.5,
    fgMod: 0.004,
    threeShareMod: -0.05,
    astMult: 0.96,
    rebMod: 2.4,
    tovMod: -0.3,
    clutchMod: 0.9
  },
  {
    id: 'seven_seconds',
    name: 'Seven Seconds',
    shortName: '7 Seconds',
    color: '#FF9F0A',
    rgb: '255, 159, 10',
    tagline: 'Relentless tempo, early-clock attacks & fast-break scoring',
    buffSummary: '+1.1 OVR • +8.5 PPG • +12% AST • High Tempo',
    ovrMod: 1.1,
    paceMod: 8.5,
    oppPtsMod: 4.5,
    fgMod: 0.012,
    threeShareMod: 0.04,
    astMult: 1.12,
    rebMod: 0.5,
    tovMod: 0.35,
    clutchMod: 0.3
  },
  {
    id: 'motion_offense',
    name: 'Motion Offense',
    shortName: 'Motion',
    color: '#30D158',
    rgb: '48, 209, 88',
    tagline: 'Constant off-ball cuts, unselfish ball movement & 4Q poise',
    buffSummary: '+1.5 OVR • +2.2% FG% • +14% AST • -0.5 TOV',
    ovrMod: 1.5,
    paceMod: 1.5,
    oppPtsMod: -1.4,
    fgMod: 0.022,
    threeShareMod: 0.03,
    astMult: 1.14,
    rebMod: 0.4,
    tovMod: -0.5,
    clutchMod: 1.2
  }
];

export const SIGNATURE_HEIR_BADGES = [
  { id: 'deadeye', label: 'Deadeye', cat: 'Shooting', desc: 'Inherited clutch contested shot-making' },
  { id: 'posterizer', label: 'Posterizer', cat: 'Finishing', desc: 'Inherited explosive rim-attacking DNA' },
  { id: 'dimer', label: 'Dimer', cat: 'Playmaking', desc: 'Inherited floor-general court vision' },
  { id: 'menace', label: 'On-Ball Menace', cat: 'Defense', desc: 'Inherited perimeter lockdown instincts' },
  { id: 'patroller', label: 'Paint Patroller', cat: 'Defense', desc: 'Inherited elite shot-blocking timing' },
  { id: 'rebound', label: 'Rebound Chaser', cat: 'Rebounding', desc: 'Inherited relentless glass dominance' }
];

// ================================================================
// REAL NBA ALL-TIME RECORDS & ACTIVE SUPERSTAR BASELINES (2026-27)
// ================================================================

export const ALL_TIME_CATEGORIES = [
  { key: 'pts', label: 'Points', short: 'PTS', unit: 'PTS', color: '#A6FF00', desc: 'NBA Regular Season Career Points' },
  { key: 'ast', label: 'Assists', short: 'AST', unit: 'AST', color: '#FF9F0A', desc: 'NBA Regular Season Career Assists' },
  { key: 'reb', label: 'Rebounds', short: 'REB', unit: 'REB', color: '#BF5AF2', desc: 'NBA Regular Season Career Rebounds' },
  { key: 'rings', label: 'Rings', short: 'RINGS', unit: 'RINGS', color: '#FFD60A', desc: 'NBA Championships Won' },
  { key: 'mvps', label: 'MVPs', short: 'MVPS', unit: 'MVPS', color: '#38BDF8', desc: 'NBA Regular Season MVP Awards' }
];

const HISTORICAL_RECORDS_SEED = {
  pts: [
    { name: 'LeBron James', value: 42184, era: '2003–Pres', team: 'LAL', activeSeed: true },
    { name: 'Kareem Abdul-Jabbar', value: 38387, era: '1969–89', team: 'LAL' },
    { name: 'Karl Malone', value: 36928, era: '1985–04', team: 'UTA' },
    { name: 'Kobe Bryant', value: 33643, era: '1996–16', team: 'LAL' },
    { name: 'Michael Jordan', value: 32292, era: '1984–03', team: 'CHI' },
    { name: 'Dirk Nowitzki', value: 31560, era: '1998–19', team: 'DAL' },
    { name: 'Wilt Chamberlain', value: 31419, era: '1959–73', team: 'LAL' },
    { name: 'Kevin Durant', value: 30571, era: '2007–Pres', team: 'HOU', activeSeed: true },
    { name: "Shaquille O'Neal", value: 28596, era: '1992–11', team: 'LAL' },
    { name: 'Carmelo Anthony', value: 28289, era: '2003–22', team: 'NYK' },
    { name: 'James Harden', value: 27687, era: '2009–Pres', team: 'LAC', activeSeed: true },
    { name: 'Stephen Curry', value: 25386, era: '2009–Pres', team: 'GSW', activeSeed: true }
  ],
  ast: [
    { name: 'John Stockton', value: 15806, era: '1984–03', team: 'UTA' },
    { name: 'Chris Paul', value: 12499, era: '2005–Pres', team: 'SAS', activeSeed: true },
    { name: 'Jason Kidd', value: 12091, era: '1994–13', team: 'DAL' },
    { name: 'LeBron James', value: 11584, era: '2003–Pres', team: 'LAL', activeSeed: true },
    { name: 'Steve Nash', value: 10335, era: '1996–14', team: 'PHX' },
    { name: 'Mark Jackson', value: 10334, era: '1987–04', team: 'IND' },
    { name: 'Magic Johnson', value: 10141, era: '1979–96', team: 'LAL' },
    { name: 'Russell Westbrook', value: 9925, era: '2008–Pres', team: 'DEN', activeSeed: true },
    { name: 'Oscar Robertson', value: 9887, era: '1960–74', team: 'MIL' },
    { name: 'Isiah Thomas', value: 9061, era: '1981–94', team: 'DET' },
    { name: 'James Harden', value: 8316, era: '2009–Pres', team: 'LAC', activeSeed: true }
  ],
  reb: [
    { name: 'Wilt Chamberlain', value: 23924, era: '1959–73', team: 'LAL' },
    { name: 'Bill Russell', value: 21620, era: '1956–69', team: 'BOS' },
    { name: 'Kareem Abdul-Jabbar', value: 17440, era: '1969–89', team: 'LAL' },
    { name: 'Elvin Hayes', value: 16279, era: '1968–84', team: 'WAS' },
    { name: 'Moses Malone', value: 16212, era: '1976–95', team: 'PHI' },
    { name: 'Tim Duncan', value: 15091, era: '1997–16', team: 'SAS' },
    { name: 'Karl Malone', value: 14968, era: '1985–04', team: 'UTA' },
    { name: 'Robert Parish', value: 14715, era: '1976–97', team: 'BOS' },
    { name: 'Kevin Garnett', value: 14662, era: '1995–16', team: 'MIN' },
    { name: 'Dwight Howard', value: 14627, era: '2004–22', team: 'ORL' },
    { name: 'LeBron James', value: 11731, era: '2003–Pres', team: 'LAL', activeSeed: true }
  ],
  rings: [
    { name: 'Bill Russell', value: 11, era: '1956–69', team: 'BOS' },
    { name: 'Sam Jones', value: 10, era: '1957–69', team: 'BOS' },
    { name: 'John Havlicek', value: 8, era: '1962–78', team: 'BOS' },
    { name: 'Tom Heinsohn', value: 8, era: '1956–65', team: 'BOS' },
    { name: 'Robert Horry', value: 7, era: '1992–08', team: 'SAS' },
    { name: 'Kareem Abdul-Jabbar', value: 6, era: '1969–89', team: 'LAL' },
    { name: 'Michael Jordan', value: 6, era: '1984–03', team: 'CHI' },
    { name: 'Scottie Pippen', value: 6, era: '1987–04', team: 'CHI' },
    { name: 'Magic Johnson', value: 5, era: '1979–96', team: 'LAL' },
    { name: 'Kobe Bryant', value: 5, era: '1996–16', team: 'LAL' },
    { name: 'Tim Duncan', value: 5, era: '1997–16', team: 'SAS' },
    { name: 'Stephen Curry', value: 4, era: '2009–Pres', team: 'GSW', activeSeed: true },
    { name: 'LeBron James', value: 4, era: '2003–Pres', team: 'LAL', activeSeed: true },
    { name: 'Draymond Green', value: 4, era: '2012–Pres', team: 'GSW', activeSeed: true }
  ],
  mvps: [
    { name: 'Kareem Abdul-Jabbar', value: 6, era: '1969–89', team: 'LAL' },
    { name: 'Michael Jordan', value: 5, era: '1984–03', team: 'CHI' },
    { name: 'Bill Russell', value: 5, era: '1956–69', team: 'BOS' },
    { name: 'Wilt Chamberlain', value: 4, era: '1959–73', team: 'LAL' },
    { name: 'LeBron James', value: 4, era: '2003–Pres', team: 'LAL', activeSeed: true },
    { name: 'Magic Johnson', value: 3, era: '1979–96', team: 'LAL' },
    { name: 'Larry Bird', value: 3, era: '1979–92', team: 'BOS' },
    { name: 'Moses Malone', value: 3, era: '1976–95', team: 'PHI' },
    { name: 'Nikola Jokic', value: 3, era: '2015–Pres', team: 'DEN', activeSeed: true },
    { name: 'Tim Duncan', value: 2, era: '1997–16', team: 'SAS' },
    { name: 'Giannis Antetokounmpo', value: 2, era: '2013–Pres', team: 'MIL', activeSeed: true },
    { name: 'Stephen Curry', value: 2, era: '2009–Pres', team: 'GSW', activeSeed: true },
    { name: 'Shai Gilgeous-Alexander', value: 1, era: '2018–Pres', team: 'OKC', activeSeed: true }
  ]
};

// Accurate 2026-27 career starting totals for major active NBA superstars so they dynamically climb All-Time lists
const ACTIVE_NBA_BASELINES = {
  'LeBron James': { pts: 42184, ast: 11584, reb: 11731, rings: 4, mvps: 4 },
  'Kevin Durant': { pts: 30571, ast: 4920, reb: 7850, rings: 2, mvps: 1 },
  'James Harden': { pts: 27687, ast: 8316, reb: 6410, rings: 0, mvps: 1 },
  'Russell Westbrook': { pts: 26205, ast: 9925, reb: 8690, rings: 0, mvps: 1 },
  'Stephen Curry': { pts: 25386, ast: 6540, reb: 4820, rings: 4, mvps: 2 },
  'DeMar DeRozan': { pts: 25292, ast: 4820, reb: 5110, rings: 0, mvps: 0 },
  'Chris Paul': { pts: 23011, ast: 12499, reb: 5990, rings: 0, mvps: 0 },
  'Damian Lillard': { pts: 22598, ast: 6069, reb: 3810, rings: 0, mvps: 0 },
  'Giannis Antetokounmpo': { pts: 20538, ast: 4288, reb: 8530, rings: 1, mvps: 2 },
  'Anthony Davis': { pts: 18978, ast: 2040, reb: 8410, rings: 1, mvps: 0 },
  'Paul George': { pts: 18697, ast: 3340, reb: 5710, rings: 0, mvps: 0 },
  'Kyrie Irving': { pts: 18433, ast: 4390, reb: 3150, rings: 1, mvps: 0 },
  'Nikola Jokic': { pts: 16210, ast: 5383, reb: 8149, rings: 1, mvps: 3 },
  'Devin Booker': { pts: 16452, ast: 3560, reb: 2730, rings: 0, mvps: 0 },
  'Jimmy Butler': { pts: 15980, ast: 3740, reb: 4590, rings: 0, mvps: 0 },
  'Kawhi Leonard': { pts: 14780, ast: 2220, reb: 4680, rings: 2, mvps: 0 },
  'Jayson Tatum': { pts: 13784, ast: 2210, reb: 4290, rings: 1, mvps: 0 },
  'Donovan Mitchell': { pts: 13350, ast: 2590, reb: 2340, rings: 0, mvps: 0 },
  'Luka Doncic': { pts: 12878, ast: 3710, reb: 3910, rings: 0, mvps: 0 },
  'Joel Embiid': { pts: 12523, ast: 1650, reb: 4990, rings: 0, mvps: 1 },
  'Trae Young': { pts: 12220, ast: 4748, reb: 1710, rings: 0, mvps: 0 },
  'Shai Gilgeous-Alexander': { pts: 11294, ast: 2380, reb: 2210, rings: 1, mvps: 1 },
  'Rudy Gobert': { pts: 10410, ast: 1120, reb: 9780, rings: 0, mvps: 0 },
  'Andre Drummond': { pts: 11240, ast: 1150, reb: 10920, rings: 0, mvps: 0 },
  'Domantas Sabonis': { pts: 10390, ast: 3180, reb: 6910, rings: 0, mvps: 0 },
  'Draymond Green': { pts: 7690, ast: 4920, reb: 6080, rings: 4, mvps: 0 },
  'Anthony Edwards': { pts: 9097, ast: 1610, reb: 2050, rings: 0, mvps: 0 },
  'Victor Wembanyama': { pts: 2638, ast: 445, reb: 1265, rings: 0, mvps: 0 },
  'Tyrese Haliburton': { pts: 5830, ast: 2940, reb: 1220, rings: 0, mvps: 0 },
  'Ja Morant': { pts: 6940, ast: 2280, reb: 1450, rings: 0, mvps: 0 },
  'Jaylen Brown': { pts: 11460, ast: 1580, reb: 3250, rings: 1, mvps: 0 },
  'Karl-Anthony Towns': { pts: 14880, ast: 2010, reb: 6920, rings: 0, mvps: 0 },
  'Bam Adebayo': { pts: 8890, ast: 2080, reb: 5060, rings: 0, mvps: 0 },
  'Jalen Brunson': { pts: 8940, ast: 2490, reb: 1610, rings: 0, mvps: 0 },
  'Paolo Banchero': { pts: 4410, ast: 960, reb: 1410, rings: 0, mvps: 0 },
  'Cade Cunningham': { pts: 4720, ast: 1690, reb: 1210, rings: 0, mvps: 0 }
};

function normName(name) {
  return String(name || '').trim().toLowerCase();
}

export function extractFamilySurname(fullName) {
  const parts = String(fullName || 'Rocha').trim().split(/\s+/).filter(Boolean);
  if (parts.length <= 1) return parts[0] || 'Rocha';
  const last = parts[parts.length - 1];
  if (/^(jr\.?|sr\.?|ii|iii|iv)$/i.test(last) && parts.length >= 3) {
    return parts[parts.length - 2];
  }
  return last;
}

export function getCoachScheme(state) {
  const id = (state && state.coach && state.coach.schemeId) || 'pace_space';
  return TACTICAL_SCHEMES.find((s) => s.id === id) || TACTICAL_SCHEMES[0];
}

export function isCoachMode(state) {
  return !!(state && state.mode === 'coach' && state.coach);
}

/**
 * Computes tactical scheme synergy bonus (+0.0 to +0.6 OVR) based on roster fit & team chemistry.
 */
export function getCoachSchemeSynergy(state, team) {
  if (!isCoachMode(state) || !team) return 0;
  const scheme = getCoachScheme(state);
  const starters = getCoachActiveStarters(state, team);
  const guards = starters.filter((p) => p.pos === 'PG' || p.pos === 'SG').length;
  const bigs = starters.filter((p) => p.pos === 'PF' || p.pos === 'C').length;
  const chem = state.chemistry || 70;

  if (scheme.id === 'pace_space') return guards >= 2 ? 0.5 : 0.1;
  if (scheme.id === 'grit_grind') return bigs >= 2 ? 0.55 : 0.15;
  if (scheme.id === 'seven_seconds') return (starters.reduce((s, p) => s + (p.age <= 27 ? 1 : 0), 0) >= 3) ? 0.55 : 0.15;
  if (scheme.id === 'motion_offense') return chem >= 75 ? 0.6 : 0.1;
  return 0.2;
}

export function getCoachActiveStarters(state, team) {
  const roster = (team && team.roster) || [];
  const healthy = roster.filter((p) => !isPlayerInjured(p));
  const pool = healthy.length >= 5 ? healthy : roster;
  const pickedIds = Array.isArray(state?.coach?.starterIds) ? state.coach.starterIds : [];

  const starters = [];
  pickedIds.forEach((id) => {
    const found = pool.find((p) => p.id === id);
    if (found && !starters.some((x) => x.id === found.id) && starters.length < 5) {
      starters.push(found);
    }
  });

  const sortedRest = [...pool]
    .filter((p) => !starters.some((x) => x.id === p.id))
    .sort((a, b) => b.ovr - a.ovr);

  while (starters.length < 5 && sortedRest.length > 0) {
    starters.push(sortedRest.shift());
  }
  return starters;
}

export function ensureDynastyAndRecordsState(state) {
  if (!state) return state;

  if (state.mode !== 'coach' && state.mode !== 'player') {
    state.mode = 'player';
  }
  if (!('coach' in state)) state.coach = null;

  // Track peak OVR on player cleanly
  const curOvr = state.player ? getPlayerOVR(state) : 72;
  const histPeak = Array.isArray(state.history)
    ? state.history.reduce((m, h) => Math.max(m, Number(h.ovr) || 0), 0)
    : 0;
  if (state.player) {
    state.player.peakOvr = Math.max(state.player.peakOvr || 0, curOvr, histPeak);
    if (typeof state.player.legacyCapBonus !== 'number') state.player.legacyCapBonus = 0;
    if (!('inheritedBadgeId' in state.player)) state.player.inheritedBadgeId = null;
  }

  if (!state.dynasty || typeof state.dynasty !== 'object') {
    state.dynasty = {
      generation: 1,
      familySurname: extractFamilySurname(state.player?.name || 'Rocha'),
      totalSeasons: state.seasonNum || 1,
      generations: []
    };
  }
  if (!Array.isArray(state.dynasty.generations)) state.dynasty.generations = [];
  if (typeof state.dynasty.generation !== 'number' || state.dynasty.generation < 1) {
    state.dynasty.generation = state.dynasty.generations.length + 1;
  }
  if (!state.dynasty.familySurname) {
    state.dynasty.familySurname = extractFamilySurname(state.player?.name || 'Rocha');
  }
  if (typeof state.dynasty.totalSeasons !== 'number') {
    state.dynasty.totalSeasons = Math.max(state.seasonNum || 1, state.dynasty.generations.length);
  }

  // Ensure arena retiredJerseys array
  const arena = ensureArenaState(state);
  if (!Array.isArray(arena.retiredJerseys)) arena.retiredJerseys = [];

  // Ensure All-Time Records state
  if (!state.records || typeof state.records !== 'object' || !state.records.seeded) {
    state.records = createInitialRecordsState(state);
  }
  if (!state.records.activeCareer || typeof state.records.activeCareer !== 'object') {
    state.records.activeCareer = {};
  }
  if (!state.records.milestonesHit || typeof state.records.milestonesHit !== 'object') {
    state.records.milestonesHit = {};
  }

  // Backfill any active NBA star baselines missing in older saves
  seedActiveBaselinesIntoRecords(state);

  return state;
}

function seedActiveBaselinesIntoRecords(state) {
  if (!state.records || !state.records.activeCareer) return;
  const map = state.records.activeCareer;
  (state.league || []).forEach((team) => {
    (team.roster || []).forEach((p) => {
      const key = normName(p.name);
      if (!map[key]) {
        const base = ACTIVE_NBA_BASELINES[p.name];
        if (base) {
          map[key] = {
            name: p.name,
            team: team.id,
            pos: p.pos,
            age: p.age,
            pts: base.pts,
            ast: base.ast,
            reb: base.reb,
            rings: base.rings,
            mvps: base.mvps,
            active: true
          };
        } else {
          // Estimate reasonable prior career accumulation for non-baseline veterans so rosters feel authentic
          const priorYrs = Math.max(0, (p.age || 21) - 20);
          const ppgEst = Math.max(4, (p.ovr - 66) * 0.72);
          const rpgEst = (p.pos === 'C' || p.pos === 'PF') ? Math.max(3, (p.ovr - 68) * 0.34) : Math.max(1.5, (p.ovr - 70) * 0.16);
          const apgEst = p.pos === 'PG' ? Math.max(2.5, (p.ovr - 68) * 0.3) : Math.max(1, (p.ovr - 72) * 0.14);
          map[key] = {
            name: p.name,
            team: team.id,
            pos: p.pos,
            age: p.age,
            pts: Math.round(priorYrs * 62 * ppgEst),
            ast: Math.round(priorYrs * 62 * apgEst),
            reb: Math.round(priorYrs * 62 * rpgEst),
            rings: 0,
            mvps: 0,
            active: true
          };
        }
      } else {
        map[key].team = team.id;
        map[key].age = p.age;
        map[key].active = true;
      }
    });
  });
}

export function createInitialRecordsState(state) {
  const rec = {
    seeded: true,
    lastUpdatedYear: (state?.seasonYear || 2027) - 1,
    activeCareer: {},
    milestonesHit: {}
  };
  if (state) {
    state.records = rec;
    seedActiveBaselinesIntoRecords(state);
  }
  return rec;
}

// ================================================================
// RETIREMENT ELIGIBILITY & CEREMONY EVALUATION
// ================================================================

export function canRetire(state) {
  if (!state || !state.player) return false;
  if (isCoachMode(state)) return true;
  return (state.player.age || 19) >= RETIREMENT_MIN_AGE || (state.seasonNum || 1) >= RETIREMENT_MIN_SEASON;
}

export function shouldShowRetirementReminder(state) {
  if (!state || !state.player) return false;
  if (isCoachMode(state)) return false;
  return (state.player.age || 19) >= RETIREMENT_REMINDER_AGE && !state.retirementReminderDismissed;
}

export function evaluateRetirementCeremony(state) {
  ensureDynastyAndRecordsState(state);
  const p = state.player;
  const cs = p.careerStats || {};
  const gp = Math.max(1, cs.gp || 0);
  const mt = getMyTeam(state);

  // Tally seasons & rings by franchise from career history
  const teamTenure = {};
  (state.history || []).forEach((h) => {
    if (!h.team || h.mode === 'coach') return;
    if (!teamTenure[h.team]) teamTenure[h.team] = { seasons: 0, rings: 0 };
    teamTenure[h.team].seasons++;
    if (h.result === 'NBA Champion') teamTenure[h.team].rings++;
  });
  if (!isCoachMode(state) && mt) {
    if (!teamTenure[mt.id]) teamTenure[mt.id] = { seasons: 0, rings: 0 };
    if ((p.seasonStats?.gp || 0) > 0 || Object.keys(teamTenure).length === 1) {
      teamTenure[mt.id].seasons = Math.max(1, teamTenure[mt.id].seasons);
    }
  }

  let primaryTeamId = mt ? mt.id : 'LAL';
  let bestTenureScore = -1;
  Object.entries(teamTenure).forEach(([tid, info]) => {
    const sc = info.seasons * 3 + info.rings * 8;
    if (sc > bestTenureScore) {
      bestTenureScore = sc;
      primaryTeamId = tid;
    }
  });
  const primaryTeam = state.league.find((t) => t.id === primaryTeamId) || mt;
  const tenure = teamTenure[primaryTeamId] || { seasons: Math.max(1, state.seasonNum || 1), rings: cs.rings || 0 };

  const peakOvr = Math.max(p.peakOvr || 0, getPlayerOVR(state));
  const jerseyRetired =
    tenure.rings >= 1 ||
    (tenure.seasons >= 4 && ((cs.allStars || 0) >= 2 || peakOvr >= 86)) ||
    (cs.mvps || 0) >= 1;

  const jerseyReason = jerseyRetired
    ? `${tenure.rings >= 1 ? `${tenure.rings} NBA Ring${tenure.rings > 1 ? 's' : ''}` : `${tenure.seasons} Seasons & ${cs.allStars || 0} All-Star Nods`} with ${primaryTeam.city} ${primaryTeam.name}`
    : `Requires 1+ Ring, an MVP, or 4+ Seasons & 2+ All-Star nods with one franchise`;

  const coachStats = state.coach?.stats || { wins: 0, losses: 0, playoffWins: 0, rings: 0, coty: 0, seasons: 0 };

  const hofScore =
    (cs.rings || 0) * 28 +
    (cs.fmvps || 0) * 18 +
    (cs.mvps || 0) * 35 +
    (cs.allNba || 0) * 10 +
    (cs.allStars || 0) * 8 +
    (cs.fibaGold || 0) * 10 +
    (cs.roty || 0) * 8 +
    Math.min(35, (cs.pts || 0) / 900) +
    (coachStats.rings || 0) * 22 +
    (coachStats.coty || 0) * 12 +
    Math.min(20, (coachStats.wins || 0) / 40);

  let hofTier, hofTone, hofEligible, heirBonusPts, heirCapBonus, heirGuaranteedPot;
  if (hofScore >= 110) {
    hofTier = 'First-Ballot Legend';
    hofTone = 'gold';
    hofEligible = true;
    heirBonusPts = 3;
    heirCapBonus = 3;
    heirGuaranteedPot = 94;
  } else if (hofScore >= 60) {
    hofTier = 'Hall of Fame';
    hofTone = 'lime';
    hofEligible = true;
    heirBonusPts = 3;
    heirCapBonus = 2;
    heirGuaranteedPot = 91;
  } else if (hofScore >= 28) {
    hofTier = 'Ring of Honor';
    hofTone = 'sky';
    hofEligible = false;
    heirBonusPts = 2;
    heirCapBonus = 1;
    heirGuaranteedPot = 89;
  } else {
    hofTier = 'Respected Veteran';
    hofTone = 'blue';
    hofEligible = false;
    heirBonusPts = 2;
    heirCapBonus = 1;
    heirGuaranteedPot = 88;
  }

  const brandValuation = getBrandValuation(state);
  const netWorth = Math.max(0, Math.floor((state.cash || 0) + brandValuation));
  const alreadyRetiredJersey = (state.arena?.retiredJerseys || []).some(
    (rj) => rj.teamId === primaryTeam.id && rj.gen === state.dynasty.generation
  );

  return {
    name: p.name,
    jersey: p.jersey,
    pos: p.pos,
    age: p.age,
    archetype: p.archetype,
    generation: state.dynasty.generation,
    seasonsPlayed: state.seasonNum || 1,
    isCoach: isCoachMode(state),
    peakOvr,
    gp: cs.gp || 0,
    ppg: cs.gp > 0 ? (cs.pts / gp).toFixed(1) : '0.0',
    rpg: cs.gp > 0 ? (cs.reb / gp).toFixed(1) : '0.0',
    apg: cs.gp > 0 ? (cs.ast / gp).toFixed(1) : '0.0',
    totalPts: cs.pts || 0,
    totalReb: cs.reb || 0,
    totalAst: cs.ast || 0,
    rings: cs.rings || 0,
    fmvps: cs.fmvps || 0,
    mvps: cs.mvps || 0,
    allNba: cs.allNba || 0,
    allStars: cs.allStars || 0,
    allStarMvps: cs.allStarMvps || 0,
    roty: cs.roty || 0,
    fibaGold: cs.fibaGold || 0,
    fibaMedals: cs.fibaMedals || 0,
    fibaMvp: cs.fibaMvp || 0,
    coachStats,
    brandValuation,
    netWorth,
    primaryTeamId: primaryTeam.id,
    primaryTeamName: `${primaryTeam.city} ${primaryTeam.name}`,
    jerseyRetired,
    alreadyRetiredJersey,
    jerseyReason,
    hofScore: Math.round(hofScore),
    hofTier,
    hofTone,
    hofEligible,
    heirBonusPts,
    heirCapBonus,
    heirGuaranteedPot
  };
}

function hangRetiredJerseyIfEligible(state, evalRes, hooks = {}) {
  if (!evalRes || !evalRes.jerseyRetired) return false;
  const arena = ensureArenaState(state);
  if (!Array.isArray(arena.retiredJerseys)) arena.retiredJerseys = [];
  const exists = arena.retiredJerseys.some(
    (rj) => rj.teamId === evalRes.primaryTeamId && rj.gen === evalRes.generation
  );
  if (exists) return false;

  arena.retiredJerseys.push({
    teamId: evalRes.primaryTeamId,
    name: evalRes.name,
    jersey: evalRes.jersey,
    gen: evalRes.generation,
    hofTier: evalRes.hofTier,
    rings: evalRes.rings,
    yearRetired: state.seasonYear
  });
  if (hooks.addNews) {
    hooks.addNews(`${evalRes.primaryTeamName} officially retired #${evalRes.jersey} to the rafters in honor of ${evalRes.name}!`);
  }
  return true;
}

function upsertCurrentGenerationRecord(state, evalRes, statusLabel) {
  ensureDynastyAndRecordsState(state);
  const gens = state.dynasty.generations;
  const genNum = state.dynasty.generation;
  const idx = gens.findIndex((g) => g.gen === genNum);
  const entry = {
    gen: genNum,
    name: evalRes.name,
    jersey: evalRes.jersey,
    pos: evalRes.pos,
    nat: state.player.nat,
    archetype: evalRes.archetype,
    path: statusLabel,
    peakOvr: evalRes.peakOvr,
    retiredAge: evalRes.age,
    yearStart: idx >= 0 && gens[idx].yearStart ? gens[idx].yearStart : Math.max(2027, state.seasonYear - Math.max(0, evalRes.seasonsPlayed - 1)),
    yearEnd: state.seasonYear,
    seasons: evalRes.seasonsPlayed,
    primaryTeamId: evalRes.primaryTeamId,
    primaryTeamName: evalRes.primaryTeamName,
    jerseyRetired: evalRes.jerseyRetired,
    hofTier: evalRes.hofTier,
    hofEligible: evalRes.hofEligible,
    gp: evalRes.gp,
    pts: evalRes.totalPts,
    reb: evalRes.totalReb,
    ast: evalRes.totalAst,
    ppg: evalRes.ppg,
    rpg: evalRes.rpg,
    apg: evalRes.apg,
    rings: evalRes.rings,
    fmvps: evalRes.fmvps,
    mvps: evalRes.mvps,
    allStars: evalRes.allStars,
    allNba: evalRes.allNba,
    fibaGold: evalRes.fibaGold,
    fibaMedals: evalRes.fibaMedals,
    coachWins: evalRes.coachStats.wins || 0,
    coachLosses: evalRes.coachStats.losses || 0,
    coachRings: evalRes.coachStats.rings || 0,
    coachCoty: evalRes.coachStats.coty || 0,
    coachSeasons: evalRes.coachStats.seasons || 0,
    netWorth: evalRes.netWorth
  };

  if (idx >= 0) gens[idx] = entry;
  else gens.push(entry);
  return entry;
}

// ================================================================
// PATH A: RETIRE AS PLAYER -> HEAD COACH & GM MODE
// ================================================================

export function retireToCoachMode(state, hooks = {}) {
  if (!state || isCoachMode(state)) {
    return { ok: false, message: 'Already in Head Coach & GM Mode.' };
  }
  if (!canRetire(state)) {
    return { ok: false, message: `Retirement unlocks at Age ${RETIREMENT_MIN_AGE}+ or Season ${RETIREMENT_MIN_SEASON}+.` };
  }

  ensureDynastyAndRecordsState(state);
  const evalRes = evaluateRetirementCeremony(state);
  const hung = hangRetiredJerseyIfEligible(state, evalRes, hooks);

  // Sync finalized playing stats into dynasty ledger & All-Time Records
  upsertCurrentGenerationRecord(state, evalRes, 'Player → Coach');
  updateAllTimeRecordsForSeason(state, hooks, { skipAiAccumulation: true });

  const mt = getMyTeam(state);
  const topStarters = [...(mt.roster || [])]
    .filter((p) => !isPlayerInjured(p))
    .sort((a, b) => b.ovr - a.ovr)
    .slice(0, 5)
    .map((p) => p.id);

  const coachSalary = evalRes.hofTier === 'First-Ballot Legend'
    ? 12500000
    : (evalRes.hofTier === 'Hall of Fame' ? 10000000 : 7500000);

  state.mode = 'coach';
  state.player.injury = null;
  state.pendingDilemma = null;
  state.retirementReminderDismissed = true;
  state.coach = {
    teamId: mt.id,
    schemeId: 'pace_space',
    starterIds: topStarters,
    contract: {
      annual: coachSalary,
      yearsLeft: 3,
      title: 'Head Coach & GM'
    },
    stats: {
      wins: 0,
      losses: 0,
      playoffWins: 0,
      playoffLosses: 0,
      rings: 0,
      coty: 0,
      seasons: 0
    },
    offers: []
  };

  // If retiring during FIBA offseason invite, jump straight to Draft & Free Agency cleanly
  if (state.phase === 'offseason' && state.offseason && (state.offseason.step === 'fiba_invite' || state.offseason.step === 'fiba_play')) {
    state.offseason.fiba = null;
    state.offseason.fibaSummary = 'Transitioned into Head Coach & GM role ahead of the NBA Draft.';
  }

  if (hooks.addNews) {
    hooks.addNews(`${evalRes.name} retired as a player (${evalRes.hofTier}) and was hired as Head Coach & GM of the ${mt.city} ${mt.name}!`);
  }
  const msg = hung
    ? `Jersey #${evalRes.jersey} retired! Welcome to Head Coach & GM Mode (${mt.name}).`
    : `Retired as ${evalRes.hofTier}! Welcome to Head Coach & GM Mode (${mt.name}).`;
  if (hooks.toast) hooks.toast(msg);
  return { ok: true, message: msg, evalRes };
}

export function setCoachScheme(state, schemeId, hooks = {}) {
  if (!isCoachMode(state)) return { ok: false, message: 'Only available in Head Coach & GM Mode.' };
  const found = TACTICAL_SCHEMES.find((s) => s.id === schemeId);
  if (!found) return { ok: false, message: 'Unknown tactical scheme.' };
  state.coach.schemeId = found.id;
  if (hooks.toast) hooks.toast(`Active Tactical Scheme: ${found.name} (${found.buffSummary})`);
  return { ok: true, scheme: found };
}

export function toggleCoachStarter(state, playerId, hooks = {}) {
  if (!isCoachMode(state)) return { ok: false, message: 'Only available in Head Coach & GM Mode.' };
  const mt = getMyTeam(state);
  const player = mt.roster.find((p) => p.id === playerId);
  if (!player) return { ok: false, message: 'Player not found on roster.' };

  if (!Array.isArray(state.coach.starterIds)) state.coach.starterIds = [];
  const existsIdx = state.coach.starterIds.indexOf(playerId);
  if (existsIdx >= 0) {
    state.coach.starterIds.splice(existsIdx, 1);
    if (hooks.toast) hooks.toast(`Moved ${player.name} to the Bench rotation.`);
    return { ok: true, started: false };
  }

  if (state.coach.starterIds.length >= 5) {
    // Replace lowest-OVR current starter to keep 5-man lineup effortless on mobile
    const curStarters = state.coach.starterIds
      .map((id) => mt.roster.find((r) => r.id === id))
      .filter(Boolean)
      .sort((a, b) => a.ovr - b.ovr);
    if (curStarters[0]) {
      state.coach.starterIds = state.coach.starterIds.filter((id) => id !== curStarters[0].id);
    } else {
      state.coach.starterIds = state.coach.starterIds.slice(0, 4);
    }
  }
  state.coach.starterIds.push(playerId);
  if (hooks.toast) hooks.toast(`Promoted ${player.name} (${player.pos} • ${player.ovr}) to Starting 5.`);
  return { ok: true, started: true };
}

export function autoBestCoachLineup(state, hooks = {}) {
  if (!isCoachMode(state)) return { ok: false, message: 'Only available in Head Coach & GM Mode.' };
  const mt = getMyTeam(state);
  const healthy = mt.roster.filter((p) => !isPlayerInjured(p)).sort((a, b) => b.ovr - a.ovr);
  const pool = healthy.length >= 5 ? healthy : [...mt.roster].sort((a, b) => b.ovr - a.ovr);
  state.coach.starterIds = pool.slice(0, 5).map((p) => p.id);
  if (hooks.toast) hooks.toast('Auto-set top 5 healthy players as Starting Lineup.');
  return { ok: true };
}

export function getCoachDevCost(player) {
  if (!player) return 300000;
  return Math.round((200000 + Math.max(0, player.ovr - 70) * 28000) / 10000) * 10000;
}

export function runCoachTeamDev(state, playerId, hooks = {}) {
  if (!isCoachMode(state)) return { ok: false, message: 'Only available in Coach Mode.' };
  if ((state.duoWorkoutCooldown || 0) > 0) {
    return { ok: false, message: `Team Dev Lab on cooldown (${state.duoWorkoutCooldown}G remaining).` };
  }
  const mt = getMyTeam(state);
  const target = mt.roster.find((p) => p.id === playerId);
  if (!target) return { ok: false, message: 'Select a player on your roster.' };
  if (isPlayerInjured(target)) return { ok: false, message: `${target.name} is injured (${target.injury.name}).` };

  const cost = getCoachDevCost(target);
  if (state.cash < cost) {
    return { ok: false, message: `Need $${fmt(cost)} cash for private player development session.` };
  }

  state.cash -= cost;
  state.duoWorkoutCooldown = COACH_DEV_COOLDOWN;

  const analyticsLv = state.staff?.analytics || 1;
  const potGain = (target.age <= 24 && target.pot < 98) ? (Math.random() < 0.45 + analyticsLv * 0.06 ? 2 : 1) : (target.pot < 96 ? 1 : 0);
  target.pot = Math.min(98, (target.pot || target.ovr) + potGain);
  target.duoWorkouts = (target.duoWorkouts || 0) + 1;

  let ovrUp = false;
  if (target.age <= 25 && target.ovr < target.pot) {
    target.duoDevXp = (target.duoDevXp || 0) + 55 + analyticsLv * 8;
    if (target.duoDevXp >= 100) {
      target.duoDevXp -= 100;
      target.ovr = Math.min(target.pot, target.ovr + 1);
      ovrUp = true;
    }
  }

  adjustChemistry(state, 2.5, 'Coach Development Lab');
  const msg = `Player Dev with ${target.name}: +${potGain} POT${ovrUp ? ` & +1 OVR (${target.ovr})` : ''}, +2.5 Chem!`;
  if (hooks.addNews) hooks.addNews(`Coach ${state.player.name} ran an intensive lab session with ${target.name} (POT ${target.pot}).`);
  if (hooks.toast) hooks.toast(msg);
  return { ok: true, message: msg, potGain, ovrUp };
}

export function generateCoachingOffers(state) {
  const mt = getMyTeam(state);
  const cStats = state.coach?.stats || { wins: 0, rings: 0, coty: 0 };
  const prestige = Math.min(1.65, 1 + (cStats.rings || 0) * 0.16 + (cStats.coty || 0) * 0.10 + (cStats.wins || 0) / 700);
  const baseSalary = Math.round((7200000 * prestige) / 100000) * 100000;

  const others = state.league
    .filter((t) => t.id !== mt.id)
    .sort(() => Math.random() - 0.5)
    .slice(0, 4);

  return [mt, ...others].map((t, idx) => {
    const mult = idx === 0 ? 1.06 : (0.90 + Math.random() * 0.22);
    const annual = Math.round((baseSalary * mult) / 100000) * 100000;
    const years = idx === 0 ? 4 : (3 + Math.floor(Math.random() * 2));
    const prof = getTeamStatusProfile(state, t);
    const payroll = getTeamPayroll(state, t);
    const capRoom = Math.max(0, SALARY_CAP - payroll);
    const topStars = [...(t.roster || [])].sort((a, b) => b.ovr - a.ovr).slice(0, 2);
    return {
      teamId: t.id,
      teamName: `${t.city} ${t.name}`,
      teamOvr: Math.round(getTeamOVR(state, t)),
      record: `${t.w}-${t.l}`,
      tier: prof.tier,
      tierTone: prof.tierTone,
      starTeammates: topStars.map((sp) => `${sp.name} (${sp.ovr})`).join(', ') || 'Young Core',
      annual,
      years,
      capRoom,
      isIncumbent: idx === 0,
      capTag: capRoom >= 10000000 ? `Cap Space $${fmt(capRoom)}` : (payroll > SECOND_APRON ? 'Over 2nd Apron' : `Payroll $${fmt(payroll)}`)
    };
  });
}

export function acceptCoachingOffer(state, idx, hooks = {}) {
  if (!isCoachMode(state) || !state.offseason || !Array.isArray(state.offseason.coachOffers)) {
    return false;
  }
  const off = state.offseason.coachOffers[idx];
  if (!off) return false;

  const prevTeamId = state.player.teamId;
  const switched = prevTeamId !== off.teamId;
  state.player.teamId = off.teamId;
  state.coach.teamId = off.teamId;
  state.coach.contract = {
    annual: off.annual,
    yearsLeft: off.years,
    title: 'Head Coach & GM'
  };
  state.offseason.signed = true;
  state.offseason.switchedTeams = switched;

  if (switched) {
    const newTeam = getMyTeam(state);
    state.coach.starterIds = [...(newTeam.roster || [])]
      .sort((a, b) => b.ovr - a.ovr)
      .slice(0, 5)
      .map((p) => p.id);
  }

  recordTransaction(state, {
    type: switched ? 'FREE AGENCY' : 'RE-SIGN',
    phaseTag: 'Offseason',
    playerId: 'COACH_USER',
    playerName: `Coach ${state.player.name}`,
    pos: 'HC',
    ovr: 92,
    pot: 95,
    age: state.player.age,
    fromTeamId: prevTeamId,
    toTeamId: off.teamId,
    changedTeam: switched,
    summary: `${switched ? 'Hired as' : 'Extended as'} Head Coach & GM (${off.years}yr / $${fmt(off.annual)})`,
    returnSummary: `${off.years}yr / $${fmt(off.annual)}`,
    teamsInvolved: switched ? [prevTeamId, off.teamId] : [off.teamId],
    isUser: true
  });

  if (hooks.addNews) {
    hooks.addNews(`Coach ${state.player.name} ${switched ? 'signed a' : 'extended on a'} ${off.years}yr/$${fmt(off.annual)} Head Coach & GM deal with ${off.teamName}.`);
  }
  if (hooks.toast) {
    hooks.toast(`${switched ? 'Hired by' : 'Extended with'} ${off.teamName} (${off.years}yr • $${fmt(off.annual)}/yr)!`);
  }
  return true;
}

// ================================================================
// PATH B: FULL RETIREMENT -> NEXT GENERATION (HEIR)
// ================================================================

export function getHeirCreationContext(state) {
  ensureDynastyAndRecordsState(state);
  const evalRes = evaluateRetirementCeremony(state);
  const surname = state.dynasty.familySurname || extractFamilySurname(state.player?.name || 'Rocha');
  const nextGen = (state.dynasty.generation || 1) + 1;
  const suggestedFirsts = ['Lucas', 'Mateo', 'Marcus', 'Kai', 'Jalen', 'Devon', 'Leo', 'Noah'];
  const defaultFirst = suggestedFirsts[(nextGen - 2) % suggestedFirsts.length] || 'Lucas';

  return {
    nextGen,
    surname,
    defaultFirst,
    defaultNat: state.player?.nat || 'USA',
    defaultJersey: state.player?.jersey || '99',
    parentName: evalRes.name,
    parentHofTier: evalRes.hofTier,
    parentHofTone: evalRes.hofTone,
    bonusStarterPts: evalRes.heirBonusPts, // +2 or +3 on top of standard 15
    totalStarterPts: 15 + evalRes.heirBonusPts,
    capBonus: evalRes.heirCapBonus,
    guaranteedPot: evalRes.heirGuaranteedPot,
    inheritedCash: Math.max(250000, Math.floor(state.cash || 0)),
    inheritedBrand: state.brand?.unlocked ? {
      name: state.brand.name,
      valuation: evalRes.brandValuation,
      flagships: state.brand.flagships || 0,
      design: state.brand.design || 1
    } : null,
    inheritedFans: Math.min(200000, Math.max(18000, Math.round((state.fans || 0) * 0.12))),
    nextSeasonYear: state.seasonYear + 1,
    evalRes
  };
}

export function retireToNextGeneration(state, heirCfg, hooks = {}) {
  if (!state) return { ok: false, message: 'No active career.' };
  if (!canRetire(state)) {
    return { ok: false, message: `Retirement unlocks at Age ${RETIREMENT_MIN_AGE}+ or Season ${RETIREMENT_MIN_SEASON}+.` };
  }

  ensureDynastyAndRecordsState(state);
  const ctx = getHeirCreationContext(state);
  const evalRes = ctx.evalRes;

  // Hang parent jersey if eligible and not already hung in Coach Mode
  hangRetiredJerseyIfEligible(state, evalRes, hooks);

  // Finalize current generation in Dynasty Tree & All-Time Records
  const pathLabel = isCoachMode(state)
    ? (evalRes.gp > 0 ? 'Player → Coach' : 'Head Coach')
    : 'Player';
  upsertCurrentGenerationRecord(state, evalRes, pathLabel);
  updateAllTimeRecordsForSeason(state, hooks, { skipAiAccumulation: true });

  // Build new Gen N+1 Heir
  const cleanFirst = String(heirCfg.firstName || ctx.defaultFirst).trim() || ctx.defaultFirst;
  const surname = String(heirCfg.surname || ctx.surname).trim() || ctx.surname;
  const fullName = `${cleanFirst} ${surname}`;
  const pos = ['PG', 'SG', 'SF', 'PF', 'C'].includes(heirCfg.pos) ? heirCfg.pos : 'PG';
  const spec = getArchetypeSpec(pos, heirCfg.archetype) || getDefaultArchetype(pos);
  const jersey = String(heirCfg.jersey || ctx.defaultJersey).trim().slice(0, 2) || '99';
  const nat = heirCfg.nat || ctx.defaultNat || 'USA';
  const inheritedBadgeId = SIGNATURE_HEIR_BADGES.some((b) => b.id === heirCfg.inheritedBadgeId)
    ? heirCfg.inheritedBadgeId
    : SIGNATURE_HEIR_BADGES[0].id;

  // Resolve draft team inside the continuing NBA universe
  let targetTeamId = heirCfg.teamId;
  if (!targetTeamId || targetTeamId === 'DRAFT') {
    // Realistic NBA Lottery order weighted toward bottom-half teams in the continuing universe
    const lotteryPool = [...state.league]
      .sort((a, b) => (a.w - b.w) || (getTeamOVR(state, a) - getTeamOVR(state, b)))
      .slice(0, 12);
    const chosen = lotteryPool[Math.floor(Math.random() * lotteryPool.length)] || state.league[0];
    targetTeamId = chosen.id;
  }
  const draftTeam = state.league.find((t) => t.id === targetTeamId) || state.league[0];

  // Advance continuing NBA universe cleanly into the upcoming seasonYear
  const finishedYear = state.seasonYear;
  state.league.forEach((team) => {
    team.w = 0;
    team.l = 0;
    team.picks = (team.picks || []).filter((pk) => pk.year > finishedYear);
    if (!team.picks.some((pk) => pk.year === finishedYear + 3 && pk.round === 1)) {
      team.picks.push(makeDraftPick(team.id, finishedYear + 3, 1));
    }
    if (!team.picks.some((pk) => pk.year === finishedYear + 3 && pk.round === 2)) {
      team.picks.push(makeDraftPick(team.id, finishedYear + 3, 2));
    }
    team.picks.sort((a, b) => (a.year - b.year) || (a.round - b.round));

    team.roster.forEach((p) => {
      p.gp = 0; p.min = 0; p.pts = 0; p.reb = 0; p.ast = 0; p.stl = 0; p.blk = 0;
      p.duoWorkouts = 0;
      p.age = (p.age || 24) + 1;
      if (p.age <= 24 && p.ovr < p.pot) {
        p.ovr = Math.min(p.pot, p.ovr + (1 + Math.floor(Math.random() * 2)));
      } else if (p.age >= 34) {
        p.ovr = Math.max(67, p.ovr - 1);
        p.pot = p.ovr;
      }
    });
    team.roster = team.roster.filter((p) => !(p.age >= 39 && p.ovr <= 75) && p.age <= 42);
    team.roster.sort((a, b) => b.ovr - a.ovr);
  });

  // Carry over family trust fund & fashion brand empire
  const heirAttrs = { ...spec.attrs, ...(heirCfg.attrs || {}) };
  const startOvr = calcPlayerOVR(heirAttrs, pos);

  state.mode = 'player';
  state.coach = null;
  state.dynasty.generation = ctx.nextGen;
  state.dynasty.familySurname = surname;
  state.dynasty.totalSeasons = (state.dynasty.totalSeasons || 0) + 1;

  state.player = {
    name: fullName,
    jersey,
    pos,
    nat,
    archetype: spec.name,
    age: 19,
    attrs: heirAttrs,
    peakOvr: startOvr,
    legacyCapBonus: ctx.capBonus,
    inheritedBadgeId,
    skillProgress: { shooting: 0, finishing: 0, playmaking: 0, perimDef: 0, intDef: 0, athleticism: 0 },
    teamId: draftTeam.id,
    contract: { annual: 4500000, yearsLeft: 2, role: `Gen ${ctx.nextGen} Rookie` },
    seasonStats: { gp: 0, min: 0, pts: 0, reb: 0, ast: 0, stl: 0, blk: 0, fgm: 0, fga: 0, tpm: 0, tpa: 0, tov: 0 },
    careerStats: {
      gp: 0, pts: 0, reb: 0, ast: 0,
      rings: 0, mvps: 0, fmvps: 0, allStars: 0, allStarMvps: 0,
      allNba: 0, roty: 0, fibaGold: 0, fibaMedals: 0, fibaMvp: 0
    },
    injury: null
  };

  state.seasonYear = finishedYear + 1;
  state.seasonNum = 1; // Heir's Rookie Season (enables ROTY race!)
  state.phase = 'regular';
  state.gameDay = 0;
  state.allStarDone = false;
  state.deadlineDone = false;
  state.mleUsedThisSeason = false;
  state.allStar = null;
  state.playIn = null;
  state.playoffs = null;
  state.offseason = null;
  state.pendingDilemma = null;
  state.retirementReminderDismissed = false;
  state.tradesThisSeason = 0;
  state.duoWorkoutCooldown = 0;
  state.gameLogs = [];
  state.history = [];
  state.activeSponsors = [];
  state.sponsorOffers = [];
  state.sponsorCooldown = 7;

  // Inherited Trust Fund, Legacy Fan Hype & Fashion Empire
  state.cash = ctx.inheritedCash;
  state.fans = ctx.inheritedFans;
  state.tp = 180;
  state.chemistry = 74;
  state.chemDrivers = [];
  state.teamStreak = 0;
  state.coreRosterIds = draftTeam.roster.slice(0, 8).map((p) => p.id);

  if (state.brand) {
    state.brand.dropsThisSeason = 0;
    state.brand.dropCooldown = 0;
    state.brand.activeDrop = null;
  }

  processOffseasonRecovery(state);
  resetSeasonArenaCounters(state);
  resetSeasonDraftClass(state);
  applyOffseasonCoreChemistry(state, true);
  state.nextOpponentId = pickNextOpponentId(state);

  const badgeObj = BADGES.find((b) => b.id === inheritedBadgeId);
  const badgeName = badgeObj ? badgeObj.name : 'Signature';

  recordTransaction(state, {
    type: 'DRAFT',
    phaseTag: 'Offseason',
    playerId: 'USER',
    playerName: fullName,
    pos,
    ovr: startOvr,
    pot: Math.max(ctx.guaranteedPot, calcPlayerOVR(getArchetypeCaps(pos, spec.name), pos) + ctx.capBonus),
    age: 19,
    fromTeamId: 'DRAFT',
    toTeamId: draftTeam.id,
    changedTeam: true,
    summary: `Gen ${ctx.nextGen} Heir Drafted by ${draftTeam.city} ${draftTeam.name} (Inherited Silver ${badgeName})`,
    returnSummary: `Gen ${ctx.nextGen} Legacy Pick`,
    teamsInvolved: [draftTeam.id],
    isUser: true
  });

  spawnSponsorOffer(state, `Gen ${ctx.nextGen} Legacy Buzz`, hooks);

  if (hooks.addNews) {
    hooks.addNews(`NEXT GENERATION: ${fullName} (Gen ${ctx.nextGen}, child of ${evalRes.name}) drafted by ${draftTeam.city} ${draftTeam.name} in the ${state.seasonYear - 1}-${String(state.seasonYear).slice(2)} NBA season!`);
  }
  const msg = `Gen ${ctx.nextGen} Begins! ${fullName} drafted by ${draftTeam.city} ${draftTeam.name} with Silver ${badgeName}.`;
  if (hooks.toast) hooks.toast(msg);

  return { ok: true, message: msg, teamId: draftTeam.id, gen: ctx.nextGen };
}

// ================================================================
// DYNAMIC NBA ALL-TIME RECORDS LEADERBOARD ENGINE
// ================================================================

/**
 * Updates active NBA superstars' cumulative totals after a completed season,
 * updates championship / MVP counts, merges all family generations + current user,
 * and fires celebratory milestone toasts + League News when cracking Top 10 or #1 All-Time!
 */
export function updateAllTimeRecordsForSeason(state, hooks = {}, opts = {}) {
  if (!state) return;
  ensureDynastyAndRecordsState(state);

  const rec = state.records;
  const activeMap = rec.activeCareer;

  // 1. Accumulate regular season counting stats for active NBA stars once per seasonYear
  if (!opts.skipAiAccumulation && rec.lastUpdatedYear < state.seasonYear) {
    // Mark all currently rostered players active and add their finished regular-season totals
    const rosteredKeys = new Set();
    (state.league || []).forEach((team) => {
      (team.roster || []).forEach((p) => {
        const key = normName(p.name);
        rosteredKeys.add(key);
        if (!activeMap[key]) {
          activeMap[key] = {
            name: p.name,
            team: team.id,
            pos: p.pos,
            age: p.age,
            pts: 0, ast: 0, reb: 0, rings: 0, mvps: 0,
            active: true
          };
        }
        const entry = activeMap[key];
        entry.team = team.id;
        entry.age = p.age;
        entry.active = true;
        entry.pts += Math.max(0, Math.round(p.pts || 0));
        entry.ast += Math.max(0, Math.round(p.ast || 0));
        entry.reb += Math.max(0, Math.round(p.reb || 0));
      });
    });

    Object.keys(activeMap).forEach((k) => {
      if (!rosteredKeys.has(k)) activeMap[k].active = false;
    });

    // Credit NBA MVP winner if AI
    if (opts.mvpPlayer && !opts.mvpPlayer.isUser) {
      const mKey = normName(opts.mvpPlayer.name);
      if (activeMap[mKey]) activeMap[mKey].mvps = (activeMap[mKey].mvps || 0) + 1;
    }

    rec.lastUpdatedYear = state.seasonYear;
  }

  // Credit AI Championship roster players after NBA Finals
  if (opts.champTeam && opts.champTeam.id) {
    (opts.champTeam.roster || []).forEach((p) => {
      const key = normName(p.name);
      if (activeMap[key]) {
        activeMap[key].rings = (activeMap[key].rings || 0) + 1;
      }
    });
  }

  // 2. Check User / Heir All-Time Milestones (Top 10 & #1 Record Breaker!)
  checkFamilyRecordMilestones(state, hooks);
}

/**
 * Builds the merged, dynamically sorted All-Time Leaderboard for one category ('pts' | 'ast' | 'reb' | 'rings' | 'mvps').
 * Combines NBA Historical Legends + Active NBA Superstars (deduped cleanly!) + Every Family Generation.
 */
export function getAllTimeLeaderboard(state, catKey = 'pts', limit = 15) {
  ensureDynastyAndRecordsState(state);
  const baseList = HISTORICAL_RECORDS_SEED[catKey] || HISTORICAL_RECORDS_SEED.pts;
  const activeMap = state.records?.activeCareer || {};

  // Deduplicated map by normalized player name (so LeBron, KD, Curry, Jokic never appear twice)
  const merged = new Map();

  baseList.forEach((item) => {
    const key = normName(item.name);
    merged.set(key, {
      key,
      name: item.name,
      value: item.value,
      era: item.era,
      team: item.team,
      isLegend: true,
      isActive: false,
      isFamily: false,
      isCurrent: false,
      gen: null
    });
  });

  // Merge active & recently retired NBA league players
  Object.values(activeMap).forEach((ap) => {
    const val = Math.round(ap[catKey] || 0);
    if (val <= 0) return;
    const key = normName(ap.name);
    const existing = merged.get(key);
    if (existing) {
      existing.value = Math.max(existing.value, val);
      existing.team = ap.team || existing.team;
      existing.isActive = !!ap.active;
      if (ap.active) existing.era = 'Active NBA';
    } else {
      merged.set(key, {
        key,
        name: ap.name,
        value: val,
        era: ap.active ? 'Active NBA' : 'Retired NBA',
        team: ap.team || 'NBA',
        isLegend: false,
        isActive: !!ap.active,
        isFamily: false,
        isCurrent: false,
        gen: null
      });
    }
  });

  // Merge archived family generations (Gen 1, Gen 2, ...)
  const curGen = state.dynasty?.generation || 1;
  (state.dynasty?.generations || []).forEach((g) => {
    const val = Math.round(g[catKey] || 0);
    const key = `family_gen_${g.gen}`;
    merged.set(key, {
      key,
      name: g.name,
      value: val,
      era: `Gen ${g.gen} • ${g.yearStart}–${g.yearEnd}`,
      team: g.primaryTeamId || 'NBA',
      isLegend: false,
      isActive: g.gen === curGen,
      isFamily: true,
      isCurrent: g.gen === curGen,
      gen: g.gen
    });
  });

  // Upsert live current player (always freshest live values!)
  if (state.player) {
    const cs = state.player.careerStats || {};
    const liveVal = Math.round(cs[catKey] || 0);
    const mt = getMyTeam(state);
    const key = `family_gen_${curGen}`;
    const existingGen = merged.get(key);
    merged.set(key, {
      key,
      name: state.player.name,
      value: Math.max(liveVal, existingGen ? existingGen.value : 0),
      era: isCoachMode(state) ? `Gen ${curGen} • Coach` : `Gen ${curGen} • Active`,
      team: mt ? mt.id : state.player.teamId,
      isLegend: false,
      isActive: true,
      isFamily: true,
      isCurrent: true,
      gen: curGen
    });
  }

  const sorted = [...merged.values()].sort((a, b) => {
    if (b.value !== a.value) return b.value - a.value;
    if (a.isFamily !== b.isFamily) return a.isFamily ? -1 : 1;
    return a.name.localeCompare(b.name);
  });

  const ranked = sorted.map((row, idx) => ({ ...row, rank: idx + 1 }));
  const currentRow = ranked.find((r) => r.isCurrent) || null;
  const top = ranked.slice(0, limit);
  const currentInTop = currentRow ? top.some((r) => r.key === currentRow.key) : false;

  return {
    category: ALL_TIME_CATEGORIES.find((c) => c.key === catKey) || ALL_TIME_CATEGORIES[0],
    rows: top,
    allCount: ranked.length,
    currentRow,
    currentInTop,
    leader: ranked[0] || null,
    tenthThreshold: ranked[9] ? ranked[9].value : 0
  };
}

export function checkFamilyRecordMilestones(state, hooks = {}) {
  if (!state || !state.player || !state.records) return [];
  const hits = state.records.milestonesHit || (state.records.milestonesHit = {});
  const curGen = state.dynasty?.generation || 1;
  const fired = [];

  ALL_TIME_CATEGORIES.forEach((cat) => {
    const board = getAllTimeLeaderboard(state, cat.key, 15);
    const me = board.currentRow;
    if (!me || me.value <= 0) return;

    const top10Key = `g${curGen}_${cat.key}_top10`;
    const num1Key = `g${curGen}_${cat.key}_no1`;

    if (me.rank === 1 && !hits[num1Key]) {
      hits[num1Key] = state.seasonYear;
      hits[top10Key] = hits[top10Key] || state.seasonYear;
      const headline = `ALL-TIME RECORD BROKEN! ${me.name} (Gen ${curGen}) is now #1 in NBA History for Career ${cat.label} (${me.value.toLocaleString('en-US')} ${cat.unit})!`;
      fired.push({ type: 'no1', category: cat.key, headline });
      if (hooks.addNews) hooks.addNews(headline);
      if (hooks.toast) hooks.toast(`#1 ALL-TIME ${cat.short}! ${me.name} broke the NBA record (${me.value.toLocaleString('en-US')})!`);
    } else if (me.rank <= 10 && !hits[top10Key]) {
      hits[top10Key] = state.seasonYear;
      const headline = `ALL-TIME MILESTONE: ${me.name} (Gen ${curGen}) cracked the NBA All-Time Top 10 in ${cat.label} (#${me.rank} • ${me.value.toLocaleString('en-US')} ${cat.unit})!`;
      fired.push({ type: 'top10', category: cat.key, headline });
      if (hooks.addNews) hooks.addNews(headline);
      if (hooks.toast) hooks.toast(`TOP 10 ALL-TIME ${cat.short}! ${me.name} moved to #${me.rank} (${me.value.toLocaleString('en-US')})!`);
    }
  });

  return fired;
}

export function getFamilyDynastySummary(state) {
  ensureDynastyAndRecordsState(state);
  const evalRes = evaluateRetirementCeremony(state);
  const curGen = state.dynasty.generation;
  const archived = (state.dynasty.generations || []).filter((g) => g.gen !== curGen);

  const currentNode = {
    gen: curGen,
    name: evalRes.name,
    jersey: evalRes.jersey,
    pos: evalRes.pos,
    nat: state.player.nat,
    archetype: evalRes.archetype,
    path: isCoachMode(state) ? 'Head Coach & GM' : 'Active Player',
    isCurrent: true,
    peakOvr: evalRes.peakOvr,
    retiredAge: evalRes.age,
    yearStart: Math.max(2027, state.seasonYear - Math.max(0, evalRes.seasonsPlayed - 1)),
    yearEnd: 'Pres',
    seasons: evalRes.seasonsPlayed,
    primaryTeamId: evalRes.primaryTeamId,
    primaryTeamName: evalRes.primaryTeamName,
    jerseyRetired: evalRes.alreadyRetiredJersey,
    hofTier: evalRes.hofTier,
    hofEligible: evalRes.hofEligible,
    gp: evalRes.gp,
    pts: evalRes.totalPts,
    reb: evalRes.totalReb,
    ast: evalRes.totalAst,
    ppg: evalRes.ppg,
    rpg: evalRes.rpg,
    apg: evalRes.apg,
    rings: evalRes.rings,
    fmvps: evalRes.fmvps,
    mvps: evalRes.mvps,
    allStars: evalRes.allStars,
    fibaGold: evalRes.fibaGold,
    coachWins: evalRes.coachStats.wins || 0,
    coachLosses: evalRes.coachStats.losses || 0,
    coachRings: evalRes.coachStats.rings || 0,
    coachCoty: evalRes.coachStats.coty || 0,
    netWorth: evalRes.netWorth
  };

  const nodes = [...archived.map((g) => ({ ...g, isCurrent: false })), currentNode]
    .sort((a, b) => a.gen - b.gen);

  const totalRings = nodes.reduce((s, n) => s + (n.rings || 0) + (n.coachRings || 0), 0);
  const totalMvps = nodes.reduce((s, n) => s + (n.mvps || 0), 0);
  const totalFibaGolds = nodes.reduce((s, n) => s + (n.fibaGold || 0), 0);
  const familyNetWorth = evalRes.netWorth; // Cash + Brand Empire carried across generations

  return {
    surname: state.dynasty.familySurname,
    generationCount: nodes.length,
    nodes,
    totalRings,
    totalMvps,
    totalFibaGolds,
    familyNetWorth
  };
}
