import { cloneFullLeague, makeBenchPlayer, estimateSalary, makeDraftPick } from '../data/nbaRosters.js';
import { DILEMMAS, fmt } from '../data/badges.js';
import { COUNTRIES, getCountry, getFibaEventName, buildNationalTeam } from '../data/fiba.js';
import {
  getPlayerOVR,
  getMyTeam,
  getTeamOVR,
  simulateDetailedBoxScore,
  fastSimAIGame,
  fastSimAIStats,
  applyBoxToSeasonStats,
  recordUserFromBox,
  advanceBrandPerGame
} from './simEngine.js';

export const ALL_STAR_GAME_DAY = 45;

export function createInitialState(cfg) {
  const league = cloneFullLeague(2027);
  const team = league.find((t) => t.id === cfg.teamId) || league[0];
  return {
    version: 4,
    player: {
      name: cfg.name,
      jersey: cfg.jersey,
      pos: cfg.pos,
      nat: cfg.nat,
      archetype: cfg.archetype,
      age: 19,
      attrs: { ...cfg.attrs },
      skillProgress: { shooting: 0, finishing: 0, playmaking: 0, perimDef: 0, intDef: 0, athleticism: 0 },
      teamId: team.id,
      contract: { annual: 3400000, yearsLeft: 2, role: 'Rookie Scale' },
      seasonStats: { gp: 0, min: 0, pts: 0, reb: 0, ast: 0, stl: 0, blk: 0, fgm: 0, fga: 0, tpm: 0, tpa: 0, tov: 0 },
      careerStats: {
        gp: 0, pts: 0, reb: 0, ast: 0,
        rings: 0, mvps: 0, fmvps: 0, allStars: 0, allStarMvps: 0,
        allNba: 0, roty: 0, fibaGold: 0, fibaMedals: 0, fibaMvp: 0
      }
    },
    seasonYear: 2027,
    seasonNum: 1,
    phase: 'regular', // regular | allstar | playin | playoffs | offseason
    gameDay: 0,
    allStarDone: false,
    allStar: null,
    playIn: null,
    playoffs: null,
    offseason: null,
    cash: 50000,
    fans: 4500,
    tp: 140,
    chemistry: 72,
    league,
    gameLogs: [],
    pendingDilemma: null,
    gamesSinceDilemma: 0,
    sponsors: [],
    brand: {
      unlocked: false,
      name: 'ATELIER ' + cfg.jersey,
      design: 1, supply: 1, editorial: 1, flagships: 0,
      activeDrop: null, totalSoldOut: 0, totalRevenue: 0
    },
    staff: { coach: 1, analytics: 1, medical: 1 },
    tradesThisSeason: 0,
    duoWorkoutCooldown: 0,
    history: [],
    news: [`${cfg.name} (${cfg.pos} • ${cfg.archetype}) drafted by the ${team.city} ${team.name} (#${cfg.jersey}).`],
    lastActive: Date.now()
  };
}

export function getConfStandings(state, conf) {
  return state.league
    .filter((t) => t.conf === conf)
    .sort((a, b) => (b.w - a.w) || (getTeamOVR(state, b) - getTeamOVR(state, a)));
}

export function getAllMVPCandidates(state) {
  const list = [];
  state.league.forEach((t) => {
    const winPct = t.w / Math.max(1, t.w + t.l);
    t.roster.forEach((p) => {
      if (p.gp > 0) {
        const ppg = p.pts / p.gp;
        const rpg = p.reb / p.gp;
        const apg = p.ast / p.gp;
        list.push({
          id: p.id,
          name: p.name,
          team: t.id,
          conf: t.conf,
          pos: p.pos,
          ovr: p.ovr,
          ppg, rpg, apg,
          score: ppg + rpg * 0.55 + apg * 0.75 + winPct * 16,
          isUser: false
        });
      }
    });
  });

  const u = state.player;
  const mt = getMyTeam(state);
  if (u.seasonStats.gp > 0) {
    const ppg = u.seasonStats.pts / u.seasonStats.gp;
    const rpg = u.seasonStats.reb / u.seasonStats.gp;
    const apg = u.seasonStats.ast / u.seasonStats.gp;
    const winPct = mt.w / Math.max(1, mt.w + mt.l);
    list.push({
      id: 'USER',
      name: u.name,
      team: mt.id,
      conf: mt.conf,
      pos: u.pos,
      ovr: getPlayerOVR(state),
      ppg, rpg, apg,
      score: ppg + rpg * 0.55 + apg * 0.75 + winPct * 16,
      isUser: true
    });
  }
  return list.sort((a, b) => b.score - a.score);
}

// ================================================================
// REGULAR SEASON SIMULATION (FAST MULTI-GAME ENGINE)
// ================================================================

