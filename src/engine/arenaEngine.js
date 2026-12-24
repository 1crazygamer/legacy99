/**
 * LEGACY 99 v4.8 — Interactive Arena & Ticket Pricing Engine
 *
 * Features:
 *  - 30 authentic NBA home arena names & 19,200-seat 5-zone bowl layout
 *  - Dynamic Demand Index driven by Team Win %, User Star OVR, Fanbase, Team Chemistry,
 *    Franchise Rivalry (+25% demand), and Playoffs (1.6x demand) / Play-In (1.32x)
 *  - SeatGeek-style Fan Deal Score (1 to 10) & Green/Amber/Coral-Red health pins
 *  - Dynamic Home-Court Advantage (+1.5 to +2.5 Team OVR at 92%+ packed house;
 *    0.0 boost + Fan penalty when price-gouging drops attendance below 65%)
 *  - Progression gate: live read-only visualizer for all players; full Ticket Pricing
 *    Control unlocked via Ownership (hasFullControl) OR mid-career Arena Ticketing Rights
 *    (85 OVR + $10M Cash)
 */

import { getChemistryProfile, getActiveRivalry, ensureNextOpponent, RIVALRY_DEMAND_BOOST } from './chemistryRivalry.js';
import { calcPlayerOVR } from '../data/archetypes.js';

export const ARENA_RIGHTS_MIN_OVR = 85;
export const ARENA_RIGHTS_COST = 10000000;
export const PLAYOFF_DEMAND_MULT = 1.60;
export const PLAYIN_DEMAND_MULT = 1.32;

export const TEAM_ARENAS = {
  BOS: 'TD Garden',
  MIA: 'Kaseya Center',
  NYK: 'Madison Square Garden',
  PHI: 'Wells Fargo Center',
  DET: 'Little Caesars Arena',
  CLE: 'Rocket Arena',
  ORL: 'Kia Center',
  IND: 'Gainbridge Fieldhouse',
  MIL: 'Fiserv Forum',
  ATL: 'State Farm Arena',
  CHI: 'United Center',
  TOR: 'Scotiabank Arena',
  BKN: 'Barclays Center',
  CHA: 'Spectrum Center',
  WAS: 'Capital One Arena',
  OKC: 'Paycom Center',
  DEN: 'Ball Arena',
  MIN: 'Target Center',
  LAC: 'Intuit Dome',
  LAL: 'Crypto.com Arena',
  GSW: 'Chase Center',
  PHX: 'Footprint Center',
  DAL: 'American Airlines Center',
  HOU: 'Toyota Center',
  MEM: 'FedExForum',
  SAC: 'Golden 1 Center',
  NOP: 'Smoothie King Center',
  SAS: 'Frost Bank Center',
  POR: 'Moda Center',
  UTA: 'Delta Center'
};

export const ARENA_ZONES = [
  {
    id: 'courtside',
    name: 'Courtside VIP',
    shortName: 'Courtside',
    sections: 'Floor Rows A–C',
    capacity: 400,
    defaultPrice: 950,
    baseFairPrice: 1020,
    minPrice: 300,
    maxPrice: 3500,
    step: 50,
    pinPos: { left: 50, top: 75.5 }
  },
  {
    id: 'lower_side',
    name: 'Lower Bowl Sideline',
    shortName: 'Lower Side',
    sections: 'Sec 104–110 • 116–122',
    capacity: 4600,
    defaultPrice: 245,
    baseFairPrice: 265,
    minPrice: 75,
    maxPrice: 850,
    step: 15,
    pinPos: { left: 50, top: 27.5 }
  },
  {
    id: 'lower_base',
    name: 'Lower Bowl Baseline',
    shortName: 'Lower Base',
    sections: 'Sec 101–103 • 111–115',
    capacity: 3200,
    defaultPrice: 155,
    baseFairPrice: 168,
    minPrice: 45,
    maxPrice: 550,
    step: 10,
    pinPos: { left: 82.5, top: 50 }
  },
  {
    id: 'club',
    name: 'Club & Luxury Suites',
    shortName: 'Club Suites',
    sections: 'Suites 201–216',
    capacity: 2600,
    defaultPrice: 320,
    baseFairPrice: 345,
    minPrice: 110,
    maxPrice: 1100,
    step: 20,
    pinPos: { left: 17.5, top: 50 }
  },
  {
    id: 'upper',
    name: 'Upper Deck',
    shortName: 'Upper Deck',
    sections: 'Sec 301–324',
    capacity: 8400,
    defaultPrice: 65,
    baseFairPrice: 72,
    minPrice: 20,
    maxPrice: 280,
    step: 5,
    pinPos: { left: 50, top: 9.5 }
  }
];

