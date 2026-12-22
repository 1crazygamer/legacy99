import { fmt } from '../data/badges.js';
import { getMyTeam, getTeamOVR, hasInfluence, hasFullControl } from './simEngine.js';

export const MAX_TRADES_PER_SEASON = 2;
export const MAX_DEV_SESSIONS_PER_SEASON = 4;

/**
 * Non-linear NBA trade value for a player (star premiums + young POT upside).
 */
export function getPlayerTradeValue(p) {
  const ovrBase = Math.pow(Math.max(1, p.ovr - 62), 1.68);
  const potGap = Math.max(0, (p.pot || p.ovr) - p.ovr);
  const potUpside = potGap * (p.age <= 22 ? 6.0 : (p.age <= 25 ? 3.5 : 1.5));
  const ageFactor = p.age <= 24 ? 1.12 : (p.age <= 29 ? 1.0 : Math.max(0.54, 1.0 - (p.age - 29) * 0.055));
  return Math.round((ovrBase + potUpside) * ageFactor);
}

/**
 * Dynamic trade valuation for a draft pick based on original team's current strength & year distance.
 */
export function getPickTradeValue(state, pick) {
  const origTeam = state.league.find((t) => t.id === pick.origTeamId);
  let strength = 0.5;
  if (origTeam) {
    const games = origTeam.w + origTeam.l;
    const ovrNorm = Math.min(1, Math.max(0, (getTeamOVR(state, origTeam) - 75) / 16));
    if (games >= 10) {
      const winPct = origTeam.w / games;
      strength = winPct * 0.7 + ovrNorm * 0.3;
    } else {
      strength = ovrNorm;
    }
  }

  const yearDelta = Math.max(0, (pick.year || state.seasonYear) - state.seasonYear);
  const regression = Math.pow(0.75, yearDelta);
  const adjStrength = strength * regression + 0.5 * (1 - regression);

  if (pick.round === 1) {
    return Math.round((56 + (1 - adjStrength) * 108) * Math.pow(0.96, yearDelta));
  }
  return Math.round((16 + (1 - adjStrength) * 26) * Math.pow(0.95, yearDelta));
}

export function formatPickLabel(pick, ownerTeamId = null) {
  const rd = pick.round === 1 ? '1st' : '2nd';
  if (ownerTeamId && pick.origTeamId === ownerTeamId) {
    return `${pick.year} ${rd}`;
  }
  return `${pick.year} ${rd} (${pick.origTeamId})`;
}

/**
 * Evaluates a multi-asset trade (players + draft picks) and returns live GM feedback.
 */
export function evaluateTrade(state, proposal) {
  const {
    targetTeamId,
    myPlayerIds = [],
    myPickIds = [],
    targetPlayerIds = [],
    targetPickIds = []
  } = proposal;

  const myTeam = getMyTeam(state);
  const otherTeam = state.league.find((t) => t.id === targetTeamId);
  if (!myTeam || !otherTeam || myTeam.id === otherTeam.id) {
    return { valid: false, reason: 'Select a valid trade partner.', myVal: 0, targetVal: 0, willAccept: false };
  }

  const myPlayers = myPlayerIds.map((id) => myTeam.roster.find((p) => p.id === id)).filter(Boolean);
  const myPicks = myPickIds.map((id) => (myTeam.picks || []).find((pk) => pk.id === id)).filter(Boolean);
  const otPlayers = targetPlayerIds.map((id) => otherTeam.roster.find((p) => p.id === id)).filter(Boolean);
  const otPicks = targetPickIds.map((id) => (otherTeam.picks || []).find((pk) => pk.id === id)).filter(Boolean);

  if (myPlayers.length + myPicks.length === 0 || otPlayers.length + otPicks.length === 0) {
    return { valid: false, reason: 'Select at least 1 player or pick on each side.', myVal: 0, targetVal: 0, willAccept: false };
  }

  if (myPlayers.length > 3 || otPlayers.length > 3 || myPicks.length > 3 || otPicks.length > 3) {
    return { valid: false, reason: 'Max 3 players and 3 picks per side.', myVal: 0, targetVal: 0, willAccept: false };
  }

  const nextMyRosterLen = myTeam.roster.length - myPlayers.length + otPlayers.length;
  const nextOtRosterLen = otherTeam.roster.length - otPlayers.length + myPlayers.length;
  if (nextMyRosterLen < 9 || nextMyRosterLen > 15 || nextOtRosterLen < 10 || nextOtRosterLen > 15) {
    return { valid: false, reason: 'Trade violates NBA roster limits (10-15 players).', myVal: 0, targetVal: 0, willAccept: false };
  }

  const myRaw =
    myPlayers.reduce((sum, p) => sum + getPlayerTradeValue(p), 0) +
    myPicks.reduce((sum, pk) => sum + getPickTradeValue(state, pk), 0);
  const otRaw =
    otPlayers.reduce((sum, p) => sum + getPlayerTradeValue(p), 0) +
    otPicks.reduce((sum, pk) => sum + getPickTradeValue(state, pk), 0);

  // Star consolidation check: acquiring an 88+ superstar demands real top-end value or 1st rounders
  const maxTargetOvr = otPlayers.reduce((m, p) => Math.max(m, p.ovr), 0);
  const maxMyOvr = myPlayers.reduce((m, p) => Math.max(m, p.ovr), 0);
  const starPremium = (maxTargetOvr >= 88 && maxMyOvr < maxTargetOvr - 4) ? Math.round((maxTargetOvr - 85) * 8) : 0;

  // Player-GM leverage bonus
  const gmLeverage = hasFullControl(state) ? 20 : (hasInfluence(state) ? 10 : 0);
  const effectiveMyVal = myRaw + gmLeverage;
  const requiredVal = otRaw + starPremium;
  const diff = effectiveMyVal - requiredVal;
  const willAccept = diff >= -4;

  let verdict = 'Likely Declined — Add Player or Pick';
  if (willAccept) verdict = 'GM Likely to Accept';
  else if (diff >= -38) verdict = 'Close — Sweeten with a 2nd or Young Prospect';
  else if (diff >= -85) verdict = 'Needs a 1st-Round Pick or Starter';

  return {
    valid: true,
    reason: '',
    myVal: myRaw,
    targetVal: requiredVal,
    effectiveMyVal,
    diff,
    willAccept,
    verdict,
    myPlayers,
    myPicks,
    otPlayers,
    otPicks
  };
}

