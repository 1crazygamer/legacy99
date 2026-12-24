import {
  ATTR_META,
  BADGES,
  TIER_NAMES,
  BRAND_DROPS,
  DILEMMAS,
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
  simAllStarGame,
  resumeFromAllStar,
  simPlayInStep,
  simPlayoffStep,
  acceptFiba,
  declineFiba,
  simFibaGame,
  proceedToDraftAndFA,
  acceptContractOffer,
  startNextSeason
} from './engine/seasonFlow.js';
import {
  executeTrade,
  getDuoWorkoutCost,
  runDuoWorkout
} from './engine/tradeEngine.js';
import { createPlayerCreator } from './ui/creator.js';
import { renderCareerView } from './ui/careerView.js';
import { renderLeagueView } from './ui/leagueView.js';
import { renderBrandView, renderDealsView, renderLegacyView } from './ui/brandDealsView.js';
import {
  closeModal,
  openBadgeDetailModal,
  openBoxScoreModal,
  openTeamInspectorModal,
  openExportModal,
  openImportModal,
  openNewCareerModal,
  openOfflineEarningsModal
} from './ui/modals.js';
import { getTeamTheme } from './ui/icons.js';

let state = null;

const ui = {
  tab: 'career',
  careerSub: 'train',
  leagueSub: 'standings',
  standingsConf: 'West',
  allStarTab: null,
  duoPartnerId: '',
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

function updateHUD() {
  if (!state) return;
  const ovr = getPlayerOVR(state);
  const mt = getMyTeam(state);
  const c = getCountry(state.player.nat);
  const { role } = getPlayerRoleAndMinutes(state);
  const isFibaActive = state.phase === 'offseason' && state.offseason && state.offseason.step === 'fiba_play';

  applyTeamAmbientTheme(mt.id, isFibaActive);

  document.getElementById('hud-ovr').textContent = ovr;
  document.getElementById('hud-name').textContent = `${state.player.name} #${state.player.jersey} ${c.flag}`;
  document.getElementById('hud-sub').textContent = `${state.seasonYear - 1}-${String(state.seasonYear).slice(2)} • ${mt.id} (${mt.w}-${mt.l}) • ${state.player.pos} • Age ${state.player.age}`;
  document.getElementById('hud-role').textContent = role;
  document.getElementById('hud-cash').textContent = '$' + fmt(state.cash);
  document.getElementById('hud-fans').textContent = fmt(state.fans);
  document.getElementById('hud-tp').textContent = fmt(state.tp) + ' TP';

  const canUpgrade = ATTR_META.some((m) => {
    const cost = getAttrCost(state, m.k);
    return !cost.capped && state.tp >= cost.tp && state.cash >= cost.cash;
  });
  const canDuo = (state.duoWorkoutCooldown || 0) === 0 && mt.roster.some((p) => state.cash >= getDuoWorkoutCost(p));
  const hasSponsorOffer = (state.sponsorOffers || []).length > 0;
  const canUnlockBrand = !state.brand.unlocked && ovr >= 80 && state.fans >= 150000 && state.cash >= 250000;
  const canDrop =
    state.brand.unlocked &&
    !state.brand.activeDrop &&
    (state.brand.dropCooldown || 0) <= 0 &&
    (state.brand.dropsThisSeason || 0) < MAX_DROPS_PER_SEASON &&
    BRAND_DROPS.some((d) => state.cash >= d.launchCost && state.fans >= d.reqFans);

  document.getElementById('dot-career').classList.toggle(
    'show',
    !!state.pendingDilemma || canUpgrade || state.phase === 'allstar' || state.phase === 'playin' || state.phase === 'offseason'
  );
  document.getElementById('dot-league').classList.toggle('show', canDuo);
  document.getElementById('dot-deals').classList.toggle('show', hasSponsorOffer);
  document.getElementById('dot-brand').classList.toggle('show', canUnlockBrand || canDrop);
}

function renderAll() {
  if (!state) return;
  updateHUD();
  const view = document.getElementById('main-view');
  if (ui.tab === 'career') view.innerHTML = renderCareerView(state, ui);
  else if (ui.tab === 'league') view.innerHTML = renderLeagueView(state, ui);
  else if (ui.tab === 'brand') view.innerHTML = renderBrandView(state);
  else if (ui.tab === 'deals') view.innerHTML = renderDealsView(state);
  else view.innerHTML = renderLegacyView(state);
}

function setTab(tab) {
  ui.tab = tab;
  document.querySelectorAll('.nav-btn').forEach((btn) => btn.classList.remove('active'));
  const navBtn = document.getElementById('nav-' + tab);
  if (navBtn) navBtn.classList.add('active');
  renderAll();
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
  ui.duoPartnerId = '';
  clearTradeSelection();
  saveState(state);
  setTab('career');
  const c = getCountry(cfg.nat);
  toast(`Drafted by ${mt.city} ${mt.name}! Representing ${c.flag} ${c.name}.`);
});

// ================================================================
// DELEGATED ACTION HANDLER
// ================================================================

function handleAction(btn) {
  const action = btn.dataset.action;
  if (!action) return;

  if (action === 'close-modal') {
    closeModal();
    renderAll();
    return;
  }
  if (!state) return;

  switch (action) {
    case 'set-tab':
      setTab(btn.dataset.tab);
      break;

    case 'set-career-sub':
      ui.careerSub = btn.dataset.sub;
      renderAll();
      break;

    case 'set-league-sub':
      ui.leagueSub = btn.dataset.sub;
      renderAll();
      break;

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

    case 'proceed-draft':
      proceedToDraftAndFA(state);
      commitAndRender();
      break;

    case 'accept-offer':
      if (acceptContractOffer(state, Number(btn.dataset.idx), hooks)) {
        ui.standingsConf = getMyTeam(state).conf;
        clearTradeSelection();
        commitAndRender();
      }
      break;

    case 'start-next-season':
      if (startNextSeason(state, hooks)) {
        ui.allStarTab = null;
        ui.duoPartnerId = '';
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
      const d = DILEMMAS[state.pendingDilemma.idx];
      (btn.dataset.choice === 'a' ? d.a : d.b).run(state, toast);
      state.pendingDilemma = null;
      commitAndRender();
      break;
    }

    case 'jump-duo':
      ui.leagueSub = 'frontoffice';
      setTab('league');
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
        clearTradeSelection();
        saveState(state);
        closeModal();
        renderAll();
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
      closeModal();
      creator.open();
      break;
  }
}

function bindEvents() {
  document.getElementById('app').addEventListener('click', (e) => {
    const btn = e.target.closest('[data-action]');
    if (btn) handleAction(btn);
  });

  document.getElementById('app').addEventListener('change', (e) => {
    const action = e.target.dataset.action;
    if (action === 'set-trade-partner') {
      ui.tradeDraft.targetTeamId = e.target.value;
      ui.tradeDraft.targetPlayerIds = [];
      ui.tradeDraft.targetPickIds = [];
      renderAll();
    } else if (action === 'set-duo-partner') {
      ui.duoPartnerId = e.target.value;
      renderAll();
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
