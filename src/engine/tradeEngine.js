import { SALARY_CAP, LUXURY_TAX, SECOND_APRON } from '../data/nbaRosters.js';
import { BADGES, TIER_NAMES, getBadgeTier, fmt } from '../data/badges.js';
import {
  getMyTeam,
  getPlayerOVR,
  getPlayerAttrCaps,
  getPlayerAttrCap,
  getTeamOVR,
  getTeamPayroll,
  hasInfluence,
  hasFullControl
} from './simEngine.js';
import { getChemistryProfile, adjustChemistry } from './chemistryRivalry.js';
import { isPlayerInjured, isUserSittingOut, getInjuryTradeDiscount } from './injuryEngine.js';
import { recordTradeTransactions, deduplicateLeagueRosters } from './freeAgencyEngine.js';

export const MAX_TRADES_PER_SEASON = 2;
export const DUO_WORKOUT_COOLDOWN = 10;

/**
 * Non-linear NBA trade value for a player (star premiums + young POT upside + injury discount).
 */
export function getPlayerTradeValue(p) {
  const ovrBase = Math.pow(Math.max(1, p.ovr - 62), 1.68);
  const potGap = Math.max(0, (p.pot || p.ovr) - p.ovr);
  const potUpside = potGap * (p.age <= 22 ? 6.0 : (p.age <= 25 ? 3.5 : 1.5));
  const ageFactor = p.age <= 24 ? 1.12 : (p.age <= 29 ? 1.0 : Math.max(0.54, 1.0 - (p.age - 29) * 0.055));
  const injFactor = getInjuryTradeDiscount(p);
  return Math.max(5, Math.round((ovrBase + potUpside) * ageFactor * injFactor));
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
 * Evaluates a multi-asset trade (players + draft picks) including NBA Salary Cap & Apron matching rules.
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

  // NBA Salary Cap, Luxury Tax & Second Apron matching rules
  const myOutSalary = myPlayers.reduce((sum, p) => sum + (p.salary || 0), 0);
  const myInSalary = otPlayers.reduce((sum, p) => sum + (p.salary || 0), 0);
  const myCurPay = getTeamPayroll(state, myTeam);
  const otCurPay = getTeamPayroll(state, otherTeam);
  const myPostPayroll = myCurPay - myOutSalary + myInSalary;
  const otPostPayroll = otCurPay - myInSalary + myOutSalary;

  const checkCapLegal = (teamId, postPay, outSal, inSal) => {
    if (inSal <= outSal || postPay <= SALARY_CAP) return null;
    if (postPay > SECOND_APRON) {
      return `${teamId} exceeds $${fmt(SECOND_APRON)} 2nd Apron — must match or shed salary (Out $${fmt(outSal)} vs In $${fmt(inSal)}).`;
    }
    const maxIn = postPay > LUXURY_TAX
      ? Math.round(outSal * 1.15 + 3000000)
      : Math.round(outSal * 1.25 + 6000000);
    if (inSal > maxIn) {
      return `${teamId} salary mismatch (over Cap): max incoming $${fmt(maxIn)}, receiving $${fmt(inSal)}.`;
    }
    return null;
  };

  const capErr =
    checkCapLegal(myTeam.id, myPostPayroll, myOutSalary, myInSalary) ||
    checkCapLegal(otherTeam.id, otPostPayroll, myInSalary, myOutSalary);

  const myRaw =
    myPlayers.reduce((sum, p) => sum + getPlayerTradeValue(p), 0) +
    myPicks.reduce((sum, pk) => sum + getPickTradeValue(state, pk), 0);
  const otRaw =
    otPlayers.reduce((sum, p) => sum + getPlayerTradeValue(p), 0) +
    otPicks.reduce((sum, pk) => sum + getPickTradeValue(state, pk), 0);

  if (capErr) {
    return {
      valid: false,
      reason: capErr,
      myVal: myRaw,
      targetVal: otRaw,
      myOutSalary,
      myInSalary,
      myPostPayroll,
      otPostPayroll,
      willAccept: false
    };
  }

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
    myOutSalary,
    myInSalary,
    myPostPayroll,
    otPostPayroll,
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
  const tradeChemDrop = evalRes.myPlayers.length === 0 ? 1.5 : Math.min(6, 3 + evalRes.myPlayers.length);
  adjustChemistry(state, -tradeChemDrop, 'Mid-Season Trade');

  recordTradeTransactions(
    state,
    myTeam,
    otherTeam,
    evalRes.myPlayers,
    evalRes.myPicks,
    evalRes.otPlayers,
    evalRes.otPicks,
    state.phase === 'offseason' ? 'Offseason' : 'Regular'
  );
  deduplicateLeagueRosters(state);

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
  return { ok: true, message: `TRADE OFFICIAL: Acquired ${gotDesc} (-${tradeChemDrop} Chem)` };
}

