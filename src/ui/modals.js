import { LUXURY_TAX, SECOND_APRON } from '../data/nbaRosters.js';
import { BADGES, TIER_NAMES, getBadgeTier, fmt, escapeHtml } from '../data/badges.js';
import { getPlayerOVR, getTeamOVR, getTeamPayroll } from '../engine/simEngine.js';
import {
  CHEMISTRY_TIERS,
  getChemistryProfile,
  getActiveRivalry,
  RIVALRY_DEMAND_BOOST
} from '../engine/chemistryRivalry.js';
import { formatPickLabel } from '../engine/tradeEngine.js';
import { exportStateJson } from '../engine/storage.js';
import { icon, BADGE_CATEGORIES, ATTR_COLORS, renderBadgeShieldSvg, renderInjuryBadge } from './icons.js';

export function openModal(titleHtml, bodyHtml, footerHtml = '', subtitleHtml = '') {
  const bg = document.getElementById('modal-bg');
  const box = document.getElementById('modal-box');
  box.innerHTML = `
    <div class="sheet-sticky-top">
      <div class="sheet-grabber" aria-hidden="true"></div>
      <div class="modal-title">
        <div class="modal-title-text">
          <span>${titleHtml}</span>
          ${subtitleHtml ? `<span class="modal-subtitle">${subtitleHtml}</span>` : ''}
        </div>
        <button type="button" class="glass-circle-btn" id="btn-close-modal" data-action="close-modal" aria-label="Close">
          ${icon('close', 18)}
        </button>
      </div>
    </div>
    <div class="modal-body">${bodyHtml}</div>
    ${footerHtml}
  `;
  bg.classList.add('open');
  box.scrollTop = 0;
}

export function closeModal() {
  document.getElementById('modal-bg').classList.remove('open');
}

