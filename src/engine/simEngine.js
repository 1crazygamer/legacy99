import { calcPlayerOVR, getArchetypeCaps } from '../data/archetypes.js';
import {
  SPONSOR_POOL,
  MAX_ACTIVE_SPONSORS,
  MAX_PENDING_OFFERS,
  MAX_BRAND_LEVEL,
  MAX_STAFF_LEVEL,
  DROP_COOLDOWN_GAMES,
  getAllBadgeEffects,
  fmt
} from '../data/badges.js';
import {
  getChemistryProfile,
  getActiveRivalry,
  applyPostGameChemistry,
  recordRivalryGameResult,
  RIVALRY_FANS_MULT,
  RIVALRY_DEMAND_BOOST
} from './chemistryRivalry.js';
import {
  isPlayerInjured,
  isUserSittingOut,
  isUserPlayingThrough,
  PLAY_THROUGH_OVR_PENALTY
} from './injuryEngine.js';
import {
  evaluateArenaMetrics,
  processHomeGameArenaRevenue
} from './arenaEngine.js';
import {
  isCoachMode,
  getCoachScheme,
  getCoachSchemeSynergy
} from './dynastyEngine.js';

export function getPlayerOVR(state) {
  return calcPlayerOVR(state.player.attrs, state.player.pos);
}

export function getEffectiveUserOVR(state) {
  const base = getPlayerOVR(state);
  return isUserPlayingThrough(state) ? Math.max(55, base - PLAY_THROUGH_OVR_PENALTY) : base;
}

export function getPlayerAttrCaps(state) {
  const base = getArchetypeCaps(state.player.pos, state.player.archetype);
  const bonus = Number(state.player.legacyCapBonus) || 0;
  if (bonus <= 0) return base;
  const boosted = {};
  for (const k in base) {
    boosted[k] = Math.min(99, base[k] + bonus);
  }
  return boosted;
}

export function getPlayerAttrCap(state, key) {
  const caps = getPlayerAttrCaps(state);
  return caps[key] || 90;
}

export function getMyTeam(state) {
  return state.league.find((t) => t.id === state.player.teamId) || state.league[0];
}

export function getTeamPayroll(state, team) {
  let sum = team.roster.reduce((acc, p) => acc + (p.salary || 0), 0);
  if (team.id === state.player.teamId && !isCoachMode(state)) {
    sum += state.player.contract.annual;
  }
  return sum;
}

export function getPlayerRoleAndMinutes(state) {
  if (isCoachMode(state)) {
    return { role: 'HEAD COACH & GM', mpg: 0 };
  }
  const ovr = getPlayerOVR(state);
  const team = getMyTeam(state);
  const bestAtPos = team.roster
    .filter((p) => p.pos === state.player.pos && !isPlayerInjured(p))
    .reduce((m, p) => Math.max(m, p.ovr), 74);
  const teamBest = team.roster
    .filter((p) => !isPlayerInjured(p))
    .reduce((m, p) => Math.max(m, p.ovr), 76);

  if (ovr >= Math.max(85, teamBest)) return { role: 'FRANCHISE STAR', mpg: 37 };
  if (ovr >= bestAtPos - 1 || ovr >= 80) return { role: 'STARTER', mpg: 33 };
  if (ovr >= 75) return { role: 'SIXTH MAN', mpg: 26 };
  return { role: 'BENCH', mpg: 18 };
}

export function getTeamOVR(state, team) {
  const coachMode = isCoachMode(state);
  const healthyRoster = team.roster.filter((p) => !isPlayerInjured(p));
  const activePool = healthyRoster.length >= 5 ? healthyRoster : team.roster;
  const ovrs = activePool.map((p) => p.ovr);
  if (team.id === state.player.teamId && !coachMode && !isUserSittingOut(state)) {
    ovrs.push(getEffectiveUserOVR(state));
  }
  ovrs.sort((a, b) => b - a);
  const top = ovrs.slice(0, 9);
  const weights = [0.24, 0.19, 0.14, 0.12, 0.10, 0.08, 0.06, 0.04, 0.03];
  let score = 0;
  top.forEach((v, i) => {
    score += v * (weights[i] || 0.02);
  });
  if (team.id === state.player.teamId) {
    const coachLv = Math.min(MAX_STAFF_LEVEL, state.staff.coach || 1);
    const chemProfile = getChemistryProfile(state.chemistry);
    score += chemProfile.ovrMod;
    score += (coachLv - 1) * 0.30;
    if (coachMode) {
      const scheme = getCoachScheme(state);
      score += scheme.ovrMod + getCoachSchemeSynergy(state, team);
    } else {
      const bFx = getAllBadgeEffects(state.player.attrs, state.player.inheritedBadgeId);
      score += Math.min(1.0, bFx.teamBoost * 0.35);
    }
  } else {
    // AI teams carry realistic organic cohesion based on win percentage & playoff caliber
    const gp = (team.w || 0) + (team.l || 0);
    if (gp >= 8) {
      const wp = team.w / gp;
      const aiChemMod = wp >= 0.60 ? 2.6 : (wp >= 0.50 ? 1.5 : (wp <= 0.38 ? -1.6 : 0));
      score += aiChemMod;
    } else if (score >= 84) {
      score += 1.5;
    }
  }
  return Math.min(95, Math.max(66, Math.round(score * 10) / 10));
}

export function hasInfluence(state) {
  if (isCoachMode(state)) return true;
  return getPlayerOVR(state) >= 85 || state.player.careerStats.allStars >= 1 || state.seasonNum >= 4;
}

export function hasFullControl(state) {
  if (isCoachMode(state)) return true;
  return (getPlayerOVR(state) >= 90 && state.cash >= 25000000) || state.player.careerStats.rings >= 1;
}

export function getBrandPriceMult(state) {
  const b = state.brand;
  const designLv = Math.min(MAX_BRAND_LEVEL, b.design || 1);
  return 1 + (designLv - 1) * 0.08 + Math.min(0.24, Math.log10(Math.max(1000, state.fans)) * 0.032);
}

export function getFlagshipPerGame(state) {
  const b = state.brand;
  if (!b.unlocked || b.flagships <= 0) return 0;
  const shops = Math.min(MAX_BRAND_LEVEL, b.flagships);
  const designLv = Math.min(MAX_BRAND_LEVEL, b.design || 1);
  return Math.floor(12000 * shops * (1 + (designLv - 1) * 0.10));
}

export function getBrandValuation(state) {
  const b = state.brand;
  if (!b.unlocked) return 0;
  return Math.floor(
    250000 +
    b.totalRevenue * 1.15 +
    Math.min(MAX_BRAND_LEVEL, b.flagships) * 2800000 +
    (Math.min(MAX_BRAND_LEVEL, b.design) + Math.min(MAX_BRAND_LEVEL, b.supply) + Math.min(MAX_BRAND_LEVEL, b.editorial)) * 450000 +
    state.fans * 0.85
  );
}

