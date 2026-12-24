/**
 * LEGACY 99 v4.6 — Team Chemistry Engine & Organic Franchise Rivalries
 *
 * Team Chemistry:
 *  - 5 vivid tiers: Toxic (0-39%), Fractured (40-59%), Neutral (60-74%),
 *    Locked In (75-89%), Brotherhood (90-100%).
 *  - Real gameplay impact on effective Team OVR (-3.5 to +3.5), 4Q clutch,
 *    team FG% (-3.2% to +3.5%), assist conversion (APG), turnovers,
 *    Duo Workout TP/POT growth (-10% to +20%), and locker room dilemmas.
 *  - Tracks recent drivers for the tappable Chemistry Breakdown Sheet.
 *
 * Organic Franchise Rivalries:
 *  - Automatically forged per franchise pair upon 2+ Playoff series meetings,
 *    any NBA Finals clash, or any Game 7 battle.
 *  - Escalates organically: Heated -> Bitter -> Historic.
 *  - Tracks Regular Season + Playoff H2H records, grants +35% Fans,
 *    sharper Chemistry swings (+3 win / -2 loss), and stores a
 *    Rivalry Demand Boost (+25%) hook for Arena Ticketing.
 */

export const RIVALRY_DEMAND_BOOST = 0.25; // +25% Arena Ticketing demand hook
export const RIVALRY_FANS_MULT = 1.35;    // +35% extra Fans in rival games
export const RIVALRY_WIN_CHEM = 3.0;
export const RIVALRY_LOSS_CHEM = -2.0;

export const CHEMISTRY_TIERS = [
  {
    id: 'toxic',
    name: 'Toxic',
    min: 0,
    max: 39,
    hex: '#FF3B30',
    rgb: '255, 59, 48',
    pillTone: 'red',
    ovrMod: -3.5,
    clutchMod: -2.2,
    fgBonus: -0.032,
    astConvMult: 0.86,
    tovMod: 0.75,
    duoTpMult: 0.90,
    duoPotBonus: 0,
    dilemmaRisk: 'High',
    summary: 'Locker room fractures hurt ball movement, shot quality, and late-game composure.'
  },
  {
    id: 'fractured',
    name: 'Fractured',
    min: 40,
    max: 59,
    hex: '#FF9F0A',
    rgb: '255, 159, 10',
    pillTone: 'accent',
    ovrMod: -1.6,
    clutchMod: -1.0,
    fgBonus: -0.015,
    astConvMult: 0.94,
    tovMod: 0.35,
    duoTpMult: 0.96,
    duoPotBonus: 0,
    dilemmaRisk: 'Elevated',
    summary: 'Inconsistent trust leads to extra turnovers, cold stretches, and media noise.'
  },
  {
    id: 'neutral',
    name: 'Neutral',
    min: 60,
    max: 74,
    hex: '#A1A1AA',
    rgb: '161, 161, 170',
    pillTone: '',
    ovrMod: 0.0,
    clutchMod: 0.0,
    fgBonus: 0.0,
    astConvMult: 1.00,
    tovMod: 0.0,
    duoTpMult: 1.00,
    duoPotBonus: 0,
    dilemmaRisk: 'Low',
    summary: 'Professional baseline cohesion. Stack wins and Duo Workouts to unlock elite buffs.'
  },
  {
    id: 'locked',
    name: 'Locked In',
    min: 75,
    max: 89,
    hex: '#30D158',
    rgb: '48, 209, 88',
    pillTone: 'green',
    ovrMod: 1.8,
    clutchMod: 1.2,
    fgBonus: 0.018,
    astConvMult: 1.10,
    tovMod: -0.35,
    duoTpMult: 1.10,
    duoPotBonus: 0.10,
    dilemmaRisk: 'None',
    summary: 'Crisp reads and trusted rotations boost efficiency, assists, and Duo development.'
  },
  {
    id: 'brotherhood',
    name: 'Brotherhood',
    min: 90,
    max: 100,
    hex: '#A6FF00',
    rgb: '166, 255, 0',
    pillTone: 'lime',
    ovrMod: 3.5,
    clutchMod: 2.5,
    fgBonus: 0.035,
    astConvMult: 1.20,
    tovMod: -0.65,
    duoTpMult: 1.20,
    duoPotBonus: 0.20,
    dilemmaRisk: 'None',
    summary: 'Championship-grade telepathy: peak Team OVR, lethal 4th quarters, and +20% Duo gains.'
  }
];