export function openChemistryModal(state) {
  const chem = getChemistryProfile(state.chemistry);
  const drivers = Array.isArray(state.chemDrivers) ? state.chemDrivers : [];
  const streak = state.teamStreak || 0;

  const fmtSigned = (n, suffix = '', decimals = 1) => {
    const num = Number(n);
    if (Math.abs(num) < 0.001) return `0${suffix}`;
    const str = decimals === 0 ? Math.round(num).toString() : num.toFixed(decimals);
    return (num > 0 ? `+${str}` : str) + suffix;
  };

  const fgPctVal = Math.round(chem.fgBonus * 1000) / 10;
  const astPctVal = Math.round((chem.astConvMult - 1) * 100);
  const duoPctVal = Math.round((chem.duoTpMult - 1) * 100);
  const tovDisplay = chem.tovMod === 0 ? 'Baseline' : `${chem.tovMod > 0 ? '+' : ''}${chem.tovMod.toFixed(1)} TOV`;

  const toneFor = (v, invert = false) => {
    const val = invert ? -v : v;
    if (val > 0.001) return 'var(--green)';
    if (val < -0.001) return 'var(--red)';
    return 'var(--text-2)';
  };

  const meterHtml = `
    <div class="chem-sheet-hero">
      <div class="chem-hero-top">
        <div>
          <div class="chem-big-val" style="color:${chem.hex}">${chem.rounded}%</div>
          <div style="font-size:12px;color:var(--muted);margin-top:2px">
            ${streak >= 2 ? `Active Streak: <b style="color:var(--green)">${streak}W</b>` : (streak <= -2 ? `Active Skid: <b style="color:var(--red)">${Math.abs(streak)}L</b>` : 'Locker Room Pulse')}
          </div>
        </div>
        <span class="chem-tier-badge" style="--chem-hex:${chem.hex};--chem-rgb:${chem.rgb}">
          ${escapeHtml(chem.name.toUpperCase())}
        </span>
      </div>

      <div class="chem-meter-wrap">
        <div class="chem-meter-track">
          ${CHEMISTRY_TIERS.map((t) => {
            const widthPct = t.id === 'toxic' ? 40 : (t.id === 'fractured' ? 20 : (t.id === 'neutral' ? 15 : (t.id === 'locked' ? 15 : 10)));
            const isCur = t.id === chem.id;
            return `<span class="chem-meter-seg ${isCur ? 'active' : ''}" style="width:${widthPct}%;background:${t.hex}" title="${t.name} (${t.min}-${t.max}%)"></span>`;
          }).join('')}
          <span class="chem-meter-pin" style="left:${Math.max(2, Math.min(98, chem.rounded))}%"></span>
        </div>
        <div class="chem-meter-labels">
          <span style="color:#FF3B30">Toxic</span>
          <span style="color:#FF9F0A">Fractured</span>
          <span>Neutral</span>
          <span style="color:#30D158">Locked In</span>
          <span style="color:#A6FF00">Brotherhood</span>
        </div>
      </div>

      <div style="font-size:12.5px;color:var(--text-2);line-height:1.45;margin-top:10px">${escapeHtml(chem.summary)}</div>
    </div>`;

  const effectsHtml = `
    <div style="margin-bottom:16px">
      <div class="card-title" style="margin-bottom:9px">${icon('bolt', 13)} Active Gameplay Modifiers</div>
      <div class="chem-effects-grid">
        <div class="chem-fx-cell">
          <span class="fm-label">EFFECTIVE TEAM OVR</span>
          <span class="chem-fx-val" style="color:${toneFor(chem.ovrMod)}">${fmtSigned(chem.ovrMod, ' OVR', 1)}</span>
        </div>
        <div class="chem-fx-cell">
          <span class="fm-label">4Q CLUTCH EDGE</span>
          <span class="chem-fx-val" style="color:${toneFor(chem.clutchMod)}">${fmtSigned(chem.clutchMod, ' PTS', 1)}</span>
        </div>
        <div class="chem-fx-cell">
          <span class="fm-label">TEAM FG% IMPACT</span>
          <span class="chem-fx-val" style="color:${toneFor(fgPctVal)}">${fmtSigned(fgPctVal, '%', 1)}</span>
        </div>
        <div class="chem-fx-cell">
          <span class="fm-label">PASS CONVERSION</span>
          <span class="chem-fx-val" style="color:${toneFor(astPctVal)}">${fmtSigned(astPctVal, '% APG', 0)}</span>
        </div>
        <div class="chem-fx-cell">
          <span class="fm-label">TURNOVER PRESSURE</span>
          <span class="chem-fx-val" style="color:${toneFor(chem.tovMod, true)}">${tovDisplay}</span>
        </div>
        <div class="chem-fx-cell">
          <span class="fm-label">DUO XP & POT GROWTH</span>
          <span class="chem-fx-val" style="color:${toneFor(duoPctVal)}">${fmtSigned(duoPctVal, '%', 0)}${chem.duoPotBonus >= 0.2 ? ' +POT' : ''}</span>
        </div>
      </div>
      <div class="chem-risk-strip">
        <span style="color:var(--muted)">Locker Room Dilemma Risk</span>
        <span class="pill sm ${chem.dilemmaRisk === 'High' ? 'red' : (chem.dilemmaRisk === 'Elevated' ? 'accent' : (chem.dilemmaRisk === 'None' ? 'green' : ''))}">${chem.dilemmaRisk}</span>
      </div>
    </div>`;

  const driversHtml = `
    <div>
      <div class="card-title" style="margin-bottom:8px">${icon('users', 13)} Recent Chemistry Drivers</div>
      ${drivers.length === 0
        ? `<div class="chem-driver-row">
             <span style="color:var(--text-2);font-size:12.5px">Season Baseline • Play games, chain win streaks, or run Duo Workouts</span>
             <span class="pill sm">72%</span>
           </div>`
        : `<div class="item-list" style="gap:6px">
            ${drivers.map((d) => {
              const pos = d.delta > 0;
              const neg = d.delta < 0;
              const valTxt = d.delta === 0
                ? 'RESET'
                : `${pos ? '+' : ''}${Math.abs(d.delta % 1) < 0.05 ? Math.round(d.delta) : d.delta.toFixed(1)}`;
              return `
                <div class="chem-driver-row">
                  <div style="min-width:0">
                    <div style="font-size:13px;font-weight:700;color:#FFFFFF">${escapeHtml(d.label)}</div>
                    <div style="font-size:11px;color:var(--muted)">Season ${d.seasonNum || state.seasonNum}${d.gameDay ? ` • Game ${d.gameDay}` : ''}${d.count > 1 ? ` • ${d.count}x` : ''}</div>
                  </div>
                  <span class="pill sm ${pos ? 'green' : (neg ? 'red' : '')}" style="font-family:var(--font-rounded);font-weight:850">${valTxt}</span>
                </div>`;
            }).join('')}
          </div>`}
    </div>`;

  const footerHtml = `
    <div class="btn-row">
      <button type="button" class="sec-btn" data-action="close-modal">Close</button>
      <button type="button" class="full-btn" data-action="nav-route" data-route="player-duo" data-close-modal="true">${icon('users', 15)} Duo Workouts</button>
    </div>`;

  openModal(
    'Team Chemistry',
    meterHtml + effectsHtml + driversHtml,
    footerHtml,
    `${chem.name} Tier (${chem.rounded}%) • Locker Room Report`
  );
}