export function getActiveSponsorPayPerGame(state) {
  return (state.activeSponsors || []).reduce((acc, d) => acc + (d.perGame || 0), 0);
}

export function getActiveSponsorFansPerGame(state) {
  return (state.activeSponsors || []).reduce((acc, d) => acc + (d.fansGame || 0), 0);
}

export function getNetPayPerGame(state) {
  const annual = isCoachMode(state)
    ? (state.coach?.contract?.annual || 8000000)
    : (state.player?.contract?.annual || 3400000);
  const salaryGame = Math.floor((annual * 0.42) / 82);
  const sponsorGame = getActiveSponsorPayPerGame(state);
  const flagshipGame = state.brand.unlocked ? getFlagshipPerGame(state) : 0;
  return salaryGame + sponsorGame + flagshipGame;
}

export function getAttrCost(state, key) {
  const v = state.player.attrs[key];
  const cap = getPlayerAttrCap(state, key);
  if (v >= cap) return { tp: Infinity, cash: Infinity, capped: true, cap };
  const d = Math.max(0, v - 64);
  const starTax = v > 83 ? Math.pow(v - 83, 1.85) * 14 : 0;
  const eliteTax = v > 91 ? Math.pow(v - 91, 2.15) * 45 : 0;
  return {
    tp: Math.round(42 + Math.pow(d, 1.42) * 2.4 + starTax + eliteTax),
    cash: Math.round(14000 * Math.pow(1.14, Math.max(0, v - 65))),
    capped: false,
    cap
  };
}

export function getBrandUpgradeCost(state, key) {
  const lvl = state.brand[key] || 0;
  if (lvl >= MAX_BRAND_LEVEL) return Infinity;
  const bases = { design: 240000, supply: 220000, editorial: 260000, flagships: 1800000 };
  const exp = key === 'flagships' ? 2.15 : 2.05;
  return Math.floor(bases[key] * Math.pow(exp, key === 'flagships' ? lvl : Math.max(0, lvl - 1)));
}

export function getStaffCost(state, key) {
  const lvl = state.staff[key] || 1;
  if (lvl >= MAX_STAFF_LEVEL) return Infinity;
  return Math.floor(3000000 * Math.pow(2.2, lvl - 1));
}

/**
 * ROTATION GUARANTEE & INJURY SAFETY (INVARIANT 2.1):
 * - Excludes injured AI players (DNP - Injured) so healthy 11th-13th bench players step up.
 * - Whenever includeUser === true and the user is healthy (or playing through pain), the user
 *   is ALWAYS placed into the active 10-man rotation FIRST before filling the remaining 9 spots.
 * - In Head Coach & GM Mode, honors custom coachStarterIds first (starter minutes) before bench depth.
 */
export function buildRotation(roster, includeUser, userMpg, player, userOvr, coachStarterIds = null) {
  const allAi = (roster || []).filter((p) => p && !p.isUser && p.id !== 'USER');
  let aiSorted = allAi
    .filter((p) => !isPlayerInjured(p))
    .map((p) => ({ ...p, isUser: false }))
    .sort((a, b) => b.ovr - a.ovr);

  // Safety fallback if a team somehow drops below 8 healthy players
  if (aiSorted.length < 8) {
    const injuredBackups = allAi
      .filter((p) => isPlayerInjured(p))
      .map((p) => ({ ...p, isUser: false }))
      .sort((a, b) => ((a.injury?.gamesLeft || 99) - (b.injury?.gamesLeft || 99)) || (b.ovr - a.ovr));
    aiSorted = aiSorted.concat(injuredBackups.slice(0, 8 - aiSorted.length));
  }

  const userOut = !!(player && player.injury && player.injury.gamesLeft > 0 && !player.injury.playingThrough);

  if (includeUser && player && !userOut) {
    const userEntry = {
      id: 'USER',
      name: player.name,
      pos: player.pos,
      ovr: userOvr,
      isUser: true,
      forcedMpg: userMpg
    };
    const remaining9 = aiSorted.slice(0, 9);
    const activeTen = [userEntry, ...remaining9];

    // Sort only the already-selected 10 players for realistic box score presentation (never slice!)
    activeTen.sort((a, b) => {
      const aWeight = a.isUser ? (userMpg >= 30 ? Math.max(a.ovr, 86) : a.ovr) : a.ovr;
      const bWeight = b.isUser ? (userMpg >= 30 ? Math.max(b.ovr, 86) : b.ovr) : b.ovr;
      return bWeight - aWeight;
    });
    return activeTen;
  }

  // Head Coach & GM custom Starting 5 order
  if (!includeUser && Array.isArray(coachStarterIds) && coachStarterIds.length > 0) {
    const starterSet = new Set(coachStarterIds);
    const starters = aiSorted.filter((p) => starterSet.has(p.id)).slice(0, 5);
    const bench = aiSorted.filter((p) => !starters.some((s) => s.id === p.id));
    return [...starters, ...bench].slice(0, 10);
  }

  return aiSorted.slice(0, 10);
}

/**
 * Allocates exact integer team minutes summing strictly to totalMin (240 NBA / 200 FIBA).
 */
function allocateMinutes(rot, totalMin, userMpg, isFiba) {
  const maxMin = isFiba ? 36 : 42;
  const minFloor = 4;
  const n = rot.length;
  if (n === 0) return [];

  const template = isFiba
    ? [32, 30, 28, 26, 24, 18, 15, 12, 9, 6]
    : [36, 35, 33, 31, 29, 24, 19, 14, 11, 8];

  const userIdx = rot.findIndex((p) => p.isUser);
  const mins = new Array(n).fill(minFloor);

  if (userIdx >= 0) {
    const clampedUser = Math.min(isFiba ? 34 : 40, Math.max(12, Math.round(userMpg)));
    mins[userIdx] = clampedUser;
    const remMin = totalMin - clampedUser;

    // Distribute remaining minutes across non-user teammates by rank weight
    const nonUserIndices = [];
    for (let i = 0; i < n; i++) {
      if (i !== userIdx) nonUserIndices.push(i);
    }

    const weights = nonUserIndices.map((_, rank) => template[rank] || 6);
    const weightSum = weights.reduce((a, b) => a + b, 0) || 1;
    nonUserIndices.forEach((slotIdx, rank) => {
      const raw = Math.round((weights[rank] / weightSum) * remMin);
      mins[slotIdx] = Math.min(maxMin, Math.max(minFloor, raw));
    });

    // Exact balance to totalMin without altering user minutes
    let diff = totalMin - mins.reduce((a, b) => a + b, 0);
    let safety = 0;
    while (diff !== 0 && safety < 200 && nonUserIndices.length > 0) {
      const target = nonUserIndices[safety % nonUserIndices.length];
      const step = Math.sign(diff);
      if (mins[target] + step >= minFloor && mins[target] + step <= maxMin) {
        mins[target] += step;
        diff -= step;
      }
      safety++;
    }
    // Fallback if all teammates hit cap/floor
    if (diff !== 0) {
      mins[userIdx] = Math.max(minFloor, mins[userIdx] + diff);
    }
  } else {
    const weights = rot.map((_, i) => template[i] || 6);
    const weightSum = weights.reduce((a, b) => a + b, 0) || 1;
    rot.forEach((_, i) => {
      mins[i] = Math.min(maxMin, Math.max(minFloor, Math.round((weights[i] / weightSum) * totalMin)));
    });
    let diff = totalMin - mins.reduce((a, b) => a + b, 0);
    let safety = 0;
    while (diff !== 0 && safety < 200) {
      const target = safety % n;
      const step = Math.sign(diff);
      if (mins[target] + step >= minFloor && mins[target] + step <= maxMin) {
        mins[target] += step;
        diff -= step;
      }
      safety++;
    }
  }

  return mins;
}

