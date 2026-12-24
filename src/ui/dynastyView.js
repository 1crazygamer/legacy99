/**
 * LEGACY 99 v6.0 — Retirement Ceremony, Head Coach & GM Dashboard,
 * Next-Gen Heir Creator, Family Dynasty Tree & NBA All-Time Records Leaderboard
 */
import {
  POSITIONS,
  getArchetypesForPosition,
  getArchetypeSpec,
  getArchetypeCaps,
  getDefaultArchetype,
  calcPlayerOVR
} from '../data/archetypes.js';
import { ATTR_META, BADGES, resolveDilemmaByRef, fmt, escapeHtml } from '../data/badges.js';
import { COUNTRIES, getCountry } from '../data/fiba.js';
import {
  getPlayerOVR,
  getMyTeam,
  getTeamOVR,
  getNetPayPerGame
} from '../engine/simEngine.js';
import {
  getChemistryProfile,
  getActiveRivalry,
  ensureNextOpponent
} from '../engine/chemistryRivalry.js';
import { ALL_STAR_GAME_DAY, getConfStandings } from '../engine/seasonFlow.js';
import { isPlayerInjured } from '../engine/injuryEngine.js';
import {
  RETIREMENT_MIN_AGE,
  RETIREMENT_MIN_SEASON,
  COACH_DEV_COOLDOWN,
  TACTICAL_SCHEMES,
  SIGNATURE_HEIR_BADGES,
  ALL_TIME_CATEGORIES,
  isCoachMode,
  getCoachScheme,
  getCoachSchemeSynergy,
  getCoachActiveStarters,
  getCoachDevCost,
  canRetire,
  evaluateRetirementCeremony,
  getHeirCreationContext,
  getAllTimeLeaderboard,
  getFamilyDynastySummary
} from '../engine/dynastyEngine.js';
import {
  icon,
  ATTR_COLORS,
  getTeamTheme,
  renderBadgeShieldSvg,
  renderInjuryBadge
} from './icons.js';
import { renderTransactionsHub, renderSignFreeAgentsCard } from './transactionsView.js';
import { renderDraftRoomView, renderDraftRecapCard } from './draftScoutingView.js';

const ATTR_DISPLAY_ORDER = ['finishing', 'shooting', 'playmaking', 'perimDef', 'intDef', 'athleticism'];

// ================================================================
// 1. RETIREMENT CEREMONY VIEW (PATH A: COACH & GM | PATH B: HEIR)
// ================================================================