export const TOTAL_ARENA_CAPACITY = ARENA_ZONES.reduce((acc, z) => acc + z.capacity, 0);

export function getArenaName(teamId) {
  return TEAM_ARENAS[teamId] || 'Home Arena';
}

export function getDefaultArenaPrices() {
  const prices = {};
  ARENA_ZONES.forEach((z) => {
    prices[z.id] = z.defaultPrice;
  });
  return prices;
}

export function createInitialArenaState() {
  return {
    rightsOwned: false,
    prices: getDefaultArenaPrices(),
    seasonHomeGames: 0,
    seasonTotalAttendance: 0,
    seasonGrossRevenue: 0,
    seasonNetRevenue: 0,
    careerGrossRevenue: 0,
    careerNetRevenue: 0,
    lastHomeGame: null,
    franchiseBanners: [],
    retiredJerseys: []
  };
}

/**
 * Safely initializes / migrates state.arena on new or legacy saves.
 * Backfills franchise championship banners from state.history so existing champions see their rafters.
 */
export function ensureArenaState(state) {
  if (!state) return null;
  const defaults = createInitialArenaState();
  if (!state.arena || typeof state.arena !== 'object') {
    state.arena = defaults;
  } else {
    state.arena = {
      ...defaults,
      ...state.arena,
      prices: {
        ...defaults.prices,
        ...(state.arena.prices || {})
      }
    };
  }

  // Clamp every zone price cleanly to valid bounds
  ARENA_ZONES.forEach((z) => {
    const raw = Number(state.arena.prices[z.id]);
    const valid = Number.isFinite(raw) ? raw : z.defaultPrice;
    state.arena.prices[z.id] = Math.max(z.minPrice, Math.min(z.maxPrice, Math.round(valid)));
  });

  if (!Array.isArray(state.arena.franchiseBanners)) {
    state.arena.franchiseBanners = [];
  }
  if (!Array.isArray(state.arena.retiredJerseys)) {
    state.arena.retiredJerseys = [];
  }

  // Backfill championship banners from existing career history if missing
  if (state.arena.franchiseBanners.length === 0 && Array.isArray(state.history) && state.history.length > 0) {
    state.history.forEach((h) => {
      if (h && h.result === 'NBA Champion' && h.team) {
        const endYr = Number('20' + String(h.year || '').split('-')[1]) || state.seasonYear;
        state.arena.franchiseBanners.push({
          year: endYr,
          label: h.year || String(endYr),
          teamId: h.team,
          jersey: state.player?.jersey || '99',
          playerName: state.player?.name || 'Star'
        });
      }
    });
  }
  return state.arena;
}

export function recordFranchiseChampionshipBanner(state, teamId, seasonYear) {
  ensureArenaState(state);
  const label = `${seasonYear - 1}-${String(seasonYear).slice(2)}`;
  const exists = state.arena.franchiseBanners.some((b) => b.teamId === teamId && b.year === seasonYear);
  if (!exists) {
    state.arena.franchiseBanners.push({
      year: seasonYear,
      label,
      teamId,
      jersey: state.player?.jersey || '99',
      playerName: state.player?.name || 'Star'
    });
  }
}

export function getFranchiseBanners(state, teamId) {
  ensureArenaState(state);
  const targetId = teamId || state.player?.teamId;
  return (state.arena.franchiseBanners || [])
    .filter((b) => b.teamId === targetId)
    .sort((a, b) => a.year - b.year);
}

export function getFranchiseRetiredJerseys(state, teamId) {
  ensureArenaState(state);
  const targetId = teamId || state.player?.teamId;
  return (state.arena.retiredJerseys || [])
    .filter((rj) => rj.teamId === targetId)
    .sort((a, b) => (a.yearRetired || 0) - (b.yearRetired || 0));
}