// ================================================================
// DUO WORKOUT MECHANIC (10-GAME COOLDOWN)
// ================================================================

export const DUO_FOCUS_BY_POS = {
  PG: { attr: 'playmaking', label: 'Playmaking & IQ', drill: 'Pick-and-Roll & Vision Lab' },
  SG: { attr: 'shooting', label: 'Shooting (3PT & Mid)', drill: 'Catch-and-Shoot & Pull-Up Lab' },
  SF: { attr: 'perimDef', label: 'Perimeter Defense', drill: 'Two-Way Wing Footwork Lab' },
  PF: { attr: 'finishing', label: 'Finishing & Paint', drill: 'Contact Finishing & Power Lab' },
  C:  { attr: 'intDef', label: 'Interior Defense', drill: 'Rim Protection & Glass Lab' }
};

export function getDuoWorkoutFocus(pos, playerAttrs = null, attrCaps = null) {
  const base = DUO_FOCUS_BY_POS[pos] || DUO_FOCUS_BY_POS.PG;
  const capFor = (k) => (attrCaps && attrCaps[k]) || 99;
  if (playerAttrs && (playerAttrs[base.attr] || 0) >= capFor(base.attr)) {
    const fallbackOrder = ['athleticism', 'shooting', 'playmaking', 'finishing', 'perimDef', 'intDef'];
    const labels = {
      shooting: 'Shooting (3PT & Mid)',
      finishing: 'Finishing & Paint',
      playmaking: 'Playmaking & IQ',
      perimDef: 'Perimeter Defense',
      intDef: 'Interior Defense',
      athleticism: 'Athleticism'
    };
    const nextAttr = fallbackOrder.find((k) => (playerAttrs[k] || 0) < capFor(k)) || base.attr;
    return { attr: nextAttr, label: labels[nextAttr] || base.label, drill: base.drill };
  }
  return base;
}

export function getDuoWorkoutCost(teammate) {
  const ovr = teammate ? teammate.ovr : 78;
  if (ovr >= 92) return 125000;
  if (ovr >= 86) return 85000;
  if (ovr >= 80) return 55000;
  return 35000;
}

/**
 * Computes exact preview of Cash cost, cooldown state, teammate POT/OVR gains,
 * user targeted skill progress + TP gains (scaled by Team Chemistry & archetype ceilings),
 * and Team Chemistry boost.
 */
