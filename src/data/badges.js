import { adjustChemistry } from '../engine/chemistryRivalry.js';

export function fmt(n) {
  if (!isFinite(n)) return '0';
  const sign = n < 0 ? '-' : '';
  const abs = Math.abs(n);
  if (abs >= 1e9) return sign + (abs / 1e9).toFixed(2) + 'B';
  if (abs >= 1e6) return sign + (abs / 1e6).toFixed(2) + 'M';
  if (abs >= 1e3) return sign + (abs / 1e3).toFixed(1) + 'K';
  return sign + Math.floor(abs).toString();
}

export function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export const ATTR_META = [
  { k: 'shooting', label: 'Shooting (3PT & Mid)', desc: 'Scoring, 3PM & Shooting Badges' },
  { k: 'finishing', label: 'Finishing & Paint', desc: 'Rim FG%, FT & Finishing Badges' },
  { k: 'playmaking', label: 'Playmaking & IQ', desc: 'Assists, low TOV & Playmaking Badges' },
  { k: 'perimDef', label: 'Perimeter Defense', desc: 'Steals, clamps & Wing Defense Badges' },
  { k: 'intDef', label: 'Interior Defense', desc: 'Rebounds, blocks & Paint Badges' },
  { k: 'athleticism', label: 'Athleticism', desc: 'Stamina, synergy & Legend thresholds' }
];

export const TIER_NAMES = ['Locked', 'Bronze', 'Silver', 'Gold', 'HOF', 'Legend'];

/**
 * NBA 2K-style Badges (Bronze -> Silver -> Gold -> HOF -> Legend)
 * Thresholds: [Bronze, Silver, Gold, HOF, Legend] on primary attr.
 * HOF checks secondary attr >= req2 - 6; Legend checks secondary attr >= req2.
 */
export const BADGES = [
  { id: 'deadeye', name: 'Deadeye', cat: 'Shooting', attr: 'shooting', req: [72, 80, 87, 93, 97], desc: '+FG% & +PPG on contested jumpers', fx: { ppg: 0.65, fgPct: 0.012 } },
  { id: 'limitless', name: 'Limitless Range', cat: 'Shooting', attr: 'shooting', req: [76, 83, 89, 94, 98], desc: '+3PM volume & +3P% from deep', fx: { tpm: 0.32, fgPct: 0.008 } },
  { id: 'smooth', name: 'Smooth Operator', cat: 'Shooting', attr: 'shooting', attr2: 'playmaking', req: [73, 80, 86, 92, 96], req2: 84, desc: 'Pull-up mid-range & shot creation', fx: { ppg: 0.55, fgPct: 0.01 } },
  { id: 'posterizer', name: 'Posterizer', cat: 'Finishing', attr: 'finishing', attr2: 'athleticism', req: [74, 81, 87, 93, 97], req2: 86, desc: 'Explosive rim finishes & highlight hype', fx: { ppg: 0.6, fgPct: 0.012, fans: 35 } },
  { id: 'paint_prodigy', name: 'Paint Prodigy', cat: 'Finishing', attr: 'finishing', req: [72, 79, 86, 92, 96], desc: 'High-efficiency layups & paint touch', fx: { ppg: 0.5, fgPct: 0.014 } },
  { id: 'physical_fin', name: 'Physical Finisher', cat: 'Finishing', attr: 'finishing', attr2: 'athleticism', req: [70, 78, 85, 91, 96], req2: 82, desc: 'Contact layups & extra free throws', fx: { ppg: 0.55 } },
  { id: 'dimer', name: 'Dimer', cat: 'Playmaking', attr: 'playmaking', req: [71, 78, 85, 91, 96], desc: '+APG and boosts teammate scoring', fx: { apg: 0.55, teamBoost: 0.35 } },
  { id: 'ankle', name: 'Ankle Assassin', cat: 'Playmaking', attr: 'playmaking', attr2: 'athleticism', req: [74, 81, 88, 93, 97], req2: 84, desc: 'Creates separation & cuts turnovers', fx: { ppg: 0.4, tov: -0.18, fans: 25 } },
  { id: 'versatile', name: 'Versatile Visionary', cat: 'Playmaking', attr: 'playmaking', req: [75, 82, 89, 94, 98], desc: 'Elite skip passes & playmaking IQ', fx: { apg: 0.6, tov: -0.15 } },
  { id: 'menace', name: 'On-Ball Menace', cat: 'Defense', attr: 'perimDef', req: [72, 79, 86, 92, 97], desc: 'Locks up scorers & boosts team wins', fx: { spg: 0.22, teamBoost: 0.45 } },
  { id: 'interceptor', name: 'Interceptor', cat: 'Defense', attr: 'perimDef', attr2: 'athleticism', req: [73, 80, 87, 93, 97], req2: 82, desc: 'Passing-lane steals & transition pts', fx: { spg: 0.28, ppg: 0.25 } },
  { id: 'patroller', name: 'Paint Patroller', cat: 'Defense', attr: 'intDef', req: [72, 80, 87, 93, 97], desc: 'Rim protection & shot blocking', fx: { bpg: 0.3, teamBoost: 0.45 } },
  { id: 'rebound', name: 'Rebound Chaser', cat: 'Rebounding', attr: 'intDef', attr2: 'athleticism', req: [71, 78, 85, 91, 96], req2: 80, desc: 'Dominates offensive & defensive glass', fx: { rpg: 0.65 } },
  { id: 'pogo', name: 'High-Flying Denier', cat: 'Physical', attr: 'athleticism', attr2: 'intDef', req: [75, 82, 88, 94, 98], req2: 84, desc: 'Chase-down blocks & all-around energy', fx: { bpg: 0.22, rpg: 0.3, fans: 20 } }
];

