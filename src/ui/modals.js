import { LUXURY_TAX } from '../data/nbaRosters.js';
import { fmt, escapeHtml } from '../data/badges.js';
import { getPlayerOVR, getTeamOVR, getTeamPayroll } from '../engine/simEngine.js';
import { formatPickLabel } from '../engine/tradeEngine.js';
import { exportStateJson } from '../engine/storage.js';

export function openModal(titleHtml, bodyHtml, footerHtml) {
  const bg = document.getElementById('modal-bg');
  const box = document.getElementById('modal-box');
  box.innerHTML = `
    <div class="modal-title">${titleHtml}</div>
    <div class="modal-body">${bodyHtml}</div>
    ${footerHtml}
  `;
  bg.classList.add('open');
}

export function closeModal() {
  document.getElementById('modal-bg').classList.remove('open');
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

  const qHtml = `
    <table class="q-table">
      <thead><tr><th>TEAM</th><th>Q1</th><th>Q2</th><th>Q3</th><th>Q4</th><th>TOT</th></tr></thead>
      <tbody>
        <tr>
          <td>${escapeHtml(box.a.id)}</td>
          <td>${box.a.q[0]}</td><td>${box.a.q[1]}</td><td>${box.a.q[2]}</td><td>${box.a.q[3]}</td>
          <td style="font-weight:900;color:${box.a.score > box.b.score ? 'var(--gold)' : 'var(--text)'}">${box.a.score}</td>
        </tr>
        <tr>
          <td>${escapeHtml(box.b.id)}</td>
          <td>${box.b.q[0]}</td><td>${box.b.q[1]}</td><td>${box.b.q[2]}</td><td>${box.b.q[3]}</td>
          <td style="font-weight:900;color:${box.b.score > box.a.score ? 'var(--gold)' : 'var(--text)'}">${box.b.score}</td>
        </tr>
      </tbody>
    </table>`;

  const switchHtml = `
    <div class="subtabs" style="margin-bottom:9px">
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
                <td>${escapeHtml(l.name)} <span style="color:var(--muted);font-size:9.5px">${l.pos}</span></td>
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
    </div>`;

  openModal(
    `<span>${escapeHtml(box.label)} • Box Score</span><span class="pill gold">${escapeHtml(box.a.id)} ${box.a.score}-${box.b.score} ${escapeHtml(box.b.id)}</span>`,
    qHtml + switchHtml + tableHtml,
    `<button type="button" class="full-btn" id="btn-close-modal" data-action="close-modal">Close Box Score</button>`
  );
}

export function openTeamInspectorModal(state, teamId) {
  const t = state.league.find((x) => x.id === teamId);
  if (!t) return;
  const pay = getTeamPayroll(state, t);

  const userRow = t.id === state.player.teamId
    ? `<div class="hist-row" style="background:var(--gold-dim);padding:8px 6px;border-radius:8px;margin-bottom:4px">
         <span><b>${escapeHtml(state.player.name)} (YOU)</b> <span style="color:var(--muted)">(${state.player.pos} • ${state.player.age}y)</span></span>
         <span class="pill gold">${getPlayerOVR(state)} OVR</span>
       </div>`
    : '';

  const rows = t.roster.map((p, i) => `
    <div class="hist-row">
      <span><span style="color:var(--muted);font-size:10px">${i < 5 ? '★ ' : '  '}</span><b>${escapeHtml(p.name)}</b> <span style="color:var(--muted)">(${p.pos} • ${p.age}y)</span></span>
      <span style="display:flex;gap:4px;align-items:center">
        <span class="row-lvl">${p.ovr}</span>
        <span class="row-pot">${p.pot}P</span>
      </span>
    </div>`).join('');

  const picksHtml = (t.picks && t.picks.length > 0)
    ? `<div style="margin-bottom:8px;display:flex;gap:4px;flex-wrap:wrap">
         ${t.picks.map((pk) => `<span class="pill" style="font-size:9.5px">🎟️ ${escapeHtml(formatPickLabel(pk, t.id))}</span>`).join('')}
       </div>`
    : '';

  openModal(
    `${escapeHtml(t.city)} ${escapeHtml(t.name)} (${t.w}-${t.l})`,
    `<div style="margin-bottom:8px;font-size:11.5px">
       Team OVR: <b style="color:var(--gold)">${Math.round(getTeamOVR(state, t))}</b> • Roster: <b>${t.roster.length + (t.id === state.player.teamId ? 1 : 0)}</b> • Payroll: <b style="color:${pay > LUXURY_TAX ? 'var(--red)' : 'var(--green)'}">$${fmt(pay)}</b>
     </div>${picksHtml}${userRow}${rows}`,
    `<button type="button" class="full-btn" data-action="close-modal">Close</button>`
  );
}

export function openExportModal(state) {
  const jsonText = exportStateJson(state);
  openModal(
    'Export Save Backup (JSON)',
    'Copy or download this JSON backup to restore your career on any device:',
    `<textarea class="modal-textarea" id="exp-area" readonly>${escapeHtml(jsonText)}</textarea>
     <div class="btn-row" style="margin-bottom:8px">
       <button type="button" class="sec-btn" data-action="copy-export">Copy JSON</button>
       <button type="button" class="full-btn" data-action="download-export">Download .json</button>
     </div>
     <button type="button" class="sec-btn" style="width:100%" data-action="close-modal">Close</button>`
  );
}

export function openImportModal() {
  openModal(
    'Import Save Backup',
    'Paste a v4 JSON backup (or legacy v3 save code) below, or choose a .json file:',
    `<input type="file" id="imp-file" accept=".json,application/json,text/plain" style="margin-bottom:8px;font-size:11.5px;color:var(--muted);width:100%" />
     <textarea class="modal-textarea" id="imp-area" placeholder="Paste JSON backup or v3 save code here..."></textarea>
     <div class="btn-row">
       <button type="button" class="sec-btn" data-action="close-modal">Cancel</button>
       <button type="button" class="full-btn" data-action="do-import">Load Save</button>
     </div>`
  );
}

export function openNewCareerModal() {
  openModal(
    'Start New Career?',
    'This erases your current autosave and opens the Player Creator.',
    `<div class="btn-row">
       <button type="button" class="sec-btn" data-action="close-modal">Cancel</button>
       <button type="button" class="sec-btn danger" data-action="reset-career">Reset & Create</button>
     </div>`
  );
}

export function openOfflineEarningsModal(brandName, hrs, earned) {
  openModal(
    `${escapeHtml(brandName)} • Global Sales`,
    `While you were away (${hrs.toFixed(1)} hrs), your label kept moving inventory.<br><br>
     <div style="background:var(--surface-2);padding:12px;border-radius:10px;color:var(--text)">
       💵 Net Profit Collected: <b style="color:var(--green)">+$${fmt(earned)}</b>
     </div>`,
    `<button type="button" class="full-btn" data-action="close-modal">Collect</button>`
  );
}