export const RIVALRY_LEVELS = {
  1: { name: 'Heated', tone: 'accent', hex: '#FF9F0A' },
  2: { name: 'Bitter', tone: 'red', hex: '#FF2D55' },
  3: { name: 'Historic', tone: 'rivalry', hex: '#FF2D55' }
};

export function clampChemistry(val) {
  const n = Number(val);
  if (!Number.isFinite(n)) return 72;
  return Math.max(0, Math.min(100, Math.round(n * 10) / 10));
}

export function getChemistryTier(chemistry) {
  const c = Math.round(clampChemistry(chemistry));
  for (const tier of CHEMISTRY_TIERS) {
    if (c >= tier.min && c <= tier.max) return tier;
  }
  return CHEMISTRY_TIERS[2];
}

export function getChemistryProfile(chemistry) {
  const value = clampChemistry(chemistry);
  const rounded = Math.round(value);
  const tier = getChemistryTier(rounded);
  return {
    value,
    rounded,
    ...tier
  };
}

export function ensureChemistryRivalryState(state) {
  if (!state) return;
  if (typeof state.chemistry !== 'number' || !Number.isFinite(state.chemistry)) {
    state.chemistry = 72;
  } else {
    state.chemistry = clampChemistry(state.chemistry);
  }
  if (!Array.isArray(state.chemDrivers)) state.chemDrivers = [];
  if (typeof state.teamStreak !== 'number') state.teamStreak = 0;
  if (!state.rivalries || typeof state.rivalries !== 'object' || Array.isArray(state.rivalries)) {
    state.rivalries = {};
  }
  if (!Array.isArray(state.coreRosterIds)) {
    const mt = (state.league || []).find((t) => t.id === state.player?.teamId);
    state.coreRosterIds = mt ? mt.roster.slice(0, 8).map((p) => p.id) : [];
  }
  if (!('nextOpponentId' in state)) {
    state.nextOpponentId = null;
  }
}

/**
 * Applies a chemistry change clamped strictly to [0, 100] and logs/coalesces
 * the driver into state.chemDrivers for the Chemistry Breakdown Sheet.
 */
export function adjustChemistry(state, delta, label = 'Team Activity') {
  ensureChemistryRivalryState(state);
  const d = Math.round(delta * 10) / 10;
  if (d === 0) return state.chemistry;

  const prev = state.chemistry;
  const next = clampChemistry(prev + d);
  state.chemistry = next;

  if (label && Math.abs(d) >= 0.4) {
    const drivers = state.chemDrivers;
    const seasonNum = state.seasonNum || 1;
    const gameDay = state.gameDay || 0;
    const existingIdx = drivers.findIndex(
      (item) => item.label === label && item.seasonNum === seasonNum && Math.sign(item.delta) === Math.sign(d)
    );
    if (existingIdx >= 0 && existingIdx <= 4) {
      const ex = drivers[existingIdx];
      ex.delta = Math.round((ex.delta + d) * 10) / 10;
      ex.gameDay = gameDay;
      ex.count = (ex.count || 1) + 1;
      drivers.splice(existingIdx, 1);
      drivers.unshift(ex);
    } else {
      drivers.unshift({
        label,
        delta: d,
        gameDay,
        seasonNum,
        count: 1
      });
    }
    if (drivers.length > 8) drivers.length = 8;
  }

  return next;
}

/**
 * Updates win/loss streak, rivalry swings, and playmaking chemistry drivers after an official NBA game.
 */