/**
 * Checks whether the user has full ownership / Coach & GM control (Coach Mode OR 1 Ring OR 90 OVR + $25M)
 */
export function hasArenaOwnershipControl(state) {
  if (!state?.player) return false;
  if (state.mode === 'coach' && state.coach) return true;
  const ovr = calcPlayerOVR(state.player.attrs, state.player.pos);
  return (ovr >= 90 && (state.cash || 0) >= 25000000) || (state.player.careerStats?.rings || 0) >= 1;
}

/**
 * Full Ticket Pricing Control unlocks via Coach Mode, Ownership, OR Arena Ticketing Rights (85 OVR + $10M Cash).
 */
export function canControlArenaPricing(state) {
  ensureArenaState(state);
  if (state.mode === 'coach' && state.coach) return true;
  return !!state.arena.rightsOwned || hasArenaOwnershipControl(state);
}

/**
 * User's net personal revenue share from home gate receipts (calibrated for 8-season realism
 * after arena ops, debt service, and NBA revenue sharing).
 */
export function getUserArenaRevenueShare(state) {
  ensureArenaState(state);
  if (hasArenaOwnershipControl(state)) return 0.030; // 3.0% Owner Net Gate Dividend
  if (state.arena.rightsOwned) return 0.020; // 2.0% Arena Ticketing Rights Share
  return 0;
}

export function acquireArenaTicketingRights(state, addNews = null) {
  ensureArenaState(state);
  if (canControlArenaPricing(state)) {
    return { ok: false, message: 'You already control Arena Ticket Pricing.' };
  }
  const ovr = calcPlayerOVR(state.player.attrs, state.player.pos);
  if (ovr < ARENA_RIGHTS_MIN_OVR) {
    return { ok: false, message: `Requires ${ARENA_RIGHTS_MIN_OVR}+ OVR to acquire Arena Ticketing Rights (Current: ${ovr}).` };
  }
  if ((state.cash || 0) < ARENA_RIGHTS_COST) {
    return { ok: false, message: `Need $10.00M Cash to acquire Arena Ticketing Rights.` };
  }
  state.cash -= ARENA_RIGHTS_COST;
  state.arena.rightsOwned = true;
  if (addNews) {
    const mt = (state.league || []).find((t) => t.id === state.player.teamId);
    const arenaName = getArenaName(state.player.teamId);
    addNews(`${state.player.name} acquired Arena Ticketing Rights at ${arenaName} (${mt ? mt.id : 'Home'}).`);
  }
  return { ok: true, message: `Acquired Arena Ticketing Rights! Full pricing control & 2.0% net home gate share unlocked.` };
}

/**
 * Computes SeatGeek-style Fan Deal Score (1-10) & vivid status color for a given priceRatio.
 */
export function getDealScoreMeta(priceRatio, fillRate) {
  let score;
  if (priceRatio <= 0.74) score = 10;
  else if (priceRatio <= 0.84) score = 9;
  else if (priceRatio <= 0.95) score = 8;
  else if (priceRatio <= 1.05) score = 7;
  else if (priceRatio <= 1.15) score = 6;
  else if (priceRatio <= 1.25) score = 5;
  else if (priceRatio <= 1.38) score = 4;
  else if (priceRatio <= 1.55) score = 3;
  else if (priceRatio <= 1.78) score = 2;
  else score = 1;

  const labels = {
    10: 'Amazing',
    9: 'Amazing',
    8: 'Great',
    7: 'Good',
    6: 'Fair',
    5: 'Fair',
    4: 'Steep',
    3: 'Overpriced',
    2: 'Overpriced',
    1: 'Gouging'
  };

  let statusColor = '#FF3B30'; // Coral Red (<70% fill)
  let statusKey = 'red';
  let statusText = 'Overpriced';
  if (fillRate >= 0.90) {
    statusColor = '#30D158'; // Vivid Green (90%+ fill)
    statusKey = 'green';
    statusText = 'High Demand';
  } else if (fillRate >= 0.70) {
    statusColor = '#FF9F0A'; // Amber (70-89% fill)
    statusKey = 'amber';
    statusText = 'Balanced';
  }

  let scoreColor = '#FF3B30';
  if (score >= 8) scoreColor = '#30D158';
  else if (score === 7) scoreColor = '#A6FF00';
  else if (score >= 5) scoreColor = '#FF9F0A';

  return {
    score,
    label: labels[score] || 'Fair',
    badgeText: `${score} ${labels[score] || 'Fair'}`,
    scoreColor,
    statusColor,
    statusKey,
    statusText
  };
}

