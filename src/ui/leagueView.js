import { SALARY_CAP, LUXURY_TAX } from '../data/nbaRosters.js';
import { fmt, escapeHtml } from '../data/badges.js';
import {
  getPlayerOVR,
  getMyTeam,
  getTeamPayroll,
  getPlayerRoleAndMinutes,
  getTeamOVR,
  hasInfluence,
  hasFullControl,
  getStaffCost
} from '../engine/simEngine.js';
import { getConfStandings, getAllMVPCandidates } from '../engine/seasonFlow.js';
import {
  MAX_TRADES_PER_SEASON,
  DUO_WORKOUT_COOLDOWN,
  getPlayerTradeValue,
  getPickTradeValue,
  formatPickLabel,
  evaluateTrade,
  getDuoWorkoutCost,
  previewDuoWorkout
} from '../engine/tradeEngine.js';

function renderDuoWorkoutCard(state, ui) {
  const mt = getMyTeam(state);
  const partnerId = mt.roster.some((p) => p.id === ui.duoPartnerId)
    ? ui.duoPartnerId
    : (mt.roster[0]?.id || '');
  const prev = previewDuoWorkout(state, partnerId);
  if (!prev) return '';

  const p = prev.teammate;
  const statusPill = prev.cooldown === 0
    ? `<span class="pill green" id="duo-status-pill">READY</span>`
    : `<span class="pill accent" id="duo-status-pill">COOLDOWN: ${prev.cooldown}G</span>`;

  const btnText = prev.cooldown > 0
    ? `Cooldown — Play ${prev.cooldown} More Game${prev.cooldown === 1 ? '' : 's'}`
    : (state.cash < prev.cost
      ? `Need $${fmt(prev.cost)} Cash`
      : `Start Duo Workout ($${fmt(prev.cost)})`);

  const teammateOvrLine = prev.isYoung
    ? (prev.willPopTeammateOvr
      ? `<span style="color:var(--green);font-weight:800">OVR ${p.ovr} → ${p.ovr + 1} (+1 OVR!)</span>`
      : `OVR Dev: <b>${prev.curTeammateDev}% → ${Math.min(99, prev.curTeammateDev + prev.youngDevGain)}%</b> (+1 at 100%)`)
    : `<span style="color:var(--muted)">Prime Veteran Mentor</span>`;

  const userSkillLine = prev.curAttrVal >= 99
    ? `<span style="color:var(--gold)">Maxed at 99</span>`
    : (prev.willPopUserAttr
      ? `<span style="color:var(--green);font-weight:800">${escapeHtml(prev.focus.label)} ${prev.curAttrVal} → ${prev.curAttrVal + 1} (+1!)</span>`
      : `${escapeHtml(prev.focus.label)}: <b>+${prev.skillProgGain}%</b> (${prev.curSkillProg}% → ${prev.curSkillProg + prev.skillProgGain}%)`);

  return `
    <div class="card" id="duo-workout-card">
      <div class="card-header">
        <span class="card-title">Duo Workout (Every ${DUO_WORKOUT_COOLDOWN} Games)</span>
        ${statusPill}
      </div>
      <div style="font-size:11.5px;color:var(--muted);line-height:1.4;margin-bottom:10px">
        Pick one teammate to train with. Upgrades your partner's POT & youth OVR progress while giving you targeted skill mastery, Training XP, and Team Chemistry.
      </div>

      <label class="field-lbl" for="duo-partner-select">Choose Workout Partner</label>
      <select class="select-input" id="duo-partner-select" data-action="set-duo-partner" style="margin-bottom:9px">
        ${mt.roster.map((tm) => `
          <option value="${escapeHtml(tm.id)}" ${tm.id === p.id ? 'selected' : ''}>
            ${escapeHtml(tm.name)} (${tm.pos} • Age ${tm.age} • ${tm.ovr} OVR / ${tm.pot} POT • $${fmt(getDuoWorkoutCost(tm))})
          </option>`).join('')}
      </select>

      <div class="duo-preview-grid">
        <div class="duo-preview-box">
          <div class="duo-box-kicker">Partner • ${escapeHtml(p.name)}</div>
          <div class="duo-box-line">
            POT: <b style="color:var(--blue)">${p.pot}${prev.potGain > 0 ? ` → ${prev.projPot} (+${prev.potGain})` : ' (MAX)'}</b>
          </div>
          <div class="duo-box-sub">${teammateOvrLine}</div>
          ${prev.isYoung ? `<div class="progress-track" style="margin:5px 0 0;height:5px"><div class="progress-fill blue" style="width:${prev.curTeammateDev}%"></div></div>` : ''}
        </div>

        <div class="duo-preview-box">
          <div class="duo-box-kicker">You • ${escapeHtml(prev.focus.drill)}</div>
          <div class="duo-box-line">
            <b style="color:var(--blue)">+${prev.tpGain} TP</b> • <b style="color:var(--gold)">+${prev.chemGain} Chem</b>
          </div>
          <div class="duo-box-sub">${userSkillLine}</div>
          <div class="progress-track" style="margin:5px 0 0;height:5px"><div class="progress-fill green" style="width:${prev.curSkillProg}%"></div></div>
        </div>
      </div>

      <button type="button" class="full-btn" id="btn-run-duo-workout" data-action="run-duo-workout" ${prev.canRun ? '' : 'disabled'}>
        ${btnText}
      </button>
    </div>`;
}