export function simOneLeagueDay(state, hooks) {
  state.gameDay++;
  const shuffled = [...state.league].sort(() => Math.random() - 0.5);

  for (let i = 0; i < shuffled.length; i += 2) {
    const tA = shuffled[i];
    const tB = shuffled[i + 1];
    const isUserGame = tA.id === state.player.teamId || tB.id === state.player.teamId;

    if (isUserGame) {
      const uSide = tA.id === state.player.teamId ? 'A' : 'B';
      const box = simulateDetailedBoxScore(state, tA, tB, uSide, {
        label: `Game ${state.gameDay}`,
        type: 'nba'
      });
      if (box.a.score > box.b.score) { tA.w++; tB.l++; }
      else { tB.w++; tA.l++; }
      applyBoxToSeasonStats(tA, box.a.lines, true);
      applyBoxToSeasonStats(tB, box.b.lines, true);
      recordUserFromBox(state, box, hooks.addNews);
    } else {
      const aWins = fastSimAIGame(state, tA, tB);
      if (aWins) { tA.w++; tB.l++; }
      else { tB.w++; tA.l++; }
      fastSimAIStats(tA);
      fastSimAIStats(tB);
    }
  }

  advanceBrandPerGame(state, hooks.toast);

  state.gamesSinceDilemma++;
  if (!state.pendingDilemma && state.gamesSinceDilemma >= 18 && state.gameDay < 80 && state.gameDay !== ALL_STAR_GAME_DAY) {
    state.gamesSinceDilemma = 0;
    state.pendingDilemma = { idx: Math.floor(Math.random() * DILEMMAS.length) };
  }
}

export function simGames(state, count, hooks) {
  if (state.phase !== 'regular') return;
  if (state.pendingDilemma) {
    hooks.toast('Resolve your active career decision first!');
    return;
  }

  const targetDay = !state.allStarDone && state.gameDay < ALL_STAR_GAME_DAY
    ? Math.min(ALL_STAR_GAME_DAY, state.gameDay + count)
    : Math.min(82, state.gameDay + count);

  const toSim = Math.max(0, targetDay - state.gameDay);
  for (let i = 0; i < toSim; i++) {
    simOneLeagueDay(state, hooks);

    // Pause cleanly at Mid-Season All-Star Break (Game 45)
    if (state.gameDay === ALL_STAR_GAME_DAY && !state.allStarDone) {
      enterAllStarWeekend(state, hooks);
      return;
    }

    if (state.pendingDilemma && count > 1 && state.gameDay < 82) {
      hooks.toast(`Sim paused at Game ${state.gameDay}: Career Decision!`);
      break;
    }
  }

  if (state.gameDay >= 82) {
    enterPostseason(state, hooks);
  }
}

// ================================================================
// MID-SEASON ALL-STAR WEEKEND (GAME 45)
// ================================================================

function buildConferenceAllStars(state, conf) {
  const candidates = [];
  state.league.filter((t) => t.conf === conf).forEach((t) => {
    const winPct = t.w / Math.max(1, t.w + t.l);
    t.roster.forEach((p) => {
      if (p.gp > 0) {
        const ppg = p.pts / p.gp;
        const rpg = p.reb / p.gp;
        const apg = p.ast / p.gp;
        const score = ppg + rpg * 0.55 + apg * 0.75 + winPct * 10 + p.ovr * 0.35;
        candidates.push({
          id: p.id, name: p.name, team: t.id, pos: p.pos, ovr: p.ovr,
          ppg, rpg, apg, score, isUser: false
        });
      }
    });
  });

  const mt = getMyTeam(state);
  const u = state.player;
  if (mt.conf === conf && u.seasonStats.gp > 0) {
    const g = u.seasonStats.gp;
    const ppg = u.seasonStats.pts / g;
    const rpg = u.seasonStats.reb / g;
    const apg = u.seasonStats.ast / g;
    const winPct = mt.w / Math.max(1, mt.w + mt.l);
    const uOvr = getPlayerOVR(state);
    const score = ppg + rpg * 0.55 + apg * 0.75 + winPct * 10 + uOvr * 0.35;
    candidates.push({
      id: 'USER', name: u.name, team: mt.id, pos: u.pos, ovr: uOvr,
      ppg, rpg, apg, score, isUser: true
    });
  }

  candidates.sort((a, b) => b.score - a.score);
  const selected = candidates.slice(0, 12);

  // Pick 5 starters (at least 2 guards + 2 frontcourt when available)
  const guards = selected.filter((p) => p.pos === 'PG' || p.pos === 'SG');
  const front = selected.filter((p) => p.pos === 'SF' || p.pos === 'PF' || p.pos === 'C');
  const starterIds = new Set();
  guards.slice(0, 2).forEach((p) => starterIds.add(p.id));
  front.slice(0, 2).forEach((p) => starterIds.add(p.id));
  for (const p of selected) {
    if (starterIds.size >= 5) break;
    starterIds.add(p.id);
  }

  return selected
    .map((p) => ({ ...p, starter: starterIds.has(p.id) }))
    .sort((a, b) => (Number(b.starter) - Number(a.starter)) || (b.score - a.score));
}

export function enterAllStarWeekend(state, hooks) {
  const east = buildConferenceAllStars(state, 'East');
  const west = buildConferenceAllStars(state, 'West');
  const myTeam = getMyTeam(state);

  const userEntry = east.find((p) => p.isUser) || west.find((p) => p.isUser) || null;
  const userSelected = !!userEntry;
  const userConf = userSelected ? myTeam.conf : null;
  const userStarter = userSelected ? !!userEntry.starter : false;

  if (userSelected) {
    state.player.careerStats.allStars++;
    state.fans += 35000;
    state.tp += 75;
    hooks.addNews(`${state.player.name} named ${userConf}ern Conference All-Star (${userStarter ? 'Starter' : 'Reserve'})!`);
    hooks.toast(`🌟 ALL-STAR SELECTION! Named ${userConf} ${userStarter ? 'Starter' : 'Reserve'} (+35K fans, +75 TP)!`);
  } else {
    hooks.toast(`⭐ Mid-Season All-Star Break at Game 45! East vs West rosters announced.`);
  }

  state.phase = 'allstar';
  state.allStar = {
    year: state.seasonYear,
    east,
    west,
    userSelected,
    userConf,
    userStarter,
    played: false,
    boxId: null,
    eastScore: 0,
    westScore: 0,
    mvpName: null,
    mvpLine: null,
    userWonMvp: false
  };
}