/**
 * Calculates Dynamic Demand Index and Home-Court Atmosphere / Revenue projections across all 5 zones.
 *
 * @param {object} state
 * @param {object} opts { isRivalry?: boolean, isPlayoff?: boolean, isPlayIn?: boolean, contextMode?: 'live'|'regular'|'rivalry'|'playoff' }
 */
export function evaluateArenaMetrics(state, opts = {}) {
  ensureArenaState(state);
  const myTeam = (state.league || []).find((t) => t.id === state.player.teamId) || state.league?.[0];
  const ovr = calcPlayerOVR(state.player.attrs, state.player.pos);
  const chem = getChemistryProfile(state.chemistry);

  const gp = myTeam ? (myTeam.w || 0) + (myTeam.l || 0) : 0;
  const winPct = gp >= 4 ? (myTeam.w / gp) : 0.50;

  // Determine live event context unless overridden by preview mode
  let isRivalry = !!opts.isRivalry;
  let isPlayoff = !!opts.isPlayoff;
  let isPlayIn = !!opts.isPlayIn;

  if (opts.contextMode === 'rivalry') {
    isRivalry = true;
    isPlayoff = false;
    isPlayIn = false;
  } else if (opts.contextMode === 'playoff') {
    isPlayoff = true;
    isPlayIn = false;
    isRivalry = !!opts.isRivalry;
  } else if (opts.contextMode === 'regular') {
    isRivalry = false;
    isPlayoff = false;
    isPlayIn = false;
  } else if (opts.contextMode === 'live' || opts.autoDetect) {
    if (state.phase === 'playoffs') {
      isPlayoff = true;
      const mySer = state.playoffs?.series?.find((s) => s.a === state.player.teamId || s.b === state.player.teamId);
      if (mySer) {
        const oppId = mySer.a === state.player.teamId ? mySer.b : mySer.a;
        isRivalry = !!getActiveRivalry(state, state.player.teamId, oppId);
      }
    } else if (state.phase === 'playin') {
      isPlayIn = true;
    } else {
      const nextOppId = ensureNextOpponent(state);
      isRivalry = !!(nextOppId && getActiveRivalry(state, state.player.teamId, nextOppId));
    }
  }

  // Dynamic Demand Drivers
  const winFactor = gp >= 4 ? (winPct - 0.50) * 0.44 : 0; // -0.22 to +0.22
  const ovrFactor = (ovr - 76) * 0.014; // -0.08 to +0.30
  const fanFactor = Math.min(0.24, Math.max(0, Math.log10(Math.max(5000, state.fans || 5000) / 5000) * 0.085));
  const chemFactor = (chem.rounded - 68) * 0.004; // -0.27 to +0.13

  const baseDemand = Math.max(0.68, Math.min(1.65, 0.94 + winFactor + ovrFactor + fanFactor + chemFactor));
  const rivalryMult = isRivalry ? (1 + RIVALRY_DEMAND_BOOST) : 1.0; // +25%
  const stageMult = isPlayoff ? PLAYOFF_DEMAND_MULT : (isPlayIn ? PLAYIN_DEMAND_MULT : 1.0); // 1.6x Playoffs
  const effectiveDemand = Math.round(baseDemand * rivalryMult * stageMult * 1000) / 1000;

  let totalSold = 0;
  let grossRevenue = 0;
  let weightedDealSum = 0;

  const zones = ARENA_ZONES.map((z) => {
    const price = state.arena.prices[z.id] ?? z.defaultPrice;
    const fairPrice = Math.max(z.minPrice, Math.round(z.baseFairPrice * effectiveDemand));
    const priceRatio = price / Math.max(1, fairPrice);

    let fillRate;
    if (priceRatio <= 0.85) {
      fillRate = 1.0;
    } else if (priceRatio <= 1.00) {
      fillRate = 0.94 + (1.00 - priceRatio) * 0.40;
    } else if (priceRatio <= 1.25) {
      fillRate = 0.94 - (priceRatio - 1.00) * 1.12;
    } else {
      fillRate = Math.max(0.18, 0.66 - (priceRatio - 1.25) * 0.72);
    }
    fillRate = Math.max(0.18, Math.min(1.0, fillRate));

    const sold = Math.round(z.capacity * fillRate);
    const fillPct = Math.round(fillRate * 100);
    const revenue = sold * price;
    const deal = getDealScoreMeta(priceRatio, fillRate);

    totalSold += sold;
    grossRevenue += revenue;
    weightedDealSum += deal.score * z.capacity;

    return {
      ...z,
      price,
      fairPrice,
      priceRatio,
      fillRate,
      fillPct,
      sold,
      revenue,
      deal
    };
  });

  const attendanceRate = totalSold / Math.max(1, TOTAL_ARENA_CAPACITY);
  const attendancePct = Math.round(attendanceRate * 1000) / 10;
  const avgDealScore = Math.round((weightedDealSum / Math.max(1, TOTAL_ARENA_CAPACITY)) * 10) / 10;

  // Home-Court Advantage & Fan Growth Impact
  let homeOvrBoost = 0;
  let fanGrowthMod = 0; // decimal delta (e.g. +0.18 = +18% extra fan growth; -0.22 = -22% penalty)
  let atmosphereLabel = 'Solid Crowd';
  let atmosphereColor = '#FF9F0A';
  let atmosphereDesc = 'Standard home floor energy.';

  if (attendanceRate >= 0.92) {
    // 92% -> +1.5 OVR scaling smoothly up to +2.5 OVR at 98%+ Sellout
    const t = Math.min(1, (attendanceRate - 0.92) / 0.06);
    homeOvrBoost = Math.round((1.5 + t * 1.0) * 100) / 100;
    fanGrowthMod = Math.round((0.12 + t * 0.10) * 100) / 100; // +12% to +22% extra fans
    atmosphereLabel = attendanceRate >= 0.97 ? 'Electric Sellout' : 'Packed House';
    atmosphereColor = '#30D158';
    atmosphereDesc = `+${homeOvrBoost.toFixed(1)} Home OVR boost & +${Math.round(fanGrowthMod * 100)}% Fan growth`;
  } else if (attendanceRate >= 0.78) {
    homeOvrBoost = 1.0;
    fanGrowthMod = 0.0;
    atmosphereLabel = 'Steady Crowd';
    atmosphereColor = '#38BDF8';
    atmosphereDesc = '+1.0 Home OVR boost • Baseline Fan growth';
  } else if (attendanceRate >= 0.65) {
    homeOvrBoost = 0.4;
    fanGrowthMod = -0.06;
    atmosphereLabel = 'Quiet Building';
    atmosphereColor = '#FF9F0A';
    atmosphereDesc = '+0.4 Home OVR • Lower prices to pack the bowl';
  } else {
    homeOvrBoost = 0.0;
    fanGrowthMod = -0.22;
    atmosphereLabel = 'Empty Arena';
    atmosphereColor = '#FF3B30';
    atmosphereDesc = 'Home-Court boost LOST • -22% Fan growth penalty';
  }

  const userShare = getUserArenaRevenueShare(state);
  const userNetRevenue = Math.floor(grossRevenue * userShare);

  return {
    arenaName: getArenaName(state.player.teamId),
    teamId: state.player.teamId,
    capacity: TOTAL_ARENA_CAPACITY,
    totalSold,
    attendanceRate,
    attendancePct,
    grossRevenue,
    userShare,
    userNetRevenue,
    avgDealScore,
    effectiveDemand,
    isRivalry,
    isPlayoff,
    isPlayIn,
    drivers: {
      winPct: Math.round(winPct * 100),
      winFactor,
      ovr,
      ovrFactor,
      fans: state.fans || 0,
      fanFactor,
      chemRounded: chem.rounded,
      chemName: chem.name,
      chemFactor,
      rivalryMult,
      stageMult
    },
    homeOvrBoost,
    fanGrowthMod,
    atmosphereLabel,
    atmosphereColor,
    atmosphereDesc,
    zones
  };
}

