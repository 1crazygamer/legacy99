import { SALARY_CAP, LUXURY_TAX, SECOND_APRON } from '../data/nbaRosters.js';
import { MAX_STAFF_LEVEL, fmt, escapeHtml } from '../data/badges.js';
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
import {
  getChemistryProfile,
  getActiveRivalry,
  getActiveRivalries,
  RIVALRY_DEMAND_BOOST
} from '../engine/chemistryRivalry.js';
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
import {
  isPlayerInjured,
  isUserSittingOut,
  getLeagueInjuryReport,
  getMedicalStaffBenefits
} from '../engine/injuryEngine.js';
import { icon, renderInjuryBadge } from './icons.js';
import { renderTransactionsHub, renderSignFreeAgentsCard } from './transactionsView.js';

export function renderDuoWorkoutCard(state, ui) {
  const mt = getMyTeam(state);
  const partnerId = mt.roster.some((p) => p.id === ui.duoPartnerId)
    ? ui.duoPartnerId
    : (mt.roster.find((p) => !isPlayerInjured(p))?.id || mt.roster[0]?.id || '');
  const prev = previewDuoWorkout(state, partnerId);
  if (!prev) return '';

  const p = prev.teammate;
  const chem = getChemistryProfile(state.chemistry);
  const duoBonusPct = Math.round((chem.duoTpMult - 1) * 100);
  const statusPill = prev.userOut
    ? `<span class="pill sm red" id="duo-status-pill">INJURED</span>`
    : (prev.cooldown === 0
      ? `<span class="pill sm green" id="duo-status-pill">READY</span>`
      : `<span class="pill sm accent" id="duo-status-pill">COOLDOWN: ${prev.cooldown}G</span>`);

  const btnText = prev.userOut
    ? `Recover from Injury First (${state.player.injury.gamesLeft}G)`
    : (prev.partnerInjured
      ? `${p.name} Is Injured — Pick Healthy Partner`
      : (prev.cooldown > 0
        ? `Cooldown — Play ${prev.cooldown} More Game${prev.cooldown === 1 ? '' : 's'}`
        : (state.cash < prev.cost
          ? `Need $${fmt(prev.cost)} Cash`
          : `Start Duo Workout ($${fmt(prev.cost)})`)));

  const teammateOvrLine = prev.isYoung
    ? (prev.willPopTeammateOvr
      ? `<span style="color:var(--green);font-weight:800">OVR ${p.ovr} → ${p.ovr + 1} (+1 OVR)</span>`
      : `OVR Dev: <b style="color:#FFFFFF">${prev.curTeammateDev}% → ${Math.min(99, prev.curTeammateDev + prev.youngDevGain)}%</b>`)
    : `<span style="color:var(--muted)">Prime Veteran Mentor</span>`;

  const userSkillLine = prev.isAtCap
    ? `<span style="color:var(--gold)">Capped at ${prev.attrCap}</span>`
    : (prev.willPopUserAttr
      ? `<span style="color:var(--green);font-weight:800">${escapeHtml(prev.focus.label)} ${prev.curAttrVal} → ${prev.curAttrVal + 1}</span>`
      : `${escapeHtml(prev.focus.label)}: <b style="color:#FFFFFF">+${prev.skillProgGain}%</b> (${prev.curSkillProg}% → ${prev.curSkillProg + prev.skillProgGain}%)`);

  return `
    <div class="card" id="duo-workout-card">
      <div class="card-header">
        <span class="card-title">${icon('users', 13)} Duo Workout (Every ${DUO_WORKOUT_COOLDOWN}G)</span>
        ${statusPill}
      </div>
      <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;margin-bottom:10px">
        <span style="font-size:12px;color:var(--muted);line-height:1.4;flex:1;min-width:170px">
          Train with one healthy teammate to elevate POT, youth OVR, Training XP, and Chemistry.
        </span>
        <button type="button" class="chem-pill compact" data-action="open-chemistry" style="--chem-hex:${chem.hex};--chem-rgb:${chem.rgb}">
          <span class="chem-dot"></span>
          <span>${chem.name}${duoBonusPct !== 0 ? ` (${duoBonusPct > 0 ? '+' : ''}${duoBonusPct}% XP)` : ''}</span>
        </button>
      </div>

      <label class="field-lbl" for="duo-partner-select">Workout Partner</label>
      <select class="select-input" id="duo-partner-select" data-action="set-duo-partner">
        ${mt.roster.map((tm) => `
          <option value="${escapeHtml(tm.id)}" ${tm.id === p.id ? 'selected' : ''}>
            ${escapeHtml(tm.name)}${isPlayerInjured(tm) ? ` [OUT ${tm.injury.gamesLeft}G]` : ''} (${tm.pos} • Age ${tm.age} • ${tm.ovr} OVR / ${tm.pot} POT • $${fmt(getDuoWorkoutCost(tm))})
          </option>`).join('')}
      </select>

      <div class="duo-split">
        <div class="duo-col">
          <div class="duo-col-kicker">Partner • ${escapeHtml(p.name)} ${isPlayerInjured(p) ? renderInjuryBadge(p.injury, true) : ''}</div>
          <div class="duo-col-val">
            POT <span style="color:var(--sky)">${p.pot}${prev.potGain > 0 ? ` → ${prev.projPot}` : ' MAX'}</span>
          </div>
          <div class="duo-col-sub">${teammateOvrLine}</div>
          ${prev.isYoung ? `<div class="progress-track" style="margin:4px 0 0;height:4px"><div class="progress-fill blue" style="width:${prev.curTeammateDev}%"></div></div>` : ''}
        </div>

        <div class="duo-col">
          <div class="duo-col-kicker">You • ${escapeHtml(prev.focus.drill)}</div>
          <div class="duo-col-val">
            <span style="color:var(--sky)">+${prev.tpGain} TP</span> • <span style="color:var(--lime)">+${prev.chemGain} Chem</span>
          </div>
          <div class="duo-col-sub">${userSkillLine}</div>
          <div class="progress-track" style="margin:4px 0 0;height:4px"><div class="progress-fill green" style="width:${prev.curSkillProg}%"></div></div>
        </div>
      </div>

      <button type="button" class="full-btn" id="btn-run-duo-workout" data-action="run-duo-workout" ${prev.canRun ? '' : 'disabled'}>
        ${btnText}
      </button>
    </div>`;
}