/**
 * Splits a team's total points into 4 realistic positive quarters summing strictly to tot.
 * Optional q4Bias nudges Q4 scoring upward when 4th-quarter clutch execution fires.
 */
function splitQuarters(tot, q4Bias = 0) {
  const minQ = Math.max(4, Math.floor(tot * 0.14));
  const preTot = Math.max(minQ * 3, tot - Math.max(0, q4Bias));
  let q1 = Math.max(minQ, Math.round(preTot * (0.22 + Math.random() * 0.06)));
  let q2 = Math.max(minQ, Math.round(preTot * (0.22 + Math.random() * 0.06)));
  let q3 = Math.max(minQ, Math.round(preTot * (0.22 + Math.random() * 0.06)));
  let q4 = tot - q1 - q2 - q3;

  // Guarantee q4 stays realistic and positive while keeping exact total sum
  while (q4 < minQ) {
    if (q1 > minQ) { q1--; q4++; }
    else if (q2 > minQ) { q2--; q4++; }
    else if (q3 > minQ) { q3--; q4++; }
    else break;
  }
  return [q1, q2, q3, q4];
}

function randNormal() {
  return ((Math.random() + Math.random() + Math.random()) / 3 - 0.5) * 2.4;
}

/**
 * Generates a full 10-man detailed box score using a shared team possession/scoring budget
 * with real Team Chemistry, Franchise Rivalry, and NBA Injury DNP / Play-Through-Pain handling.
 */
