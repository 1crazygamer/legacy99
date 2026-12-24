import {
  ATTR_META,
  BRAND_DROPS,
  MAX_DROPS_PER_SEASON,
  MAX_BRAND_LEVEL,
  MAX_STAFF_LEVEL,
  MAX_ACTIVE_SPONSORS,
  fmt,
  escapeHtml
} from '../data/badges.js';
import { SALARY_CAP, LUXURY_TAX, SECOND_APRON } from '../data/nbaRosters.js';
import { calcPlayerOVR } from '../data/archetypes.js';
import { getCountry } from '../data/fiba.js';
import {
  getPlayerOVR,
  getPlayerAttrCaps,
  getMyTeam,
  getTeamOVR,
  getTeamPayroll,
  getAttrCost,
  hasInfluence,
  hasFullControl
} from '../engine/simEngine.js';
import { getDuoWorkoutCost, MAX_TRADES_PER_SEASON } from '../engine/tradeEngine.js';
import { getChemistryProfile } from '../engine/chemistryRivalry.js';
import { isPlayerInjured, getLeagueInjuryReport } from '../engine/injuryEngine.js';
import {
  evaluateArenaMetrics,
  canControlArenaPricing,
  ARENA_RIGHTS_MIN_OVR,
  ARENA_RIGHTS_COST
} from '../engine/arenaEngine.js';
import { getTop10Moves } from '../engine/freeAgencyEngine.js';
import { canScoutAndDraft, ensureDraftScoutingState } from '../engine/draftScoutingEngine.js';
import { isCoachMode, canRetire, getCoachScheme } from '../engine/dynastyEngine.js';
import { icon, ATTR_COLORS } from './icons.js';

/**
 * Data-driven Navigation Registry.
 */