export function renderTradeMachineCard(state, ui) {
  const ovr = getPlayerOVR(state);
  if (!hasInfluence(state)) {
    return `
      <div class="lock-card">
        <div class="lock-icon-wrap">${icon('lock', 22)}</div>
        <div class="lock-title">GM Trade Machine Locked</div>
        <div class="lock-sub">Build star leverage before the front office lets you bundle players & draft picks in trade proposals.</div>
        <div class="req-list">
          <div class="req-item"><span>Reach <b>85 OVR</b> (or All-Star selection)</span><span class="pill sm ${ovr >= 85 ? 'green' : 'gold'}">${ovr}/85</span></div>
          <div class="req-item"><span>OR reach <b>Season 4</b> veteran status</span><span class="pill sm">Yr ${state.seasonNum}/4</span></div>
        </div>
        <div style="font-size:11.5px;color:var(--muted)">Unlocks: <b style="color:#FFFFFF">Multi-Asset Player + 3-Year Draft Pick Trade Machine</b></div>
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
        <span class="card-title">${icon('swap', 13)} Trade Machine (Players + Picks)</span>
        <span class="pill sm gold">${tradesLeft} Left</span>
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
        <span style="color:var(--lime)">Tap to Bundle</span>
      </div>
      <div class="trade-asset-list">
        ${myTeam.roster.map((p) => {
          const sel = myPSet.has(p.id);
          const val = getPlayerTradeValue(p);
          const injured = isPlayerInjured(p);
          return `
            <button type="button" class="asset-chip ${sel ? 'selected' : ''}" data-action="toggle-trade-asset" data-side="myPlayer" data-id="${escapeHtml(p.id)}">
              <span style="display:inline-flex;align-items:center;gap:5px;flex-wrap:wrap;min-width:0">
                <b>${escapeHtml(p.name)}</b>
                <span style="color:var(--muted)">(${p.pos} • $${fmt(p.salary)})</span>
                ${injured ? renderInjuryBadge(p.injury, true) : ''}
              </span>
              <span style="display:flex;gap:4px;align-items:center;flex-shrink:0">
                <span class="ovr-chip">${p.ovr}</span>
                <span class="pot-chip">${p.pot}P</span>
                <span class="pill sm">V:${val}</span>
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
              <span class="pill sm blue">V:${val}</span>
            </button>`;
        }).join('')}
      </div>

      <div class="trade-section-lbl" style="margin-top:14px">
        <span>You Receive • ${target.id} Players (${td.targetPlayerIds.length}/3)</span>
      </div>
      <div class="trade-asset-list">
        ${target.roster.map((p) => {
          const sel = otPSet.has(p.id);
          const val = getPlayerTradeValue(p);
          const injured = isPlayerInjured(p);
          return `
            <button type="button" class="asset-chip ${sel ? 'selected' : ''}" data-action="toggle-trade-asset" data-side="targetPlayer" data-id="${escapeHtml(p.id)}">
              <span style="display:inline-flex;align-items:center;gap:5px;flex-wrap:wrap;min-width:0">
                <b>${escapeHtml(p.name)}</b>
                <span style="color:var(--muted)">(${p.pos} • $${fmt(p.salary)})</span>
                ${injured ? renderInjuryBadge(p.injury, true) : ''}
              </span>
              <span style="display:flex;gap:4px;align-items:center;flex-shrink:0">
                <span class="ovr-chip">${p.ovr}</span>
                <span class="pot-chip">${p.pot}P</span>
                <span class="pill sm">V:${val}</span>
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
              <span class="pill sm blue">V:${val}</span>
            </button>`;
        }).join('')}
      </div>

      <div class="trade-summary-bar">
        <div class="trade-meter">
          <span>Offer Val: <b style="color:var(--gold);font-family:var(--font-rounded)">${evalRes.myVal}</b></span>
          <span>Target Val: <b style="color:var(--sky);font-family:var(--font-rounded)">${evalRes.targetVal}</b></span>
        </div>
        ${typeof evalRes.myPostPayroll === 'number' ? `
          <div style="font-size:11px;color:var(--muted);margin-bottom:6px;display:flex;justify-content:space-between;gap:6px">
            <span>Salary Out/In: <b style="color:#FFFFFF">$${fmt(evalRes.myOutSalary)}</b> / <b style="color:#FFFFFF">$${fmt(evalRes.myInSalary)}</b></span>
            <span>Post Pay: <b style="color:${evalRes.myPostPayroll > SECOND_APRON ? 'var(--red)' : (evalRes.myPostPayroll > LUXURY_TAX ? 'var(--amber)' : 'var(--green)')}">$${fmt(evalRes.myPostPayroll)}</b></span>
          </div>` : ''}
        <div style="font-size:12px;font-weight:750;color:${!evalRes.valid ? 'var(--red)' : (evalRes.willAccept ? 'var(--green)' : 'var(--amber)')}">
          ${escapeHtml(evalRes.valid ? evalRes.verdict : evalRes.reason)}
        </div>
      </div>

      <div class="btn-row">
        <button type="button" class="sec-btn" data-action="clear-trade">Clear Package</button>
        <button type="button" class="full-btn" data-action="propose-trade" ${!evalRes.valid || tradesLeft <= 0 ? 'disabled' : ''}>Propose Trade</button>
      </div>
    </div>`;
}

export function renderRosterCard(state) {
  const mt = getMyTeam(state);
  const pay = getTeamPayroll(state, mt);
  const { role, mpg } = getPlayerRoleAndMinutes(state);
  const userInj = isPlayerInjured(state.player) ? state.player.injury : null;
  const userSitting = isUserSittingOut(state);
  const aiRotationSlots = userSitting ? 10 : 9;
  let healthySlot = 0;

  return `
    <div class="card">
      <div class="card-header">
        <span class="card-title">${escapeHtml(mt.city)} ${escapeHtml(mt.name)} (${mt.roster.length + 1} Men)</span>
        <span class="pill sm ${pay > SECOND_APRON ? 'red' : (pay > LUXURY_TAX ? 'accent' : 'green')}">Payroll $${fmt(pay)}</span>
      </div>
      <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:10px;flex-wrap:wrap">
        <span style="font-size:11px;color:var(--muted)">Cap $${fmt(SALARY_CAP)} • Tax $${fmt(LUXURY_TAX)} • Apron $${fmt(SECOND_APRON)}</span>
        <button type="button" class="pill sm blue" data-action="nav-route" data-route="player-duo">${icon('users', 11)} Duo Workout</button>
      </div>
      <div style="display:flex;gap:5px;flex-wrap:wrap;margin-bottom:12px">
        ${(mt.picks || []).map((pk) => `<span class="pill sm">${icon('ticket', 11)} ${escapeHtml(formatPickLabel(pk, mt.id))}</span>`).join('')}
      </div>
      <div class="item-list">
        <div class="row-item highlight">
          <div class="row-info">
            <div class="row-title">
              ${escapeHtml(state.player.name)}
              <span class="pill sm lime">YOU</span>
              ${userInj ? renderInjuryBadge(userInj, true) : ''}
            </div>
            <div class="row-desc">${state.player.pos} • Age ${state.player.age} • ${userSitting ? `DNP – ${escapeHtml(userInj.name)}` : `${role} (${mpg} MPG)`} • $${fmt(state.player.contract.annual)}/yr</div>
          </div>
          <span class="ovr-chip">${getPlayerOVR(state)}</span>
        </div>
        ${mt.roster.map((p) => {
          const injured = isPlayerInjured(p);
          const slot = injured ? 99 : healthySlot++;
          const tag = injured ? '' : `<span class="pill sm">${slot < 5 ? 'START' : (slot < aiRotationSlots ? 'BENCH' : 'RES')}</span>`;
          return `
          <div class="row-item ${injured || slot >= aiRotationSlots ? 'dim' : ''}">
            <div class="row-info">
              <div class="row-title">
                ${!injured && slot < 5 ? `<span style="color:var(--gold);display:inline-flex">${icon('starFill', 11)}</span>` : ''}
                ${escapeHtml(p.name)}
                ${injured ? renderInjuryBadge(p.injury, true) : tag}
              </div>
              <div class="row-desc">${p.pos} • Age ${p.age} • $${fmt(p.salary)}/yr (${p.yearsLeft || 1}yr)${injured ? ` • ${escapeHtml(p.injury.name)}` : (p.gp > 0 ? ` • ${(p.pts / p.gp).toFixed(1)} PPG` : '')}</div>
            </div>
            <span style="display:flex;gap:4px"><span class="ovr-chip">${p.ovr}</span><span class="pot-chip">${p.pot}P</span></span>
          </div>`;
        }).join('')}
      </div>
    </div>`;
}

export function renderRivalriesCard(state, myTeamOnly = true) {
  const myId = state.player.teamId;
  const list = getActiveRivalries(state, myTeamOnly ? myId : null);
  const title = myTeamOnly ? 'Franchise Rivalries' : 'Career Franchise Rivalries';

  if (list.length === 0) {
    return `
      <div class="card" id="rivalries-card">
        <div class="card-header">
          <span class="card-title">${icon('fire', 13)} ${title}</span>
          <span class="pill sm">None Yet</span>
        </div>
        <div style="font-size:12px;color:var(--muted);line-height:1.45">
          Rivalries forge organically when your team clashes in <b style="color:#FFFFFF">2+ Playoff Series</b>, meets in the <b style="color:#FFFFFF">NBA Finals</b>, or survives a <b style="color:#FFFFFF">Game 7</b>. Rival games unlock <b style="color:var(--amber)">+35% Fans</b>, sharper Chemistry swings, and <b style="color:var(--red)">+25% Arena Demand</b>.
        </div>
      </div>`;
  }

  return `
    <div class="card" id="rivalries-card">
      <div class="card-header">
        <span class="card-title">${icon('fire', 13)} ${title}</span>
        <span class="rivalry-badge sm">${list.length} Active</span>
      </div>
      <div class="item-list">
        ${list.map((riv) => {
          const teamAId = riv.teams.includes(myId) ? myId : riv.teams[0];
          const teamBId = riv.teams.find((x) => x !== teamAId) || riv.teams[1];
          const teamB = state.league.find((t) => t.id === teamBId);
          const hA = (riv.h2h && riv.h2h[teamAId]) || { regW: 0, regL: 0, poW: 0, poL: 0, seriesW: 0, seriesL: 0 };
          const demandPct = Math.round((riv.ticketDemandBoost || RIVALRY_DEMAND_BOOST) * 100);
          const levelCls = riv.intensity >= 3 ? 'rivalry' : (riv.intensity === 2 ? 'red' : 'accent');
          return `
            <div class="rivalry-card-row" data-action="inspect-team" data-team-id="${escapeHtml(teamBId)}">
              <div class="rivalry-row-top">
                <div style="min-width:0">
                  <div style="font-size:14px;font-weight:800;color:#FFFFFF;display:flex;align-items:center;gap:6px;flex-wrap:wrap">
                    <span>${escapeHtml(teamAId)} vs ${escapeHtml(teamB ? `${teamB.city} ${teamB.name}` : teamBId)}</span>
                  </div>
                  <div style="font-size:11px;color:var(--muted);margin-top:2px">
                    ${escapeHtml(riv.originReason || 'Playoff Rivalry')} • ${riv.playoffSeries || 0} Series${riv.finalsMeetings ? ` • ${riv.finalsMeetings} Finals` : ''}${riv.game7s ? ` • ${riv.game7s} G7` : ''}
                  </div>
                </div>
                <span class="${levelCls === 'rivalry' ? 'rivalry-badge sm' : `pill sm ${levelCls}`}">${icon('fire', 10)} ${escapeHtml((riv.levelName || 'Heated').toUpperCase())}</span>
              </div>
              <div class="rivalry-h2h-bar">
                <span>Reg <b style="color:#FFFFFF">${hA.regW}-${hA.regL}</b></span>
                <span>Playoffs <b style="color:#FFFFFF">${hA.poW}-${hA.poL}</b></span>
                <span>Series <b style="color:var(--lime)">${hA.seriesW}-${hA.seriesL}</b></span>
                <span style="margin-left:auto;color:var(--red);font-weight:750">+${demandPct}% Demand</span>
              </div>
            </div>`;
        }).join('')}
      </div>
    </div>`;
}

export function renderRotationTacticsView(state) {
  const mt = getMyTeam(state);
  const { role, mpg } = getPlayerRoleAndMinutes(state);
  const coachLvl = state.staff.coach || 1;
  const teamOvr = Math.round(getTeamOVR(state, mt));
  const chem = getChemistryProfile(state.chemistry);
  const activeCount = Math.min(10, mt.roster.length + 1);

  const tacticsCard = `
    <div class="card hero-card">
      <div class="card-header">
        <span class="card-title">${icon('tactics', 13)} Coaching & Rotation System</span>
        <span class="pill sm blue">Coach Lv.${coachLvl}/${MAX_STAFF_LEVEL}</span>
      </div>
      <div style="font-size:12.5px;color:var(--muted);line-height:1.45;margin-bottom:12px">
        Active 10-man NBA game rotation allocates <b style="color:#FFFFFF">240 total minutes</b> with your player locked into the rotation. Tap Chemistry to inspect active OVR, FG%, APG, and 4Q clutch modifiers.
      </div>
      <div class="fitness-grid-4" style="margin-top:0;margin-bottom:12px">
        <div class="fitness-metric center">
          <span class="fm-label">TEAM OVR</span>
          <span class="fm-val lime">${teamOvr}</span>
        </div>
        <button type="button" class="fitness-metric center chem-metric-btn" data-action="open-chemistry">
          <span class="fm-label">CHEM • TAP</span>
          <span class="fm-val" style="color:${chem.hex}">${chem.rounded}%</span>
        </button>
        <div class="fitness-metric center">
          <span class="fm-label">YOUR MPG</span>
          <span class="fm-val amber">${mpg}</span>
        </div>
        <div class="fitness-metric center">
          <span class="fm-label">ROTATION</span>
          <span class="fm-val">${activeCount}/${mt.roster.length + 1}</span>
        </div>
      </div>
      <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;padding-top:10px;border-top:0.5px solid var(--hairline)">
        <span style="font-size:11.5px;color:var(--muted)">Role: <b style="color:#FFFFFF">${escapeHtml(role)}</b> • <span style="color:${chem.hex};font-weight:750">${chem.name}</span></span>
        <div style="display:flex;gap:6px;flex-wrap:wrap">
          <button type="button" class="pill sm sky" data-action="nav-route" data-route="fo-scouting">${icon('scout', 11)} Scout</button>
          <button type="button" class="pill sm blue" data-action="nav-route" data-route="fo-arena">${icon('arena', 11)} Arena</button>
          <button type="button" class="pill sm green" data-action="nav-route" data-route="fo-staff">${icon('building', 11)} Staff</button>
          <button type="button" class="pill sm gold" data-action="nav-route" data-route="fo-trade">${icon('swap', 11)} Trade</button>
        </div>
      </div>
    </div>`;

  return tacticsCard + renderRosterCard(state);
}

export function renderStaffCard(state) {
  const med = getMedicalStaffBenefits(state.staff?.medical || 1);
  const medDesc = med.level > 1
    ? `Lowers injury risk (-${Math.round(med.riskReduction * 100)}%) & speeds recovery (-${Math.round(med.recoverySpeedup * 100)}%), +5% TP`
    : 'Upgrading lowers injury risk (up to -25%) & speeds recovery (10–25%)';

  return hasFullControl(state)
    ? `<div class="card">
        <div class="card-header"><span class="card-title">${icon('building', 13)} Ownership & Franchise Staff</span><span class="pill sm green">Max Lv.${MAX_STAFF_LEVEL}</span></div>
        <div class="item-list">
          ${[
            { k: 'coach', n: 'Head Coach & Tactics', d: 'Boosts Team OVR & Playoff tactics' },
            { k: 'analytics', n: 'Player Dev & Analytics', d: '+8% Training XP & faster Draft Scouting Points per game' },
            { k: 'medical', n: 'Performance & Bio-Lab', d: medDesc }
          ].map((st) => {
            const lvl = state.staff[st.k] || 1;
            const maxed = lvl >= MAX_STAFF_LEVEL;
            const cost = getStaffCost(state, st.k);
            return `
              <div class="row-item">
                <div class="row-info">
                  <div class="row-title">${st.n} <span class="ovr-chip">Lv.${lvl}/${MAX_STAFF_LEVEL}</span></div>
                  <div class="row-desc">${st.d}</div>
                </div>
                ${maxed
                  ? `<button type="button" class="buy-btn owned" disabled>MAX</button>`
                  : `<button type="button" class="buy-btn lime-btn" data-action="buy-staff" data-staff="${st.k}" ${state.cash < cost ? 'disabled' : ''}>$${fmt(cost)}</button>`}
              </div>`;
          }).join('')}
        </div>
      </div>`
    : `<div class="lock-card" style="padding:18px 16px">
        <div class="lock-icon-wrap" style="width:40px;height:40px;margin-bottom:8px">${icon('building', 18)}</div>
        <div style="font-size:14.5px;font-weight:800;margin-bottom:4px">Minority Ownership Locked</div>
        <div style="font-size:12px;color:var(--muted);line-height:1.45">Win <b style="color:#FFFFFF">1 NBA Ring</b> OR hit <b style="color:#FFFFFF">90 OVR + $25M Cash</b> to unlock Franchise Staff upgrades.</div>
      </div>`;
}

export function renderInjuryReportView(state) {
  const report = getLeagueInjuryReport(state, getPlayerOVR(state));
  const myTeam = getMyTeam(state);
  const myInjuries = report.filter((r) => r.isMyTeam);
  const otherInjuries = report.filter((r) => !r.isMyTeam);
  const med = getMedicalStaffBenefits(state.staff?.medical || 1);

  const summaryCard = `
    <div class="card hero-card" id="league-injury-summary">
      <div class="card-header">
        <span class="card-title" style="color:var(--red)">${icon('medicalCross', 13)} League Injury Report</span>
        <span class="pill sm ${report.length > 0 ? 'red' : 'green'}">${report.length} Out League-Wide</span>
      </div>
      <div class="fitness-grid-4" style="margin-top:0;border-top:none;padding-top:0;grid-template-columns:repeat(3,1fr)">
        <div class="fitness-metric center">
          <span class="fm-label">LEAGUE OUT</span>
          <span class="fm-val" style="color:${report.length > 0 ? 'var(--red)' : 'var(--green)'}">${report.length}</span>
        </div>
        <div class="fitness-metric center">
          <span class="fm-label">${escapeHtml(myTeam.id)} OUT</span>
          <span class="fm-val" style="color:${myInjuries.length > 0 ? 'var(--amber)' : 'var(--green)'}">${myInjuries.length}</span>
        </div>
        <div class="fitness-metric center">
          <span class="fm-label">BIO-LAB</span>
          <span class="fm-val sky">Lv.${med.level}/${MAX_STAFF_LEVEL}</span>
        </div>
      </div>
      <div style="margin-top:10px;padding-top:10px;border-top:0.5px solid var(--hairline);display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">
        <span style="font-size:11.5px;color:var(--muted)">
          ${med.level > 1
            ? `Bio-Lab Bonus: <b style="color:var(--green)">-${Math.round(med.riskReduction * 100)}% Risk</b> • <b style="color:var(--sky)">-${Math.round(med.recoverySpeedup * 100)}% Recovery</b>`
            : 'Bio-Lab Lv.1 Baseline • Upgrade Staff to lower injury risk & recovery time'}
        </span>
        <span style="font-size:11px;color:var(--muted);font-weight:700">Season Total: ${state.seasonInjuriesCount || 0}</span>
      </div>
    </div>`;

  const myRoomCard = `
    <div class="card" id="my-team-injury-card">
      <div class="card-header">
        <span class="card-title">${escapeHtml(myTeam.city)} ${escapeHtml(myTeam.name)} Medical Room</span>
        <span class="pill sm ${myInjuries.length > 0 ? 'red' : 'green'}">${myInjuries.length === 0 ? 'Full Health' : `${myInjuries.length} Injured`}</span>
      </div>
      ${myInjuries.length === 0
        ? `<div style="font-size:12.5px;color:var(--muted)">All ${myTeam.roster.length + 1} players on ${escapeHtml(myTeam.name)} are cleared and available.</div>`
        : `<div class="item-list">
            ${myInjuries.map((entry) => `
              <div class="row-item ${entry.isUser ? 'highlight' : ''}">
                <div class="row-info">
                  <div class="row-title">
                    ${escapeHtml(entry.name)}
                    ${entry.isUser ? '<span class="pill sm lime">YOU</span>' : ''}
                    ${renderInjuryBadge(entry.injury, true)}
                  </div>
                  <div class="row-desc">${entry.pos} • Age ${entry.age} • ${escapeHtml(entry.injury.name)} (${escapeHtml(entry.injury.tierLabel)})</div>
                </div>
                <span class="ovr-chip">${entry.ovr}</span>
              </div>`).join('')}
          </div>`}
    </div>`;

  const leagueListCard = `
    <div class="card" id="league-injury-list-card">
      <div class="card-header">
        <span class="card-title">Around the NBA (${otherInjuries.length})</span>
        <span class="pill sm">Tap Team</span>
      </div>
      ${otherInjuries.length === 0
        ? `<div style="font-size:12.5px;color:var(--muted)">No opposing players are currently on the NBA injury list. Sim games to track league health.</div>`
        : `<div class="item-list">
            ${otherInjuries.map((entry) => `
              <button type="button" class="row-item clickable" style="width:100%;text-align:left;cursor:pointer" data-action="inspect-team" data-team-id="${escapeHtml(entry.teamId)}">
                <div class="row-info">
                  <div class="row-title">
                    <span class="pill sm">${escapeHtml(entry.teamId)}</span>
                    ${escapeHtml(entry.name)}
                    ${renderInjuryBadge(entry.injury, true)}
                  </div>
                  <div class="row-desc">${entry.pos} • Age ${entry.age} • ${escapeHtml(entry.injury.name)} (${escapeHtml(entry.injury.tierLabel)})</div>
                </div>
                <span class="ovr-chip">${entry.ovr}</span>
              </button>`).join('')}
          </div>`}
    </div>`;

  return summaryCard + myRoomCard + leagueListCard;
}

export function renderLeagueView(state, ui) {
  const injCount = getLeagueInjuryReport(state, getPlayerOVR(state)).length;
  const subBar = `
    <div class="subtabs subtabs-scroll">
      <button type="button" class="subtab-btn ${ui.leagueSub === 'standings' ? 'active' : ''}" data-action="set-league-sub" data-sub="standings">Standings</button>
      <button type="button" class="subtab-btn ${ui.leagueSub === 'roster' ? 'active' : ''}" data-action="set-league-sub" data-sub="roster">Roster</button>
      <button type="button" class="subtab-btn ${ui.leagueSub === 'transactions' ? 'active' : ''}" id="sub-league-transactions" data-action="set-league-sub" data-sub="transactions">Transactions</button>
      <button type="button" class="subtab-btn ${ui.leagueSub === 'injuries' ? 'active' : ''}" id="sub-league-injuries" data-action="set-league-sub" data-sub="injuries">Injuries${injCount > 0 ? ` (${injCount})` : ''}</button>
      <button type="button" class="subtab-btn ${ui.leagueSub === 'leaders' ? 'active' : ''}" data-action="set-league-sub" data-sub="leaders">MVP</button>
      <button type="button" class="subtab-btn ${ui.leagueSub === 'frontoffice' ? 'active' : ''}" data-action="set-league-sub" data-sub="frontoffice">Office</button>
    </div>`;

  let body = '';
  if (ui.leagueSub === 'standings') {
    if (state.phase === 'playoffs' && state.playoffs) {
      const rNames = ['First Round', 'Conference Semis', 'Conference Finals', 'NBA Finals'];
      body += `
        <div class="card">
          <div class="card-header">
            <span class="card-title">${icon('trophy', 13)} Playoff Bracket • ${rNames[state.playoffs.round]}</span>
            <span class="pill sm accent">Best of 7</span>
          </div>
          <div class="item-list">
            ${state.playoffs.series.map((ser) => {
              const mine = ser.a === state.player.teamId || ser.b === state.player.teamId;
              const isRiv = mine && !!getActiveRivalry(state, ser.a, ser.b);
              return `
                <div class="series-box ${mine ? 'mine' : ''}">
                  <span><b style="color:var(--muted)">(${ser.sa})</b> <b>${ser.a}</b></span>
                  <span style="display:inline-flex;align-items:center;gap:6px">
                    ${isRiv ? `<span class="rivalry-badge sm">${icon('fire', 9)} RIVALRY</span>` : ''}
                    <span style="font-family:var(--font-rounded);font-weight:900;color:var(--lime)">${ser.wa} – ${ser.wb}</span>
                  </span>
                  <span><b>${ser.b}</b> <b style="color:var(--muted)">(${ser.sb})</b></span>
                </div>`;
            }).join('')}
          </div>
        </div>`;
    }

    const list = getConfStandings(state, ui.standingsConf);
    body += `
      <div class="card">
        <div class="card-header">
          <span class="card-title">${ui.standingsConf}ern Conf. • Tap Team</span>
          <div style="display:flex;gap:5px">
            <button type="button" class="pill sm ${ui.standingsConf === 'West' ? 'lime' : ''}" data-action="set-standings-conf" data-conf="West">West</button>
            <button type="button" class="pill sm ${ui.standingsConf === 'East' ? 'lime' : ''}" data-action="set-standings-conf" data-conf="East">East</button>
          </div>
        </div>
        <div class="table-row head">
          <span>#</span><span>Team</span><span style="text-align:center">OVR</span><span style="text-align:right">W-L</span><span style="text-align:right">PCT</span>
        </div>
        ${list.map((t, i) => {
          const mine = t.id === state.player.teamId;
          const isRiv = !mine && !!getActiveRivalry(state, state.player.teamId, t.id);
          const pct = ((t.w / Math.max(1, t.w + t.l)) * 100).toFixed(0) + '%';
          const cutClass = i === 5 ? 'playoff-cut' : (i === 9 ? 'playin-cut' : '');
          return `
            <div class="table-row clickable ${mine ? 'mine' : ''} ${cutClass}" data-action="inspect-team" data-team-id="${t.id}">
              <span style="color:var(--muted);font-weight:750">${i + 1}</span>
              <span style="font-weight:${mine ? 800 : 600};color:${mine ? '#FFFFFF' : 'var(--text-2)'};white-space:nowrap;overflow:hidden;text-overflow:ellipsis;display:inline-flex;align-items:center;gap:5px">
                <span style="overflow:hidden;text-overflow:ellipsis">${escapeHtml(t.city)} ${escapeHtml(t.name)}</span>
                ${isRiv ? `<span class="rivalry-badge xs">${icon('fire', 9)} RIVAL</span>` : ''}
              </span>
              <span style="text-align:center;color:var(--gold);font-family:var(--font-rounded);font-weight:800">${Math.round(getTeamOVR(state, t))}</span>
              <span style="text-align:right;font-weight:700">${t.w}-${t.l}</span>
              <span style="text-align:right;color:var(--muted)">${pct}</span>
            </div>`;
        }).join('')}
        <div class="cut-legend">
          <span><b style="color:var(--green)">---</b> Top 6 Playoff Lock</span>
          <span><b style="color:var(--amber)">---</b> Seeds 7–10 Play-In</span>
        </div>
      </div>
      ${renderRivalriesCard(state, true)}`;
  } else if (ui.leagueSub === 'roster') {
    body = renderRosterCard(state);
  } else if (ui.leagueSub === 'transactions') {
    body = renderTransactionsHub(state, ui);
  } else if (ui.leagueSub === 'injuries') {
    body = renderInjuryReportView(state);
  } else if (ui.leagueSub === 'leaders') {
    const top = getAllMVPCandidates(state).slice(0, 12);
    body = `
      <div class="card">
        <div class="card-header">
          <span class="card-title">${icon('crown', 13)} NBA MVP Race (${state.seasonYear - 1}-${String(state.seasonYear).slice(2)})</span>
          <span class="pill sm gold">Top 12</span>
        </div>
        ${top.length === 0 ? `<div style="font-size:12.5px;color:var(--muted)">Sim games to populate league leaders.</div>` : `
          <div class="item-list">
            ${top.map((p, i) => `
              <div class="row-item ${p.isUser ? 'highlight' : ''}">
                <div class="row-info">
                  <div class="row-title"><span style="color:var(--muted);font-family:var(--font-rounded)">#${i + 1}</span> ${escapeHtml(p.name)} <span class="pill sm">${p.team}</span></div>
                  <div class="row-desc">${p.ppg.toFixed(1)} PPG • ${p.rpg.toFixed(1)} RPG • ${p.apg.toFixed(1)} APG</div>
                </div>
                <span class="ovr-chip">${p.ovr}</span>
              </div>`).join('')}
          </div>`}
      </div>
      <div class="card">
        <div class="card-header"><span class="card-title">${icon('sparkles', 13)} League News Feed</span></div>
        ${state.news.slice(0, 10).map((n) => `<div class="news-row">${escapeHtml(n)}</div>`).join('')}
      </div>`;
  } else {
    body = renderDuoWorkoutCard(state, ui) + renderSignFreeAgentsCard(state, ui) + renderTradeMachineCard(state, ui) + renderStaffCard(state);
  }

  return subBar + body;
}