export function applyPostGameChemistry(state, won, uLine, oppId, isRivalry = false) {
  ensureChemistryRivalryState(state);

  if (won) {
    state.teamStreak = state.teamStreak > 0 ? state.teamStreak + 1 : 1;
  } else {
    state.teamStreak = state.teamStreak < 0 ? state.teamStreak - 1 : -1;
  }

  const highExpectations = state.chemistry >= 86;

  // Rivalry games trigger sharper Chemistry swings (+3 win / -2 loss)
  if (isRivalry) {
    if (won) {
      adjustChemistry(state, RIVALRY_WIN_CHEM, `Rivalry Win vs ${oppId}`);
    } else {
      adjustChemistry(state, RIVALRY_LOSS_CHEM, `Rivalry Loss vs ${oppId}`);
    }
  } else {
    const winStep = highExpectations ? 0.15 : 0.30;
    const lossStep = highExpectations ? -1.15 : -0.55;
    state.chemistry = clampChemistry(state.chemistry + (won ? winStep : lossStep));
  }

  // Win streak & losing streak drivers
  if (state.teamStreak === 3) {
    adjustChemistry(state, 1.5, 'Win Streak');
  } else if (state.teamStreak >= 4 && state.teamStreak <= 8) {
    adjustChemistry(state, highExpectations ? 0.4 : 0.7, 'Win Streak');
  } else if (state.teamStreak === -3) {
    adjustChemistry(state, -2.5, 'Losing Streak');
  } else if (state.teamStreak <= -4) {
    adjustChemistry(state, -1.5, 'Losing Streak');
  }

  // Unselfish playmaking vs hero-ball friction
  if (uLine) {
    const isGuard = state.player.pos === 'PG' || state.player.pos === 'SG';
    const highAstBar = isGuard ? 10 : 8;
    if (uLine.ast >= highAstBar && uLine.tov <= 2) {
      adjustChemistry(state, highExpectations ? 0.4 : 0.7, 'Unselfish Playmaking');
    } else if (!won && uLine.fga >= 22 && uLine.ast <= 1) {
      adjustChemistry(state, -1.2, 'Hero-Ball Friction');
    }
  }
}

/**
 * Evaluates offseason roster continuity for the user's franchise and snapshots the new core.
 */
export function applyOffseasonCoreChemistry(state, switchedTeams = false) {
  ensureChemistryRivalryState(state);
  const mt = (state.league || []).find((t) => t.id === state.player.teamId);
  if (!mt) return;

  state.teamStreak = 0;

  if (switchedTeams) {
    state.chemistry = 68;
    state.chemDrivers = [{
      label: `New Locker Room (${mt.id})`,
      delta: 0,
      gameDay: 0,
      seasonNum: state.seasonNum || 1,
      count: 1
    }];
  } else {
    // Natural offseason reset pressure on extreme chemistry before evaluating continuity
    if (state.chemistry > 82) {
      state.chemistry = clampChemistry(82 + (state.chemistry - 82) * 0.45);
    }
    if (Array.isArray(state.coreRosterIds) && state.coreRosterIds.length > 0) {
      const curIds = new Set(mt.roster.map((p) => p.id));
      const kept = state.coreRosterIds.filter((id) => curIds.has(id)).length;
      if (kept >= 6) {
        adjustChemistry(state, 5.0, `Core Continuity (${kept} Retained)`);
      } else if (kept >= 4) {
        adjustChemistry(state, 3.0, `Core Continuity (${kept} Retained)`);
      } else if (kept <= 2) {
        adjustChemistry(state, -4.0, 'Heavy Roster Overhaul');
      }
    }
  }

  state.coreRosterIds = mt.roster.slice(0, 8).map((p) => p.id);
}

// ================================================================
// ORGANIC FRANCHISE RIVALRIES ENGINE
// ================================================================

export function getRivalryPairKey(teamAId, teamBId) {
  return [teamAId, teamBId].sort().join('_');
}

