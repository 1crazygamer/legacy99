import { POSITIONS } from '../data/archetypes.js';
import { getCountry } from '../data/fiba.js';
import { escapeHtml } from '../data/badges.js';
import { getPlayerOVR, getMyTeam } from '../engine/simEngine.js';
import { formatPickLabel } from '../engine/tradeEngine.js';
import {
  MAX_SCOUT_LEVEL,
  canScoutAndDraft,
  getScoutingRatePerGame,
  ensureDraftScoutingState,
  getProspectScoutDisplay,
  getAvailableDraftProspects,
  isUserOnTheClock,
  getCurrentDraftSlot,
  getUserUpcomingPicks,
  getDraftPickTradeOffers
} from '../engine/draftScoutingEngine.js';
import { icon } from './icons.js';

function renderProfileTagPill(tag) {
  if (tag === 'Boom') return '<span class="scout-tag boom">BOOM</span>';
  if (tag === 'Raw') return '<span class="scout-tag raw">RAW</span>';
  return '<span class="scout-tag safe">SAFE</span>';
}

function renderScoutPips(level) {
  return `
    <span class="scout-pips" aria-label="Scout level ${level} of ${MAX_SCOUT_LEVEL}">
      ${[1, 2, 3].map((n) => `<span class="scout-pip ${level >= n ? 'filled' : ''}"></span>`).join('')}
    </span>`;
}

function getFlagSafe(nat) {
  const c = getCountry(nat || 'USA');
  return c ? c.flag : '';
}

/**
 * In-Season & Year-Round Draft Scouting Hub (Coach & Front Office > Scouting & Draft).
 * Public Mock Draft Board is always browsable; active Scouting unlocks via GM Influence / Ownership / Coach.
 */