export const NAV_SECTIONS = [
  {
    id: 'player',
    title: 'PLAYER',
    items: [
      {
        id: 'career-hub',
        label: 'MyCareer / Coach Hub',
        icon: 'career',
        parentTab: 'career',
        nested: false,
        getBadge: (s) => {
          if (isCoachMode(s)) return { text: 'Coach', tone: 'sky' };
          if (isPlayerInjured(s.player)) return { text: `Out ${s.player.injury.gamesLeft}G`, tone: 'red' };
          return s.pendingDilemma ? { text: 'Decision', tone: 'gold' } : null;
        }
      },
      {
        id: 'player-skills',
        label: 'Attributes & Badges',
        icon: 'sliders',
        parentTab: 'career',
        nested: true,
        crumb: ['PLAYER', 'ATTRIBUTES & BADGES'],
        getBadge: (s) => {
          if (isCoachMode(s)) return { text: 'Retired', tone: '' };
          const canUp = ATTR_META.some((m) => {
            const c = getAttrCost(s, m.k);
            return !c.capped && s.tp >= c.tp && s.cash >= c.cash;
          });
          return canUp ? { text: 'Upgrade', tone: 'lime' } : null;
        }
      },
      {
        id: 'player-logs',
        label: 'Box Score Logs',
        icon: 'boxScore',
        parentTab: 'career',
        nested: true,
        crumb: ['PLAYER', 'BOX SCORE LOGS'],
        getBadge: (s) => s.gameLogs.length > 0 ? { text: String(s.gameLogs.length), tone: '' } : null
      },
      {
        id: 'player-duo',
        label: 'Duo Workouts & Dev',
        icon: 'users',
        parentTab: 'career',
        nested: true,
        crumb: ['PLAYER', 'WORKOUTS & DEV'],
        getBadge: (s) => {
          if (!isCoachMode(s) && isPlayerInjured(s.player)) return { text: 'Injured', tone: 'red' };
          const mt = getMyTeam(s);
          const ready = (s.duoWorkoutCooldown || 0) === 0 && mt.roster.some((p) => !isPlayerInjured(p) && s.cash >= getDuoWorkoutCost(p));
          if (ready) return { text: 'Ready', tone: 'green' };
          return (s.duoWorkoutCooldown || 0) > 0 ? { text: `${s.duoWorkoutCooldown}G`, tone: '' } : null;
        }
      }
    ]
  },
  {
    id: 'league',
    title: 'LEAGUE',
    items: [
      {
        id: 'league-standings',
        label: 'Standings & Bracket',
        icon: 'league',
        parentTab: 'league',
        nested: false,
        getBadge: (s) => {
          const mt = getMyTeam(s);
          return { text: `${mt.w}-${mt.l}`, tone: 'blue' };
        }
      },
      {
        id: 'league-roster',
        label: 'Team Roster',
        icon: 'users',
        parentTab: 'league',
        nested: true,
        crumb: ['LEAGUE', 'TEAM ROSTER'],
        getBadge: (s) => ({ text: `${getMyTeam(s).roster.length + (isCoachMode(s) ? 0 : 1)} Men`, tone: '' })
      },
      {
        id: 'fo-transactions',
        label: 'League Transactions',
        icon: 'sparkles',
        parentTab: 'league',
        nested: true,
        crumb: ['LEAGUE', 'TRANSACTIONS'],
        getBadge: (s) => {
          const { moves } = getTop10Moves(s);
          return moves.length > 0 ? { text: `Top ${moves.length}`, tone: 'lime' } : null;
        }
      },
      {
        id: 'fo-injuries',
        label: 'Injury Report',
        icon: 'medicalCross',
        parentTab: 'league',
        nested: true,
        crumb: ['LEAGUE', 'INJURY REPORT'],
        getBadge: (s) => {
          const count = getLeagueInjuryReport(s, getPlayerOVR(s)).length;
          return count > 0
            ? { text: `${count} Out`, tone: (!isCoachMode(s) && isPlayerInjured(s.player)) ? 'red' : 'accent' }
            : { text: 'Healthy', tone: 'green' };
        }
      },
      {
        id: 'league-leaders',
        label: 'MVP Race & News',
        icon: 'crown',
        parentTab: 'league',
        nested: true,
        crumb: ['LEAGUE', 'MVP RACE & NEWS']
      },
      {
        id: 'league-records',
        label: 'All-Time NBA Records',
        icon: 'records',
        parentTab: 'league',
        nested: true,
        crumb: ['LEAGUE', 'ALL-TIME RECORDS'],
        getBadge: () => ({ text: 'Top 10', tone: 'gold' })
      }
    ]
  },
  {
    id: 'frontoffice',
    title: 'COACH & FRONT OFFICE',
    items: [
      {
        id: 'fo-rotation',
        label: 'Team Rotation & Tactics',
        icon: 'tactics',
        parentTab: 'league',
        nested: true,
        crumb: ['FRONT OFFICE', 'ROTATION & TACTICS'],
        getBadge: (s) => isCoachMode(s)
          ? { text: getCoachScheme(s).shortName, tone: 'sky' }
          : { text: `OVR ${Math.round(getTeamOVR(s, getMyTeam(s)))}`, tone: 'blue' }
      },
      {
        id: 'fo-scouting',
        label: 'Scouting & Draft',
        icon: 'scout',
        parentTab: 'league',
        nested: true,
        crumb: ['FRONT OFFICE', 'SCOUTING & DRAFT'],
        getBadge: (s) => {
          const sc = ensureDraftScoutingState(s);
          if (!canScoutAndDraft(s)) return { text: 'Mock Board', tone: '' };
          return sc.points >= 10
            ? { text: `${sc.points} SP`, tone: 'sky' }
            : { text: `${sc.points} SP`, tone: '' };
        }
      },
      {
        id: 'fo-arena',
        label: 'Arena & Ticketing',
        icon: 'arena',
        parentTab: 'league',
        nested: true,
        crumb: ['FRONT OFFICE', 'ARENA & TICKETING'],
        getBadge: (s) => {
          const m = evaluateArenaMetrics(s, { contextMode: 'live' });
          const pct = Math.round(m.attendancePct);
          return {
            text: `${pct}% Fill`,
            tone: pct >= 90 ? 'green' : (pct >= 70 ? 'accent' : 'red')
          };
        }
      },
      {
        id: 'fo-freeagency',
        label: 'Sign Free Agents',
        icon: 'deals',
        parentTab: 'league',
        nested: true,
        crumb: ['FRONT OFFICE', 'FREE AGENCY'],
        getBadge: (s) => {
          const poolCount = (s.freeAgencyPool || []).length;
          if (!hasInfluence(s)) return { text: 'Locked', tone: '' };
          return poolCount > 0 ? { text: `${poolCount} Pool`, tone: 'green' } : { text: 'Open', tone: '' };
        }
      },
      {
        id: 'fo-trade',
        label: 'Trade Machine',
        icon: 'swap',
        parentTab: 'league',
        nested: true,
        crumb: ['FRONT OFFICE', 'TRADE MACHINE'],
        getBadge: (s) => {
          if (!hasInfluence(s)) return { text: 'Locked', tone: '' };
          const left = Math.max(0, MAX_TRADES_PER_SEASON - (s.tradesThisSeason || 0));
          return { text: `${left} Left`, tone: left > 0 ? 'gold' : '' };
        }
      },
      {
        id: 'fo-staff',
        label: 'Staff & Ownership',
        icon: 'building',
        parentTab: 'league',
        nested: true,
        crumb: ['FRONT OFFICE', 'STAFF & OWNERSHIP'],
        getBadge: (s) => hasFullControl(s)
          ? { text: `Lv.${s.staff.coach}/${MAX_STAFF_LEVEL}`, tone: 'green' }
          : { text: 'Locked', tone: '' }
      }
    ]
  },
  {
    id: 'business',
    title: 'BUSINESS',
    items: [
      {
        id: 'biz-brand',
        label: 'Fashion Label',
        icon: 'brand',
        parentTab: 'business',
        businessSub: 'brand',
        nested: false,
        getBadge: (s) => {
          const b = s.brand;
          if (!b.unlocked) {
            const ready = getPlayerOVR(s) >= 80 && s.fans >= 150000 && s.cash >= 250000;
            return ready ? { text: 'Unlock', tone: 'lime' } : { text: 'Locked', tone: '' };
          }
          if (b.activeDrop) return { text: 'Live', tone: 'accent' };
          const canDrop = (b.dropCooldown || 0) <= 0 &&
            (b.dropsThisSeason || 0) < MAX_DROPS_PER_SEASON &&
            BRAND_DROPS.some((d) => s.cash >= d.launchCost && s.fans >= d.reqFans);
          return canDrop ? { text: 'Drop Open', tone: 'green' } : null;
        }
      },
      {
        id: 'biz-deals',
        label: 'Endorsements & Contract',
        icon: 'deals',
        parentTab: 'business',
        businessSub: 'deals',
        nested: false,
        getBadge: (s) => {
          const open = (s.sponsorOffers || []).length;
          return open > 0 ? { text: `${open} Offer${open === 1 ? '' : 's'}`, tone: 'accent' } : null;
        }
      }
    ]
  },
  {
    id: 'system',
    title: 'SYSTEM',
    items: [
      {
        id: 'legacy-hub',
        label: 'Legacy & Dynasty Tree',
        icon: 'legacy',
        parentTab: 'legacy',
        nested: false,
        getBadge: (s) => {
          const rings = (s.player?.careerStats?.rings || 0) + (s.coach?.stats?.rings || 0);
          const gen = s.dynasty?.generation || 1;
          return rings > 0 ? { text: `G${gen} • ${rings}R`, tone: 'gold' } : { text: `Gen ${gen}`, tone: '' };
        }
      },
      {
        id: 'sys-retirement',
        label: 'Retirement & Legacy',
        icon: 'crown',
        parentTab: 'legacy',
        nested: true,
        crumb: ['DYNASTY', 'RETIREMENT & LEGACY'],
        getBadge: (s) => isCoachMode(s)
          ? { text: 'Next-Gen', tone: 'lime' }
          : (canRetire(s) ? { text: 'Unlocked', tone: 'gold' } : { text: 'Age 34+', tone: '' })
      },
      {
        id: 'sys-settings',
        label: 'Dynasty & Career Settings',
        icon: 'settings',
        parentTab: 'legacy',
        nested: true,
        crumb: ['SYSTEM', 'CAREER SETTINGS']
      },
      {
        id: 'sys-backup',
        label: 'Export / Import Save',
        icon: 'backup',
        parentTab: 'legacy',
        nested: true,
        crumb: ['SYSTEM', 'SAVE BACKUP']
      },
      {
        id: 'sys-reset',
        label: 'New Career',
        icon: 'refresh',
        modalAction: 'confirm-new-career',
        danger: true
      }
    ]
  }
];

