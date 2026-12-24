import { ARCHETYPES_BY_POS, POSITIONS } from '../data/archetypes.js';
import { FIRST_NAMES, LAST_NAMES, SECOND_APRON, estimateSalary } from '../data/nbaRosters.js';
import { fmt } from '../data/badges.js';
import {
  getMyTeam,
  getTeamOVR,
  getTeamPayroll,
  hasInfluence,
  hasFullControl
} from './simEngine.js';
import {
  getPlayerTradeValue,
  getPickTradeValue,
  formatPickLabel
} from './tradeEngine.js';
import {
  recordTransaction,
  recordTradeTransactions,
  deduplicateLeagueRosters
} from './freeAgencyEngine.js';

export const SCOUT_STEP_COSTS = { 1: 10, 2: 15, 3: 20 };
export const MAX_SCOUT_LEVEL = 3;
export const BASE_SEASON_SCOUT_POINTS = 35;

const PROSPECT_FIRST_EXTRA = [
  'Kiyan', 'Mikel', 'Tounde', 'Nolan', 'Hugo', 'Egor', 'Kasparas', 'Tre', 'Kon', 'Ace',
  'Dylan', 'Liam', 'Asa', 'Noa', 'Joan', 'Ben', 'Sion', 'Carter', 'Rasheer', 'Cedric',
  'Khaman', 'Derik', 'Danny', 'Ryan', 'Will', 'Chaz', 'Maxime', 'Bogoljub', 'Sergio', 'Izan',
  'Jase', 'Drake', 'Adou', 'Miles', 'Caleb', 'Zavier', 'Kobe', 'Trey', 'Cam', 'Baye'
];

const PROSPECT_LAST_EXTRA = [
  'Traore', 'Essengue', 'Beringer', 'Saraf', 'Jakucionis', 'Maluach', 'Queen', 'Knueppel',
  'Harper', 'Bailey', 'Fears', 'Newell', 'Demin', 'Sorber', 'Coward', 'Fleming', 'Bryant',
  'Wolf', 'Kalkbrenner', 'Raynaud', 'Markovic', 'Almansa', 'Penda', 'Ruzic', 'Zikarsky',
  'Richardson', 'Powell', 'Thiero', 'Byrd', 'Mercer', 'Calloway', 'Harrington', 'Okonkwo',
  'Kovac', 'Petrovic', 'Bautista', 'Santos', 'Diallo', 'Ndiaye', 'Vance'
];

const PROSPECT_NATS = [
  'USA', 'USA', 'USA', 'USA', 'USA', 'USA', 'USA', 'USA', 'USA', 'USA',
  'FRA', 'FRA', 'CAN', 'CAN', 'AUS', 'GER', 'ESP', 'SRB', 'BRA', 'NGA', 'GBR', 'ITA', 'ARG', 'LTU'
];

const STRENGTHS_BY_ARCHETYPE = {
  'Floor General': ['Pick-and-Roll Vision', 'Low-Turnover Poise', 'Point-of-Attack IQ'],
  'Shot-Creating Playmaker': ['Off-the-Dribble 3PT', 'PnR Pull-Up Creation', 'Clutch Shotmaking'],
  '3-and-D Guard': ['Point-of-Attack Clamps', 'Catch-and-Shoot 3PT', 'Screen Navigation'],
  'Slashing Playmaker': ['Explosive First Step', 'Rim Pressure & Kickouts', 'Transition Speed'],
  '3-Level Scorer': ['Self-Created Buckets', 'Mid-Range Footwork', 'Deep Perimeter Touch'],
  '2-Way Sharpshooter': ['Movement 3PT Gravity', 'Wing Contest Discipline', 'Off-Ball Relocation'],
  'Slashing Wing': ['Vertical Rim Finishing', 'Contact Absorption', 'Open-Floor Athleticism'],
  'Perimeter Lockdown': ['Ballhawk Disruptions', 'On-Ball Wing Clamps', 'Defensive Versatility'],
  '2-Way Creator': ['Two-Way Wing Size', 'Shot Creation Upside', 'Switchable Defense'],
  'Point Forward': ['Secondary Playmaking Hub', 'Grab-and-Go Tempo', 'Mismatch Passing'],
  '3-and-D Wing': ['Switchable 1-4 Defense', 'Corner 3PT Reliability', 'Weakside Help IQ'],
  'Slashing Finisher': ['Downhill Rim Attacks', 'Cutting Instincts', 'Transition Finishing'],
  '2-Way Stretch Four': ['Pick-and-Pop Spacing', 'Help-Side Rim Defense', 'Perimeter Mobility'],
  'Paint Beast': ['Interior Strength', 'Offensive Glass Dominance', 'Post Footwork'],
  'Rim-Running Defender': ['Vertical Lob Gravity', 'Weakside Shot Blocking', 'Switch Mobility'],
  'Stretch Big': ['Trailer 3PT Spacing', 'High-Post Passing', 'Rim Deterrence'],
  'Defensive Anchor': ['Elite Rim Protection', 'Drop Coverage Mastery', 'Defensive Rebounding'],
  'Playmaking Glass Cleaner': ['DHO Playmaking Hub', 'Rebound-and-Outlet', 'High Basketball IQ']
};

// Authentic NBA Lottery odds for picks #1-#14 (out of 1000 combinations)
const LOTTERY_WEIGHTS = [140, 140, 140, 125, 105, 90, 75, 60, 45, 30, 20, 15, 10, 5];

function clamp(v, lo, hi) {
  return Math.max(lo, Math.min(hi, v));
}

function randInt(lo, hi) {
  return lo + Math.floor(Math.random() * (hi - lo + 1));
}

/**
 * Unlocks active Draft Scouting & Interactive Draft Room picking once the user
 * gains Player-GM Influence (85 OVR / All-Star / Season 4+), Ownership, or Coach Mode.
 */
export function canScoutAndDraft(state) {
  if (!state || !state.player) return false;
  return hasInfluence(state) || hasFullControl(state);
}

/**
 * Scouting Points earned per regular-season game, boosted by Player Dev & Analytics staff (Lv.1-5).
 */
export function getScoutingRatePerGame(state) {
  const analyticsLv = clamp((state.staff && state.staff.analytics) || 1, 1, 5);
  const rates = [1.25, 1.65, 2.1, 2.6, 3.2];
  return rates[analyticsLv - 1];
}

