/**
 * LEGACY 99 v4.9 — League-Wide NBA Free Agency, AI Blockbuster Trades & Transactions Hub Engine
 *
 * Features:
 *  - Realistic multi-year AI contracts (`yearsLeft`) across all 30 franchises
 *  - Offseason Free Agency Pool fed by expiring AI contracts & star Bird-Rights re-signings
 *  - Smart AI Offseason Engine: Cap Space / Contender / Team Needs FA signings + 3-6 offseason trades
 *  - Mid-season Trade Deadline AI trade activity (Game 52)
 *  - Interactive Front Office "Sign Free Agents" pitching system respecting Cap Space / MLE / Vet Min
 *    with acceptance probability driven by Offer Salary, Contender Status, and Team Chemistry
 *  - Unified Transactions Ledger powering "Top 10 Moves" (highest-OVR movers who changed teams)
 *    and "My Team Moves" (complete franchise ledger) with strict zero-duplicate roster integrity
 */

import {
  SALARY_CAP,
  LUXURY_TAX,
  SECOND_APRON,
  MLE_FULL,
  MLE_TAX,
  VET_MIN,
  estimateSalary,
  makeBenchPlayer
} from '../data/nbaRosters.js';
import { fmt } from '../data/badges.js';
import { getPlayerOVR, getMyTeam, getTeamOVR, getTeamPayroll, hasInfluence } from './simEngine.js';
import { getPlayerTradeValue, getPickTradeValue, formatPickLabel } from './tradeEngine.js';
import { getChemistryProfile, adjustChemistry } from './chemistryRivalry.js';

export const TRADE_DEADLINE_DAY = 52;
const MAX_TRANSACTION_LOG = 360;

/**
 * Deterministically assigns realistic NBA contract years remaining (1-4 yrs) for AI players
 * so ~25-32% of the league (including genuine stars) reaches Free Agency every offseason.
 */
export function assignInitialContractYears(p, seedIdx = 0) {
  let hash = seedIdx * 17;
  const key = String(p.name || p.id || 'player');
  for (let i = 0; i < key.length; i++) {
    hash = ((hash * 31) + key.charCodeAt(i)) | 0;
  }
  const bucket = Math.abs(hash) % 100;
  const age = p.age || 25;
  const ovr = p.ovr || 75;

  if (age <= 20) return bucket < 25 ? 3 : 4; // Rookie deals
  if (age <= 22) return bucket < 22 ? 1 : (bucket < 62 ? 2 : 3);
  if (ovr >= 88) {
    // Franchise stars: staggered 1-4yr deals (~24% expiring in Year 1 for marquee FA drama)
    if (bucket < 24) return 1;
    if (bucket < 52) return 2;
    if (bucket < 80) return 3;
    return 4;
  }
  if (ovr >= 80) {
    if (bucket < 30) return 1;
    if (bucket < 62) return 2;
    if (bucket < 88) return 3;
    return 4;
  }
  if (age >= 33) {
    return bucket < 58 ? 1 : 2;
  }
  if (bucket < 38) return 1;
  if (bucket < 76) return 2;
  return 3;
}

/**
 * Safely initializes / migrates all v4.9 Free Agency & Transaction fields on new or legacy saves.
 */
export function ensureTransactionsAndFAState(state) {
  if (!state) return;
  if (!Array.isArray(state.transactions)) state.transactions = [];
  if (!Array.isArray(state.freeAgencyPool)) state.freeAgencyPool = [];
  if (typeof state.deadlineDone !== 'boolean') state.deadlineDone = (state.gameDay || 0) >= TRADE_DEADLINE_DAY;
  if (typeof state.mleUsedThisSeason !== 'boolean') state.mleUsedThisSeason = false;
  if (!('lastTransactionsYear' in state)) {
    state.lastTransactionsYear = state.transactions[0]?.seasonYear || state.seasonYear || 2027;
  }

  if (Array.isArray(state.league)) {
    state.league.forEach((team) => {
      if (!Array.isArray(team.roster)) return;
      team.roster.forEach((p, idx) => {
        if (typeof p.yearsLeft !== 'number' || !Number.isFinite(p.yearsLeft) || p.yearsLeft < 1) {
          p.yearsLeft = assignInitialContractYears(p, idx);
        }
      });
    });
  }
}

/**
 * Strict Zero-Duplicate Integrity Guard:
 * Ensures no player ID or player name appears twice across all 30 NBA rosters + Free Agency Pool.
 */
export function deduplicateLeagueRosters(state) {
  if (!state || !Array.isArray(state.league)) return { removed: 0 };
  const seenIds = new Set();
  const seenNames = new Set();
  if (state.player?.name) seenNames.add(state.player.name.toLowerCase());

  let removed = 0;
  // Pass 1: Keep active rostered players (user's team prioritized first)
  const orderedTeams = [...state.league].sort((a, b) =>
    (a.id === state.player?.teamId ? -1 : (b.id === state.player?.teamId ? 1 : 0))
  );

  for (const team of orderedTeams) {
    if (!Array.isArray(team.roster)) continue;
    const clean = [];
    for (const p of team.roster) {
      if (!p || !p.id) { removed++; continue; }
      const normName = String(p.name || '').toLowerCase();
      if (seenIds.has(p.id) || (normName && seenNames.has(normName))) {
        removed++;
        continue;
      }
      seenIds.add(p.id);
      if (normName) seenNames.add(normName);
      clean.push(p);
    }
    team.roster = clean;
  }

  // Pass 2: Clean Free Agency Pool against all rostered players + itself
  if (Array.isArray(state.freeAgencyPool)) {
    const cleanPool = [];
    for (const fa of state.freeAgencyPool) {
      if (!fa || !fa.id) { removed++; continue; }
      const normName = String(fa.name || '').toLowerCase();
      if (seenIds.has(fa.id) || (normName && seenNames.has(normName))) {
        removed++;
        continue;
      }
      seenIds.add(fa.id);
      if (normName) seenNames.add(normName);
      cleanPool.push(fa);
    }
    state.freeAgencyPool = cleanPool;
  }

  return { removed };
}