export function executeTrade(state, proposal, addNews) {
  if (!hasInfluence(state)) {
    return { ok: false, message: 'Front Office trade influence is locked.' };
  }
  if (state.tradesThisSeason >= MAX_TRADES_PER_SEASON) {
    return { ok: false, message: `Max ${MAX_TRADES_PER_SEASON} Front Office trades per season.` };
  }

  const evalRes = evaluateTrade(state, proposal);
  if (!evalRes.valid) {
    return { ok: false, message: evalRes.reason };
  }

  const myTeam = getMyTeam(state);
  const otherTeam = state.league.find((t) => t.id === proposal.targetTeamId);

  if (!evalRes.willAccept) {
    return { ok: false, message: `${otherTeam.name} GM declined — ${evalRes.verdict}.` };
  }

  const myPSet = new Set(evalRes.myPlayers.map((p) => p.id));
  const otPSet = new Set(evalRes.otPlayers.map((p) => p.id));
  const myPkSet = new Set(evalRes.myPicks.map((pk) => pk.id));
  const otPkSet = new Set(evalRes.otPicks.map((pk) => pk.id));

  myTeam.roster = myTeam.roster.filter((p) => !myPSet.has(p.id)).concat(evalRes.otPlayers);
  otherTeam.roster = otherTeam.roster.filter((p) => !otPSet.has(p.id)).concat(evalRes.myPlayers);
  myTeam.roster.sort((a, b) => b.ovr - a.ovr);
  otherTeam.roster.sort((a, b) => b.ovr - a.ovr);

  myTeam.picks = (myTeam.picks || []).filter((pk) => !myPkSet.has(pk.id)).concat(evalRes.otPicks);
  otherTeam.picks = (otherTeam.picks || []).filter((pk) => !otPkSet.has(pk.id)).concat(evalRes.myPicks);
  const sortPicks = (a, b) => (a.year - b.year) || (a.round - b.round);
  myTeam.picks.sort(sortPicks);
  otherTeam.picks.sort(sortPicks);

  state.tradesThisSeason++;
  state.chemistry = Math.max(50, state.chemistry - 2.5);

  const sentDesc = [
    ...evalRes.myPlayers.map((p) => p.name),
    ...evalRes.myPicks.map((pk) => formatPickLabel(pk))
  ].join(' + ');
  const gotDesc = [
    ...evalRes.otPlayers.map((p) => `${p.name} (${p.ovr})`),
    ...evalRes.otPicks.map((pk) => formatPickLabel(pk))
  ].join(' + ');

  if (addNews) {
    addNews(`TRADE: ${myTeam.id} acquired ${gotDesc} from ${otherTeam.id} for ${sentDesc}.`);
  }
  return { ok: true, message: `🚨 TRADE OFFICIAL: Acquired ${gotDesc}!` };
}

// ================================================================
// TEAM DEVELOPMENT / PRACTICE MECHANIC (v4.0)
// ================================================================

export function getDevSessionCost(mode, targetPlayer = null) {
  if (mode === 'camp') {
    return { cash: 220000, tp: 175 };
  }
  const ovr = targetPlayer ? targetPlayer.ovr : 78;
  const scale = ovr >= 86 ? 1.45 : (ovr >= 82 ? 1.2 : 1.0);
  if (mode === 'potential') {
    return { cash: Math.round(140000 * scale), tp: Math.round(135 * scale) };
  }
  return { cash: Math.round(60000 * scale), tp: Math.round(75 * scale) };
}