const EXTRA_ROUTES = [
  {
    id: 'sys-heir-creator',
    label: 'Next-Gen Heir Creator',
    parentTab: 'legacy',
    nested: true,
    crumb: ['DYNASTY', 'NEXT-GEN HEIR']
  }
];

export function findNavRoute(routeId) {
  for (const sec of NAV_SECTIONS) {
    const found = sec.items.find((it) => it.id === routeId);
    if (found) return found;
  }
  return EXTRA_ROUTES.find((r) => r.id === routeId) || null;
}

export function isDrawerItemActive(item, ui) {
  if (ui.nestedRoute) return ui.nestedRoute === item.id;
  if (item.id === 'career-hub') return ui.tab === 'career';
  if (item.id === 'league-standings') return ui.tab === 'league';
  if (item.id === 'legacy-hub') return ui.tab === 'legacy';
  if (item.id === 'biz-brand') return ui.tab === 'business' && ui.businessSub === 'brand';
  if (item.id === 'biz-deals') return ui.tab === 'business' && ui.businessSub === 'deals';
  return false;
}

export function hasDrawerActionReady(state) {
  const mt = getMyTeam(state);
  const coachMode = isCoachMode(state);
  const canDuo = (coachMode || !isPlayerInjured(state.player)) && (state.duoWorkoutCooldown || 0) === 0 && mt.roster.some((p) => !isPlayerInjured(p) && state.cash >= getDuoWorkoutCost(p));
  const hasOffer = (state.sponsorOffers || []).length > 0;
  const canUp = !coachMode && ATTR_META.some((m) => {
    const c = getAttrCost(state, m.k);
    return !c.capped && state.tp >= c.tp && state.cash >= c.cash;
  });
  const b = state.brand;
  const canDrop = b.unlocked && !b.activeDrop && (b.dropCooldown || 0) <= 0 &&
    (b.dropsThisSeason || 0) < MAX_DROPS_PER_SEASON &&
    BRAND_DROPS.some((d) => state.cash >= d.launchCost && state.fans >= d.reqFans);
  const canBuyArena = !canControlArenaPricing(state) && getPlayerOVR(state) >= ARENA_RIGHTS_MIN_OVR && state.cash >= ARENA_RIGHTS_COST;
  const sc = ensureDraftScoutingState(state);
  const canScout = canScoutAndDraft(state) && sc.points >= 20;
  return !!state.pendingDilemma || canDuo || hasOffer || canUp || canDrop || canBuyArena || canScout || (!coachMode && isPlayerInjured(state.player));
}

