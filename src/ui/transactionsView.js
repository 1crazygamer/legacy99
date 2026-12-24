import { SALARY_CAP, LUXURY_TAX, SECOND_APRON, MLE_FULL, MLE_TAX, VET_MIN } from '../data/nbaRosters.js';
import { fmt, escapeHtml } from '../data/badges.js';
import { getPlayerOVR, getMyTeam, hasInfluence } from '../engine/simEngine.js';
import {
  getTop10Moves,
  getMyTeamMoves,
  getCurrentOffseasonMovesYear,
  getTeamSigningContext,
  evaluateFreeAgentOffer,
  ensureTransactionsAndFAState
} from '../engine/freeAgencyEngine.js';
import { icon } from './icons.js';

function renderMoveTypePill(type) {
  if (type === 'TRADE') return `<span class="tx-pill trade">TRADE</span>`;
  if (type === 'FREE AGENCY') return `<span class="tx-pill fa">FREE AGENCY</span>`;
  if (type === 'RE-SIGN') return `<span class="tx-pill resign">RE-SIGN</span>`;
  return `<span class="tx-pill draft">DRAFT</span>`;
}

function renderTop10MovesTab(state) {
  const { year, moves } = getTop10Moves(state);
  const seasonLabel = `${year - 1}-${String(year).slice(2)}`;

  if (moves.length === 0) {
    return `
      <div class="card" id="tx-top10-card">
        <div class="card-header">
          <span class="card-title">${icon('crown', 13)} Top 10 League Moves</span>
          <span class="pill sm">${seasonLabel}</span>
        </div>
        <div style="font-size:12.5px;color:var(--muted);line-height:1.45">
          No players have changed teams yet this cycle. Major NBA trades fire at the <b style="color:#FFFFFF">Game 52 Trade Deadline</b> and across <b style="color:#FFFFFF">Offseason Free Agency &amp; Blockbuster Trades</b>.
        </div>
      </div>`;
  }

  return `
    <div class="card" id="tx-top10-card">
      <div class="card-header">
        <span class="card-title">${icon('crown', 13)} Top 10 Highest-OVR Movers</span>
        <span class="pill sm lime">${year} Cycle</span>
      </div>
      <div style="font-size:11.5px;color:var(--muted);margin-bottom:10px;line-height:1.4">
        Ranked by OVR across all league-wide trades and Free Agency signings that changed franchises.
      </div>
      <div class="item-list">
        ${moves.map((tx, idx) => {
          const isMine = tx.toTeamId === state.player.teamId || tx.fromTeamId === state.player.teamId;
          const fromLabel = tx.fromTeamId || 'FA';
          return `
            <div class="tx-row ${isMine ? 'mine' : ''}">
              <div class="tx-rank">#${idx + 1}</div>
              <div class="tx-main">
                <div class="tx-head">
                  <span class="tx-player">${escapeHtml(tx.playerName)}</span>
                  <span class="pill sm">${escapeHtml(tx.pos)}</span>
                  ${renderMoveTypePill(tx.type)}
                </div>
                <div class="tx-route">
                  <span class="tx-team-chip">${escapeHtml(fromLabel)}</span>
                  <span class="tx-arrow">→</span>
                  <span class="tx-team-chip dest">${escapeHtml(tx.toTeamId)}</span>
                  <span class="tx-phase-tag">${escapeHtml(tx.phaseTag || 'Offseason')}</span>
                </div>
                <div class="tx-summary">${escapeHtml(tx.summary)}</div>
              </div>
              <div class="tx-ratings">
                <span class="ovr-chip">${tx.ovr}</span>
                <span class="pot-chip">${tx.pot}P</span>
              </div>
            </div>`;
        }).join('')}
      </div>
    </div>`;
}

