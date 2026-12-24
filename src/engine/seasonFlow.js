import { SALARY_CAP, LUXURY_TAX, SECOND_APRON, cloneFullLeague, makeBenchPlayer, estimateSalary, makeDraftPick } from '../data/nbaRosters.js';
import { DILEMMAS, LOCKER_ROOM_DILEMMAS, fmt } from '../data/badges.js';
import { COUNTRIES, getCountry, getFibaEventName, buildNationalTeam } from '../data/fiba.js';
import {
  getPlayerOVR,
  getPlayerAttrCap,
  getMyTeam,
  getTeamOVR,
  getTeamPayroll,
  simulateDetailedBoxScore,
  fastSimAIGame,
  fastSimAIStats,
  applyBoxToSeasonStats,
  recordUserFromBox,
  advanceBrandPerGame,
  spawnSponsorOffer
} from './simEngine.js';
import {
  applyOffseasonCoreChemistry,
  registerPlayoffSeriesForRivalry,
  ensureNextOpponent,
  pickNextOpponentId
} from './chemistryRivalry.js';
import {
  isPlayerInjured,
  processUserInjuryAfterGame,
  processTeamAIInjuries,
  processOffseasonRecovery
} from './injuryEngine.js';
import {
  createInitialArenaState,
  recordFranchiseChampionshipBanner,
  resetSeasonArenaCounters
} from './arenaEngine.js';
import {
  TRADE_DEADLINE_DAY,
  openOffseasonFreeAgency,
  finalizeOffseasonFreeAgency,
  runTradeDeadlineActivity,
  recordTransaction,
  getTeamStatusProfile,
  deduplicateLeagueRosters
} from './freeAgencyEngine.js';
import {
  resetSeasonDraftClass,
  earnScoutingPointsForGame,
  initOffseasonDraftRoom,
  simRemainingDraftPicks
} from './draftScoutingEngine.js';
import {
  ensureDynastyAndRecordsState,
  isCoachMode,
  getCoachScheme,
  generateCoachingOffers,
  updateAllTimeRecordsForSeason
} from './dynastyEngine.js';

export const ALL_STAR_GAME_DAY = 45;