/**
 * Builds a realistic, unique 60-prospect NBA Draft Class (30 1st-round + 30 2nd-round)
 * with hidden true OVR/POT, position-locked archetypes, ages 19-22, Boom/Safe/Raw profiles,
 * and deterministic initial scouted ranges.
 */
export function generateDraftClassProspects(state, year) {
  const usedNames = new Set();
  if (state.player?.name) usedNames.add(state.player.name.toLowerCase());
  (state.league || []).forEach((t) => (t.roster || []).forEach((p) => usedNames.add(p.name.toLowerCase())));
  (state.freeAgencyPool || []).forEach((p) => usedNames.add(p.name.toLowerCase()));

  const allFirst = [...PROSPECT_FIRST_EXTRA, ...FIRST_NAMES];
  const allLast = [...PROSPECT_LAST_EXTRA, ...LAST_NAMES];

  const makeUniqueName = () => {
    for (let tries = 0; tries < 40; tries++) {
      const fn = allFirst[Math.floor(Math.random() * allFirst.length)];
      const ln = allLast[Math.floor(Math.random() * allLast.length)];
      const full = `${fn} ${ln}`;
      if (!usedNames.has(full.toLowerCase())) {
        usedNames.add(full.toLowerCase());
        return full;
      }
    }
    const fallback = `Prospect ${year}-${Math.floor(100 + Math.random() * 899)}`;
    usedNames.add(fallback.toLowerCase());
    return fallback;
  };

  // Guarantee balanced positional spread across all 60 prospects
  const posBag = [];
  for (let i = 0; i < 12; i++) {
    POSITIONS.forEach((p) => posBag.push(p));
  }
  posBag.sort(() => Math.random() - 0.5);

  const rawProspects = [];
  const hasGenerational = Math.random() < 0.38;

  for (let i = 0; i < 60; i++) {
    const pos = posBag[i] || POSITIONS[i % 5];
    const archList = ARCHETYPES_BY_POS[pos] || ARCHETYPES_BY_POS.PG;
    const archObj = archList[Math.floor(Math.random() * archList.length)];
    const nat = PROSPECT_NATS[Math.floor(Math.random() * PROSPECT_NATS.length)];

    // Realistic age distribution (top lottery skews 19-20; late 1st & 2nd include polished 21-22yo)
    let age = 19;
    const ageRoll = Math.random();
    if (i < 10) {
      age = ageRoll < 0.62 ? 19 : (ageRoll < 0.90 ? 20 : 21);
    } else if (i < 30) {
      age = ageRoll < 0.38 ? 19 : (ageRoll < 0.72 ? 20 : (ageRoll < 0.92 ? 21 : 22));
    } else {
      age = ageRoll < 0.22 ? 19 : (ageRoll < 0.52 ? 20 : (ageRoll < 0.80 ? 21 : 22));
    }

    let ovr;
    let pot;
    let tier;
    if (i < 3) {
      tier = 'lottery_top';
      ovr = randInt(76, 80);
      if (i === 0 && hasGenerational) {
        pot = randInt(94, 97);
      } else {
        pot = clamp(ovr + randInt(6, 12), 85, 93);
      }
    } else if (i < 10) {
      tier = 'lottery';
      ovr = randInt(74, 77);
      pot = clamp(ovr + randInt(5, 11), 81, 89);
    } else if (i < 20) {
      tier = 'mid_first';
      ovr = randInt(71, 74);
      pot = clamp(ovr + randInt(4, 9), 78, 84);
      // Hidden mid-first sleeper gem (~12% chance)
      if (Math.random() < 0.12) {
        pot = clamp(pot + randInt(2, 4), 83, 87);
      }
    } else if (i < 30) {
      tier = 'late_first';
      ovr = randInt(70, 72);
      pot = clamp(ovr + randInt(3, 8), 76, 81);
      // Late-first gem (~10% chance)
      if (Math.random() < 0.10) {
        pot = clamp(pot + randInt(2, 4), 81, 85);
      }
    } else {
      tier = 'second';
      ovr = randInt(68, 70);
      pot = clamp(ovr + randInt(3, 7), 74, 79);
      // Rare 2nd-round diamond (~7% chance)
      if (Math.random() < 0.07) {
        pot = clamp(pot + randInt(2, 4), 79, 83);
      }
    }

    // Older prospects (21-22) tend to be slightly higher floor (OVR) & slightly tighter ceiling (POT)
    if (age >= 21) {
      ovr = clamp(ovr + 1, 68, 81);
      pot = Math.max(ovr + 2, pot - 1);
    }

    // Determine Boom / Safe / Raw prospect archetype profile
    const gap = pot - ovr;
    let profileTag = 'Safe';
    if (gap >= 10 || (pot >= 90 && age <= 20)) {
      profileTag = 'Boom';
    } else if (age === 19 && ovr <= 73 && gap >= 7) {
      profileTag = 'Raw';
    } else if (age >= 21 || gap <= 6) {
      profileTag = 'Safe';
    } else {
      profileTag = Math.random() < 0.45 ? 'Boom' : (Math.random() < 0.5 ? 'Raw' : 'Safe');
    }

    const strengthPool = STRENGTHS_BY_ARCHETYPE[archObj.name] || ['Two-Way Upside', 'High Motor'];
    const strengths = strengthPool.slice(0, 2);

    // Deterministic range padding so scouting narrows cleanly without shifting the center erratically
    const ovrLowOff = randInt(3, 5);
    const ovrHighOff = randInt(3, 5);
    const potLowOff = randInt(5, 7);
    const potHighOff = randInt(5, 7);

    // Public consensus score (noisy version of true draft value so scouting discovers steals & reaches!)
    const trueScore = ovr * 0.45 + pot * 0.55 + (age === 19 ? 1.5 : 0);
    const mockNoise = (Math.random() - 0.5) * 7.5;

    rawProspects.push({
      id: `dr_${year}_${String(i + 1).padStart(2, '0')}_${Math.random().toString(36).slice(2, 6)}`,
      name: makeUniqueName(),
      pos,
      age,
      archetype: archObj.name,
      nat,
      tier,
      ovr,
      pot,
      profileTag,
      strengths,
      scoutLevel: 0,
      ovrLowOff,
      ovrHighOff,
      potLowOff,
      potHighOff,
      trueScore,
      mockScore: trueScore + mockNoise,
      mockRank: i + 1,
      draftedBy: null,
      draftPick: null
    });
  }

  // Sort by public consensus mock score to assign Mock Draft Rank #1-#60
  rawProspects.sort((a, b) => b.mockScore - a.mockScore);
  rawProspects.forEach((p, idx) => {
    p.mockRank = idx + 1;
    delete p.mockScore;
  });

  return rawProspects;
}