function renderTradeMachineCard(state, ui) {
  const ovr = getPlayerOVR(state);
  if (!hasInfluence(state)) {
    return `
      <div class="lock-card">
        <div class="lock-icon">🔒</div>
        <div class="lock-title">GM Trade Machine Locked</div>
        <div class="lock-sub">Build star leverage before the front office lets you bundle players & draft picks in trade proposals.</div>
        <div class="req-list">
          <div class="req-item"><span>Reach <b>85 OVR</b> (or All-Star selection)</span><span class="pill ${ovr >= 85 ? 'green' : 'gold'}">${ovr}/85</span></div>
          <div class="req-item"><span>OR reach <b>Season 4</b> veteran status</span><span class="pill">Yr ${state.seasonNum}/4</span></div>
        </div>
        <div style="font-size:11px;color:var(--muted)">Unlocks: <b>Multi-Asset Player + 3-Year Draft Pick Trade Machine</b></div>
      </div>`;
  }

  const myTeam = getMyTeam(state);
  const otherTeams = state.league.filter((t) => t.id !== myTeam.id);
  const targetId = otherTeams.some((t) => t.id === ui.tradeDraft.targetTeamId)
    ? ui.tradeDraft.targetTeamId
    : otherTeams[0].id;
  const target = state.league.find((t) => t.id === targetId);

  const td = ui.tradeDraft;
  const myPSet = new Set(td.myPlayerIds);
  const myPkSet = new Set(td.myPickIds);
  const otPSet = new Set(td.targetPlayerIds);
  const otPkSet = new Set(td.targetPickIds);

  const evalRes = evaluateTrade(state, {
    targetTeamId: target.id,
    myPlayerIds: td.myPlayerIds,
    myPickIds: td.myPickIds,
    targetPlayerIds: td.targetPlayerIds,
    targetPickIds: td.targetPickIds
  });

  const tradesLeft = Math.max(0, MAX_TRADES_PER_SEASON - state.tradesThisSeason);

  return `
    <div class="card">
      <div class="card-header">
        <span class="card-title">Trade Machine (Players + Picks)</span>
        <span class="pill gold">${tradesLeft} Left</span>
      </div>

      <label class="field-lbl" for="tr-partner-select">Trade Partner</label>
      <select class="select-input" id="tr-partner-select" data-action="set-trade-partner" style="margin-bottom:6px">
        ${otherTeams.map((t) => `
          <option value="${t.id}" ${t.id === target.id ? 'selected' : ''}>
            ${escapeHtml(t.city)} ${escapeHtml(t.name)} (${t.w}-${t.l} • ${Math.round(getTeamOVR(state, t))} OVR • ${(t.picks || []).length} picks)
          </option>`).join('')}
      </select>

      <div class="trade-section-lbl">
        <span>You Send • ${myTeam.id} Players (${td.myPlayerIds.length}/3)</span>
        <span style="color:var(--gold)">Tap to Bundle</span>
      </div>
      <div class="trade-asset-list">
        ${myTeam.roster.map((p) => {
          const sel = myPSet.has(p.id);
          const val = getPlayerTradeValue(p);
          return `
            <button type="button" class="asset-chip ${sel ? 'selected' : ''}" data-action="toggle-trade-asset" data-side="myPlayer" data-id="${escapeHtml(p.id)}">
              <span><b>${escapeHtml(p.name)}</b> <span style="color:var(--muted)">(${p.pos} • ${p.age}y)</span></span>
              <span style="display:flex;gap:4px;align-items:center">
                <span class="row-lvl">${p.ovr}</span>
                <span class="row-pot">${p.pot}P</span>
                <span class="pill" style="font-size:9px">V:${val}</span>
              </span>
            </button>`;
        }).join('')}
      </div>

      <div class="trade-section-lbl">
        <span>You Send • ${myTeam.id} Draft Picks (${td.myPickIds.length}/3)</span>
      </div>
      <div class="pick-grid">
        ${(myTeam.picks || []).map((pk) => {
          const sel = myPkSet.has(pk.id);
          const val = getPickTradeValue(state, pk);
          return `
            <button type="button" class="asset-chip pick-chip ${sel ? 'selected' : ''}" data-action="toggle-trade-asset" data-side="myPick" data-id="${escapeHtml(pk.id)}">
              <span><b>${escapeHtml(formatPickLabel(pk, myTeam.id))}</b></span>
              <span class="pill blue" style="font-size:9px">V:${val}</span>
            </button>`;
        }).join('')}
      </div>

      <div class="trade-section-lbl" style="margin-top:12px">
        <span>You Receive • ${target.id} Players (${td.targetPlayerIds.length}/3)</span>
      </div>
      <div class="trade-asset-list">
        ${target.roster.map((p) => {
          const sel = otPSet.has(p.id);
          const val = getPlayerTradeValue(p);
          return `
            <button type="button" class="asset-chip ${sel ? 'selected' : ''}" data-action="toggle-trade-asset" data-side="targetPlayer" data-id="${escapeHtml(p.id)}">
              <span><b>${escapeHtml(p.name)}</b> <span style="color:var(--muted)">(${p.pos} • ${p.age}y)</span></span>
              <span style="display:flex;gap:4px;align-items:center">
                <span class="row-lvl">${p.ovr}</span>
                <span class="row-pot">${p.pot}P</span>
                <span class="pill" style="font-size:9px">V:${val}</span>
              </span>
            </button>`;
        }).join('')}
      </div>

      <div class="trade-section-lbl">
        <span>You Receive • ${target.id} Draft Picks (${td.targetPickIds.length}/3)</span>
      </div>
      <div class="pick-grid">
        ${(target.picks || []).map((pk) => {
          const sel = otPkSet.has(pk.id);
          const val = getPickTradeValue(state, pk);
          return `
            <button type="button" class="asset-chip pick-chip ${sel ? 'selected' : ''}" data-action="toggle-trade-asset" data-side="targetPick" data-id="${escapeHtml(pk.id)}">
              <span><b>${escapeHtml(formatPickLabel(pk, target.id))}</b></span>
              <span class="pill blue" style="font-size:9px">V:${val}</span>
            </button>`;
        }).join('')}
      </div>

      <div class="trade-summary-bar">
        <div class="trade-meter">
          <span>Offer Val: <b style="color:var(--gold)">${evalRes.myVal}</b></span>
          <span>Target Val: <b style="color:var(--blue)">${evalRes.targetVal}</b></span>
        </div>
        <div style="font-size:11px;font-weight:750;color:${!evalRes.valid ? 'var(--muted)' : (evalRes.willAccept ? 'var(--green)' : 'var(--accent)')}">
          ${escapeHtml(evalRes.valid ? evalRes.verdict : evalRes.reason)}
        </div>
      </div>

      <div class="btn-row">
        <button type="button" class="sec-btn" data-action="clear-trade">Clear Package</button>
        <button type="button" class="full-btn" data-action="propose-trade" ${!evalRes.valid || tradesLeft <= 0 ? 'disabled' : ''}>Propose Trade</button>
      </div>
    </div>`;
}