export function renderRetirementCeremonyView(state) {
  const unlocked = canRetire(state);
  const evalRes = evaluateRetirementCeremony(state);
  const ctx = getHeirCreationContext(state);
  const p = state.player;
  const theme = getTeamTheme(evalRes.primaryTeamId, false);
  const coachMode = isCoachMode(state);

  if (!unlocked) {
    const agePct = Math.min(100, Math.round(((p.age - 19) / (RETIREMENT_MIN_AGE - 19)) * 100));
    const seasonPct = Math.min(100, Math.round((state.seasonNum / RETIREMENT_MIN_SEASON) * 100));
    const bestPct = Math.max(agePct, seasonPct);

    return `
      <div class="card hero-card" id="retirement-locked-card">
        <div class="card-header">
          <span class="card-title">${icon('crown', 13)} Retirement &amp; Multi-Gen Dynasty</span>
          <span class="pill sm">Gen ${evalRes.generation}</span>
        </div>
        <div class="lock-card" style="padding:18px 14px;background:rgba(255,255,255,0.025)">
          <div class="lock-icon-wrap" style="width:46px;height:46px;margin-bottom:10px">${icon('jersey', 22)}</div>
          <div style="font-size:16px;font-weight:850;letter-spacing:-0.02em;margin-bottom:5px">Retirement Ceremony Unlocks Later</div>
          <div style="font-size:12.5px;color:var(--muted);line-height:1.48;margin-bottom:14px">
            Reach <b style="color:#FFFFFF">Age ${RETIREMENT_MIN_AGE}+</b> or <b style="color:#FFFFFF">Season ${RETIREMENT_MIN_SEASON}+</b> to hang up your sneakers, enter <b style="color:var(--sky)">Head Coach &amp; GM Mode</b>, or pass your legacy to a <b style="color:var(--lime)">Next-Gen Heir</b>.
          </div>
          <div style="width:100%;max-width:280px;margin:0 auto 10px">
            <div style="display:flex;justify-content:space-between;font-size:11px;color:var(--muted);margin-bottom:4px">
              <span>Age ${p.age}/${RETIREMENT_MIN_AGE}</span>
              <span>Season ${state.seasonNum}/${RETIREMENT_MIN_SEASON}</span>
            </div>
            <div class="progress-track" style="margin:0"><div class="progress-fill" style="width:${bestPct}%"></div></div>
          </div>
        </div>
      </div>
      ${renderFamilyDynastyTreeCard(state)}`;
  }

  return `
    <div class="card hero-card ceremony-hero" id="retirement-ceremony-card">
      <div class="card-header">
        <span class="card-title">${icon('crown', 13)} Retirement Ceremony • Gen ${evalRes.generation}</span>
        <span class="pill sm ${evalRes.hofTone}" id="ceremony-hof-pill">${escapeHtml(evalRes.hofTier)}</span>
      </div>

      <div class="ceremony-identity">
        <div class="ceremony-jersey-badge" style="--team-hex:${theme.primary};--team-rgb:${theme.rgb}">
          <span class="cjb-num">#${escapeHtml(evalRes.jersey)}</span>
          <span class="cjb-team">${escapeHtml(evalRes.primaryTeamId)}</span>
        </div>
        <div style="min-width:0;flex:1">
          <div class="ceremony-name">${escapeHtml(evalRes.name)}</div>
          <div class="ceremony-meta">
            ${escapeHtml(evalRes.pos)} • ${escapeHtml(evalRes.archetype)} • Age ${evalRes.age} • ${evalRes.seasonsPlayed} Season${evalRes.seasonsPlayed === 1 ? '' : 's'}
          </div>
          <div style="display:flex;gap:5px;flex-wrap:wrap;margin-top:6px">
            <span class="pill sm lime">Peak ${evalRes.peakOvr} OVR</span>
            <span class="pill sm ${evalRes.hofEligible ? 'gold' : 'blue'}">${evalRes.hofEligible ? 'Hall of Fame Inductee' : `HoF Score ${evalRes.hofScore}`}</span>
          </div>
        </div>
      </div>

      <div class="fitness-grid-4">
        <div class="fitness-metric center">
          <span class="fm-label">PPG</span>
          <span class="fm-val lime">${evalRes.ppg}</span>
        </div>
        <div class="fitness-metric center">
          <span class="fm-label">RPG</span>
          <span class="fm-val purple">${evalRes.rpg}</span>
        </div>
        <div class="fitness-metric center">
          <span class="fm-label">APG</span>
          <span class="fm-val amber">${evalRes.apg}</span>
        </div>
        <div class="fitness-metric center">
          <span class="fm-label">GAMES</span>
          <span class="fm-val">${evalRes.gp}</span>
        </div>
      </div>

      <div class="fitness-grid-4">
        <div class="fitness-metric center">
          <span class="fm-label">RINGS</span>
          <span class="fm-val gold">${evalRes.rings + (evalRes.coachStats.rings || 0)}</span>
        </div>
        <div class="fitness-metric center">
          <span class="fm-label">NBA MVP</span>
          <span class="fm-val sky">${evalRes.mvps}</span>
        </div>
        <div class="fitness-metric center">
          <span class="fm-label">FIBA MED</span>
          <span class="fm-val amber">${evalRes.fibaMedals}</span>
        </div>
        <div class="fitness-metric center">
          <span class="fm-label">NET WORTH</span>
          <span class="fm-val sm green" style="padding-top:3px">$${fmt(evalRes.netWorth)}</span>
        </div>
      </div>

      <div class="ceremony-rafters-strip ${evalRes.jerseyRetired ? 'eligible' : ''}">
        <span class="crs-icon" style="color:${evalRes.jerseyRetired ? 'var(--gold)' : 'var(--muted)'}">${icon('jersey', 18)}</span>
        <div style="min-width:0;flex:1">
          <div style="font-size:12.5px;font-weight:800;color:${evalRes.jerseyRetired ? '#FFFFFF' : 'var(--text-2)'}">
            ${evalRes.alreadyRetiredJersey
              ? `Jersey #${escapeHtml(evalRes.jersey)} Retired in ${escapeHtml(evalRes.primaryTeamName)} Rafters`
              : (evalRes.jerseyRetired
                ? `Jersey #${escapeHtml(evalRes.jersey)} Approved for ${escapeHtml(evalRes.primaryTeamName)} Rafters`
                : `Jersey Retirement Pending (${escapeHtml(evalRes.primaryTeamId)})`)}
          </div>
          <div style="font-size:11px;color:var(--muted);margin-top:2px">${escapeHtml(evalRes.jerseyReason)}</div>
        </div>
        <span class="pill sm ${evalRes.jerseyRetired ? 'gold' : ''}">${evalRes.jerseyRetired ? 'RAFTERS' : 'NONE'}</span>
      </div>

      ${evalRes.brandValuation > 0 ? `
        <div style="margin-top:10px;padding-top:10px;border-top:0.5px solid var(--hairline);display:flex;justify-content:space-between;align-items:center;font-size:12px">
          <span style="color:var(--muted)">Fashion Empire (<b style="color:#FFFFFF">${escapeHtml(state.brand.name)}</b>)</span>
          <span style="font-family:var(--font-rounded);font-weight:850;color:var(--gold)">$${fmt(evalRes.brandValuation)} Val</span>
        </div>` : ''}
    </div>

    ${!coachMode ? `
      <div class="card path-card path-coach" id="path-a-coach-card">
        <div class="card-header">
          <span class="card-title" style="color:var(--sky)">${icon('tactics', 13)} Path A • Head Coach &amp; GM Mode</span>
          <span class="pill sm sky">STAY IN LEAGUE</span>
        </div>
        <div style="font-size:12.5px;color:var(--text-2);line-height:1.46;margin-bottom:10px">
          Hang up your sneakers${evalRes.jerseyRetired ? ` (raising #${escapeHtml(evalRes.jersey)} into the Arena rafters)` : ''} and step directly onto the sideline as <b style="color:#FFFFFF">Head Coach &amp; General Manager</b>.
        </div>
        <div class="path-perks-grid">
          <span class="path-perk">${icon('tactics', 12)} 4 Tactical Schemes</span>
          <span class="path-perk">${icon('users', 12)} Full Starting 5 Control</span>
          <span class="path-perk">${icon('scout', 12)} Draft, Trades &amp; FA</span>
          <span class="path-perk">${icon('trophy', 12)} Coach Rings &amp; COTY</span>
        </div>
        <button type="button" class="full-btn blue" id="btn-retire-to-coach" data-action="retire-to-coach">
          ${icon('tactics', 15)} Retire as Player → Head Coach &amp; GM
        </button>
      </div>` : `
      <div class="card path-card path-coach">
        <div class="card-header">
          <span class="card-title" style="color:var(--sky)">${icon('tactics', 13)} Active Head Coach &amp; GM</span>
          <span class="pill sm green">${evalRes.coachStats.wins}-${evalRes.coachStats.losses} • ${evalRes.coachStats.rings} Rings</span>
        </div>
        <div style="font-size:12.5px;color:var(--muted);line-height:1.45;margin-bottom:10px">
          You are currently coaching in the NBA. Continue building your coaching dynasty or retire completely below to pass the torch to <b style="color:#FFFFFF">Gen ${ctx.nextGen}</b>.
        </div>
        <button type="button" class="sec-btn" style="width:100%" data-action="nav-route" data-route="career-hub">
          ${icon('tactics', 14)} Return to Coach Dashboard
        </button>
      </div>`}

    <div class="card path-card path-heir" id="path-b-heir-card">
      <div class="card-header">
        <span class="card-title" style="color:var(--lime)">${icon('tree', 13)} Path B • Next Generation (Gen ${ctx.nextGen} Heir)</span>
        <span class="pill sm lime">${ctx.nextSeasonYear} DRAFT</span>
      </div>
      <div style="font-size:12.5px;color:var(--text-2);line-height:1.46;margin-bottom:10px">
        Retire completely and launch your child's rookie NBA career at <b style="color:#FFFFFF">Age 19</b> inside this exact continuing NBA universe — preserving rosters, rivalries, rafters, and All-Time Records.
      </div>
      <div class="path-perks-grid">
        <span class="path-perk lime">${icon('sliders', 12)} +${ctx.bonusStarterPts} Bonus Start Pts</span>
        <span class="path-perk lime">${icon('starFill', 12)} ${ctx.guaranteedPot}+ POT Ceiling</span>
        <span class="path-perk lime">${icon('shield', 12)} 1 Silver Signature Badge</span>
        <span class="path-perk lime">${icon('brand', 12)} $${fmt(ctx.inheritedCash)} Trust Fund</span>
      </div>
      <button type="button" class="full-btn" id="btn-open-heir-creator" data-action="open-heir-creator">
        ${icon('tree', 15)} Full Retirement → Create Gen ${ctx.nextGen} Heir
      </button>
    </div>`;
}

// ================================================================
// 2. NEXT-GEN HEIR CREATOR VIEW (PATH B)
// ================================================================

export function initHeirDraft(state) {
  const ctx = getHeirCreationContext(state);
  const pos = 'PG';
  return {
    firstName: ctx.defaultFirst,
    surname: ctx.surname,
    jersey: ctx.defaultJersey,
    pos,
    nat: ctx.defaultNat,
    archetype: getDefaultArchetype(pos).name,
    teamChoice: 'DRAFT',
    inheritedBadgeId: SIGNATURE_HEIR_BADGES[0].id,
    pointsLeft: ctx.totalStarterPts,
    totalPts: ctx.totalStarterPts,
    bonus: { shooting: 0, finishing: 0, playmaking: 0, perimDef: 0, intDef: 0, athleticism: 0 }
  };
}

export function getHeirDraftAttrs(draft) {
  const spec = getArchetypeSpec(draft.pos, draft.archetype);
  const out = {};
  for (const k in spec.attrs) {
    out[k] = Math.min(82, spec.attrs[k] + (draft.bonus[k] || 0));
  }
  return out;
}

export function renderHeirCreatorView(state, ui) {
  const ctx = getHeirCreationContext(state);
  if (!ui.heirDraft) {
    ui.heirDraft = initHeirDraft(state);
  }
  const d = ui.heirDraft;
  const attrs = getHeirDraftAttrs(d);
  const baseCaps = getArchetypeCaps(d.pos, d.archetype);
  const boostedCaps = {};
  for (const k in baseCaps) boostedCaps[k] = Math.min(99, baseCaps[k] + ctx.capBonus);
  const ovr = calcPlayerOVR(attrs, d.pos);
  const peakOvr = Math.max(ctx.guaranteedPot, calcPlayerOVR(boostedCaps, d.pos));
  const posArchetypes = getArchetypesForPosition(d.pos);
  const orderedAttrs = ATTR_DISPLAY_ORDER.map((k) => ATTR_META.find((m) => m.k === k)).filter(Boolean);

  const teamOpts = `<option value="DRAFT" ${d.teamChoice === 'DRAFT' ? 'selected' : ''}>Enter ${ctx.nextSeasonYear} NBA Draft Lottery (Weighted)</option>` +
    [...state.league]
      .sort((a, b) => a.city.localeCompare(b.city))
      .map((t) => `<option value="${t.id}" ${d.teamChoice === t.id ? 'selected' : ''}>${escapeHtml(t.city)} ${escapeHtml(t.name)} (OVR ${Math.round(getTeamOVR(state, t))} • ${t.conf})</option>`)
      .join('');

  const natOpts = COUNTRIES.map((c) =>
    `<option value="${c.id}" ${d.nat === c.id ? 'selected' : ''}>${c.flag} ${escapeHtml(c.name)} (${c.callOvr}+ OVR)</option>`
  ).join('');

  return `
    <div class="card hero-card" id="heir-creator-card">
      <div class="card-header">
        <span class="card-title">${icon('tree', 13)} Gen ${ctx.nextGen} Heir Creator</span>
        <span class="pill sm lime" id="heir-ovr-pill">OVR ${ovr} • Peak ${peakOvr}</span>
      </div>
      <div style="font-size:12px;color:var(--muted);line-height:1.45;margin-bottom:12px">
        Inheriting the <b style="color:#FFFFFF">${escapeHtml(ctx.surname)}</b> dynasty from <b style="color:var(--gold)">${escapeHtml(ctx.parentName)}</b> (${escapeHtml(ctx.parentHofTier)}). Entering the continuing <b style="color:#FFFFFF">${ctx.nextSeasonYear - 1}-${String(ctx.nextSeasonYear).slice(2)}</b> NBA season at Age 19.
      </div>

      <div style="display:grid;grid-template-columns:1fr 1fr 68px;gap:8px;margin-bottom:12px">
        <div>
          <label class="field-lbl" for="heir-first-input">First Name</label>
          <input class="text-input" id="heir-first-input" value="${escapeHtml(d.firstName)}" maxlength="14" data-heir-input="firstName" />
        </div>
        <div>
          <label class="field-lbl" for="heir-surname-input">Family Surname</label>
          <input class="text-input" id="heir-surname-input" value="${escapeHtml(d.surname)}" maxlength="14" data-heir-input="surname" />
        </div>
        <div>
          <label class="field-lbl" for="heir-jersey-input">#</label>
          <input class="text-input" id="heir-jersey-input" value="${escapeHtml(d.jersey)}" maxlength="2" data-heir-input="jersey" />
        </div>
      </div>

      <label class="field-lbl">Position (Locks Curated Archetypes)</label>
      <div class="pos-grid" style="margin-bottom:12px">
        ${POSITIONS.map((pos) => `
          <button type="button" class="chip-btn ${d.pos === pos ? 'active' : ''}" id="heir-pos-${pos}" data-action="heir-set-pos" data-pos="${pos}">${pos}</button>
        `).join('')}
      </div>

      <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">
        <div>
          <label class="field-lbl" for="heir-nat-select">Nationality (FIBA)</label>
          <select class="select-input" id="heir-nat-select" data-heir-input="nat">${natOpts}</select>
        </div>
        <div>
          <label class="field-lbl" for="heir-team-select">${ctx.nextSeasonYear} Draft Entry</label>
          <select class="select-input" id="heir-team-select" data-heir-input="teamChoice">${teamOpts}</select>
        </div>
      </div>
    </div>

    <div class="card">
      <div class="card-header">
        <span class="card-title">${d.pos} Archetypes</span>
        <span class="pill sm lime">${escapeHtml(d.archetype)}</span>
      </div>
      <div class="arch-grid">
        ${posArchetypes.map((a) => `
          <button type="button" class="arch-btn ${d.archetype === a.name ? 'active' : ''}" data-action="heir-set-arch" data-arch="${escapeHtml(a.name)}">
            <span class="arch-btn-name">${escapeHtml(a.name)}</span>
            <span class="arch-btn-tag">${escapeHtml(a.tagline)}</span>
          </button>
        `).join('')}
      </div>
    </div>

    <div class="card">
      <div class="card-header">
        <span class="card-title">${icon('shield', 13)} Inherited Silver Signature Badge</span>
        <span class="pill sm gold">TIER 2 FLOOR</span>
      </div>
      <div style="font-size:12px;color:var(--muted);margin-bottom:10px;line-height:1.4">
        Pick one inherited DNA badge that starts unlocked at <b style="color:#FFFFFF">Silver</b> on Day 1 (and upgrades normally to Gold/HOF/Legend).
      </div>
      <div class="heir-badge-grid">
        ${SIGNATURE_HEIR_BADGES.map((b) => {
          const sel = d.inheritedBadgeId === b.id;
          return `
            <button type="button" class="heir-badge-opt ${sel ? 'active' : ''}" id="heir-badge-${b.id}" data-action="heir-set-badge" data-badge-id="${b.id}">
              ${renderBadgeShieldSvg(b.id, 2, 34)}
              <span class="hbo-name">${escapeHtml(b.label)}</span>
              <span class="hbo-cat">${escapeHtml(b.cat)}</span>
            </button>`;
        }).join('')}
      </div>
    </div>

    <div class="card">
      <div class="card-header">
        <span class="card-title">${icon('sliders', 13)} Legacy Starter Points (+${ctx.bonusStarterPts} Bonus)</span>
        <span class="pill sm ${d.pointsLeft > 0 ? 'lime' : ''}" id="heir-pts-left">${d.pointsLeft} / ${d.totalPts} Left</span>
      </div>
      <div class="attr-list">
        ${orderedAttrs.map((m) => {
          const v = attrs[m.k];
          const cap = boostedCaps[m.k];
          const col = ATTR_COLORS[m.k] || { hex: '#38BDF8' };
          const pct = Math.min(100, Math.round((v / 99) * 100));
          return `
            <div class="heir-attr-row">
              <div style="flex:1;min-width:0">
                <div style="display:flex;justify-content:space-between;align-items:baseline;margin-bottom:4px">
                  <span style="font-size:12px;font-weight:750;color:${col.hex}">${escapeHtml(m.label)}</span>
                  <span style="font-family:var(--font-rounded);font-size:13px;font-weight:850">${v} <span style="font-size:10.5px;color:var(--muted)">/ ${cap}</span></span>
                </div>
                <div class="attr-bar-track"><div class="attr-bar-fill" style="width:${pct}%;background:${col.hex}"></div></div>
              </div>
              <div style="display:flex;gap:5px;flex-shrink:0">
                <button type="button" class="step-mini-btn" data-action="heir-adj-attr" data-attr="${m.k}" data-delta="-1" ${(d.bonus[m.k] || 0) <= 0 ? 'disabled' : ''}>-</button>
                <button type="button" class="step-mini-btn plus" data-action="heir-adj-attr" data-attr="${m.k}" data-delta="1" ${d.pointsLeft <= 0 || v >= 82 ? 'disabled' : ''}>+</button>
              </div>
            </div>`;
        }).join('')}
      </div>
    </div>

    <div class="card">
      <div class="card-header">
        <span class="card-title">${icon('brand', 13)} Inherited Dynasty Assets</span>
        <span class="pill sm gold">CARRIES OVER</span>
      </div>
      <div class="fitness-grid-4" style="margin-top:0;border-top:none;padding-top:0;grid-template-columns:repeat(3,1fr)">
        <div class="fitness-metric center">
          <span class="fm-label">TRUST FUND</span>
          <span class="fm-val sm green" style="padding-top:3px">$${fmt(ctx.inheritedCash)}</span>
        </div>
        <div class="fitness-metric center">
          <span class="fm-label">LEGACY FANS</span>
          <span class="fm-val sm amber" style="padding-top:3px">${fmt(ctx.inheritedFans)}</span>
        </div>
        <div class="fitness-metric center">
          <span class="fm-label">BRAND EMPIRE</span>
          <span class="fm-val sm gold" style="padding-top:3px">${ctx.inheritedBrand ? `$${fmt(ctx.inheritedBrand.valuation)}` : 'Ready'}</span>
        </div>
      </div>
      <button type="button" class="hero-sim-cta" style="margin-top:14px" id="btn-launch-heir" data-action="launch-heir">
        ${icon('tree', 15)} Enter ${ctx.nextSeasonYear} NBA Draft as ${escapeHtml(d.firstName || ctx.defaultFirst)} ${escapeHtml(d.surname || ctx.surname)}
      </button>
    </div>`;
}

// ================================================================
// 3. HEAD COACH & GM DASHBOARD (PATH A CAREER HUB)
// ================================================================

function renderCoachLastGameStrip(box) {
  if (!box) return '';
  if (!box.userSide) {
    return `
      <button type="button" class="last-game" data-action="open-box" data-box-id="${escapeHtml(box.id)}">
        <span class="res-badge neutral">${escapeHtml(box.a.id)} ${box.a.score}-${box.b.score} ${escapeHtml(box.b.id)}</span>
        <span style="color:var(--muted);font-size:11.5px;flex:1;text-align:right;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${escapeHtml(box.label)}</span>
        <span style="color:var(--muted);display:inline-flex;align-items:center">${icon('chevronRight', 15)}</span>
      </button>`;
  }
  const myS = box.userSide === 'A' ? box.a : box.b;
  const opS = box.userSide === 'A' ? box.b : box.a;
  const won = myS.score > opS.score;
  const topLine = [...myS.lines].sort((x, y) => y.pts - x.pts)[0];
  const leaderTxt = topLine ? `${topLine.name.split(' ').slice(-1)[0]} ${topLine.pts}P/${topLine.reb}R/${topLine.ast}A` : 'BOX';
  const rivTag = box.isRivalry ? `<span class="rivalry-badge sm">${icon('fire', 10)} RIVALRY</span>` : '';

  return `
    <button type="button" class="last-game" data-action="open-box" data-box-id="${escapeHtml(box.id)}">
      <span class="res-badge ${won ? 'win' : 'loss'}">${won ? 'W' : 'L'} ${myS.score}-${opS.score} ${escapeHtml(opS.id)}</span>
      ${rivTag}
      <span style="color:var(--text-2);font-size:11.5px;font-weight:600;flex:1;text-align:right;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${escapeHtml(leaderTxt)}</span>
      <span style="color:var(--muted);display:inline-flex;align-items:center">${icon('chevronRight', 15)}</span>
    </button>`;
}

export function renderCoachSchemeSelectorCard(state) {
  const activeScheme = getCoachScheme(state);
  const mt = getMyTeam(state);
  const synergy = getCoachSchemeSynergy(state, mt);

  return `
    <div class="card" id="coach-scheme-card">
      <div class="card-header">
        <span class="card-title">${icon('tactics', 13)} Tactical Scheme</span>
        <span class="pill sm" style="color:${activeScheme.color};background:rgba(${activeScheme.rgb},0.16)">+${(activeScheme.ovrMod + synergy).toFixed(1)} OVR Fit</span>
      </div>
      <div class="scheme-grid">
        ${TACTICAL_SCHEMES.map((sc) => {
          const isAct = sc.id === activeScheme.id;
          return `
            <button type="button" class="scheme-tile ${isAct ? 'active' : ''}" id="scheme-${sc.id}" data-action="set-coach-scheme" data-scheme="${sc.id}" style="--sc-hex:${sc.color};--sc-rgb:${sc.rgb}">
              <div class="scheme-top">
                <span class="scheme-name">${escapeHtml(sc.name)}</span>
                ${isAct ? '<span class="scheme-active-dot"></span>' : ''}
              </div>
              <div class="scheme-buffs">${escapeHtml(sc.buffSummary)}</div>
              <div class="scheme-tag">${escapeHtml(sc.tagline)}</div>
            </button>`;
        }).join('')}
      </div>
    </div>`;
}

export function renderCoachLineupCard(state) {
  const mt = getMyTeam(state);
  const starters = getCoachActiveStarters(state, mt);
  const starterIdSet = new Set(starters.map((s) => s.id));
  const sortedRoster = [...mt.roster].sort((a, b) => {
    const aS = starterIdSet.has(a.id) ? 1 : 0;
    const bS = starterIdSet.has(b.id) ? 1 : 0;
    return (bS - aS) || (b.ovr - a.ovr);
  });

  return `
    <div class="card" id="coach-lineup-card">
      <div class="card-header">
        <span class="card-title">${icon('users', 13)} Starting 5 &amp; Rotation (${starters.length}/5)</span>
        <button type="button" class="pill sm sky" id="btn-auto-lineup" data-action="auto-coach-lineup">Auto Best 5</button>
      </div>
      <div style="font-size:11.5px;color:var(--muted);margin-bottom:10px;line-height:1.4">
        Tap any healthy player to promote to the <b style="color:var(--gold)">Starting 5</b> (starter minutes in 240-min box scores).
      </div>
      <div class="item-list">
        ${sortedRoster.map((p, idx) => {
          const injured = isPlayerInjured(p);
          const isStart = !injured && starterIdSet.has(p.id);
          return `
            <button type="button" class="row-item clickable ${isStart ? 'highlight' : ''} ${injured ? 'dim' : ''}" style="width:100%;text-align:left;cursor:pointer" data-action="toggle-coach-starter" data-player-id="${escapeHtml(p.id)}" ${injured ? 'disabled' : ''}>
              <div class="row-info">
                <div class="row-title">
                  ${isStart ? `<span style="color:var(--gold);display:inline-flex">${icon('starFill', 11)}</span>` : ''}
                  ${escapeHtml(p.name)}
                  ${injured ? renderInjuryBadge(p.injury, true) : `<span class="pill sm ${isStart ? 'gold' : ''}">${isStart ? 'STARTER' : (idx < 10 ? 'BENCH' : 'RES')}</span>`}
                </div>
                <div class="row-desc">${p.pos} • Age ${p.age} • $${fmt(p.salary)}/yr${p.gp > 0 ? ` • ${(p.pts / p.gp).toFixed(1)} PPG` : ''}</div>
              </div>
              <span style="display:flex;gap:4px"><span class="ovr-chip">${p.ovr}</span><span class="pot-chip">${p.pot}P</span></span>
            </button>`;
        }).join('')}
      </div>
    </div>`;
}

export function renderCoachDevLabCard(state, ui) {
  const mt = getMyTeam(state);
  const targetId = mt.roster.some((r) => r.id === ui.coachDevTargetId)
    ? ui.coachDevTargetId
    : (mt.roster.find((r) => !isPlayerInjured(r) && r.age <= 25)?.id || mt.roster.find((r) => !isPlayerInjured(r))?.id || mt.roster[0]?.id || '');
  const target = mt.roster.find((r) => r.id === targetId) || mt.roster[0];
  if (!target) return '';

  const cd = state.duoWorkoutCooldown || 0;
  const cost = getCoachDevCost(target);
  const injured = isPlayerInjured(target);
  const canRun = cd === 0 && !injured && state.cash >= cost;

  return `
    <div class="card" id="coach-dev-card">
      <div class="card-header">
        <span class="card-title">${icon('sliders', 13)} Coach Player Development Lab</span>
        <span class="pill sm ${cd === 0 ? 'green' : 'accent'}">${cd === 0 ? 'READY' : `COOLDOWN ${cd}G`}</span>
      </div>
      <div style="font-size:12px;color:var(--muted);line-height:1.45;margin-bottom:10px">
        Invest cash every ${COACH_DEV_COOLDOWN} games to accelerate a player's <b style="color:var(--sky)">POT</b>, boost youth <b style="color:var(--green)">OVR</b> growth, and lift Team Chemistry (+2.5).
      </div>
      <label class="field-lbl" for="coach-dev-select">Target Player</label>
      <select class="select-input" id="coach-dev-select" data-action="set-coach-dev-target">
        ${mt.roster.map((r) => `
          <option value="${escapeHtml(r.id)}" ${r.id === target.id ? 'selected' : ''}>
            ${escapeHtml(r.name)}${isPlayerInjured(r) ? ` [OUT ${r.injury.gamesLeft}G]` : ''} (${r.pos} • Age ${r.age} • ${r.ovr} OVR / ${r.pot} POT • $${fmt(getCoachDevCost(r))})
          </option>`).join('')}
      </select>
      <div class="fitness-grid-4" style="margin:10px 0 12px;grid-template-columns:repeat(3,1fr)">
        <div class="fitness-metric center">
          <span class="fm-label">OVR / POT</span>
          <span class="fm-val sm sky" style="padding-top:3px">${target.ovr} / ${target.pot}</span>
        </div>
        <div class="fitness-metric center">
          <span class="fm-label">DEV PROGRESS</span>
          <span class="fm-val sm lime" style="padding-top:3px">${target.duoDevXp || 0}%</span>
        </div>
        <div class="fitness-metric center">
          <span class="fm-label">LAB COST</span>
          <span class="fm-val sm gold" style="padding-top:3px">$${fmt(cost)}</span>
        </div>
      </div>
      <button type="button" class="full-btn" id="btn-run-coach-dev" data-action="run-coach-dev" data-player-id="${escapeHtml(target.id)}" ${canRun ? '' : 'disabled'}>
        ${injured ? `${escapeHtml(target.name)} Is Injured` : (cd > 0 ? `Cooldown (${cd}G Remaining)` : (state.cash < cost ? `Need $${fmt(cost)} Cash` : `Run Development Session ($${fmt(cost)})`))}
      </button>
    </div>`;
}

function renderCoachOffseasonView(state, ui) {
  const os = state.offseason;
  if (os.step === 'recap') {
    return renderTransactionsHub(state, ui, { isOffseasonRecap: true });
  }
  if (os.step === 'draft_room' && os.draftRoom) {
    return renderDraftRoomView(state, ui);
  }

  const offers = os.coachOffers || [];
  const nextGen = (state.dynasty?.generation || 1) + 1;

  return `
    ${os.needsContract && !os.signed ? `
      <div class="card hero-card" id="coach-offers-card">
        <div class="card-header">
          <span class="card-title">${icon('tactics', 13)} Coaching Contract Offers</span>
          <span class="pill sm accent">Deal Expired</span>
        </div>
        <div style="font-size:12px;color:var(--muted);line-height:1.45;margin-bottom:12px">
          Your Head Coach &amp; GM contract expired. Extend with your current club or take over a new NBA franchise.
        </div>
        <div class="item-list">
          ${offers.map((o, i) => `
            <div class="fa-offer-card">
              <div class="fa-offer-top">
                <div style="min-width:0">
                  <div class="row-title">
                    ${escapeHtml(o.teamName)}
                    <span class="pill sm ${o.tierTone || 'blue'}">${escapeHtml(o.tier)}</span>
                    ${o.isIncumbent ? '<span class="pill sm gold">Extension</span>' : `<span class="pill sm green">${escapeHtml(o.capTag)}</span>`}
                  </div>
                  <div class="row-desc" style="margin-top:3px">Team OVR <b style="color:#FFFFFF">${o.teamOvr}</b> (${escapeHtml(o.record)}) • Core: <b style="color:var(--text-2)">${escapeHtml(o.starTeammates)}</b></div>
                </div>
                <button type="button" class="buy-btn lime-btn" data-action="accept-coach-offer" data-idx="${i}">Accept</button>
              </div>
              <div class="fa-offer-bottom">
                <span>${o.years} Years • Head Coach &amp; GM</span>
                <span style="font-family:var(--font-rounded);font-weight:900;color:var(--green)">$${fmt(o.annual)}/yr</span>
              </div>
            </div>`).join('')}
        </div>
      </div>` : `
      <div class="card hero-card">
        <div class="card-header">
          <span class="card-title">${icon('tactics', 13)} ${state.seasonYear} Coach &amp; GM Offseason</span>
          <span class="pill sm green">${state.coach.contract.yearsLeft} yr(s) left</span>
        </div>
        <div style="font-size:12.5px;color:var(--muted);margin-bottom:12px;line-height:1.45">
          Sign Free Agents below, inspect the Draft Recap, then finalize the summer market to tip off next season — or pass the dynasty to <b style="color:var(--lime)">Gen ${nextGen}</b>.
        </div>
        <div class="btn-row">
          <button type="button" class="full-btn" id="btn-offseason-recap" data-action="finalize-offseason-recap">Finalize Offseason</button>
          <button type="button" class="sec-btn" data-action="open-heir-creator">${icon('tree', 14)} Gen ${nextGen} Heir</button>
        </div>
      </div>`}

    ${renderSignFreeAgentsCard(state, ui)}
    ${renderDraftRecapCard(state)}`;
}

export function renderCoachDashboardView(state, ui, helpers = {}) {
  if (state.phase === 'offseason' && state.offseason) {
    return renderCoachOffseasonView(state, ui);
  }
  if (state.phase === 'allstar' && state.allStar && helpers.renderAllStarView) {
    return helpers.renderAllStarView(state, ui);
  }
  if (state.phase === 'playin' && state.playIn && helpers.renderPlayInView) {
    return helpers.renderPlayInView(state, state.gameLogs[0] || null);
  }

  const mt = getMyTeam(state);
  const cs = state.coach.stats || { wins: 0, losses: 0, rings: 0, coty: 0 };
  const scheme = getCoachScheme(state);
  const seed = getConfStandings(state, mt.conf).findIndex((t) => t.id === mt.id) + 1;
  const seedTone = seed <= 6 ? 'green' : (seed <= 10 ? 'accent' : 'red');
  const chem = getChemistryProfile(state.chemistry);
  const lastBox = state.gameLogs[0] || null;
  const nextGen = (state.dynasty?.generation || 1) + 1;

  // Render active Career / Locker Room Decisions in Coach Mode so simulation never stalls
  let dilemmaHTML = '';
  if (state.pendingDilemma) {
    const d = resolveDilemmaByRef(state.pendingDilemma);
    if (d) {
      const isCrisis = state.pendingDilemma.pool === 'locker';
      dilemmaHTML = `
        <div class="card dilemma-card ${isCrisis ? 'crisis-card' : ''}" id="coach-dilemma-card">
          <div class="decision-tag" style="${isCrisis ? 'color:var(--red)' : ''}">${icon(isCrisis ? 'alert' : 'bolt', 13)} ${escapeHtml(d.tag)}</div>
          <div class="decision-text">${escapeHtml(d.text)}</div>
          <div class="decision-actions">
            <button type="button" class="dec-btn" data-action="resolve-dilemma" data-choice="a">
              <span class="dec-btn-title">${escapeHtml(d.a.label)}</span>
              <span class="dec-btn-fx">${escapeHtml(d.a.fx)}</span>
            </button>
            <button type="button" class="dec-btn" data-action="resolve-dilemma" data-choice="b">
              <span class="dec-btn-title">${escapeHtml(d.b.label)}</span>
              <span class="dec-btn-fx">${escapeHtml(d.b.fx)}</span>
            </button>
          </div>
        </div>`;
    }
  }

  const chemPillHtml = `
    <button type="button" class="chem-pill" id="btn-open-chem" data-action="open-chemistry" style="--chem-hex:${chem.hex};--chem-rgb:${chem.rgb}">
      <span class="chem-dot"></span>
      <span>Chem ${chem.rounded}% • ${chem.name}</span>
      ${icon('chevronRight', 12)}
    </button>`;

  let primaryCard = '';
  if (state.phase === 'playoffs' && state.playoffs) {
    const rNames = ['First Round', 'Conference Semis', 'Conference Finals', 'NBA FINALS'];
    const po = state.playoffs;
    const mySer = po.series.find((x) => x.a === mt.id || x.b === mt.id);
    const poRiv = mySer ? getActiveRivalry(state, mySer.a, mySer.b) : null;
    primaryCard = `
      <div class="card playoff-card" id="coach-playoff-card">
        <div class="card-header">
          <span class="card-title">${icon('tactics', 13)} Coach Playoffs • ${rNames[po.round]}</span>
          ${poRiv
            ? `<span class="rivalry-badge sm">${icon('fire', 10)} RIVALRY</span>`
            : `<span class="pill sm ${mySer ? 'red' : ''}">${mySer ? 'IN CONTENTION' : 'WATCHING'}</span>`}
        </div>
        ${mySer ? `
          <div style="font-family:var(--font-rounded);font-size:20px;font-weight:900;letter-spacing:-0.02em;margin-bottom:8px">
            (${mySer.sa}) ${mySer.a} <span style="color:var(--lime)">${mySer.wa} – ${mySer.wb}</span> ${mySer.b} (${mySer.sb})
          </div>
          <div style="margin-bottom:8px">${chemPillHtml}</div>` : `
          <div style="font-size:12.5px;color:var(--muted);margin-bottom:6px">Eliminated from Playoffs. Sim forward to reach the Draft Room &amp; Free Agency.</div>`}
        ${renderCoachLastGameStrip(lastBox)}
        <div class="sim-grid-3">
          <button type="button" class="sim-pill primary" id="btn-po-game" data-action="sim-playoff" data-mode="game">Sim Game</button>
          <button type="button" class="sim-pill" id="btn-po-round" data-action="sim-playoff" data-mode="round">Sim Round</button>
          <button type="button" class="sim-pill" id="btn-po-all" data-action="sim-playoff" data-mode="all">Sim All</button>
        </div>
      </div>`;
  } else {
    const pct = (state.gameDay / 82) * 100;
    const nextOppId = ensureNextOpponent(state);
    const nextOpp = state.league.find((t) => t.id === nextOppId);
    const nextRiv = nextOpp ? getActiveRivalry(state, mt.id, nextOpp.id) : null;
    const milestoneTxt = !state.allStarDone && state.gameDay < ALL_STAR_GAME_DAY
      ? `All-Star in ${ALL_STAR_GAME_DAY - state.gameDay}G`
      : `${82 - state.gameDay}G to Play-In`;

    primaryCard = `
      <div class="card hero-card" id="coach-dashboard-hero">
        <div class="hero-kicker">
          <span>HEAD COACH &amp; GM • GAME ${Math.min(82, state.gameDay + 1)} OF 82</span>
          <span class="pill sm ${seedTone}" id="career-seed-pill">#${seed} ${mt.conf} (${mt.w}-${mt.l})</span>
        </div>
        <h2 class="hero-title">${escapeHtml(mt.city)} ${escapeHtml(mt.name)}</h2>
        <div class="hero-status-bar">
          ${chemPillHtml}
          <span class="hero-meta-compact">Team <b>${Math.round(getTeamOVR(state, mt))}</b> • <b style="color:${scheme.color}">${escapeHtml(scheme.shortName)}</b></span>
        </div>
        ${nextOpp ? `
          <div class="next-matchup-strip ${nextRiv ? 'rivalry' : ''}">
            <span style="font-size:11.5px;color:var(--text-2);font-weight:650;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">
              Next: <b style="color:#FFFFFF">vs ${escapeHtml(nextOpp.city)} ${escapeHtml(nextOpp.name)}</b> <span style="color:var(--muted)">(${nextOpp.w}-${nextOpp.l})</span>
            </span>
            <span style="display:inline-flex;align-items:center;gap:5px;flex-shrink:0">
              ${nextRiv ? `<span class="rivalry-badge sm">${icon('fire', 10)} RIVALRY</span>` : `<span style="font-size:10.5px;color:var(--muted);font-weight:650">${milestoneTxt}</span>`}
            </span>
          </div>` : ''}
        <div class="progress-track"><div class="progress-fill" style="width:${pct}%"></div></div>

        <button type="button" class="hero-sim-cta" id="btn-sim-1" data-action="sim-games" data-count="1">
          ${icon('play', 14)} ${nextRiv ? `COACH RIVALRY GAME (${nextOpp.id})` : 'SIM NEXT GAME'}
        </button>
        <div class="sim-secondary-row">
          <button type="button" class="sim-pill" id="btn-sim-5" data-action="sim-games" data-count="5">+5G</button>
          <button type="button" class="sim-pill" id="btn-sim-15" data-action="sim-games" data-count="15">+15G</button>
          <button type="button" class="sim-pill" id="btn-sim-season" data-action="sim-games" data-count="82">SEASON</button>
        </div>

        <div class="fitness-grid-4">
          <div class="fitness-metric center">
            <span class="fm-label">COACH W-L</span>
            <span class="fm-val sm lime" style="padding-top:3px">${cs.wins}-${cs.losses}</span>
          </div>
          <div class="fitness-metric center">
            <span class="fm-label">COACH RINGS</span>
            <span class="fm-val gold">${cs.rings || 0}</span>
          </div>
          <div class="fitness-metric center">
            <span class="fm-label">COTY</span>
            <span class="fm-val sky">${cs.coty || 0}</span>
          </div>
          <div class="fitness-metric center">
            <span class="fm-label">/ GAME</span>
            <span class="fm-val sm green" style="padding-top:3px">+$${fmt(getNetPayPerGame(state))}</span>
          </div>
        </div>

        ${renderCoachLastGameStrip(lastBox)}

        <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:12px;padding-top:10px;border-top:0.5px solid var(--hairline)">
          <button type="button" class="pill sm sky" data-action="nav-route" data-route="fo-scouting">${icon('scout', 11)} Scouting</button>
          <button type="button" class="pill sm gold" data-action="nav-route" data-route="fo-trade">${icon('swap', 11)} Trade</button>
          <button type="button" class="pill sm green" data-action="nav-route" data-route="fo-freeagency">${icon('deals', 11)} Free Agency</button>
          <button type="button" class="pill sm blue" data-action="nav-route" data-route="fo-arena">${icon('arena', 11)} Arena</button>
        </div>
      </div>`;
  }

  const coachSub = ui.coachSub || 'lineup';
  const subBar = `
    <div class="subtabs">
      <button type="button" class="subtab-btn ${coachSub === 'lineup' ? 'active' : ''}" id="coach-sub-lineup" data-action="set-coach-sub" data-sub="lineup">Starting 5</button>
      <button type="button" class="subtab-btn ${coachSub === 'dev' ? 'active' : ''}" id="coach-sub-dev" data-action="set-coach-sub" data-sub="dev">Team Dev</button>
      <button type="button" class="subtab-btn ${coachSub === 'gamelog' ? 'active' : ''}" id="coach-sub-logs" data-action="set-coach-sub" data-sub="gamelog">Box Logs (${state.gameLogs.length})</button>
    </div>`;

  const subBody = coachSub === 'dev'
    ? renderCoachDevLabCard(state, ui)
    : (coachSub === 'gamelog' && helpers.renderBoxLogsCard
      ? helpers.renderBoxLogsCard(state)
      : renderCoachLineupCard(state));

  const nextGenStrip = `
    <button type="button" class="duo-quick-card" id="btn-coach-to-heir" data-action="nav-route" data-route="sys-retirement">
      <div class="duo-quick-left">
        <div class="duo-quick-kicker">MULTI-GEN DYNASTY • FULL RETIREMENT READY</div>
        <div class="duo-quick-title">Pass the Torch to Gen ${nextGen} Heir</div>
        <div class="duo-quick-sub">Draft your child into the continuing ${state.seasonYear + 1} NBA league with Trust Fund &amp; Silver Badge</div>
      </div>
      <span style="color:var(--lime);display:inline-flex">${icon('chevronRight', 18)}</span>
    </button>`;

  return dilemmaHTML + primaryCard + renderCoachSchemeSelectorCard(state) + subBar + subBody + nextGenStrip;
}

// ================================================================
// 4. DYNAMIC NBA ALL-TIME RECORDS LEADERBOARD VIEW
// ================================================================

export function renderAllTimeRecordsView(state, ui) {
  const catKey = ui.recordsCat || 'pts';
  const board = getAllTimeLeaderboard(state, catKey, 15);
  const cat = board.category;
  const me = board.currentRow;
  const leader = board.leader;

  const gapTo10 = me && me.rank > 10 ? Math.max(0, board.tenthThreshold - me.value) : 0;
  const gapTo1 = me && me.rank > 1 && leader ? Math.max(0, leader.value - me.value) : 0;

  return `
    <div class="records-cat-strip" id="records-cat-strip" role="tablist" aria-label="All-Time Record Categories">
      ${ALL_TIME_CATEGORIES.map((c) => `
        <button type="button" class="records-cat-pill ${c.key === catKey ? 'active' : ''}" id="rec-cat-${c.key}" data-action="set-records-cat" data-cat="${c.key}" style="--rc-hex:${c.color}">
          ${escapeHtml(c.short)}
        </button>`).join('')}
    </div>

    <div class="card hero-card" id="records-hero-card">
      <div class="card-header">
        <span class="card-title" style="color:${cat.color}">${icon('records', 13)} All-Time ${escapeHtml(cat.label)}</span>
        <span class="pill sm gold">#1 NBA RECORD</span>
      </div>
      ${leader ? `
        <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;margin-bottom:10px">
          <div style="min-width:0">
            <div style="font-size:19px;font-weight:900;letter-spacing:-0.025em;color:#FFFFFF">${escapeHtml(leader.name)}</div>
            <div style="font-size:11.5px;color:var(--muted);margin-top:2px">
              ${escapeHtml(leader.team)} • ${escapeHtml(leader.era)} ${leader.isFamily ? `<span class="pill sm lime" style="margin-left:4px">GEN ${leader.gen}</span>` : ''}
            </div>
          </div>
          <div style="text-align:right;flex-shrink:0">
            <div style="font-family:var(--font-rounded);font-size:24px;font-weight:900;color:${cat.color};line-height:1">${leader.value.toLocaleString('en-US')}</div>
            <div style="font-size:10px;font-weight:800;color:var(--muted);letter-spacing:0.06em;margin-top:2px">${escapeHtml(cat.unit)}</div>
          </div>
        </div>` : ''}
      ${me ? `
        <div class="records-chase-bar">
          <div>
            <span style="font-size:11px;color:var(--muted);font-weight:700">YOUR RANK (GEN ${me.gen})</span>
            <div style="font-size:13px;font-weight:850;color:#FFFFFF">
              #${me.rank} • <span style="color:${cat.color}">${me.value.toLocaleString('en-US')} ${escapeHtml(cat.unit)}</span>
            </div>
          </div>
          <span class="pill sm ${me.rank === 1 ? 'gold' : (me.rank <= 10 ? 'lime' : 'blue')}">
            ${me.rank === 1 ? 'ALL-TIME #1' : (me.rank <= 10 ? `-${gapTo1.toLocaleString('en-US')} to #1` : `-${gapTo10.toLocaleString('en-US')} to Top 10`)}
          </span>
        </div>` : ''}
    </div>

    <div class="card" id="records-leaderboard-card">
      <div class="card-header">
        <span class="card-title">${escapeHtml(cat.desc)}</span>
        <span class="pill sm">Top ${board.rows.length}</span>
      </div>
      <div class="item-list" style="gap:6px">
        ${board.rows.map((r) => {
          const rankTone = r.rank === 1 ? 'gold' : (r.rank === 2 ? 'silver' : (r.rank === 3 ? 'bronze' : ''));
          const tagHtml = r.isFamily
            ? `<span class="pill sm ${r.isCurrent ? 'lime' : 'gold'}">GEN ${r.gen}</span>`
            : (r.isActive ? `<span class="pill sm sky">ACTIVE</span>` : `<span class="pill sm">LEGEND</span>`);
          return `
            <div class="record-row ${r.isFamily ? 'family' : ''} ${r.isCurrent ? 'current' : ''}">
              <span class="record-rank ${rankTone}">#${r.rank}</span>
              <div class="record-info">
                <div class="record-name">
                  <span>${escapeHtml(r.name)}</span>
                  ${tagHtml}
                </div>
                <div class="record-sub">${escapeHtml(r.team)} • ${escapeHtml(r.era)}</div>
              </div>
              <span class="record-val" style="color:${r.isFamily ? 'var(--lime)' : (r.rank === 1 ? 'var(--gold)' : '#FFFFFF')}">
                ${r.value.toLocaleString('en-US')}
              </span>
            </div>`;
        }).join('')}

        ${me && !board.currentInTop ? `
          <div style="text-align:center;font-size:10px;font-weight:800;color:var(--muted-2);letter-spacing:0.12em;padding:4px 0">• • •</div>
          <div class="record-row family current">
            <span class="record-rank">#${me.rank}</span>
            <div class="record-info">
              <div class="record-name">
                <span>${escapeHtml(me.name)}</span>
                <span class="pill sm lime">GEN ${me.gen}</span>
              </div>
              <div class="record-sub">${escapeHtml(me.team)} • ${escapeHtml(me.era)}</div>
            </div>
            <span class="record-val" style="color:var(--lime)">${me.value.toLocaleString('en-US')}</span>
          </div>` : ''}
      </div>
    </div>`;
}

// ================================================================
// 5. FAMILY DYNASTY TREE CARD (LEGACY TAB)
// ================================================================

export function renderFamilyDynastyTreeCard(state) {
  const dyn = getFamilyDynastySummary(state);

  return `
    <div class="card" id="family-dynasty-tree-card">
      <div class="card-header">
        <span class="card-title">${icon('tree', 13)} ${escapeHtml(dyn.surname)} Family Dynasty Tree</span>
        <span class="pill sm lime">${dyn.generationCount} Gen${dyn.generationCount === 1 ? '' : 's'}</span>
      </div>

      <div class="fitness-grid-4" style="margin-top:0;margin-bottom:14px;border-top:none;padding-top:0">
        <div class="fitness-metric center">
          <span class="fm-label">DYNASTY RINGS</span>
          <span class="fm-val gold">${dyn.totalRings}</span>
        </div>
        <div class="fitness-metric center">
          <span class="fm-label">MVPS</span>
          <span class="fm-val lime">${dyn.totalMvps}</span>
        </div>
        <div class="fitness-metric center">
          <span class="fm-label">FIBA GOLD</span>
          <span class="fm-val sky">${dyn.totalFibaGolds}</span>
        </div>
        <div class="fitness-metric center">
          <span class="fm-label">NET WORTH</span>
          <span class="fm-val sm green" style="padding-top:3px">$${fmt(dyn.familyNetWorth)}</span>
        </div>
      </div>

      <div class="dynasty-timeline">
        ${dyn.nodes.map((n) => {
          const nat = getCountry(n.nat || 'USA');
          const hasCoach = (n.coachWins || 0) > 0 || (n.coachLosses || 0) > 0 || (n.coachRings || 0) > 0 || /Coach/i.test(n.path);
          return `
            <div class="dyn-node ${n.isCurrent ? 'active' : ''}">
              <div class="dyn-spine" aria-hidden="true">
                <span class="dyn-dot"></span>
                <span class="dyn-line"></span>
              </div>
              <div class="dyn-body">
                <div class="dyn-top">
                  <div style="min-width:0">
                    <div class="dyn-name">
                      <span class="pill sm ${n.isCurrent ? 'lime' : 'gold'}">GEN ${n.gen}</span>
                      <span>${escapeHtml(n.name)}</span>
                      <span style="font-size:11.5px;color:var(--muted)">#${escapeHtml(n.jersey)} ${nat.flag}</span>
                    </div>
                    <div class="dyn-meta">
                      ${escapeHtml(n.path)} • ${escapeHtml(n.primaryTeamId)} • ${n.yearStart}–${n.yearEnd} • Peak ${n.peakOvr} OVR
                    </div>
                  </div>
                  ${n.jerseyRetired ? `<span class="pill sm gold" title="Jersey Retired">${icon('jersey', 10)} RET</span>` : ''}
                </div>
                <div class="dyn-stats-row">
                  <span>Rings <b style="color:var(--gold)">${(n.rings || 0) + (n.coachRings || 0)}</b></span>
                  <span>MVP <b style="color:var(--lime)">${n.mvps || 0}</b></span>
                  <span>FIBA <b style="color:var(--sky)">${n.fibaGold || 0}G</b></span>
                  ${hasCoach ? `<span>Coach <b style="color:#FFFFFF">${n.coachWins || 0}-${n.coachLosses || 0}</b></span>` : `<span>Avg <b style="color:#FFFFFF">${n.ppg}P</b></span>`}
                </div>
              </div>
            </div>`;
        }).join('')}
      </div>
    </div>`;
}