export function renderNavDrawer(state, ui) {
  const mt = getMyTeam(state);
  return `
    <div class="drawer-sticky-top">
      <div class="sheet-grabber" aria-hidden="true"></div>
      <div class="drawer-header">
        <div>
          <div class="drawer-title">LEGACY 99 Menu</div>
          <div class="drawer-sub">${escapeHtml(mt.city)} ${escapeHtml(mt.name)} • Season ${state.seasonNum} (${state.seasonYear - 1}-${String(state.seasonYear).slice(2)})</div>
        </div>
        <button type="button" class="glass-circle-btn" id="btn-close-drawer" data-action="close-nav-drawer" aria-label="Close navigation menu">
          ${icon('close', 18)}
        </button>
      </div>
    </div>

    <div class="drawer-body">
      ${NAV_SECTIONS.map((sec) => `
        <div class="drawer-section">
          <div class="drawer-section-title">${escapeHtml(sec.title)}</div>
          <div class="drawer-list">
            ${sec.items.map((item) => {
              const active = isDrawerItemActive(item, ui);
              const badge = item.getBadge ? item.getBadge(state) : null;
              const actionAttr = item.modalAction
                ? `data-action="${item.modalAction}" data-from-drawer="true"`
                : `data-action="nav-route" data-route="${item.id}"`;
              return `
                <button type="button" class="drawer-item ${active ? 'active' : ''} ${item.danger ? 'danger' : ''}" id="drawer-${item.id}" ${actionAttr}>
                  <span class="drawer-item-icon">${icon(item.icon, 18)}</span>
                  <span class="drawer-item-label">${escapeHtml(item.label)}</span>
                  <span class="drawer-item-right">
                    ${badge ? `<span class="pill sm ${badge.tone}">${escapeHtml(badge.text)}</span>` : ''}
                    ${icon('chevronRight', 15)}
                  </span>
                </button>`;
            }).join('')}
          </div>
        </div>
      `).join('')}
    </div>`;
}