/**
 * Removes a player cleanly from all 30 teams and the Free Agency pool before transferring.
 */
function purgePlayerEverywhere(state, playerId, playerName = null) {
  const norm = playerName ? String(playerName).toLowerCase() : null;
  state.league.forEach((t) => {
    t.roster = (t.roster || []).filter((p) => p.id !== playerId && (!norm || String(p.name || '').toLowerCase() !== norm));
  });
  if (Array.isArray(state.freeAgencyPool)) {
    state.freeAgencyPool = state.freeAgencyPool.filter((p) => p.id !== playerId && (!norm || String(p.name || '').toLowerCase() !== norm));
  }
}

/**
 * Appends a structured transaction entry to state.transactions.
 */
export function recordTransaction(state, entry) {
  ensureTransactionsAndFAState(state);
  const fromTeamId = entry.fromTeamId || null;
  const toTeamId = entry.toTeamId || null;
  const teamsInvolved = Array.from(new Set([fromTeamId, toTeamId, ...(entry.teamsInvolved || [])].filter(Boolean)));
  const tx = {
    id: `tx_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    seasonNum: entry.seasonNum ?? state.seasonNum ?? 1,
    seasonYear: entry.seasonYear ?? state.seasonYear ?? 2027,
    phaseTag: entry.phaseTag || (state.phase === 'offseason' ? 'Offseason' : 'Regular'),
    type: entry.type || 'FREE AGENCY', // TRADE | FREE AGENCY | RE-SIGN | DRAFT
    playerId: entry.playerId || 'UNKNOWN',
    playerName: entry.playerName || 'Player',
    pos: entry.pos || 'SG',
    ovr: entry.ovr || 75,
    pot: entry.pot || entry.ovr || 75,
    age: entry.age || 25,
    fromTeamId,
    toTeamId,
    changedTeam: entry.changedTeam !== undefined ? !!entry.changedTeam : (!!toTeamId && fromTeamId !== toTeamId),
    summary: entry.summary || '',
    returnSummary: entry.returnSummary || '',
    teamsInvolved,
    isUser: !!entry.isUser,
    timestamp: Date.now()
  };

  state.transactions.unshift(tx);
  if (state.transactions.length > MAX_TRANSACTION_LOG) {
    state.transactions.length = MAX_TRANSACTION_LOG;
  }
  state.lastTransactionsYear = tx.seasonYear;
  return tx;
}

/**
 * Logs every player movement from a completed two-team trade (User or AI).
 */
export function recordTradeTransactions(state, teamA, teamB, playersFromA, picksFromA, playersFromB, picksFromB, phaseTag = 'Regular') {
  const pkgForB = [
    ...playersFromB.map((p) => `${p.name} (${p.ovr})`),
    ...picksFromB.map((pk) => formatPickLabel(pk))
  ].join(' + ') || 'Future Considerations';

  const pkgForA = [
    ...playersFromA.map((p) => `${p.name} (${p.ovr})`),
    ...picksFromA.map((pk) => formatPickLabel(pk))
  ].join(' + ') || 'Future Considerations';

  playersFromA.forEach((p) => {
    recordTransaction(state, {
      type: 'TRADE',
      phaseTag,
      playerId: p.id,
      playerName: p.name,
      pos: p.pos,
      ovr: p.ovr,
      pot: p.pot,
      age: p.age,
      fromTeamId: teamA.id,
      toTeamId: teamB.id,
      changedTeam: true,
      summary: `Traded to ${teamB.id} for ${pkgForB}`,
      returnSummary: pkgForB,
      teamsInvolved: [teamA.id, teamB.id]
    });
  });

  playersFromB.forEach((p) => {
    recordTransaction(state, {
      type: 'TRADE',
      phaseTag,
      playerId: p.id,
      playerName: p.name,
      pos: p.pos,
      ovr: p.ovr,
      pot: p.pot,
      age: p.age,
      fromTeamId: teamB.id,
      toTeamId: teamA.id,
      changedTeam: true,
      summary: `Traded to ${teamA.id} for ${pkgForA}`,
      returnSummary: pkgForA,
      teamsInvolved: [teamA.id, teamB.id]
    });
  });
}

/**
 * Returns the Top 10 highest-OVR players who changed teams via TRADE or FREE AGENCY
 * in the target season/offseason (defaulting to the most recent cycle with league moves).
 */
export function getTop10Moves(state, targetYear = null) {
  ensureTransactionsAndFAState(state);
  const movers = state.transactions.filter(
    (tx) => (tx.type === 'TRADE' || tx.type === 'FREE AGENCY') && tx.changedTeam && tx.toTeamId
  );
  if (movers.length === 0) return { year: state.seasonYear, moves: [] };

  const activeYear = targetYear || movers[0].seasonYear;
  const inYear = movers.filter((tx) => tx.seasonYear === activeYear);

  // Deduplicate by playerId (keep highest-OVR / most recent move for that player in the cycle)
  const bestByPlayer = new Map();
  for (const tx of inYear) {
    const key = tx.playerId || tx.playerName;
    const prev = bestByPlayer.get(key);
    if (!prev || tx.ovr > prev.ovr) {
      bestByPlayer.set(key, tx);
    }
  }

  const sorted = Array.from(bestByPlayer.values())
    .sort((a, b) => (b.ovr - a.ovr) || (b.pot - a.pot) || (b.timestamp - a.timestamp))
    .slice(0, 10);

  return { year: activeYear, moves: sorted };
}

function isOffseasonTransaction(tx) {
  return !!tx && (tx.phaseTag === 'Offseason' || tx.phaseTag === 'Draft Night');
}

/**
 * Resolves the active offseason year to display for My Team Moves:
 * - During an active offseason, strictly returns state.seasonYear (never leaks prior years).
 * - During the regular season/playoffs, returns the most recent completed offseason year.
 */
export function getCurrentOffseasonMovesYear(state) {
  ensureTransactionsAndFAState(state);
  if (state.phase === 'offseason') return state.seasonYear;
  const latestOffseason = state.transactions.find(isOffseasonTransaction);
  return latestOffseason ? latestOffseason.seasonYear : state.seasonYear;
}

/**
 * Returns moves involving the user's current franchise strictly for the current offseason
 * (Draft Night picks/trades, Free Agency signings, re-signings, and offseason trades/departures).
 */
export function getMyTeamMoves(state, teamId = null, limit = 40, targetYear = null) {
  ensureTransactionsAndFAState(state);
  const tid = teamId || state.player?.teamId;
  if (!tid) return [];
  const activeYear = targetYear ?? getCurrentOffseasonMovesYear(state);
  return state.transactions
    .filter((tx) =>
      isOffseasonTransaction(tx) &&
      tx.seasonYear === activeYear &&
      (
        (Array.isArray(tx.teamsInvolved) && tx.teamsInvolved.includes(tid)) ||
        tx.fromTeamId === tid ||
        tx.toTeamId === tid
      )
    )
    .slice(0, limit);
}

// ================================================================
// TEAM STATUS, NEEDS & SALARY CAP / MLE EVALUATION
// ================================================================

export function getTeamStatusProfile(state, team) {
  const ovr = getTeamOVR(state, team);
  const gp = (team.w || 0) + (team.l || 0);
  const winPct = gp >= 8 ? (team.w / gp) : (ovr >= 85 ? 0.62 : (ovr <= 79 ? 0.36 : 0.50));
  const payroll = getTeamPayroll(state, team);
  const capSpace = Math.max(0, SALARY_CAP - payroll);

  let tier = 'Playoff Team';
  let tierTone = 'blue';
  let isContender = false;
  let isRebuilding = false;

  if ((ovr >= 86 && winPct >= 0.50) || winPct >= 0.59) {
    tier = 'Contender';
    tierTone = 'lime';
    isContender = true;
  } else if ((ovr >= 82 && winPct >= 0.42) || winPct >= 0.48) {
    tier = 'Playoff Team';
    tierTone = 'blue';
  } else if (winPct < 0.36 || (ovr <= 79 && winPct < 0.42)) {
    tier = 'Rebuild';
    tierTone = 'accent';
    isRebuilding = true;
  } else {
    tier = 'Rising Core';
    tierTone = 'gold';
  }

  // Identify positional needs (best player OVR at each position)
  const posBest = { PG: 0, SG: 0, SF: 0, PF: 0, C: 0 };
  (team.roster || []).forEach((p) => {
    if (p.ovr > (posBest[p.pos] || 0)) posBest[p.pos] = p.ovr;
  });
  if (team.id === state.player?.teamId) {
    const uOvr = getPlayerOVR(state);
    if (uOvr > (posBest[state.player.pos] || 0)) posBest[state.player.pos] = uOvr;
  }

  const weakPositions = Object.entries(posBest)
    .filter(([, best]) => best < 80)
    .sort((a, b) => a[1] - b[1])
    .map(([pos]) => pos);

  return {
    ovr: Math.round(ovr),
    winPct,
    payroll,
    capSpace,
    tier,
    tierTone,
    isContender,
    isRebuilding,
    posBest,
    weakPositions
  };
}

/**
 * Returns user team's real NBA CBA signing capabilities (Cap Space, Non-Tax MLE, Tax MLE, Vet Min).
 */
export function getTeamSigningContext(state, team = null) {
  ensureTransactionsAndFAState(state);
  const mt = team || getMyTeam(state);
  const payroll = getTeamPayroll(state, mt);
  const capSpace = Math.max(0, SALARY_CAP - payroll);
  const underApronRoom = Math.max(0, SECOND_APRON - payroll);
  const rosterSize = (mt.roster || []).length + (mt.id === state.player?.teamId ? 1 : 0);
  const openSpots = Math.max(0, 15 - rosterSize);
  const mleAvailable = !state.mleUsedThisSeason && payroll < SECOND_APRON;

  let mleAmount = 0;
  let mleLabel = 'MLE Unavailable (2nd Apron)';
  if (mleAvailable) {
    if (payroll < LUXURY_TAX - 2000000) {
      mleAmount = MLE_FULL;
      mleLabel = `Non-Tax MLE ($${fmt(MLE_FULL)})`;
    } else {
      mleAmount = MLE_TAX;
      mleLabel = `Taxpayer MLE ($${fmt(MLE_TAX)})`;
    }
  }

  // Maximum legal annual offer this team can make right now
  const maxLegalOffer = Math.max(
    VET_MIN,
    capSpace >= VET_MIN ? Math.min(54000000, capSpace) : 0,
    mleAvailable ? Math.min(mleAmount, underApronRoom) : 0
  );

  return {
    team: mt,
    payroll,
    capSpace,
    underApronRoom,
    rosterSize,
    openSpots,
    mleAvailable,
    mleAmount,
    mleLabel,
    maxLegalOffer
  };
}

// ================================================================
// SMART AI BLOCKBUSTER TRADES (OFFSEASON + TRADE DEADLINE)
// ================================================================

export function executeAITrades(state, targetCount = 4, phaseTag = 'Offseason', hooks = {}) {
  ensureTransactionsAndFAState(state);
  const myTeamId = state.player?.teamId;
  const aiTeams = state.league.filter((t) => t.id !== myTeamId && (t.roster || []).length >= 11);
  if (aiTeams.length < 4) return [];

  const tradedTeamIds = new Set();
  const completedTrades = [];

  // Score teams into Buyers (contenders/playoff teams) vs Sellers (rebuilders/over-apron clubs)
  const profiled = aiTeams.map((t) => ({ team: t, prof: getTeamStatusProfile(state, t) }));
  const buyers = profiled
    .filter((x) => x.prof.isContender || x.prof.tier === 'Playoff Team')
    .sort(() => Math.random() - 0.5);
  const sellers = profiled
    .filter((x) => x.prof.isRebuilding || x.prof.payroll > LUXURY_TAX || x.prof.tier === 'Rising Core')
    .sort(() => Math.random() - 0.5);

  const pairs = [];
  for (let i = 0; i < Math.min(buyers.length, sellers.length); i++) {
    if (buyers[i].team.id !== sellers[i].team.id) {
      pairs.push([buyers[i].team, sellers[i].team]);
    }
  }
  // Extra randomized pairs so we reliably hit 3-6 offseason / 2-4 deadline trades
  const shuffled = [...aiTeams].sort(() => Math.random() - 0.5);
  for (let i = 0; i + 1 < shuffled.length; i += 2) {
    pairs.push([shuffled[i], shuffled[i + 1]]);
  }

  for (const [teamA, teamB] of pairs) {
    if (completedTrades.length >= targetCount) break;
    if (tradedTeamIds.has(teamA.id) || tradedTeamIds.has(teamB.id)) continue;
    if (teamA.roster.length < 11 || teamB.roster.length < 11) continue;

    // Pick a marquee trade chip from Team B (seller/partner: 79-92 OVR, never gutting a 19-20yo generational face)
    const profB = getTeamStatusProfile(state, teamB);
    const candidatesB = teamB.roster.filter((p) =>
      p.ovr >= 78 && p.ovr <= 92 && !(p.age <= 21 && p.pot >= 92) &&
      (profB.isRebuilding ? p.age >= 24 : p.ovr >= 79)
    );
    if (candidatesB.length === 0) continue;

    // Weight toward exciting 81+ OVR movers so Top 10 Moves feels truly NBA-authentic
    candidatesB.sort((a, b) => (b.ovr + Math.random() * 8) - (a.ovr + Math.random() * 8));
    const headliner = candidatesB[0];
    const headVal = getPlayerTradeValue(headliner);

    // Find a salary-matching player from Team A (within 125% + $6M CBA band)
    const payA = getTeamPayroll(state, teamA);
    const payB = getTeamPayroll(state, teamB);

    const matchingA = teamA.roster
      .filter((p) => {
        if (p.id === headliner.id) return false;
        // Don't swap away Team A's #1 superstar for a lesser player
        if (p.ovr >= headliner.ovr + 4 && p.ovr >= 88) return false;
        const postPayA = payA - p.salary + headliner.salary;
        const postPayB = payB - headliner.salary + p.salary;
        if (postPayA > SECOND_APRON + 3000000 || postPayB > SECOND_APRON + 3000000) return false;
        const salDiff = Math.abs(p.salary - headliner.salary);
        const capCanAbsorb = (payA - p.salary + headliner.salary <= SALARY_CAP) || (payB - headliner.salary + p.salary <= SALARY_CAP);
        return capCanAbsorb || salDiff <= Math.max(6000000, Math.min(p.salary, headliner.salary) * 0.28 + 3000000);
      })
      .sort((a, b) => Math.abs(getPlayerTradeValue(a) - headVal) - Math.abs(getPlayerTradeValue(b) - headVal));

    if (matchingA.length === 0) continue;
    const counter = matchingA[0];
    const counterVal = getPlayerTradeValue(counter);

    // Balance any value gap using owned draft picks (1st or 2nd rounder)
    const picksFromA = [];
    const picksFromB = [];
    const valGap = headVal - counterVal;

    if (valGap > 24 && (teamA.picks || []).length > 0) {
      const sortedPicksA = [...teamA.picks].sort((a, b) =>
        Math.abs(getPickTradeValue(state, a) - valGap) - Math.abs(getPickTradeValue(state, b) - valGap)
      );
      picksFromA.push(sortedPicksA[0]);
      if (valGap - getPickTradeValue(state, sortedPicksA[0]) > 45 && sortedPicksA[1]) {
        picksFromA.push(sortedPicksA[1]);
      }
    } else if (valGap < -24 && (teamB.picks || []).length > 0) {
      const need = Math.abs(valGap);
      const sortedPicksB = [...teamB.picks].sort((a, b) =>
        Math.abs(getPickTradeValue(state, a) - need) - Math.abs(getPickTradeValue(state, b) - need)
      );
      picksFromB.push(sortedPicksB[0]);
    }

    const totalAOut = counterVal + picksFromA.reduce((s, pk) => s + getPickTradeValue(state, pk), 0);
    const totalBOut = headVal + picksFromB.reduce((s, pk) => s + getPickTradeValue(state, pk), 0);
    // Only execute fair, realistic NBA trades (within 30% value band)
    if (Math.abs(totalAOut - totalBOut) > Math.max(48, Math.max(totalAOut, totalBOut) * 0.30)) continue;

    // Execute swap cleanly with zero duplicates
    purgePlayerEverywhere(state, headliner.id, headliner.name);
    purgePlayerEverywhere(state, counter.id, counter.name);
    teamA.roster.push(headliner);
    teamB.roster.push(counter);
    teamA.roster.sort((a, b) => b.ovr - a.ovr);
    teamB.roster.sort((a, b) => b.ovr - a.ovr);

    const pkSetA = new Set(picksFromA.map((pk) => pk.id));
    const pkSetB = new Set(picksFromB.map((pk) => pk.id));
    teamA.picks = (teamA.picks || []).filter((pk) => !pkSetA.has(pk.id)).concat(picksFromB);
    teamB.picks = (teamB.picks || []).filter((pk) => !pkSetB.has(pk.id)).concat(picksFromA);
    const sortPicks = (a, b) => (a.year - b.year) || (a.round - b.round);
    teamA.picks.sort(sortPicks);
    teamB.picks.sort(sortPicks);

    recordTradeTransactions(state, teamA, teamB, [counter], picksFromA, [headliner], picksFromB, phaseTag);
    tradedTeamIds.add(teamA.id);
    tradedTeamIds.add(teamB.id);
    completedTrades.push({ teamA: teamA.id, teamB: teamB.id, headliner: headliner.name, ovr: headliner.ovr });

    if (hooks.addNews && (headliner.ovr >= 82 || counter.ovr >= 82)) {
      const pTxt = picksFromA.length ? ` + ${picksFromA.map((pk) => formatPickLabel(pk)).join(', ')}` : '';
      hooks.addNews(`${phaseTag} Blockbuster: ${teamA.id} acquired ${headliner.name} (${headliner.ovr}) from ${teamB.id} for ${counter.name} (${counter.ovr})${pTxt}.`);
    }
  }

  deduplicateLeagueRosters(state);
  return completedTrades;
}

/**
 * Fires mid-season NBA Trade Deadline AI activity around Game 52 (2-4 league trades).
 */
export function runTradeDeadlineActivity(state, hooks = {}) {
  ensureTransactionsAndFAState(state);
  if (state.deadlineDone) return [];
  state.deadlineDone = true;

  const count = 2 + Math.floor(Math.random() * 3); // 2-4 deadline trades
  const trades = executeAITrades(state, count, 'Deadline', hooks);
  if (trades.length > 0 && hooks.toast) {
    const top = [...trades].sort((a, b) => b.ovr - a.ovr)[0];
    hooks.toast(`NBA Trade Deadline: ${trades.length} deals struck (Headlined by ${top.headliner} → ${top.teamA})`);
  }
  return trades;
}

// ================================================================
// LEAGUE-WIDE OFFSEASON FREE AGENCY POOL & AI SIGNING WAVES
// ================================================================

function computeFairFAMarketAsk(p) {
  const base = estimateSalary(p.ovr, Math.max(23, p.age || 25));
  const years = p.age >= 34 ? (p.ovr >= 82 ? 2 : 1) : (p.ovr >= 85 ? 4 : (p.ovr >= 78 ? 3 : 2));
  return { askAnnual: base, askYears: years };
}

function runAIFreeAgencySigningPass(state, maxSigningsRatio = 0.55, hooks = {}) {
  const pool = [...(state.freeAgencyPool || [])].sort((a, b) => b.ovr - a.ovr);
  if (pool.length === 0) return 0;

  const myTeamId = state.player?.teamId;
  const limit = maxSigningsRatio >= 1.0 ? pool.length : Math.max(12, Math.floor(pool.length * maxSigningsRatio));
  let signedCount = 0;

  // Leave a vibrant selection of top FAs (every 3rd star) during Wave 1 so user GM has elite targets to pitch!
  const skipForUserWave = new Set();
  if (maxSigningsRatio < 1.0) {
    pool.forEach((fa, idx) => {
      if (idx < 18 && idx % 2 === 1) skipForUserWave.add(fa.id);
    });
  }

  for (const fa of pool) {
    if (signedCount >= limit) break;
    if (skipForUserWave.has(fa.id)) continue;

    const { askAnnual, askYears } = computeFairFAMarketAsk(fa);
    const isWave2 = maxSigningsRatio >= 1.0;
    const eligibleTeams = state.league
      .filter((t) => {
        if (t.id === myTeamId && !isWave2 && hasInfluence(state)) return false;
        const maxRoster = t.id === myTeamId ? 13 : 14;
        if ((t.roster || []).length >= maxRoster) return false;
        const pay = getTeamPayroll(state, t);
        // 1. Pure Cap Space signing
        if (pay + askAnnual <= SALARY_CAP + 4000000) return true;
        // 2. Non-Tax / Tax MLE signing
        if (pay + Math.min(askAnnual, MLE_FULL) <= SECOND_APRON - 1500000 && askAnnual <= MLE_FULL + 4500000) return true;
        // 3. Sign-and-Trade / Cap-Clearing deal for marquee 82+ OVR Free Agents (teams below Luxury Tax & staying under 2nd Apron)
        if (fa.ovr >= 82 && pay < LUXURY_TAX && pay + askAnnual * 0.85 <= SECOND_APRON - 2500000) return true;
        // 4. Wave 2 market clearing so 79+ rotation players sign rather than sitting idle
        if (isWave2 && fa.ovr >= 78 && pay + Math.min(askAnnual, MLE_FULL) <= SECOND_APRON - 1000000) return true;
        // 5. Vet Min signing
        if (askAnnual <= 6500000 && pay + VET_MIN <= SECOND_APRON + 2000000) return true;
        return false;
      })
      .map((t) => {
        const prof = getTeamStatusProfile(state, t);
        const canCap = prof.capSpace >= askAnnual * 0.85;
        const canSnT = !canCap && fa.ovr >= 82 && prof.payroll < LUXURY_TAX && prof.payroll + askAnnual * 0.85 <= SECOND_APRON - 2500000;
        const canFullMle = !canCap && !canSnT && prof.payroll < LUXURY_TAX;
        const needsPos = prof.weakPositions.includes(fa.pos) ? 16 : 0;
        const contenderPull = fa.ovr >= 82 ? (prof.isContender ? 20 : (prof.tier === 'Playoff Team' ? 10 : -4)) : (prof.isRebuilding && fa.age <= 25 ? 14 : 4);
        const moneyBonus = canCap ? 46 : (canSnT ? 34 : (canFullMle ? 8 : (fa.ovr >= 82 ? -22 : 0)));
        const diffTeamBonus = t.id !== fa.prevTeamId ? 10 : -4; // Encourage organic team movement
        const rosterNeed = Math.max(0, 12 - t.roster.length) * 8;
        return {
          team: t,
          prof,
          score: needsPos + contenderPull + moneyBonus + diffTeamBonus + rosterNeed + Math.random() * 14
        };
      })
      .sort((a, b) => b.score - a.score);

    if (eligibleTeams.length === 0) continue;
    const winner = eligibleTeams[0];
    const dest = winner.team;

    const usedCapSpace = winner.prof.capSpace >= askAnnual * 0.85;
    const usedSignAndTrade = !usedCapSpace && fa.ovr >= 82 && winner.prof.payroll < LUXURY_TAX && winner.prof.payroll + askAnnual * 0.85 <= SECOND_APRON - 2500000;
    const signedAnnual = usedCapSpace
      ? Math.round((askAnnual * (0.94 + Math.random() * 0.14)) / 100000) * 100000
      : (usedSignAndTrade
        ? Math.round((Math.min(askAnnual, SECOND_APRON - winner.prof.payroll - 3000000) * 0.96) / 100000) * 100000
        : (askAnnual <= MLE_FULL + 4500000 && winner.prof.payroll < LUXURY_TAX
          ? Math.min(askAnnual, MLE_FULL)
          : Math.min(askAnnual, Math.max(VET_MIN, MLE_TAX))));
    const excLabel = usedCapSpace
      ? 'Cap Space'
      : (usedSignAndTrade ? 'Sign & Trade' : (signedAnnual > MLE_TAX ? 'MLE' : (signedAnnual > VET_MIN ? 'Tax MLE' : 'Vet Min')));
    const signedYears = (!usedCapSpace && !usedSignAndTrade && fa.ovr >= 82 && signedAnnual <= MLE_TAX)
      ? 1
      : askYears;

    const prevTeamId = fa.prevTeamId || null;
    const signedPlayer = { ...fa };
    delete signedPlayer.prevTeamId;
    delete signedPlayer.askAnnual;
    delete signedPlayer.askYears;
    delete signedPlayer.declinedByUserTeam;
    signedPlayer.salary = Math.max(VET_MIN, signedAnnual);
    signedPlayer.yearsLeft = signedYears;

    purgePlayerEverywhere(state, signedPlayer.id, signedPlayer.name);
    dest.roster.push(signedPlayer);
    dest.roster.sort((a, b) => b.ovr - a.ovr);
    signedCount++;

    const isReSign = prevTeamId === dest.id;
    recordTransaction(state, {
      type: isReSign ? 'RE-SIGN' : 'FREE AGENCY',
      phaseTag: 'Offseason',
      playerId: signedPlayer.id,
      playerName: signedPlayer.name,
      pos: signedPlayer.pos,
      ovr: signedPlayer.ovr,
      pot: signedPlayer.pot,
      age: signedPlayer.age,
      fromTeamId: prevTeamId,
      toTeamId: dest.id,
      changedTeam: !isReSign,
      summary: `${isReSign ? 'Re-signed' : 'Signed'} ${signedYears}yr / $${fmt(signedAnnual)} (${excLabel})`,
      returnSummary: `${signedYears}yr / $${fmt(signedAnnual)}`,
      teamsInvolved: prevTeamId ? [prevTeamId, dest.id] : [dest.id]
    });

    if (hooks.addNews && !isReSign && signedPlayer.ovr >= 83) {
      hooks.addNews(`Free Agency: ${signedPlayer.name} (${signedPlayer.ovr} OVR) signed ${signedYears}yr/$${fmt(signedAnnual)} with ${dest.city} ${dest.name}.`);
    }
  }

  deduplicateLeagueRosters(state);
  return signedCount;
}

/**
 * Opens the real League-Wide Offseason Free Agency & Trade Market (Wave 1):
 *  1. Decrements AI `yearsLeft` across all 30 rosters
 *  2. Key stars may re-sign via Bird Rights; remaining expiring AI players enter `state.freeAgencyPool`
 *  3. Fires 3-6 realistic AI offseason blockbuster trades
 *  4. Executes AI Free Agency Signing Wave 1 (leaving rich Free Agents for the User Front Office!)
 */
export function openOffseasonFreeAgency(state, hooks = {}) {
  ensureTransactionsAndFAState(state);
  if (state.offseason?.faOpened) return;

  state.mleUsedThisSeason = false;
  state.freeAgencyPool = [];

  // 1. Tick AI contract years & move expiring AI players to Free Agency (or Bird-Rights Re-Sign)
  state.league.forEach((team) => {
    const nonExpiring = [];
    const expiring = [];
    const prof = getTeamStatusProfile(state, team);

    for (const p of (team.roster || [])) {
      if (p.justDrafted) {
        nonExpiring.push(p);
        continue;
      }
      p.yearsLeft = Math.max(0, (p.yearsLeft || 1) - 1);
      if (p.yearsLeft > 0) nonExpiring.push(p);
      else expiring.push(p);
    }

    const staying = [...nonExpiring];
    // Evaluate expiring players; stars genuinely test Free Agency (~45-60% hit the market)
    for (let i = 0; i < expiring.length; i++) {
      const p = expiring[i];
      const remainingAfter = expiring.length - 1 - i;

      // Expiring player: decide if original team retains via Bird Rights
      const isMyTeamWithGM = team.id === state.player?.teamId && hasInfluence(state);
      const underApron = prof.payroll <= SECOND_APRON + 6000000;
      let resignChance = 0.20;
      if (p.ovr >= 90) resignChance = underApron ? 0.52 : 0.30;
      else if (p.ovr >= 85) resignChance = underApron ? 0.42 : 0.22;
      else if (p.ovr >= 80) resignChance = underApron ? 0.34 : 0.18;
      else if (p.age <= 23 && p.pot >= 84) resignChance = 0.58;
      else if (p.ovr >= 77) resignChance = 0.24;
      // Give user GM teams a slightly wider look at open market if their mid-tier vet expires
      if (isMyTeamWithGM && p.ovr < 86) resignChance *= 0.65;

      // Only force a retention floor on the tail of expiring players if the team would drop below 7 players
      const mustKeepFloor = (staying.length + remainingAfter) < 7;
      if (mustKeepFloor || Math.random() < resignChance) {
        const { askAnnual, askYears } = computeFairFAMarketAsk(p);
        p.salary = askAnnual;
        p.yearsLeft = askYears;
        staying.push(p);

        if (p.ovr >= 80 || team.id === state.player?.teamId) {
          recordTransaction(state, {
            type: 'RE-SIGN',
            phaseTag: 'Offseason',
            playerId: p.id,
            playerName: p.name,
            pos: p.pos,
            ovr: p.ovr,
            pot: p.pot,
            age: p.age,
            fromTeamId: team.id,
            toTeamId: team.id,
            changedTeam: false,
            summary: `Re-signed ${askYears}yr / $${fmt(askAnnual)} (Bird Rights)`,
            returnSummary: `${askYears}yr / $${fmt(askAnnual)}`,
            teamsInvolved: [team.id]
          });
        }
      } else {
        const { askAnnual, askYears } = computeFairFAMarketAsk(p);
        state.freeAgencyPool.push({
          ...p,
          prevTeamId: team.id,
          askAnnual,
          askYears,
          declinedByUserTeam: false
        });
      }
    }
    team.roster = staying.sort((a, b) => b.ovr - a.ovr);
  });

  state.freeAgencyPool.sort((a, b) => b.ovr - a.ovr);
  deduplicateLeagueRosters(state);

  // 2. Execute 3-6 realistic AI offseason trades
  const tradeTarget = 4 + Math.floor(Math.random() * 3); // 4-6 offseason trades
  executeAITrades(state, tradeTarget, 'Offseason', hooks);

  // 3. Execute AI Free Agency Signing Wave 1 (leaves top & rotation FAs open for user GM!)
  runAIFreeAgencySigningPass(state, 0.52, hooks);

  // Sort remaining pool by OVR so the user sees the biggest names first
  state.freeAgencyPool.sort((a, b) => b.ovr - a.ovr);
  if (state.offseason) {
    state.offseason.faOpened = true;
    state.offseason.faFinalized = false;
  }
}

/**
 * Completes AI Free Agency Wave 2 so unsigned stars land on rosters before tip-off,
 * while guaranteeing zero duplicates across all 30 franchises.
 */
export function finalizeOffseasonFreeAgency(state, hooks = {}) {
  ensureTransactionsAndFAState(state);
  if (state.offseason?.faFinalized) return;

  runAIFreeAgencySigningPass(state, 1.0, hooks);

  // Any remaining pool players with low demand stay in a compact in-season Free Agency pool (top 18)
  state.freeAgencyPool = (state.freeAgencyPool || [])
    .sort((a, b) => b.ovr - a.ovr)
    .slice(0, 18);

  deduplicateLeagueRosters(state);
  if (state.offseason) {
    state.offseason.faFinalized = true;
  }
}

// ================================================================
// USER GM FREE AGENT PITCHING & SIGNING (CAP SPACE / MLE / VET MIN)
// ================================================================

export function evaluateFreeAgentOffer(state, faId, offerAnnual, offerYears = 2) {
  ensureTransactionsAndFAState(state);
  if (!hasInfluence(state)) {
    return { ok: false, canOffer: false, reason: 'Unlocks at 85 OVR, All-Star selection, Season 4, or Ownership.' };
  }
  const fa = (state.freeAgencyPool || []).find((x) => x.id === faId);
  if (!fa) {
    return { ok: false, canOffer: false, reason: 'Free agent is no longer available.' };
  }

  const ctx = getTeamSigningContext(state);
  const prof = getTeamStatusProfile(state, ctx.team);
  const chem = getChemistryProfile(state.chemistry);

  const years = Math.max(1, Math.min(4, Math.round(Number(offerYears) || fa.askYears || 2)));
  const ask = fa.askAnnual || estimateSalary(fa.ovr, Math.max(23, fa.age));
  const offer = Math.max(VET_MIN, Math.round((Number(offerAnnual) || ask) / 100000) * 100000);

  if (ctx.openSpots <= 0) {
    return { ok: false, canOffer: false, fa, ctx, reason: 'Roster full (15/15) — clear a spot via trade first.' };
  }

  // Determine exact NBA CBA mechanism allowing this contract
  let mechanism = null;
  let usesMle = false;
  if (offer <= ctx.capSpace) {
    mechanism = 'Cap Space';
  } else if (offer <= VET_MIN) {
    mechanism = 'Vet Minimum';
  } else if (ctx.mleAvailable && offer <= ctx.mleAmount && ctx.payroll + offer <= SECOND_APRON) {
    mechanism = ctx.mleAmount >= MLE_FULL ? 'Non-Tax MLE' : 'Taxpayer MLE';
    usesMle = true;
  } else {
    return {
      ok: true,
      canOffer: false,
      fa,
      ctx,
      ask,
      offer,
      years,
      acceptProb: 0,
      reason: ctx.mleAvailable
        ? `Exceeds Cap Space ($${fmt(ctx.capSpace)}) and ${ctx.mleLabel}.`
        : `Over Salary Cap ($${fmt(ctx.capSpace)} room) & MLE unavailable — offer Vet Min ($${fmt(VET_MIN)}).`
    };
  }

  // Acceptance probability formula: Offer Salary vs Ask + Contender Status + Team Chemistry
  const salaryRatio = offer / Math.max(VET_MIN, ask);
  let prob = 52 + (salaryRatio - 1.0) * 115;

  // Contender pull (stronger for veterans & stars chasing rings)
  const ringChaser = fa.age >= 29 || fa.ovr >= 82;
  if (prof.isContender) prob += ringChaser ? 16 : 9;
  else if (prof.tier === 'Playoff Team') prob += 5;
  else if (prof.isRebuilding) prob -= ringChaser ? 12 : 2;

  // Team Chemistry impact (-14% Toxic up to +12% Brotherhood)
  if (chem.rounded >= 90) prob += 12;
  else if (chem.rounded >= 75) prob += 6;
  else if (chem.rounded < 40) prob -= 14;
  else if (chem.rounded < 60) prob -= 6;

  // Positional fit bonus
  if (prof.weakPositions.includes(fa.pos)) prob += 6;

  // Term match bonus
  if (Math.abs(years - (fa.askYears || 2)) === 0) prob += 4;

  const acceptProb = Math.max(8, Math.min(96, Math.round(prob)));

  return {
    ok: true,
    canOffer: true,
    fa,
    ctx,
    prof,
    chem,
    ask,
    offer,
    years,
    mechanism,
    usesMle,
    acceptProb,
    reason: `${acceptProb}% chance via ${mechanism}`
  };
}

export function pitchFreeAgent(state, faId, offerAnnual, offerYears = 2, hooks = {}) {
  const evalRes = evaluateFreeAgentOffer(state, faId, offerAnnual, offerYears);
  if (!evalRes.canOffer) {
    return { ok: false, accepted: false, message: evalRes.reason };
  }

  const { fa, ctx, offer, years, mechanism, usesMle, acceptProb } = evalRes;
  if (fa.declinedByUserTeam && offer <= (fa.lastUserOffer || 0)) {
    return {
      ok: false,
      accepted: false,
      message: `${fa.name} already declined $${fmt(fa.lastUserOffer)} — increase your pitch to reopen talks.`
    };
  }

  const roll = Math.random() * 100;
  if (roll > acceptProb) {
    fa.declinedByUserTeam = true;
    fa.lastUserOffer = offer;
    return {
      ok: true,
      accepted: false,
      message: `${fa.name} declined your ${years}yr/$${fmt(offer)} pitch (${acceptProb}% odds). Raise the offer or target another FA.`
    };
  }

  // Accepted! Sign cleanly with zero duplicates
  const myTeam = ctx.team;
  const prevTeamId = fa.prevTeamId || null;
  const signedPlayer = { ...fa };
  delete signedPlayer.prevTeamId;
  delete signedPlayer.askAnnual;
  delete signedPlayer.askYears;
  delete signedPlayer.declinedByUserTeam;
  delete signedPlayer.lastUserOffer;
  signedPlayer.salary = offer;
  signedPlayer.yearsLeft = years;

  purgePlayerEverywhere(state, signedPlayer.id, signedPlayer.name);
  myTeam.roster.push(signedPlayer);
  myTeam.roster.sort((a, b) => b.ovr - a.ovr);

  if (usesMle) state.mleUsedThisSeason = true;

  // Big free-agent additions lift locker room buzz (+1.5 to +3.0 Chemistry)
  if (signedPlayer.ovr >= 80) {
    adjustChemistry(state, signedPlayer.ovr >= 86 ? 3 : 1.5, 'Free Agent Splash');
  }

  const isReSign = prevTeamId === myTeam.id;
  recordTransaction(state, {
    type: isReSign ? 'RE-SIGN' : 'FREE AGENCY',
    phaseTag: state.phase === 'offseason' ? 'Offseason' : 'Regular',
    playerId: signedPlayer.id,
    playerName: signedPlayer.name,
    pos: signedPlayer.pos,
    ovr: signedPlayer.ovr,
    pot: signedPlayer.pot,
    age: signedPlayer.age,
    fromTeamId: prevTeamId,
    toTeamId: myTeam.id,
    changedTeam: !isReSign,
    summary: `${isReSign ? 'Re-signed' : 'Signed'} ${years}yr / $${fmt(offer)} (${mechanism})`,
    returnSummary: `${years}yr / $${fmt(offer)}`,
    teamsInvolved: prevTeamId ? [prevTeamId, myTeam.id] : [myTeam.id]
  });

  deduplicateLeagueRosters(state);
  if (hooks.addNews) {
    hooks.addNews(`Free Agency: ${myTeam.city} ${myTeam.name} signed ${signedPlayer.name} (${signedPlayer.ovr} OVR) to a ${years}yr/$${fmt(offer)} deal (${mechanism}).`);
  }
  return {
    ok: true,
    accepted: true,
    player: signedPlayer,
    message: `SIGNED! ${signedPlayer.name} (${signedPlayer.ovr} OVR) joins ${myTeam.id} (${years}yr / $${fmt(offer)})!`
  };
}
