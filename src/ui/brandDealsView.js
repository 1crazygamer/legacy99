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
import { icon } from './icons.js';

export function renderBrandView(state) {
  const b = state.brand;
  const ovr = getPlayerOVR(state);

  if (!b.unlocked) {
    const okOvr = ovr >= 80;
    const okFans = state.fans >= 150000;
    const okCash = state.cash >= 250000;
    return `
      <div class="lock-card">
        <div class="lock-icon-wrap">${icon('brand', 22)}</div>
        <div class="lock-title">Independent Fashion Label Locked</div>
        <div class="lock-sub">Establish yourself in the NBA first. Once you build star clout and startup capital, launch your own luxury label.</div>
        <div class="req-list">
          <div class="req-item"><span>Player Rating ≥ 80 OVR</span><span class="pill sm ${okOvr ? 'green' : 'gold'}">${ovr} / 80</span></div>
          <div class="req-item"><span>Fanbase ≥ 150K Fans</span><span class="pill sm ${okFans ? 'green' : 'gold'}">${fmt(state.fans)} / 150K</span></div>
          <div class="req-item"><span>Startup Capital: $250K</span><span class="pill sm ${okCash ? 'green' : 'gold'}">$${fmt(state.cash)} / $250K</span></div>
        </div>
        <label class="field-lbl" for="brand-launch-name" style="text-align:left">Label Name</label>
        <input class="text-input" id="brand-launch-name" value="${escapeHtml(b.name)}" maxlength="22" style="margin-bottom:12px" />
        <button type="button" class="full-btn" data-action="unlock-brand" ${okOvr && okFans && okCash ? '' : 'disabled'}>Launch Fashion Label ($250K)</button>
      </div>`;
  }

  const priceMult = getBrandPriceMult(state);
  const flagshipPay = getFlagshipPerGame(state);

  let dropSection = '';
  if (b.activeDrop) {
    const d = b.activeDrop;
    dropSection = `
      <div class="card playin-card">
        <div class="card-header">
          <span class="pill sm accent">${icon('fire', 11)} LIVE DROP</span>
          <span style="font-family:var(--font-rounded);font-size:13px;color:var(--green);font-weight:800">$${fmt(d.price * priceMult)} / unit</span>
        </div>
        <div style="font-size:15.5px;font-weight:800;letter-spacing:-0.015em;margin-bottom:4px">${escapeHtml(d.name)}</div>
        <div style="font-size:12px;color:var(--muted)">${d.sold} / ${d.units} units sold (advances per simulated game)</div>
        <div class="progress-track" style="height:7px"><div class="progress-fill green" style="width:${(d.sold / d.units) * 100}%"></div></div>
        <div style="font-size:11.5px;color:var(--muted)">Sellout bonus: +20% profit & +${fmt(d.hypeGain)} fans</div>
      </div>`;
  } else {
    dropSection = `
      <div class="card">
        <div class="card-header"><span class="card-title">${icon('fire', 13)} Launch New Drop</span><span class="pill sm gold">${b.totalSoldOut} Sold Outs</span></div>
        <div class="item-list">
          ${BRAND_DROPS.map((d) => {
            const est = Math.floor(d.units * d.price * priceMult * 1.2);
            const locked = state.cash < d.launchCost || state.fans < d.reqFans;
            return `
              <div class="row-item">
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
    <div class="card hero-card">
      <div class="card-header" style="margin-bottom:6px">
        <span class="card-title">${icon('brand', 13)} Fashion Empire</span>
        <span class="pill sm green">Val $${fmt(getBrandValuation(state))}</span>
      </div>
      <div style="font-family:var(--font-rounded);font-size:23px;font-weight:900;letter-spacing:0.04em;text-transform:uppercase">${escapeHtml(b.name)}</div>
      <div class="fitness-grid-2" style="margin-top:12px;padding-top:10px;border-top:0.5px solid var(--hairline)">
        <div class="fitness-metric">
          <span class="fm-label">LIFETIME REVENUE</span>
          <span class="fm-val sm green">$${fmt(b.totalRevenue)}</span>
        </div>
        <div class="fitness-metric">
          <span class="fm-label">FLAGSHIP STORES</span>
          <span class="fm-val sm gold">${b.flagships}</span>
        </div>
      </div>
    </div>
    ${dropSection}
    <div class="card">
      <div class="card-header"><span class="card-title">Brand Infrastructure</span></div>
      <div class="item-list">
        ${ups.map((u) => {
          const cost = getBrandUpgradeCost(state, u.k);
          return `
            <div class="row-item">
              <div class="row-info">
                <div class="row-title">${u.n} <span class="ovr-chip">Lv.${b[u.k]}</span></div>
                <div class="row-desc">${u.d}</div>
              </div>
              <button type="button" class="buy-btn lime-btn" data-action="buy-brand-upgrade" data-key="${u.k}" ${state.cash < cost ? 'disabled' : ''}>$${fmt(cost)}</button>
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
    <div class="card hero-card">
      <div class="card-header">
        <span class="card-title">${icon('deals', 13)} Active NBA Contract</span>
        <span class="pill sm gold">${c.yearsLeft} yr(s) left</span>
      </div>
      <div style="font-family:var(--font-rounded);font-size:26px;font-weight:900;letter-spacing:-0.03em;color:var(--green)">$${fmt(c.annual)}<span style="font-size:13px;font-weight:700;color:var(--muted)"> / year</span></div>
      <div style="font-size:12.5px;color:var(--muted);margin-top:4px">${escapeHtml(c.role)} with <b style="color:#FFFFFF">${escapeHtml(mt.city)} ${escapeHtml(mt.name)}</b></div>
    </div>

    <div class="card">
      <div class="card-header">
        <span class="card-title">${icon('sparkles', 13)} Endorsements</span>
        <span class="pill sm green">+$${fmt(sponsorInc)}/G</span>
      </div>
      <div class="item-list">
        ${SPONSORS.map((sp) => {
          const owned = state.sponsors.includes(sp.id);
          const locked = ovr < sp.reqOvr || state.fans < sp.reqFans;
          return `
            <div class="row-item">
              <div class="row-info">
                <div class="row-title">${escapeHtml(sp.name)}</div>
                <div class="row-desc">${escapeHtml(sp.desc)}<br><span style="color:var(--green);font-weight:700">+$${fmt(sp.perGame)}/G</span> • Bonus $${fmt(sp.bonus)} • Req: <b>${sp.reqOvr} OVR</b>, <b>${fmt(sp.reqFans)} fans</b></div>
              </div>
              ${owned
                ? `<button type="button" class="buy-btn owned" disabled>SIGNED</button>`
                : `<button type="button" class="buy-btn gold-btn" data-action="sign-sponsor" data-sponsor-id="${sp.id}" ${locked ? 'disabled' : ''}>Sign</button>`}
            </div>`;
        }).join('')}
      </div>
    </div>`;
}

function renderResultPill(rawResult) {
  const clean = String(rawResult || '').replace(/[^\x20-\x7E]/g, '').trim();
  const isChamp = /champion/i.test(clean);
  const isPlayoffs = /playoff/i.test(clean) && !/missed/i.test(clean);
  const isPlayIn = /play-in/i.test(clean);

  if (isChamp) {
    return `<span class="pill sm gold">${icon('ring', 11)} Champion</span>`;
  }
  if (isPlayoffs) {
    return `<span class="pill sm green">Playoffs</span>`;
  }
  if (isPlayIn) {
    return `<span class="pill sm accent">Play-In</span>`;
  }
  return `<span class="pill sm">Lottery</span>`;
}

export function renderLegacyView(state) {
  const cs = state.player.careerStats;
  const g = Math.max(1, cs.gp);
  const nat = getCountry(state.player.nat);
  const bFx = getAllBadgeEffects(state.player.attrs);

  return `
    <div class="card hero-card">
      <div class="card-header">
        <span class="card-title">${icon('trophy', 13)} Trophy Case & Honors</span>
        <span class="pill sm gold">${cs.gp} NBA Games</span>
      </div>

      <!-- Borderless Open Apple Fitness 4-Column Metric Grids -->
      <div class="fitness-grid-4" style="margin-top:0;border-top:none;padding-top:2px">
        <div class="fitness-metric center">
          <span class="fm-label">RINGS</span>
          <span class="fm-val gold">${cs.rings}</span>
        </div>
        <div class="fitness-metric center">
          <span class="fm-label">FINALS MVP</span>
          <span class="fm-val amber">${cs.fmvps}</span>
        </div>
        <div class="fitness-metric center">
          <span class="fm-label">NBA MVP</span>
          <span class="fm-val lime">${cs.mvps}</span>
        </div>
        <div class="fitness-metric center">
          <span class="fm-label">ALL-NBA</span>
          <span class="fm-val sky">${cs.allNba}</span>
        </div>
      </div>

      <div class="fitness-grid-4">
        <div class="fitness-metric center">
          <span class="fm-label">ALL-STAR</span>
          <span class="fm-val">${cs.allStars}</span>
        </div>
        <div class="fitness-metric center">
          <span class="fm-label">ASG MVP</span>
          <span class="fm-val amber">${cs.allStarMvps || 0}</span>
        </div>
        <div class="fitness-metric center">
          <span class="fm-label">${nat.flag} GOLD</span>
          <span class="fm-val gold">${cs.fibaGold}</span>
        </div>
        <div class="fitness-metric center">
          <span class="fm-label">LEGEND BDG</span>
          <span class="fm-val purple">${bFx.legendCount}</span>
        </div>
      </div>

      <div style="margin-top:12px;padding-top:12px;border-top:0.5px solid var(--hairline);display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;font-size:12px;color:var(--muted)">
        <span>ROTY: <b style="color:#FFFFFF">${cs.roty}</b> • FIBA Medals: <b style="color:#FFFFFF">${cs.fibaMedals}</b> • FIBA MVP: <b style="color:#FFFFFF">${cs.fibaMvp}</b></span>
      </div>
      <div style="font-size:12.5px;color:var(--muted);margin-top:6px">
        Career Averages: <b style="color:var(--lime)">${(cs.pts / g).toFixed(1)} PPG</b> • <b style="color:#FFFFFF">${(cs.reb / g).toFixed(1)} RPG</b> • <b style="color:#FFFFFF">${(cs.ast / g).toFixed(1)} APG</b> <span style="color:var(--muted-2)">(${fmt(cs.pts)} pts)</span>
      </div>
    </div>

    <div class="card">
      <div class="card-header">
        <span class="card-title">${icon('medal', 13)} Season History</span>
        <span class="pill sm">${state.history.length} Season${state.history.length === 1 ? '' : 's'}</span>
      </div>
      ${state.history.length === 0
        ? `<div style="font-size:12.5px;color:var(--muted)">Complete your first NBA season to log your career timeline.</div>`
        : `<div class="hist-list">
            ${state.history.map((h) => `
              <div class="hist-item">
                <div class="hist-left">
                  <div class="hist-top">
                    <span class="hist-year">${escapeHtml(h.year)}</span>
                    <span class="pill sm">${escapeHtml(h.team)}</span>
                    <span class="hist-rec">${escapeHtml(h.record)}</span>
                  </div>
                  <div class="hist-bottom">
                    <span class="pill sm blue">OVR ${h.ovr}</span>
                    ${renderResultPill(h.result)}
                  </div>
                </div>
                <div class="hist-right">
                  <span class="hist-ppg">${h.ppg} <span style="font-size:10.5px;color:var(--muted);font-weight:700">PPG</span></span>
                  <span class="hist-splits">${h.rpg} REB • ${h.apg} AST</span>
                </div>
              </div>`).join('')}
          </div>`}
    </div>

    <div class="card">
      <div class="card-header"><span class="card-title">Save Backup & New Career</span></div>
      <div class="btn-row" style="margin-bottom:9px">
        <button type="button" class="sec-btn" data-action="open-export">${icon('download', 14)} Export JSON</button>
        <button type="button" class="sec-btn" data-action="open-import">${icon('upload', 14)} Import Save</button>
      </div>
      <button type="button" class="sec-btn danger" style="width:100%" data-action="confirm-new-career">${icon('refresh', 14)} Start New Career</button>
    </div>`;
}