export function createInitialState(cfg) {
  const league = cloneFullLeague(2027);
  const team = league.find((t) => t.id === cfg.teamId) || league[0];
  const initialState = {
    version: 4,
    mode: 'player',
    coach: null,
    player: {
      name: cfg.name,
      jersey: cfg.jersey,
      pos: cfg.pos,
      nat: cfg.nat,
      archetype: cfg.archetype,
      age: 19,
      attrs: { ...cfg.attrs },
      peakOvr: 0,
      legacyCapBonus: 0,
      inheritedBadgeId: null,
      skillProgress: { shooting: 0, finishing: 0, playmaking: 0, perimDef: 0, intDef: 0, athleticism: 0 },
      teamId: team.id,
      contract: { annual: 3400000, yearsLeft: 2, role: 'Rookie Scale' },
      seasonStats: { gp: 0, min: 0, pts: 0, reb: 0, ast: 0, stl: 0, blk: 0, fgm: 0, fga: 0, tpm: 0, tpa: 0, tov: 0 },
      careerStats: {
        gp: 0, pts: 0, reb: 0, ast: 0,
        rings: 0, mvps: 0, fmvps: 0, allStars: 0, allStarMvps: 0,
        allNba: 0, roty: 0, fibaGold: 0, fibaMedals: 0, fibaMvp: 0
      },
      injury: null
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
    chemDrivers: [],
    teamStreak: 0,
    coreRosterIds: team.roster.slice(0, 8).map((p) => p.id),
    rivalries: {},
    nextOpponentId: null,
    league,
    gameLogs: [],
    pendingDilemma: null,
    gamesSinceDilemma: 0,
    sponsors: [],
    activeSponsors: [],
    sponsorOffers: [],
    sponsorCooldown: 9,
    brand: {
      unlocked: false,
      name: 'ATELIER ' + cfg.jersey,
      design: 1, supply: 1, editorial: 1, flagships: 0,
      activeDrop: null, totalSoldOut: 0, totalRevenue: 0,
      dropsThisSeason: 0, dropCooldown: 0
    },
    arena: createInitialArenaState(),
    staff: { coach: 1, analytics: 1, medical: 1 },
    tradesThisSeason: 0,
    duoWorkoutCooldown: 0,
    seasonInjuriesCount: 0,
    transactions: [],
    freeAgencyPool: [],
    deadlineDone: false,
    mleUsedThisSeason: false,
    lastTransactionsYear: 2027,
    scouting: null,
    dynasty: null,
    records: null,
    realRostersSynced: true,
    capRebalancedV42: true,
    dynamicSponsorsV44: true,
    history: [],
    news: [`${cfg.name} (${cfg.pos} • ${cfg.archetype}) drafted by the ${team.city} ${team.name} (#${cfg.jersey}).`],
    lastActive: Date.now()
  };

  // Seed upcoming opponent, annual 60-prospect Draft Class, Dynasty/All-Time Records & 1 momentary rookie pitch
  ensureNextOpponent(initialState);
  resetSeasonDraftClass(initialState);
  ensureDynastyAndRecordsState(initialState);
  spawnSponsorOffer(initialState, 'Rookie Draft Buzz');
  return initialState;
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
  if (!isCoachMode(state) && u.seasonStats.gp > 0) {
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
  const myTeam = getMyTeam(state);
  const nextOppId = ensureNextOpponent(state);
  const oppTeam = state.league.find((t) => t.id === nextOppId && t.id !== myTeam.id)
    || state.league.find((t) => t.id !== myTeam.id);

  // Build day matchups: User team vs scheduled upcoming opponent + remaining 28 teams paired randomly
  const others = state.league
    .filter((t) => t.id !== myTeam.id && t.id !== oppTeam.id)
    .sort(() => Math.random() - 0.5);

  const userHome = Math.random() < 0.5;
  const tUserA = userHome ? myTeam : oppTeam;
  const tUserB = userHome ? oppTeam : myTeam;
  const uSide = userHome ? 'A' : 'B';

  const box = simulateDetailedBoxScore(state, tUserA, tUserB, uSide, {
    label: `Game ${state.gameDay}`,
    type: 'nba',
    homeSide: 'A'
  });
  if (box.a.score > box.b.score) { tUserA.w++; tUserB.l++; }
  else { tUserB.w++; tUserA.l++; }
  applyBoxToSeasonStats(tUserA, box.a.lines, true);
  applyBoxToSeasonStats(tUserB, box.b.lines, true);
  const uLine = recordUserFromBox(state, box, hooks.addNews, hooks.toast);

  // Process user & AI injuries for this matchup (skip user injury rolls in Coach Mode)
  if (!isCoachMode(state)) {
    processUserInjuryAfterGame(state, uLine ? uLine.min : 0, false, hooks);
  }
  processTeamAIInjuries(state, tUserA, false, hooks);
  processTeamAIInjuries(state, tUserB, false, hooks);

  // Schedule next opponent for matchup preview (with rivalry frequency weighting)
  state.nextOpponentId = pickNextOpponentId(state, oppTeam.id);

  for (let i = 0; i < others.length; i += 2) {
    const tA = others[i];
    const tB = others[i + 1];
    if (!tA || !tB) continue;
    const aWins = fastSimAIGame(state, tA, tB);
    if (aWins) { tA.w++; tB.l++; }
    else { tB.w++; tA.l++; }
    fastSimAIStats(tA);
    fastSimAIStats(tB);
    processTeamAIInjuries(state, tA, false, hooks);
    processTeamAIInjuries(state, tB, false, hooks);
  }

  advanceBrandPerGame(state, hooks.toast);
  earnScoutingPointsForGame(state);

  // Mid-Season NBA Trade Deadline activity (Game 52)
  if (state.gameDay === TRADE_DEADLINE_DAY && !state.deadlineDone) {
    runTradeDeadlineActivity(state, hooks);
  }

  // Low Team Chemistry (<60 Fractured / <40 Toxic) accelerates Locker Room Crisis dilemma triggers
  state.gamesSinceDilemma++;
  const dilemmaCadence = state.chemistry < 40 ? 10 : (state.chemistry < 60 ? 13 : 18);
  if (!state.pendingDilemma && state.gamesSinceDilemma >= dilemmaCadence && state.gameDay < 80 && state.gameDay !== ALL_STAR_GAME_DAY) {
    state.gamesSinceDilemma = 0;
    const crisisChance = state.chemistry < 40 ? 0.85 : (state.chemistry < 60 ? 0.65 : 0);
    if (crisisChance > 0 && Math.random() < crisisChance) {
      state.pendingDilemma = {
        pool: 'locker',
        idx: Math.floor(Math.random() * LOCKER_ROOM_DILEMMAS.length)
      };
    } else {
      state.pendingDilemma = {
        pool: 'general',
        idx: Math.floor(Math.random() * DILEMMAS.length)
      };
    }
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

  const wasInjured = isPlayerInjured(state.player);
  const toSim = Math.max(0, targetDay - state.gameDay);
  for (let i = 0; i < toSim; i++) {
    simOneLeagueDay(state, hooks);

    // Pause cleanly at Mid-Season All-Star Break (Game 45)
    if (state.gameDay === ALL_STAR_GAME_DAY && !state.allStarDone) {
      enterAllStarWeekend(state, hooks);
      return;
    }

    if (!wasInjured && isPlayerInjured(state.player) && count > 1 && state.gameDay < 82) {
      const inj = state.player.injury;
      hooks.toast(`Sim paused at Game ${state.gameDay}: ${inj.name} (Out ${inj.gamesLeft}G)`);
      break;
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

/**
 * Safely simulates day-by-day while resting until the user player reaches 100% health
 * (or pauses cleanly for a Career Decision, All-Star Break, or Offseason).
 */
export function simUntilHealthy(state, hooks = {}) {
  if (!isPlayerInjured(state.player)) {
    if (hooks.toast) hooks.toast('You are already 100% healthy!');
    return { gamesSimmed: 0, healed: true };
  }
  if (state.pendingDilemma) {
    if (hooks.toast) hooks.toast('Resolve your active career decision first!');
    return { gamesSimmed: 0, healed: false };
  }

  // Ensure safe rest mode during rehab simulation
  state.player.injury.playingThrough = false;
  let simmed = 0;
  let guard = 0;

  while (isPlayerInjured(state.player) && guard < 90) {
    guard++;
    if (state.phase === 'regular') {
      if (state.pendingDilemma) {
        if (hooks.toast) hooks.toast(`Rehab paused at Game ${state.gameDay}: Career Decision!`);
        break;
      }
      simOneLeagueDay(state, hooks);
      simmed++;
      if (state.gameDay === ALL_STAR_GAME_DAY && !state.allStarDone) {
        enterAllStarWeekend(state, hooks);
        break;
      }
      if (state.gameDay >= 82) {
        enterPostseason(state, hooks);
        break;
      }
    } else if (state.phase === 'playin') {
      const prevLeft = state.player.injury ? state.player.injury.gamesLeft : 0;
      simPlayInStep(state, 'next', hooks);
      simmed++;
      // If user's team had a bye (seeds 1-6) or missed Play-In, still grant 1G rehab recovery
      if (isPlayerInjured(state.player) && state.player.injury.gamesLeft === prevLeft) {
        processUserInjuryAfterGame(state, 0, true, hooks);
      }
    } else if (state.phase === 'playoffs') {
      const prevLeft = state.player.injury ? state.player.injury.gamesLeft : 0;
      simPlayoffStep(state, 'game', hooks);
      simmed++;
      // If user's team is eliminated or swept and waiting for other series, still recover 1G per game day
      if (isPlayerInjured(state.player) && state.player.injury.gamesLeft === prevLeft) {
        processUserInjuryAfterGame(state, 0, true, hooks);
      }
    } else {
      // allstar or offseason: break cleanly
      break;
    }
  }

  const healed = !isPlayerInjured(state.player);
  if (healed && simmed > 0 && hooks.toast) {
    hooks.toast(`Rehab complete after ${simmed}G — back to 100% health!`);
  }
  return { gamesSimmed: simmed, healed };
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
  if (!isCoachMode(state) && mt.conf === conf && u.seasonStats.gp > 0) {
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
    spawnSponsorOffer(state, 'All-Star Spotlight', hooks);
    hooks.addNews(`${state.player.name} named ${userConf}ern Conference All-Star (${userStarter ? 'Starter' : 'Reserve'})!`);
    hooks.toast(`ALL-STAR SELECTION! Named ${userConf} ${userStarter ? 'Starter' : 'Reserve'} (+35K fans, +75 TP)`);
  } else {
    hooks.toast(`Mid-Season All-Star Break at Game 45 — East vs West rosters announced.`);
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
    hooks.toast(`ALL-STAR MVP! ${asg.mvpLine} (+$150K, +60K fans, +100 TP)`);
  } else {
    hooks.addNews(`${winningSide.name} won the ${state.seasonYear} All-Star Game (${box.a.score}-${box.b.score}). MVP: ${asg.mvpName}.`);
    hooks.toast(`All-Star Final: EAST ${box.a.score} – ${box.b.score} WEST (MVP: ${asg.mvpName})`);
  }
}

export function resumeFromAllStar(state, hooks) {
  state.allStarDone = true;
  state.phase = 'regular';
  if (hooks.toast) hooks.toast('Second half of the regular season is underway (Game 46/82).');
}

// ================================================================
// POSTSEASON: PLAY-IN TOURNAMENT -> NBA PLAYOFFS
// ================================================================

export function enterPostseason(state, hooks) {
  const east = getConfStandings(state, 'East');
  const west = getConfStandings(state, 'West');
  const mvpBoard = getAllMVPCandidates(state);
  const mvp = mvpBoard[0];
  const myTeam = getMyTeam(state);
  const mySeed = (myTeam.conf === 'East' ? east : west).findIndex((t) => t.id === myTeam.id) + 1;

  const awardsWon = [];
  if (isCoachMode(state)) {
    // Evaluate NBA Coach of the Year for Head Coach & GM Mode
    const wonCoty = myTeam.w >= 54 || mySeed === 1 || (myTeam.w >= 48 && mySeed <= 2);
    if (wonCoty) {
      state.coach.stats.coty = (state.coach.stats.coty || 0) + 1;
      state.cash += 350000;
      state.fans += 100000;
      awardsWon.push('Coach of the Year');
      hooks.addNews(`Coach ${state.player.name} named ${state.seasonYear} NBA Coach of the Year (${myTeam.w}-${myTeam.l})!`);
    }
  } else {
    const userRank = mvpBoard.findIndex((x) => x.isUser) + 1;
    if (mvp && mvp.isUser) {
      state.player.careerStats.mvps++;
      state.cash += 500000;
      state.fans += 120000;
      awardsWon.push('NBA MVP');
    }
    if (userRank > 0 && userRank <= 15) {
      state.player.careerStats.allNba++;
      awardsWon.push('All-NBA');
    }
    if (state.allStar && state.allStar.userSelected) {
      awardsWon.push('All-Star');
    }
    if (state.allStar && state.allStar.userWonMvp) {
      awardsWon.push('All-Star MVP');
    }
    if (state.seasonNum === 1) {
      // True Rookie of the Year race: rank user against all league rookies (age <= 20)
      const rookies = [];
      state.league.forEach((t) => {
        const winPct = t.w / Math.max(1, t.w + t.l);
        t.roster.forEach((p) => {
          if (p.age <= 20 && p.gp > 0) {
            const rPpg = p.pts / p.gp;
            const rRpg = p.reb / p.gp;
            const rApg = p.ast / p.gp;
            rookies.push({ isUser: false, score: rPpg + rRpg * 0.55 + rApg * 0.75 + winPct * 6 });
          }
        });
      });
      const uStats = state.player.seasonStats;
      const uGp = Math.max(1, uStats.gp);
      const uWinPct = myTeam.w / Math.max(1, myTeam.w + myTeam.l);
      rookies.push({
        isUser: true,
        score: (uStats.pts / uGp) + (uStats.reb / uGp) * 0.55 + (uStats.ast / uGp) * 0.75 + uWinPct * 6
      });
      rookies.sort((a, b) => b.score - a.score);
      if (rookies[0] && rookies[0].isUser) {
        state.player.careerStats.roty++;
        awardsWon.push('ROTY');
      }
    }
  }

  // Update Dynamic NBA All-Time Records Leaderboard with completed regular season stats & MVP winner
  updateAllTimeRecordsForSeason(state, hooks, { mvpPlayer: mvp });

  const mkConfPlayIn = (conf, standings) => ({
    conf,
    top6: standings.slice(0, 6).map((t) => t.id),
    g78: { a: standings[6].id, b: standings[7].id, sa: 7, sb: 8, scoreA: null, scoreB: null, winner: null, loser: null, boxId: null },
    g910: { a: standings[8].id, b: standings[9].id, sa: 9, sb: 10, scoreA: null, scoreB: null, winner: null, loser: null, boxId: null },
    g8Seed: null, // Populated after stage 0: Loser(7v8) vs Winner(9v10)
    seed7: null,
    seed8: null
  });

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
    hooks.toast(`Playoff Spot Locked (#${mySeed} Seed) — Play-In decides Seeds 7–8.`);
  } else if (mySeed <= 10) {
    hooks.toast(`Play-In Tournament! ${myTeam.name} enter as the #${mySeed} Seed.`);
  } else {
    hooks.toast(`Missed Play-In (#${mySeed} Seed). Sim Play-In & Playoffs to reach Offseason.`);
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
      isPlayIn: true,
      homeSide: 'A'
    });
    match.scoreA = box.a.score;
    match.scoreB = box.b.score;
    match.boxId = box.id;
    const aWins = box.a.score > box.b.score;
    match.winner = aWins ? tA.id : tB.id;
    match.loser = aWins ? tB.id : tA.id;
    const uLine = recordUserFromBox(state, box, hooks.addNews, hooks.toast);
    if (!isCoachMode(state)) {
      processUserInjuryAfterGame(state, uLine ? uLine.min : 0, true, hooks);
    }
    processTeamAIInjuries(state, tA, true, hooks);
    processTeamAIInjuries(state, tB, true, hooks);
    advanceBrandPerGame(state, hooks.toast);
  } else {
    const aWins = fastSimAIGame(state, tA, tB);
    const winPts = 104 + Math.floor(Math.random() * 19);
    const losePts = winPts - (2 + Math.floor(Math.random() * 14));
    match.scoreA = aWins ? winPts : losePts;
    match.scoreB = aWins ? losePts : winPts;
    match.winner = aWins ? tA.id : tB.id;
    match.loser = aWins ? tB.id : tA.id;
    processTeamAIInjuries(state, tA, true, hooks);
    processTeamAIInjuries(state, tB, true, hooks);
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
    mySeed: madePlayoffs ? playoffSeed : pi.mySeed,
    finalsTotals: {}
  };

  if (madePlayoffs) {
    spawnSponsorOffer(state, 'Playoff Spotlight', hooks);
    hooks.toast(`Playoffs Set! ${myTeam.name} enter Round 1 as the #${playoffSeed} Seed.`);
  } else {
    hooks.toast(`Playoffs Set! Eliminated after Play-In — sim forward to Offseason.`);
  }
}

export function simPlayoffStep(state, mode, hooks) {
  if (state.phase !== 'playoffs' || !state.playoffs) return;
  const rNames = ['R1', 'Conf Semis', 'Conf Finals', 'NBA Finals'];
  if (!state.playoffs.finalsTotals) state.playoffs.finalsTotals = {};

  const playOneRoundGame = () => {
    state.playoffs.series.forEach((ser) => {
      if (ser.wa >= 4 || ser.wb >= 4) return;
      const tA = state.league.find((t) => t.id === ser.a);
      const tB = state.league.find((t) => t.id === ser.b);
      const isUser = tA.id === state.player.teamId || tB.id === state.player.teamId;
      const gNum = ser.wa + ser.wb + 1;
      // Authentic NBA 2-2-1-1-1 playoff home-court schedule (Team A is higher seed)
      const homeSide = [1, 2, 5, 7].includes(gNum) ? 'A' : 'B';

      if (isUser) {
        const uSide = tA.id === state.player.teamId ? 'A' : 'B';
        const box = simulateDetailedBoxScore(state, tA, tB, uSide, {
          label: `${rNames[state.playoffs.round]} G${gNum}`,
          type: 'playoff',
          isPlayoff: true,
          homeSide
        });
        if (box.a.score > box.b.score) ser.wa++;
        else ser.wb++;

        // Track actual Finals box scores for legitimate Finals MVP selection
        if (state.playoffs.round === 3) {
          const myBoxTeam = uSide === 'A' ? box.a : box.b;
          myBoxTeam.lines.forEach((l) => {
            const key = l.isUser ? 'USER' : l.id;
            if (!state.playoffs.finalsTotals[key]) {
              state.playoffs.finalsTotals[key] = { name: l.name, isUser: !!l.isUser, score: 0, pts: 0, gp: 0 };
            }
            const rec = state.playoffs.finalsTotals[key];
            rec.gp++;
            rec.pts += l.pts;
            rec.score += l.pts + l.reb * 0.7 + l.ast * 0.9 + l.stl + l.blk;
          });
        }

        const uLine = recordUserFromBox(state, box, hooks.addNews, hooks.toast);
        if (!isCoachMode(state)) {
          processUserInjuryAfterGame(state, uLine ? uLine.min : 0, true, hooks);
        }
        processTeamAIInjuries(state, tA, true, hooks);
        processTeamAIInjuries(state, tB, true, hooks);
        advanceBrandPerGame(state, hooks.toast);

        if (ser.wa >= 4 || ser.wb >= 4) {
          registerPlayoffSeriesForRivalry(state, ser, state.playoffs.round, hooks);
        }
      } else {
        const homeEdge = homeSide === 'A' ? 0.035 : -0.035;
        const probA = Math.min(0.80, Math.max(0.20, 0.5 + (getTeamOVR(state, tA) - getTeamOVR(state, tB)) * 0.030 + homeEdge));
        if (Math.random() < probA) ser.wa++;
        else ser.wb++;
        processTeamAIInjuries(state, tA, true, hooks);
        processTeamAIInjuries(state, tB, true, hooks);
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
        recordFranchiseChampionshipBanner(state, champTeam.id, state.seasonYear);
        state.cash += 1200000;
        state.fans += 350000;
        userResult = 'NBA Champion';

        const finalists = Object.values(state.playoffs.finalsTotals || {}).sort((a, b) => b.score - a.score);
        const fmvp = finalists[0] || null;
        if (isCoachMode(state)) {
          state.coach.stats.rings = (state.coach.stats.rings || 0) + 1;
          const fmvpName = fmvp ? fmvp.name : (champTeam.roster[0] ? champTeam.roster[0].name : 'Team Star');
          state.playoffs.awardsWon.push('Coach Ring');
          hooks.addNews(`Coach ${state.player.name} led ${champTeam.city} ${champTeam.name} to the ${state.seasonYear} NBA Championship! Finals MVP: ${fmvpName}.`);
          hooks.toast(`COACH CHAMPIONS! ${champTeam.city} ${champTeam.name} win it all (FMVP: ${fmvpName})!`);
        } else {
          state.player.careerStats.rings++;
          if (fmvp && fmvp.isUser) {
            state.player.careerStats.fmvps++;
            state.playoffs.awardsWon.push('Finals MVP');
            hooks.addNews(`${champTeam.city} ${champTeam.name} won the ${state.seasonYear} NBA Finals! Finals MVP: ${state.player.name}.`);
            hooks.toast(`NBA CHAMPIONS & FINALS MVP! ${champTeam.city} ${champTeam.name} win it all!`);
          } else {
            const fmvpName = fmvp ? fmvp.name : (champTeam.roster[0] ? champTeam.roster[0].name : 'Team Star');
            hooks.addNews(`${champTeam.city} ${champTeam.name} won the ${state.seasonYear} NBA Finals! Finals MVP: ${fmvpName}.`);
            hooks.toast(`NBA CHAMPIONS! ${champTeam.city} ${champTeam.name} win the Finals (FMVP: ${fmvpName})`);
          }
        }
      } else {
        hooks.addNews(`${champTeam.city} ${champTeam.name} won the ${state.seasonYear} NBA Finals.`);
        hooks.toast(`${champTeam.city} ${champTeam.name} win the ${state.seasonYear} Finals.`);
      }

      // Update All-Time Rings Leaderboard for Championship roster & user
      updateAllTimeRecordsForSeason(state, hooks, { skipAiAccumulation: true, champTeam });
      enterOffseason(state, userResult, `${champTeam.city} ${champTeam.name}`, hooks);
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
  const age = state.player.age + 1;
  const myTeam = getMyTeam(state);
  const baseAnnual = estimateSalary(ovr, Math.max(23, age));

  // Prioritize outside suitors that actually have Cap Space / Tax Room (prevents signing onto capped-out superteams)
  const suitors = state.league
    .filter((t) => t.id !== myTeam.id)
    .map((t) => ({ team: t, payroll: getTeamPayroll(state, t) }))
    .filter((x) => x.payroll + baseAnnual <= SECOND_APRON)
    .sort((a, b) => (a.payroll - b.payroll) + (Math.random() * 25000000 - 12500000))
    .slice(0, 4);

  // Fallback if league is tight: pick 4 lowest-payroll teams
  const pickedOthers = suitors.length >= 3
    ? suitors
    : state.league
        .filter((t) => t.id !== myTeam.id)
        .map((t) => ({ team: t, payroll: getTeamPayroll(state, t) }))
        .sort((a, b) => a.payroll - b.payroll)
        .slice(0, 4);

  return [{ team: myTeam, payroll: getTeamPayroll(state, myTeam) }, ...pickedOthers].map(({ team: t, payroll }, idx) => {
    const mult = idx === 0 ? 1.05 : (0.93 + Math.random() * 0.14);
    const years = ovr >= 85 ? 4 : (ovr >= 78 ? 3 : 2);
    const annual = Math.round((baseAnnual * mult) / 100000) * 100000;
    const proveItAnnual = Math.round((annual * 1.04) / 100000) * 100000;
    const capRoom = Math.max(0, SALARY_CAP - payroll);
    const prof = getTeamStatusProfile(state, t);
    const topStars = [...(t.roster || [])].sort((a, b) => b.ovr - a.ovr).slice(0, 2);
    const starTeammates = topStars.map((sp) => `${sp.name} (${sp.ovr})`).join(', ') || 'Young Core';
    const alphaOvr = topStars[0]?.ovr || 78;
    const secondOvr = topStars[1]?.ovr || 75;
    let promisedRole = `Starting ${state.player.pos} (30 MPG)`;
    if (ovr >= alphaOvr - 1) promisedRole = 'Franchise Alpha (36 MPG)';
    else if (ovr >= secondOvr - 1) promisedRole = 'Co-Star Option (33 MPG)';
    else if (ovr < 76) promisedRole = 'Key 6th Man (24 MPG)';

    return {
      teamId: t.id,
      teamName: `${t.city} ${t.name}`,
      teamOvr: Math.round(getTeamOVR(state, t)),
      record: `${t.w}-${t.l}`,
      tier: prof.tier,
      tierTone: prof.tierTone,
      starTeammates,
      promisedRole,
      annual,
      years,
      proveItAnnual,
      proveItYears: 2,
      capRoom,
      isIncumbent: idx === 0,
      capTag: idx === 0 ? 'Bird Rights' : (capRoom >= annual ? `Cap Space $${fmt(capRoom)}` : `Payroll $${fmt(payroll)}`)
    };
  });
}

export function enterOffseason(state, userResult, champName, hooks = {}) {
  const mt = getMyTeam(state);
  const u = state.player;
  const g = Math.max(1, u.seasonStats.gp);
  const coachMode = isCoachMode(state);

  if (coachMode) {
    const scheme = getCoachScheme(state);
    state.history.unshift({
      year: `${state.seasonYear - 1}-${String(state.seasonYear).slice(2)}`,
      team: mt.id,
      record: `${mt.w}-${mt.l}`,
      ovr: Math.round(getTeamOVR(state, mt)),
      ppg: scheme.shortName,
      rpg: `${state.coach.stats.wins}W`,
      apg: `${state.coach.stats.rings}R`,
      mode: 'coach',
      scheme: scheme.shortName,
      result: userResult
    });

    state.coach.stats.seasons = (state.coach.stats.seasons || 0) + 1;
    state.coach.contract.yearsLeft = Math.max(0, (state.coach.contract.yearsLeft || 1) - 1);
    const needsContract = state.coach.contract.yearsLeft <= 0;
    const coachOffers = needsContract ? generateCoachingOffers(state) : [];

    state.phase = 'offseason';
    state.offseason = {
      step: 'draft_fa',
      champName,
      mvpName: state.playoffs ? state.playoffs.mvpName : 'N/A',
      awardsWon: state.playoffs ? state.playoffs.awardsWon : [],
      fibaEvent: getFibaEventName(state.seasonYear),
      invitedFiba: false,
      fiba: null,
      fibaSummary: null,
      needsContract,
      offers: [],
      coachOffers,
      signed: !needsContract,
      draftClass: null,
      faOpened: false,
      faFinalized: false
    };
    proceedToDraftAndFA(state, hooks);
    return;
  }

  state.history.unshift({
    year: `${state.seasonYear - 1}-${String(state.seasonYear).slice(2)}`,
    team: mt.id,
    record: `${mt.w}-${mt.l}`,
    ovr: getPlayerOVR(state),
    ppg: (u.seasonStats.pts / g).toFixed(1),
    rpg: (u.seasonStats.reb / g).toFixed(1),
    apg: (u.seasonStats.ast / g).toFixed(1),
    mode: 'player',
    result: userResult
  });

  u.contract.yearsLeft--;
  const needsContract = u.contract.yearsLeft <= 0;
  const offers = needsContract ? generateContractOffers(state) : [];
  const myCountry = getCountry(u.nat);
  const healthyForFiba = !isPlayerInjured(u) || u.injury.gamesLeft <= 15;
  const invitedFiba = getPlayerOVR(state) >= myCountry.callOvr && healthyForFiba;

  state.phase = 'offseason';
  state.offseason = {
    step: 'fiba_invite', // fiba_invite -> fiba_play -> draft_room -> draft_fa -> recap
    champName,
    mvpName: state.playoffs ? state.playoffs.mvpName : 'N/A',
    awardsWon: state.playoffs ? state.playoffs.awardsWon : [],
    fibaEvent: getFibaEventName(state.seasonYear),
    invitedFiba,
    fiba: null,
    fibaSummary: null,
    needsContract,
    offers,
    coachOffers: [],
    signed: !needsContract,
    draftClass: null,
    faOpened: false,
    faFinalized: false
  };
}

export function acceptFiba(state, hooks) {
  // Minor late-season tweaks heal during the 2-month gap before August FIBA camp
  if (isPlayerInjured(state.player) && state.player.injury.gamesLeft <= 15) {
    state.player.injury = null;
  }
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
  state.offseason.fibaSummary = 'Skipped international duty and spent the summer in private skill workouts (+130 TP).';
  proceedToDraftAndFA(state, hooks);
  if (state.offseason.step === 'draft_room') {
    hooks.toast('Summer workout complete (+130 TP). Welcome to the NBA Draft Room!');
  } else {
    hooks.toast('Summer workout complete (+130 TP). Draft Recap & Free Agency are open!');
  }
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
        f.medal = 'GOLD MEDAL';
        state.player.careerStats.fibaGold++;
        state.player.careerStats.fibaMedals++;
        state.fans += 95000;
        state.tp += 160;
        if (f.ptsTot / Math.max(1, f.gp) >= 18) {
          state.player.careerStats.fibaMvp++;
          f.medal = 'GOLD MEDAL + FIBA MVP';
        }
        hooks.addNews(`${myTeam.fullName} won GOLD at the ${f.event}!`);
      } else if (!isBronze && !won) {
        f.medal = 'SILVER MEDAL';
        state.player.careerStats.fibaMedals++;
        state.fans += 45000;
        state.tp += 90;
      } else if (isBronze && won) {
        f.medal = 'BRONZE MEDAL';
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
 * Opens the NBA Draft Lottery & Interactive Draft Room (when user has Front Office/GM authority & owned picks),
 * or auto-sims the 60-pick Draft cleanly into a Draft Recap + Free Agency screen otherwise.
 */
export function proceedToDraftAndFA(state, hooks = {}) {
  const res = initOffseasonDraftRoom(state, hooks);
  if (!res.interactive) {
    finalizeDraftAndOpenFreeAgency(state, hooks);
  }
}

/**
 * Finishes any remaining AI Draft picks through Pick #60, opens League-Wide Free Agency Wave 1,
 * refreshes competing user contract offers (or Coaching offers), and transitions to `offseason.step = 'draft_fa'`.
 */
export function finalizeDraftAndOpenFreeAgency(state, hooks = {}) {
  if (!state.offseason) return false;
  if (state.offseason.draftRoom && !state.offseason.draftRoom.completed) {
    simRemainingDraftPicks(state, hooks);
  }
  state.offseason.step = 'draft_fa';

  // Open League-Wide Offseason Free Agency Pool, Bird-Rights Re-Signings, 4-6 AI Trades & AI Wave 1!
  openOffseasonFreeAgency(state, hooks);

  // Refresh user contract offers after Draft & AI Wave 1 so Cap Space & Star Teammates are up to date!
  if (state.offseason.needsContract && !state.offseason.signed) {
    if (isCoachMode(state)) {
      state.offseason.coachOffers = generateCoachingOffers(state);
    } else {
      state.offseason.offers = generateContractOffers(state);
    }
  }
  return true;
}

export function acceptContractOffer(state, idx, hooks, termMode = 'max') {
  const off = state.offseason && state.offseason.offers[idx];
  if (!off) return false;

  const isProveIt = termMode === 'proveit';
  const chosenYears = isProveIt ? (off.proveItYears || 2) : off.years;
  const chosenAnnual = isProveIt ? (off.proveItAnnual || off.annual) : off.annual;

  const prevTeamId = state.player.teamId;
  state.player.teamId = off.teamId;
  state.player.contract = {
    annual: chosenAnnual,
    yearsLeft: chosenYears,
    role: isProveIt
      ? '1+1 Prove-It'
      : (chosenAnnual >= 45000000 ? 'Supermax' : (chosenAnnual >= 30000000 ? 'Max Deal' : 'Starter Deal'))
  };
  state.offseason.signed = true;
  state.offseason.switchedTeams = prevTeamId !== off.teamId;

  const isReSign = prevTeamId === off.teamId;
  const uOvr = getPlayerOVR(state);
  recordTransaction(state, {
    type: isReSign ? 'RE-SIGN' : 'FREE AGENCY',
    phaseTag: 'Offseason',
    playerId: 'USER',
    playerName: state.player.name,
    pos: state.player.pos,
    ovr: uOvr,
    pot: Math.min(99, uOvr + 3),
    age: state.player.age,
    fromTeamId: prevTeamId,
    toTeamId: off.teamId,
    changedTeam: !isReSign,
    summary: `${isReSign ? 'Re-signed' : 'Signed'} ${isProveIt ? '1+1 (2yr)' : `${chosenYears}yr`} / $${fmt(chosenAnnual)} (${off.promisedRole || 'Starter'})`,
    returnSummary: `${chosenYears}yr / $${fmt(chosenAnnual)}`,
    teamsInvolved: isReSign ? [off.teamId] : [prevTeamId, off.teamId],
    isUser: true
  });

  hooks.addNews(`${state.player.name} ${isReSign ? 're-signed' : 'signed'} ${isProveIt ? '1+1' : `${chosenYears}yr`}/$${fmt(chosenAnnual)} with ${off.teamName}.`);
  hooks.toast(`Signed with ${off.teamName} (${isProveIt ? '1+1 Prove-It' : `${chosenYears}yr`} • $${fmt(chosenAnnual)}/yr)!`);
  return true;
}

/**
 * Transitions from Draft & Free Agency into the dedicated Offseason Recap / Transactions step,
 * executing AI Free Agency Wave 2 so Top 10 Moves & My Team Moves show the complete summer ledger.
 */
export function proceedToOffseasonRecap(state, hooks = {}) {
  if (!state.offseason) return false;
  if (state.offseason.step === 'draft_room' || (state.offseason.draftRoom && !state.offseason.draftRoom.completed)) {
    finalizeDraftAndOpenFreeAgency(state, hooks);
  }
  if (!state.offseason.signed) {
    if (hooks.toast) hooks.toast('Sign your Free Agency contract first!');
    return false;
  }
  finalizeOffseasonFreeAgency(state, hooks);
  state.offseason.step = 'recap';
  if (hooks.toast) hooks.toast('Offseason Free Agency & Trades finalized — review the Top 10 League Moves!');
  return true;
}

/**
 * Enforces realistic NBA Salary Cap & Second Apron ($215M) roster turnover during the offseason.
 * Teams exceeding the Second Apron lose expendable high-salary free agents to under-cap clubs
 * and fill open spots with minimum-salary veterans, preventing $300M+ superteam hoarding.
 */
function enforceLeagueSalaryCap(state, hooks, usedNames) {
  const makeMinimumVet = (teamId, pos) => {
    const p = makeBenchPlayer(teamId, pos, 5, usedNames);
    p.age = 25 + Math.floor(Math.random() * 7);
    p.ovr = 70 + Math.floor(Math.random() * 3); // 70-72 OVR vet min
    p.pot = p.ovr;
    p.salary = estimateSalary(p.ovr, p.age); // $2.8M
    p.yearsLeft = 1;
    return p;
  };

  const teamsByPayroll = [...state.league].sort(
    (a, b) => getTeamPayroll(state, b) - getTeamPayroll(state, a)
  );

  teamsByPayroll.forEach((team) => {
    let guard = 0;
    while (getTeamPayroll(state, team) > SECOND_APRON && guard < 8 && team.roster.length >= 10) {
      guard++;
      team.roster.sort((a, b) => b.ovr - a.ovr);

      // Protect the team's #1 franchise star (unless an active player-user is already the franchise #1 on this roster)
      const userIsFranchiseAlpha =
        !isCoachMode(state) &&
        team.id === state.player.teamId &&
        getPlayerOVR(state) >= (team.roster[0] ? team.roster[0].ovr : 0);
      const protectedId = (!userIsFranchiseAlpha && team.roster[0]) ? team.roster[0].id : null;

      // Prefer shedding high-salary non-rookie veterans/secondary stars who walk in Free Agency
      let candidates = team.roster
        .filter((p) => p.id !== protectedId && p.age >= 23 && p.salary >= 9500000)
        .sort((a, b) => (b.salary - a.salary) || (a.ovr - b.ovr));

      if (candidates.length === 0) {
        candidates = team.roster
          .filter((p) => p.id !== protectedId && p.salary > 5000000)
          .sort((a, b) => (b.salary - a.salary) || (a.ovr - b.ovr));
      }
      if (candidates.length === 0) break;

      const departing = candidates[0];

      // Find an under-cap / under-apron team that can absorb this free agent's contract
      const destinations = state.league
        .filter((t) => t.id !== team.id && getTeamPayroll(state, t) + departing.salary <= SECOND_APRON - 2500000)
        .sort((a, b) => getTeamPayroll(state, a) - getTeamPayroll(state, b));

      // Remove departing player from over-apron team and fill with vet minimum
      team.roster = team.roster.filter((p) => p.id !== departing.id);
      team.roster.push(makeMinimumVet(team.id, departing.pos));

      if (destinations.length > 0) {
        const dest = destinations[0];
        departing.yearsLeft = Math.max(2, departing.yearsLeft || 2);
        dest.roster.push(departing);
        // Keep destination at 13 players by waiving lowest-impact veteran depth (never waiving high-POT youth)
        if (dest.roster.length > 13) {
          dest.roster.sort((a, b) => {
            const aKeep = a.ovr + (a.age <= 22 ? Math.max(4, (a.pot - a.ovr) * 0.6) : 0);
            const bKeep = b.ovr + (b.age <= 22 ? Math.max(4, (b.pot - b.ovr) * 0.6) : 0);
            return bKeep - aKeep;
          });
          dest.roster = dest.roster.slice(0, 13);
        }
        recordTransaction(state, {
          type: 'FREE AGENCY',
          phaseTag: 'Offseason',
          playerId: departing.id,
          playerName: departing.name,
          pos: departing.pos,
          ovr: departing.ovr,
          pot: departing.pot,
          age: departing.age,
          fromTeamId: team.id,
          toTeamId: dest.id,
          changedTeam: true,
          summary: `Signed ${departing.yearsLeft}yr / $${fmt(departing.salary)} (2nd Apron Cap Casualty)`,
          returnSummary: `${departing.yearsLeft}yr / $${fmt(departing.salary)}`,
          teamsInvolved: [team.id, dest.id]
        });
        if (departing.ovr >= 83 && hooks && hooks.addNews) {
          hooks.addNews(`Free Agency: ${departing.name} (${departing.ovr} OVR) left ${team.id} to sign with the ${dest.city} ${dest.name}.`);
        }
      } else if (departing.ovr >= 85 && hooks && hooks.addNews) {
        // Fallback: sign with lowest-payroll club on a slight market discount if entire league is near the apron
        const fallback = state.league
          .filter((t) => t.id !== team.id)
          .sort((a, b) => getTeamPayroll(state, a) - getTeamPayroll(state, b))[0];
        if (fallback) {
          const room = Math.max(5200000, SECOND_APRON - getTeamPayroll(state, fallback) - 2000000);
          departing.salary = Math.min(departing.salary, Math.round(room / 100000) * 100000);
          departing.yearsLeft = Math.max(2, departing.yearsLeft || 2);
          fallback.roster.push(departing);
          if (fallback.roster.length > 13) {
            fallback.roster.sort((a, b) => b.ovr - a.ovr);
            fallback.roster = fallback.roster.slice(0, 13);
          }
          recordTransaction(state, {
            type: 'FREE AGENCY',
            phaseTag: 'Offseason',
            playerId: departing.id,
            playerName: departing.name,
            pos: departing.pos,
            ovr: departing.ovr,
            pot: departing.pot,
            age: departing.age,
            fromTeamId: team.id,
            toTeamId: fallback.id,
            changedTeam: true,
            summary: `Signed ${departing.yearsLeft}yr / $${fmt(departing.salary)} (Cap Space)`,
            returnSummary: `${departing.yearsLeft}yr / $${fmt(departing.salary)}`,
            teamsInvolved: [team.id, fallback.id]
          });
          hooks.addNews(`Free Agency: ${departing.name} (${departing.ovr} OVR) left ${team.id} to sign with the ${fallback.city} ${fallback.name}.`);
        }
      }
    }
  });

  state.league.forEach((t) => t.roster.sort((a, b) => b.ovr - a.ovr));
  deduplicateLeagueRosters(state);
}

/**
 * NBA 2K-style Offseason Progression:
 * - Finalizes League-Wide Free Agency Wave 2 (if not already finalized on Recap step)
 * - Applies actual owned draft picks onto owning rosters
 * - Consumes current year's picks & issues fresh +3 year picks for all 30 teams
 * - Realistic youth growth (ages 19-25), steady prime plateau (ages 26-30), gentle decline (ages 31+)
 * - Enforces NBA Salary Cap & Second Apron ($215M) Free Agency roster movement & zero duplicates
 */
export function startNextSeason(state, hooks) {
  if (!state.offseason) return false;

  // Ensure unfinished Draft Room picks & Free Agency Wave 1 finish if caller jumped ahead
  if (state.offseason.step === 'draft_room' || (state.offseason.draftRoom && !state.offseason.draftRoom.completed)) {
    finalizeDraftAndOpenFreeAgency(state, hooks);
  }
  if (!state.offseason.signed) {
    hooks.toast('Sign your Free Agency contract first!');
    return false;
  }

  // Ensure AI Free Agency Wave 2 runs cleanly even if caller skips recap screen directly
  if (!state.offseason.faFinalized) {
    finalizeOffseasonFreeAgency(state, hooks);
  }

  const finishedYear = state.seasonYear;

  // Inject any drafted rookies not yet added during Draft Room (all Round 1 picks + user team's Round 2 picks)
  if (Array.isArray(state.offseason.draftClass)) {
    state.offseason.draftClass.forEach((dc) => {
      if (dc.round === 1 || dc.ownerTeamId === state.player.teamId) {
        const tm = state.league.find((t) => t.id === dc.ownerTeamId);
        if (tm && !tm.roster.some((x) => x.id === dc.player.id || x.name.toLowerCase() === dc.player.name.toLowerCase())) {
          tm.roster.push(dc.player);
        }
      }
    });
  }

  // User aging + realistic organic offseason growth (respects archetype caps) + gentle late-career decline (Player Mode only)
  state.player.age++;
  if (!isCoachMode(state)) {
    if (state.player.age <= 23) {
      const attrKeys = Object.keys(state.player.attrs).sort(() => Math.random() - 0.5);
      for (const k of attrKeys) {
        const cap = getPlayerAttrCap(state, k);
        if (state.player.attrs[k] < cap - 3) {
          state.player.attrs[k]++;
          break;
        }
      }
    } else if (state.player.age >= 33 && state.player.age % 2 === 1) {
      if (state.player.attrs.athleticism > 72) {
        state.player.attrs.athleticism--;
      }
    }
  }

  const usedNames = new Set();
  state.league.forEach((t) => t.roster.forEach((p) => usedNames.add(p.name)));
  (state.freeAgencyPool || []).forEach((p) => usedNames.add(p.name));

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

      // Newly drafted rookies enter their rookie campaign at their exact drafted age & ratings
      if (p.justDrafted) {
        if (typeof p.yearsLeft !== 'number' || p.yearsLeft < 1) p.yearsLeft = 4;
        return;
      }

      p.age++;

      if (p.age <= 22) {
        // Rapid rookie/sophomore development toward POT
        if (p.ovr < p.pot) {
          const baseJump = 1 + Math.floor(Math.random() * 3); // +1 to +3
          const duoBonus = duoSessions > 0 ? Math.min(2, Math.ceil(duoSessions * 0.5)) : 0;
          p.ovr = Math.min(p.pot, p.ovr + baseJump + duoBonus);
        }
        // Modest natural breakout rate; meaningfully accelerated by Duo Workouts
        if (Math.random() < (0.06 + Math.min(0.22, duoSessions * 0.08))) {
          p.pot = Math.min(98, p.pot + 1);
        }
      } else if (p.age <= 25) {
        // Developing into prime
        if (p.ovr < p.pot && (Math.random() < 0.62 || duoSessions > 0)) {
          const step = (duoSessions > 0 || (p.pot - p.ovr >= 5 && Math.random() < 0.35)) ? 2 : 1;
          p.ovr = Math.min(p.pot, p.ovr + step);
        }
        if (duoSessions > 0 && Math.random() < Math.min(0.16, duoSessions * 0.06)) {
          p.pot = Math.min(98, p.pot + 1);
        }
      } else if (p.age <= 30) {
        // Prime plateau (ages 26-30): steady peak without runaway league inflation
        if (p.ovr < p.pot && Math.random() < 0.35) {
          p.ovr = Math.min(p.pot, p.ovr + 1);
        } else if (p.age <= 28 && p.ovr < 92 && Math.random() < 0.04) {
          p.ovr++;
          p.pot = Math.max(p.pot, p.ovr);
        }
      } else if (p.age <= 34) {
        // Gentle early veteran decline
        const r = Math.random();
        const drop = r < 0.48 ? 1 : (r < 0.65 ? 2 : 0);
        p.ovr = Math.max(68, p.ovr - drop);
        p.pot = p.ovr;
      } else {
        // Late veteran twilight
        const drop = 1 + (Math.random() < 0.60 ? 1 : 0) + (p.age >= 38 && Math.random() < 0.45 ? 1 : 0);
        p.ovr = Math.max(66, p.ovr - drop);
        p.pot = p.ovr;
      }

      // Preserve signed multi-year deals; update rookie-scale / expiring market values
      if (p.age <= 22 || !p.salary || (p.yearsLeft || 1) <= 1) {
        p.salary = estimateSalary(p.ovr, p.age);
      }
      if (typeof p.yearsLeft !== 'number' || p.yearsLeft < 1) {
        p.yearsLeft = 1;
      }
    });

    // Retire aging veterans & keep 13-man roster protecting newly drafted rookies & high-POT youth
    team.roster = team.roster.filter((p) => !(p.age >= 38 && p.ovr <= 76) && p.age <= 42);
    team.roster.sort((a, b) => {
      const aKeep = a.ovr + (a.justDrafted ? 24 : 0) + (a.age <= 22 ? Math.max(4, (a.pot - a.ovr) * 0.6) : 0);
      const bKeep = b.ovr + (b.justDrafted ? 24 : 0) + (b.age <= 22 ? Math.max(4, (b.pot - b.ovr) * 0.6) : 0);
      return bKeep - aKeep;
    });
    if (team.roster.length > 13) team.roster = team.roster.slice(0, 13);
    while (team.roster.length < 13) {
      const pos = ['PG', 'SG', 'SF', 'PF', 'C'][team.roster.length % 5];
      const filler = makeBenchPlayer(team.id, pos, 5, usedNames);
      filler.yearsLeft = 1 + Math.floor(Math.random() * 2);
      team.roster.push(filler);
    }
    team.roster.forEach((p) => { if (p.justDrafted) delete p.justDrafted; });
    team.roster.sort((a, b) => b.ovr - a.ovr);
  });

  // Enforce Salary Cap & Second Apron Free Agency movement across all 30 teams
  enforceLeagueSalaryCap(state, hooks, usedNames);
  deduplicateLeagueRosters(state);

  // Reconcile Coach Mode custom Starting 5 with new roster
  if (isCoachMode(state)) {
    const mtNow = getMyTeam(state);
    const validIds = new Set((mtNow.roster || []).map((p) => p.id));
    state.coach.starterIds = (state.coach.starterIds || []).filter((id) => validIds.has(id));
    for (const rp of (mtNow.roster || [])) {
      if (state.coach.starterIds.length >= 5) break;
      if (!state.coach.starterIds.includes(rp.id)) state.coach.starterIds.push(rp.id);
    }
  }

  const switchedTeams = !!(state.offseason && state.offseason.switchedTeams);

  state.seasonYear++;
  state.seasonNum++;
  if (state.dynasty) state.dynasty.totalSeasons = (state.dynasty.totalSeasons || 0) + 1;
  state.retirementReminderDismissed = false;
  state.phase = 'regular';
  state.gameDay = 0;
  state.allStarDone = false;
  state.deadlineDone = false;
  state.mleUsedThisSeason = false;
  state.allStar = null;
  state.playIn = null;
  state.playoffs = null;
  state.offseason = null;
  state.tradesThisSeason = 0;
  state.duoWorkoutCooldown = 0;
  state.pendingDilemma = null;
  state.player.seasonStats = { gp: 0, min: 0, pts: 0, reb: 0, ast: 0, stl: 0, blk: 0, fgm: 0, fga: 0, tpm: 0, tpa: 0, tov: 0 };

  // Summer medical rehab, arena counters & fresh 60-prospect Draft Class for the new NBA season!
  processOffseasonRecovery(state);
  resetSeasonArenaCounters(state);
  resetSeasonDraftClass(state);
  ensureDynastyAndRecordsState(state);

  applyOffseasonCoreChemistry(state, switchedTeams);
  state.nextOpponentId = pickNextOpponentId(state);

  if (state.brand) {
    state.brand.dropsThisSeason = 0;
    state.brand.dropCooldown = Math.min(state.brand.dropCooldown || 0, 6);
  }
  spawnSponsorOffer(state, 'Preseason Pitch', hooks);

  hooks.toast(`Season ${state.seasonYear - 1}-${String(state.seasonYear).slice(2)} Tip-Off!`);
  return true;
}
