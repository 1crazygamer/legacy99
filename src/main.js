import {
  ATTR_META,
  BADGES,
  TIER_NAMES,
  BRAND_DROPS,
  resolveDilemmaByRef,
  MAX_DROPS_PER_SEASON,
  MAX_BRAND_LEVEL,
  MAX_STAFF_LEVEL,
  getBadgeTier,
  fmt
} from './data/badges.js';
import { getCountry } from './data/fiba.js';
import {
  loadState,
  saveState,
  clearSave,
  exportStateJson,
  parseImportedSave
} from './engine/storage.js';
import {
  getPlayerOVR,
  getEffectiveUserOVR,
  getPlayerAttrCap,
  getMyTeam,
  getPlayerRoleAndMinutes,
  getAttrCost,
  getBrandUpgradeCost,
  getStaffCost,
  hasFullControl,
  acceptSponsorOffer,
  declineSponsorOffer
} from './engine/simEngine.js';
import {
  createInitialState,
  simGames,
  simUntilHealthy,
  simAllStarGame,
  resumeFromAllStar,
  simPlayInStep,
  simPlayoffStep,
  acceptFiba,
  declineFiba,
  simFibaGame,
  proceedToDraftAndFA,
  finalizeDraftAndOpenFreeAgency,
  proceedToOffseasonRecap,
  acceptContractOffer,
  startNextSeason
} from './engine/seasonFlow.js';
import {
  executeTrade,
  getDuoWorkoutCost,
  runDuoWorkout
} from './engine/tradeEngine.js';
import {
  isPlayerInjured,
  isUserSittingOut,
  isUserPlayingThrough,
  setUserInjuryMode
} from './engine/injuryEngine.js';
import {
  evaluateArenaMetrics,
  setArenaZonePrice,
  applyArenaPricingPreset,
  acquireArenaTicketingRights
} from './engine/arenaEngine.js';
import { pitchFreeAgent } from './engine/freeAgencyEngine.js';
import {
  POSITIONS,
  getArchetypesForPosition,
  getArchetypeSpec,
  getDefaultArchetype
} from './data/archetypes.js';
import {
  scoutProspect,
  simDraftToNextUserPick,
  simSingleDraftPick,
  simRemainingDraftPicks,
  userDraftProspect,
  userAutoPickCurrentSlot,
  executeDraftPickTrade
} from './engine/draftScoutingEngine.js';
import {
  isCoachMode,
  getCoachScheme,
  retireToCoachMode,
  setCoachScheme,
  toggleCoachStarter,
  autoBestCoachLineup,
  runCoachTeamDev,
  acceptCoachingOffer,
  retireToNextGeneration
} from './engine/dynastyEngine.js';
import { createPlayerCreator } from './ui/creator.js';
import {
  renderCareerView,
  renderSkillsNestedView,
  renderBoxLogsCard
} from './ui/careerView.js';
import {
  renderLeagueView,
  renderRosterCard,
  renderMVPLeadersView,
  renderDuoWorkoutCard,
  renderTradeMachineCard,
  renderStaffCard,
  renderRotationTacticsView,
  renderInjuryReportView
} from './ui/leagueView.js';
import { renderArenaView } from './ui/arenaView.js';
import { renderTransactionsHub, renderSignFreeAgentsCard } from './ui/transactionsView.js';
import { renderScoutingHubView } from './ui/draftScoutingView.js';
import { renderBusinessView, renderLegacyView } from './ui/brandDealsView.js';
import {
  renderRetirementCeremonyView,
  renderHeirCreatorView,
  renderAllTimeRecordsView,
  initHeirDraft,
  getHeirDraftAttrs
} from './ui/dynastyView.js';
import {
  findNavRoute,
  hasDrawerActionReady,
  renderNavDrawer,
  renderBreadcrumbBar,
  renderSystemSettingsView,
  renderSystemBackupView
} from './ui/navDrawer.js';
import {
  closeModal,
  openChemistryModal,
  openBadgeDetailModal,
  openBoxScoreModal,
  openTeamInspectorModal,
  openExportModal,
  openImportModal,
  openNewCareerModal,
  openOfflineEarningsModal
} from './ui/modals.js?v=60';
import { getTeamTheme } from './ui/icons.js';

let state = null;
let dockLastScrollTop = 0;
let dockExpandGuardUntil = 0;
let orbAbsorbTimer = null;

const ui = {
  tab: 'career',
  careerSub: 'train',
  leagueSub: 'standings',
  businessSub: 'deals',
  skillsSub: 'train',
  txSub: 'top10',
  faTermMode: 'max',
  faTargetId: '',
  faOfferPreset: 'market',
  faOfferYears: 0,
  scoutRound: 'r1',
  scoutPos: 'ALL',
  scoutSelectedId: '',
  draftTab: 'avail',
  draftPos: 'ALL',
  draftSort: 'mock',
  draftBoardRound: 1,
  draftShowTrade: false,
  recordsCat: 'pts',
  coachSub: 'lineup',
  coachDevTargetId: '',
  heirDraft: null,
  nestedRoute: null,
  drawerOpen: false,
  dockExpanded: false,
  standingsConf: 'West',
  allStarTab: null,
  duoPartnerId: '',
  arenaZoneId: 'lower_side',
  arenaContext: 'live',
  tradeDraft: {
    targetTeamId: 'BOS',
    myPlayerIds: [],
    myPickIds: [],
    targetPlayerIds: [],
    targetPickIds: []
  }
};

function toast(msg) {
  const wrap = document.getElementById('toast-wrap');
  if (!wrap) return;
  while (wrap.children.length >= 3) {
    wrap.firstElementChild.remove();
  }
  const el = document.createElement('div');
  el.className = 'toast';
  el.textContent = msg;
  wrap.appendChild(el);
  setTimeout(() => el.remove(), 3400);
}

function addNews(txt) {
  if (!state) return;
  state.news.unshift(`S${state.seasonNum}: ${txt}`);
  if (state.news.length > 24) state.news.pop();
}

const hooks = { toast, addNews };