export function simAllStarGame(state, hooks) {
  const asg = state.allStar;
  if (!asg || asg.played) return;

  const eastRoster = asg.east.filter((p) => !p.isUser);
  const westRoster = asg.west.filter((p) => !p.isUser);
  const avgOvr = (arr) => Math.round(arr.slice(0, 8).reduce((s, p) => s + p.ovr, 0) / Math.max(1, Math.min(8, arr.length)));

  const eastTeam = { id: 'EAST', fullName: 'East All-Stars', ovrOverride: avgOvr(asg.east), roster: eastRoster };
  const westTeam = { id: 'WEST', fullName: 'West All-Stars', ovrOverride: avgOvr(asg.west), roster: westRoster };
  const userSide = asg.userSelected ? (asg.userConf === 'East' ? 'A' : 'B') : null;

  const box = simulateDetailedBoxScore(state, eastTeam, westTeam, userSide, {
    label: `${state.seasonYear} All-Star Game`,
    type: 'allstar',
    isAllStar: true,
    userStarter: asg.userStarter
  });

  recordUserFromBox(state, box, hooks.addNews);

  const winningSide = box.a.score > box.b.score ? box.a : box.b;
  const mvpLineObj = [...winningSide.lines].sort(
    (x, y) => (y.pts + y.reb * 0.7 + y.ast * 0.9 + y.stl + y.blk) - (x.pts + x.reb * 0.7 + x.ast * 0.9 + x.stl + x.blk)
  )[0];

  asg.played = true;
  asg.boxId = box.id;
  asg.eastScore = box.a.score;
  asg.westScore = box.b.score;
  asg.mvpName = mvpLineObj ? mvpLineObj.name : 'N/A';
  asg.mvpLine = mvpLineObj ? `${mvpLineObj.pts}P / ${mvpLineObj.reb}R / ${mvpLineObj.ast}A` : '';
  asg.userWonMvp = !!(mvpLineObj && mvpLineObj.isUser);

  if (asg.userWonMvp) {
    state.player.careerStats.allStarMvps++;
    state.cash += 150000;
    state.fans += 60000;
    state.tp += 100;
    hooks.addNews(`${state.player.name} won ${state.seasonYear} All-Star Game MVP (${asg.mvpLine})!`);
    hooks.toast(`✨ ALL-STAR MVP! ${asg.mvpLine} (+$150K, +60K fans, +100 TP)!`);
  } else {
    hooks.addNews(`${winningSide.name} won the ${state.seasonYear} All-Star Game (${box.a.score}-${box.b.score}). MVP: ${asg.mvpName}.`);
    hooks.toast(`⭐ All-Star Final: EAST ${box.a.score} - ${box.b.score} WEST (MVP: ${asg.mvpName})`);
  }
}

export function resumeFromAllStar(state, hooks) {
  state.allStarDone = true;
  state.phase = 'regular';
  if (hooks.toast) hooks.toast('🏀 Second half of the regular season is underway (Game 46/82)!');
}

// ================================================================
// POSTSEASON: PLAY-IN TOURNAMENT -> NBA PLAYOFFS
// ================================================================

export function enterPostseason(state, hooks) {
  const east = getConfStandings(state, 'East');
  const west = getConfStandings(state, 'West');
  const mvpBoard = getAllMVPCandidates(state);
  const mvp = mvpBoard[0];
  const userRank = mvpBoard.findIndex((x) => x.isUser) + 1;
  const ppg = state.player.seasonStats.pts / Math.max(1, state.player.seasonStats.gp);

  const awardsWon = [];
  if (mvp && mvp.isUser) {
    state.player.careerStats.mvps++;
    state.cash += 500000;
    state.fans += 120000;
    awardsWon.push('🏆 NBA MVP');
  }
  if (userRank > 0 && userRank <= 15) {
    state.player.careerStats.allNba++;
    awardsWon.push('🥇 All-NBA');
  }
  if (state.allStar && state.allStar.userSelected) {
    awardsWon.push('🌟 All-Star');
  }
  if (state.allStar && state.allStar.userWonMvp) {
    awardsWon.push('✨ All-Star MVP');
  }
  if (state.seasonNum === 1 && ppg >= 13.5) {
    state.player.careerStats.roty++;
    awardsWon.push('🔥 ROTY');
  }

  const mkConfPlayIn = (conf, standings) => ({
    conf,
    top6: standings.slice(0, 6).map((t) => t.id),
    g78: { a: standings[6].id, b: standings[7].id, sa: 7, sb: 8, scoreA: null, scoreB: null, winner: null, loser: null, boxId: null },
    g910: { a: standings[8].id, b: standings[9].id, sa: 9, sb: 10, scoreA: null, scoreB: null, winner: null, loser: null, boxId: null },
    g8Seed: null, // Populated after stage 0: Loser(7v8) vs Winner(9v10)
    seed7: null,
    seed8: null
  });

  const myTeam = getMyTeam(state);
  const mySeed = (myTeam.conf === 'East' ? east : west).findIndex((t) => t.id === myTeam.id) + 1;

  state.phase = 'playin';
  state.playIn = {
    stage: 0, // 0 = 7v8 & 9v10 games, 1 = #8 Seed Decider, 2 = Complete
    East: mkConfPlayIn('East', east),
    West: mkConfPlayIn('West', west),
    mvpName: mvp ? `${mvp.name} (${mvp.team})` : 'N/A',
    awardsWon,
    mySeed
  };

  if (mySeed <= 6) {
    hooks.toast(`🏀 Playoff Spot Locked (#${mySeed} Seed)! Play-In Tournament decides Seeds 7–8.`);
  } else if (mySeed <= 10) {
    hooks.toast(`🔥 Play-In Tournament! Your ${myTeam.name} enter as the #${mySeed} Seed.`);
  } else {
    hooks.toast(`Missed Play-In (#${mySeed} Seed). Sim Play-In & Playoffs to reach Offseason & FIBA.`);
  }
}