/**
 * Ensures `state.scouting` exists and matches `state.seasonYear` (safe for legacy saves).
 */
export function ensureDraftScoutingState(state) {
  if (!state) return null;
  const year = state.seasonYear || 2027;
  if (
    !state.scouting ||
    typeof state.scouting !== 'object' ||
    !Array.isArray(state.scouting.prospects) ||
    state.scouting.prospects.length < 30 ||
    state.scouting.year !== year
  ) {
    const prevPoints = (state.scouting && state.scouting.year === year && typeof state.scouting.points === 'number')
      ? state.scouting.points
      : BASE_SEASON_SCOUT_POINTS;
    state.scouting = {
      year,
      points: prevPoints,
      spRemainder: 0,
      totalEarned: prevPoints,
      prospects: generateDraftClassProspects(state, year)
    };
  }
  if (typeof state.scouting.points !== 'number') state.scouting.points = BASE_SEASON_SCOUT_POINTS;
  if (typeof state.scouting.spRemainder !== 'number') state.scouting.spRemainder = 0;
  if (typeof state.scouting.totalEarned !== 'number') state.scouting.totalEarned = state.scouting.points;
  return state.scouting;
}

/**
 * Starts a fresh annual Draft Class & resets Scouting Points at the beginning of each season.
 */
export function resetSeasonDraftClass(state) {
  const year = state.seasonYear || 2027;
  state.scouting = {
    year,
    points: BASE_SEASON_SCOUT_POINTS,
    spRemainder: 0,
    totalEarned: BASE_SEASON_SCOUT_POINTS,
    prospects: generateDraftClassProspects(state, year)
  };
  return state.scouting;
}

/**
 * Accrues Scouting Points after every simulated regular-season NBA day.
 */
export function earnScoutingPointsForGame(state) {
  const sc = ensureDraftScoutingState(state);
  if (!sc) return 0;
  const rate = getScoutingRatePerGame(state);
  sc.spRemainder = (sc.spRemainder || 0) + rate;
  const gained = Math.floor(sc.spRemainder);
  if (gained > 0) {
    sc.spRemainder -= gained;
    sc.points += gained;
    sc.totalEarned = (sc.totalEarned || 0) + gained;
  }
  return gained;
}

/**
 * Computes the progressively narrowed scouting ranges, revealed tags, strengths,
 * and letter grade for a prospect based on `prospect.scoutLevel` (0..3).
 */
export function getProspectScoutDisplay(p) {
  const lvl = clamp(p.scoutLevel || 0, 0, MAX_SCOUT_LEVEL);
  const ovrLowOff = p.ovrLowOff || 4;
  const ovrHighOff = p.ovrHighOff || 4;
  const potLowOff = p.potLowOff || 6;
  const potHighOff = p.potHighOff || 6;

  let ovrLo = p.ovr;
  let ovrHi = p.ovr;
  let potLo = p.pot;
  let potHi = p.pot;

  if (lvl === 0) {
    ovrLo = clamp(p.ovr - ovrLowOff, 65, 84);
    ovrHi = clamp(p.ovr + ovrHighOff, ovrLo + 4, 88);
    potLo = clamp(p.pot - potLowOff, Math.max(72, ovrLo + 2), 92);
    potHi = clamp(p.pot + potHighOff, potLo + 5, 99);
  } else if (lvl === 1) {
    ovrLo = clamp(p.ovr - Math.max(2, Math.ceil(ovrLowOff * 0.55)), 66, 84);
    ovrHi = clamp(p.ovr + Math.max(2, Math.ceil(ovrHighOff * 0.55)), ovrLo + 3, 86);
    potLo = clamp(p.pot - Math.max(3, Math.ceil(potLowOff * 0.55)), Math.max(72, ovrLo + 1), 94);
    potHi = clamp(p.pot + Math.max(3, Math.ceil(potHighOff * 0.55)), potLo + 4, 99);
  } else if (lvl === 2) {
    ovrLo = clamp(p.ovr - 1, 66, 85);
    ovrHi = clamp(p.ovr + 1, ovrLo + 1, 86);
    potLo = clamp(p.pot - 2, Math.max(72, ovrLo), 96);
    potHi = clamp(p.pot + 2, potLo + 2, 99);
  }

  const isExact = lvl >= 3;
  const ovrText = isExact ? `${p.ovr}` : `${ovrLo}–${ovrHi}`;
  const potText = isExact ? `${p.pot}` : `${potLo}–${potHi}`;

  const revealedStrengths = lvl === 0
    ? []
    : (lvl === 1 ? (p.strengths || []).slice(0, 1) : (p.strengths || []).slice(0, 2));
  const revealedTag = lvl >= 2;

  // Grade & verdict (uses public mock rank at Lv.0-1, switches to true scouted value at Lv.2-3)
  let grade = 'B';
  let gradeTone = 'blue';
  if (lvl >= 2) {
    const val = p.ovr * 0.45 + p.pot * 0.55;
    if (val >= 87) { grade = 'A+'; gradeTone = 'lime'; }
    else if (val >= 84) { grade = 'A'; gradeTone = 'green'; }
    else if (val >= 81.5) { grade = 'A-'; gradeTone = 'green'; }
    else if (val >= 79) { grade = 'B+'; gradeTone = 'blue'; }
    else if (val >= 76.5) { grade = 'B'; gradeTone = 'blue'; }
    else if (val >= 74) { grade = 'B-'; gradeTone = 'gold'; }
    else { grade = 'C+'; gradeTone = ''; }
  } else {
    if (p.mockRank <= 3) { grade = 'A+'; gradeTone = 'lime'; }
    else if (p.mockRank <= 8) { grade = 'A'; gradeTone = 'green'; }
    else if (p.mockRank <= 14) { grade = 'A-'; gradeTone = 'green'; }
    else if (p.mockRank <= 22) { grade = 'B+'; gradeTone = 'blue'; }
    else if (p.mockRank <= 34) { grade = 'B'; gradeTone = 'blue'; }
    else { grade = 'C+'; gradeTone = ''; }
  }

  let verdict = null;
  if (isExact) {
    if (p.pot >= 92) verdict = { text: 'Franchise Cornerstone', tone: 'lime' };
    else if (p.pot >= 86 && p.mockRank >= 12) verdict = { text: 'Sleeper Steal', tone: 'green' };
    else if (p.pot <= 79 && p.mockRank <= 12) verdict = { text: 'Bust / Reach Risk', tone: 'red' };
    else if (p.ovr >= 76) verdict = { text: 'Day-1 Starter', tone: 'blue' };
    else verdict = { text: 'Rotation Upside', tone: 'gold' };
  }

  const nextCost = lvl < MAX_SCOUT_LEVEL ? SCOUT_STEP_COSTS[lvl + 1] : 0;
  const nextLabel = lvl === 0
    ? `Film Report (${nextCost} SP)`
    : (lvl === 1
      ? `Private Workout (${nextCost} SP)`
      : (lvl === 2 ? `Full Evaluation (${nextCost} SP)` : 'Fully Scouted'));

  return {
    level: lvl,
    isExact,
    ovrLo, ovrHi, potLo, potHi,
    ovrText,
    potText,
    revealedStrengths,
    revealedTag,
    profileTag: p.profileTag || 'Safe',
    grade,
    gradeTone,
    verdict,
    nextCost,
    nextLabel
  };
}