/**
 * Sets a single zone's ticket price cleanly (enforcing bounds and pricing control gate).
 */
export function setArenaZonePrice(state, zoneId, nextPrice) {
  ensureArenaState(state);
  if (!canControlArenaPricing(state)) {
    return { ok: false, message: 'Unlock Arena Ticketing Rights or Franchise Ownership to adjust prices.' };
  }
  const zone = ARENA_ZONES.find((z) => z.id === zoneId);
  if (!zone) return { ok: false, message: 'Unknown arena section.' };
  const clamped = Math.max(zone.minPrice, Math.min(zone.maxPrice, Math.round(Number(nextPrice) || zone.defaultPrice)));
  state.arena.prices[zone.id] = clamped;
  return { ok: true, price: clamped, zone };
}

/**
 * One-tap pricing preset:
 * - 'pack': targets 94-97% packed house (+2.0 to +2.5 Home OVR boost & Great Deal Score)
 * - 'balanced': targets optimal gross gate margin (~85-90% fill)
 */
export function applyArenaPricingPreset(state, preset = 'pack', contextMode = 'live') {
  ensureArenaState(state);
  if (!canControlArenaPricing(state)) {
    return { ok: false, message: 'Unlock Arena Ticketing Rights or Franchise Ownership first.' };
  }
  const metrics = evaluateArenaMetrics(state, { contextMode });
  const mult = preset === 'balanced' ? 1.05 : 0.90;

  metrics.zones.forEach((z) => {
    const target = Math.round((z.fairPrice * mult) / z.step) * z.step;
    state.arena.prices[z.id] = Math.max(z.minPrice, Math.min(z.maxPrice, target));
  });

  return {
    ok: true,
    message: preset === 'balanced'
      ? 'Applied Balanced Margin pricing across all 5 zones.'
      : 'Applied Pack the House pricing for maximum Home-Court Advantage!'
  };
}