function playSinglePlayInMatch(state, match, label, hooks) {
  if (!match || match.winner) return;
  const tA = state.league.find((t) => t.id === match.a);
  const tB = state.league.find((t) => t.id === match.b);
  const isUser = tA.id === state.player.teamId || tB.id === state.player.teamId;

  if (isUser) {
    const uSide = tA.id === state.player.teamId ? 'A' : 'B';
    const box = simulateDetailedBoxScore(state, tA, tB, uSide, {
      label,
      type: 'playin',
      isPlayIn: true
    });
    match.scoreA = box.a.score;
    match.scoreB = box.b.score;
    match.boxId = box.id;
    const aWins = box.a.score > box.b.score;
    match.winner = aWins ? tA.id : tB.id;
    match.loser = aWins ? tB.id : tA.id;
    recordUserFromBox(state, box, hooks.addNews);
    advanceBrandPerGame(state, hooks.toast);
  } else {
    const aWins = fastSimAIGame(state, tA, tB);
    const winPts = 104 + Math.floor(Math.random() * 19);
    const losePts = winPts - (2 + Math.floor(Math.random() * 14));
    match.scoreA = aWins ? winPts : losePts;
    match.scoreB = aWins ? losePts : winPts;
    match.winner = aWins ? tA.id : tB.id;
    match.loser = aWins ? tB.id : tA.id;
  }
}

export function simPlayInStep(state, mode, hooks) {
  if (state.phase !== 'playin' || !state.playIn) return;
  const pi = state.playIn;

  const runStage0 = () => {
    ['East', 'West'].forEach((conf) => {
      const c = pi[conf];
      playSinglePlayInMatch(state, c.g78, `${conf} Play-In 7v8`, hooks);
      playSinglePlayInMatch(state, c.g910, `${conf} Play-In 9v10`, hooks);
      c.seed7 = c.g78.winner;
      const loserSeed = c.g78.loser === c.g78.a ? 7 : 8;
      const winnerSeed = c.g910.winner === c.g910.a ? 9 : 10;
      c.g8Seed = {
        a: c.g78.loser,
        b: c.g910.winner,
        sa: loserSeed,
        sb: winnerSeed,
        scoreA: null,
        scoreB: null,
        winner: null,
        loser: null,
        boxId: null
      };
    });
    pi.stage = 1;
  };

  const runStage1 = () => {
    ['East', 'West'].forEach((conf) => {
      const c = pi[conf];
      playSinglePlayInMatch(state, c.g8Seed, `${conf} Play-In #8 Seed`, hooks);
      c.seed8 = c.g8Seed.winner;
    });
    pi.stage = 2;
    enterPlayoffsFromPlayIn(state, hooks);
  };

  if (mode === 'all') {
    if (pi.stage === 0) runStage0();
    if (pi.stage === 1) runStage1();
  } else {
    if (pi.stage === 0) runStage0();
    else if (pi.stage === 1) runStage1();
  }
}

export function enterPlayoffsFromPlayIn(state, hooks) {
  const pi = state.playIn;
  const mkSeries = (conf) => {
    const c = pi[conf];
    const seeds = [...c.top6, c.seed7, c.seed8];
    return [
      { conf, a: seeds[0], b: seeds[7], sa: 1, sb: 8, wa: 0, wb: 0 },
      { conf, a: seeds[3], b: seeds[4], sa: 4, sb: 5, wa: 0, wb: 0 },
      { conf, a: seeds[2], b: seeds[5], sa: 3, sb: 6, wa: 0, wb: 0 },
      { conf, a: seeds[1], b: seeds[6], sa: 2, sb: 7, wa: 0, wb: 0 }
    ];
  };

  const myTeam = getMyTeam(state);
  const myConfSeeds = [...pi[myTeam.conf].top6, pi[myTeam.conf].seed7, pi[myTeam.conf].seed8];
  const playoffSeed = myConfSeeds.indexOf(myTeam.id) + 1;
  const madePlayoffs = playoffSeed > 0;

  state.phase = 'playoffs';
  state.playoffs = {
    round: 0,
    series: [...mkSeries('East'), ...mkSeries('West')],
    mvpName: pi.mvpName,
    awardsWon: pi.awardsWon,
    madePlayoffs,
    mySeed: madePlayoffs ? playoffSeed : pi.mySeed
  };

  if (madePlayoffs) {
    hooks.toast(`🏆 Playoffs Set! ${myTeam.name} enter Round 1 as the #${playoffSeed} Seed!`);
  } else {
    hooks.toast(`Playoffs Set! Eliminated after Play-In — sim forward to Offseason & FIBA.`);
  }
}