export function renderScoutingHubView(state, ui = {}) {
  const sc = ensureDraftScoutingState(state);
  const unlocked = canScoutAndDraft(state);
  const mt = getMyTeam(state);
  const ovr = getPlayerOVR(state);
  const rate = getScoutingRatePerGame(state);
  const analyticsLv = (state.staff && state.staff.analytics) || 1;
  const year = sc.year || state.seasonYear;

  const ownedThisYear = (mt.picks || []).filter((pk) => pk.year === year);
  const ownedLabel = ownedThisYear.length > 0
    ? ownedThisYear.map((pk) => formatPickLabel(pk, mt.id)).join(', ')
    : 'None (Acquire via Trade)';

  const roundFilter = ui.scoutRound || 'r1'; // 'r1' | 'r2' | 'scouted'
  const posFilter = ui.scoutPos || 'ALL';
  const selectedId = ui.scoutSelectedId || '';

  const allProspects = sc.prospects || [];
  const scoutedCount = allProspects.filter((p) => (p.scoutLevel || 0) > 0).length;

  let filtered = allProspects.filter((p) => {
    if (posFilter !== 'ALL' && p.pos !== posFilter) return false;
    if (roundFilter === 'r1') return p.mockRank <= 30;
    if (roundFilter === 'r2') return p.mockRank > 30;
    if (roundFilter === 'scouted') return (p.scoutLevel || 0) > 0;
    return true;
  });

  if (roundFilter === 'scouted') {
    filtered.sort((a, b) => (b.scoutLevel - a.scoutLevel) || (a.mockRank - b.mockRank));
  } else {
    filtered.sort((a, b) => a.mockRank - b.mockRank);
  }

  const headerCard = `
    <div class="card hero-card" id="scouting-hub-hero">
      <div class="card-header">
        <span class="card-title">${icon('scout', 13)} ${year} NBA Draft Scouting</span>
        <span class="pill sm ${unlocked ? 'lime' : 'gold'}">${unlocked ? 'GM Authority' : 'Mock Board Only'}</span>
      </div>
      <div class="fitness-grid-3" style="margin-bottom:10px">
        <div class="fitness-metric center">
          <span class="fm-label">SCOUT PTS</span>
          <span class="fm-val sky" id="scouting-pts-val">${sc.points} SP</span>
        </div>
        <div class="fitness-metric center">
          <span class="fm-label">ANALYTICS LV.${analyticsLv}</span>
          <span class="fm-val green">+${rate.toFixed(1)}/G</span>
        </div>
        <div class="fitness-metric center">
          <span class="fm-label">SCOUTED</span>
          <span class="fm-val amber">${scoutedCount}/60</span>
        </div>
      </div>
      <div class="scout-picks-strip">
        <span class="fm-label" style="margin:0">${mt.id} ${year} PICKS</span>
        <span style="font-size:11.5px;font-weight:750;color:#FFFFFF;text-align:right">${escapeHtml(ownedLabel)}</span>
      </div>
      ${!unlocked ? `
        <div class="scout-lock-banner" id="scouting-lock-banner">
          <span style="display:inline-flex;align-items:center;gap:6px;font-weight:800;color:var(--gold)">${icon('lock', 13)} Active Scouting &amp; Draft Picking Locked</span>
          <div style="font-size:11.5px;color:var(--muted);margin-top:3px;line-height:1.4">
            Browse the public Mock Board below. Reach <b style="color:#FFFFFF">85 OVR</b> (${ovr}/85), <b style="color:#FFFFFF">All-Star</b>, <b style="color:#FFFFFF">Season 4</b> (Yr ${state.seasonNum}/4), or <b style="color:#FFFFFF">Ownership</b> to run private workouts and control the Draft Room.
          </div>
        </div>` : `
        <div style="font-size:11.5px;color:var(--muted);line-height:1.4">
          Tap any prospect to run progressive reports (<b style="color:#FFFFFF">Film 10 SP → Workout 15 SP → Full 20 SP</b>) to reveal exact OVR/POT, strengths &amp; Boom/Safe/Raw profile.
        </div>`}
    </div>`;

  const filterControls = `
    <div class="subtabs" id="scout-round-tabs" style="margin-bottom:8px">
      <button type="button" class="subtab-btn ${roundFilter === 'r1' ? 'active' : ''}" id="btn-scout-r1" data-action="set-scout-round" data-round="r1">1st Round (30)</button>
      <button type="button" class="subtab-btn ${roundFilter === 'r2' ? 'active' : ''}" id="btn-scout-r2" data-action="set-scout-round" data-round="r2">2nd Round (30)</button>
      <button type="button" class="subtab-btn ${roundFilter === 'scouted' ? 'active' : ''}" id="btn-scout-scouted" data-action="set-scout-round" data-round="scouted">Scouted (${scoutedCount})</button>
    </div>
    <div class="scout-pos-row" id="scout-pos-filters">
      ${['ALL', ...POSITIONS].map((pos) => `
        <button type="button" class="pill sm ${posFilter === pos ? 'lime' : ''}" data-action="set-scout-pos" data-pos="${pos}">${pos}</button>`).join('')}
    </div>`;

  const listCard = `
    <div class="card" id="scouting-prospects-card">
      <div class="card-header">
        <span class="card-title">${icon('sliders', 13)} ${roundFilter === 'scouted' ? 'My Scouting Reports' : (roundFilter === 'r2' ? '2nd-Round Depth Board' : 'Projected 1st-Round Big Board')}</span>
        <span class="pill sm">${filtered.length} Listed</span>
      </div>
      ${filtered.length === 0 ? `
        <div style="font-size:12.5px;color:var(--muted);line-height:1.45">
          ${roundFilter === 'scouted'
            ? 'No prospects scouted yet. Switch to 1st Round and tap a prospect to file your first Film Report!'
            : 'No prospects match this position filter.'}
        </div>` : `
        <div class="item-list">
          ${filtered.map((p) => {
            const d = getProspectScoutDisplay(p);
            const isExpanded = selectedId === p.id;
            const flag = getFlagSafe(p.nat);
            const canAfford = unlocked && d.level < MAX_SCOUT_LEVEL && sc.points >= d.nextCost;
            return `
              <div class="scout-row ${isExpanded ? 'expanded' : ''} ${d.isExact ? 'exact' : ''}" data-prospect-id="${escapeHtml(p.id)}">
                <button type="button" class="scout-row-btn" data-action="select-scout-prospect" data-prospect-id="${escapeHtml(p.id)}">
                  <div class="scout-rank">#${p.mockRank}</div>
                  <div class="scout-info">
                    <div class="scout-name-line">
                      <span class="scout-name">${escapeHtml(p.name)}</span>
                      ${flag ? `<span class="scout-flag">${flag}</span>` : ''}
                      <span class="pill sm">${p.pos}</span>
                      ${d.revealedTag ? renderProfileTagPill(d.profileTag) : ''}
                    </div>
                    <div class="scout-sub">
                      Age ${p.age} • ${escapeHtml(p.archetype)}
                      ${p.draftedBy ? ` • <b style="color:var(--lime)">Drafted #${p.draftPick} (${p.draftedBy})</b>` : ''}
                    </div>
                    <div class="scout-meta-row">
                      ${renderScoutPips(d.level)}
                      <span class="pill sm ${d.gradeTone}">${d.grade}</span>
                      ${d.verdict ? `<span class="pill sm ${d.verdict.tone}">${escapeHtml(d.verdict.text)}</span>` : ''}
                    </div>
                  </div>
                  <div class="scout-ranges">
                    <span class="scout-range-chip ovr ${d.isExact ? 'exact' : ''}">${d.ovrText}</span>
                    <span class="scout-range-chip pot ${d.isExact ? 'exact' : ''}">${d.potText}P</span>
                  </div>
                </button>
                ${isExpanded ? `
                  <div class="scout-dossier" id="scout-dossier-${escapeHtml(p.id)}">
                    <div class="scout-dossier-grid">
                      <div>
                        <span class="fm-label">SCOUTED OVR</span>
                        <div class="scout-dossier-val" style="color:${d.isExact ? 'var(--lime)' : '#FFFFFF'}">${d.ovrText}${d.isExact ? ' (Exact)' : ''}</div>
                      </div>
                      <div>
                        <span class="fm-label">SCOUTED POT</span>
                        <div class="scout-dossier-val" style="color:${d.isExact ? 'var(--sky)' : '#FFFFFF'}">${d.potText}${d.isExact ? ' (Exact)' : ''}</div>
                      </div>
                      <div>
                        <span class="fm-label">PROFILE</span>
                        <div class="scout-dossier-val">${d.revealedTag ? renderProfileTagPill(d.profileTag) : '<span style="color:var(--muted);font-size:11.5px">Lv.2 Workout</span>'}</div>
                      </div>
                    </div>
                    <div class="scout-strengths">
                      <span class="fm-label" style="margin-bottom:4px;display:block">KEY STRENGTHS</span>
                      ${d.revealedStrengths.length > 0
                        ? `<div class="scout-str-pills">${d.revealedStrengths.map((s) => `<span class="pill sm blue">${escapeHtml(s)}</span>`).join('')}</div>`
                        : `<span style="font-size:11.5px;color:var(--muted)">Run Level 1 Film Report to uncover key strengths.</span>`}
                    </div>
                    ${d.level >= MAX_SCOUT_LEVEL ? `
                      <div class="scout-complete-pill">${icon('check', 13)} Fully Scouted — True Ratings &amp; Profile Revealed</div>` : (unlocked ? `
                      <button type="button" class="full-btn" id="btn-scout-prospect" data-action="scout-prospect" data-prospect-id="${escapeHtml(p.id)}" ${canAfford ? '' : 'disabled'}>
                        ${icon('scout', 13)} ${escapeHtml(d.nextLabel)} ${!canAfford ? `(Need ${d.nextCost} SP)` : ''}
                      </button>` : `
                      <div style="font-size:11.5px;color:var(--gold);font-weight:700;text-align:center;padding:6px 0">Unlock GM Authority (85 OVR / Season 4+) to run scouting reports</div>`)}
                  </div>` : ''}
              </div>`;
          }).join('')}
        </div>`}
    </div>`;

  return headerCard + filterControls + listCard;
}

/**
 * Interactive Offseason NBA Draft Room (`state.phase === 'offseason' && state.offseason.step === 'draft_room'`).
 */
export function renderDraftRoomView(state, ui = {}) {
  const dr = state.offseason?.draftRoom;
  if (!dr) return '';
  const sc = ensureDraftScoutingState(state);
  const mt = getMyTeam(state);
  const curSlot = getCurrentDraftSlot(state);
  const onClock = isUserOnTheClock(state);
  const upcomingUserPicks = getUserUpcomingPicks(state);
  const avail = getAvailableDraftProspects(state);

  const activeTab = ui.draftTab === 'board' ? 'board' : 'avail';
  const posFilter = ui.draftPos || 'ALL';
  const sortMode = ui.draftSort || 'mock'; // 'mock' | 'scouted' | 'pot'
  const showTrade = !!ui.draftShowTrade && onClock;

  // Lottery Results Strip (Top 4 picks & notable jumps)
  const lotteryStrip = `
    <div class="draft-lottery-strip" id="draft-lottery-strip">
      <div style="font-size:9.5px;font-weight:800;color:var(--muted);letter-spacing:0.08em;text-transform:uppercase;margin-bottom:5px">NBA Draft Lottery Top 4</div>
      <div class="draft-lottery-grid">
        ${(dr.lotteryHighlights || []).map((l) => `
          <div class="draft-lotto-chip ${l.ownerTeamId === mt.id ? 'mine' : ''}">
            <span class="dl-pick">#${l.pick}</span>
            <span class="dl-team">${escapeHtml(l.ownerTeamId)}</span>
            ${l.viaTrade ? `<span class="dl-via">via ${escapeHtml(l.origTeamId)}</span>` : ''}
            ${l.jump > 0 ? `<span class="dl-jump">+${l.jump}</span>` : ''}
          </div>`).join('')}
      </div>
    </div>`;

  // Hero Draft Room Header + Live Clock + Primary Controls
  let clockBanner = '';
  let actionBar = '';

  if (dr.completed || !curSlot) {
    clockBanner = `
      <div class="draft-clock-banner done">
        <div style="font-size:11px;font-weight:800;color:var(--green);letter-spacing:0.08em;text-transform:uppercase">DRAFT COMPLETE</div>
        <div style="font-size:17px;font-weight:900;color:#FFFFFF;margin-top:2px">All 60 Prospects Selected</div>
      </div>`;
    actionBar = `
      <button type="button" class="full-btn" id="btn-draft-to-fa" data-action="finish-draft-to-fa">
        Continue to NBA Free Agency
      </button>`;
  } else if (onClock) {
    clockBanner = `
      <div class="draft-clock-banner user-clock" id="draft-on-clock-user">
        <div style="display:flex;align-items:center;justify-content:space-between;gap:8px">
          <span class="pill sm lime">YOU ARE ON THE CLOCK</span>
          <span style="font-family:var(--font-rounded);font-size:13px;font-weight:900;color:var(--lime)">ROUND ${curSlot.round} • PICK #${curSlot.pick}</span>
        </div>
        <div style="font-size:16px;font-weight:900;color:#FFFFFF;margin-top:6px">
          ${escapeHtml(mt.city)} ${escapeHtml(mt.name)} Selection${curSlot.viaTrade ? ` <span class="pill sm blue">via ${escapeHtml(curSlot.origTeamId)}</span>` : ''}
        </div>
        <div style="font-size:11.5px;color:var(--text-2);margin-top:2px">
          Tap <b style="color:var(--lime)">Draft Player</b> on any prospect below, Auto-Pick, or field Draft Night trade offers.
        </div>
      </div>`;
    actionBar = `
      <div class="btn-row" style="margin-top:10px">
        <button type="button" class="sec-btn" id="btn-draft-autopick" data-action="draft-auto-pick">Auto-Pick Best</button>
        <button type="button" class="sec-btn ${showTrade ? 'active-trade' : ''}" id="btn-draft-toggle-trade" data-action="toggle-draft-trade">
          ${icon('swap', 13)} ${showTrade ? 'Hide Trade Offers' : 'Trade Pick'}
        </button>
      </div>`;
  } else {
    const nextUserPick = upcomingUserPicks[0] || null;
    clockBanner = `
      <div class="draft-clock-banner ai-clock" id="draft-on-clock-ai">
        <div style="display:flex;align-items:center;justify-content:space-between;gap:8px">
          <span class="pill sm blue">ON THE CLOCK</span>
          <span style="font-family:var(--font-rounded);font-size:13px;font-weight:900;color:#FFFFFF">ROUND ${curSlot.round} • PICK #${curSlot.pick}</span>
        </div>
        <div style="font-size:15.5px;font-weight:850;color:#FFFFFF;margin-top:5px">
          ${escapeHtml(curSlot.ownerTeamName)}${curSlot.viaTrade ? ` <span class="pill sm blue">via ${escapeHtml(curSlot.origTeamId)}</span>` : ''}
        </div>
        <div style="font-size:11.5px;color:var(--muted);margin-top:2px">
          ${nextUserPick
            ? `Your next pick: <b style="color:var(--lime)">Pick #${nextUserPick.pick} (Round ${nextUserPick.round})</b> — ${nextUserPick.pick - curSlot.pick} picks away.`
            : 'Your franchise has completed all owned selections this Draft.'}
        </div>
      </div>`;
    actionBar = nextUserPick ? `
      <button type="button" class="hero-sim-cta" id="btn-draft-sim-to-me" data-action="draft-sim-to-me" style="margin-top:10px">
        ${icon('play', 14)} SIM TO MY PICK (#${nextUserPick.pick})
      </button>
      <div class="btn-row" style="margin-top:8px">
        <button type="button" class="sec-btn" id="btn-draft-sim-one" data-action="draft-sim-one">Sim 1 Pick</button>
        <button type="button" class="sec-btn" id="btn-draft-sim-all" data-action="draft-sim-all">Auto-Sim Draft</button>
      </div>` : `
      <button type="button" class="full-btn" id="btn-draft-to-fa" data-action="finish-draft-to-fa" style="margin-top:10px">
        Finish Remaining Picks &amp; Enter Free Agency
      </button>`;
  }

  // Optional Draft Night Trade Pick offers box
  let tradeBoxHtml = '';
  if (showTrade) {
    const offers = getDraftPickTradeOffers(state);
    tradeBoxHtml = `
      <div class="draft-trade-box" id="draft-trade-offers-box">
        <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:8px">
          <span style="font-size:11.5px;font-weight:850;color:var(--gold);text-transform:uppercase;letter-spacing:0.06em">${icon('swap', 12)} Trade Pick #${curSlot.pick} Offers</span>
          <span class="pill sm">${offers.length} Active</span>
        </div>
        ${offers.length === 0
          ? '<div style="font-size:12px;color:var(--muted)">No competing trade packages available for this pick right now.</div>'
          : `<div class="item-list" style="gap:7px">
              ${offers.map((off) => `
                <div class="row-item">
                  <div class="row-info">
                    <div class="row-title">${escapeHtml(off.partnerName)} <span class="pill sm gold">${escapeHtml(off.tag)}</span></div>
                    <div class="row-desc">Receive: <b style="color:#FFFFFF">${escapeHtml(off.summary)}</b></div>
                  </div>
                  <button type="button" class="buy-btn lime-btn" data-action="draft-accept-trade" data-offer-id="${escapeHtml(off.id)}">Trade</button>
                </div>`).join('')}
            </div>`}
      </div>`;
  }

  const myDraftedSoFar = dr.slots.filter((s) => s.ownerTeamId === mt.id && s.selection);

  const heroCard = `
    <div class="card hero-card" id="draft-room-hero">
      <div class="card-header">
        <span class="card-title">${icon('trophy', 13)} ${dr.year} NBA Draft Room</span>
        <span class="pill sm sky">${sc.points} SP Left</span>
      </div>
      ${lotteryStrip}
      ${clockBanner}
      ${dr.lastTradedNote ? `<div style="font-size:11px;color:var(--gold);font-weight:700;margin-top:8px">${escapeHtml(dr.lastTradedNote)}</div>` : ''}
      ${actionBar}
      ${tradeBoxHtml}
      ${myDraftedSoFar.length > 0 ? `
        <div style="margin-top:12px;padding-top:10px;border-top:0.5px solid var(--hairline)">
          <div style="font-size:10px;font-weight:800;color:var(--muted);letter-spacing:0.07em;text-transform:uppercase;margin-bottom:6px">${mt.id} Drafted Tonight</div>
          <div style="display:flex;flex-direction:column;gap:5px">
            ${myDraftedSoFar.map((s) => `
              <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;font-size:12px">
                <span style="font-weight:750;color:#FFFFFF"><span style="color:var(--lime)">#${s.pick}</span> ${escapeHtml(s.selection.name)} <span style="color:var(--muted)">(${s.selection.pos} • Age ${s.selection.age})</span></span>
                <span style="display:flex;gap:4px"><span class="ovr-chip">${s.selection.ovr}</span><span class="pot-chip">${s.selection.pot}P</span></span>
              </div>`).join('')}
          </div>
        </div>` : ''}
    </div>`;

  // Segmented tabs: Available Prospects vs Live Draft Board
  const tabBar = `
    <div class="subtabs" id="draft-room-tabs">
      <button type="button" class="subtab-btn ${activeTab === 'avail' ? 'active' : ''}" id="btn-draft-tab-avail" data-action="set-draft-tab" data-tab="avail">Available (${avail.length})</button>
      <button type="button" class="subtab-btn ${activeTab === 'board' ? 'active' : ''}" id="btn-draft-tab-board" data-action="set-draft-tab" data-tab="board">Draft Order (${dr.currentPickIndex}/60)</button>
    </div>`;

  let bodyCard = '';
  if (activeTab === 'avail') {
    let list = avail.filter((p) => posFilter === 'ALL' || p.pos === posFilter);
    if (sortMode === 'scouted') {
      list.sort((a, b) => (b.scoutLevel - a.scoutLevel) || (a.mockRank - b.mockRank));
    } else if (sortMode === 'pot') {
      list.sort((a, b) => {
        const da = getProspectScoutDisplay(a);
        const db = getProspectScoutDisplay(b);
        return ((db.potLo + db.potHi) - (da.potLo + da.potHi)) || (a.mockRank - b.mockRank);
      });
    } else {
      list.sort((a, b) => a.mockRank - b.mockRank);
    }

    bodyCard = `
      <div class="scout-pos-row" style="margin-bottom:6px">
        ${['ALL', ...POSITIONS].map((pos) => `
          <button type="button" class="pill sm ${posFilter === pos ? 'lime' : ''}" data-action="set-draft-pos" data-pos="${pos}">${pos}</button>`).join('')}
      </div>
      <div class="scout-pos-row" style="margin-bottom:10px">
        <span style="font-size:10px;font-weight:800;color:var(--muted);text-transform:uppercase;letter-spacing:0.06em;align-self:center;margin-right:2px">Sort:</span>
        <button type="button" class="pill sm ${sortMode === 'mock' ? 'blue' : ''}" data-action="set-draft-sort" data-sort="mock">Mock Rank</button>
        <button type="button" class="pill sm ${sortMode === 'scouted' ? 'blue' : ''}" data-action="set-draft-sort" data-sort="scouted">Scouted First</button>
        <button type="button" class="pill sm ${sortMode === 'pot' ? 'blue' : ''}" data-action="set-draft-sort" data-sort="pot">Projected POT</button>
      </div>
      <div class="card" id="draft-available-card">
        <div class="card-header">
          <span class="card-title">${icon('scout', 13)} Best Available Prospects</span>
          <span class="pill sm">${list.length} Left</span>
        </div>
        <div class="item-list">
          ${list.slice(0, 28).map((p) => {
            const d = getProspectScoutDisplay(p);
            const flag = getFlagSafe(p.nat);
            const canQuickScout = d.level < MAX_SCOUT_LEVEL && sc.points >= d.nextCost;
            return `
              <div class="draft-prospect-row ${d.isExact ? 'exact' : ''}">
                <div class="scout-rank">#${p.mockRank}</div>
                <div class="scout-info">
                  <div class="scout-name-line">
                    <span class="scout-name">${escapeHtml(p.name)}</span>
                    ${flag ? `<span class="scout-flag">${flag}</span>` : ''}
                    <span class="pill sm">${p.pos}</span>
                    ${d.revealedTag ? renderProfileTagPill(d.profileTag) : ''}
                  </div>
                  <div class="scout-sub">Age ${p.age} • ${escapeHtml(p.archetype)}</div>
                  <div class="scout-meta-row">
                    ${renderScoutPips(d.level)}
                    <span class="scout-range-chip ovr ${d.isExact ? 'exact' : ''}">${d.ovrText} OVR</span>
                    <span class="scout-range-chip pot ${d.isExact ? 'exact' : ''}">${d.potText} POT</span>
                    <span class="pill sm ${d.gradeTone}">${d.grade}</span>
                  </div>
                </div>
                <div class="draft-row-actions">
                  ${onClock ? `
                    <button type="button" class="buy-btn lime-btn" data-action="draft-pick-prospect" data-prospect-id="${escapeHtml(p.id)}">Draft</button>` : ''}
                  ${canQuickScout ? `
                    <button type="button" class="pill sm blue" data-action="scout-prospect" data-prospect-id="${escapeHtml(p.id)}">Scout ${d.nextCost}</button>` : ''}
                </div>
              </div>`;
          }).join('')}
        </div>
      </div>`;
  } else {
    const boardRound = ui.draftBoardRound === 2 ? 2 : 1;
    const shownSlots = dr.slots.filter((s) => s.round === boardRound);
    bodyCard = `
      <div class="subtabs" style="margin-bottom:10px">
        <button type="button" class="subtab-btn ${boardRound === 1 ? 'active' : ''}" data-action="set-draft-board-round" data-round="1">Round 1 (1–30)</button>
        <button type="button" class="subtab-btn ${boardRound === 2 ? 'active' : ''}" data-action="set-draft-board-round" data-round="2">Round 2 (31–60)</button>
      </div>
      <div class="card" id="draft-order-card">
        <div class="card-header">
          <span class="card-title">${icon('ticket', 13)} Live Draft Order • Round ${boardRound}</span>
          <span class="pill sm">${dr.currentPickIndex}/60 Made</span>
        </div>
        <div class="item-list">
          ${shownSlots.map((s) => {
            const isCur = !dr.completed && curSlot && curSlot.pick === s.pick;
            const isMine = s.ownerTeamId === mt.id;
            return `
              <div class="row-item ${isCur ? 'draft-cur-slot' : (isMine ? 'highlight' : '')}">
                <div class="row-info">
                  <div class="row-title">
                    <span style="color:${isCur ? 'var(--lime)' : 'var(--gold)'};font-family:var(--font-rounded)">#${s.pick}</span>
                    <span>${escapeHtml(s.ownerTeamId)}</span>
                    ${s.viaTrade ? `<span class="pill sm blue">via ${escapeHtml(s.origTeamId)}</span>` : ''}
                    ${s.lotteryJump > 0 ? `<span class="pill sm lime">+${s.lotteryJump} Lotto</span>` : ''}
                    ${isCur ? '<span class="pill sm lime">ON CLOCK</span>' : ''}
                  </div>
                  <div class="row-desc">
                    ${s.selection
                      ? `<b style="color:#FFFFFF">${escapeHtml(s.selection.name)}</b> • ${s.selection.pos} • Age ${s.selection.age} • ${escapeHtml(s.selection.archetype || '')}`
                      : (isMine ? 'Your Owned Pick — Pending' : `${escapeHtml(s.ownerTeamName)} — Pending`)}
                  </div>
                </div>
                ${s.selection
                  ? `<span style="display:flex;gap:4px;flex-shrink:0"><span class="ovr-chip">${s.selection.ovr}</span><span class="pot-chip">${s.selection.pot}P</span></span>`
                  : `<span class="pill sm">${isMine ? 'MY PICK' : '—'}</span>`}
              </div>`;
          }).join('')}
        </div>
      </div>`;
  }

  return heroCard + tabBar + bodyCard;
}

/**
 * Clean Draft Recap card shown on the Offseason Free Agency (`draft_fa`) screen
 * after either an auto-simmed Draft (authority locked) or the Interactive Draft Room.
 */
export function renderDraftRecapCard(state) {
  const os = state.offseason;
  if (!os || !Array.isArray(os.draftClass) || os.draftClass.length === 0) return '';
  const p = state.player;
  const topFive = os.draftClass.slice(0, 5);
  const myTeamPicks = os.draftClass.filter((d) => d.ownerTeamId === p.teamId);

  return `
    ${myTeamPicks.length > 0 ? `
      <div class="card" id="draft-recap-myteam">
        <div class="card-header">
          <span class="card-title">${icon('ticket', 13)} ${p.teamId} ${state.seasonYear} Draft Class</span>
          <span class="pill sm gold">${myTeamPicks.length} Selected</span>
        </div>
        <div class="item-list">
          ${myTeamPicks.map((d) => `
            <div class="row-item highlight">
              <div class="row-info">
                <div class="row-title">
                  <span style="color:var(--gold);font-family:var(--font-rounded)">#${d.pick}</span>
                  ${escapeHtml(d.player.name)}
                  ${getFlagSafe(d.player.nat)}
                  ${d.viaTrade ? `<span class="pill sm blue">via ${d.origTeamId}</span>` : ''}
                </div>
                <div class="row-desc">${d.player.pos} • Age ${d.player.age} • ${escapeHtml(d.player.archetype || 'Rookie')} • 4yr Scale</div>
              </div>
              <span style="display:flex;gap:4px"><span class="ovr-chip">${d.player.ovr}</span><span class="pot-chip">${d.player.pot}P</span></span>
            </div>`).join('')}
        </div>
      </div>` : ''}

    <div class="card" id="draft-recap-top5">
      <div class="card-header">
        <span class="card-title">${icon('trophy', 13)} ${state.seasonYear} NBA Draft Recap • Top 5</span>
        <span class="pill sm blue">${os.draftAutoRecap ? 'Auto-Simmed' : 'Draft Room'}</span>
      </div>
      <div class="item-list">
        ${topFive.map((d) => `
          <div class="row-item ${d.ownerTeamId === p.teamId ? 'highlight' : ''}">
            <div class="row-info">
              <div class="row-title">
                <span style="color:${d.pick === 1 ? 'var(--lime)' : 'var(--gold)'};font-family:var(--font-rounded)">#${d.pick}</span>
                ${escapeHtml(d.player.name)}
                <span class="pill sm">${d.ownerTeamId}</span>
                ${d.viaTrade ? `<span class="pill sm blue">via ${d.origTeamId}</span>` : ''}
                ${d.lotteryJump > 0 ? `<span class="pill sm lime">+${d.lotteryJump}</span>` : ''}
              </div>
              <div class="row-desc">${d.player.pos} • Age ${d.player.age} • ${escapeHtml(d.player.archetype || d.ownerTeamName)}</div>
            </div>
            <span style="display:flex;gap:4px"><span class="ovr-chip">${d.player.ovr}</span><span class="pot-chip">${d.player.pot}P</span></span>
          </div>`).join('')}
      </div>
    </div>`;
}