function clearTradeSelection() {
  ui.tradeDraft.myPlayerIds = [];
  ui.tradeDraft.myPickIds = [];
  ui.tradeDraft.targetPlayerIds = [];
  ui.tradeDraft.targetPickIds = [];
}

function applyTeamAmbientTheme(teamId, isFiba) {
  const theme = getTeamTheme(teamId, isFiba);
  const root = document.documentElement;
  root.style.setProperty('--team-primary', theme.primary);
  root.style.setProperty('--team-rgb', theme.rgb);
  root.style.setProperty('--team-on', theme.onPrimary);
}

function syncActiveNavPill(activeTab) {
  document.querySelectorAll('.nav-btn').forEach((btn) => btn.classList.remove('active'));
  const navBtn = document.getElementById('nav-' + activeTab);
  if (navBtn) navBtn.classList.add('active');
}

function expandQuickDock() {
  const dock = document.getElementById('bottom-dock');
  const nav = document.getElementById('quick-dock');
  const view = document.getElementById('main-view');
  ui.dockExpanded = true;
  dockExpandGuardUntil = performance.now() + 240;
  dockLastScrollTop = view ? view.scrollTop : 0;
  if (orbAbsorbTimer) {
    clearTimeout(orbAbsorbTimer);
    orbAbsorbTimer = null;
  }
  if (dock) {
    dock.classList.remove('orb-absorb');
    dock.classList.add('expanded');
    dock.setAttribute('data-dock-state', 'expanded');
  }
  if (nav) nav.setAttribute('aria-hidden', 'false');
}

function collapseQuickDock(withPulse = true) {
  if (!ui.dockExpanded) return;
  const dock = document.getElementById('bottom-dock');
  const nav = document.getElementById('quick-dock');
  ui.dockExpanded = false;
  if (dock) {
    dock.classList.remove('expanded');
    dock.setAttribute('data-dock-state', 'collapsed');
    if (withPulse) {
      dock.classList.remove('orb-absorb');
      void dock.offsetWidth;
      dock.classList.add('orb-absorb');
      if (orbAbsorbTimer) clearTimeout(orbAbsorbTimer);
      orbAbsorbTimer = setTimeout(() => {
        dock.classList.remove('orb-absorb');
        orbAbsorbTimer = null;
      }, 360);
    }
  }
  if (nav) nav.setAttribute('aria-hidden', 'true');
}

function openNavDrawer() {
  if (!state) return;
  collapseQuickDock(false);
  ui.drawerOpen = true;
  const sheet = document.getElementById('drawer-sheet');
  const bg = document.getElementById('drawer-bg');
  const fab = document.getElementById('nav-menu-btn');
  if (sheet) {
    sheet.innerHTML = renderNavDrawer(state, ui);
    sheet.scrollTop = 0;
  }
  if (bg) bg.classList.add('open');
  if (fab) {
    fab.classList.add('open');
    fab.setAttribute('aria-expanded', 'true');
  }
}

function closeNavDrawer() {
  ui.drawerOpen = false;
  const bg = document.getElementById('drawer-bg');
  const fab = document.getElementById('nav-menu-btn');
  if (bg) bg.classList.remove('open');
  if (fab) {
    fab.classList.remove('open');
    fab.setAttribute('aria-expanded', 'false');
  }
}

function toggleNavDrawer() {
  if (ui.drawerOpen) closeNavDrawer();
  else openNavDrawer();
}

function updateHUD() {
  if (!state) return;
  const coachMode = isCoachMode(state);
  const baseOvr = getPlayerOVR(state);
  const effOvr = getEffectiveUserOVR(state);
  const mt = getMyTeam(state);
  const c = getCountry(state.player.nat);
  const { role } = getPlayerRoleAndMinutes(state);
  const isFibaActive = !coachMode && state.phase === 'offseason' && state.offseason && state.offseason.step === 'fiba_play';
  const inj = !coachMode && isPlayerInjured(state.player) ? state.player.injury : null;
  const sitting = !coachMode && isUserSittingOut(state);
  const playingHurt = !coachMode && isUserPlayingThrough(state);
  const genNum = state.dynasty?.generation || 1;
  const genTag = genNum > 1 ? ` • G${genNum}` : '';

  applyTeamAmbientTheme(mt.id, isFibaActive);

  const hudOvrEl = document.getElementById('hud-ovr');
  hudOvrEl.textContent = coachMode ? 'HC' : effOvr;
  hudOvrEl.classList.toggle('injured-ovr', !!inj);
  hudOvrEl.classList.toggle('coach-ovr', coachMode);
  const hudOvrLbl = document.getElementById('hud-ovr-lbl');
  if (hudOvrLbl) hudOvrLbl.textContent = coachMode ? 'GM' : 'OVR';
  document.getElementById('hud-name').textContent = coachMode
    ? `Coach ${state.player.name} ${c.flag}`
    : `${state.player.name} #${state.player.jersey} ${c.flag}`;
  document.getElementById('hud-sub').textContent = coachMode
    ? `${state.seasonYear - 1}-${String(state.seasonYear).slice(2)} • ${mt.id} (${mt.w}-${mt.l}) • ${getCoachScheme(state).shortName}${genTag}`
    : `${state.seasonYear - 1}-${String(state.seasonYear).slice(2)} • ${mt.id} (${mt.w}-${mt.l}) • ${state.player.pos} • ${genNum > 1 ? `${state.player.age}y${genTag}` : `Age ${state.player.age}`}`;
  const hudRoleEl = document.getElementById('hud-role');
  hudRoleEl.textContent = coachMode
    ? 'HEAD COACH'
    : (sitting
      ? `OUT ${inj.gamesLeft}G`
      : (playingHurt ? `PAIN -5 (${inj.gamesLeft}G)` : role));
  hudRoleEl.classList.toggle('injured-role', !!inj);
  document.getElementById('hud-cash').textContent = '$' + fmt(state.cash);
  document.getElementById('hud-fans').textContent = fmt(state.fans);
  const hudTpLbl = document.getElementById('hud-tp-label');
  if (hudTpLbl) hudTpLbl.textContent = coachMode ? 'COACH W-L' : 'TRAIN XP';
  document.getElementById('hud-tp').textContent = coachMode
    ? `${state.coach?.stats?.wins || 0}-${state.coach?.stats?.losses || 0}`
    : (fmt(state.tp) + ' TP');

  const canUpgrade = !coachMode && ATTR_META.some((m) => {
    const cost = getAttrCost(state, m.k);
    return !cost.capped && state.tp >= cost.tp && state.cash >= cost.cash;
  });
  const canDuo = !inj && (state.duoWorkoutCooldown || 0) === 0 && mt.roster.some((p) => !isPlayerInjured(p) && state.cash >= getDuoWorkoutCost(p));
  const hasSponsorOffer = (state.sponsorOffers || []).length > 0;
  const canUnlockBrand = !state.brand.unlocked && baseOvr >= 80 && state.fans >= 150000 && state.cash >= 250000;
  const canDrop =
    state.brand.unlocked &&
    !state.brand.activeDrop &&
    (state.brand.dropCooldown || 0) <= 0 &&
    (state.brand.dropsThisSeason || 0) < MAX_DROPS_PER_SEASON &&
    BRAND_DROPS.some((d) => state.cash >= d.launchCost && state.fans >= d.reqFans);

  const dotCareer = document.getElementById('dot-career');
  if (dotCareer) {
    dotCareer.classList.toggle(
      'show',
      !!state.pendingDilemma || !!inj || canUpgrade || state.phase === 'allstar' || state.phase === 'playin' || state.phase === 'offseason'
    );
  }
  const dotLeague = document.getElementById('dot-league');
  if (dotLeague) dotLeague.classList.toggle('show', canDuo);

  const dotBusiness = document.getElementById('dot-business');
  if (dotBusiness) dotBusiness.classList.toggle('show', hasSponsorOffer || canUnlockBrand || canDrop);

  const dotMenu = document.getElementById('dot-menu');
  if (dotMenu) dotMenu.classList.toggle('show', hasDrawerActionReady(state));
}