/**
 * Credits home-game arena gate receipts, logs attendance stats, and returns live fan/revenue metrics.
 * Called automatically on every official NBA home game (Regular, Play-In, Playoffs).
 */
export function processHomeGameArenaRevenue(state, opts = {}) {
  ensureArenaState(state);
  const m = evaluateArenaMetrics(state, {
    isRivalry: !!opts.isRivalry,
    isPlayoff: !!opts.isPlayoff,
    isPlayIn: !!opts.isPlayIn
  });

  state.arena.seasonHomeGames = (state.arena.seasonHomeGames || 0) + 1;
  state.arena.seasonTotalAttendance = (state.arena.seasonTotalAttendance || 0) + m.totalSold;
  state.arena.seasonGrossRevenue = (state.arena.seasonGrossRevenue || 0) + m.grossRevenue;
  state.arena.seasonNetRevenue = (state.arena.seasonNetRevenue || 0) + m.userNetRevenue;
  state.arena.careerGrossRevenue = (state.arena.careerGrossRevenue || 0) + m.grossRevenue;
  state.arena.careerNetRevenue = (state.arena.careerNetRevenue || 0) + m.userNetRevenue;
  state.arena.lastHomeGame = {
    oppId: opts.oppId || 'OPP',
    label: opts.label || 'Home Game',
    sold: m.totalSold,
    capacity: m.capacity,
    attendancePct: m.attendancePct,
    grossRevenue: m.grossRevenue,
    userNetRevenue: m.userNetRevenue,
    homeOvrBoost: m.homeOvrBoost,
    atmosphereLabel: m.atmosphereLabel,
    isRivalry: m.isRivalry,
    isPlayoff: m.isPlayoff
  };

  if (m.userNetRevenue > 0) {
    state.cash += m.userNetRevenue;
  }

  return m;
}

export function resetSeasonArenaCounters(state) {
  ensureArenaState(state);
  state.arena.seasonHomeGames = 0;
  state.arena.seasonTotalAttendance = 0;
  state.arena.seasonGrossRevenue = 0;
  state.arena.seasonNetRevenue = 0;
  state.arena.lastHomeGame = null;
}