export function runTeammateWorkout(state, teammateId, mode, addNews) {
  if (state.teamDevSessions >= MAX_DEV_SESSIONS_PER_SEASON) {
    return { ok: false, message: `Max ${MAX_DEV_SESSIONS_PER_SEASON} Team Development sessions per season.` };
  }
  const myTeam = getMyTeam(state);
  const p = myTeam.roster.find((x) => x.id === teammateId);
  if (!p) return { ok: false, message: 'Teammate not found.' };

  const cost = getDevSessionCost(mode, p);
  if (state.cash < cost.cash || state.tp < cost.tp) {
    return { ok: false, message: `Need $${fmt(cost.cash)} and ${cost.tp} TP.` };
  }

  if (mode === 'potential') {
    if (p.pot >= 99 && p.ovr >= 99) {
      return { ok: false, message: `${p.name} is already maxed at 99 OVR / 99 POT.` };
    }
    state.cash -= cost.cash;
    state.tp -= cost.tp;
    state.teamDevSessions++;

    const oldPot = p.pot;
    const oldOvr = p.ovr;
    const potGain = p.age <= 25 ? 2 : 1;
    p.pot = Math.min(99, p.pot + potGain);
    if (p.ovr < p.pot) p.ovr = Math.min(p.pot, p.ovr + 1);
    state.chemistry = Math.min(100, state.chemistry + 2);
    myTeam.roster.sort((a, b) => b.ovr - a.ovr);

    if (addNews) {
      addNews(`Practice Lab: ${p.name} unlocked +${p.pot - oldPot} POT (${p.ovr} OVR / ${p.pot} POT).`);
    }
    return {
      ok: true,
      message: `🏋️ ${p.name} leveled up! OVR ${oldOvr}→${p.ovr}, POT ${oldPot}→${p.pot} (+2 Chem)`
    };
  }

  // Skill session: immediate +1 OVR up to POT (or +1 POT if young & capped)
  if (p.ovr >= 99) {
    return { ok: false, message: `${p.name} is already 99 OVR.` };
  }
  state.cash -= cost.cash;
  state.tp -= cost.tp;
  state.teamDevSessions++;

  const oldOvr = p.ovr;
  if (p.ovr < p.pot) {
    p.ovr = Math.min(p.pot, p.ovr + 1);
  } else {
    p.pot = Math.min(99, p.pot + 1);
    p.ovr = Math.min(p.pot, p.ovr + 1);
  }
  state.chemistry = Math.min(100, state.chemistry + 1.5);
  myTeam.roster.sort((a, b) => b.ovr - a.ovr);

  return {
    ok: true,
    message: `🏀 Skill Lab: ${p.name} improved ${oldOvr}→${p.ovr} OVR (${p.pot} POT)`
  };
}

export function runSquadCamp(state, addNews) {
  if (state.teamDevSessions >= MAX_DEV_SESSIONS_PER_SEASON) {
    return { ok: false, message: `Max ${MAX_DEV_SESSIONS_PER_SEASON} Team Development sessions per season.` };
  }
  const cost = getDevSessionCost('camp');
  if (state.cash < cost.cash || state.tp < cost.tp) {
    return { ok: false, message: `Need $${fmt(cost.cash)} and ${cost.tp} TP.` };
  }

  const myTeam = getMyTeam(state);
  state.cash -= cost.cash;
  state.tp -= cost.tp;
  state.teamDevSessions++;
  myTeam.devBonus = Math.min(3, (myTeam.devBonus || 0) + 1);

  let potBoosted = 0;
  let ovrBoosted = 0;

  myTeam.roster.forEach((p) => {
    if (p.age <= 25 && p.pot < 99) {
      p.pot = Math.min(99, p.pot + 1);
      potBoosted++;
    }
  });

  const growable = myTeam.roster
    .filter((p) => p.age <= 25 && p.ovr < p.pot)
    .sort((a, b) => (b.pot - b.ovr) - (a.pot - a.ovr))
    .slice(0, 3);

  growable.forEach((p) => {
    p.ovr = Math.min(p.pot, p.ovr + 1);
    ovrBoosted++;
  });

  myTeam.roster.sort((a, b) => b.ovr - a.ovr);
  state.chemistry = Math.min(100, state.chemistry + 4);

  if (addNews) {
    addNews(`${myTeam.city} held a Player Development Camp — ${potBoosted} young players boosted POT.`);
  }
  return {
    ok: true,
    message: `🔥 Squad Camp complete! ${potBoosted} young players +1 POT, ${ovrBoosted} gained +1 OVR, +4 Chem!`
  };
}