/**
 * Advances a prospect's scouting level (0 -> 1 -> 2 -> 3) using Scouting Points.
 */
export function scoutProspect(state, prospectId, hooks = {}) {
  const sc = ensureDraftScoutingState(state);
  if (!canScoutAndDraft(state)) {
    return { ok: false, message: 'Scouting unlocks at 85 OVR, All-Star, Season 4, or Ownership.' };
  }
  const p = sc.prospects.find((x) => x.id === prospectId);
  if (!p) return { ok: false, message: 'Prospect not found.' };
  if ((p.scoutLevel || 0) >= MAX_SCOUT_LEVEL) {
    return { ok: false, message: `${p.name} is already Fully Scouted.` };
  }

  const nextLvl = (p.scoutLevel || 0) + 1;
  const cost = SCOUT_STEP_COSTS[nextLvl] || 15;
  if (sc.points < cost) {
    return { ok: false, message: `Need ${cost} SP (have ${sc.points} SP). Sim games or upgrade Analytics Staff.` };
  }

  sc.points -= cost;
  p.scoutLevel = nextLvl;

  const disp = getProspectScoutDisplay(p);
  const msg = nextLvl === 3
    ? `Fully Scouted ${p.name}: True ${p.ovr} OVR / ${p.pot} POT (${p.profileTag})!`
    : (nextLvl === 2
      ? `Private Workout complete for ${p.name}: ${disp.ovrText} OVR, ${disp.potText} POT • Tag: ${p.profileTag}`
      : `Film Report filed for ${p.name}: Narrowed to ${disp.ovrText} OVR / ${disp.potText} POT.`);

  if (hooks.toast) hooks.toast(msg);
  return { ok: true, prospect: p, newLevel: nextLvl, message: msg };
}

// ================================================================
// NBA DRAFT LOTTERY & INTERACTIVE OFFSEASON DRAFT ROOM
// ================================================================

function runDraftLotteryOrder(state) {
  // Base inverse regular-season standings order (worst record = index 0)
  const standingsAsc = [...state.league].sort(
    (a, b) => (a.w - b.w) || (getTeamOVR(state, a) - getTeamOVR(state, b))
  );

  const lotteryTeams = standingsAsc.slice(0, 14);
  const playoffTeams = standingsAsc.slice(14);

  // Draw Top 4 slots via weighted NBA Lottery ping-pong balls
  const remaining = lotteryTeams.map((t, idx) => ({
    team: t,
    origRank: idx + 1,
    weight: LOTTERY_WEIGHTS[idx] || 5
  }));

  const top4 = [];
  for (let slot = 1; slot <= 4; slot++) {
    const totalW = remaining.reduce((acc, x) => acc + x.weight, 0);
    let roll = Math.random() * totalW;
    let pickedIdx = 0;
    for (let i = 0; i < remaining.length; i++) {
      roll -= remaining[i].weight;
      if (roll <= 0) {
        pickedIdx = i;
        break;
      }
    }
    const chosen = remaining.splice(pickedIdx, 1)[0];
    top4.push({ team: chosen.team, origRank: chosen.origRank, slot, jump: chosen.origRank - slot });
  }

  // Remaining lottery teams fill picks 5..14 in inverse-standings order
  const restLottery = remaining
    .sort((a, b) => a.origRank - b.origRank)
    .map((x, idx) => {
      const slot = 5 + idx;
      return { team: x.team, origRank: x.origRank, slot, jump: x.origRank - slot };
    });

  const restPlayoffs = playoffTeams.map((t, idx) => ({
    team: t,
    origRank: 15 + idx,
    slot: 15 + idx,
    jump: 0
  }));

  return {
    round1Order: [...top4, ...restLottery, ...restPlayoffs],
    round2Order: standingsAsc.map((t, idx) => ({ team: t, origRank: idx + 1, slot: 31 + idx, jump: 0 }))
  };
}

function buildRookiePlayerFromProspect(prospect, ownerTeamId, pickNum) {
  const rookieSalary = estimateSalary(prospect.ovr, prospect.age);
  return {
    id: prospect.id,
    name: prospect.name,
    pos: prospect.pos,
    ovr: prospect.ovr,
    pot: prospect.pot,
    age: prospect.age,
    nat: prospect.nat || 'USA',
    archetype: prospect.archetype,
    salary: rookieSalary,
    yearsLeft: 4, // 4-year NBA rookie scale deal
    duoDevXp: 0,
    duoWorkouts: 0,
    justDrafted: true,
    draftPick: pickNum,
    draftTeamId: ownerTeamId,
    gp: 0, min: 0, pts: 0, reb: 0, ast: 0, stl: 0, blk: 0
  };
}

/**
 * Safely injects a newly drafted rookie onto the team's roster while enforcing
 * the 15-man NBA roster cap (14 AI teammates + User = 15 for user's team).
 */