export function simPlayoffStep(state, mode, hooks) {
  if (state.phase !== 'playoffs' || !state.playoffs) return;
  const rNames = ['R1', 'Conf Semis', 'Conf Finals', 'NBA Finals'];

  const playOneRoundGame = () => {
    state.playoffs.series.forEach((ser) => {
      if (ser.wa >= 4 || ser.wb >= 4) return;
      const tA = state.league.find((t) => t.id === ser.a);
      const tB = state.league.find((t) => t.id === ser.b);
      const isUser = tA.id === state.player.teamId || tB.id === state.player.teamId;

      if (isUser) {
        const gNum = ser.wa + ser.wb + 1;
        const uSide = tA.id === state.player.teamId ? 'A' : 'B';
        const box = simulateDetailedBoxScore(state, tA, tB, uSide, {
          label: `${rNames[state.playoffs.round]} G${gNum}`,
          type: 'playoff',
          isPlayoff: true
        });
        if (box.a.score > box.b.score) ser.wa++;
        else ser.wb++;
        recordUserFromBox(state, box, hooks.addNews);
        advanceBrandPerGame(state, hooks.toast);
      } else {
        const probA = Math.min(0.84, Math.max(0.16, 0.5 + (getTeamOVR(state, tA) - getTeamOVR(state, tB)) * 0.036));
        if (Math.random() < probA) ser.wa++;
        else ser.wb++;
      }
    });
  };

  const checkAdvanceRound = () => {
    if (!state.playoffs.series.every((ser) => ser.wa >= 4 || ser.wb >= 4)) return false;
    const winners = state.playoffs.series.map((ser) => ({
      conf: ser.conf,
      id: ser.wa >= 4 ? ser.a : ser.b,
      seed: ser.wa >= 4 ? ser.sa : ser.sb
    }));

    if (state.playoffs.round >= 3) {
      const champId = winners[0].id;
      const champTeam = state.league.find((t) => t.id === champId);
      let userResult = state.playoffs.madePlayoffs ? 'Playoffs' : (state.playIn && state.playIn.mySeed <= 10 ? 'Play-In' : 'Missed Playoffs');

      if (champId === state.player.teamId) {
        state.player.careerStats.rings++;
        state.player.careerStats.fmvps++;
        state.cash += 1200000;
        state.fans += 350000;
        userResult = 'NBA Champion 💍';
        hooks.addNews(`${champTeam.city} ${champTeam.name} won the ${state.seasonYear} NBA Championship!`);
        hooks.toast(`💍 NBA CHAMPIONS! ${champTeam.city} ${champTeam.name} win the Finals!`);
      } else {
        hooks.addNews(`${champTeam.city} ${champTeam.name} won the ${state.seasonYear} NBA Finals.`);
        hooks.toast(`🏆 ${champTeam.city} ${champTeam.name} win the ${state.seasonYear} Finals.`);
      }
      enterOffseason(state, userResult, `${champTeam.city} ${champTeam.name}`);
      return true;
    }

    state.playoffs.round++;
    const next = [];
    if (state.playoffs.round === 3) {
      next.push({ conf: 'Finals', a: winners[0].id, b: winners[1].id, sa: winners[0].seed, sb: winners[1].seed, wa: 0, wb: 0 });
    } else {
      for (let i = 0; i < winners.length; i += 2) {
        next.push({ conf: winners[i].conf, a: winners[i].id, b: winners[i + 1].id, sa: winners[i].seed, sb: winners[i + 1].seed, wa: 0, wb: 0 });
      }
    }
    state.playoffs.series = next;
    return true;
  };

  if (mode === 'game') {
    playOneRoundGame();
    checkAdvanceRound();
  } else if (mode === 'round') {
    for (let g = 0; g < 10 && state.phase === 'playoffs'; g++) {
      playOneRoundGame();
      if (checkAdvanceRound()) break;
    }
  } else {
    for (let g = 0; g < 40 && state.phase === 'playoffs'; g++) {
      playOneRoundGame();
      checkAdvanceRound();
    }
  }
}

// ================================================================
// OFFSEASON: FIBA -> OWNED-PICK NBA DRAFT & FREE AGENCY -> PROGRESSION
// ================================================================

export function generateContractOffers(state) {
  const ovr = getPlayerOVR(state);
  const myTeam = getMyTeam(state);
  const baseAnnual = ovr >= 94 ? 56000000
    : ovr >= 89 ? 46000000
    : ovr >= 84 ? 33000000
    : ovr >= 79 ? 20000000
    : ovr >= 75 ? 11500000
    : 5200000;

  const others = state.league.filter((t) => t.id !== myTeam.id).sort(() => Math.random() - 0.5).slice(0, 3);
  return [myTeam, ...others].map((t, idx) => {
    const mult = idx === 0 ? 1.06 : (0.92 + Math.random() * 0.18);
    const years = ovr >= 84 ? 4 : (ovr >= 78 ? 3 : 2);
    const annual = Math.round((baseAnnual * mult) / 100000) * 100000;
    return {
      teamId: t.id,
      teamName: `${t.city} ${t.name}`,
      teamOvr: Math.round(getTeamOVR(state, t)),
      annual,
      years,
      isIncumbent: idx === 0
    };
  });
}