export function getOrCreatePairRecord(state, teamAId, teamBId) {
  ensureChemistryRivalryState(state);
  const key = getRivalryPairKey(teamAId, teamBId);
  if (!state.rivalries[key]) {
    const sorted = [teamAId, teamBId].sort();
    state.rivalries[key] = {
      pairKey: key,
      teams: sorted,
      active: false,
      intensity: 0,
      levelName: null,
      playoffSeries: 0,
      finalsMeetings: 0,
      game7s: 0,
      h2h: {
        [sorted[0]]: { regW: 0, regL: 0, poW: 0, poL: 0, seriesW: 0, seriesL: 0 },
        [sorted[1]]: { regW: 0, regL: 0, poW: 0, poL: 0, seriesW: 0, seriesL: 0 }
      },
      originReason: '',
      forgedSeason: null,
      lastMetSeason: state.seasonYear || 2027,
      ticketDemandBoost: RIVALRY_DEMAND_BOOST
    };
  }
  const rec = state.rivalries[key];
  if (!rec.h2h) rec.h2h = {};
  if (!rec.h2h[teamAId]) rec.h2h[teamAId] = { regW: 0, regL: 0, poW: 0, poL: 0, seriesW: 0, seriesL: 0 };
  if (!rec.h2h[teamBId]) rec.h2h[teamBId] = { regW: 0, regL: 0, poW: 0, poL: 0, seriesW: 0, seriesL: 0 };
  if (typeof rec.ticketDemandBoost !== 'number') rec.ticketDemandBoost = RIVALRY_DEMAND_BOOST;
  return rec;
}

export function getActiveRivalry(state, teamAId, teamBId) {
  if (!state || !state.rivalries || !teamAId || !teamBId || teamAId === teamBId) return null;
  const rec = state.rivalries[getRivalryPairKey(teamAId, teamBId)];
  return (rec && rec.active) ? rec : null;
}

export function getMatchupTicketDemandBoost(state, teamAId, teamBId) {
  const riv = getActiveRivalry(state, teamAId, teamBId);
  return riv ? (riv.ticketDemandBoost || RIVALRY_DEMAND_BOOST) : 0;
}

/**
 * Records a single game result (Regular Season or Postseason) in the franchise H2H ledger.
 */
export function recordRivalryGameResult(state, winnerId, loserId, isPostseason = false) {
  if (!winnerId || !loserId || winnerId === loserId) return;
  const rec = getOrCreatePairRecord(state, winnerId, loserId);
  rec.lastMetSeason = state.seasonYear || 2027;
  if (isPostseason) {
    rec.h2h[winnerId].poW++;
    rec.h2h[loserId].poL++;
  } else {
    rec.h2h[winnerId].regW++;
    rec.h2h[loserId].regL++;
  }
}

function calcRivalryIntensity(rec) {
  const score = (rec.playoffSeries || 0) + (rec.finalsMeetings || 0) * 2 + (rec.game7s || 0) * 2;
  if (score >= 6 || rec.finalsMeetings >= 2 || rec.playoffSeries >= 4) return 3;
  if (score >= 4 || rec.playoffSeries >= 3 || (rec.playoffSeries >= 2 && (rec.finalsMeetings >= 1 || rec.game7s >= 1))) return 2;
  return 1;
}

/**
 * Evaluates a completed playoff series involving the user's franchise and organically forges
 * or escalates a Rivalry (Heated -> Bitter -> Historic) when triggered by:
 *  - 2+ Playoff series meetings
 *  - Any NBA Finals clash
 *  - Any Game 7 battle
 */