function injectDraftedRookieSafely(state, ownerTeam, rookie) {
  if (!ownerTeam) return;
  if (ownerTeam.roster.some((x) => x.id === rookie.id || x.name.toLowerCase() === rookie.name.toLowerCase())) {
    return;
  }
  const isUserTeam = ownerTeam.id === state.player?.teamId;
  const maxAiRoster = isUserTeam ? 14 : 15; // 14 + User = 15 max men!

  ownerTeam.roster.push(rookie);
  if (ownerTeam.roster.length > maxAiRoster) {
    // Waive the lowest-value expendable veteran (never waiving justDrafted rookies or high-POT youth)
    ownerTeam.roster.sort((a, b) => {
      const aKeep = a.ovr + (a.justDrafted ? 30 : 0) + (a.age <= 22 ? Math.max(5, (a.pot - a.ovr) * 0.7) : 0);
      const bKeep = b.ovr + (b.justDrafted ? 30 : 0) + (b.age <= 22 ? Math.max(5, (b.pot - b.ovr) * 0.7) : 0);
      return bKeep - aKeep;
    });
    ownerTeam.roster = ownerTeam.roster.slice(0, maxAiRoster);
  }
  ownerTeam.roster.sort((a, b) => b.ovr - a.ovr);
}

/**
 * Returns remaining undrafted prospects from the current season's Draft Class.
 */
export function getAvailableDraftProspects(state) {
  const sc = ensureDraftScoutingState(state);
  return (sc.prospects || []).filter((p) => !p.draftedBy);
}

function chooseAIPickProspect(state, team, available, pickNum) {
  if (available.length === 0) return null;
  // Determine positional weaknesses on the picking AI team
  const posBest = { PG: 0, SG: 0, SF: 0, PF: 0, C: 0 };
  (team.roster || []).forEach((p) => {
    if (p.ovr > (posBest[p.pos] || 0)) posBest[p.pos] = p.ovr;
  });
  if (team.id === state.player?.teamId) {
    posBest[state.player.pos] = Math.max(posBest[state.player.pos] || 0, 85);
  }

  // Evaluate top 10 consensus/talent candidates with slight realistic scouting noise
  const pool = [...available]
    .sort((a, b) => a.mockRank - b.mockRank)
    .slice(0, pickNum <= 10 ? 7 : 12);

  let best = pool[0];
  let bestScore = -Infinity;
  for (const p of pool) {
    const needBonus = (posBest[p.pos] || 0) < 79 ? 2.4 : 0;
    const talent = p.ovr * 0.42 + p.pot * 0.58;
    const mockPull = Math.max(0, (30 - p.mockRank) * 0.08);
    const aiNoise = (Math.random() - 0.5) * (pickNum <= 5 ? 2.4 : 4.2);
    const score = talent + needBonus + mockPull + aiNoise;
    if (score > bestScore) {
      bestScore = score;
      best = p;
    }
  }
  return best;
}

function commitSelectionAtCurrentSlot(state, prospect, hooks = {}) {
  const dr = state.offseason?.draftRoom;
  if (!dr || dr.completed || dr.currentPickIndex >= dr.slots.length) return null;

  const slot = dr.slots[dr.currentPickIndex];
  const owner = state.league.find((t) => t.id === slot.ownerTeamId) || state.league[0];
  const rookie = buildRookiePlayerFromProspect(prospect, owner.id, slot.pick);

  prospect.draftedBy = owner.id;
  prospect.draftPick = slot.pick;
  prospect.scoutLevel = MAX_SCOUT_LEVEL; // Revealed once officially drafted!
  slot.selection = rookie;

  // Mark matching owned pick in owner.picks as spent
  if (Array.isArray(owner.picks)) {
    const pk = owner.picks.find((x) => x.year === dr.year && x.round === slot.round && x.origTeamId === slot.origTeamId);
    if (pk) pk.usedInDraft = true;
  }

  // Inject directly onto roster for all Round 1 picks + all User Team picks (respecting 15-man cap)
  const isUserTeam = owner.id === state.player?.teamId;
  if (slot.round === 1 || isUserTeam) {
    injectDraftedRookieSafely(state, owner, rookie);
  }

  // Log DRAFT transaction for user's franchise (and top 3 overall picks!)
  if (isUserTeam) {
    recordTransaction(state, {
      type: 'DRAFT',
      phaseTag: 'Draft Night',
      playerId: rookie.id,
      playerName: rookie.name,
      pos: rookie.pos,
      ovr: rookie.ovr,
      pot: rookie.pot,
      age: rookie.age,
      fromTeamId: null,
      toTeamId: owner.id,
      changedTeam: false,
      summary: `Selected #${slot.pick} overall (Round ${slot.round}${slot.viaTrade ? ` via ${slot.origTeamId}` : ''}) • ${rookie.archetype}`,
      returnSummary: `Pick #${slot.pick} • 4yr Rookie Scale`,
      teamsInvolved: [owner.id]
    });
  }

  if (slot.pick === 1 && hooks.addNews) {
    hooks.addNews(`NBA Draft #1 Pick: ${owner.city} ${owner.name} selected ${rookie.name} (${rookie.pos}, ${rookie.ovr} OVR / ${rookie.pot} POT).`);
  }

  dr.currentPickIndex++;
  if (dr.currentPickIndex >= dr.slots.length) {
    dr.completed = true;
  }
  return { slot, rookie, owner };
}

function syncDraftClassFromRoom(state) {
  const dr = state.offseason?.draftRoom;
  if (!dr) return [];
  const draftClass = dr.slots
    .filter((s) => s.selection)
    .map((s) => ({
      pick: s.pick,
      round: s.round,
      ownerTeamId: s.ownerTeamId,
      ownerTeamName: s.ownerTeamName,
      origTeamId: s.origTeamId,
      viaTrade: s.viaTrade,
      lotteryJump: s.lotteryJump || 0,
      player: s.selection
    }));
  state.offseason.draftClass = draftClass;
  return draftClass;
}

/**
 * Initializes the NBA Draft Lottery and 60-pick Draft Room using actual owned picks.
 * Returns `{ interactive: boolean, draftRoom }`.
 */