export function getBadgeTier(badge, attrs, inheritedBadgeId = null) {
  const v1 = attrs[badge.attr] || 60;
  const v2 = badge.attr2 ? (attrs[badge.attr2] || 60) : 99;
  let tier = 0;
  for (let i = 0; i < 5; i++) {
    if (v1 >= badge.req[i]) {
      if (i === 4 && badge.attr2 && v2 < (badge.req2 || 80)) continue;
      if (i === 3 && badge.attr2 && v2 < ((badge.req2 || 80) - 6)) continue;
      tier = i + 1;
    }
  }
  if (inheritedBadgeId && badge.id === inheritedBadgeId) {
    tier = Math.max(2, tier);
  }
  return tier;
}

export function getAllBadgeEffects(attrs, inheritedBadgeId = null) {
  const tot = {
    ppg: 0, rpg: 0, apg: 0, spg: 0, bpg: 0,
    tpm: 0, fgPct: 0, tov: 0, fans: 0, teamBoost: 0,
    unlockedCount: 0, legendCount: 0
  };
  const mult = [0, 0.35, 0.65, 1.0, 1.45, 2.0];
  BADGES.forEach((b) => {
    const t = getBadgeTier(b, attrs, inheritedBadgeId);
    if (t > 0) {
      tot.unlockedCount++;
      if (t === 5) tot.legendCount++;
      const m = mult[t];
      for (const k in b.fx) {
        tot[k] = (tot[k] || 0) + b.fx[k] * m;
      }
    }
  });
  return tot;
}

export const MAX_ACTIVE_SPONSORS = 3;
export const MAX_PENDING_OFFERS = 3;
export const MAX_DROPS_PER_SEASON = 2;
export const DROP_COOLDOWN_GAMES = 25;
export const MAX_BRAND_LEVEL = 5;
export const MAX_STAFF_LEVEL = 5;

/**
 * Dynamic Endorsement Pool (18 Brands across 6 Categories).
 * Offers appear momentarily based on OVR, fanbase, hot streaks, All-Star & Playoffs,
 * expire if ignored, and active contracts run for a finite game term.
 */