function renderNestedView(routeId) {
  switch (routeId) {
    case 'player-skills': return renderSkillsNestedView(state, ui);
    case 'player-logs': return renderBoxLogsCard(state);
    case 'player-duo': return renderDuoWorkoutCard(state, ui);
    case 'league-roster': return renderRosterCard(state);
    case 'league-leaders': return renderMVPLeadersView(state);
    case 'league-records': return renderAllTimeRecordsView(state, ui);
    case 'fo-rotation': return renderRotationTacticsView(state);
    case 'fo-scouting': return renderScoutingHubView(state, ui);
    case 'fo-arena': return renderArenaView(state, ui);
    case 'fo-transactions': return renderTransactionsHub(state, ui);
    case 'fo-freeagency': return renderSignFreeAgentsCard(state, ui);
    case 'fo-injuries': return renderInjuryReportView(state);
    case 'fo-trade': return renderTradeMachineCard(state, ui);
    case 'fo-staff': return renderStaffCard(state);
    case 'sys-retirement': return renderRetirementCeremonyView(state);
    case 'sys-heir-creator': return renderHeirCreatorView(state, ui);
    case 'sys-settings': return renderSystemSettingsView(state);
    case 'sys-backup': return renderSystemBackupView(state);
    default:
      ui.nestedRoute = null;
      return renderCareerView(state, ui);
  }
}

function renderAll() {
  if (!state) return;
  updateHUD();
  const view = document.getElementById('main-view');

  if (ui.nestedRoute) {
    const route = findNavRoute(ui.nestedRoute);
    if (route) {
      syncActiveNavPill(route.parentTab);
      view.innerHTML = renderBreadcrumbBar(ui) + renderNestedView(ui.nestedRoute);
    } else {
      ui.nestedRoute = null;
      syncActiveNavPill(ui.tab);
      view.innerHTML = renderCareerView(state, ui);
    }
  } else {
    syncActiveNavPill(ui.tab);
    if (ui.tab === 'career') view.innerHTML = renderCareerView(state, ui);
    else if (ui.tab === 'league') view.innerHTML = renderLeagueView(state, ui);
    else if (ui.tab === 'business') view.innerHTML = renderBusinessView(state, ui);
    else view.innerHTML = renderLegacyView(state);
  }

  if (ui.drawerOpen) {
    const sheet = document.getElementById('drawer-sheet');
    if (sheet) sheet.innerHTML = renderNavDrawer(state, ui);
  }
}

function setTab(tab, opts = {}) {
  ui.tab = tab;
  ui.nestedRoute = null;
  closeNavDrawer();
  renderAll();
  const view = document.getElementById('main-view');
  if (view) view.scrollTop = 0;
  dockLastScrollTop = 0;
  if (opts.expandDock) {
    expandQuickDock();
  } else if (opts.keepDock && ui.dockExpanded) {
    dockExpandGuardUntil = performance.now() + 240;
  } else if (opts.collapseDock) {
    collapseQuickDock(false);
  }
}

function navigateToRoute(routeId, opts = {}) {
  const route = findNavRoute(routeId);
  if (!route) return;
  closeNavDrawer();
  if (route.nested) {
    ui.tab = route.parentTab;
    ui.nestedRoute = route.id;
    renderAll();
    const view = document.getElementById('main-view');
    if (view) view.scrollTop = 0;
    dockLastScrollTop = 0;
    if (opts.fromDrawer) expandQuickDock();
  } else {
    if (route.businessSub) ui.businessSub = route.businessSub;
    ui.nestedRoute = null;
    setTab(route.parentTab, { expandDock: !!opts.fromDrawer });
  }
}

function commitAndRender() {
  saveState(state);
  renderAll();
}