export function initOffseasonDraftRoom(state, hooks = {}) {
  const sc = ensureDraftScoutingState(state);
  const year = state.seasonYear;

  // Reset any stale draft flags on prospects if re-entering cleanly
  sc.prospects.forEach((p) => {
    p.draftedBy = null;
    p.draftPick = null;
  });

  const { round1Order, round2Order } = runDraftLotteryOrder(state);

  const findPickOwner = (origTeamId, round) => {
    const owner = state.league.find((t) =>
      (t.picks || []).some((pk) => pk.year === year && pk.round === round && pk.origTeamId === origTeamId)
    );
    return owner || state.league.find((t) => t.id === origTeamId) || state.league[0];
  };

  const slots = [];
  round1Order.forEach((entry) => {
    const owner = findPickOwner(entry.team.id, 1);
    const pk = (owner.picks || []).find((x) => x.year === year && x.round === 1 && x.origTeamId === entry.team.id);
    slots.push({
      pick: entry.slot,
      round: 1,
      origTeamId: entry.team.id,
      ownerTeamId: owner.id,
      ownerTeamName: `${owner.city} ${owner.name}`,
      viaTrade: owner.id !== entry.team.id,
      pickId: pk ? pk.id : `${year}_r1_${entry.team.id}`,
      lotteryJump: entry.jump || 0,
      selection: null
    });
  });

  round2Order.forEach((entry) => {
    const owner = findPickOwner(entry.team.id, 2);
    const pk = (owner.picks || []).find((x) => x.year === year && x.round === 2 && x.origTeamId === entry.team.id);
    slots.push({
      pick: entry.slot,
      round: 2,
      origTeamId: entry.team.id,
      ownerTeamId: owner.id,
      ownerTeamName: `${owner.city} ${owner.name}`,
      viaTrade: owner.id !== entry.team.id,
      pickId: pk ? pk.id : `${year}_r2_${entry.team.id}`,
      lotteryJump: 0,
      selection: null
    });
  });

  const myTeamId = state.player.teamId;
  const userPicksOwned = slots.filter((s) => s.ownerTeamId === myTeamId).map((s) => s.pick);
  const userHasAuthority = canScoutAndDraft(state);

  const lotteryHighlights = slots.slice(0, 4).map((s) => ({
    pick: s.pick,
    ownerTeamId: s.ownerTeamId,
    origTeamId: s.origTeamId,
    viaTrade: s.viaTrade,
    jump: s.lotteryJump
  }));

  const draftRoom = {
    year,
    lotteryHighlights,
    slots,
    currentPickIndex: 0,
    completed: false,
    userHasAuthority,
    userPicksOwned,
    lastTradedNote: null
  };

  state.offseason.draftRoom = draftRoom;
  state.offseason.draftAutoRecap = false;

  if (!userHasAuthority || userPicksOwned.length === 0) {
    // Auto-sim full 60-pick Draft cleanly & show Draft Recap on Free Agency screen
    simRemainingDraftPicks(state, hooks);
    state.offseason.draftAutoRecap = true;
    return { interactive: false, draftRoom };
  }

  state.offseason.step = 'draft_room';
  return { interactive: true, draftRoom };
}

export function isUserOnTheClock(state) {
  const dr = state.offseason?.draftRoom;
  if (!dr || dr.completed || dr.currentPickIndex >= dr.slots.length) return false;
  const slot = dr.slots[dr.currentPickIndex];
  return slot.ownerTeamId === state.player?.teamId;
}

export function getCurrentDraftSlot(state) {
  const dr = state.offseason?.draftRoom;
  if (!dr || dr.completed || dr.currentPickIndex >= dr.slots.length) return null;
  return dr.slots[dr.currentPickIndex];
}

export function getUserUpcomingPicks(state) {
  const dr = state.offseason?.draftRoom;
  if (!dr) return [];
  const myId = state.player?.teamId;
  return dr.slots
    .slice(dr.currentPickIndex)
    .filter((s) => s.ownerTeamId === myId);
}

/**
 * Simulates AI picks until the User's team is on the clock (or Draft completes).
 */
export function simDraftToNextUserPick(state, hooks = {}) {
  const dr = state.offseason?.draftRoom;
  if (!dr || dr.completed) return { ok: false, picksMade: 0 };

  const myId = state.player?.teamId;
  let picksMade = 0;

  while (!dr.completed && dr.currentPickIndex < dr.slots.length) {
    const slot = dr.slots[dr.currentPickIndex];
    if (slot.ownerTeamId === myId && dr.userHasAuthority) break;
    const owner = state.league.find((t) => t.id === slot.ownerTeamId) || state.league[0];
    const avail = getAvailableDraftProspects(state);
    const chosen = chooseAIPickProspect(state, owner, avail, slot.pick);
    if (!chosen) {
      dr.completed = true;
      break;
    }
    commitSelectionAtCurrentSlot(state, chosen, hooks);
    picksMade++;
  }

  syncDraftClassFromRoom(state);
  deduplicateLeagueRosters(state);

  if (isUserOnTheClock(state) && hooks.toast) {
    const cur = getCurrentDraftSlot(state);
    hooks.toast(`You are ON THE CLOCK at Pick #${cur.pick} (Round ${cur.round})!`);
  } else if (dr.completed && hooks.toast) {
    hooks.toast(`${dr.year} NBA Draft complete!`);
  }
  return { ok: true, picksMade, onClock: isUserOnTheClock(state), completed: dr.completed };
}

/**
 * Simulates a single AI pick (useful when user wants to watch pick-by-pick).
 */
export function simSingleDraftPick(state, hooks = {}) {
  const dr = state.offseason?.draftRoom;
  if (!dr || dr.completed || isUserOnTheClock(state)) return { ok: false };
  const slot = dr.slots[dr.currentPickIndex];
  const owner = state.league.find((t) => t.id === slot.ownerTeamId) || state.league[0];
  const avail = getAvailableDraftProspects(state);
  const chosen = chooseAIPickProspect(state, owner, avail, slot.pick);
  if (!chosen) {
    dr.completed = true;
    return { ok: false };
  }
  const res = commitSelectionAtCurrentSlot(state, chosen, hooks);
  syncDraftClassFromRoom(state);
  deduplicateLeagueRosters(state);
  return { ok: true, selection: res };
}

/**
 * Simulates all remaining picks through Pick #60 cleanly.
 */