export function renderLeagueView(state, ui) {
  const subBar = `
    <div class="subtabs">
      <button type="button" class="subtab-btn ${ui.leagueSub === 'standings' ? 'active' : ''}" data-action="set-league-sub" data-sub="standings">Standings</button>
      <button type="button" class="subtab-btn ${ui.leagueSub === 'roster' ? 'active' : ''}" data-action="set-league-sub" data-sub="roster">Roster</button>
      <button type="button" class="subtab-btn ${ui.leagueSub === 'leaders' ? 'active' : ''}" data-action="set-league-sub" data-sub="leaders">MVP Race</button>
      <button type="button" class="subtab-btn ${ui.leagueSub === 'frontoffice' ? 'active' : ''}" data-action="set-league-sub" data-sub="frontoffice">Front Office</button>
    </div>`;

  let body = '';
  if (ui.leagueSub === 'standings') {
    if (state.phase === 'playoffs' && state.playoffs) {
      const rNames = ['First Round', 'Conference Semis', 'Conference Finals', 'NBA Finals'];
      body += `
        <div class="card">
          <div class="card-header">
            <span class="card-title">Playoff Bracket • ${rNames[state.playoffs.round]}</span>
            <span class="pill accent">Best of 7</span>
          </div>
          <div class="item-list">
            ${state.playoffs.series.map((ser) => {
              const mine = ser.a === state.player.teamId || ser.b === state.player.teamId;
              return `
                <div class="series-box ${mine ? 'mine' : ''}">
                  <span><b style="color:var(--muted)">(${ser.sa})</b> ${ser.a}</span>
                  <span style="font-weight:850;color:var(--gold)">${ser.wa} - ${ser.wb}</span>
                  <span>${ser.b} <b style="color:var(--muted)">(${ser.sb})</b></span>
                </div>`;
            }).join('')}
          </div>
        </div>`;
    }

    const list = getConfStandings(state, ui.standingsConf);
    body += `
      <div class="card">
        <div class="card-header">
          <span class="card-title">${ui.standingsConf}ern Conf. (Tap Team)</span>
          <div style="display:flex;gap:5px">
            <button type="button" class="pill ${ui.standingsConf === 'West' ? 'gold' : ''}" data-action="set-standings-conf" data-conf="West">West</button>
            <button type="button" class="pill ${ui.standingsConf === 'East' ? 'gold' : ''}" data-action="set-standings-conf" data-conf="East">East</button>
          </div>
        </div>
        <div class="table-row head">
          <span>#</span><span>Team</span><span style="text-align:center">OVR</span><span style="text-align:right">W-L</span><span style="text-align:right">PCT</span>
        </div>
        ${list.map((t, i) => {
          const mine = t.id === state.player.teamId;
          const pct = ((t.w / Math.max(1, t.w + t.l)) * 100).toFixed(0) + '%';
          const cutClass = i === 5 ? 'playoff-cut' : (i === 9 ? 'playin-cut' : '');
          return `
            <div class="table-row clickable ${mine ? 'mine' : ''} ${cutClass}" data-action="inspect-team" data-team-id="${t.id}">
              <span style="color:var(--muted);font-weight:700">${i + 1}</span>
              <span style="font-weight:${mine ? 800 : 600}">${escapeHtml(t.city)} ${escapeHtml(t.name)}</span>
              <span style="text-align:center;color:var(--gold);font-weight:750">${Math.round(getTeamOVR(state, t))}</span>
              <span style="text-align:right">${t.w}-${t.l}</span>
              <span style="text-align:right;color:var(--muted)">${pct}</span>
            </div>`;
        }).join('')}
        <div class="cut-legend">
          <span><b style="color:var(--green)">---</b> Top 6 Playoff Lock</span>
          <span><b style="color:var(--accent)">---</b> Seeds 7–10 Play-In</span>
        </div>
      </div>`;
  } else if (ui.leagueSub === 'roster') {
    const mt = getMyTeam(state);
    const pay = getTeamPayroll(state, mt);
    const { role, mpg } = getPlayerRoleAndMinutes(state);

    body = `
      <div class="card">
        <div class="card-header">
          <span class="card-title">${escapeHtml(mt.city)} ${escapeHtml(mt.name)} (${mt.roster.length + 1} Men)</span>
          <span class="pill ${pay > LUXURY_TAX ? 'red' : 'green'}">Payroll $${fmt(pay)}</span>
        </div>
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:9px">
          <span style="font-size:11px;color:var(--muted)">Cap: $${fmt(SALARY_CAP)} • Tax: $${fmt(LUXURY_TAX)}</span>
          <button type="button" class="pill blue" data-action="set-league-sub" data-sub="frontoffice">🤝 Duo Workout</button>
        </div>
        <div style="display:flex;gap:5px;flex-wrap:wrap;margin-bottom:10px">
          ${(mt.picks || []).map((pk) => `<span class="pill" style="font-size:9.5px">🎟️ ${escapeHtml(formatPickLabel(pk, mt.id))}</span>`).join('')}
        </div>
        <div class="item-list">
          <div class="row-item alt highlight">
            <div class="row-info">
              <div class="row-title">${escapeHtml(state.player.name)} <span class="pill gold">YOU</span></div>
              <div class="row-desc">${state.player.pos} • ${state.player.age}y • ${role} (${mpg} MPG) • $${fmt(state.player.contract.annual)}/yr</div>
            </div>
            <span class="row-lvl" style="font-size:13px;padding:4px 8px">${getPlayerOVR(state)}</span>
          </div>
          ${mt.roster.map((p, idx) => `
            <div class="row-item alt" style="${idx >= 9 ? 'opacity:0.65' : ''}">
              <div class="row-info">
                <div class="row-title">${idx < 5 ? '★ ' : ''}${escapeHtml(p.name)} <span class="pill" style="font-size:9px">${idx < 5 ? 'START' : (idx < 9 ? 'BENCH' : 'RES')}</span></div>
                <div class="row-desc">${p.pos} • Age ${p.age} • $${fmt(p.salary)}/yr ${p.gp > 0 ? `• ${(p.pts / p.gp).toFixed(1)} PPG` : ''}</div>
              </div>
              <span style="display:flex;gap:4px"><span class="row-lvl">${p.ovr}</span><span class="row-pot">${p.pot}P</span></span>
            </div>`).join('')}
        </div>
      </div>`;
  } else if (ui.leagueSub === 'leaders') {
    const top = getAllMVPCandidates(state).slice(0, 12);
    body = `
      <div class="card">
        <div class="card-header">
          <span class="card-title">NBA MVP Race (${state.seasonYear - 1}-${String(state.seasonYear).slice(2)})</span>
          <span class="pill gold">Top 12</span>
        </div>
        ${top.length === 0 ? `<div style="font-size:12px;color:var(--muted)">Sim games to populate league leaders.</div>` : `
          <div class="item-list">
            ${top.map((p, i) => `
              <div class="row-item alt ${p.isUser ? 'highlight' : ''}">
                <div class="row-info">
                  <div class="row-title"><span style="color:var(--muted)">#${i + 1}</span> ${escapeHtml(p.name)} <span class="pill">${p.team}</span></div>
                  <div class="row-desc">${p.ppg.toFixed(1)} PPG • ${p.rpg.toFixed(1)} RPG • ${p.apg.toFixed(1)} APG</div>
                </div>
                <span class="row-lvl">${p.ovr}</span>
              </div>`).join('')}
          </div>`}
      </div>
      <div class="card">
        <div class="card-header"><span class="card-title">League News Feed</span></div>
        ${state.news.slice(0, 10).map((n) => `<div class="hist-row"><span>${escapeHtml(n)}</span></div>`).join('')}
      </div>`;
  } else {
    // FRONT OFFICE: Duo Workout (always unlocked, 10G cooldown) + Trade Machine + Franchise Staff
    const staffCard = hasFullControl(state)
      ? `<div class="card">
          <div class="card-header"><span class="card-title">Ownership & Franchise Staff</span><span class="pill green">Full Control</span></div>
          <div class="item-list">
            ${[
              { k: 'coach', n: 'Head Coach & Tactics', d: 'Boosts Team OVR & Playoff win rate' },
              { k: 'analytics', n: 'Player Dev & Analytics', d: '+15% Training XP earned per game' },
              { k: 'medical', n: 'Performance & Bio-Lab', d: '+10% Training XP & consistency' }
            ].map((st) => {
              const cost = getStaffCost(state, st.k);
              return `
                <div class="row-item alt">
                  <div class="row-info">
                    <div class="row-title">${st.n} <span class="row-lvl">Lv.${state.staff[st.k]}</span></div>
                    <div class="row-desc">${st.d}</div>
                  </div>
                  <button type="button" class="buy-btn" data-action="buy-staff" data-staff="${st.k}" ${state.cash < cost ? 'disabled' : ''}>$${fmt(cost)}</button>
                </div>`;
            }).join('')}
          </div>
        </div>`
      : `<div class="lock-card" style="padding:14px">
          <div style="font-size:13px;font-weight:800;margin-bottom:4px">🏛️ Minority Ownership Locked</div>
          <div style="font-size:11px;color:var(--muted)">Win <b>1 NBA Ring</b> OR hit <b>90 OVR + $25M Cash</b> to unlock Franchise Staff & Coaching upgrades.</div>
        </div>`;

    body = renderDuoWorkoutCard(state, ui) + renderTradeMachineCard(state, ui) + staffCard;
  }

  return subBar + body;
}