function processOffline() {
  if (!state || !state.brand.unlocked) return;
  const diffSec = Math.floor((Date.now() - (state.lastActive || Date.now())) / 1000);
  if (diffSec < 120) return;
  const hrs = Math.min(8, diffSec / 3600);
  const shops = Math.min(MAX_BRAND_LEVEL, state.brand.flagships || 0);
  const design = Math.min(MAX_BRAND_LEVEL, state.brand.design || 1);
  const hourlyRev = (shops * 3500 + design * 1200) * (1 + Math.log10(Math.max(10, state.fans)) * 0.08);
  const earned = Math.floor(hourlyRev * hrs);
  if (earned < 1000) return;

  state.cash += earned;
  state.brand.totalRevenue += earned;
  saveState(state);
  openOfflineEarningsModal(state.brand.name, hrs, earned);
}

const creator = createPlayerCreator((cfg) => {
  state = createInitialState(cfg);
  const mt = getMyTeam(state);
  ui.standingsConf = mt.conf;
  ui.careerSub = 'train';
  ui.leagueSub = 'standings';
  ui.businessSub = 'deals';
  ui.skillsSub = 'train';
  ui.txSub = 'top10';
  ui.faTermMode = 'max';
  ui.faTargetId = '';
  ui.faOfferPreset = 'market';
  ui.faOfferYears = 0;
  ui.nestedRoute = null;
  ui.duoPartnerId = '';
  closeNavDrawer();
  clearTradeSelection();
  saveState(state);
  setTab('career', { collapseDock: true });
  const c = getCountry(cfg.nat);
  toast(`Drafted by ${mt.city} ${mt.name}! Representing ${c.flag} ${c.name}.`);
});

// ================================================================
// DELEGATED ACTION HANDLER
// ================================================================