export function enterOffseason(state, userResult, champName) {
  const mt = getMyTeam(state);
  const u = state.player;
  const g = Math.max(1, u.seasonStats.gp);

  state.history.unshift({
    year: `${state.seasonYear - 1}-${String(state.seasonYear).slice(2)}`,
    team: mt.id,
    record: `${mt.w}-${mt.l}`,
    ovr: getPlayerOVR(state),
    ppg: (u.seasonStats.pts / g).toFixed(1),
    rpg: (u.seasonStats.reb / g).toFixed(1),
    apg: (u.seasonStats.ast / g).toFixed(1),
    result: userResult
  });

  u.contract.yearsLeft--;
  const needsContract = u.contract.yearsLeft <= 0;
  const offers = needsContract ? generateContractOffers(state) : [];
  const myCountry = getCountry(u.nat);
  const invitedFiba = getPlayerOVR(state) >= myCountry.callOvr;

  state.phase = 'offseason';
  state.offseason = {
    step: 'fiba_invite', // fiba_invite -> fiba_play -> draft_fa
    champName,
    mvpName: state.playoffs ? state.playoffs.mvpName : 'N/A',
    awardsWon: state.playoffs ? state.playoffs.awardsWon : [],
    fibaEvent: getFibaEventName(state.seasonYear),
    invitedFiba,
    fiba: null,
    fibaSummary: null,
    needsContract,
    offers,
    signed: !needsContract,
    draftClass: null
  };
}

export function acceptFiba(state, hooks) {
  const myNat = state.player.nat;
  const others = COUNTRIES.filter((c) => c.id !== myNat).sort(() => Math.random() - 0.5).slice(0, 7);
  const field = [myNat, ...others.map((x) => x.id)].map((id) => buildNationalTeam(id, state.league));
  const myTeam = field[0];
  myTeam.ovrOverride = Math.min(96, Math.round(myTeam.ovrOverride * 0.72 + getPlayerOVR(state) * 0.28));

  state.offseason.step = 'fiba_play';
  state.offseason.fiba = {
    event: state.offseason.fibaEvent,
    teams: field,
    stage: 0, // 0=Group G1, 1=Group G2, 2=Quarterfinal, 3=Semifinal, 4=Medal Game, 5=Done
    w: 0,
    l: 0,
    ptsTot: 0,
    gp: 0,
    medal: null,
    logs: [],
    oppOrder: [field[1].id, field[2].id, field[3].id, field[4].id, field[5].id],
    eliminated: false
  };
  hooks.toast(`${myTeam.flag} Joined Team ${myTeam.name} for the ${state.offseason.fibaEvent}!`);
}

export function declineFiba(state, hooks) {
  state.tp += 130;
  state.offseason.fibaSummary = 'Skipped international duty — spent the summer in private skill workouts (+130 TP).';
  proceedToDraftAndFA(state);
  hooks.toast('Summer workout complete (+130 TP). Entering Draft & Free Agency.');
}

export function simFibaGame(state, simRest, hooks) {
  const f = state.offseason && state.offseason.fiba;
  if (!f || f.stage >= 5) return;

  const stages = ['Group Game 1', 'Group Game 2', 'Quarterfinal', 'Semifinal', 'Gold Medal Game'];

  const runOne = () => {
    const myTeam = f.teams[0];
    const oppId = f.oppOrder[Math.min(f.stage, f.oppOrder.length - 1)];
    const oppTeam = f.teams.find((t) => t.id === oppId) || f.teams[1];
    const isBronze = f.stage === 4 && f.eliminated;
    const label = isBronze ? 'FIBA Bronze Game' : `FIBA ${stages[f.stage]}`;

    const box = simulateDetailedBoxScore(state, myTeam, oppTeam, 'A', {
      label,
      type: 'fiba',
      isFiba: true
    });
    const won = box.a.score > box.b.score;
    const uLine = recordUserFromBox(state, box, hooks.addNews) || box.a.lines.find((x) => x.isUser);

    f.gp++;
    f.ptsTot += uLine ? uLine.pts : 0;
    if (won) f.w++;
    else f.l++;

    f.logs.unshift({
      label,
      opp: oppTeam.fullName,
      score: `${box.a.score}-${box.b.score}`,
      won,
      line: uLine ? `${uLine.pts}P/${uLine.reb}R/${uLine.ast}A` : '0P/0R/0A',
      boxId: box.id
    });

    if (f.stage <= 1) {
      f.stage++;
    } else if (f.stage === 2) {
      if (won) f.stage = 3;
      else {
        f.stage = 5;
        f.medal = 'Quarterfinalist';
      }
    } else if (f.stage === 3) {
      if (won) {
        f.stage = 4; // Gold Medal Game
      } else {
        f.eliminated = true;
        f.stage = 4; // Bronze Medal Game
      }
    } else if (f.stage === 4) {
      f.stage = 5;
      if (!isBronze && won) {
        f.medal = '🥇 GOLD MEDAL';
        state.player.careerStats.fibaGold++;
        state.player.careerStats.fibaMedals++;
        state.fans += 95000;
        state.tp += 160;
        if (f.ptsTot / Math.max(1, f.gp) >= 18) {
          state.player.careerStats.fibaMvp++;
          f.medal = '🥇 GOLD MEDAL + FIBA MVP';
        }
        hooks.addNews(`${myTeam.fullName} won GOLD at the ${f.event}!`);
      } else if (!isBronze && !won) {
        f.medal = '🥈 SILVER MEDAL';
        state.player.careerStats.fibaMedals++;
        state.fans += 45000;
        state.tp += 90;
      } else if (isBronze && won) {
        f.medal = '🥉 BRONZE MEDAL';
        state.player.careerStats.fibaMedals++;
        state.fans += 25000;
        state.tp += 60;
      } else {
        f.medal = '4th Place';
      }
    }
  };

  if (simRest) {
    let guard = 0;
    while (f.stage < 5 && guard < 6) {
      runOne();
      guard++;
    }
  } else {
    runOne();
  }

  if (f.stage >= 5) {
    state.offseason.fibaSummary = `${f.teams[0].fullName} finished ${f.medal} (${f.w}-${f.l}, ${(f.ptsTot / Math.max(1, f.gp)).toFixed(1)} PPG) at the ${f.event}.`;
    hooks.toast(`${f.teams[0].flag} ${f.medal}!`);
  }
}

