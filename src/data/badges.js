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

export function getBadgeTier(badge, attrs) {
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
  return tier;
}

export function getAllBadgeEffects(attrs) {
  const tot = {
    ppg: 0, rpg: 0, apg: 0, spg: 0, bpg: 0,
    tpm: 0, fgPct: 0, tov: 0, fans: 0, teamBoost: 0,
    unlockedCount: 0, legendCount: 0
  };
  const mult = [0, 0.35, 0.65, 1.0, 1.45, 2.0];
  BADGES.forEach((b) => {
    const t = getBadgeTier(b, attrs);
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

export const SPONSORS = [
  { id: 'local', name: 'Neighborhood Sneaker Shop', desc: 'Local tunnel-fit partnership', perGame: 4500, fansGame: 220, reqOvr: 75, reqFans: 18000, bonus: 25000 },
  { id: 'hydra', name: 'Apex Hydration', desc: 'National sports drink commercials', perGame: 14000, fansGame: 650, reqOvr: 79, reqFans: 75000, bonus: 85000 },
  { id: 'audio', name: 'Noir Studio Audio', desc: 'Pregame headphones & billboards', perGame: 32000, fansGame: 1600, reqOvr: 83, reqFans: 220000, bonus: 240000 },
  { id: 'watch', name: 'Chrono Geneve', desc: 'Luxury watch ambassador', perGame: 70000, fansGame: 3800, reqOvr: 87, reqFans: 600000, bonus: 650000 },
  { id: 'shoe', name: 'Global Signature Sneaker', desc: 'Your own official NBA signature line', perGame: 165000, fansGame: 9500, reqOvr: 91, reqFans: 1600000, bonus: 2200000 },
  { id: 'maison', name: 'Milan Luxury Maison', desc: 'Global fashion house face in Milan & Paris', perGame: 340000, fansGame: 22000, reqOvr: 95, reqFans: 4500000, bonus: 6000000 }
];

export const BRAND_DROPS = [
  { id: 'core', name: 'Drop 01 • Heavyweight Core Capsule', units: 1200, price: 110, launchCost: 65000, reqFans: 150000, hypeGain: 18000 },
  { id: 'footwear', name: 'Drop 02 • Low-Top Court Runner', units: 2600, price: 240, launchCost: 290000, reqFans: 380000, hypeGain: 52000 },
  { id: 'tailored', name: 'Drop 03 • Tunnel Tailoring Edit', units: 4200, price: 480, launchCost: 980000, reqFans: 950000, hypeGain: 140000 },
  { id: 'milan', name: 'Drop 04 • Milan Fashion Week Collection', units: 7000, price: 890, launchCost: 3200000, reqFans: 2400000, hypeGain: 380000 },
  { id: 'archive', name: 'Drop 05 • Atelier 99 Couture Archive', units: 10000, price: 1850, launchCost: 9500000, reqFans: 6000000, hypeGain: 950000 }
];

export const DILEMMAS = [
  {
    tag: 'MEDIA • PRESS ROOM',
    text: 'A national podcast invites you to talk candidly about your role and the locker room.',
    a: {
      label: 'Do the podcast',
      fx: '+12% Fans, -2 Team Chemistry',
      run: (s, toast) => {
        const g = Math.max(3500, Math.floor(s.fans * 0.12));
        s.fans += g;
        s.chemistry = Math.max(40, s.chemistry - 2);
        toast(`Clip went viral! +${fmt(g)} fans`);
      }
    },
    b: {
      label: 'Keep it in-house',
      fx: '+4 Chemistry, +65 Training XP',
      run: (s, toast) => {
        s.chemistry = Math.min(100, s.chemistry + 4);
        s.tp += 65;
        toast('Coach praised your maturity. +65 TP');
      }
    }
  },
  {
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
      label: 'Rest & recover',
      fx: '+5 Chemistry & +55 TP',
      run: (s, toast) => {
        s.chemistry = Math.min(100, s.chemistry + 5);
        s.tp += 55;
        toast('Fresh legs for the next stretch.');
      }
    }
  },
  {
    tag: 'LOCKER ROOM • LEADERSHIP',
    text: 'Your team just dropped a rough stretch. How do you respond before the next road trip?',
    a: {
      label: 'Host team dinner ($25K)',
      fx: '+8 Team Chemistry',
      run: (s, toast) => {
        s.cash = Math.max(0, s.cash - 25000);
        s.chemistry = Math.min(100, s.chemistry + 8);
        toast('Locker room locked back in! +8 Chemistry');
      }
    },
    b: {
      label: 'Lead by example',
      fx: '+95 Training XP',
      run: (s, toast) => {
        s.tp += 95;
        toast('Extra shots up after practice. +95 TP');
      }
    }
  }
];
