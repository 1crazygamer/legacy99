/**
 * LEGACY 99 v4.7 — Realistic NBA Injury System
 *
 * Covers both the user player and all 30 NBA rosters:
 *  - Per-game injury checks scaled by minutes played, age (higher risk at 33+),
 *    Athleticism/Durability, and Team Bio-Lab Medical Staff level (10-25% faster recovery & lower risk).
 *  - Authentic NBA severity tiers:
 *      Day-to-Day (~55%): 1-4 games
 *      Minor      (~30%): 5-14 games
 *      Moderate   (~12%): 15-32 games
 *      Major      (~3%, 1.5% for user): 40-75 games
 *  - Safe user recovery flow: Rest & Heal 100% (DNP - Injured) vs. Play Through Pain
 *    (-5 OVR penalty & aggravation risk for Day-to-Day / Minor injuries).
 */

export const INJURY_TIERS = {
  dayToDay: {
    id: 'dayToDay',
    label: 'Day-to-Day',
    weightAI: 0.55,
    weightUser: 0.565,
    minGames: 1,
    maxGames: 4,
    canPlayThrough: true,
    tradeDiscount: 0.95,
    names: ['Ankle Soreness', 'Knee Contusion', 'Finger Sprain', 'Back Spasms']
  },
  minor: {
    id: 'minor',
    label: 'Minor',
    weightAI: 0.30,
    weightUser: 0.30,
    minGames: 5,
    maxGames: 14,
    canPlayThrough: true,
    tradeDiscount: 0.88,
    names: ['Hamstring Strain', 'Sprained Wrist', 'Groin Pull', 'Concussion Protocol']
  },
  moderate: {
    id: 'moderate',
    label: 'Moderate',
    weightAI: 0.12,
    weightUser: 0.12,
    minGames: 15,
    maxGames: 32,
    canPlayThrough: false,
    tradeDiscount: 0.76,
    names: ['MCL Sprain', 'High Ankle Sprain', 'Fractured Hand', 'Shoulder Separation']
  },
  major: {
    id: 'major',
    label: 'Major',
    weightAI: 0.03,
    weightUser: 0.015, // Reduced by 50% for the user so careers stay fun
    minGames: 40,
    maxGames: 75,
    canPlayThrough: false,
    tradeDiscount: 0.58,
    names: ['Meniscus Tear', 'Foot Fracture', 'Torn ACL']
  }
};

export const PLAY_THROUGH_OVR_PENALTY = 5;

export function isPlayerInjured(entity) {
  return !!(entity && entity.injury && entity.injury.gamesLeft > 0);
}

export function isUserSittingOut(state) {
  const inj = state?.player?.injury;
  return !!(inj && inj.gamesLeft > 0 && !inj.playingThrough);
}

export function isUserPlayingThrough(state) {
  const inj = state?.player?.injury;
  return !!(inj && inj.gamesLeft > 0 && !!inj.playingThrough);
}

export function getMedicalStaffBenefits(medicalLevel = 1) {
  const lv = Math.max(1, Math.min(5, Number(medicalLevel) || 1));
  // Lv.1: 0% / 0%, Lv.2: -6% risk / -10% recovery, Lv.3: -12% / -15%, Lv.4: -19% / -20%, Lv.5: -25% / -25%
  const riskReduction = lv <= 1 ? 0 : Math.min(0.25, (lv - 1) * 0.0625);
  const recoverySpeedup = lv <= 1 ? 0 : Math.min(0.25, 0.05 + lv * 0.04);
  return {
    level: lv,
    riskReduction,
    recoverySpeedup,
    riskMult: 1 - riskReduction,
    recoveryMult: 1 - recoverySpeedup
  };
}

export function getInjuryTradeDiscount(player) {
  if (!isPlayerInjured(player)) return 1.0;
  const spec = INJURY_TIERS[player.injury.tier] || INJURY_TIERS.minor;
  return spec.tradeDiscount || 0.85;
}

/**
 * Deterministic durability rating (64-92) for AI players if not stored explicitly.
 */