export const SPONSOR_POOL = [
  // Footwear
  { id: 'local_kicks', name: 'District Sneaker Lab', cat: 'Footwear', desc: 'Tunnel-fit sneaker spotlight & local pop-ups', minOvr: 72, minFans: 6000, basePerGame: 3800, baseFans: 220, baseBonus: 20000 },
  { id: 'kinetix', name: 'Kinetix Hoops', cat: 'Footwear', desc: 'Performance basketball footwear ambassador', minOvr: 79, minFans: 85000, basePerGame: 18500, baseFans: 950, baseBonus: 140000 },
  { id: 'veloce_sig', name: 'Veloce Signature Line', cat: 'Footwear', desc: 'Your own official global NBA signature shoe', minOvr: 88, minFans: 900000, basePerGame: 82000, baseFans: 4800, baseBonus: 1100000, prestige: true },

  // Beverage
  { id: 'hydrapulse', name: 'HydraPulse Sports', cat: 'Beverage', desc: 'Regional hydration & locker room campaign', minOvr: 73, minFans: 10000, basePerGame: 4800, baseFans: 280, baseBonus: 28000 },
  { id: 'apex_hydra', name: 'Apex Hydration', cat: 'Beverage', desc: 'National TV sports drink commercials', minOvr: 78, minFans: 70000, basePerGame: 14000, baseFans: 720, baseBonus: 95000 },
  { id: 'solstice', name: 'Solstice Recovery', cat: 'Beverage', desc: 'Elite recovery drink & wellness global series', minOvr: 84, minFans: 320000, basePerGame: 36000, baseFans: 1900, baseBonus: 320000 },

  // Audio & Tech
  { id: 'pulsewear', name: 'PulseWear Biometrics', cat: 'Tech', desc: 'Wearable training tracker & social clips', minOvr: 74, minFans: 15000, basePerGame: 5500, baseFans: 340, baseBonus: 35000 },
  { id: 'noir_audio', name: 'Noir Studio Audio', cat: 'Tech', desc: 'Pregame headphones & arena tunnel billboards', minOvr: 80, minFans: 140000, basePerGame: 22000, baseFans: 1200, baseBonus: 185000 },
  { id: 'aether_tech', name: 'Aether Flagship Tech', cat: 'Tech', desc: 'Global flagship smartphone & keynote partner', minOvr: 87, minFans: 750000, basePerGame: 64000, baseFans: 3600, baseBonus: 720000, prestige: true },

  // Apparel & Lifestyle
  { id: 'metro_groom', name: 'Nordic Grooming Co.', cat: 'Lifestyle', desc: 'Men\'s grooming commercials & print features', minOvr: 75, minFans: 25000, basePerGame: 7200, baseFans: 400, baseBonus: 48000 },
  { id: 'atelier_co', name: 'Verve Streetwear', cat: 'Lifestyle', desc: 'Capsule editorial & All-Star weekend lookbook', minOvr: 82, minFans: 240000, basePerGame: 29000, baseFans: 1650, baseBonus: 260000 },
  { id: 'maison_milan', name: 'Milan Luxury Maison', cat: 'Lifestyle', desc: 'Global luxury fashion house face in Paris & Milan', minOvr: 90, minFans: 1600000, basePerGame: 110000, baseFans: 6500, baseBonus: 1650000, prestige: true },

  // Watch & Luxury
  { id: 'aurelia_watch', name: 'Aurelia Horology', cat: 'Luxury', desc: 'Swiss mechanical watch collector campaign', minOvr: 83, minFans: 280000, basePerGame: 34000, baseFans: 1750, baseBonus: 310000 },
  { id: 'chrono_geneve', name: 'Chrono Geneve', cat: 'Luxury', desc: 'Haute horlogerie global brand ambassador', minOvr: 87, minFans: 700000, basePerGame: 68000, baseFans: 3400, baseBonus: 780000, prestige: true },

  // Auto & Media
  { id: 'courtside_gm', name: 'Courtside Gaming', cat: 'Media', desc: 'Basketball sim cover athlete & streaming events', minOvr: 77, minFans: 55000, basePerGame: 11500, baseFans: 850, baseBonus: 80000 },
  { id: 'volta_ev', name: 'Volta Electric Motors', cat: 'Auto', desc: 'Electric performance coupe commercials', minOvr: 84, minFans: 380000, basePerGame: 42000, baseFans: 2100, baseBonus: 420000 },
  { id: 'primestream', name: 'PrimeStream Docuseries', cat: 'Media', desc: 'Behind-the-scenes season documentary deal', minOvr: 86, minFans: 550000, basePerGame: 52000, baseFans: 3800, baseBonus: 580000 }
];

// Legacy lookup map retained solely for seamless v4.0-v4.3 save migration
export const SPONSORS = [
  { id: 'local', name: 'District Sneaker Lab', cat: 'Footwear', desc: 'Local tunnel-fit partnership', perGame: 4200, fansGame: 220, reqOvr: 74, reqFans: 15000, bonus: 25000 },
  { id: 'hydra', name: 'Apex Hydration', cat: 'Beverage', desc: 'National sports drink commercials', perGame: 14000, fansGame: 650, reqOvr: 78, reqFans: 70000, bonus: 85000 },
  { id: 'audio', name: 'Noir Studio Audio', cat: 'Tech', desc: 'Pregame headphones & billboards', perGame: 24000, fansGame: 1200, reqOvr: 81, reqFans: 180000, bonus: 190000 },
  { id: 'watch', name: 'Chrono Geneve', cat: 'Luxury', desc: 'Luxury watch ambassador', perGame: 58000, fansGame: 3000, reqOvr: 87, reqFans: 650000, bonus: 620000 },
  { id: 'shoe', name: 'Veloce Signature Line', cat: 'Footwear', desc: 'Your own official NBA signature line', perGame: 85000, fansGame: 4800, reqOvr: 89, reqFans: 1100000, bonus: 1100000 },
  { id: 'maison', name: 'Milan Luxury Maison', cat: 'Lifestyle', desc: 'Global fashion house face in Milan & Paris', perGame: 110000, fansGame: 6500, reqOvr: 91, reqFans: 1800000, bonus: 1650000 }
];