export function previewDuoWorkout(state, teammateId) {
  const myTeam = getMyTeam(state);
  const p = myTeam.roster.find((x) => x.id === teammateId)
    || myTeam.roster.find((x) => !isPlayerInjured(x))
    || myTeam.roster[0];
  if (!p) return null;

  const userOvr = getPlayerOVR(state);
  const attrCaps = getPlayerAttrCaps(state);
  const chem = getChemistryProfile(state.chemistry);
  const cooldown = Math.max(0, state.duoWorkoutCooldown || 0);
  const cost = getDuoWorkoutCost(p);
  const focus = getDuoWorkoutFocus(p.pos, state.player.attrs, attrCaps);
  const userOut = isUserSittingOut(state);
  const partnerInjured = isPlayerInjured(p);

  // Teammate POT gain & young OVR progress (age <= 25), boosted by high Team Chemistry
  let potGain = 0;
  if (p.pot < 98) {
    if (p.age <= 22 && p.pot < 88) potGain = Math.min(2, 98 - p.pot);
    else if (p.age <= 27 && p.pot < 95) potGain = 1;
    else if (p.pot < 92) potGain = 1;
    // Brotherhood (90%+) unlocks extra +1 POT upside for developing teammates
    if (chem.duoPotBonus >= 0.20 && p.age <= 25 && p.pot + potGain < 97) {
      potGain = Math.min(2, potGain + 1, 98 - p.pot);
    }
  }

  const isYoung = p.age <= 25;
  const curTeammateDev = p.duoDevXp || 0;
  const baseYoungDev = isYoung ? (p.age <= 21 ? 50 : 40) : 0;
  const youngDevGain = isYoung ? Math.round(baseYoungDev * chem.duoTpMult) : 0;
  const projPot = Math.min(98, p.pot + potGain);
  const willPopTeammateOvr = isYoung && p.ovr < projPot && (curTeammateDev + youngDevGain >= 100);

  // User gains scaled by teammate OVR, Team Chemistry (-10% to +20%), and diminishing elite mastery
  const baseTpGain = Math.round(32 + Math.max(0, p.ovr - 70) * 1.8);
  const tpGain = Math.max(18, Math.round(baseTpGain * chem.duoTpMult));
  const mentorBonus = p.ovr >= userOvr + 5 ? 10 : 0;
  const curAttrVal = state.player.attrs[focus.attr] || 70;
  const attrCap = attrCaps[focus.attr] || 95;
  const isAtCap = curAttrVal >= attrCap;

  const rawProg = Math.round(28 + Math.max(0, p.ovr - 70) * 1.5) + mentorBonus;
  const masteryScale = curAttrVal >= 92 ? 0.24 : (curAttrVal >= 87 ? 0.42 : (curAttrVal >= 81 ? 0.68 : 1.0));
  const skillProgGain = isAtCap ? 0 : Math.max(6, Math.min(65, Math.round(rawProg * masteryScale * chem.duoTpMult)));

  const curSkillProg = (state.player.skillProgress && state.player.skillProgress[focus.attr]) || 0;
  const willPopUserAttr = !isAtCap && (curSkillProg + skillProgGain >= 100);

  const chemGain = 2.5;
  const canRun = cooldown === 0 && !userOut && !partnerInjured && state.cash >= cost;

  return {
    teammate: p,
    cost,
    cooldown,
    canRun,
    userOut,
    partnerInjured,
    focus,
    potGain,
    projPot,
    isYoung,
    curTeammateDev,
    youngDevGain,
    willPopTeammateOvr,
    tpGain,
    mentorBonus,
    skillProgGain,
    curSkillProg,
    curAttrVal,
    attrCap,
    isAtCap,
    willPopUserAttr,
    chemGain,
    chemTierName: chem.name,
    chemDuoMult: chem.duoTpMult
  };
}