function getAIDurability(p) {
  if (typeof p.durability === 'number') return p.durability;
  let hash = 0;
  const str = String(p.id || p.name || 'p');
  for (let i = 0; i < str.length; i++) {
    hash = ((hash * 31) + str.charCodeAt(i)) | 0;
  }
  return 68 + (Math.abs(hash) % 23); // 68..90
}

function getAgeRiskMultiplier(age = 25) {
  if (age >= 36) return 1.78;
  if (age >= 33) return 1.48;
  if (age >= 30) return 1.18;
  if (age <= 24) return 0.86;
  return 1.0;
}

function getDurabilityRiskMultiplier(durability = 76) {
  const delta = durability - 76;
  return Math.max(0.68, Math.min(1.32, 1 - delta * 0.013));
}

function pickInjuryTier(isUser) {
  const r = Math.random();
  const order = ['dayToDay', 'minor', 'moderate', 'major'];
  let acc = 0;
  for (const key of order) {
    const t = INJURY_TIERS[key];
    acc += isUser ? t.weightUser : t.weightAI;
    if (r <= acc) return t;
  }
  return INJURY_TIERS.dayToDay;
}

export function createInjuryObject(tierSpec, medicalLevel = 1, state = null) {
  const rawDays = tierSpec.minGames + Math.floor(Math.random() * (tierSpec.maxGames - tierSpec.minGames + 1));
  const med = getMedicalStaffBenefits(medicalLevel);
  const gamesTotal = Math.max(1, Math.round(rawDays * med.recoveryMult));
  const name = tierSpec.names[Math.floor(Math.random() * tierSpec.names.length)];

  return {
    name,
    tier: tierSpec.id,
    tierLabel: tierSpec.label,
    gamesTotal,
    gamesLeft: gamesTotal,
    playingThrough: false,
    canPlayThrough: !!tierSpec.canPlayThrough,
    sustainedDay: state ? (state.gameDay || 0) : 0,
    sustainedSeason: state ? (state.seasonNum || 1) : 1
  };
}

/**
 * Ensures all v4.7 injury fields exist cleanly on new or migrated saves.
 */
export function ensureInjuryState(state) {
  if (!state) return;
  if (state.player && !('injury' in state.player)) {
    state.player.injury = null;
  }
  if (state.player?.injury && state.player.injury.gamesLeft <= 0) {
    state.player.injury = null;
  }
  if (typeof state.seasonInjuriesCount !== 'number') {
    state.seasonInjuriesCount = 0;
  }
  if (Array.isArray(state.league)) {
    state.league.forEach((team) => {
      if (!Array.isArray(team.roster)) return;
      team.roster.forEach((p) => {
        if (!('injury' in p)) p.injury = null;
        if (p.injury && p.injury.gamesLeft <= 0) p.injury = null;
      });
    });
  }
}

/**
 * Sets user injury strategy ('rest' = Rest & Heal 100%, 'play' = Play Through Pain with -5 OVR).
 */
export function setUserInjuryMode(state, mode) {
  const inj = state?.player?.injury;
  if (!inj || inj.gamesLeft <= 0) {
    return { ok: false, message: 'You are currently healthy.' };
  }
  if (mode === 'play') {
    if (!inj.canPlayThrough) {
      return { ok: false, message: `${inj.name} (${inj.tierLabel}) is too severe to play through — team doctors require full rest.` };
    }
    inj.playingThrough = true;
    return { ok: true, message: `Playing through ${inj.name} (-${PLAY_THROUGH_OVR_PENALTY} OVR penalty & aggravation risk).` };
  }
  inj.playingThrough = false;
  return { ok: true, message: `Resting to heal ${inj.name} 100% (${inj.gamesLeft}G remaining).` };
}

/**
 * Rolls a per-game injury check for a single player (user or AI).
 * Calibrated to produce ~130-200 league-wide NBA injuries across an 82-game season.
 */