export function simulateDetailedBoxScore(state, teamA, teamB, userSide, meta = {}) {
  const isFiba = !!meta.isFiba;
  const isAllStar = !!meta.isAllStar;
  const isPlayoff = !!meta.isPlayoff;
  const coachMode = !isFiba && !isAllStar && isCoachMode(state);
  const activeScheme = coachMode ? getCoachScheme(state) : null;
  const totalMin = isFiba ? 200 : 240;
  const baseUserOvr = getPlayerOVR(state);
  const userSittingOut = !isFiba && !isAllStar && !coachMode && isUserSittingOut(state);
  const userPlayingHurt = !isFiba && !isAllStar && !coachMode && isUserPlayingThrough(state);
  const effUserOvr = userPlayingHurt ? Math.max(55, baseUserOvr - PLAY_THROUGH_OVR_PENALTY) : baseUserOvr;
  const { mpg } = getPlayerRoleAndMinutes(state);
  const bFx = getAllBadgeEffects(state.player.attrs, state.player.inheritedBadgeId);
  const chem = (!isFiba && !isAllStar) ? getChemistryProfile(state.chemistry) : null;
  const rivalry = (!isFiba && !isAllStar) ? getActiveRivalry(state, teamA.id, teamB.id) : null;

  const collectDnp = (roster, isUserTeam) => {
    const list = [];
    if (isUserTeam && userSittingOut && state.player.injury) {
      list.push({
        name: state.player.name,
        pos: state.player.pos,
        injuryName: state.player.injury.name,
        gamesLeft: state.player.injury.gamesLeft,
        isUser: true
      });
    }
    if (!isFiba && !isAllStar) {
      (roster || []).forEach((p) => {
        if (isPlayerInjured(p)) {
          list.push({
            name: p.name,
            pos: p.pos,
            injuryName: p.injury.name,
            gamesLeft: p.injury.gamesLeft,
            isUser: false
          });
        }
      });
    }
    return list;
  };

  const simSide = (roster, isUserSide, teamStrength, oppStrength) => {
    let uMpg = mpg;
    if (isFiba) uMpg = Math.min(34, Math.max(16, Math.round(mpg * 0.88)));
    if (isAllStar) uMpg = meta.userStarter ? 28 : 22;
    if (userPlayingHurt) uMpg = Math.max(14, uMpg - 3);

    const coachStarterIds = (coachMode && isUserSide && Array.isArray(state.coach?.starterIds))
      ? state.coach.starterIds
      : null;
    const rot = buildRotation(roster, isUserSide && !userSittingOut && !coachMode, uMpg, state.player, effUserOvr, coachStarterIds);
    const mins = allocateMinutes(rot, totalMin, uMpg, isFiba);

    const sideChem = (isUserSide && chem) ? chem : null;
    const schemeForSide = (isUserSide && activeScheme) ? activeScheme : null;
    const oppSchemeDef = (!isUserSide && activeScheme && !!userSide) ? activeScheme.oppPtsMod : 0;

    const fgChemMod = (sideChem ? sideChem.fgBonus : 0) + (schemeForSide ? schemeForSide.fgMod : 0);
    const astChemMult = (sideChem ? sideChem.astConvMult : 1.0) * (schemeForSide ? schemeForSide.astMult : 1.0);
    const tovChemMod = (sideChem ? sideChem.tovMod : 0) + (schemeForSide ? schemeForSide.tovMod : 0);
    const schemePacePts = (schemeForSide ? schemeForSide.paceMod : 0) + oppSchemeDef;
    const schemeRebBoost = schemeForSide ? (schemeForSide.rebMod / 10) : 0;
    const schemeThreeMod = schemeForSide ? schemeForSide.threeShareMod : 0;

    // Shared team scoring budget calibrated to realistic Regular Season, Playoff, All-Star & FIBA pace/parity
    const strDiff = Math.max(-10, Math.min(10, teamStrength - oppStrength));
    const targetTeamPts = isFiba
      ? Math.max(60, Math.min(112, Math.round(84 + strDiff * 0.62 + randNormal() * 11.8)))
      : (isAllStar
        ? Math.max(136, Math.min(196, Math.round(164 + strDiff * 0.45 + randNormal() * 14)))
        : (isPlayoff
          ? Math.max(78, Math.min(138, Math.round(106 + schemePacePts * 0.75 + strDiff * 0.27 + randNormal() * 16.5)))
          : Math.max(82, Math.min(148, Math.round(113 + schemePacePts + strDiff * 0.42 + randNormal() * 15.6)))));

    // Compute normalized offensive usage shares on one common OVR scale (prevents additive team score inflation)
    const a = state.player.attrs;
    const poDefFactor = isPlayoff ? 0.94 : 1.0;
    const shares = rot.map((p, idx) => {
      const min = mins[idx] || 6;
      const mFac = min / (isFiba ? 30 : 36);
      const basePower = p.isUser
        ? Math.max(4.0, ((effUserOvr - 66) * 0.88 + (a.shooting + a.finishing - 140) * 0.10 + Math.min(3.2, bFx.ppg * 0.45)) * poDefFactor)
        : Math.max(3.5, (p.ovr - 66) * 0.90);
      return Math.max(0.4, basePower * mFac * (0.72 + Math.random() * 0.56));
    });
    const shareSum = shares.reduce((acc, v) => acc + v, 0) || 1;

    const lines = rot.map((p, idx) => {
      const min = mins[idx] || 6;
      const mFac = min / (isFiba ? 30 : 36);
      const isBig = p.pos === 'C' || p.pos === 'PF';
      const isGuard = p.pos === 'PG' || p.pos === 'SG';
      const pPts = Math.max(0, Math.round(targetTeamPts * (shares[idx] / shareSum)));

      let tpProb, twoProb, threeShare, reb, ast, stl, blk, tov;

      if (p.isUser) {
        const painFgMod = userPlayingHurt ? -0.028 : 0;
        const fgBase = Math.min(0.64, Math.max(0.35, 0.42 + (a.shooting * 0.45 + a.finishing * 0.55 - 66) * 0.0038 + bFx.fgPct * 0.70 + fgChemMod + painFgMod));
        tpProb = Math.min(0.50, Math.max(0.22, 0.29 + (a.shooting - 66) * 0.0044 + bFx.fgPct * 0.38 + fgChemMod * 0.85 + painFgMod));
        twoProb = Math.min(0.69, Math.max(0.37, fgBase + 0.06));
        threeShare = a.shooting >= 84 ? 0.39 : (a.shooting >= 74 ? 0.27 : 0.11);

        const rawReb = isBig
          ? (((a.intDef - 60) * 0.20 + (a.athleticism - 60) * 0.09 + 2.4) * mFac + bFx.rpg * 0.62)
          : (((a.intDef - 55) * 0.09 + (a.athleticism - 60) * 0.08 + 1.6) * mFac + bFx.rpg * 0.52);
        const rawAst = (isGuard
          ? (((a.playmaking - 62) * 0.24 + 1.8) * mFac + bFx.apg * 0.68)
          : (((a.playmaking - 62) * 0.14 + 0.9) * mFac + bFx.apg * 0.52)) * astChemMult;

        reb = Math.max(0, Math.round(rawReb + randNormal() * (isBig ? 2.9 : 2.1)));
        ast = Math.max(0, Math.round(rawAst + randNormal() * (isGuard ? 2.7 : 1.8)));
        stl = Math.max(0, Math.round(((a.perimDef - 64) * 0.05 * mFac + bFx.spg * 0.75) + (Math.random() * 1.4 - 0.55)));
        blk = Math.max(0, Math.round(((a.intDef - 65) * (isBig ? 0.068 : 0.02) * mFac + bFx.bpg * 0.75) + (Math.random() * 1.3 - 0.55)));
      } else {
        const ovrDelta = Math.max(2, p.ovr - 64);
        const fgBase = Math.min(0.62, Math.max(0.36, 0.42 + (p.ovr - 70) * 0.0035 + fgChemMod));
        tpProb = Math.min(0.48, Math.max(0.24, 0.32 + (p.ovr - 72) * 0.003 + fgChemMod * 0.85));
        twoProb = Math.min(0.68, Math.max(0.38, fgBase + 0.05));
        threeShare = Math.min(0.54, Math.max(0.08, (isBig ? 0.15 : 0.34) + schemeThreeMod));
        const tmAstScale = 1 + (astChemMult - 1) * 0.55;

        reb = Math.max(0, Math.round((ovrDelta * (isBig ? 0.31 : 0.15) * mFac + schemeRebBoost) + randNormal() * 2.4));
        ast = Math.max(0, Math.round((ovrDelta * (isGuard ? 0.25 : 0.11) * mFac * tmAstScale) + randNormal() * 2.2));
        stl = Math.max(0, Math.round((0.45 + (p.ovr - 72) * 0.028) * mFac + (Math.random() * 1.2 - 0.5)));
        blk = Math.max(0, Math.round(((isBig ? 0.95 : 0.22) + (p.ovr - 75) * 0.026) * mFac + (Math.random() * 1.0 - 0.45)));
      }

      // Exact integer box score decomposition: pts === tpm * 3 + twoM * 2 + ftm strictly
      let ftm = pPts > 0
        ? Math.min(Math.floor(pPts * 0.32), Math.max(0, Math.round(pPts * (0.14 + Math.random() * 0.11))))
        : 0;
      const fgPts = Math.max(0, pPts - ftm);
      const tpm = Math.min(Math.floor(fgPts / 3), Math.max(0, Math.round((fgPts * threeShare) / 3 + (Math.random() * 0.8 - 0.35))));
      const remAfter3 = fgPts - tpm * 3;
      const twoM = Math.floor(remAfter3 / 2);
      if (remAfter3 % 2 === 1) ftm += 1;

      const fgm = tpm + twoM;
      const tpa = tpm === 0
        ? (min >= 10 && Math.random() < threeShare * 1.3 ? 1 + Math.floor(Math.random() * 2) : 0)
        : Math.max(tpm, Math.round(tpm / tpProb + (Math.random() * 1.4 - 0.6)));
      const twoA = twoM === 0
        ? (min >= 10 && Math.random() < 0.55 ? 1 : 0)
        : Math.max(twoM, Math.round(twoM / twoProb + (Math.random() * 1.6 - 0.65)));
      const fga = tpa + twoA;
      const pts = tpm * 3 + twoM * 2 + ftm;

      if (p.isUser) {
        const painTov = userPlayingHurt ? 0.45 : 0;
        tov = Math.max(0, Math.round((1.1 + fga * 0.07 + ast * 0.17 - (a.playmaking - 68) * 0.025 + bFx.tov + tovChemMod + painTov) + (Math.random() * 1.2 - 0.6)));
      } else {
        tov = Math.max(0, Math.round((0.7 + ast * 0.19 + fga * 0.055 + tovChemMod * 0.55) + (Math.random() * 1.1 - 0.55)));
      }

      return {
        id: p.id,
        name: p.name,
        pos: p.pos,
        ovr: p.ovr,
        isUser: !!p.isUser,
        min, pts, reb, ast, stl, blk, fgm, fga, tpm, tpa, ftm, tov
      };
    });

    const totalPts = lines.reduce((acc, x) => acc + x.pts, 0);
    return { lines, totalPts };
  };

  const isUserHome = !isFiba && !isAllStar && !!userSide && meta.homeSide === userSide;
  const homeArenaMetrics = isUserHome
    ? evaluateArenaMetrics(state, { isRivalry: !!rivalry, isPlayoff, isPlayIn: !!meta.isPlayIn })
    : null;
  const aiHomeBoost = isPlayoff ? 2.45 : (meta.isPlayIn ? 2.15 : 2.05);
  const homeBoostA = meta.homeSide === 'A'
    ? (isUserHome && userSide === 'A' ? homeArenaMetrics.homeOvrBoost : aiHomeBoost)
    : 0;
  const homeBoostB = meta.homeSide === 'B'
    ? (isUserHome && userSide === 'B' ? homeArenaMetrics.homeOvrBoost : aiHomeBoost)
    : 0;
  const rA = (teamA.ovrOverride || getTeamOVR(state, teamA)) + homeBoostA;
  const rB = (teamB.ovrOverride || getTeamOVR(state, teamB)) + homeBoostB;
  const sideA = simSide(teamA.roster, userSide === 'A', rA, rB);
  const sideB = simSide(teamB.roster, userSide === 'B', rB, rA);

  // 4th-quarter Chemistry + Coach Scheme Clutch Modifier in close games (<= 6 pts regular / <= 8 pts playoffs)
  let q4BonusA = 0;
  let q4BonusB = 0;
  const creditClutchBucket = (sideObj, preferUser = false) => {
    const target = (preferUser && sideObj.lines.find((l) => l.isUser)) || sideObj.lines[0];
    if (!target) return;
    target.pts += 2;
    target.fgm += 1;
    target.fga += 1;
    sideObj.totalPts += 2;
  };

  const combinedClutch = (chem ? chem.clutchMod : 0) + (activeScheme ? activeScheme.clutchMod : 0);
  if (userSide && !isFiba && !isAllStar && combinedClutch !== 0) {
    const scoreGap = Math.abs(sideA.totalPts - sideB.totalPts);
    const isCrunchTime = scoreGap <= (isPlayoff || meta.isPlayIn ? 8 : 6);
    if (isCrunchTime) {
      const userObj = userSide === 'A' ? sideA : sideB;
      const oppObj = userSide === 'A' ? sideB : sideA;
      if (combinedClutch > 0) {
        if (Math.random() < Math.min(0.65, combinedClutch * 0.24)) {
          creditClutchBucket(userObj, !userSittingOut && !coachMode && Math.random() < 0.55);
          if (userSide === 'A') q4BonusA += 2;
          else q4BonusB += 2;
        }
        if (combinedClutch >= 2.0 && scoreGap <= 4 && Math.random() < 0.24) {
          creditClutchBucket(userObj, false);
          if (userSide === 'A') q4BonusA += 2;
          else q4BonusB += 2;
        }
      } else {
        if (Math.random() < Math.min(0.62, Math.abs(combinedClutch) * 0.26)) {
          creditClutchBucket(oppObj, false);
          if (userSide === 'A') q4BonusB += 2;
          else q4BonusA += 2;
        }
        if (combinedClutch <= -2.0 && scoreGap <= 4 && Math.random() < 0.24) {
          creditClutchBucket(oppObj, false);
          if (userSide === 'A') q4BonusB += 2;
          else q4BonusA += 2;
        }
      }
    }
  }

  // Break ties cleanly while maintaining exact fgm/fga/pts accounting
  if (sideA.totalPts === sideB.totalPts) {
    const clutchEdgeA = userSide
      ? (userSide === 'A' ? combinedClutch : -combinedClutch) * 0.04
      : 0;
    const boostA = Math.random() < Math.min(0.85, Math.max(0.15, 0.5 + (rA - rB) * 0.02 + clutchEdgeA));
    const pick = boostA ? sideA : sideB;
    creditClutchBucket(pick, false);
    if (boostA) q4BonusA += 2;
    else q4BonusB += 2;
  }

  return {
    id: `g_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    label: meta.label || 'NBA Game',
    type: meta.type || (isFiba ? 'fiba' : (isAllStar ? 'allstar' : (meta.isPlayIn ? 'playin' : (isPlayoff ? 'playoff' : 'nba')))),
    isPlayoff,
    isPlayIn: !!meta.isPlayIn,
    isAllStar,
    isFiba,
    isCoachGame: !!(coachMode && userSide),
    coachScheme: coachMode && activeScheme ? activeScheme.name : null,
    isRivalry: !!rivalry,
    rivalryLevel: rivalry ? rivalry.levelName : null,
    rivalryIntensity: rivalry ? rivalry.intensity : 0,
    ticketDemandBoost: rivalry ? (rivalry.ticketDemandBoost || RIVALRY_DEMAND_BOOST) : 0,
    homeSide: meta.homeSide || null,
    isUserHome,
    arenaSnap: homeArenaMetrics
      ? {
          attendancePct: homeArenaMetrics.attendancePct,
          totalSold: homeArenaMetrics.totalSold,
          grossRevenue: homeArenaMetrics.grossRevenue,
          homeOvrBoost: homeArenaMetrics.homeOvrBoost,
          atmosphereLabel: homeArenaMetrics.atmosphereLabel
        }
      : null,
    userSide: userSide || null,
    userDnp: !!userSittingOut,
    userPlayingHurt: !!userPlayingHurt,
    a: {
      id: teamA.id,
      name: teamA.fullName || `${teamA.city} ${teamA.name}`,
      score: sideA.totalPts,
      q: splitQuarters(sideA.totalPts, q4BonusA),
      lines: sideA.lines,
      dnp: collectDnp(teamA.roster, userSide === 'A')
    },
    b: {
      id: teamB.id,
      name: teamB.fullName || `${teamB.city} ${teamB.name}`,
      score: sideB.totalPts,
      q: splitQuarters(sideB.totalPts, q4BonusB),
      lines: sideB.lines,
      dnp: collectDnp(teamB.roster, userSide === 'B')
    }
  };
}

/**
 * Ultra-fast AI-vs-AI stat tracking (top 4 healthy rotation scorers per team)
 * so +1G / +5G / +15G / Season execute in milliseconds while excluding injured players.
 */
export function fastSimAIStats(team) {
  const healthy = team.roster.filter((p) => !isPlayerInjured(p));
  const pool = healthy.length > 0 ? healthy : team.roster;
  const limit = Math.min(4, pool.length);
  const usages = [1.0, 0.80, 0.64, 0.52];
  for (let idx = 0; idx < limit; idx++) {
    const p = pool[idx];
    const usage = usages[idx];
    const pts = Math.max(5, Math.round(((p.ovr - 62) * 0.90 * usage) + (Math.random() * 10 - 5)));
    const reb = (p.pos === 'C' || p.pos === 'PF')
      ? Math.max(3, Math.round((p.ovr - 66) * 0.34 + Math.random() * 4))
      : Math.max(1, Math.round((p.ovr - 68) * 0.17 + Math.random() * 3.5));
    const ast = p.pos === 'PG'
      ? Math.max(2, Math.round((p.ovr - 66) * 0.29 + Math.random() * 4))
      : Math.max(1, Math.round((p.ovr - 70) * 0.15 + Math.random() * 2.5));
    p.gp++;
    p.pts += pts;
    p.reb += reb;
    p.ast += ast;
  }
}

export function fastSimAIGame(state, teamA, teamB) {
  const rA = getTeamOVR(state, teamA);
  const rB = getTeamOVR(state, teamB);
  const probA = Math.min(0.86, Math.max(0.14, 0.5 + (rA - rB) * 0.030 + 0.02));
  return Math.random() < probA;
}

export function applyBoxToSeasonStats(team, lines, isRegularSeason) {
  if (!isRegularSeason) return;
  lines.forEach((l) => {
    if (l.isUser) return;
    const p = team.roster.find((x) => x.id === l.id);
    if (p) {
      p.gp++;
      p.min += l.min;
      p.pts += l.pts;
      p.reb += l.reb;
      p.ast += l.ast;
      p.stl += l.stl;
      p.blk += l.blk;
    }
  });
}

// ================================================================
// DYNAMIC MOMENTARY SPONSORSHIP ENGINE
// ================================================================

export function spawnSponsorOffer(state, triggerReason = 'Market Inquiry', hooks = null) {
  if (!Array.isArray(state.activeSponsors)) state.activeSponsors = [];
  if (!Array.isArray(state.sponsorOffers)) state.sponsorOffers = [];
  if (state.sponsorOffers.length >= MAX_PENDING_OFFERS) return null;

  const ovr = getPlayerOVR(state);
  const fans = state.fans || 0;
  const activeCats = new Set(state.activeSponsors.map((s) => s.cat));
  const pendingBrandIds = new Set(state.sponsorOffers.map((o) => o.brandId));
  const pendingCats = new Set(state.sponsorOffers.map((o) => o.cat));

  // Filter brands eligible by OVR/fans (allow slightly aspirational stretch during Playoffs/All-Star)
  const hypeBoost = /All-Star|Playoff|35\+|Championship/i.test(triggerReason) ? 1.2 : 1.0;
  let candidates = SPONSOR_POOL.filter((b) =>
    ovr + (hypeBoost > 1 ? 2 : 0) >= b.minOvr &&
    fans * hypeBoost >= b.minFans * 0.7 &&
    !activeCats.has(b.cat) &&
    !pendingBrandIds.has(b.id) &&
    !pendingCats.has(b.cat)
  );

  // Fallback to entry-level brand if rookie hasn't met fan thresholds yet
  if (candidates.length === 0) {
    candidates = SPONSOR_POOL.filter((b) =>
      b.minOvr <= Math.max(74, ovr + 1) &&
      !activeCats.has(b.cat) &&
      !pendingBrandIds.has(b.id)
    );
  }
  if (candidates.length === 0) return null;

  // Prefer higher-tier brands matching the player's current stature
  candidates.sort((a, b) => (b.minOvr - a.minOvr) + (Math.random() * 8 - 4));
  const brand = candidates[Math.floor(Math.random() * Math.min(3, candidates.length))];

  // Pick a dynamic contract structure
  const roll = Math.random();
  let dealType, durationGames, perGameMult, bonusMult, compMult, expiresIn;
  if (brand.prestige && ovr >= brand.minOvr && roll < 0.48) {
    dealType = 'Signature Multi-Year';
    durationGames = 110 + Math.floor(Math.random() * 42); // ~1.5-2 seasons
    perGameMult = 1.12;
    bonusMult = 1.25;
    compMult = 1.35;
    expiresIn = 9;
  } else if (roll < 0.42) {
    dealType = 'Flash Campaign';
    durationGames = 18 + Math.floor(Math.random() * 10); // 18-27 games
    perGameMult = 0.85;
    bonusMult = 1.30;
    compMult = 0.70;
    expiresIn = 6;
  } else if (roll < 0.78) {
    dealType = 'Half-Season Deal';
    durationGames = 36 + Math.floor(Math.random() * 14); // 36-49 games
    perGameMult = 1.0;
    bonusMult = 1.0;
    compMult = 0.95;
    expiresIn = 8;
  } else {
    dealType = 'Season Ambassador';
    durationGames = 72 + Math.floor(Math.random() * 16); // ~1 full season
    perGameMult = 1.05;
    bonusMult = 0.90;
    compMult = 1.20;
    expiresIn = 9;
  }

  const starScale = 1 + Math.max(0, ovr - brand.minOvr) * 0.045 + Math.min(0.35, Math.log10(Math.max(1000, fans / Math.max(1000, brand.minFans))) * 0.14);
  const variance = 0.90 + Math.random() * 0.22;
  const roundK = (v) => Math.max(1000, Math.round(v / 500) * 500);

  const offer = {
    id: `off_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    brandId: brand.id,
    name: brand.name,
    cat: brand.cat,
    desc: brand.desc,
    dealType,
    triggerReason,
    perGame: roundK(brand.basePerGame * perGameMult * starScale * variance),
    fansGame: Math.round(brand.baseFans * (0.9 + Math.random() * 0.25)),
    bonus: roundK(brand.baseBonus * bonusMult * starScale * variance),
    completionBonus: roundK(brand.baseBonus * compMult * starScale * variance),
    durationGames,
    expiresIn
  };

  state.sponsorOffers.unshift(offer);
  if (hooks && hooks.addNews && /All-Star|Playoff|35\+/.test(triggerReason)) {
    hooks.addNews(`Endorsement Offer: ${offer.name} pitched a ${offer.durationGames}G ${offer.dealType} (${triggerReason}).`);
  }
  return offer;
}