export function runDuoWorkout(state, teammateId, addNews, toastFn) {
  const prev = previewDuoWorkout(state, teammateId);
  if (!prev) return { ok: false, message: 'Teammate not found.' };

  if (prev.userOut) {
    return { ok: false, message: `You are out injured (${state.player.injury.gamesLeft}G) — recover before Duo Workouts.` };
  }
  if (prev.partnerInjured) {
    return { ok: false, message: `${prev.teammate.name} is injured (Out ${prev.teammate.injury.gamesLeft}G) — pick a healthy teammate.` };
  }
  if (prev.cooldown > 0) {
    return {
      ok: false,
      message: `Duo Workout on cooldown — play ${prev.cooldown} more game${prev.cooldown === 1 ? '' : 's'}.`
    };
  }
  if (state.cash < prev.cost) {
    return { ok: false, message: `Need $${fmt(prev.cost)} Cash for this Duo Workout.` };
  }

  const myTeam = getMyTeam(state);
  const p = prev.teammate;

  // Deduct Cash & start 10-game cooldown
  state.cash -= prev.cost;
  state.duoWorkoutCooldown = DUO_WORKOUT_COOLDOWN;

  // 1. Upgrade teammate POT + young OVR development progress
  const oldPot = p.pot;
  const oldOvr = p.ovr;
  if (prev.potGain > 0) {
    p.pot = Math.min(98, p.pot + prev.potGain);
  }
  p.duoWorkouts = (p.duoWorkouts || 0) + 1;

  let teammateOvrPopped = false;
  if (prev.isYoung) {
    const nextDev = (p.duoDevXp || 0) + prev.youngDevGain;
    if (nextDev >= 100 && p.ovr < p.pot) {
      p.ovr = Math.min(p.pot, p.ovr + 1);
      p.duoDevXp = nextDev - 100;
      teammateOvrPopped = true;
    } else {
      p.duoDevXp = Math.min(99, nextDev);
    }
  }
  myTeam.roster.sort((a, b) => b.ovr - a.ovr);

  // 2. Grant user Training XP + targeted skill progress (respects archetype cap)
  state.tp += prev.tpGain;
  if (!state.player.skillProgress) {
    state.player.skillProgress = { shooting: 0, finishing: 0, playmaking: 0, perimDef: 0, intDef: 0, athleticism: 0 };
  }

  const attrKey = prev.focus.attr;
  const attrCap = getPlayerAttrCap(state, attrKey);
  let userAttrPopped = false;
  if ((state.player.attrs[attrKey] || 70) < attrCap) {
    const beforeBadges = BADGES.map((b) => getBadgeTier(b, state.player.attrs));
    const nextProg = (state.player.skillProgress[attrKey] || 0) + prev.skillProgGain;
    if (nextProg >= 100) {
      state.player.attrs[attrKey] = Math.min(attrCap, state.player.attrs[attrKey] + 1);
      state.player.skillProgress[attrKey] = nextProg - 100;
      userAttrPopped = true;

      const afterBadges = BADGES.map((b) => getBadgeTier(b, state.player.attrs));
      afterBadges.forEach((tier, i) => {
        if (tier > beforeBadges[i] && toastFn) {
          toastFn(`Badge Upgraded: ${BADGES[i].name} → ${TIER_NAMES[tier]}`);
        }
      });
    } else {
      state.player.skillProgress[attrKey] = nextProg;
    }
  }

  // 3. Boost Team Chemistry & log recent driver
  adjustChemistry(state, prev.chemGain, 'Duo Workouts');

  const tmSummary = teammateOvrPopped
    ? `${p.name} OVR ${oldOvr}→${p.ovr}, POT ${oldPot}→${p.pot}`
    : `${p.name} POT ${oldPot}→${p.pot}${prev.isYoung ? ` (OVR Dev ${p.duoDevXp}%)` : ''}`;

  const userSummary = userAttrPopped
    ? `+1 ${prev.focus.label} & +${prev.tpGain} TP`
    : (prev.isAtCap
      ? `+${prev.tpGain} TP (${prev.focus.label} Capped)`
      : `+${prev.skillProgGain}% ${prev.focus.label} & +${prev.tpGain} TP`);

  if (addNews) {
    addNews(`Duo Workout: ${state.player.name} & ${p.name} completed ${prev.focus.drill}.`);
  }

  return {
    ok: true,
    message: `Duo Workout complete! ${tmSummary} • You: ${userSummary} • +${prev.chemGain} Chem`
  };
}