export function rollGameInjury(state, opts) {
  const {
    isUser = false,
    mpg = 26,
    age = 25,
    durability = 76,
    medicalLevel = 1,
    isPlayoff = false
  } = opts;

  // Base per-game probability (~0.62% per 30-min game)
  const baseProb = isUser ? 0.0056 : 0.0064;
  const minFactor = Math.max(0.32, Math.min(1.42, (mpg || 22) / 30));
  const ageFactor = getAgeRiskMultiplier(age);
  const durFactor = getDurabilityRiskMultiplier(durability);
  const med = getMedicalStaffBenefits(medicalLevel);
  const poFactor = isPlayoff ? 1.08 : 1.0;

  const prob = baseProb * minFactor * ageFactor * durFactor * med.riskMult * poFactor;
  if (Math.random() >= prob) return null;

  const tierSpec = pickInjuryTier(isUser);
  return createInjuryObject(tierSpec, medicalLevel, state);
}

/**
 * Ticks recovery & checks new injuries for the user player after an official NBA game.
 */
export function processUserInjuryAfterGame(state, userMinutes, isPlayoff, hooks = {}) {
  ensureInjuryState(state);
  const p = state.player;
  const medLv = state.staff?.medical || 1;
  const med = getMedicalStaffBenefits(medLv);

  if (isPlayerInjured(p)) {
    const inj = p.injury;
    // Check aggravation risk if user played through pain
    if (inj.playingThrough && userMinutes > 0) {
      const aggRisk = Math.max(0.05, 0.095 * med.riskMult);
      if (Math.random() < aggRisk) {
        const extra = 4 + Math.floor(Math.random() * 6);
        inj.gamesLeft += extra;
        inj.gamesTotal = Math.max(inj.gamesTotal, inj.gamesLeft);
        inj.playingThrough = false;
        inj.canPlayThrough = false;
        if (hooks.addNews) {
          hooks.addNews(`Injury Setback: ${p.name} aggravated ${inj.name} playing through pain (Out ${inj.gamesLeft}G).`);
        }
        if (hooks.toast) {
          hooks.toast(`AGGRAVATED ${inj.name.toUpperCase()}! Forced to rest (${inj.gamesLeft}G out).`);
        }
        return { newlyInjured: false, aggravated: true, healed: false };
      }
    }

    // Tick recovery by 1 game per simmed game day
    inj.gamesLeft = Math.max(0, inj.gamesLeft - 1);
    if (inj.gamesLeft <= 0) {
      const healedName = inj.name;
      p.injury = null;
      if (hooks.addNews) {
        hooks.addNews(`Medical Clearance: ${p.name} returned to full health after ${healedName}.`);
      }
      if (hooks.toast) {
        hooks.toast(`CLEARED TO PLAY! Recovered from ${healedName} (100% healthy).`);
      }
      return { newlyInjured: false, aggravated: false, healed: true };
    }
    return { newlyInjured: false, aggravated: false, healed: false };
  }

  // Healthy user who played today -> roll subtle injury check
  if (userMinutes > 0) {
    const newInj = rollGameInjury(state, {
      isUser: true,
      mpg: userMinutes,
      age: p.age || 22,
      durability: p.attrs?.athleticism || 76,
      medicalLevel: medLv,
      isPlayoff
    });
    if (newInj) {
      p.injury = newInj;
      state.seasonInjuriesCount = (state.seasonInjuriesCount || 0) + 1;
      if (hooks.addNews) {
        hooks.addNews(`INJURY REPORT: ${p.name} suffered ${newInj.name} (${newInj.tierLabel} • Out ${newInj.gamesLeft}G).`);
      }
      if (hooks.toast) {
        hooks.toast(`INJURY: ${newInj.name} (${newInj.tierLabel} • Out ${newInj.gamesLeft}G)`);
      }
      return { newlyInjured: true, aggravated: false, healed: false, injury: newInj };
    }
  }

  return { newlyInjured: false, aggravated: false, healed: false };
}

/**
 * Ticks recovery and rolls new injuries for AI players on all teams that played today.
 * Lightweight O(N) pass so multi-game and full-season sims remain instantaneous.
 */