export function tickSponsorsPerGame(state, uLine, hooks = {}) {
  if (!Array.isArray(state.activeSponsors)) state.activeSponsors = [];
  if (!Array.isArray(state.sponsorOffers)) state.sponsorOffers = [];
  if (typeof state.sponsorCooldown !== 'number') state.sponsorCooldown = 8;

  // 1. Tick down active time-limited contracts
  const stillActive = [];
  for (const deal of state.activeSponsors) {
    deal.gamesLeft = Math.max(0, (deal.gamesLeft || 1) - 1);
    if (deal.gamesLeft <= 0) {
      const comp = deal.completionBonus || 0;
      if (comp > 0) state.cash += comp;
      if (hooks.addNews) {
        hooks.addNews(`Endorsement Completed: ${deal.name} contract finished${comp > 0 ? ` (+$${fmt(comp)} completion bonus)` : ''}.`);
      }
      if (hooks.toast) {
        hooks.toast(`${deal.name} deal completed! +$${fmt(comp)} bonus (slot open).`);
      }
    } else {
      stillActive.push(deal);
    }
  }
  state.activeSponsors = stillActive;

  // 2. Decay momentary incoming offers (disappear if ignored)
  const stillOpen = [];
  for (const off of state.sponsorOffers) {
    off.expiresIn = Math.max(0, (off.expiresIn || 1) - 1);
    if (off.expiresIn > 0) {
      stillOpen.push(off);
    }
  }
  state.sponsorOffers = stillOpen;

  // 3. Dynamic incoming offer triggers
  state.sponsorCooldown = Math.max(0, state.sponsorCooldown - 1);
  if (uLine && uLine.pts >= 35 && state.sponsorOffers.length < MAX_PENDING_OFFERS && Math.random() < 0.45) {
    spawnSponsorOffer(state, `${uLine.pts}-PT Spotlight`, hooks);
    state.sponsorCooldown = Math.max(state.sponsorCooldown, 10);
  } else if (state.sponsorCooldown <= 0 && state.sponsorOffers.length < MAX_PENDING_OFFERS) {
    const trigger = state.activeSponsors.length === 0 ? 'Agent Pitch' : 'Market Inquiry';
    spawnSponsorOffer(state, trigger, hooks);
    state.sponsorCooldown = 11 + Math.floor(Math.random() * 8); // Every 11-18 games
  }
}