export function registerPlayoffSeriesForRivalry(state, series, roundIdx, hooks = {}) {
  if (!series || series.rivalryLogged) return null;
  const myTeamId = state.player.teamId;
  if (series.a !== myTeamId && series.b !== myTeamId) return null;

  series.rivalryLogged = true;
  const winnerId = series.wa >= 4 ? series.a : series.b;
  const loserId = series.wa >= 4 ? series.b : series.a;
  const oppId = series.a === myTeamId ? series.b : series.a;
  const isFinals = roundIdx === 3;
  const isGame7 = (series.wa + series.wb) >= 7;

  const rec = getOrCreatePairRecord(state, myTeamId, oppId);
  rec.playoffSeries = (rec.playoffSeries || 0) + 1;
  if (isFinals) rec.finalsMeetings = (rec.finalsMeetings || 0) + 1;
  if (isGame7) rec.game7s = (rec.game7s || 0) + 1;
  rec.h2h[winnerId].seriesW = (rec.h2h[winnerId].seriesW || 0) + 1;
  rec.h2h[loserId].seriesL = (rec.h2h[loserId].seriesL || 0) + 1;
  rec.lastMetSeason = state.seasonYear || 2027;

  const meetsForgeCondition = rec.playoffSeries >= 2 || rec.finalsMeetings >= 1 || rec.game7s >= 1;
  if (!meetsForgeCondition) return null;

  const wasActive = !!rec.active;
  const prevIntensity = rec.intensity || 0;
  rec.active = true;
  rec.intensity = Math.max(prevIntensity, calcRivalryIntensity(rec));
  rec.levelName = RIVALRY_LEVELS[rec.intensity].name;
  rec.ticketDemandBoost = RIVALRY_DEMAND_BOOST;

  if (!wasActive) {
    rec.forgedSeason = state.seasonYear || 2027;
    if (isFinals) rec.originReason = `${state.seasonYear} NBA Finals Showdown`;
    else if (isGame7) rec.originReason = `${state.seasonYear} Game 7 Thriller`;
    else rec.originReason = `${rec.playoffSeries} Playoff Series Clashes`;

    const myTeam = state.league.find((t) => t.id === myTeamId);
    const oppTeam = state.league.find((t) => t.id === oppId);
    const pairLabel = `${myTeam ? myTeam.name : myTeamId} vs ${oppTeam ? oppTeam.name : oppId}`;
    if (hooks.addNews) {
      hooks.addNews(`RIVALRY FORGED: ${pairLabel} (${rec.levelName}) — ${rec.originReason}!`);
    }
    if (hooks.toast) {
      hooks.toast(`RIVALRY FORGED: ${myTeamId} vs ${oppId} (${rec.levelName})!`);
    }
  } else if (rec.intensity > prevIntensity) {
    if (hooks.addNews) {
      hooks.addNews(`RIVALRY ESCALATED: ${myTeamId} vs ${oppId} reached ${rec.levelName.toUpperCase()} intensity!`);
    }
    if (hooks.toast) {
      hooks.toast(`RIVALRY ESCALATED: ${myTeamId} vs ${oppId} is now ${rec.levelName}!`);
    }
  }

  return rec;
}

/**
 * Returns active rivalries sorted by intensity & playoff history.
 * If teamId is provided, filters to rivalries involving that franchise.
 */
export function getActiveRivalries(state, teamId = null) {
  if (!state || !state.rivalries) return [];
  return Object.values(state.rivalries)
    .filter((r) => r && r.active && (!teamId || (r.teams && r.teams.includes(teamId))))
    .sort((a, b) =>
      (b.intensity - a.intensity) ||
      ((b.finalsMeetings || 0) - (a.finalsMeetings || 0)) ||
      ((b.playoffSeries || 0) - (a.playoffSeries || 0)) ||
      ((b.lastMetSeason || 0) - (a.lastMetSeason || 0))
    );
}

/**
 * Picks and caches the next regular-season opponent for the user's team so matchup previews
 * can display RIVALRY badges prior to tip-off. Gives active rivals slightly higher schedule frequency.
 */
export function pickNextOpponentId(state, excludeTeamId = null) {
  if (!state || !Array.isArray(state.league) || state.league.length < 2) return null;
  const myId = state.player.teamId;
  const myTeam = state.league.find((t) => t.id === myId);
  const candidates = state.league.filter((t) => t.id !== myId && t.id !== excludeTeamId);
  if (candidates.length === 0) return null;

  const weighted = [];
  candidates.forEach((t) => {
    const isRiv = !!getActiveRivalry(state, myId, t.id);
    const sameConf = myTeam && t.conf === myTeam.conf;
    const weight = isRiv ? 4 : (sameConf ? 2 : 1);
    for (let i = 0; i < weight; i++) weighted.push(t.id);
  });
  return weighted[Math.floor(Math.random() * weighted.length)];
}

export function ensureNextOpponent(state) {
  ensureChemistryRivalryState(state);
  const myId = state.player.teamId;
  const valid = state.nextOpponentId &&
    state.nextOpponentId !== myId &&
    state.league.some((t) => t.id === state.nextOpponentId);
  if (!valid) {
    state.nextOpponentId = pickNextOpponentId(state);
  }
  return state.nextOpponentId;
}
