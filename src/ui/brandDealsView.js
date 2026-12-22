import { SPONSORS, BRAND_DROPS, getAllBadgeEffects, fmt, escapeHtml } from '../data/badges.js';
import { getCountry } from '../data/fiba.js';
import {
  getPlayerOVR,
  getMyTeam,
  getBrandPriceMult,
  getFlagshipPerGame,
  getBrandValuation,
  getBrandUpgradeCost
} from '../engine/simEngine.js';

export function renderBrandView(state) {
  const b = state.brand;
  const ovr = getPlayerOVR(state);

  if (!b.unlocked) {
    const okOvr = ovr >= 80;
    const okFans = state.fans >= 150000;
    const okCash = state.cash >= 250000;
    return `
      <div class="lock-card">
        <div class="lock-icon">🧥</div>
        <div class="lock-title">Independent Fashion Label Locked</div>
        <div class="lock-sub">Establish yourself in the NBA first. Once you have the clout and startup capital, launch your own clothing house.</div>
        <div class="req-list">
          <div class="req-item"><span>Player Rating ≥ 80 OVR</span><span class="pill ${okOvr ? 'green' : 'gold'}">${ovr} / 80</span></div>
          <div class="req-item"><span>Fanbase ≥ 150K Fans</span><span class="pill ${okFans ? 'green' : 'gold'}">${fmt(state.fans)} / 150K</span></div>
          <div class="req-item"><span>Startup Capital: $250K</span><span class="pill ${okCash ? 'green' : 'gold'}">$${fmt(state.cash)} / $250K</span></div>
        </div>
        <label class="field-lbl" for="brand-launch-name" style="text-align:left">Label Name</label>
        <input class="text-input" id="brand-launch-name" value="${escapeHtml(b.name)}" maxlength="22" style="margin-bottom:10px" />
        <button type="button" class="full-btn" data-action="unlock-brand" ${okOvr && okFans && okCash ? '' : 'disabled'}>Launch Fashion Label ($250K)</button>
      </div>`;
  }

  const priceMult = getBrandPriceMult(state);
  const flagshipPay = getFlagshipPerGame(state);

  let dropSection = '';
  if (b.activeDrop) {
    const d = b.activeDrop;
    dropSection = `
      <div class="card" style="border-color:rgba(249,115,22,0.45)">
        <div class="card-header">
          <span class="pill accent">LIVE DROP</span>
          <span style="font-size:12px;color:var(--green);font-weight:750">$${fmt(d.price * priceMult)} / unit</span>
        </div>
        <div style="font-size:14px;font-weight:800;margin-bottom:4px">${escapeHtml(d.name)}</div>
        <div style="font-size:12px;color:var(--muted)">${d.sold} / ${d.units} units sold (advances per simulated game)</div>
        <div class="progress-track" style="height:8px"><div class="progress-fill green" style="width:${(d.sold / d.units) * 100}%"></div></div>
        <div style="font-size:11px;color:var(--muted)">Sellout bonus: +20% profit & +${fmt(d.hypeGain)} fans</div>
      </div>`;
  } else {
    dropSection = `
      <div class="card">
        <div class="card-header"><span class="card-title">Launch New Drop</span><span class="pill gold">${b.totalSoldOut} Sold Outs</span></div>
        <div class="item-list">
          ${BRAND_DROPS.map((d) => {
            const est = Math.floor(d.units * d.price * priceMult * 1.2);
            const locked = state.cash < d.launchCost || state.fans < d.reqFans;
            return `
              <div class="row-item alt">
                <div class="row-info">
                  <div class="row-title">${escapeHtml(d.name)}</div>
                  <div class="row-desc">Est. Rev: <b style="color:var(--green)">$${fmt(est)}</b> • Req: ${fmt(d.reqFans)} fans</div>
                </div>
                <button type="button" class="buy-btn gold-btn" data-action="launch-drop" data-drop-id="${d.id}" ${locked ? 'disabled' : ''}>$${fmt(d.launchCost)}</button>
              </div>`;
          }).join('')}
        </div>
      </div>`;
  }

  const ups = [
    { k: 'design', n: 'Creative Direction', d: `Boosts retail pricing (${priceMult.toFixed(1)}x mult)` },
    { k: 'supply', n: 'Atelier & Supply Chain', d: 'Faster drop sell-through per game' },
    { k: 'editorial', n: 'Editorial & Runway', d: 'Multiplies fanbase & cultural buzz' },
    { k: 'flagships', n: 'Flagship Stores (NY / Milan / Tokyo)', d: `Passive revenue: +$${fmt(flagshipPay)}/game + offline` }
  ];

  return `
    <div class="card">
      <div class="card-header" style="margin-bottom:4px">
        <span class="card-title">Fashion Empire</span>
        <span class="pill green">Val: $${fmt(getBrandValuation(state))}</span>
      </div>
      <div style="font-size:20px;font-weight:900;letter-spacing:0.05em">${escapeHtml(b.name)}</div>
      <div style="font-size:11.5px;color:var(--muted);margin-top:3px">Lifetime Revenue: <b style="color:var(--text)">$${fmt(b.totalRevenue)}</b> • Flagships: <b style="color:var(--gold)">${b.flagships}</b></div>
    </div>
    ${dropSection}
    <div class="card">
      <div class="card-header"><span class="card-title">Brand Infrastructure</span></div>
      <div class="item-list">
        ${ups.map((u) => {
          const cost = getBrandUpgradeCost(state, u.k);
          return `
            <div class="row-item alt">
              <div class="row-info">
                <div class="row-title">${u.n} <span class="row-lvl">Lv.${b[u.k]}</span></div>
                <div class="row-desc">${u.d}</div>
              </div>
              <button type="button" class="buy-btn" data-action="buy-brand-upgrade" data-key="${u.k}" ${state.cash < cost ? 'disabled' : ''}>$${fmt(cost)}</button>
            </div>`;
        }).join('')}
      </div>
    </div>`;
}