function handleAction(btn) {
  const action = btn.dataset.action;
  if (!action) return;

  if (btn.dataset.fromDrawer === 'true') {
    closeNavDrawer();
  }
  if (btn.dataset.closeModal === 'true') {
    closeModal();
  }

  if (action === 'close-modal') {
    closeModal();
    renderAll();
    return;
  }
  if (action === 'close-nav-drawer') {
    closeNavDrawer();
    return;
  }
  if (!state) return;

  switch (action) {
    case 'toggle-nav-drawer':
      toggleNavDrawer();
      break;

    case 'nav-route':
      navigateToRoute(btn.dataset.route, { fromDrawer: !!btn.closest('#drawer-sheet') });
      break;

    case 'exit-nested':
      setTab(btn.dataset.parentTab || ui.tab, { collapseDock: true });
      break;

    case 'set-tab':
      setTab(btn.dataset.tab, { keepDock: !!btn.closest('#quick-dock') });
      break;

    case 'set-career-sub':
      ui.careerSub = btn.dataset.sub;
      renderAll();
      break;

    case 'set-league-sub':
      ui.leagueSub = btn.dataset.sub;
      renderAll();
      break;

    case 'set-business-sub':
      ui.businessSub = btn.dataset.sub;
      renderAll();
      break;

    case 'set-skills-sub':
      ui.skillsSub = btn.dataset.sub;
      renderAll();
      break;

    case 'set-tx-sub':
      ui.txSub = btn.dataset.sub === 'myteam' ? 'myteam' : 'top10';
      renderAll();
      break;

    case 'set-fa-term-mode':
      ui.faTermMode = btn.dataset.mode === 'proveit' ? 'proveit' : 'max';
      renderAll();
      break;

    case 'select-fa-target':
      ui.faTargetId = btn.dataset.faId || '';
      ui.faOfferYears = 0;
      renderAll();
      break;

    case 'set-fa-preset':
      ui.faOfferPreset = btn.dataset.preset || 'market';
      renderAll();
      break;

    case 'set-fa-years':
      ui.faOfferYears = Number(btn.dataset.years) || 2;
      renderAll();
      break;

    case 'pitch-free-agent': {
      const faId = btn.dataset.faId;
      const offer = Number(btn.dataset.offer);
      const yrs = Number(btn.dataset.years);
      const res = pitchFreeAgent(state, faId, offer, yrs, hooks);
      toast(res.message);
      if (res.ok) {
        if (res.accepted) {
          ui.faTargetId = '';
          ui.faOfferYears = 0;
        }
        commitAndRender();
      }
      break;
    }

    case 'set-standings-conf':
      ui.standingsConf = btn.dataset.conf;
      renderAll();
      break;

    case 'set-allstar-tab':
      ui.allStarTab = btn.dataset.conf;
      renderAll();
      break;

    case 'sim-games':
      simGames(state, Number(btn.dataset.count) || 1, hooks);
      commitAndRender();
      break;

    case 'sim-until-healthy':
      simUntilHealthy(state, hooks);
      commitAndRender();
      break;

    case 'set-injury-mode': {
      const res = setUserInjuryMode(state, btn.dataset.mode || 'rest');
      toast(res.message);
      if (res.ok) commitAndRender();
      break;
    }

    case 'sim-allstar':
      simAllStarGame(state, hooks);
      commitAndRender();
      break;

    case 'resume-allstar':
      resumeFromAllStar(state, hooks);
      commitAndRender();
      break;

    case 'sim-playin':
      simPlayInStep(state, btn.dataset.mode || 'next', hooks);
      commitAndRender();
      break;

    case 'sim-playoff':
      simPlayoffStep(state, btn.dataset.mode || 'game', hooks);
      commitAndRender();
      break;

    case 'accept-fiba':
      acceptFiba(state, hooks);
      commitAndRender();
      break;

    case 'decline-fiba':
      declineFiba(state, hooks);
      commitAndRender();
      break;

    case 'sim-fiba':
      simFibaGame(state, btn.dataset.rest === 'true', hooks);
      commitAndRender();
      break;

    case 'set-scout-round':
      ui.scoutRound = btn.dataset.round || 'r1';
      renderAll();
      break;

    case 'set-scout-pos':
      ui.scoutPos = btn.dataset.pos || 'ALL';
      renderAll();
      break;

    case 'select-scout-prospect': {
      const pid = btn.dataset.prospectId || '';
      ui.scoutSelectedId = ui.scoutSelectedId === pid ? '' : pid;
      renderAll();
      break;
    }

    case 'scout-prospect': {
      const res = scoutProspect(state, btn.dataset.prospectId, hooks);
      if (!res.ok) toast(res.message);
      else commitAndRender();
      break;
    }

    case 'set-draft-tab':
      ui.draftTab = btn.dataset.tab === 'board' ? 'board' : 'avail';
      renderAll();
      break;

    case 'set-draft-pos':
      ui.draftPos = btn.dataset.pos || 'ALL';
      renderAll();
      break;

    case 'set-draft-sort':
      ui.draftSort = btn.dataset.sort || 'mock';
      renderAll();
      break;

    case 'set-draft-board-round':
      ui.draftBoardRound = Number(btn.dataset.round) === 2 ? 2 : 1;
      renderAll();
      break;

    case 'toggle-draft-trade':
      ui.draftShowTrade = !ui.draftShowTrade;
      renderAll();
      break;

    case 'draft-sim-to-me':
      simDraftToNextUserPick(state, hooks);
      ui.draftShowTrade = false;
      commitAndRender();
      break;

    case 'draft-sim-one':
      simSingleDraftPick(state, hooks);
      commitAndRender();
      break;

    case 'draft-sim-all':
      simRemainingDraftPicks(state, hooks);
      ui.draftShowTrade = false;
      commitAndRender();
      break;

    case 'draft-pick-prospect': {
      const res = userDraftProspect(state, btn.dataset.prospectId, hooks);
      if (!res.ok) toast(res.message);
      else {
        ui.draftShowTrade = false;
        commitAndRender();
      }
      break;
    }

    case 'draft-auto-pick': {
      const res = userAutoPickCurrentSlot(state, hooks);
      if (!res.ok) toast(res.message);
      else {
        ui.draftShowTrade = false;
        commitAndRender();
      }
      break;
    }

    case 'draft-accept-trade': {
      const res = executeDraftPickTrade(state, btn.dataset.offerId, hooks);
      if (!res.ok) toast(res.message);
      else {
        ui.draftShowTrade = false;
        commitAndRender();
      }
      break;
    }

    case 'finish-draft-to-fa':
      if (finalizeDraftAndOpenFreeAgency(state, hooks)) {
        ui.draftShowTrade = false;
        ui.draftTab = 'avail';
        commitAndRender();
      }
      break;

    case 'proceed-draft':
      proceedToDraftAndFA(state, hooks);
      ui.draftTab = 'avail';
      ui.draftPos = 'ALL';
      ui.draftSort = 'mock';
      ui.draftShowTrade = false;
      commitAndRender();
      break;

    case 'accept-offer': {
      const termMode = btn.dataset.termMode || ui.faTermMode || 'max';
      if (acceptContractOffer(state, Number(btn.dataset.idx), hooks, termMode)) {
        ui.standingsConf = getMyTeam(state).conf;
        clearTradeSelection();
        commitAndRender();
      }
      break;
    }

    case 'finalize-offseason-recap':
      if (proceedToOffseasonRecap(state, hooks)) {
        ui.txSub = 'top10';
        commitAndRender();
      }
      break;

    case 'start-next-season':
      if (startNextSeason(state, hooks)) {
        ui.allStarTab = null;
        ui.duoPartnerId = '';
        ui.faTermMode = 'max';
        ui.faTargetId = '';
        ui.faOfferPreset = 'market';
        ui.faOfferYears = 0;
        ui.scoutRound = 'r1';
        ui.scoutPos = 'ALL';
        ui.scoutSelectedId = '';
        ui.draftTab = 'avail';
        ui.draftPos = 'ALL';
        ui.draftSort = 'mock';
        ui.draftBoardRound = 1;
        ui.draftShowTrade = false;
        clearTradeSelection();
        saveState(state);
        setTab('career');
      }
      break;

    case 'buy-attr': {
      const key = btn.dataset.attr;
      const cap = getPlayerAttrCap(state, key);
      const cost = getAttrCost(state, key);
      if (state.player.attrs[key] >= cap || state.tp < cost.tp || state.cash < cost.cash) return;
      const before = BADGES.map((b) => getBadgeTier(b, state.player.attrs));
      state.tp -= cost.tp;
      state.cash -= cost.cash;
      state.player.attrs[key]++;
      const after = BADGES.map((b) => getBadgeTier(b, state.player.attrs));
      after.forEach((tier, i) => {
        if (tier > before[i]) {
          toast(`Badge Upgraded: ${BADGES[i].name} → ${TIER_NAMES[tier]}`);
        }
      });
      commitAndRender();
      break;
    }

    case 'resolve-dilemma': {
      if (!state.pendingDilemma) return;
      const d = resolveDilemmaByRef(state.pendingDilemma);
      if (d) {
        (btn.dataset.choice === 'a' ? d.a : d.b).run(state, toast);
      }
      state.pendingDilemma = null;
      commitAndRender();
      break;
    }

    case 'jump-duo':
      navigateToRoute('player-duo');
      break;

    case 'run-duo-workout': {
      const mt = getMyTeam(state);
      const selEl = document.getElementById('duo-partner-select');
      const partnerId = (selEl && selEl.value) || ui.duoPartnerId || (mt.roster[0] && mt.roster[0].id);
      ui.duoPartnerId = partnerId;
      const res = runDuoWorkout(state, partnerId, addNews, toast);
      toast(res.message);
      if (res.ok) commitAndRender();
      break;
    }

    case 'toggle-trade-asset': {
      const side = btn.dataset.side;
      const id = btn.dataset.id;
      const map = {
        myPlayer: 'myPlayerIds',
        myPick: 'myPickIds',
        targetPlayer: 'targetPlayerIds',
        targetPick: 'targetPickIds'
      };
      const arrKey = map[side];
      if (!arrKey) return;
      const list = ui.tradeDraft[arrKey];
      const idx = list.indexOf(id);
      if (idx >= 0) {
        list.splice(idx, 1);
      } else if (list.length < 3) {
        list.push(id);
      } else {
        toast('Max 3 assets per category in one trade.');
      }
      renderAll();
      break;
    }

    case 'clear-trade':
      clearTradeSelection();
      renderAll();
      break;

    case 'propose-trade': {
      const res = executeTrade(state, ui.tradeDraft, addNews);
      toast(res.message);
      if (res.ok) {
        clearTradeSelection();
        commitAndRender();
      }
      break;
    }

    case 'buy-staff': {
      if (!hasFullControl(state)) return;
      const key = btn.dataset.staff;
      if ((state.staff[key] || 1) >= MAX_STAFF_LEVEL) return;
      const cost = getStaffCost(state, key);
      if (state.cash < cost) return;
      state.cash -= cost;
      state.staff[key]++;
      toast('Front Office staff upgraded!');
      commitAndRender();
      break;
    }

    case 'select-arena-zone':
      if (btn.dataset.zone) {
        ui.arenaZoneId = btn.dataset.zone;
        renderAll();
      }
      break;

    case 'set-arena-context':
      if (btn.dataset.ctx) {
        ui.arenaContext = btn.dataset.ctx;
        renderAll();
      }
      break;

    case 'arena-step-price': {
      const zoneId = btn.dataset.zone;
      const delta = Number(btn.dataset.delta) || 0;
      const cur = (state.arena && state.arena.prices && state.arena.prices[zoneId]) || 0;
      const res = setArenaZonePrice(state, zoneId, cur + delta);
      if (res.ok) commitAndRender();
      else toast(res.message);
      break;
    }

    case 'arena-preset': {
      const res = applyArenaPricingPreset(state, btn.dataset.preset || 'pack', ui.arenaContext || 'live');
      toast(res.message);
      if (res.ok) commitAndRender();
      break;
    }

    case 'buy-arena-rights': {
      const res = acquireArenaTicketingRights(state, addNews);
      toast(res.message);
      if (res.ok) commitAndRender();
      break;
    }

    case 'unlock-brand': {
      if (state.brand.unlocked || getPlayerOVR(state) < 80 || state.fans < 150000 || state.cash < 250000) return;
      const inp = document.getElementById('brand-launch-name');
      if (inp && inp.value.trim()) state.brand.name = inp.value.trim().toUpperCase();
      state.cash -= 250000;
      state.brand.unlocked = true;
      state.brand.dropsThisSeason = 0;
      state.brand.dropCooldown = 0;
      addNews(`${state.player.name} launched independent fashion label ${state.brand.name}.`);
      toast(`${state.brand.name} is now LIVE!`);
      commitAndRender();
      break;
    }

    case 'launch-drop': {
      if (!state.brand.unlocked || state.brand.activeDrop) return;
      if ((state.brand.dropsThisSeason || 0) >= MAX_DROPS_PER_SEASON) {
        toast(`Seasonal limit reached (${MAX_DROPS_PER_SEASON} collections per NBA season).`);
        return;
      }
      if ((state.brand.dropCooldown || 0) > 0) {
        toast(`Studio cooldown active — wait ${state.brand.dropCooldown} more game(s).`);
        return;
      }
      const d = BRAND_DROPS.find((x) => x.id === btn.dataset.dropId);
      if (!d || state.cash < d.launchCost || state.fans < d.reqFans) return;
      state.cash -= d.launchCost;
      state.brand.dropsThisSeason = (state.brand.dropsThisSeason || 0) + 1;
      state.brand.activeDrop = { ...d, sold: 0, gamesLeft: d.windowGames || 18 };
      toast(`Collection Launched: ${d.name} (${d.windowGames || 18}G retail window)`);
      commitAndRender();
      break;
    }

    case 'buy-brand-upgrade': {
      const key = btn.dataset.key;
      if ((state.brand[key] || 0) >= MAX_BRAND_LEVEL) return;
      const cost = getBrandUpgradeCost(state, key);
      if (!state.brand.unlocked || state.cash < cost) return;
      state.cash -= cost;
      state.brand[key]++;
      commitAndRender();
      break;
    }

    case 'accept-sponsor': {
      const res = acceptSponsorOffer(state, btn.dataset.offerId, hooks);
      toast(res.message);
      if (res.ok) commitAndRender();
      break;
    }

    case 'decline-sponsor': {
      if (declineSponsorOffer(state, btn.dataset.offerId)) {
        toast('Passed on endorsement offer.');
        commitAndRender();
      }
      break;
    }

    case 'open-chemistry':
      openChemistryModal(state);
      break;

    case 'open-badge':
      openBadgeDetailModal(state, btn.dataset.badgeId);
      break;

    case 'open-box':
      openBoxScoreModal(state, btn.dataset.boxId, btn.dataset.side || null);
      break;

    case 'inspect-team':
      openTeamInspectorModal(state, btn.dataset.teamId);
      break;

    case 'open-export':
      saveState(state);
      openExportModal(state);
      break;

    case 'copy-export': {
      const el = document.getElementById('exp-area');
      if (!el) return;
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(el.value).then(() => toast('JSON backup copied!')).catch(() => {
          el.select();
          document.execCommand('copy');
          toast('JSON backup copied!');
        });
      } else {
        el.select();
        document.execCommand('copy');
        toast('JSON backup copied!');
      }
      break;
    }

    case 'download-export': {
      const blob = new Blob([exportStateJson(state)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `legacy99_v4_S${state.seasonNum}.json`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      toast('Downloaded JSON backup!');
      break;
    }

    case 'open-import':
      openImportModal();
      break;

    case 'do-import': {
      try {
        const area = document.getElementById('imp-area');
        const imported = parseImportedSave(area ? area.value : '');
        state = imported;
        const mt = getMyTeam(state);
        ui.standingsConf = mt.conf;
        ui.nestedRoute = null;
        closeNavDrawer();
        clearTradeSelection();
        saveState(state);
        closeModal();
        setTab('career');
        toast('Save imported successfully!');
      } catch {
        toast('Invalid save JSON or code.');
      }
      break;
    }

    case 'confirm-new-career':
      openNewCareerModal();
      break;

    case 'reset-career':
      clearSave();
      state = null;
      ui.nestedRoute = null;
      ui.heirDraft = null;
      closeNavDrawer();
      closeModal();
      creator.open();
      break;

    // ================================================================
    // v6.0: RETIREMENT CEREMONY, COACH MODE, HEIR CREATOR & RECORDS
    // ================================================================

    case 'dismiss-retire-reminder':
      state.retirementReminderDismissed = true;
      commitAndRender();
      break;

    case 'set-records-cat':
      ui.recordsCat = btn.dataset.cat || 'pts';
      renderAll();
      break;

    case 'set-coach-sub':
      ui.coachSub = btn.dataset.sub || 'lineup';
      renderAll();
      break;

    case 'retire-to-coach': {
      const res = retireToCoachMode(state, hooks);
      if (!res.ok) {
        toast(res.message);
      } else {
        ui.nestedRoute = null;
        ui.coachSub = 'lineup';
        ui.coachDevTargetId = '';
        saveState(state);
        setTab('career', { collapseDock: true });
      }
      break;
    }

    case 'set-coach-scheme': {
      const res = setCoachScheme(state, btn.dataset.scheme, hooks);
      if (res.ok) commitAndRender();
      else toast(res.message);
      break;
    }

    case 'toggle-coach-starter': {
      const res = toggleCoachStarter(state, btn.dataset.playerId, hooks);
      if (res.ok) commitAndRender();
      else toast(res.message);
      break;
    }

    case 'auto-coach-lineup': {
      const res = autoBestCoachLineup(state, hooks);
      if (res.ok) commitAndRender();
      break;
    }

    case 'run-coach-dev': {
      const res = runCoachTeamDev(state, btn.dataset.playerId, hooks);
      if (res.ok) commitAndRender();
      else toast(res.message);
      break;
    }

    case 'accept-coach-offer': {
      if (acceptCoachingOffer(state, Number(btn.dataset.idx), hooks)) {
        const mt = getMyTeam(state);
        if (mt) ui.standingsConf = mt.conf;
        commitAndRender();
      }
      break;
    }

    case 'open-heir-creator': {
      ui.heirDraft = initHeirDraft(state);
      navigateToRoute('sys-heir-creator');
      break;
    }

    case 'heir-set-pos': {
      const pos = btn.dataset.pos;
      if (!ui.heirDraft || !POSITIONS.includes(pos)) break;
      ui.heirDraft.pos = pos;
      ui.heirDraft.archetype = getDefaultArchetype(pos).name;
      ui.heirDraft.pointsLeft = ui.heirDraft.totalPts;
      ui.heirDraft.bonus = { shooting: 0, finishing: 0, playmaking: 0, perimDef: 0, intDef: 0, athleticism: 0 };
      renderAll();
      break;
    }

    case 'heir-set-arch': {
      const arch = btn.dataset.arch;
      if (!ui.heirDraft) break;
      const valid = getArchetypesForPosition(ui.heirDraft.pos).some((a) => a.name === arch);
      if (!valid) break;
      ui.heirDraft.archetype = arch;
      ui.heirDraft.pointsLeft = ui.heirDraft.totalPts;
      ui.heirDraft.bonus = { shooting: 0, finishing: 0, playmaking: 0, perimDef: 0, intDef: 0, athleticism: 0 };
      renderAll();
      break;
    }

    case 'heir-set-badge': {
      if (!ui.heirDraft || !btn.dataset.badgeId) break;
      ui.heirDraft.inheritedBadgeId = btn.dataset.badgeId;
      renderAll();
      break;
    }

    case 'heir-adj-attr': {
      if (!ui.heirDraft) break;
      const key = btn.dataset.attr;
      const delta = Number(btn.dataset.delta) || 0;
      if (delta > 0 && ui.heirDraft.pointsLeft <= 0) break;
      if (delta < 0 && (ui.heirDraft.bonus[key] || 0) <= 0) break;
      const spec = getArchetypeSpec(ui.heirDraft.pos, ui.heirDraft.archetype);
      const curr = (spec.attrs[key] || 65) + (ui.heirDraft.bonus[key] || 0);
      if (delta > 0 && curr >= 82) break;
      ui.heirDraft.bonus[key] = (ui.heirDraft.bonus[key] || 0) + delta;
      ui.heirDraft.pointsLeft -= delta;
      renderAll();
      break;
    }

    case 'launch-heir': {
      if (!ui.heirDraft) ui.heirDraft = initHeirDraft(state);
      const d = ui.heirDraft;
      const attrs = getHeirDraftAttrs(d);
      const res = retireToNextGeneration(state, {
        firstName: d.firstName,
        surname: d.surname,
        jersey: d.jersey,
        pos: d.pos,
        nat: d.nat,
        archetype: d.archetype,
        teamId: d.teamChoice,
        inheritedBadgeId: d.inheritedBadgeId,
        attrs
      }, hooks);
      if (!res.ok) {
        toast(res.message);
      } else {
        const mt = getMyTeam(state);
        ui.standingsConf = mt ? mt.conf : 'West';
        ui.heirDraft = null;
        ui.nestedRoute = null;
        ui.careerSub = 'train';
        ui.duoPartnerId = '';
        clearTradeSelection();
        saveState(state);
        setTab('career', { collapseDock: true });
      }
      break;
    }
  }
}

function updateArenaLiveReadouts(zoneId) {
  if (!state) return;
  const m = evaluateArenaMetrics(state, { contextMode: ui.arenaContext || 'live' });
  const z = m.zones.find((x) => x.id === zoneId);
  if (!z) return;

  const priceEl = document.getElementById('arena-selected-price');
  if (priceEl) priceEl.textContent = `$${z.price.toLocaleString('en-US')}`;

  const pinEl = document.getElementById(`arena-pin-${zoneId}`);
  if (pinEl) {
    pinEl.classList.remove('status-green', 'status-amber', 'status-red');
    pinEl.classList.add(`status-${z.deal.statusKey}`);
    const dot = pinEl.querySelector('.pin-dot');
    const txt = pinEl.querySelector('.pin-price');
    if (dot) dot.style.background = z.deal.statusColor;
    if (txt) txt.textContent = `$${z.price.toLocaleString('en-US')}`;
  }

  const dealEl = document.getElementById('arena-deal-badge');
  if (dealEl) {
    dealEl.textContent = z.deal.badgeText;
    dealEl.style.setProperty('--deal-hex', z.deal.scoreColor);
  }
  const fillEl = document.getElementById('arena-zone-fill');
  if (fillEl) {
    fillEl.textContent = `${z.fillPct}%`;
    fillEl.style.color = z.deal.statusColor;
  }
  const revEl = document.getElementById('arena-zone-rev');
  if (revEl) revEl.textContent = `$${fmt(z.revenue)}`;
  const soldEl = document.getElementById('arena-zone-sold');
  if (soldEl) soldEl.textContent = z.sold.toLocaleString('en-US');

  const attEl = document.getElementById('arena-total-att');
  if (attEl) {
    attEl.textContent = `${m.attendancePct.toFixed(0)}%`;
    attEl.style.color = m.atmosphereColor;
  }
  const totRevEl = document.getElementById('arena-total-rev');
  if (totRevEl) totRevEl.textContent = `$${fmt(m.grossRevenue)}`;
  const boostEl = document.getElementById('arena-home-boost');
  if (boostEl) {
    boostEl.textContent = m.homeOvrBoost > 0 ? `+${m.homeOvrBoost.toFixed(1)}` : '0.0';
    boostEl.style.color = m.homeOvrBoost >= 1.5 ? 'var(--lime)' : (m.homeOvrBoost <= 0 ? 'var(--red)' : 'var(--sky)');
  }
}

function bindEvents() {
  const appEl = document.getElementById('app');
  const mainView = document.getElementById('main-view');

  if (mainView) {
    // Retract Quick Dock Pill back into the 48px Hamburger Orb on scroll (> 8px)
    mainView.addEventListener('scroll', () => {
      if (!ui.dockExpanded) return;
      if (performance.now() < dockExpandGuardUntil) {
        dockLastScrollTop = mainView.scrollTop;
        return;
      }
      if (Math.abs(mainView.scrollTop - dockLastScrollTop) > 8) {
        collapseQuickDock(true);
      }
    }, { passive: true });

    // Retract Quick Dock Pill immediately on any tap/click on a button, card, toggle, slider, or row inside .main
    mainView.addEventListener('click', (e) => {
      if (!ui.dockExpanded || performance.now() < dockExpandGuardUntil) return;
      if (e.target && e.target.closest('button, a, input, select, [data-action], .card, .row-item, .table-row, .arena-zone, .arena-pin')) {
        collapseQuickDock(true);
      }
    }, { capture: true });

    mainView.addEventListener('input', () => {
      if (ui.dockExpanded) collapseQuickDock(true);
    }, { capture: true });
  }

  appEl.addEventListener('click', (e) => {
    const drawerBg = document.getElementById('drawer-bg');
    if (drawerBg && e.target === drawerBg) {
      closeNavDrawer();
      return;
    }
    const btn = e.target.closest('[data-action]');
    if (btn) handleAction(btn);
  });

  appEl.addEventListener('input', (e) => {
    if (!state) return;
    if (e.target.dataset && e.target.dataset.action === 'arena-slide-price') {
      const zoneId = e.target.dataset.zone;
      const res = setArenaZonePrice(state, zoneId, Number(e.target.value));
      if (res.ok) updateArenaLiveReadouts(zoneId);
    } else if (e.target.dataset && e.target.dataset.heirInput && ui.heirDraft) {
      const field = e.target.dataset.heirInput;
      ui.heirDraft[field] = e.target.value;
      const launchBtn = document.getElementById('btn-launch-heir');
      if (launchBtn && (field === 'firstName' || field === 'surname')) {
        const fn = (ui.heirDraft.firstName || 'Heir').trim() || 'Heir';
        const sn = (ui.heirDraft.surname || '').trim();
        launchBtn.lastChild && (launchBtn.textContent = `Enter ${state.seasonYear + 1} NBA Draft as ${fn} ${sn}`.trim());
      }
    }
  });

  appEl.addEventListener('change', (e) => {
    const action = e.target.dataset.action;
    if (action === 'set-trade-partner') {
      ui.tradeDraft.targetTeamId = e.target.value;
      ui.tradeDraft.targetPlayerIds = [];
      ui.tradeDraft.targetPickIds = [];
      renderAll();
    } else if (action === 'set-duo-partner') {
      ui.duoPartnerId = e.target.value;
      renderAll();
    } else if (action === 'set-coach-dev-target') {
      ui.coachDevTargetId = e.target.value;
      renderAll();
    } else if (e.target.dataset && e.target.dataset.heirInput && ui.heirDraft) {
      ui.heirDraft[e.target.dataset.heirInput] = e.target.value;
      renderAll();
    } else if (action === 'arena-slide-price' && state) {
      const zoneId = e.target.dataset.zone;
      const res = setArenaZonePrice(state, zoneId, Number(e.target.value));
      if (res.ok) commitAndRender();
    }
  });

  const modalBg = document.getElementById('modal-bg');
  modalBg.addEventListener('click', (e) => {
    if (e.target === modalBg) {
      closeModal();
      return;
    }
    const btn = e.target.closest('[data-action]');
    if (btn) handleAction(btn);
  });

  modalBg.addEventListener('change', (e) => {
    if (e.target.id === 'imp-file' && e.target.files && e.target.files[0]) {
      const reader = new FileReader();
      reader.onload = () => {
        const area = document.getElementById('imp-area');
        if (area) area.value = String(reader.result || '');
      };
      reader.readAsText(e.target.files[0]);
    }
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      if (ui.drawerOpen) closeNavDrawer();
      closeModal();
    } else if ((e.key === 'Enter' || e.key === ' ') && e.target && e.target.dataset && e.target.dataset.action === 'select-arena-zone') {
      e.preventDefault();
      handleAction(e.target);
    }
  });
}

function registerServiceWorker() {
  if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('./sw.js').catch(() => {});
    });
  }
}

function init() {
  bindEvents();
  registerServiceWorker();

  const saved = loadState();
  if (!saved) {
    creator.open();
  } else {
    state = saved;
    const mt = getMyTeam(state);
    if (mt) ui.standingsConf = mt.conf;
    processOffline();
    renderAll();
  }
}

init();