export function renderBreadcrumbBar(ui) {
  if (!ui.nestedRoute) return '';
  const route = findNavRoute(ui.nestedRoute);
  if (!route || !route.crumb) return '';
  const [sectionLbl, screenLbl] = route.crumb;
  const parentName = route.parentTab === 'career'
    ? 'Career'
    : (route.parentTab === 'league'
      ? 'League'
      : (route.parentTab === 'business' ? 'Business' : 'Legacy'));

  return `
    <div class="screen-header nested" id="breadcrumb-bar" aria-label="Current location">
      <button type="button" class="glass-back-pill" id="btn-nested-back" data-action="exit-nested" data-parent-tab="${route.parentTab}">
        ${icon('chevronLeft', 14)}
        <span>${parentName}</span>
      </button>
      <span class="sh-kicker right">${escapeHtml(sectionLbl)} <span class="sh-dot">•</span> <b>${escapeHtml(screenLbl)}</b></span>
    </div>`;
}

export function renderSystemSettingsView(state) {
  const p = state.player;
  const mt = getMyTeam(state);
  const nat = getCountry(p.nat);
  const caps = getPlayerAttrCaps(state);
  const peakOvr = calcPlayerOVR(caps, p.pos);
  const payroll = getTeamPayroll(state, mt);
  const chem = getChemistryProfile(state.chemistry);

  return `
    <div class="card hero-card">
      <div class="card-header">
        <span class="card-title">${icon('settings', 13)} Dynasty &amp; Career Profile</span>
        <span class="pill sm lime">v6.0 • Gen ${state.dynasty?.generation || 1}</span>
      </div>
      <div style="font-size:17px;font-weight:850;letter-spacing:-0.02em;margin-bottom:4px">
        ${isCoachMode(state) ? 'Coach ' : ''}${escapeHtml(p.name)} #${escapeHtml(p.jersey)} ${nat.flag}
      </div>
      <div style="font-size:12.5px;color:var(--muted);margin-bottom:10px">
        ${isCoachMode(state) ? `Head Coach &amp; GM • ${escapeHtml(getCoachScheme(state).name)}` : `${p.pos} • ${escapeHtml(p.archetype)}`} • ${escapeHtml(mt.city)} ${escapeHtml(mt.name)}
      </div>
      <div style="margin-bottom:12px">
        <button type="button" class="chem-pill compact" data-action="open-chemistry" style="--chem-hex:${chem.hex};--chem-rgb:${chem.rgb}">
          <span class="chem-dot"></span>
          <span>Chemistry ${chem.rounded}% • ${chem.name}</span>
          ${icon('chevronRight', 12)}
        </button>
      </div>
      <div class="fitness-grid-4" style="margin-top:0">
        <div class="fitness-metric center">
          <span class="fm-label">CURRENT</span>
          <span class="fm-val lime">${getPlayerOVR(state)}</span>
        </div>
        <div class="fitness-metric center">
          <span class="fm-label">BUILD PEAK</span>
          <span class="fm-val gold">${peakOvr}</span>
        </div>
        <div class="fitness-metric center">
          <span class="fm-label">SEASON</span>
          <span class="fm-val sky">Yr ${state.seasonNum}</span>
        </div>
        <div class="fitness-metric center">
          <span class="fm-label">AGE</span>
          <span class="fm-val">${p.age}</span>
        </div>
      </div>
    </div>

    <div class="card">
      <div class="card-header">
        <span class="card-title">${icon('sliders', 13)} Archetype Attribute Ceilings</span>
        <span class="pill sm blue">${escapeHtml(p.archetype)}</span>
      </div>
      <div class="item-list">
        ${ATTR_META.map((m) => {
          const col = ATTR_COLORS[m.k] || { hex: '#38BDF8' };
          return `
            <div class="row-item" style="padding:9px 12px">
              <span style="font-size:12.5px;font-weight:750;color:${col.hex}">${escapeHtml(m.label)}</span>
              <span style="font-family:var(--font-rounded);font-size:13px;font-weight:800">
                ${p.attrs[m.k]} <span style="color:var(--muted);font-weight:650">/ ${caps[m.k]}</span>
              </span>
            </div>`;
        }).join('')}
      </div>
    </div>

    <div class="card">
      <div class="card-header">
        <span class="card-title">${icon('shield', 13)} League Rules & Economy Caps</span>
        <span class="pill sm green">Active CBA</span>
      </div>
      <div class="item-list">
        <div class="row-item" style="padding:9px 12px">
          <span style="font-size:12.5px;color:var(--muted)">NBA Salary Cap / Luxury Tax / 2nd Apron</span>
          <span style="font-size:12px;font-weight:750">$${fmt(SALARY_CAP)} / $${fmt(LUXURY_TAX)} / $${fmt(SECOND_APRON)}</span>
        </div>
        <div class="row-item" style="padding:9px 12px">
          <span style="font-size:12.5px;color:var(--muted)">${mt.id} Current Payroll</span>
          <span style="font-size:12.5px;font-weight:800;color:${payroll > SECOND_APRON ? 'var(--red)' : (payroll > LUXURY_TAX ? 'var(--amber)' : 'var(--green)')}">$${fmt(payroll)}</span>
        </div>
        <div class="row-item" style="padding:9px 12px">
          <span style="font-size:12.5px;color:var(--muted)">Active Endorsement Slots / Max Brand Drops</span>
          <span style="font-size:12px;font-weight:750">${MAX_ACTIVE_SPONSORS} Deals / ${MAX_DROPS_PER_SEASON} Per Season</span>
        </div>
        <div class="row-item" style="padding:9px 12px">
          <span style="font-size:12.5px;color:var(--muted)">Max Staff & Brand Infrastructure Tier</span>
          <span style="font-size:12px;font-weight:750">Lv.${MAX_STAFF_LEVEL} / Lv.${MAX_BRAND_LEVEL}</span>
        </div>
        <div class="row-item" style="padding:9px 12px">
          <span style="font-size:12.5px;color:var(--muted)">Autosave Storage</span>
          <span class="pill sm green">Local PWA Active</span>
        </div>
      </div>
    </div>

    <div class="card">
      <div class="card-header"><span class="card-title">Quick Actions</span></div>
      <div class="btn-row">
        <button type="button" class="sec-btn" data-action="nav-route" data-route="sys-backup">${icon('backup', 14)} Save Backup</button>
        <button type="button" class="sec-btn danger" data-action="confirm-new-career">${icon('refresh', 14)} New Career</button>
      </div>
    </div>`;
}

