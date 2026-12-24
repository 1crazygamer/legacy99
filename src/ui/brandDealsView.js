import {
  BRAND_DROPS,
  MAX_ACTIVE_SPONSORS,
  MAX_DROPS_PER_SEASON,
  DROP_COOLDOWN_GAMES,
  MAX_BRAND_LEVEL,
  getAllBadgeEffects,
  fmt,
  escapeHtml
} from '../data/badges.js';
import { getCountry } from '../data/fiba.js';
import {
  getPlayerOVR,
  getMyTeam,
  getBrandPriceMult,
  getFlagshipPerGame,
  getBrandValuation,
  getBrandUpgradeCost,
  getActiveSponsorPayPerGame
} from '../engine/simEngine.js';
import { canRetire, isCoachMode } from '../engine/dynastyEngine.js';
import { icon } from './icons.js';
import { renderRivalriesCard } from './leagueView.js';
import { renderFamilyDynastyTreeCard } from './dynastyView.js';

export function renderBusinessView(state, ui) {
  const activeSub = (ui && ui.businessSub) || 'deals';
  const openOffers = (state.sponsorOffers || []).length;
  const header = `
    <div class="screen-header" id="screen-header">
      <span class="sh-kicker">BUSINESS <span class="sh-dot">•</span> <b>${activeSub === 'brand' ? 'FASHION LABEL' : 'ENDORSEMENTS'}</b></span>
      <span class="pill sm ${openOffers > 0 ? 'accent' : ''}">${openOffers > 0 ? `${openOffers} Open Offer${openOffers === 1 ? '' : 's'}` : 'Active'}</span>
    </div>`;
  const subBar = `
    <div class="subtabs">
      <button type="button" class="subtab-btn ${activeSub === 'brand' ? 'active' : ''}" id="sub-biz-brand" data-action="set-business-sub" data-sub="brand">Fashion Label</button>
      <button type="button" class="subtab-btn ${activeSub === 'deals' ? 'active' : ''}" id="sub-biz-deals" data-action="set-business-sub" data-sub="deals">Endorsements${openOffers > 0 ? ` (${openOffers})` : ''}</button>
    </div>`;
  return header + subBar + (activeSub === 'brand' ? renderBrandView(state) : renderDealsView(state));
}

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
  const dropsUsed = b.dropsThisSeason || 0;
  const dropsLeft = Math.max(0, MAX_DROPS_PER_SEASON - dropsUsed);
  const cooldown = Math.max(0, b.dropCooldown || 0);

  let dropSection = '';
  if (b.activeDrop) {
    const d = b.activeDrop;
    const winLeft = typeof d.gamesLeft === 'number' ? d.gamesLeft : (d.windowGames || 18);
    const pct = Math.min(100, (d.sold / Math.max(1, d.units)) * 100);
    dropSection = `
      <div class="card playin-card">
        <div class="card-header">
          <span class="pill sm accent">${icon('fire', 11)} LIVE COLLECTION</span>
          <span class="pill sm ${winLeft <= 4 ? 'red' : 'blue'}">${winLeft}G Window Left</span>
        </div>
        <div style="font-size:15.5px;font-weight:800;letter-spacing:-0.015em;margin-bottom:4px">${escapeHtml(d.name)}</div>
        <div style="font-size:12px;color:var(--muted);display:flex;justify-content:space-between;gap:8px">
          <span>${d.sold.toLocaleString()} / ${d.units.toLocaleString()} units sold (${Math.round(pct)}%)</span>
          <span style="color:var(--green);font-weight:750">$${fmt(d.price * priceMult)}/unit</span>
        </div>
        <div class="progress-track" style="height:7px"><div class="progress-fill green" style="width:${pct}%"></div></div>
        <div style="font-size:11.5px;color:var(--muted);line-height:1.4">
          Sellout bonus: +10% & +${fmt(d.hypeGain)} fans. Unsold stock clears at 45% markdown when the window ends.
        </div>
      </div>`;
  } else {
    const seasonBlocked = dropsLeft <= 0;
    const coolBlocked = cooldown > 0;
    const statusPill = seasonBlocked
      ? `<span class="pill sm accent">0/${MAX_DROPS_PER_SEASON} Left This Season</span>`
      : (coolBlocked
        ? `<span class="pill sm blue">Studio Cooldown: ${cooldown}G</span>`
        : `<span class="pill sm green">${dropsLeft}/${MAX_DROPS_PER_SEASON} Season Drops Open</span>`);

    dropSection = `
      <div class="card">
        <div class="card-header">
          <span class="card-title">${icon('fire', 13)} Seasonal Collections</span>
          ${statusPill}
        </div>
        <div style="font-size:11.5px;color:var(--muted);line-height:1.4;margin-bottom:10px">
          ${seasonBlocked
            ? `You already dropped both Fall/Winter & Spring/Summer capsules this season. New slots open next tip-off.`
            : (coolBlocked
              ? `Atelier design & production cycle in progress — next drop unlocks in ${cooldown} game${cooldown === 1 ? '' : 's'}.`
              : `Max ${MAX_DROPS_PER_SEASON} drops/season (${DROP_COOLDOWN_GAMES}G cooldown). Each drop runs an 18G retail window; low Supply or hype risks clearance markdowns.`)}
        </div>
        <div class="item-list">
          ${BRAND_DROPS.map((d) => {
            const estFull = Math.floor(d.units * d.price * priceMult * 1.10);
            const estNet = estFull - d.launchCost;
            const locked = seasonBlocked || coolBlocked || state.cash < d.launchCost || state.fans < d.reqFans;
            return `
              <div class="row-item ${seasonBlocked || coolBlocked ? 'dim' : ''}">
                <div class="row-info">
                  <div class="row-title">${escapeHtml(d.name)}</div>
                  <div class="row-desc">
                    Sellout Gross: <b style="color:var(--green)">$${fmt(estFull)}</b> (Net ~+$${fmt(estNet)}) • Req: ${fmt(d.reqFans)} fans
                  </div>
                </div>
                <button type="button" class="buy-btn gold-btn" data-action="launch-drop" data-drop-id="${d.id}" ${locked ? 'disabled' : ''}>$${fmt(d.launchCost)}</button>
              </div>`;
          }).join('')}
        </div>
      </div>`;
  }

  const ups = [
    { k: 'design', n: 'Creative Direction', d: `Retail pricing power (${priceMult.toFixed(2)}x mult)` },
    { k: 'supply', n: 'Atelier & Supply Chain', d: 'Improves 18G window sell-through rate' },
    { k: 'editorial', n: 'Editorial & Runway', d: 'Boosts fanbase growth & sellout hype' },
    { k: 'flagships', n: 'Global Flagship Stores', d: `Passive revenue: +$${fmt(flagshipPay)}/game (max ${MAX_BRAND_LEVEL} cities)` }
  ];

  return `
    <div class="card hero-card">
      <div class="card-header" style="margin-bottom:6px">
        <span class="card-title">${icon('brand', 13)} Fashion Empire</span>
        <span class="pill sm green">Val $${fmt(getBrandValuation(state))}</span>
      </div>
      <div style="font-family:var(--font-rounded);font-size:23px;font-weight:900;letter-spacing:0.04em;text-transform:uppercase">${escapeHtml(b.name)}</div>
      <div class="fitness-grid-4" style="margin-top:12px;grid-template-columns:repeat(3,1fr)">
        <div class="fitness-metric">
          <span class="fm-label">REVENUE</span>
          <span class="fm-val sm green">$${fmt(b.totalRevenue)}</span>
        </div>
        <div class="fitness-metric">
          <span class="fm-label">SOLD OUTS</span>
          <span class="fm-val sm gold">${b.totalSoldOut}</span>
        </div>
        <div class="fitness-metric">
          <span class="fm-label">FLAGSHIPS</span>
          <span class="fm-val sm sky">${b.flagships}/${MAX_BRAND_LEVEL}</span>
        </div>
      </div>
    </div>
    ${dropSection}
    <div class="card">
      <div class="card-header">
        <span class="card-title">Brand Infrastructure</span>
        <span class="pill sm">Max Lv.${MAX_BRAND_LEVEL}</span>
      </div>
      <div class="item-list">
        ${ups.map((u) => {
          const lvl = b[u.k] || 0;
          const maxed = lvl >= MAX_BRAND_LEVEL;
          const cost = getBrandUpgradeCost(state, u.k);
          return `
            <div class="row-item">
              <div class="row-info">
                <div class="row-title">${u.n} <span class="ovr-chip">Lv.${lvl}/${MAX_BRAND_LEVEL}</span></div>
                <div class="row-desc">${u.d}</div>
              </div>
              ${maxed
                ? `<button type="button" class="buy-btn owned" disabled>MAX</button>`
                : `<button type="button" class="buy-btn lime-btn" data-action="buy-brand-upgrade" data-key="${u.k}" ${state.cash < cost ? 'disabled' : ''}>$${fmt(cost)}</button>`}
            </div>`;
        }).join('')}
      </div>
    </div>`;
}