/**
 * Seasonal Fashion Collections (max 2 drops per NBA season, 25-game production cooldown,
 * 18-game retail window with real sell-through demand & clearance risk).
 * Calibrated for realistic ~1.35x-1.9x gross margins rather than infinite money printing.
 */
export const BRAND_DROPS = [
  { id: 'core', name: 'Drop 01 • Heavyweight Core Capsule', units: 1200, price: 165, launchCost: 135000, reqFans: 150000, hypeGain: 14000, windowGames: 18 },
  { id: 'footwear', name: 'Drop 02 • Low-Top Court Runner', units: 2400, price: 280, launchCost: 470000, reqFans: 400000, hypeGain: 38000, windowGames: 18 },
  { id: 'tailored', name: 'Drop 03 • Tunnel Tailoring Edit', units: 3400, price: 560, launchCost: 1350000, reqFans: 950000, hypeGain: 95000, windowGames: 18 },
  { id: 'milan', name: 'Drop 04 • Milan Fashion Week Collection', units: 5000, price: 1100, launchCost: 4100000, reqFans: 2400000, hypeGain: 220000, windowGames: 18 },
  { id: 'archive', name: 'Drop 05 • Atelier 99 Couture Archive', units: 6500, price: 2100, launchCost: 10200000, reqFans: 5500000, hypeGain: 480000, windowGames: 18 }
];

export const DILEMMAS = [
  {
    id: 'media_podcast',
    tag: 'MEDIA • PRESS ROOM',
    text: 'A national podcast invites you to talk candidly about your role and the locker room.',
    a: {
      label: 'Do the podcast',
      fx: '+12% Fans, -5 Team Chemistry',
      run: (s, toast) => {
        const g = Math.max(3500, Math.floor(s.fans * 0.12));
        s.fans += g;
        adjustChemistry(s, -5, 'Selfish Media Soundbite');
        toast(`Clip went viral! +${fmt(g)} fans, -5 Chemistry`);
      }
    },
    b: {
      label: 'Keep it in-house',
      fx: '+4 Chemistry, +65 Training XP',
      run: (s, toast) => {
        adjustChemistry(s, 4, 'Locker Room Maturity');
        s.tp += 65;
        toast('Coach praised your maturity. +4 Chem, +65 TP');
      }
    }
  },
  {
    id: 'fashion_tunnel',
    tag: 'OFF-COURT • FASHION',
    text: 'A top creative director offers to style your tunnel fits for a national TV stretch.',
    a: {
      label: 'Invest in styling ($35K)',
      fx: '+18% Fans & cultural buzz',
      run: (s, toast) => {
        if (s.cash >= 35000) {
          s.cash -= 35000;
          const g = Math.max(8000, Math.floor(s.fans * 0.18));
          s.fans += g;
          toast(`Best dressed in the league! +${fmt(g)} fans`);
        } else {
          toast('Not enough cash — declined.');
        }
      }
    },
    b: {
      label: 'Keep it low-key',
      fx: '+85 Training XP from extra gym work',
      run: (s, toast) => {
        s.tp += 85;
        toast('Locked in at the gym. +85 TP');
      }
    }
  },
  {
    id: 'film_study',
    tag: 'TRAINING • FILM STUDY',
    text: 'An NBA Hall-of-Famer invites you to a private off-day skill breakdown session.',
    a: {
      label: 'Pay trainer fee ($60K)',
      fx: '+185 Training XP immediately',
      run: (s, toast) => {
        if (s.cash >= 60000) {
          s.cash -= 60000;
          s.tp += 185;
          toast('Elite footwork session! +185 TP');
        } else {
          s.tp += 45;
          toast('Studied film solo. +45 TP');
        }
      }
    },
    b: {
      label: 'Rest & recover with squad',
      fx: '+5 Chemistry & +55 TP',
      run: (s, toast) => {
        adjustChemistry(s, 5, 'Team Film & Recovery');
        s.tp += 55;
        toast('Fresh legs & tight bond. +5 Chem, +55 TP');
      }
    }
  },
  {
    id: 'road_leadership',
    tag: 'LOCKER ROOM • LEADERSHIP',
    text: 'Your team just dropped a rough stretch. How do you respond before the next road trip?',
    a: {
      label: 'Host team dinner ($25K)',
      fx: '+8 Team Chemistry',
      run: (s, toast) => {
        s.cash = Math.max(0, s.cash - 25000);
        adjustChemistry(s, 8, 'Team Dinner & Leadership');
        toast('Locker room locked back in! +8 Chemistry');
      }
    },
    b: {
      label: 'Lead by example',
      fx: '+3 Chemistry & +75 Training XP',
      run: (s, toast) => {
        adjustChemistry(s, 3, 'Practice Leadership');
        s.tp += 75;
        toast('Extra shots up after practice. +3 Chem, +75 TP');
      }
    }
  }
];