export function processTeamAIInjuries(state, team, isPlayoff = false, hooks = {}) {
  if (!team || !Array.isArray(team.roster)) return;
  const isMyTeam = team.id === state.player.teamId;
  const medLv = isMyTeam ? (state.staff?.medical || 1) : 1;

  // 1. Tick recovery for currently injured AI players
  for (const p of team.roster) {
    if (isPlayerInjured(p)) {
      p.injury.gamesLeft = Math.max(0, p.injury.gamesLeft - 1);
      if (p.injury.gamesLeft <= 0) {
        const prevName = p.injury.name;
        p.injury = null;
        if (isMyTeam && hooks.addNews) {
          hooks.addNews(`Medical Update: ${p.name} (${team.id}) returned from ${prevName}.`);
        }
      }
    }
  }

  // 2. Roll injury checks for top 10 healthy rotation players on this team
  const healthySorted = team.roster
    .filter((p) => !isPlayerInjured(p))
    .sort((a, b) => b.ovr - a.ovr);

  // Guard: never injure a team below 9 healthy AI players so rotations always stay valid
  if (healthySorted.length <= 9) return;

  const rotMins = [35, 34, 32, 30, 28, 23, 18, 14, 11, 8];
  const limit = Math.min(10, healthySorted.length);
  let healthyPool = healthySorted.length;

  for (let i = 0; i < limit && healthyPool > 9; i++) {
    const p = healthySorted[i];
    const newInj = rollGameInjury(state, {
      isUser: false,
      mpg: rotMins[i] || 10,
      age: p.age || 25,
      durability: getAIDurability(p),
      medicalLevel: medLv,
      isPlayoff
    });
    if (newInj) {
      p.injury = newInj;
      healthyPool--;
      state.seasonInjuriesCount = (state.seasonInjuriesCount || 0) + 1;
      if (hooks.addNews && (isMyTeam || (p.ovr >= 86 && newInj.gamesLeft >= 10))) {
        hooks.addNews(`Injury Report: ${p.name} (${team.id}) out ${newInj.gamesLeft}G with ${newInj.name}.`);
      }
      if (isMyTeam && p.ovr >= 82 && hooks.toast) {
        hooks.toast(`Teammate Injury: ${p.name} out ${newInj.gamesLeft}G (${newInj.name})`);
      }
    }
  }
}

/**
 * Offseason medical recovery across the summer break (45 games worth of summer rehab).
 */
export function processOffseasonRecovery(state) {
  ensureInjuryState(state);
  const summerRehab = 45;

  if (isPlayerInjured(state.player)) {
    state.player.injury.gamesLeft = Math.max(0, state.player.injury.gamesLeft - summerRehab);
    state.player.injury.playingThrough = false;
    if (state.player.injury.gamesLeft <= 0) state.player.injury = null;
  }

  state.league.forEach((team) => {
    team.roster.forEach((p) => {
      if (isPlayerInjured(p)) {
        p.injury.gamesLeft = Math.max(0, p.injury.gamesLeft - summerRehab);
        if (p.injury.gamesLeft <= 0) p.injury = null;
      }
    });
  });
  state.seasonInjuriesCount = 0;
}

/**
 * Returns a sorted league-wide list of all currently injured players (user + all 30 rosters)
 * for the dedicated League Injury Report view.
 */
export function getLeagueInjuryReport(state, userOvr = 75) {
  const entries = [];
  if (isPlayerInjured(state.player)) {
    const mt = state.league.find((t) => t.id === state.player.teamId);
    entries.push({
      id: 'USER',
      name: state.player.name,
      pos: state.player.pos,
      age: state.player.age,
      ovr: userOvr,
      teamId: state.player.teamId,
      teamName: mt ? `${mt.city} ${mt.name}` : state.player.teamId,
      isUser: true,
      isMyTeam: true,
      injury: state.player.injury
    });
  }

  state.league.forEach((team) => {
    const isMyTeam = team.id === state.player.teamId;
    (team.roster || []).forEach((p) => {
      if (isPlayerInjured(p)) {
        entries.push({
          id: p.id,
          name: p.name,
          pos: p.pos,
          age: p.age,
          ovr: p.ovr,
          teamId: team.id,
          teamName: `${team.city} ${team.name}`,
          isUser: false,
          isMyTeam,
          injury: p.injury
        });
      }
    });
  });

  entries.sort((a, b) =>
    (Number(b.isUser) - Number(a.isUser)) ||
    (Number(b.isMyTeam) - Number(a.isMyTeam)) ||
    (b.ovr - a.ovr) ||
    (b.injury.gamesLeft - a.injury.gamesLeft)
  );
  return entries;
}