export function simRemainingDraftPicks(state, hooks = {}) {
  const dr = state.offseason?.draftRoom;
  if (!dr) return { ok: false };

  while (!dr.completed && dr.currentPickIndex < dr.slots.length) {
    const slot = dr.slots[dr.currentPickIndex];
    const owner = state.league.find((t) => t.id === slot.ownerTeamId) || state.league[0];
    const avail = getAvailableDraftProspects(state);
    const chosen = chooseAIPickProspect(state, owner, avail, slot.pick);
    if (!chosen) {
      dr.completed = true;
      break;
    }
    commitSelectionAtCurrentSlot(state, chosen, hooks);
  }

  dr.completed = true;
  syncDraftClassFromRoom(state);
  deduplicateLeagueRosters(state);
  return { ok: true };
}

/**
 * User drafts a specific available prospect while on the clock.
 */
export function userDraftProspect(state, prospectId, hooks = {}) {
  if (!isUserOnTheClock(state)) {
    return { ok: false, message: 'Wait until your team is on the clock.' };
  }
  const avail = getAvailableDraftProspects(state);
  const prospect = avail.find((p) => p.id === prospectId);
  if (!prospect) {
    return { ok: false, message: 'Prospect is no longer available.' };
  }

  const res = commitSelectionAtCurrentSlot(state, prospect, hooks);
  syncDraftClassFromRoom(state);
  deduplicateLeagueRosters(state);

  const msg = `Drafted #${res.slot.pick}: ${res.rookie.name} (${res.rookie.pos} • ${res.rookie.ovr} OVR / ${res.rookie.pot} POT)!`;
  if (hooks.toast) hooks.toast(msg);
  if (hooks.addNews) {
    hooks.addNews(`Draft Night: ${res.owner.city} ${res.owner.name} selected ${res.rookie.name} (#${res.slot.pick}, ${res.rookie.ovr} OVR / ${res.rookie.pot} POT).`);
  }
  return { ok: true, rookie: res.rookie, slot: res.slot, message: msg };
}

/**
 * Auto-picks the best prospect for the user's current on-the-clock pick.
 */
export function userAutoPickCurrentSlot(state, hooks = {}) {
  if (!isUserOnTheClock(state)) {
    return { ok: false, message: 'Your team is not currently on the clock.' };
  }
  const slot = getCurrentDraftSlot(state);
  const myTeam = getMyTeam(state);
  const avail = getAvailableDraftProspects(state);
  const best = chooseAIPickProspect(state, myTeam, avail, slot.pick);
  if (!best) return { ok: false, message: 'No prospects available.' };
  return userDraftProspect(state, best.id, hooks);
}

/**
 * Generates 2-3 realistic Draft Night trade offers for the user's current on-the-clock pick!
 */
export function getDraftPickTradeOffers(state) {
  if (!isUserOnTheClock(state)) return [];
  const dr = state.offseason?.draftRoom;
  const slot = getCurrentDraftSlot(state);
  const myTeam = getMyTeam(state);
  if (!dr || !slot || !myTeam) return [];

  const curPickVal = slot.round === 1
    ? Math.max(55, Math.round(180 - slot.pick * 4.2))
    : Math.max(18, Math.round(46 - (slot.pick - 30) * 0.9));

  const offers = [];
  const usedPartners = new Set([myTeam.id]);

  // Offer 1: Trade Down in This Draft + Future Draft Pick
  const laterSlots = dr.slots.slice(dr.currentPickIndex + 2, Math.min(dr.slots.length, dr.currentPickIndex + 16))
    .filter((s) => !usedPartners.has(s.ownerTeamId) && s.round === slot.round);

  if (laterSlots.length > 0) {
    const partnerSlot = laterSlots[Math.min(laterSlots.length - 1, Math.floor(laterSlots.length * 0.45))];
    const partner = state.league.find((t) => t.id === partnerSlot.ownerTeamId);
    const futurePicks = (partner?.picks || []).filter((pk) => pk.year > dr.year);
    const sweetener = slot.round === 1
      ? (futurePicks.find((pk) => pk.round === (slot.pick <= 12 ? 1 : 2)) || futurePicks[0])
      : (futurePicks.find((pk) => pk.round === 2) || futurePicks[0]);

    if (partner && sweetener) {
      usedPartners.add(partner.id);
      offers.push({
        id: `dtrade_down_${partner.id}_${partnerSlot.pick}`,
        partnerTeamId: partner.id,
        partnerName: `${partner.city} ${partner.name}`,
        tag: 'Trade Down',
        receiveSlotPick: partnerSlot.pick,
        receiveFuturePicks: [sweetener],
        receivePlayer: null,
        summary: `Pick #${partnerSlot.pick} (${dr.year}) + ${formatPickLabel(sweetener)}`
      });
    }
  }

  // Offer 2: Immediate Roster Player Swap (respecting Second Apron & 15-man roster cap!)
  const myPayroll = getTeamPayroll(state, myTeam);
  const myRoom = SECOND_APRON - myPayroll;
  const rosterHasSpace = myTeam.roster.length < 14;
  if (rosterHasSpace && myRoom > 4000000) {
    const candidateOffers = [];
    state.league.forEach((t) => {
      if (usedPartners.has(t.id) || (t.roster || []).length < 11) return;
      t.roster.forEach((p) => {
        if (p.salary > myRoom) return;
        const pVal = getPlayerTradeValue(p);
        const diff = Math.abs(pVal - curPickVal);
        if (diff <= Math.max(35, curPickVal * 0.38) && p.ovr >= (slot.round === 1 ? 76 : 72)) {
          candidateOffers.push({ team: t, player: p, diff });
        }
      });
    });
    candidateOffers.sort((a, b) => a.diff - b.diff);
    if (candidateOffers.length > 0) {
      const best = candidateOffers[0];
      usedPartners.add(best.team.id);
      offers.push({
        id: `dtrade_plr_${best.team.id}_${best.player.id}`,
        partnerTeamId: best.team.id,
        partnerName: `${best.team.city} ${best.team.name}`,
        tag: 'Win-Now Vet',
        receiveSlotPick: null,
        receiveFuturePicks: [],
        receivePlayer: best.player,
        summary: `${best.player.name} (${best.player.pos} • ${best.player.ovr} OVR / ${best.player.pot}P • $${fmt(best.player.salary)}/yr)`
      });
    }
  }

  // Offer 3: Future Draft Capital Package (1st + 2nd for Round 1, or two 2nds for Round 2)
  const capPartners = state.league
    .filter((t) => !usedPartners.has(t.id) && (t.picks || []).filter((pk) => pk.year > dr.year).length >= 2)
    .sort((a, b) => getTeamOVR(state, b) - getTeamOVR(state, a));

  if (capPartners.length > 0) {
    const partner = capPartners[0];
    const fut = partner.picks.filter((pk) => pk.year > dr.year);
    const p1 = slot.round === 1
      ? (fut.find((pk) => pk.round === 1) || fut[0])
      : (fut.find((pk) => pk.round === 2) || fut[0]);
    const p2 = fut.find((pk) => pk.id !== p1?.id && pk.round === 2) || fut.find((pk) => pk.id !== p1?.id);
    const pkg = [p1, p2].filter(Boolean);
    if (pkg.length > 0) {
      offers.push({
        id: `dtrade_fut_${partner.id}_${slot.pick}`,
        partnerTeamId: partner.id,
        partnerName: `${partner.city} ${partner.name}`,
        tag: 'Future Capital',
        receiveSlotPick: null,
        receiveFuturePicks: pkg,
        receivePlayer: null,
        summary: pkg.map((pk) => formatPickLabel(pk)).join(' + ')
      });
    }
  }

  return offers;
}