export function renderSystemBackupView(state) {
  const cs = state.player.careerStats;
  return `
    <div class="card hero-card">
      <div class="card-header">
        <span class="card-title">${icon('backup', 13)} Export / Import Save</span>
        <span class="pill sm green">Autosaved</span>
      </div>
      <div style="font-size:12.5px;color:var(--muted);line-height:1.45;margin-bottom:14px">
        Your career automatically saves locally after every game and transaction. Export a JSON archive to transfer your dynasty between devices or back up your progress.
      </div>
      <div class="fitness-grid-4" style="margin-top:0;margin-bottom:14px;grid-template-columns:repeat(3,1fr)">
        <div class="fitness-metric center">
          <span class="fm-label">SEASON</span>
          <span class="fm-val sky">${state.seasonNum}</span>
        </div>
        <div class="fitness-metric center">
          <span class="fm-label">GAMES</span>
          <span class="fm-val">${cs.gp}</span>
        </div>
        <div class="fitness-metric center">
          <span class="fm-label">RINGS</span>
          <span class="fm-val gold">${cs.rings}</span>
        </div>
      </div>
      <div class="btn-row" style="margin-bottom:10px">
        <button type="button" class="full-btn" data-action="open-export">${icon('download', 15)} Export JSON</button>
        <button type="button" class="sec-btn" data-action="open-import">${icon('upload', 15)} Import Save</button>
      </div>
      <button type="button" class="sec-btn danger" style="width:100%" data-action="confirm-new-career">${icon('refresh', 14)} Reset & Start New Career</button>
    </div>`;
}