/**
 * Resolves the real NBA Draft using each team's actual owned picks for state.seasonYear.
 */
export function proceedToDraftAndFA(state) {
  const year = state.seasonYear;
  // Draft slot order: worst regular season record picks #1
  const draftOrder = [...state.league].sort(
    (a, b) => (a.w - b.w) || (getTeamOVR(state, a) - getTeamOVR(state, b))
  );

  const used = new Set();
  state.league.forEach((t) => t.roster.forEach((p) => used.add(p.name)));

  const findPickOwner = (origTeamId, round) => {
    const owner = state.league.find((t) =>
      (t.picks || []).some((pk) => pk.year === year && pk.round === round && pk.origTeamId === origTeamId)
    );
    return owner || state.league.find((t) => t.id === origTeamId) || state.league[0];
  };

  const draftClass = [];
  const positions = ['PG', 'SG', 'SF', 'PF', 'C'];

  // Round 1 (30 picks) + Round 2 (30 picks, injecting user's 2nd rounders & top prospects)
  for (let round = 1; round <= 2; round++) {
    draftOrder.forEach((slotTeam, idx) => {
      const pickNum = (round - 1) * 30 + idx + 1;
      const owner = findPickOwner(slotTeam.id, round);
      const pos = positions[Math.floor(Math.random() * positions.length)];
      const p = makeBenchPlayer(owner.id, pos, 0, used);
      p.age = 19;

      if (round === 1) {
        if (idx < 3) {
          p.ovr = 79 + Math.floor(Math.random() * 4); // 79-82
          p.pot = Math.min(99, p.ovr + 10 + Math.floor(Math.random() * 7)); // 89-98
        } else if (idx < 10) {
          p.ovr = 75 + Math.floor(Math.random() * 5); // 75-79
          p.pot = Math.min(96, p.ovr + 8 + Math.floor(Math.random() * 7)); // 83-94
        } else if (idx < 20) {
          p.ovr = 73 + Math.floor(Math.random() * 4); // 73-76
          p.pot = Math.min(91, p.ovr + 7 + Math.floor(Math.random() * 6)); // 80-89
        } else {
          p.ovr = 71 + Math.floor(Math.random() * 4); // 71-74
          p.pot = Math.min(88, p.ovr + 6 + Math.floor(Math.random() * 6)); // 77-86
        }
      } else {
        p.ovr = 69 + Math.floor(Math.random() * 4); // 69-72
        p.pot = Math.min(85, Math.max(75, p.ovr + 5 + Math.floor(Math.random() * 6)));
      }

      p.salary = estimateSalary(p.ovr, 19);

      draftClass.push({
        pick: pickNum,
        round,
        ownerTeamId: owner.id,
        ownerTeamName: `${owner.city} ${owner.name}`,
        origTeamId: slotTeam.id,
        viaTrade: owner.id !== slotTeam.id,
        player: p
      });
    });
  }

  state.offseason.draftClass = draftClass;
  state.offseason.step = 'draft_fa';
}

export function acceptContractOffer(state, idx, hooks) {
  const off = state.offseason && state.offseason.offers[idx];
  if (!off) return false;

  state.player.teamId = off.teamId;
  state.player.contract = {
    annual: off.annual,
    yearsLeft: off.years,
    role: off.annual >= 45000000 ? 'Supermax' : (off.annual >= 30000000 ? 'Max Deal' : 'Starter Deal')
  };
  state.offseason.signed = true;
  hooks.addNews(`${state.player.name} signed ${off.years}yr/$${fmt(off.annual)} with ${off.teamName}.`);
  hooks.toast(`✍️ Signed with ${off.teamName}!`);
  return true;
}

/**
 * NBA 2K-style Offseason Progression:
 * - Applies actual owned draft picks onto owning rosters
 * - Consumes current year's picks & issues fresh +3 year picks for all 30 teams
 * - Clear youth growth (ages 19-24) accelerated by Team Development Camps
 * - Steady prime plateau (ages 25-30)
 * - Gentler veteran twilight decline (ages 31+)
 */