export function renderDealsView(state) {
  const ovr = getPlayerOVR(state);
  const c = state.player.contract;
  const mt = getMyTeam(state);
  const sponsorInc = SPONSORS.filter((x) => state.sponsors.includes(x.id)).reduce((a, x) => a + x.perGame, 0);

  return `
    <div class="card">
      <div class="card-header"><span class="card-title">Active NBA Contract</span><span class="pill gold">${c.yearsLeft} yr(s) left</span></div>
      <div style="font-size:16px;font-weight:850;color:var(--green)">$${fmt(c.annual)} / year</div>
      <div style="font-size:11.5px;color:var(--muted);margin-top:3px">${escapeHtml(c.role)} with ${escapeHtml(mt.city)} ${escapeHtml(mt.name)}</div>
    </div>
    <div class="card">
      <div class="card-header"><span class="card-title">Endorsements</span><span class="pill green">+$${fmt(sponsorInc)}/game</span></div>
      <div class="item-list">
        ${SPONSORS.map((sp) => {
          const owned = state.sponsors.includes(sp.id);
          const locked = ovr < sp.reqOvr || state.fans < sp.reqFans;
          return `
            <div class="row-item alt">
              <div class="row-info">
                <div class="row-title">${escapeHtml(sp.name)}</div>
                <div class="row-desc">${escapeHtml(sp.desc)}<br>+$${fmt(sp.perGame)}/G • Bonus $${fmt(sp.bonus)} • Req: <b>${sp.reqOvr} OVR</b>, <b>${fmt(sp.reqFans)} fans</b></div>
              </div>
              ${owned
                ? `<button type="button" class="buy-btn owned" disabled>SIGNED</button>`
                : `<button type="button" class="buy-btn gold-btn" data-action="sign-sponsor" data-sponsor-id="${sp.id}" ${locked ? 'disabled' : ''}>Sign</button>`}
            </div>`;
        }).join('')}
      </div>
    </div>`;
}

export function renderLegacyView(state) {
  const cs = state.player.careerStats;
  const g = Math.max(1, cs.gp);
  const nat = getCountry(state.player.nat);
  const bFx = getAllBadgeEffects(state.player.attrs);

  return `
    <div class="card">
      <div class="card-header">
        <span class="card-title">Trophy Case & Medals</span>
        <span class="pill gold">${cs.gp} NBA Games</span>
      </div>
      <div class="trophy-grid" style="margin-bottom:6px">
        <div class="trophy-box"><div class="trophy-val">${cs.rings}</div><div class="trophy-lbl">NBA RINGS</div></div>
        <div class="trophy-box"><div class="trophy-val">${cs.mvps}</div><div class="trophy-lbl">NBA MVPs</div></div>
        <div class="trophy-box"><div class="trophy-val">${cs.allNba}</div><div class="trophy-lbl">ALL-NBA</div></div>
        <div class="trophy-box"><div class="trophy-val">${cs.allStars}</div><div class="trophy-lbl">ALL-STAR</div></div>
      </div>
      <div class="trophy-grid" style="margin-bottom:6px">
        <div class="trophy-box"><div class="trophy-val">${cs.allStarMvps || 0}</div><div class="trophy-lbl">ASG MVPs</div></div>
        <div class="trophy-box"><div class="trophy-val">${cs.fibaGold}</div><div class="trophy-lbl">${nat.flag} GOLD</div></div>
        <div class="trophy-box"><div class="trophy-val">${cs.fibaMedals}</div><div class="trophy-lbl">FIBA MEDALS</div></div>
        <div class="trophy-box"><div class="trophy-val">${bFx.legendCount}</div><div class="trophy-lbl">LEGEND BDG</div></div>
      </div>
      <div style="font-size:11.5px;color:var(--muted);text-align:center;margin-top:8px">
        ROTY: <b style="color:var(--text)">${cs.roty}</b> • Finals MVPs: <b style="color:var(--text)">${cs.fmvps}</b> • FIBA MVPs: <b style="color:var(--text)">${cs.fibaMvp}</b>
      </div>
      <div style="font-size:12px;color:var(--muted);text-align:center;margin-top:6px">
        Career Averages: <b style="color:var(--text)">${(cs.pts / g).toFixed(1)} PPG • ${(cs.reb / g).toFixed(1)} RPG • ${(cs.ast / g).toFixed(1)} APG</b> (${fmt(cs.pts)} pts)
      </div>
    </div>

    <div class="card">
      <div class="card-header"><span class="card-title">Season History</span></div>
      ${state.history.length === 0
        ? `<div style="font-size:12px;color:var(--muted)">Complete your first NBA season to log history here.</div>`
        : state.history.map((h) => `
            <div class="hist-row">
              <span><b>${escapeHtml(h.year)}</b> ${escapeHtml(h.team)} (${escapeHtml(h.record)}) • ${h.ovr} OVR</span>
              <span style="color:var(--gold);text-align:right">${h.ppg}/${h.rpg}/${h.apg} • ${escapeHtml(h.result)}</span>
            </div>`).join('')}
    </div>

    <div class="card">
      <div class="card-header"><span class="card-title">Save Backup & New Career</span></div>
      <div class="btn-row" style="margin-bottom:8px">
        <button type="button" class="sec-btn" data-action="open-export">Export JSON</button>
        <button type="button" class="sec-btn" data-action="open-import">Import Save</button>
      </div>
      <button type="button" class="sec-btn danger" style="width:100%" data-action="confirm-new-career">Start New Career</button>
    </div>`;
}
