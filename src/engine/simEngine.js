import { calcPlayerOVR } from '../data/archetypes.js';
import { SPONSORS, getAllBadgeEffects, fmt } from '../data/badges.js';

export function getPlayerOVR(state) {
  return calcPlayerOVR(state.player.attrs, state.player.pos);
}

export function getMyTeam(state) {
  return state.league.find((t) => t.id === state.player.teamId) || state.league[0];
}

export function getTeamPayroll(state, team) {
  let sum = team.roster.reduce((acc, p) => acc + (p.salary || 0), 0);
  if (team.id === state.player.teamId) {
    sum += state.player.contract.annual;
  }
  return sum;
}

export function getPlayerRoleAndMinutes(state) {
  const ovr = getPlayerOVR(state);
  const team = getMyTeam(state);
  const bestAtPos = team.roster
    .filter((p) => p.pos === state.player.pos)
    .reduce((m, p) => Math.max(m, p.ovr), 74);
  const teamBest = team.roster.reduce((m, p) => Math.max(m, p.ovr), 76);

  if (ovr >= Math.max(85, teamBest)) return { role: 'FRANCHISE STAR', mpg: 37 };
  if (ovr >= bestAtPos - 1 || ovr >= 80) return { role: 'STARTER', mpg: 33 };
  if (ovr >= 75) return { role: 'SIXTH MAN', mpg: 26 };
  return { role: 'BENCH', mpg: 18 };
}

export function getTeamOVR(state, team) {
  const ovrs = team.roster.map((p) => p.ovr);
  if (team.id === state.player.teamId) {
    ovrs.push(getPlayerOVR(state));
  }
  ovrs.sort((a, b) => b - a);
  const top = ovrs.slice(0, 9);
  const weights = [0.24, 0.19, 0.14, 0.12, 0.10, 0.08, 0.06, 0.04, 0.03];
  let score = 0;
  top.forEach((v, i) => {
    score += v * (weights[i] || 0.02);
  });
  if (team.id === state.player.teamId) {
    const bFx = getAllBadgeEffects(state.player.attrs);
    score += (state.chemistry - 72) * 0.035;
    score += (state.staff.coach - 1) * 0.55;
    score += Math.min(1.5, bFx.teamBoost * 0.6);
  }
  return Math.min(96, Math.round(score * 10) / 10);
}

export function hasInfluence(state) {
  return getPlayerOVR(state) >= 85 || state.player.careerStats.allStars >= 1 || state.seasonNum >= 4;
}

export function hasFullControl(state) {
  return (getPlayerOVR(state) >= 90 && state.cash >= 25000000) || state.player.careerStats.rings >= 1;
}

export function getBrandPriceMult(state) {
  const b = state.brand;
  return (1 + (b.design - 1) * 0.18) * (1 + Math.log10(Math.max(1000, state.fans)) * 0.08);
}

export function getFlagshipPerGame(state) {
  const b = state.brand;
  if (!b.unlocked || b.flagships <= 0) return 0;
  return Math.floor(18000 * Math.pow(1.52, Math.min(7, b.flagships - 1)) * (1 + (b.design - 1) * 0.12));
}

export function getBrandValuation(state) {
  const b = state.brand;
  if (!b.unlocked) return 0;
  return Math.floor(
    250000 +
    b.totalRevenue * 1.6 +
    b.flagships * 4000000 +
    (b.design + b.supply + b.editorial) * 600000 +
    state.fans * 1.2
  );
}

export function getNetPayPerGame(state) {
  const salaryGame = Math.floor((state.player.contract.annual * 0.42) / 82);
  const sponsorGame = SPONSORS
    .filter((sp) => state.sponsors.includes(sp.id))
    .reduce((a, sp) => a + sp.perGame, 0);
  const flagshipGame = state.brand.unlocked ? getFlagshipPerGame(state) : 0;
  return salaryGame + sponsorGame + flagshipGame;
}

export function getAttrCost(state, key) {
  const v = state.player.attrs[key];
  if (v >= 99) return { tp: Infinity, cash: Infinity };
  const d = Math.max(0, v - 64);
  return {
    tp: Math.round(38 + Math.pow(d, 1.44) * 2.5),
    cash: Math.round(10000 * Math.pow(1.125, Math.max(0, v - 65)))
  };
}