export function openBadgeDetailModal(state, badgeId) {
  const badge = BADGES.find((b) => b.id === badgeId);
  if (!badge) return;

  const attrs = state.player.attrs;
  const inheritedId = state.player.inheritedBadgeId || null;
  const isInherited = inheritedId === badge.id;
  const tier = getBadgeTier(badge, attrs, inheritedId);
  const catMeta = BADGE_CATEGORIES.find((c) => c.key === badge.cat) || BADGE_CATEGORIES[0];
  const a1Meta = ATTR_COLORS[badge.attr] || { short: badge.attr.toUpperCase(), hex: '#FFFFFF' };
  const a2Meta = badge.attr2 ? (ATTR_COLORS[badge.attr2] || { short: badge.attr2.toUpperCase(), hex: '#FFFFFF' }) : null;

  const mult = [0, 0.35, 0.65, 1.0, 1.45, 2.0][tier];
  const fxLabels = {
    ppg: (v) => `+${v.toFixed(1)} PPG Impact`,
    rpg: (v) => `+${v.toFixed(1)} RPG Boost`,
    apg: (v) => `+${v.toFixed(1)} APG Boost`,
    spg: (v) => `+${v.toFixed(2)} SPG Boost`,
    bpg: (v) => `+${v.toFixed(2)} BPG Boost`,
    tpm: (v) => `+${v.toFixed(2)} 3PM Volume`,
    fgPct: (v) => `+${(v * 100).toFixed(1)}% Shot Efficiency`,
    tov: (v) => `${v.toFixed(2)} Turnovers`,
    fans: (v) => `+${Math.round(v)} Fans / Game`,
    teamBoost: (v) => `+${v.toFixed(2)} Team OVR Aura`
  };

  const activeBuffs = tier > 0
    ? Object.entries(badge.fx).map(([k, baseVal]) => {
        const scaled = baseVal * mult;
        const label = fxLabels[k] ? fxLabels[k](scaled) : `${k}: ${scaled.toFixed(2)}`;
        return `<span class="pill green">${escapeHtml(label)}</span>`;
      }).join('')
    : `<span class="pill">Locked — Upgrade ${a1Meta.short} to ${badge.req[0]} to activate</span>`;

  const tierRows = [1, 2, 3, 4, 5].map((tIdx) => {
    const req1 = badge.req[tIdx - 1];
    const req2 = badge.attr2 && tIdx >= 4 ? (tIdx === 5 ? badge.req2 : badge.req2 - 6) : null;
    const met1 = (attrs[badge.attr] || 60) >= req1;
    const met2 = req2 ? (attrs[badge.attr2] || 60) >= req2 : true;
    const achieved = tier >= tIdx;
    const reqText = req2
      ? `${a1Meta.short} ${req1} + ${a2Meta.short} ${req2}`
      : `${a1Meta.short} ${req1}`;

    return `
      <div class="badge-tier-row ${achieved ? 'achieved' : ''}">
        <span style="display:inline-flex;align-items:center;gap:8px">
          <span class="tier-tag t${tIdx}">${TIER_NAMES[tIdx]}</span>
          <span style="color:${achieved ? '#FFFFFF' : 'var(--muted)'};font-weight:650">${reqText}</span>
        </span>
        <span style="color:${achieved ? 'var(--green)' : (met1 && met2 ? 'var(--green)' : 'var(--muted-2)')};font-weight:750;display:inline-flex;align-items:center;gap:4px">
          ${achieved ? icon('check', 15) : `${attrs[badge.attr] || 60}/${req1}`}
        </span>
      </div>`;
  }).join('');

  const bodyHtml = `
    <div class="badge-sheet-hero">
      <div style="flex-shrink:0">${renderBadgeShieldSvg(badge.id, tier, 66)}</div>
      <div style="min-width:0;flex:1">
        <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;margin-bottom:5px">
          <span class="pill sm" style="background:rgba(${catMeta.rgb},0.18);color:${catMeta.hex}">${escapeHtml(catMeta.label)}</span>
          <span class="tier-tag t${tier}">${TIER_NAMES[tier]}</span>
          ${isInherited ? `<span class="pill sm gold">LEGACY DNA</span>` : ''}
        </div>
        <div style="font-size:13px;color:var(--text-2);line-height:1.4">${escapeHtml(badge.desc)}</div>
        ${isInherited ? `<div style="font-size:11px;color:var(--gold);margin-top:4px;font-weight:700">Inherited Signature Badge — Guaranteed Silver Tier Floor</div>` : ''}
      </div>
    </div>

    <div style="margin-bottom:14px">
      <div class="card-title" style="margin-bottom:8px">Active On-Court Effects</div>
      <div style="display:flex;flex-wrap:wrap;gap:6px">${activeBuffs}</div>
    </div>

    <div>
      <div class="card-title" style="margin-bottom:8px">Tier Requirements</div>
      <div class="badge-tier-list">${tierRows}</div>
    </div>`;

  openModal(escapeHtml(badge.name), bodyHtml, '', `${escapeHtml(catMeta.label)} Badge • 2K27 Loadout`);
}