export function acceptSponsorOffer(state, offerId, hooks = {}) {
  if (!Array.isArray(state.activeSponsors)) state.activeSponsors = [];
  if (!Array.isArray(state.sponsorOffers)) state.sponsorOffers = [];

  const idx = state.sponsorOffers.findIndex((o) => o.id === offerId);
  if (idx < 0) return { ok: false, message: 'Offer is no longer available.' };
  const off = state.sponsorOffers[idx];

  if (state.activeSponsors.length >= MAX_ACTIVE_SPONSORS) {
    return { ok: false, message: `All ${MAX_ACTIVE_SPONSORS} endorsement slots are full — wait for a deal to expire.` };
  }
  if (state.activeSponsors.some((s) => s.cat === off.cat)) {
    return { ok: false, message: `You already have an active ${off.cat} endorsement.` };
  }

  state.sponsorOffers.splice(idx, 1);
  state.cash += off.bonus;
  state.activeSponsors.push({
    id: `deal_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    brandId: off.brandId,
    name: off.name,
    cat: off.cat,
    desc: off.desc,
    dealType: off.dealType,
    perGame: off.perGame,
    fansGame: off.fansGame,
    bonus: off.bonus,
    completionBonus: off.completionBonus,
    totalGames: off.durationGames,
    gamesLeft: off.durationGames,
    signedSeason: state.seasonNum || 1
  });

  if (hooks.addNews) {
    hooks.addNews(`${state.player.name} signed a ${off.durationGames}G ${off.dealType} with ${off.name} (+$${fmt(off.bonus)} signing bonus).`);
  }
  return { ok: true, message: `Signed ${off.name} (${off.durationGames}G) • +$${fmt(off.bonus)} bonus` };
}

export function declineSponsorOffer(state, offerId) {
  if (!Array.isArray(state.sponsorOffers)) return false;
  const idx = state.sponsorOffers.findIndex((o) => o.id === offerId);
  if (idx < 0) return false;
  state.sponsorOffers.splice(idx, 1);
  return true;
}

/**
 * Records user stats, career totals, Box Logs, cash, fans, TP, chemistry, and dynamic sponsors.
 * Safely supports userSide === 'A' | 'B' AND spectated games (userSide === null).
 */
export function recordUserFromBox(state, box, addNews, toast = null) {
  // Always record box score in Box Logs (keep latest 30 so FIBA + Playoffs + NBA history stays accessible)
  state.gameLogs.unshift(box);
  if (state.gameLogs.length > 30) state.gameLogs.pop();

  if (!box.userSide) return null;

  const p = state.player;
  const mySide = box.userSide === 'A' ? box.a : box.b;
  const oppSide = box.userSide === 'A' ? box.b : box.a;
  const uLine = mySide.lines.find((l) => l.isUser);
  const won = mySide.score > oppSide.score;
  const isRegularNba = !box.isPlayoff && !box.isPlayIn && !box.isAllStar && !box.isFiba;
  const isOfficialNba = !box.isFiba && !box.isAllStar;
  const mult = box.isFiba ? 1.35 : (box.isPlayoff ? 1.35 : (box.isPlayIn ? 1.25 : (box.isAllStar ? 1.45 : 1.0)));

  // User sat out (DNP - Injured) OR Head Coach & GM Mode: never touch player GP/averages; process Coach W-L, salary, home gate, rivalries, chemistry, & sponsors
  if (!uLine) {
    if ((box.userDnp || box.isCoachGame) && isOfficialNba) {
      if (box.isCoachGame && state.coach && state.coach.stats) {
        if (isRegularNba) {
          if (won) state.coach.stats.wins++;
          else state.coach.stats.losses++;
        } else {
          if (won) state.coach.stats.playoffWins++;
          else state.coach.stats.playoffLosses++;
        }
      }
      state.cash += Math.floor(getNetPayPerGame(state) * mult);
      if (state.duoWorkoutCooldown > 0) {
        state.duoWorkoutCooldown = Math.max(0, state.duoWorkoutCooldown - 1);
      }
      const isRivalry = !!box.isRivalry || !!getActiveRivalry(state, mySide.id, oppSide.id);
      let arenaFanMult = 1.0;
      if (box.isUserHome) {
        const arenaRes = processHomeGameArenaRevenue(state, {
          isRivalry,
          isPlayoff: box.isPlayoff,
          isPlayIn: box.isPlayIn,
          oppId: oppSide.id,
          label: box.label
        });
        arenaFanMult = Math.max(0.75, 1 + (arenaRes.fanGrowthMod || 0));
      }
      if (box.isCoachGame) {
        const sponsorFans = getActiveSponsorFansPerGame(state);
        const coachFans = Math.floor(((won ? 320 : 85) + sponsorFans) * mult * (isRivalry ? RIVALRY_FANS_MULT : 1) * arenaFanMult);
        state.fans += coachFans;
      }
      recordRivalryGameResult(
        state,
        won ? mySide.id : oppSide.id,
        won ? oppSide.id : mySide.id,
        box.isPlayoff || box.isPlayIn
      );
      applyPostGameChemistry(state, won, null, oppSide.id, isRivalry);
      tickSponsorsPerGame(state, null, { addNews, toast });
    }
    return null;
  }

  if (isRegularNba) {
    p.seasonStats.gp++;
    p.seasonStats.min += uLine.min;
    p.seasonStats.pts += uLine.pts;
    p.seasonStats.reb += uLine.reb;
    p.seasonStats.ast += uLine.ast;
    p.seasonStats.stl += uLine.stl;
    p.seasonStats.blk += uLine.blk;
    p.seasonStats.fgm += uLine.fgm;
    p.seasonStats.fga += uLine.fga;
    p.seasonStats.tpm += uLine.tpm;
    p.seasonStats.tpa += uLine.tpa;
    p.seasonStats.tov += uLine.tov;
  }

  if (isOfficialNba) {
    p.careerStats.gp++;
    p.careerStats.pts += uLine.pts;
    p.careerStats.reb += uLine.reb;
    p.careerStats.ast += uLine.ast;
    p.peakOvr = Math.max(p.peakOvr || 0, getPlayerOVR(state));
  }

  // Earnings, Home Gate Revenue, Fans & Training XP
  const bFx = getAllBadgeEffects(p.attrs, p.inheritedBadgeId);

  if (!box.isFiba && !box.isAllStar) {
    state.cash += Math.floor(getNetPayPerGame(state) * mult);
  }

  const isRivalry = isOfficialNba && (!!box.isRivalry || !!getActiveRivalry(state, mySide.id, oppSide.id));
  const rivFanMult = isRivalry ? RIVALRY_FANS_MULT : 1.0;

  let arenaFanMult = 1.0;
  if (isOfficialNba && box.isUserHome) {
    const arenaRes = processHomeGameArenaRevenue(state, {
      isRivalry,
      isPlayoff: box.isPlayoff,
      isPlayIn: box.isPlayIn,
      oppId: oppSide.id,
      label: box.label
    });
    arenaFanMult = Math.max(0.75, 1 + (arenaRes.fanGrowthMod || 0));
  }

  const sponsorFans = getActiveSponsorFansPerGame(state);
  const editorialLv = Math.min(MAX_BRAND_LEVEL, state.brand.editorial || 1);
  const perfFans = Math.floor(
    (uLine.pts * 14 + (won ? 160 : 45) + bFx.fans * 0.85 + (getPlayerOVR(state) >= 85 ? 360 : 0)) *
    (state.brand.unlocked ? (1 + (editorialLv - 1) * 0.16) : 1)
  );
  const extraFans = box.isFiba ? 1100 : (box.isAllStar ? 3000 : sponsorFans);
  state.fans += Math.floor((perfFans + extraFans) * mult * rivFanMult * arenaFanMult);

  const analyticsLv = Math.min(MAX_STAFF_LEVEL, state.staff.analytics || 1);
  const medicalLv = Math.min(MAX_STAFF_LEVEL, state.staff.medical || 1);
  const staffTpMult = 1 + (analyticsLv - 1) * 0.08 + (medicalLv - 1) * 0.05;
  const earnedTp = Math.round(
    (6 + uLine.pts * 0.19 + (uLine.reb + uLine.ast) * 0.22 + (uLine.stl + uLine.blk) * 0.40 + (won ? 2.5 : 0)) *
    staffTpMult * mult
  );
  state.tp += earnedTp;

  if (isOfficialNba) {
    if (state.duoWorkoutCooldown > 0) {
      state.duoWorkoutCooldown = Math.max(0, state.duoWorkoutCooldown - 1);
    }
    recordRivalryGameResult(
      state,
      won ? mySide.id : oppSide.id,
      won ? oppSide.id : mySide.id,
      box.isPlayoff || box.isPlayIn
    );
    applyPostGameChemistry(state, won, uLine, oppSide.id, isRivalry);
    if (uLine.pts >= 45 && addNews) {
      addNews(`${p.name} erupted for ${uLine.pts} PTS vs ${oppSide.id}!`);
    }
    tickSponsorsPerGame(state, uLine, { addNews, toast });
  }

  return uLine;
}

/**
 * Seasonal Fashion Drop progression:
 * - Enforces a fixed 18-game retail window with fan/supply-driven sell-through demand
 * - Triggers 25-game studio cooldown after sellout or seasonal clearance (45% markdown on unsold stock)
 * - Prevents infinite drop-after-drop money farming
 */
export function advanceBrandPerGame(state, toast) {
  const b = state.brand;
  if (!b || !b.unlocked) return;

  if (!b.activeDrop) {
    if (b.dropCooldown > 0) {
      b.dropCooldown = Math.max(0, b.dropCooldown - 1);
    }
    return;
  }

  const d = b.activeDrop;
  const windowGames = d.windowGames || 18;
  if (typeof d.gamesLeft !== 'number') d.gamesLeft = windowGames;
  d.gamesLeft = Math.max(0, d.gamesLeft - 1);

  const supplyLv = Math.min(MAX_BRAND_LEVEL, b.supply || 1);
  const editorialLv = Math.min(MAX_BRAND_LEVEL, b.editorial || 1);
  const fanRatio = Math.min(1.45, Math.max(0.58, Math.sqrt(Math.max(15000, state.fans) / Math.max(60000, d.reqFans || 150000))));
  const supplyFactor = 0.68 + (supplyLv - 1) * 0.16;
  const marketRoll = 0.72 + Math.random() * 0.54;
  const basePerGame = d.units / windowGames;
  const soldNow = Math.min(d.units - d.sold, Math.max(1, Math.round(basePerGame * fanRatio * supplyFactor * marketRoll)));

  const unitRetail = d.price * getBrandPriceMult(state);
  if (soldNow > 0) {
    d.sold += soldNow;
    const rev = Math.floor(soldNow * unitRetail);
    state.cash += rev;
    b.totalRevenue += rev;
  }

  if (d.sold >= d.units) {
    const bonus = Math.floor(d.units * unitRetail * 0.10);
    const hype = Math.floor(d.hypeGain * (1 + (editorialLv - 1) * 0.18));
    state.cash += bonus;
    state.fans += hype;
    b.totalRevenue += bonus;
    b.totalSoldOut++;
    b.activeDrop = null;
    b.dropCooldown = DROP_COOLDOWN_GAMES;
    if (toast) toast(`${d.name} SOLD OUT! +$${fmt(bonus)} bonus & +${fmt(hype)} fans (${DROP_COOLDOWN_GAMES}G studio cooldown)`);
  } else if (d.gamesLeft <= 0) {
    const unsold = Math.max(0, d.units - d.sold);
    const clearanceRev = Math.floor(unsold * d.price * 0.45);
    const sellPct = Math.round((d.sold / Math.max(1, d.units)) * 100);
    const partialHype = Math.floor(d.hypeGain * (sellPct / 100) * 0.5);
    state.cash += clearanceRev;
    state.fans += partialHype;
    b.totalRevenue += clearanceRev;
    b.activeDrop = null;
    b.dropCooldown = DROP_COOLDOWN_GAMES;
    if (toast) toast(`${d.name} window closed (${sellPct}% full-price) — cleared remainder for +$${fmt(clearanceRev)}`);
  }
}