function renderMyTeamMovesTab(state) {
  const mt = getMyTeam(state);
  const activeYear = getCurrentOffseasonMovesYear(state);
  const moves = getMyTeamMoves(state, mt.id, 45, activeYear);

  if (moves.length === 0) {
    return `
      <div class="card" id="tx-myteam-card">
        <div class="card-header">
          <span class="card-title">${icon('swap', 13)} ${escapeHtml(mt.city)} ${escapeHtml(mt.name)} Offseason</span>
          <span class="pill sm">${activeYear} Offseason</span>
        </div>
        <div style="font-size:12.5px;color:var(--muted);line-height:1.45">
          No offseason moves logged for <b style="color:#FFFFFF">${escapeHtml(mt.city)} ${escapeHtml(mt.name)}</b> in the ${activeYear} offseason yet. Draft picks, Free Agency signings, re-signings, and offseason trades will appear here.
        </div>
      </div>`;
  }

  return `
    <div class="card" id="tx-myteam-card">
      <div class="card-header">
        <span class="card-title">${icon('swap', 13)} ${escapeHtml(mt.city)} ${escapeHtml(mt.name)} Moves</span>
        <span class="pill sm blue">${activeYear} Offseason • ${moves.length}</span>
      </div>
      <div class="item-list">
        ${moves.map((tx) => {
          const isIncoming = tx.toTeamId === mt.id && tx.fromTeamId !== mt.id;
          const isDeparture = tx.fromTeamId === mt.id && tx.toTeamId !== mt.id;
          const dirPill = tx.type === 'RE-SIGN'
            ? `<span class="pill sm gold">KEPT</span>`
            : (tx.type === 'DRAFT'
              ? `<span class="pill sm blue">DRAFTED</span>`
              : (isIncoming
                ? `<span class="pill sm green">IN</span>`
                : (isDeparture ? `<span class="pill sm red">OUT</span>` : '')));
          const routeText = tx.type === 'DRAFT'
            ? `${tx.toTeamId} Draft Pick`
            : (tx.type === 'RE-SIGN'
              ? `${tx.toTeamId} Re-Signed`
              : `${tx.fromTeamId || 'FA'} → ${tx.toTeamId}`);

          return `
            <div class="tx-row ${tx.isUser ? 'mine' : ''}">
              <div class="tx-main">
                <div class="tx-head">
                  <span class="tx-player">${escapeHtml(tx.playerName)}</span>
                  <span class="pill sm">${escapeHtml(tx.pos)}</span>
                  ${renderMoveTypePill(tx.type)}
                  ${dirPill}
                </div>
                <div class="tx-route">
                  <span style="font-weight:750;color:#FFFFFF">${escapeHtml(routeText)}</span>
                  <span class="tx-phase-tag">${escapeHtml(tx.phaseTag || 'Offseason')}</span>
                </div>
                <div class="tx-summary">${escapeHtml(tx.summary)}</div>
              </div>
              <div class="tx-ratings">
                <span class="ovr-chip">${tx.ovr}</span>
                <span class="pot-chip">${tx.pot}P</span>
              </div>
            </div>`;
        }).join('')}
      </div>
    </div>`;
}

/**
 * Reusable Offseason Moves & League Transactions Hub.
 * Works both as the dedicated Offseason Recap step AND year-round under League > Transactions / Drawer.
 */
export function renderTransactionsHub(state, ui, opts = {}) {
  ensureTransactionsAndFAState(state);
  const activeTab = ui.txSub === 'myteam' ? 'myteam' : 'top10';
  const mt = getMyTeam(state);
  const { moves: topMoves } = getTop10Moves(state);
  const myMoves = getMyTeamMoves(state, mt.id, 45);

  const recapBanner = opts.isOffseasonRecap ? `
    <div class="card hero-card" id="offseason-recap-hero">
      <div class="card-header">
        <span class="card-title">${icon('sparkles', 13)} ${state.seasonYear} Offseason Recap</span>
        <span class="pill sm lime">Free Agency Complete</span>
      </div>
      <div style="font-size:17px;font-weight:850;letter-spacing:-0.02em;margin-bottom:5px">
        League Shakeup &amp; Roster Finalization
      </div>
      <div style="font-size:12.5px;color:var(--muted);line-height:1.45;margin-bottom:14px">
        Review the <b style="color:#FFFFFF">Top 10 Highest-OVR Moves</b> across all 30 franchises and every move made by the <b style="color:#FFFFFF">${escapeHtml(mt.city)} ${escapeHtml(mt.name)}</b> before tip-off.
      </div>
      <button type="button" class="full-btn" id="btn-start-next-season" data-action="start-next-season">
        Start ${state.seasonYear}-${String(state.seasonYear + 1).slice(2)} NBA Season
      </button>
    </div>` : '';

  const segBar = `
    <div class="subtabs" id="tx-subtabs">
      <button type="button" class="subtab-btn ${activeTab === 'top10' ? 'active' : ''}" id="btn-tx-top10" data-action="set-tx-sub" data-sub="top10">
        Top 10 Moves${topMoves.length > 0 ? ` (${topMoves.length})` : ''}
      </button>
      <button type="button" class="subtab-btn ${activeTab === 'myteam' ? 'active' : ''}" id="btn-tx-myteam" data-action="set-tx-sub" data-sub="myteam">
        My Team Moves${myMoves.length > 0 ? ` (${myMoves.length})` : ''}
      </button>
    </div>`;

  const body = activeTab === 'myteam' ? renderMyTeamMovesTab(state) : renderTop10MovesTab(state);
  return recapBanner + segBar + body;
}

/**
 * Interactive Front Office "Sign Free Agents" card (Offseason + Year-Round Front Office).
 * Respects Cap Space, Non-Tax MLE ($12.8M), Taxpayer MLE ($5.2M), and Vet Minimum ($2.8M).
 */