export function openBoxScoreModal(state, boxId, activeSide = null) {
  const box = state.gameLogs.find((g) => g.id === boxId);
  if (!box) return;

  const side = activeSide || (box.userSide === 'B' ? 'b' : 'a');
  const teamObj = box[side] || box.a;

  const totals = teamObj.lines.reduce((acc, l) => {
    acc.min += l.min || 0;
    acc.pts += l.pts || 0;
    acc.reb += l.reb || 0;
    acc.ast += l.ast || 0;
    acc.stl += l.stl || 0;
    acc.blk += l.blk || 0;
    acc.fgm += l.fgm || 0;
    acc.fga += l.fga || 0;
    acc.tpm += l.tpm || 0;
    acc.tpa += l.tpa || 0;
    acc.ftm += l.ftm ?? Math.max(0, (l.pts || 0) - ((l.tpm || 0) * 3 + Math.max(0, (l.fgm || 0) - (l.tpm || 0)) * 2));
    acc.tov += l.tov || 0;
    return acc;
  }, { min: 0, pts: 0, reb: 0, ast: 0, stl: 0, blk: 0, fgm: 0, fga: 0, tpm: 0, tpa: 0, ftm: 0, tov: 0 });

  const rivalryBanner = box.isRivalry
    ? `<div class="rivalry-box-banner">
         <span class="rivalry-badge">${icon('fire', 11)} RIVALRY${box.rivalryLevel ? ` • ${escapeHtml(box.rivalryLevel.toUpperCase())}` : ''}</span>
         <span style="font-size:11px;color:var(--text-2);font-weight:650">+35% Fans • +${Math.round((box.ticketDemandBoost || RIVALRY_DEMAND_BOOST) * 100)}% Arena Demand</span>
       </div>`
    : '';

  const qHtml = `
    ${rivalryBanner}
    <table class="q-table">
      <thead><tr><th>TEAM</th><th>Q1</th><th>Q2</th><th>Q3</th><th>Q4</th><th>TOT</th></tr></thead>
      <tbody>
        <tr>
          <td>${escapeHtml(box.a.id)}</td>
          <td>${box.a.q[0]}</td><td>${box.a.q[1]}</td><td>${box.a.q[2]}</td><td>${box.a.q[3]}</td>
          <td style="font-family:var(--font-rounded);font-weight:900;color:${box.a.score > box.b.score ? 'var(--lime)' : 'var(--text)'}">${box.a.score}</td>
        </tr>
        <tr>
          <td>${escapeHtml(box.b.id)}</td>
          <td>${box.b.q[0]}</td><td>${box.b.q[1]}</td><td>${box.b.q[2]}</td><td>${box.b.q[3]}</td>
          <td style="font-family:var(--font-rounded);font-weight:900;color:${box.b.score > box.a.score ? 'var(--lime)' : 'var(--text)'}">${box.b.score}</td>
        </tr>
      </tbody>
    </table>`;

  const switchHtml = `
    <div class="subtabs" style="margin-bottom:10px">
      <button type="button" class="subtab-btn ${side === 'a' ? 'active' : ''}" data-action="open-box" data-box-id="${escapeHtml(box.id)}" data-side="a">${escapeHtml(box.a.name)} (${box.a.score})</button>
      <button type="button" class="subtab-btn ${side === 'b' ? 'active' : ''}" data-action="open-box" data-box-id="${escapeHtml(box.id)}" data-side="b">${escapeHtml(box.b.name)} (${box.b.score})</button>
    </div>`;

  const tableHtml = `
    <div class="box-scroll">
      <table class="box-table">
        <thead>
          <tr><th>PLAYER</th><th>MIN</th><th>PTS</th><th>REB</th><th>AST</th><th>STL</th><th>BLK</th><th>FG</th><th>3P</th><th>FT</th><th>TO</th></tr>
        </thead>
        <tbody>
          ${teamObj.lines.map((l) => {
            const ftm = l.ftm ?? Math.max(0, l.pts - (l.tpm * 3 + Math.max(0, l.fgm - l.tpm) * 2));
            return `
              <tr class="${l.isUser ? 'user-row' : ''}">
                <td>${escapeHtml(l.name)} <span style="color:var(--muted);font-size:10px">${l.pos}</span></td>
                <td>${l.min}</td>
                <td style="font-weight:800">${l.pts}</td>
                <td>${l.reb}</td>
                <td>${l.ast}</td>
                <td>${l.stl}</td>
                <td>${l.blk}</td>
                <td>${l.fgm}-${l.fga}</td>
                <td>${l.tpm}-${l.tpa}</td>
                <td>${ftm}</td>
                <td>${l.tov}</td>
              </tr>`;
          }).join('')}
          <tr class="total-row">
            <td>TOTAL</td>
            <td>${totals.min}</td>
            <td>${totals.pts}</td>
            <td>${totals.reb}</td>
            <td>${totals.ast}</td>
            <td>${totals.stl}</td>
            <td>${totals.blk}</td>
            <td>${totals.fgm}-${totals.fga}</td>
            <td>${totals.tpm}-${totals.tpa}</td>
            <td>${totals.ftm}</td>
            <td>${totals.tov}</td>
          </tr>
        </tbody>
      </table>
    </div>
    ${Array.isArray(teamObj.dnp) && teamObj.dnp.length > 0 ? `
      <div class="box-dnp-strip">
        <span class="box-dnp-label">${icon('medicalCross', 11)} DNP – INJURED</span>
        <span class="box-dnp-names">${teamObj.dnp.map((d) => `${escapeHtml(d.name)} (${escapeHtml(d.injuryName || d.injury || 'Injured')}${d.gamesLeft ? ` • ${d.gamesLeft}G` : ''})`).join(' • ')}</span>
      </div>` : ''}`;

  const titlePrefix = box.isRivalry ? `<span class="rivalry-badge sm" style="margin-right:6px;vertical-align:middle">${icon('fire', 10)} RIVALRY</span>` : '';
  openModal(
    `${titlePrefix}${escapeHtml(box.a.id)} ${box.a.score} – ${box.b.score} ${escapeHtml(box.b.id)}`,
    qHtml + switchHtml + tableHtml,
    '',
    `${escapeHtml(box.label)} • Official Box Score${box.isRivalry && box.rivalryLevel ? ` • ${box.rivalryLevel} Rivalry` : ''}`
  );
}

