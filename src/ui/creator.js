import {
  POSITIONS,
  getArchetypesForPosition,
  getArchetypeSpec,
  getArchetypeCaps,
  getDefaultArchetype,
  calcPlayerOVR
} from '../data/archetypes.js';
import { ATTR_META, BADGES, getBadgeTier, escapeHtml } from '../data/badges.js';
import { NBA_SEED } from '../data/nbaRosters.js';
import { COUNTRIES } from '../data/fiba.js';
import { ATTR_COLORS, icon } from './icons.js';

const ATTR_DISPLAY_ORDER = ['finishing', 'shooting', 'playmaking', 'perimDef', 'intDef', 'athleticism'];

const ZERO_BONUS = () => ({
  shooting: 0, finishing: 0, playmaking: 0, perimDef: 0, intDef: 0, athleticism: 0
});

export function createPlayerCreator(onLaunch) {
  const screenEl = document.getElementById('creator-screen');

  const draft = {
    name: 'Diogo Rocha',
    jersey: '99',
    pos: 'PG',
    nat: 'BRA',
    archetype: getDefaultArchetype('PG').name,
    teamChoice: 'BKN',
    pointsLeft: 15,
    bonus: ZERO_BONUS()
  };

  function getAttrs() {
    const spec = getArchetypeSpec(draft.pos, draft.archetype);
    const out = {};
    for (const k in spec.attrs) {
      out[k] = Math.min(80, spec.attrs[k] + draft.bonus[k]);
    }
    return out;
  }

  function setPos(pos) {
    if (!POSITIONS.includes(pos)) return;
    draft.pos = pos;
    // Enforce position-locked archetype invariant
    draft.archetype = getDefaultArchetype(pos).name;
    draft.pointsLeft = 15;
    draft.bonus = ZERO_BONUS();
    render();
  }

  function setArch(name) {
    const valid = getArchetypesForPosition(draft.pos).some((a) => a.name === name);
    if (!valid) return;
    draft.archetype = name;
    draft.pointsLeft = 15;
    draft.bonus = ZERO_BONUS();
    render();
  }

  function adjust(key, delta) {
    if (delta > 0 && draft.pointsLeft <= 0) return;
    if (delta < 0 && draft.bonus[key] <= 0) return;
    const spec = getArchetypeSpec(draft.pos, draft.archetype);
    const curr = spec.attrs[key] + draft.bonus[key];
    if (delta > 0 && curr >= 80) return;
    draft.bonus[key] += delta;
    draft.pointsLeft -= delta;
    render();
  }

  function launch() {
    const cleanName = (draft.name || 'Diogo Rocha').trim() || 'Diogo Rocha';
    const num = (draft.jersey || '99').trim() || '99';
    let tid = draft.teamChoice;
    if (tid === 'DRAFT') {
      const pool = ['LAC', 'CHA', 'BKN', 'MIL', 'CHI', 'WAS', 'UTA', 'SAC', 'NOP', 'ATL', 'MEM', 'DAL'];
      tid = pool[Math.floor(Math.random() * pool.length)];
    }
    const spec = getArchetypeSpec(draft.pos, draft.archetype);
    onLaunch({
      name: cleanName,
      jersey: num,
      pos: draft.pos,
      nat: draft.nat,
      archetype: spec.name,
      teamId: tid,
      attrs: getAttrs()
    });
    close();
  }

  function open() {
    screenEl.classList.add('open');
    render();
  }

  function close() {
    screenEl.classList.remove('open');
  }

  function render() {
    const attrs = getAttrs();
    const caps = getArchetypeCaps(draft.pos, draft.archetype);
    const maxOvr = calcPlayerOVR(caps, draft.pos);
    const ovr = calcPlayerOVR(attrs, draft.pos);
    const startBadges = BADGES.filter((b) => getBadgeTier(b, attrs) > 0).length;
    const posArchetypes = getArchetypesForPosition(draft.pos);
    const orderedAttrs = ATTR_DISPLAY_ORDER
      .map((k) => ATTR_META.find((m) => m.k === k))
      .filter(Boolean);

    const teamsOptions = `<option value="DRAFT" ${draft.teamChoice === 'DRAFT' ? 'selected' : ''}>Enter NBA Draft (Random Team)</option>` +
      NBA_SEED.map((t) => `<option value="${t.id}" ${draft.teamChoice === t.id ? 'selected' : ''}>${escapeHtml(t.city)} ${escapeHtml(t.name)} (${t.conf})</option>`).join('');

    const natOptions = COUNTRIES.map((c) =>
      `<option value="${c.id}" ${draft.nat === c.id ? 'selected' : ''}>${c.flag} ${escapeHtml(c.name)} (${c.callOvr}+ OVR)</option>`
    ).join('');

    screenEl.innerHTML = `
      <div class="creator-header">
        <div class="creator-logo">LEGACY 99 <span class="pill sm lime">v6.0</span></div>
        <span class="pill sm gold" id="creator-ovr-pill">OVR ${ovr} • Peak ${maxOvr}</span>
      </div>
      <div class="creator-sub">390 Real NBA Players • Coach &amp; GM Mode • Multi-Gen Dynasty • All-Time Records</div>

      <div class="card" style="margin-bottom:12px">
        <div class="card-header">
          <span class="card-title">Prospect Identity</span>
          <span class="pill sm">${draft.pos} • ${startBadges} Badges</span>
        </div>
        <div style="display:grid;grid-template-columns:1fr 78px;gap:8px;margin-bottom:12px">
          <div>
            <label class="field-lbl" for="creator-name-input">Player Name</label>
            <input class="text-input" id="creator-name-input" value="${escapeHtml(draft.name)}" maxlength="22" data-creator-input="name" />
          </div>
          <div>
            <label class="field-lbl" for="creator-jersey-input">Jersey #</label>
            <input class="text-input" id="creator-jersey-input" value="${escapeHtml(draft.jersey)}" maxlength="2" data-creator-input="jersey" />
          </div>
        </div>

        <label class="field-lbl">Position (Locks Curated Archetypes)</label>
        <div class="pos-grid" style="margin-bottom:12px">
          ${POSITIONS.map((p) => `
            <button type="button" class="chip-btn ${draft.pos === p ? 'active' : ''}" data-creator-action="set-pos" data-pos="${p}" id="creator-pos-${p}">${p}</button>
          `).join('')}
        </div>

        <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">
          <div>
            <label class="field-lbl" for="creator-nat-select">Nationality (FIBA)</label>
            <select class="select-input" id="creator-nat-select" data-creator-input="nat">${natOptions}</select>
          </div>
          <div>
            <label class="field-lbl" for="creator-team-select">Starting Franchise</label>
            <select class="select-input" id="creator-team-select" data-creator-input="teamChoice">${teamsOptions}</select>
          </div>
        </div>
      </div>

      <div class="card" style="margin-bottom:12px">
        <div class="card-header">
          <span class="card-title">${draft.pos} Archetypes</span>
          <span class="pill sm lime">${escapeHtml(draft.archetype)}</span>
        </div>
        <div class="arch-grid" id="creator-arch-grid">
          ${posArchetypes.map((a) => `
            <button type="button" class="arch-btn ${draft.archetype === a.name ? 'active' : ''}" data-creator-action="set-arch" data-arch="${escapeHtml(a.name)}">
              <span class="arch-btn-name">${escapeHtml(a.name)}</span>
              <span class="arch-btn-tag">${escapeHtml(a.tagline)}</span>
            </button>
          `).join('')}
        </div>
      </div>

      <div class="card" style="margin-bottom:16px">
        <div class="card-header">
          <span class="card-title">${icon('sliders', 13)} Starter Points & Build Caps</span>
          <span class="pill sm ${draft.pointsLeft > 0 ? 'blue' : 'green'}" id="creator-pts-left">${draft.pointsLeft} pts left</span>
        </div>
        ${orderedAttrs.map((m) => {
          const val = attrs[m.k];
          const cap = caps[m.k] || 95;
          const col = ATTR_COLORS[m.k] || { hex: '#38BDF8' };
          const pct = Math.min(100, Math.max(4, (val / 99) * 100));
          const capPct = Math.min(100, Math.max(pct, (cap / 99) * 100));
          return `
            <div class="creator-alloc-row">
              <div class="attr-main">
                <div class="attr-top-line" style="margin-bottom:5px">
                  <span class="attr-name" style="color:${col.hex}">${escapeHtml(m.label)}</span>
                  <span class="attr-rating" style="color:#FFFFFF">${val}<span style="font-size:11px;font-weight:700;color:var(--muted)">/${cap}</span></span>
                </div>
                <div class="attr-bar-track">
                  <div class="attr-cap-zone" style="width:${capPct}%"></div>
                  <div class="attr-bar-fill" style="width:${pct}%;background:${col.hex}">
                    <span class="attr-cap-marker"></span>
                  </div>
                </div>
              </div>
              <div class="alloc-ctrls">
                <button type="button" class="step-btn" data-creator-action="adjust" data-attr="${m.k}" data-delta="-1" ${draft.bonus[m.k] <= 0 ? 'disabled' : ''}>−</button>
                <button type="button" class="step-btn" data-creator-action="adjust" data-attr="${m.k}" data-delta="1" ${draft.pointsLeft <= 0 || val >= 80 ? 'disabled' : ''}>+</button>
              </div>
            </div>`;
        }).join('')}
      </div>

      <button type="button" class="full-btn" id="creator-launch-btn" data-creator-action="launch">
        ${icon('play', 14)} Start Rookie Season (2026-27)
      </button>
    `;
  }

  // Event delegation bound once
  screenEl.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-creator-action]');
    if (!btn) return;
    const action = btn.dataset.creatorAction;
    if (action === 'set-pos') setPos(btn.dataset.pos);
    else if (action === 'set-arch') setArch(btn.dataset.arch);
    else if (action === 'adjust') adjust(btn.dataset.attr, Number(btn.dataset.delta));
    else if (action === 'launch') launch();
  });

  screenEl.addEventListener('input', (e) => {
    const field = e.target.dataset.creatorInput;
    if (!field) return;
    if (field === 'name') {
      draft.name = e.target.value;
    } else if (field === 'jersey') {
      const cleaned = e.target.value.replace(/[^0-9]/g, '').slice(0, 2);
      draft.jersey = cleaned;
      if (e.target.value !== cleaned) e.target.value = cleaned;
    }
  });

  screenEl.addEventListener('change', (e) => {
    const field = e.target.dataset.creatorInput;
    if (field === 'nat') draft.nat = e.target.value;
    else if (field === 'teamChoice') draft.teamChoice = e.target.value;
  });

  return { open, close, render };
}