export function getBrandUpgradeCost(state, key) {
  const lvl = state.brand[key];
  const bases = { design: 180000, supply: 160000, editorial: 210000, flagships: 1200000 };
  const exp = key === 'flagships' ? 2.25 : 1.95;
  return Math.floor(bases[key] * Math.pow(exp, key === 'flagships' ? lvl : lvl - 1));
}

export function getStaffCost(state, key) {
  return Math.floor(2500000 * Math.pow(2.1, state.staff[key] - 1));
}

/**
 * ROTATION ROOT-CAUSE FIX (INVARIANT 2.1):
 * Always places the user player into the active 10-man rotation FIRST
 * before filling the remaining 9 roster spots with top AI teammates.
 * Works identically across NBA regular season, All-Star, Play-In, Playoffs, and FIBA.
 */
export function buildRotation(roster, includeUser, userMpg, player, userOvr) {
  const aiSorted = (roster || [])
    .filter((p) => p && !p.isUser && p.id !== 'USER')
    .map((p) => ({ ...p, isUser: false }))
    .sort((a, b) => b.ovr - a.ovr);

  if (includeUser && player) {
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
 */
function splitQuarters(tot) {
  const minQ = Math.max(4, Math.floor(tot * 0.14));
  let q1 = Math.max(minQ, Math.round(tot * (0.22 + Math.random() * 0.06)));
  let q2 = Math.max(minQ, Math.round(tot * (0.22 + Math.random() * 0.06)));
  let q3 = Math.max(minQ, Math.round(tot * (0.22 + Math.random() * 0.06)));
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
 * so win rates, team scores, and individual stats stay strictly realistic across all eras.
 */
export function simulateDetailedBoxScore(state, teamA, teamB, userSide, meta = {}) {
  const isFiba = !!meta.isFiba;
  const isAllStar = !!meta.isAllStar;
  const totalMin = isFiba ? 200 : 240;
  const userOvr = getPlayerOVR(state);
  const { mpg } = getPlayerRoleAndMinutes(state);
  const bFx = getAllBadgeEffects(state.player.attrs);

  const simSide = (roster, isUserSide, teamStrength, oppStrength) => {
    let uMpg = mpg;
    if (isFiba) uMpg = Math.min(34, Math.max(16, Math.round(mpg * 0.88)));
    if (isAllStar) uMpg = meta.userStarter ? 28 : 22;

    const rot = buildRotation(roster, isUserSide, uMpg, state.player, userOvr);
    const mins = allocateMinutes(rot, totalMin, uMpg, isFiba);

    // Shared team scoring budget calibrated to realistic NBA / All-Star / FIBA scores & win probabilities
    const strDiff = Math.max(-10, Math.min(10, teamStrength - oppStrength));
    const targetTeamPts = isFiba
      ? Math.max(60, Math.min(112, Math.round(84 + strDiff * 0.65 + randNormal() * 11.8)))
      : (isAllStar
        ? Math.max(136, Math.min(196, Math.round(164 + strDiff * 0.45 + randNormal() * 14)))
        : Math.max(86, Math.min(142, Math.round(113 + strDiff * 0.52 + randNormal() * 15.2))));

    // Compute normalized offensive usage shares on one common OVR scale (prevents additive team score inflation)
    const a = state.player.attrs;
    const shares = rot.map((p, idx) => {
      const min = mins[idx] || 6;
      const mFac = min / (isFiba ? 30 : 36);
      const basePower = p.isUser
        ? Math.max(4.0, (userOvr - 66) * 0.90 + (a.shooting + a.finishing - 140) * 0.11 + Math.min(3.6, bFx.ppg * 0.50))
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
        const fgBase = Math.min(0.60, Math.max(0.40, 0.42 + (a.shooting * 0.45 + a.finishing * 0.55 - 66) * 0.0038 + bFx.fgPct * 0.75));
        tpProb = Math.min(0.48, Math.max(0.26, 0.29 + (a.shooting - 66) * 0.0045 + bFx.fgPct * 0.4));
        twoProb = Math.min(0.65, fgBase + 0.06);
        threeShare = a.shooting >= 84 ? 0.39 : (a.shooting >= 74 ? 0.27 : 0.11);

        const rawReb = isBig
          ? (((a.intDef - 60) * 0.20 + (a.athleticism - 60) * 0.09 + 2.4) * mFac + bFx.rpg * 0.65)
          : (((a.intDef - 55) * 0.09 + (a.athleticism - 60) * 0.08 + 1.6) * mFac + bFx.rpg * 0.55);
        const rawAst = isGuard
          ? (((a.playmaking - 62) * 0.24 + 1.8) * mFac + bFx.apg * 0.70)
          : (((a.playmaking - 62) * 0.14 + 0.9) * mFac + bFx.apg * 0.55);

        reb = Math.max(0, Math.round(rawReb + randNormal() * (isBig ? 2.9 : 2.1)));
        ast = Math.max(0, Math.round(rawAst + randNormal() * (isGuard ? 2.7 : 1.8)));
        stl = Math.max(0, Math.round(((a.perimDef - 64) * 0.05 * mFac + bFx.spg * 0.8) + (Math.random() * 1.4 - 0.55)));
        blk = Math.max(0, Math.round(((a.intDef - 65) * (isBig ? 0.068 : 0.02) * mFac + bFx.bpg * 0.8) + (Math.random() * 1.3 - 0.55)));
      } else {
        const ovrDelta = Math.max(2, p.ovr - 64);
        const fgBase = Math.min(0.56, 0.42 + (p.ovr - 70) * 0.0035);
        tpProb = Math.min(0.44, 0.32 + (p.ovr - 72) * 0.003);
        twoProb = Math.min(0.62, fgBase + 0.05);
        threeShare = isBig ? 0.15 : 0.34;

        reb = Math.max(0, Math.round((ovrDelta * (isBig ? 0.31 : 0.15) * mFac) + randNormal() * 2.4));
        ast = Math.max(0, Math.round((ovrDelta * (isGuard ? 0.25 : 0.11) * mFac) + randNormal() * 2.2));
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
        tov = Math.max(0, Math.round((1.1 + fga * 0.07 + ast * 0.17 - (a.playmaking - 68) * 0.025 + bFx.tov) + (Math.random() * 1.2 - 0.6)));
      } else {
        tov = Math.max(0, Math.round((0.7 + ast * 0.19 + fga * 0.055) + (Math.random() * 1.1 - 0.55)));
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

  const rA = teamA.ovrOverride || getTeamOVR(state, teamA);
  const rB = teamB.ovrOverride || getTeamOVR(state, teamB);
  const sideA = simSide(teamA.roster, userSide === 'A', rA, rB);
  const sideB = simSide(teamB.roster, userSide === 'B', rB, rA);

  // Break ties cleanly while maintaining exact fgm/fga/pts accounting
  if (sideA.totalPts === sideB.totalPts) {
    const boostA = Math.random() < (0.5 + (rA - rB) * 0.02);
    const pick = boostA ? sideA : sideB;
    pick.lines[0].pts += 2;
    pick.lines[0].fgm += 1;
    pick.lines[0].fga += 1;
    pick.totalPts += 2;
  }

  return {
    id: `g_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    label: meta.label || 'NBA Game',
    type: meta.type || (isFiba ? 'fiba' : (isAllStar ? 'allstar' : (meta.isPlayIn ? 'playin' : (meta.isPlayoff ? 'playoff' : 'nba')))),
    isPlayoff: !!meta.isPlayoff,
    isPlayIn: !!meta.isPlayIn,
    isAllStar,
    isFiba,
    userSide: userSide || null,
    a: {
      id: teamA.id,
      name: teamA.fullName || `${teamA.city} ${teamA.name}`,
      score: sideA.totalPts,
      q: splitQuarters(sideA.totalPts),
      lines: sideA.lines
    },
    b: {
      id: teamB.id,
      name: teamB.fullName || `${teamB.city} ${teamB.name}`,
      score: sideB.totalPts,
      q: splitQuarters(sideB.totalPts),
      lines: sideB.lines
    }
  };
}

/**
 * Ultra-fast AI-vs-AI stat tracking (top 4 rotation scorers per team)
 * so +1G / +5G / +15G / Season execute in milliseconds.
 */
export function fastSimAIStats(team) {
  const limit = Math.min(4, team.roster.length);
  const usages = [1.0, 0.80, 0.64, 0.52];
  for (let idx = 0; idx < limit; idx++) {
    const p = team.roster[idx];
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
  const probA = Math.min(0.87, Math.max(0.13, 0.5 + (rA - rB) * 0.032 + 0.02));
  const aWins = Math.random() < probA;
  return aWins;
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

/**
 * Records user stats, career totals, Box Logs, cash, fans, TP, and chemistry from a completed box score.
 * Safely supports userSide === 'A' | 'B' AND spectated games (userSide === null).
 */
export function recordUserFromBox(state, box, addNews) {
  // Always record box score in Box Logs (keep latest 30 so FIBA + Playoffs + NBA history stays accessible)
  state.gameLogs.unshift(box);
  if (state.gameLogs.length > 30) state.gameLogs.pop();

  if (!box.userSide) return null;

  const p = state.player;
  const mySide = box.userSide === 'A' ? box.a : box.b;
  const oppSide = box.userSide === 'A' ? box.b : box.a;
  const uLine = mySide.lines.find((l) => l.isUser);
  if (!uLine) return null;

  const won = mySide.score > oppSide.score;
  const isRegularNba = !box.isPlayoff && !box.isPlayIn && !box.isAllStar && !box.isFiba;
  const isOfficialNba = !box.isFiba && !box.isAllStar;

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
  }

  // Earnings, Fans & Training XP
  const bFx = getAllBadgeEffects(p.attrs);
  const mult = box.isFiba ? 1.4 : (box.isPlayoff ? 1.5 : (box.isPlayIn ? 1.35 : (box.isAllStar ? 1.6 : 1.0)));

  if (!box.isFiba && !box.isAllStar) {
    state.cash += Math.floor(getNetPayPerGame(state) * mult);
  }

  const sponsorFans = SPONSORS
    .filter((sp) => state.sponsors.includes(sp.id))
    .reduce((acc, sp) => acc + sp.fansGame, 0);
  const perfFans = Math.floor(
    (uLine.pts * 15 + (won ? 180 : 50) + bFx.fans + (getPlayerOVR(state) >= 85 ? 450 : 0)) *
    (state.brand.unlocked ? (1 + (state.brand.editorial - 1) * 0.25) : 1)
  );
  const extraFans = box.isFiba ? 1200 : (box.isAllStar ? 3500 : sponsorFans);
  state.fans += Math.floor((perfFans + extraFans) * mult);

  const staffTpMult = 1 + (state.staff.analytics - 1) * 0.15 + (state.staff.medical - 1) * 0.1;
  const earnedTp = Math.round(
    (9 + uLine.pts * 0.28 + (uLine.reb + uLine.ast) * 0.35 + (uLine.stl + uLine.blk) * 0.6 + (won ? 4 : 0)) *
    staffTpMult * mult
  );
  state.tp += earnedTp;

  if (isOfficialNba) {
    if (state.duoWorkoutCooldown > 0) {
      state.duoWorkoutCooldown = Math.max(0, state.duoWorkoutCooldown - 1);
    }
    state.chemistry = Math.min(100, Math.max(40, state.chemistry + (won ? 0.35 : -0.35)));
    if (uLine.pts >= 45 && addNews) {
      addNews(`${p.name} erupted for ${uLine.pts} PTS vs ${oppSide.id}!`);
    }
  }

  return uLine;
}

export function advanceBrandPerGame(state, toast) {
  const b = state.brand;
  if (!b.unlocked || !b.activeDrop) return;
  const d = b.activeDrop;
  const hypeRate = 1 + Math.log10(Math.max(1000, state.fans)) * 0.22;
  const soldNow = Math.min(d.units - d.sold, Math.ceil((38 + (b.supply - 1) * 32) * hypeRate));

  if (soldNow > 0) {
    d.sold += soldNow;
    const rev = Math.floor(soldNow * d.price * getBrandPriceMult(state));
    state.cash += rev;
    b.totalRevenue += rev;
  }

  if (d.sold >= d.units) {
    const bonus = Math.floor(d.units * d.price * getBrandPriceMult(state) * 0.2);
    const hype = Math.floor(d.hypeGain * (1 + (b.editorial - 1) * 0.3));
    state.cash += bonus;
    state.fans += hype;
    b.totalRevenue += bonus;
    b.totalSoldOut++;
    b.activeDrop = null;
    if (toast) toast(`${d.name} SOLD OUT! +$${fmt(bonus)} & +${fmt(hype)} fans`);
  }
}