export function openTeamInspectorModal(state, teamId) {
  const t = state.league.find((x) => x.id === teamId);
  if (!t) return;
  const pay = getTeamPayroll(state, t);
  const payColor = pay > SECOND_APRON ? 'var(--red)' : (pay > LUXURY_TAX ? 'var(--amber)' : 'var(--green)');
  const riv = t.id !== state.player.teamId ? getActiveRivalry(state, state.player.teamId, t.id) : null;
  const myH2h = riv && riv.h2h ? riv.h2h[state.player.teamId] : null;

  const rivBanner = riv
    ? `<div class="rivalry-box-banner" style="margin-bottom:12px">
         <span class="rivalry-badge">${icon('fire', 11)} ${escapeHtml((riv.levelName || 'Heated').toUpperCase())} RIVALRY</span>
         <span style="font-size:11px;color:var(--text-2);font-weight:650">
           Reg ${myH2h ? `${myH2h.regW}-${myH2h.regL}` : '0-0'} • PO ${myH2h ? `${myH2h.poW}-${myH2h.poL}` : '0-0'}
         </span>
       </div>`
    : '';

  const summaryHtml = `
    ${rivBanner}
    <div class="fitness-grid-4" style="margin-top:0;border-top:none;padding-top:0;margin-bottom:10px;grid-template-columns:repeat(3,1fr)">
      <div class="fitness-metric">
        <span class="fm-label">TEAM OVR</span>
        <span class="fm-val gold">${Math.round(getTeamOVR(state, t))}</span>
      </div>
      <div class="fitness-metric">
        <span class="fm-label">ROSTER</span>
        <span class="fm-val">${t.roster.length + (t.id === state.player.teamId ? 1 : 0)}</span>
      </div>
      <div class="fitness-metric">
        <span class="fm-label">PAYROLL</span>
        <span class="fm-val sm" style="color:${payColor};padding-top:3px">$${fmt(pay)}</span>
      </div>
    </div>`;

  const picksHtml = (t.picks && t.picks.length > 0)
    ? `<div style="margin-bottom:12px;display:flex;gap:5px;flex-wrap:wrap">
         ${t.picks.map((pk) => `<span class="pill sm blue">${icon('ticket', 11)} ${escapeHtml(formatPickLabel(pk, t.id))}</span>`).join('')}
       </div>`
    : '';

  const userInj = state.player.injury && state.player.injury.gamesLeft > 0 ? state.player.injury : null;
  const userRow = t.id === state.player.teamId
    ? `<div class="row-item highlight" style="margin-bottom:6px">
         <div class="row-info">
           <div class="row-title">${escapeHtml(state.player.name)} <span class="pill sm lime">YOU</span> ${userInj ? renderInjuryBadge(userInj, true) : ''}</div>
           <div class="row-desc">${state.player.pos} • Age ${state.player.age} • $${fmt(state.player.contract.annual)}/yr${userInj ? ` • ${escapeHtml(userInj.name)}` : ''}</div>
         </div>
         <span class="ovr-chip">${getPlayerOVR(state)}</span>
       </div>`
    : '';

  let activeRank = 0;
  const rows = `
    <div class="item-list">
      ${t.roster.map((p) => {
        const injured = p.injury && p.injury.gamesLeft > 0;
        const slotIdx = injured ? 99 : activeRank++;
        return `
        <div class="row-item ${injured || slotIdx >= 9 ? 'dim' : ''}" style="padding:9px 12px">
          <div class="row-info">
            <div class="row-title">
              ${!injured && slotIdx < 5 ? `<span style="color:var(--gold);display:inline-flex">${icon('starFill', 11)}</span>` : ''}
              ${escapeHtml(p.name)}
              ${injured ? renderInjuryBadge(p.injury, true) : ''}
            </div>
            <div class="row-desc">${p.pos} • Age ${p.age} • $${fmt(p.salary)}/yr (${p.yearsLeft || 1}yr)${injured ? ` • ${escapeHtml(p.injury.name)}` : ''}</div>
          </div>
          <span style="display:flex;gap:4px;align-items:center">
            <span class="ovr-chip">${p.ovr}</span>
            <span class="pot-chip">${p.pot}P</span>
          </span>
        </div>`;
      }).join('')}
    </div>`;

  openModal(
    `${escapeHtml(t.city)} ${escapeHtml(t.name)}`,
    summaryHtml + picksHtml + userRow + rows,
    '',
    `${t.conf}ern Conference • ${t.w}-${t.l}`
  );
}