export function startNextSeason(state, hooks) {
  if (!state.offseason || !state.offseason.signed) {
    hooks.toast('Sign your Free Agency contract first!');
    return false;
  }

  const finishedYear = state.seasonYear;

  // Inject drafted rookies onto owning teams (all Round 1 picks + user team's Round 2 picks)
  if (Array.isArray(state.offseason.draftClass)) {
    state.offseason.draftClass.forEach((dc) => {
      if (dc.round === 1 || dc.ownerTeamId === state.player.teamId) {
        const tm = state.league.find((t) => t.id === dc.ownerTeamId);
        if (tm) tm.roster.push(dc.player);
      }
    });
  }

  // User aging + organic offseason growth for young player
  state.player.age++;
  if (state.player.age <= 25) {
    const keys = Object.keys(state.player.attrs);
    const k = keys[Math.floor(Math.random() * keys.length)];
    if (state.player.attrs[k] < 97) state.player.attrs[k]++;
  }

  const usedNames = new Set();
  state.league.forEach((t) => t.roster.forEach((p) => usedNames.add(p.name)));

  state.league.forEach((team) => {
    team.w = 0;
    team.l = 0;

    // Spend current year's draft picks & replenish 3 years ahead
    team.picks = (team.picks || []).filter((pk) => pk.year > finishedYear);
    const newFutureYear = finishedYear + 3;
    team.picks.push(makeDraftPick(team.id, newFutureYear, 1));
    team.picks.push(makeDraftPick(team.id, newFutureYear, 2));
    team.picks.sort((a, b) => (a.year - b.year) || (a.round - b.round));

    team.roster.forEach((p) => {
      const duoSessions = p.duoWorkouts || 0;
      p.gp = 0; p.min = 0; p.pts = 0; p.reb = 0; p.ast = 0; p.stl = 0; p.blk = 0;
      p.duoWorkouts = 0;
      p.age++;

      if (p.age <= 24) {
        // Young development phase: clear upward trajectory toward POT
        if (p.ovr < p.pot) {
          const baseJump = 1 + Math.floor(Math.random() * 4); // +1 to +4
          const duoBonus = duoSessions > 0 ? Math.min(2, Math.ceil(duoSessions * 0.5)) : 0;
          p.ovr = Math.min(p.pot, p.ovr + baseJump + duoBonus);
        }
        // Small breakout chance for young prospects (boosted by Duo Workouts)
        if (Math.random() < (0.18 + Math.min(0.24, duoSessions * 0.08))) {
          p.pot = Math.min(99, p.pot + 1);
        }
      } else if (p.age <= 30) {
        // Prime plateau (ages 25-30): steady peak, gentle rounding toward POT
        if (p.ovr < p.pot) {
          const primeStep = Math.random() < 0.7 ? 1 : 2;
          p.ovr = Math.min(p.pot, p.ovr + primeStep);
        } else {
          // Steady prime plateau (rare +1 peak or holding flat)
          if (p.age <= 28 && p.ovr < 97 && Math.random() < 0.14) {
            p.ovr++;
            p.pot = Math.max(p.pot, p.ovr);
          }
        }
      } else if (p.age <= 34) {
        // Gentler early veteran decline
        const r = Math.random();
        const drop = r < 0.45 ? 1 : (r < 0.60 ? 2 : 0);
        p.ovr = Math.max(68, p.ovr - drop);
        p.pot = p.ovr;
      } else {
        // Late veteran twilight
        const drop = 1 + (Math.random() < 0.55 ? 1 : 0) + (p.age >= 38 && Math.random() < 0.4 ? 1 : 0);
        p.ovr = Math.max(66, p.ovr - drop);
        p.pot = p.ovr;
      }

      p.salary = estimateSalary(p.ovr, p.age);
    });

    // Retire aging veterans & keep 13-man roster protecting high-POT youth
    team.roster = team.roster.filter((p) => !(p.age >= 39 && p.ovr <= 77) && p.age <= 43);
    team.roster.sort((a, b) => {
      const aKeep = a.ovr + (a.age <= 22 ? Math.max(4, (a.pot - a.ovr) * 0.6) : 0);
      const bKeep = b.ovr + (b.age <= 22 ? Math.max(4, (b.pot - b.ovr) * 0.6) : 0);
      return bKeep - aKeep;
    });
    if (team.roster.length > 13) team.roster = team.roster.slice(0, 13);
    while (team.roster.length < 13) {
      const pos = ['PG', 'SG', 'SF', 'PF', 'C'][team.roster.length % 5];
      team.roster.push(makeBenchPlayer(team.id, pos, 5, usedNames));
    }
    team.roster.sort((a, b) => b.ovr - a.ovr);
  });

  state.seasonYear++;
  state.seasonNum++;
  state.phase = 'regular';
  state.gameDay = 0;
  state.allStarDone = false;
  state.allStar = null;
  state.playIn = null;
  state.playoffs = null;
  state.offseason = null;
  state.tradesThisSeason = 0;
  state.duoWorkoutCooldown = 0;
  state.pendingDilemma = null;
  state.player.seasonStats = { gp: 0, min: 0, pts: 0, reb: 0, ast: 0, stl: 0, blk: 0, fgm: 0, fga: 0, tpm: 0, tpa: 0, tov: 0 };

  hooks.toast(`🏀 Season ${state.seasonYear - 1}-${String(state.seasonYear).slice(2)} Tip-Off!`);
  return true;
}