export function renderDealsView(state) {
  const c = state.player.contract;
  const mt = getMyTeam(state);
  const active = state.activeSponsors || [];
  const offers = state.sponsorOffers || [];
  const sponsorInc = getActiveSponsorPayPerGame(state);
  const slotsFull = active.length >= MAX_ACTIVE_SPONSORS;

  const offersHtml = offers.length === 0
    ? `<div style="font-size:12.5px;color:var(--muted);line-height:1.45">
         No momentary brand pitches on the table right now. Keep playing — hot games (35+ PTS), All-Star selections, Playoff runs, and regular market windows bring fresh timed offers to your agent.
       </div>`
    : `<div class="item-list">
        ${offers.map((off) => {
          const catConflict = active.some((a) => a.cat === off.cat);
          const blocked = slotsFull || catConflict;
          const urgent = (off.expiresIn || 1) <= 3;
          const blockHint = slotsFull
            ? `Slots full (${active.length}/${MAX_ACTIVE_SPONSORS})`
            : (catConflict ? `Active ${off.cat} deal` : '');

          return `
            <div class="offer-card">
              <div class="offer-top">
                <div>
                  <div class="offer-title">${escapeHtml(off.name)}</div>
                  <div style="display:flex;gap:5px;flex-wrap:wrap;margin-top:4px">
                    <span class="pill sm blue">${escapeHtml(off.cat)}</span>
                    <span class="pill sm">${escapeHtml(off.dealType)}</span>
                    <span class="pill sm gold">${escapeHtml(off.triggerReason)}</span>
                  </div>
                </div>
                <span class="pill sm ${urgent ? 'red' : 'accent'}">Expires ${off.expiresIn}G</span>
              </div>

              <div style="font-size:12px;color:var(--muted);margin:8px 0;line-height:1.35">${escapeHtml(off.desc)}</div>

              <div class="fitness-grid-4" style="margin-top:6px;padding:10px 0 6px;grid-template-columns:repeat(4,1fr)">
                <div class="fitness-metric">
                  <span class="fm-label">SIGNING</span>
                  <span class="fm-val sm green">$${fmt(off.bonus)}</span>
                </div>
                <div class="fitness-metric">
                  <span class="fm-label">PER GAME</span>
                  <span class="fm-val sm lime">+$${fmt(off.perGame)}</span>
                </div>
                <div class="fitness-metric">
                  <span class="fm-label">TERM</span>
                  <span class="fm-val sm sky">${off.durationGames}G</span>
                </div>
                <div class="fitness-metric">
                  <span class="fm-label">FINISH</span>
                  <span class="fm-val sm gold">$${fmt(off.completionBonus)}</span>
                </div>
              </div>

              <div class="offer-actions">
                <button type="button" class="sec-btn" data-action="decline-sponsor" data-offer-id="${escapeHtml(off.id)}">Pass</button>
                <button type="button" class="full-btn" data-action="accept-sponsor" data-offer-id="${escapeHtml(off.id)}" ${blocked ? 'disabled' : ''}>
                  ${blocked ? escapeHtml(blockHint) : `Sign Deal (+$${fmt(off.bonus)})`}
                </button>
              </div>
            </div>`;
        }).join('')}
      </div>`;

  const activeHtml = active.length === 0
    ? `<div style="font-size:12.5px;color:var(--muted);line-height:1.45">
         No active endorsements yet. Accept a momentary offer above to earn per-game income, fans, and completion bonuses.
       </div>`
    : `<div class="item-list">
        ${active.map((deal) => {
          const total = Math.max(1, deal.totalGames || 1);
          const donePct = Math.min(100, Math.max(4, ((total - (deal.gamesLeft || 0)) / total) * 100));
          const endingSoon = (deal.gamesLeft || 0) <= 6;
          return `
            <div class="row-item" style="flex-direction:column;align-items:stretch;gap:6px">
              <div style="display:flex;justify-content:space-between;align-items:center;gap:8px">
                <div class="row-title">
                  ${escapeHtml(deal.name)}
                  <span class="pill sm blue">${escapeHtml(deal.cat)}</span>
                </div>
                <span class="pill sm ${endingSoon ? 'accent' : 'green'}">${deal.gamesLeft}G Left</span>
              </div>
              <div style="font-size:11.5px;color:var(--muted);display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap">
                <span><b style="color:var(--green)">+$${fmt(deal.perGame)}/G</b> • +${fmt(deal.fansGame)} fans/G</span>
                <span>Completion Bonus: <b style="color:var(--gold)">$${fmt(deal.completionBonus || 0)}</b></span>
              </div>
              <div class="progress-track" style="margin:2px 0 0;height:4px">
                <div class="progress-fill ${endingSoon ? 'amber' : 'green'}" style="width:${donePct}%"></div>
              </div>
            </div>`;
        }).join('')}
      </div>`;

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
        <span class="card-title">${icon('bolt', 13)} Momentary Brand Offers</span>
        <span class="pill sm ${offers.length > 0 ? 'accent' : ''}">${offers.length} Open</span>
      </div>
      ${offersHtml}
    </div>

    <div class="card">
      <div class="card-header">
        <span class="card-title">${icon('sparkles', 13)} Active Endorsements (${active.length}/${MAX_ACTIVE_SPONSORS})</span>
        <span class="pill sm green">+$${fmt(sponsorInc)}/G</span>
      </div>
      ${activeHtml}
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
  const bFx = getAllBadgeEffects(state.player.attrs, state.player.inheritedBadgeId);
  const coachStats = state.coach?.stats || null;
  const hasCoachAccolades = !!(coachStats && (coachStats.wins > 0 || coachStats.losses > 0 || coachStats.rings > 0 || coachStats.coty > 0));
  const retireReady = canRetire(state);
  const genNum = state.dynasty?.generation || 1;

  return `
    <div class="screen-header" id="screen-header">
      <span class="sh-kicker">LEGACY <span class="sh-dot">•</span> <b>DYNASTY &amp; HALL OF FAME</b></span>
      <span class="pill sm gold">Gen ${genNum} • Yr ${state.seasonNum}</span>
    </div>

    <div class="legacy-quick-row">
      <button type="button" class="legacy-quick-btn records" id="btn-open-records" data-action="nav-route" data-route="league-records">
        <span class="lqb-icon">${icon('records', 18)}</span>
        <span class="lqb-text">
          <span class="lqb-title">All-Time Records</span>
          <span class="lqb-sub">PTS • AST • REB • Rings • MVPs</span>
        </span>
        ${icon('chevronRight', 15)}
      </button>
      <button type="button" class="legacy-quick-btn retire ${retireReady ? 'ready' : ''}" id="btn-open-retirement" data-action="nav-route" data-route="sys-retirement">
        <span class="lqb-icon">${icon('crown', 18)}</span>
        <span class="lqb-text">
          <span class="lqb-title">Retirement &amp; Dynasty</span>
          <span class="lqb-sub">${isCoachMode(state) ? 'Coach Mode → Next-Gen Heir' : (retireReady ? 'Ceremony Unlocked!' : `Unlocks Age 34 / S8`)}</span>
        </span>
        ${icon('chevronRight', 15)}
      </button>
    </div>

    <div class="card hero-card">
      <div class="card-header">
        <span class="card-title">${icon('trophy', 13)} Trophy Case &amp; Honors</span>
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

      ${hasCoachAccolades ? `
        <div class="fitness-grid-4" style="grid-template-columns:repeat(3,1fr)">
          <div class="fitness-metric center">
            <span class="fm-label">COACH W-L</span>
            <span class="fm-val sm sky" style="padding-top:3px">${coachStats.wins}-${coachStats.losses}</span>
          </div>
          <div class="fitness-metric center">
            <span class="fm-label">COACH RINGS</span>
            <span class="fm-val gold">${coachStats.rings || 0}</span>
          </div>
          <div class="fitness-metric center">
            <span class="fm-label">COACH OF YR</span>
            <span class="fm-val lime">${coachStats.coty || 0}</span>
          </div>
        </div>` : ''}

      <div style="margin-top:12px;padding-top:12px;border-top:0.5px solid var(--hairline);display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;font-size:12px;color:var(--muted)">
        <span>ROTY: <b style="color:#FFFFFF">${cs.roty}</b> • FIBA Medals: <b style="color:#FFFFFF">${cs.fibaMedals}</b> • FIBA MVP: <b style="color:#FFFFFF">${cs.fibaMvp}</b></span>
      </div>
      <div style="font-size:12.5px;color:var(--muted);margin-top:6px">
        Career Averages: <b style="color:var(--lime)">${(cs.pts / g).toFixed(1)} PPG</b> • <b style="color:#FFFFFF">${(cs.reb / g).toFixed(1)} RPG</b> • <b style="color:#FFFFFF">${(cs.ast / g).toFixed(1)} APG</b> <span style="color:var(--muted-2)">(${fmt(cs.pts)} pts)</span>
      </div>
    </div>

    ${renderFamilyDynastyTreeCard(state)}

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
                    ${h.mode === 'coach'
                      ? `<span class="pill sm sky">COACH • ${h.ovr}</span>`
                      : `<span class="pill sm blue">OVR ${h.ovr}</span>`}
                    ${renderResultPill(h.result)}
                  </div>
                </div>
                <div class="hist-right">
                  ${h.mode === 'coach'
                    ? `<span class="hist-ppg" style="font-size:13px;color:var(--sky)">${escapeHtml(h.scheme || h.ppg)}</span>
                       <span class="hist-splits">Head Coach &amp; GM</span>`
                    : `<span class="hist-ppg">${h.ppg} <span style="font-size:10.5px;color:var(--muted);font-weight:700">PPG</span></span>
                       <span class="hist-splits">${h.rpg} REB • ${h.apg} AST</span>`}
                </div>
              </div>`).join('')}
          </div>`}
    </div>

    ${renderRivalriesCard(state, false)}

    <div class="card">
      <div class="card-header"><span class="card-title">Save Backup &amp; New Career</span></div>
      <div class="btn-row" style="margin-bottom:9px">
        <button type="button" class="sec-btn" data-action="open-export">${icon('download', 14)} Export JSON</button>
        <button type="button" class="sec-btn" data-action="open-import">${icon('upload', 14)} Import Save</button>
      </div>
      <button type="button" class="sec-btn danger" style="width:100%" data-action="confirm-new-career">${icon('refresh', 14)} Start New Career</button>
    </div>`;
}