export function renderSignFreeAgentsCard(state, ui) {
  ensureTransactionsAndFAState(state);
  const pool = [...(state.freeAgencyPool || [])].sort((a, b) => b.ovr - a.ovr);
  const ovr = getPlayerOVR(state);
  const ctx = getTeamSigningContext(state);

  if (!hasInfluence(state)) {
    return `
      <div class="lock-card" id="fa-sign-locked">
        <div class="lock-icon-wrap">${icon('lock', 20)}</div>
        <div class="lock-title">Sign Free Agents Locked</div>
        <div class="lock-sub">
          Earn Front Office GM leverage to pitch and sign available players from the league Free Agency Pool (${pool.length} available).
        </div>
        <div class="req-list">
          <div class="req-item"><span>Reach <b>85 OVR</b> (or All-Star selection)</span><span class="pill sm ${ovr >= 85 ? 'green' : 'gold'}">${ovr}/85</span></div>
          <div class="req-item"><span>OR reach <b>Season 4</b> veteran status</span><span class="pill sm">Yr ${state.seasonNum}/4</span></div>
        </div>
        ${pool.length > 0 ? `
          <div style="text-align:left;margin-top:8px">
            <div style="font-size:10px;font-weight:800;color:var(--muted);letter-spacing:0.07em;text-transform:uppercase;margin-bottom:6px">Top Available Free Agents</div>
            <div class="item-list" style="gap:5px">
              ${pool.slice(0, 3).map((fa) => `
                <div class="row-item" style="padding:8px 10px">
                  <div class="row-info">
                    <div class="row-title">${escapeHtml(fa.name)} <span class="pill sm">${fa.pos}</span></div>
                    <div class="row-desc">Age ${fa.age}${fa.prevTeamId ? ` • ex-${fa.prevTeamId}` : ''} • Ask $${fmt(fa.askAnnual || 3000000)}/yr</div>
                  </div>
                  <span class="ovr-chip">${fa.ovr}</span>
                </div>`).join('')}
            </div>
          </div>` : ''}
      </div>`;
  }

  if (pool.length === 0) {
    return `
      <div class="card" id="fa-sign-card">
        <div class="card-header">
          <span class="card-title">${icon('deals', 13)} Sign Free Agents</span>
          <span class="pill sm">Pool Empty</span>
        </div>
        <div style="font-size:12.5px;color:var(--muted);line-height:1.45">
          All notable Free Agents are signed. A fresh league-wide Free Agency Pool opens every offseason when expiring NBA contracts hit the market.
        </div>
      </div>`;
  }

  const selectedFa = pool.find((x) => x.id === ui.faTargetId) || pool[0];
  const ask = selectedFa.askAnnual || VET_MIN;
  const offerPreset = ui.faOfferPreset || 'market';
  const years = ui.faOfferYears || selectedFa.askYears || 2;

  let offerAnnual = ask;
  if (offerPreset === 'push') offerAnnual = Math.round((ask * 1.15) / 100000) * 100000;
  else if (offerPreset === 'mle') offerAnnual = ctx.mleAmount || MLE_TAX;
  else if (offerPreset === 'vetmin') offerAnnual = VET_MIN;
  else if (offerPreset === 'capmax') offerAnnual = Math.max(VET_MIN, Math.min(Math.round(ask * 1.25), ctx.maxLegalOffer));

  // Auto-snap default market offer to MLE/Vet Min when team has no cap space so user sees legal pitch immediately
  if (offerPreset === 'market' && offerAnnual > ctx.capSpace) {
    if (ctx.mleAvailable && ctx.payroll + Math.min(ask, ctx.mleAmount) <= SECOND_APRON) {
      offerAnnual = Math.min(ask, ctx.mleAmount);
    } else {
      offerAnnual = VET_MIN;
    }
  }

  const evalRes = evaluateFreeAgentOffer(state, selectedFa.id, offerAnnual, years);
  const oddsColor = evalRes.acceptProb >= 75 ? 'var(--green)' : (evalRes.acceptProb >= 45 ? 'var(--amber)' : 'var(--red)');

  return `
    <div class="card" id="fa-sign-card">
      <div class="card-header">
        <span class="card-title">${icon('deals', 13)} Sign Free Agents (${pool.length} Available)</span>
        <span class="pill sm ${ctx.openSpots > 0 ? 'green' : 'red'}">${ctx.rosterSize}/15 Men</span>
      </div>

      <div class="fa-cba-strip">
        <div class="fa-cba-cell">
          <span class="fm-label">CAP SPACE</span>
          <span class="fa-cba-val" style="color:${ctx.capSpace >= 5000000 ? 'var(--green)' : 'var(--muted)'}">$${fmt(ctx.capSpace)}</span>
        </div>
        <div class="fa-cba-cell">
          <span class="fm-label">EXCEPTION</span>
          <span class="fa-cba-val" style="color:${ctx.mleAvailable ? 'var(--sky)' : 'var(--muted)'}">${ctx.mleAvailable ? `$${fmt(ctx.mleAmount)} MLE` : 'Vet Min Only'}</span>
        </div>
        <div class="fa-cba-cell">
          <span class="fm-label">PAYROLL</span>
          <span class="fa-cba-val" style="color:${ctx.payroll > SECOND_APRON ? 'var(--red)' : (ctx.payroll > LUXURY_TAX ? 'var(--amber)' : '#FFFFFF')}">$${fmt(ctx.payroll)}</span>
        </div>
      </div>

      <div class="fa-pool-list" id="fa-pool-list">
        ${pool.slice(0, 14).map((fa) => {
          const isSel = fa.id === selectedFa.id;
          return `
            <button type="button" class="fa-pool-row ${isSel ? 'selected' : ''}" data-action="select-fa-target" data-fa-id="${escapeHtml(fa.id)}">
              <div class="row-info">
                <div class="row-title">
                  ${escapeHtml(fa.name)}
                  <span class="pill sm">${fa.pos}</span>
                  ${fa.prevTeamId ? `<span class="pill sm">ex-${fa.prevTeamId}</span>` : ''}
                </div>
                <div class="row-desc">Age ${fa.age} • Ask <b style="color:#FFFFFF">$${fmt(fa.askAnnual || VET_MIN)}/yr</b> (${fa.askYears || 2}yr)</div>
              </div>
              <span style="display:flex;gap:4px;align-items:center;flex-shrink:0">
                <span class="ovr-chip">${fa.ovr}</span>
                <span class="pot-chip">${fa.pot}P</span>
              </span>
            </button>`;
        }).join('')}
      </div>

      <div class="fa-pitch-box" id="fa-pitch-box">
        <div class="fa-pitch-head">
          <div>
            <div style="font-size:14.5px;font-weight:850;color:#FFFFFF">${escapeHtml(selectedFa.name)} (${selectedFa.pos} • ${selectedFa.ovr} OVR)</div>
            <div style="font-size:11px;color:var(--muted)">Market Ask: $${fmt(ask)}/yr • ${selectedFa.askYears || 2} yrs</div>
          </div>
          <span class="pill sm" style="background:rgba(255,255,255,0.08);color:${oddsColor};font-family:var(--font-rounded);font-weight:900" id="fa-accept-odds">
            ${evalRes.canOffer ? `${evalRes.acceptProb}% Odds` : 'Ineligible'}
          </span>
        </div>

        <div class="fa-preset-row">
          <button type="button" class="pill sm ${offerPreset === 'market' ? 'lime' : ''}" data-action="set-fa-preset" data-preset="market">Best Legal</button>
          <button type="button" class="pill sm ${offerPreset === 'push' ? 'lime' : ''}" data-action="set-fa-preset" data-preset="push">+15% Push</button>
          <button type="button" class="pill sm ${offerPreset === 'mle' ? 'lime' : ''}" data-action="set-fa-preset" data-preset="mle">MLE ($${fmt(ctx.mleAmount || MLE_TAX)})</button>
          <button type="button" class="pill sm ${offerPreset === 'vetmin' ? 'lime' : ''}" data-action="set-fa-preset" data-preset="vetmin">Vet Min</button>
        </div>

        <div class="fa-preset-row" style="margin-top:6px">
          ${[1, 2, 3, 4].map((yr) => `
            <button type="button" class="pill sm ${years === yr ? 'blue' : ''}" data-action="set-fa-years" data-years="${yr}">${yr} yr${yr > 1 ? 's' : ''}</button>`).join('')}
          <span style="margin-left:auto;font-family:var(--font-rounded);font-size:12.5px;font-weight:850;color:var(--green)">$${fmt(offerAnnual)}/yr</span>
        </div>

        <div style="font-size:11.5px;color:${evalRes.canOffer ? 'var(--text-2)' : 'var(--red)'};margin:8px 0 10px;line-height:1.35">
          ${evalRes.canOffer
            ? `Mechanism: <b style="color:#FFFFFF">${escapeHtml(evalRes.mechanism)}</b> • ${escapeHtml(evalRes.prof.tier)} • Chem <b style="color:${evalRes.chem.hex}">${evalRes.chem.rounded}%</b>`
            : escapeHtml(evalRes.reason)}
        </div>

        <button type="button" class="full-btn" id="btn-pitch-fa" data-action="pitch-free-agent" data-fa-id="${escapeHtml(selectedFa.id)}" data-offer="${offerAnnual}" data-years="${years}" ${evalRes.canOffer ? '' : 'disabled'}>
          Pitch &amp; Sign ${escapeHtml(selectedFa.name)} (${years}yr / $${fmt(offerAnnual)})
        </button>
      </div>
    </div>`;
}