/**
 * Dedicated Locker Room Crisis dilemmas triggered when Team Chemistry drops below 60% (Fractured / Toxic).
 */
export const LOCKER_ROOM_DILEMMAS = [
  {
    id: 'lr_players_meeting',
    tag: 'LOCKER ROOM CRISIS • CHEMISTRY ALERT',
    text: 'Frustration boiled over during shootaround after a sloppy practice. Veterans are eyeing your response.',
    a: {
      label: 'Call players-only meeting',
      fx: '+9 Team Chemistry, -25 TP',
      run: (s, toast) => {
        adjustChemistry(s, 9, 'Players-Only Meeting');
        s.tp = Math.max(0, s.tp - 25);
        toast('Cleared the air in the locker room! +9 Chemistry');
      }
    },
    b: {
      label: 'Air grievances to beat writers',
      fx: '+15% Fans, -7 Team Chemistry',
      run: (s, toast) => {
        const g = Math.max(5000, Math.floor(s.fans * 0.15));
        s.fans += g;
        adjustChemistry(s, -7, 'Public Media Rip');
        toast(`Headlines exploded! +${fmt(g)} fans, -7 Chemistry`);
      }
    }
  },
  {
    id: 'lr_touch_dispute',
    tag: 'LOCKER ROOM CRISIS • ROLE FRICTION',
    text: 'A starting teammate complains privately that the offense has gotten stagnant and too iso-heavy.',
    a: {
      label: 'Promise extra ball movement',
      fx: '+7 Team Chemistry, +35 TP',
      run: (s, toast) => {
        adjustChemistry(s, 7, 'Shared Offense Pact');
        s.tp += 35;
        toast('Teammates bought back into the system! +7 Chemistry');
      }
    },
    b: {
      label: 'Demand the ball in crunch time',
      fx: '+90 Training XP, -6 Team Chemistry',
      run: (s, toast) => {
        s.tp += 90;
        adjustChemistry(s, -6, 'Alpha Ego Clash');
        toast('Tension lingers on the bench. +90 TP, -6 Chemistry');
      }
    }
  },
  {
    id: 'lr_bench_tension',
    tag: 'LOCKER ROOM CRISIS • BENCH MORALE',
    text: 'Young bench players feel disconnected from the starters during a tense road trip.',
    a: {
      label: 'Run extra unit film + dinner ($20K)',
      fx: '+8 Team Chemistry',
      run: (s, toast) => {
        s.cash = Math.max(0, s.cash - 20000);
        adjustChemistry(s, 8, 'Unified Bench Bonding');
        toast('Full 14-man squad rallied together! +8 Chemistry');
      }
    },
    b: {
      label: 'Stay out of locker politics',
      fx: '+50 Training XP, -4 Team Chemistry',
      run: (s, toast) => {
        s.tp += 50;
        adjustChemistry(s, -4, 'Locker Room Drift');
        toast('Kept your headphones on. +50 TP, -4 Chemistry');
      }
    }
  }
];

export function resolveDilemmaByRef(ref) {
  if (!ref) return null;
  if (ref.pool === 'locker') {
    return LOCKER_ROOM_DILEMMAS[ref.idx] || LOCKER_ROOM_DILEMMAS[0];
  }
  return DILEMMAS[ref.idx] || DILEMMAS[0];
}