export function openExportModal(state) {
  const jsonText = exportStateJson(state);
  openModal(
    'Export Save Backup',
    `<div style="margin-bottom:10px;color:var(--muted)">Copy or download this JSON backup to restore your career on any device.</div>
     <textarea class="modal-textarea" id="exp-area" readonly>${escapeHtml(jsonText)}</textarea>`,
    `<div class="btn-row">
       <button type="button" class="sec-btn" data-action="copy-export">Copy JSON</button>
       <button type="button" class="full-btn" data-action="download-export">${icon('download', 15)} Download .json</button>
     </div>`,
    'JSON Career Archive'
  );
}

export function openImportModal() {
  openModal(
    'Import Save Backup',
    `<div style="margin-bottom:10px;color:var(--muted)">Paste a v4 JSON backup (or legacy v3 code) below, or choose a saved .json file.</div>
     <input type="file" id="imp-file" accept=".json,application/json,text/plain" style="margin-bottom:10px;font-size:12px;color:var(--muted);width:100%" />
     <textarea class="modal-textarea" id="imp-area" placeholder="Paste JSON backup or v3 save code here..."></textarea>`,
    `<div class="btn-row">
       <button type="button" class="sec-btn" data-action="close-modal">Cancel</button>
       <button type="button" class="full-btn" data-action="do-import">${icon('upload', 15)} Load Save</button>
     </div>`,
    'Restore Career Progress'
  );
}

export function openNewCareerModal() {
  openModal(
    'Start New Career?',
    '<div style="color:var(--muted)">This erases your current autosave and opens the Prospect Creator for a fresh rookie career.</div>',
    `<div class="btn-row">
       <button type="button" class="sec-btn" data-action="close-modal">Cancel</button>
       <button type="button" class="sec-btn danger" data-action="reset-career">${icon('refresh', 15)} Reset & Create</button>
     </div>`,
    'Confirm Career Reset'
  );
}

export function openOfflineEarningsModal(brandName, hrs, earned) {
  openModal(
    `${escapeHtml(brandName)} Sales`,
    `<div style="color:var(--muted);margin-bottom:12px">While you were away (${hrs.toFixed(1)} hrs), your fashion label kept moving inventory across global flagships.</div>
     <div class="fitness-metric" style="padding:12px 0;border-top:0.5px solid var(--hairline)">
       <span class="fm-label">NET PROFIT COLLECTED</span>
       <span class="fm-val green">+$${fmt(earned)}</span>
     </div>`,
    `<button type="button" class="full-btn" data-action="close-modal">Collect Earnings</button>`,
    'Offline Brand Revenue'
  );
}