/**
 * Executes a Draft Night Trade for the user's current on-the-clock pick.
 */
export function executeDraftPickTrade(state, offerId, hooks = {}) {
  if (!isUserOnTheClock(state)) {
    return { ok: false, message: 'Your team is not currently on the clock.' };
  }
  const offers = getDraftPickTradeOffers(state);
  const offer = offers.find((o) => o.id === offerId);
  if (!offer) {
    return { ok: false, message: 'Trade offer is no longer available.' };
  }

  const dr = state.offseason.draftRoom;
  const slot = getCurrentDraftSlot(state);
  const myTeam = getMyTeam(state);
  const partner = state.league.find((t) => t.id === offer.partnerTeamId);
  if (!partner) return { ok: false, message: 'Trade partner not found.' };

  // 1. Transfer current on-the-clock slot ownership to partner
  slot.ownerTeamId = partner.id;
  slot.ownerTeamName = `${partner.city} ${partner.name}`;
  slot.viaTrade = partner.id !== slot.origTeamId;

  const sentPickObj = (myTeam.picks || []).find((pk) => pk.year === dr.year && pk.round === slot.round && pk.origTeamId === slot.origTeamId)
    || { id: slot.pickId, year: dr.year, round: slot.round, origTeamId: slot.origTeamId };
  myTeam.picks = (myTeam.picks || []).filter((pk) => pk.id !== sentPickObj.id);
  partner.picks = (partner.picks || []).concat([sentPickObj]);

  const receivedPicksAll = [];
  const receivedPlayers = [];

  // 2. If Trade Down: transfer partner's later slot in THIS draft to user
  if (offer.receiveSlotPick) {
    const laterSlot = dr.slots.find((s) => s.pick === offer.receiveSlotPick);
    if (laterSlot) {
      laterSlot.ownerTeamId = myTeam.id;
      laterSlot.ownerTeamName = `${myTeam.city} ${myTeam.name}`;
      laterSlot.viaTrade = myTeam.id !== laterSlot.origTeamId;
      const laterPk = (partner.picks || []).find((pk) => pk.year === dr.year && pk.round === laterSlot.round && pk.origTeamId === laterSlot.origTeamId);
      if (laterPk) {
        partner.picks = partner.picks.filter((pk) => pk.id !== laterPk.id);
        myTeam.picks.push(laterPk);
        receivedPicksAll.push(laterPk);
      }
    }
  }

  // 3. Transfer future picks from partner to user
  (offer.receiveFuturePicks || []).forEach((pk) => {
    partner.picks = (partner.picks || []).filter((x) => x.id !== pk.id);
    myTeam.picks.push(pk);
    receivedPicksAll.push(pk);
  });

  // 4. Transfer player if Win-Now Vet trade
  if (offer.receivePlayer) {
    const plr = partner.roster.find((p) => p.id === offer.receivePlayer.id);
    if (plr) {
      partner.roster = partner.roster.filter((p) => p.id !== plr.id);
      myTeam.roster.push(plr);
      myTeam.roster.sort((a, b) => b.ovr - a.ovr);
      receivedPlayers.push(plr);
    }
  }

  const sortPicks = (a, b) => (a.year - b.year) || (a.round - b.round);
  myTeam.picks.sort(sortPicks);
  partner.picks.sort(sortPicks);

  // Update cached owned pick numbers
  dr.userPicksOwned = dr.slots.filter((s) => s.ownerTeamId === myTeam.id).map((s) => s.pick);
  dr.lastTradedNote = `Traded Pick #${slot.pick} to ${partner.id} for ${offer.summary}`;

  // Record in league Transactions ledger
  if (receivedPlayers.length > 0) {
    recordTradeTransactions(state, myTeam, partner, [], [sentPickObj], receivedPlayers, receivedPicksAll, 'Draft Night');
  } else {
    recordTransaction(state, {
      type: 'TRADE',
      phaseTag: 'Draft Night',
      playerId: `pick_${dr.year}_${slot.pick}`,
      playerName: `Pick #${slot.pick} (${dr.year} R${slot.round})`,
      pos: 'PK',
      ovr: slot.round === 1 ? Math.max(72, 84 - Math.floor(slot.pick / 3)) : 70,
      pot: slot.round === 1 ? 85 : 76,
      age: 19,
      fromTeamId: myTeam.id,
      toTeamId: partner.id,
      changedTeam: false,
      summary: `Traded Pick #${slot.pick} to ${partner.id} for ${offer.summary}`,
      returnSummary: offer.summary,
      teamsInvolved: [myTeam.id, partner.id]
    });
  }

  deduplicateLeagueRosters(state);

  const msg = `Draft Night Trade! Sent Pick #${slot.pick} to ${partner.id} for ${offer.summary}.`;
  if (hooks.toast) hooks.toast(msg);
  if (hooks.addNews) hooks.addNews(msg);
  return { ok: true, message: msg };
}
