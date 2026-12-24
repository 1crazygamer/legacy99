import { fmt, escapeHtml } from '../data/badges.js';
import { getPlayerOVR, getMyTeam } from '../engine/simEngine.js';
import {
  ARENA_RIGHTS_MIN_OVR,
  ARENA_RIGHTS_COST,
  evaluateArenaMetrics,
  canControlArenaPricing,
  hasArenaOwnershipControl,
  getFranchiseBanners,
  getFranchiseRetiredJerseys
} from '../engine/arenaEngine.js';
import { icon, getTeamTheme } from './icons.js';

function getZoneFillStyle(zone, isSelected) {
  const tints = {
    green:  { base: 'rgba(48, 209, 88, 0.14)',  sel: 'rgba(48, 209, 88, 0.30)',  stroke: 'rgba(48, 209, 88, 0.55)' },
    amber:  { base: 'rgba(255, 159, 10, 0.13)', sel: 'rgba(255, 159, 10, 0.28)', stroke: 'rgba(255, 159, 10, 0.58)' },
    red:    { base: 'rgba(255, 59, 48, 0.13)',  sel: 'rgba(255, 59, 48, 0.28)',  stroke: 'rgba(255, 59, 48, 0.62)' }
  };
  const t = tints[zone.deal.statusKey] || tints.amber;
  return {
    fill: isSelected ? t.sel : t.base,
    stroke: isSelected ? zone.deal.statusColor : 'rgba(255, 255, 255, 0.16)',
    strokeWidth: isSelected ? 2 : 0.9,
    accentStroke: t.stroke
  };
}

function renderRaftersBanners(state, teamId, theme) {
  const banners = getFranchiseBanners(state, teamId);
  const retired = getFranchiseRetiredJerseys(state, teamId);
  if (banners.length === 0 && retired.length === 0) {
    return `
      <div class="arena-rafters empty" id="arena-rafters">
        <span class="rafters-label">${icon('trophy', 11)} CHAMPIONSHIP RAFTERS</span>
        <span class="rafters-empty-txt">0 Banners • Win a Ring or Retire a Legend to Hang Gold</span>
      </div>`;
  }

  const jersey = state.player?.jersey || '99';
  const showActiveIconJersey = retired.length === 0 && banners.length > 0;
  return `
    <div class="arena-rafters" id="arena-rafters">
      <span class="rafters-label">${icon('trophy', 11)} RAFTERS (${banners.length}B${retired.length > 0 ? ` • ${retired.length} RET` : ''})</span>
      <div class="rafters-banners">
        ${banners.slice(-5).map((b) => `
          <span class="rafter-pennant" title="${escapeHtml(b.label)} NBA Champions">
            <svg width="24" height="28" viewBox="0 0 24 28" aria-hidden="true">
              <path d="M2 1h20v19l-10 6-10-6V1z" fill="rgba(255,214,10,0.18)" stroke="#FFD60A" stroke-width="1.3"/>
              <path d="M5 4h14" stroke="#FFD60A" stroke-width="1" stroke-opacity="0.6"/>
              <text x="12" y="12.5" text-anchor="middle" fill="#FFD60A" font-size="5.6" font-weight="800" font-family="-apple-system,sans-serif">CHAMP</text>
              <text x="12" y="19.5" text-anchor="middle" fill="#FFFFFF" font-size="6.2" font-weight="800" font-family="-apple-system,sans-serif">'${String(b.year).slice(2)}</text>
            </svg>
          </span>`).join('')}
        ${retired.slice(-3).map((rj) => `
          <span class="rafter-jersey retired" title="Retired #${escapeHtml(rj.jersey)} — ${escapeHtml(rj.name)} (Gen ${rj.gen} • ${escapeHtml(rj.hofTier || 'Legend')})" style="--team-hex:${theme.primary}">
            <svg width="26" height="28" viewBox="0 0 26 28" aria-hidden="true">
              <path d="M6 3l3-1.5h8L20 3l2.5 5-3 1.5-.8-2V25H7.3V7.5l-.8 2L3.5 8 6 3z" fill="rgba(255,214,10,0.22)" stroke="#FFD60A" stroke-width="1.35"/>
              <text x="13" y="16.5" text-anchor="middle" fill="#FFFFFF" font-size="7.5" font-weight="900" font-family="-apple-system,sans-serif">${escapeHtml(rj.jersey)}</text>
              <text x="13" y="23" text-anchor="middle" fill="#FFD60A" font-size="4.4" font-weight="800" font-family="-apple-system,sans-serif">G${rj.gen}</text>
            </svg>
          </span>`).join('')}
        ${showActiveIconJersey ? `
          <span class="rafter-jersey" title="Franchise Icon #${escapeHtml(jersey)}" style="--team-hex:${theme.primary}">
            <svg width="24" height="28" viewBox="0 0 24 28" aria-hidden="true">
              <path d="M5 3l3-1.5h8L19 3l2.5 5-3 1.5-.8-2V25H6.3V7.5l-.8 2L2.5 8 5 3z" fill="rgba(var(--team-rgb),0.22)" stroke="${theme.primary}" stroke-width="1.25"/>
              <text x="12" y="18" text-anchor="middle" fill="#FFFFFF" font-size="7.5" font-weight="900" font-family="-apple-system,sans-serif">${escapeHtml(jersey)}</text>
            </svg>
          </span>` : ''}
      </div>
    </div>`;
}

function renderArenaBowlSvg(state, metrics, selectedZoneId) {
  const mt = getMyTeam(state);
  const theme = getTeamTheme(mt.id, false);
  const byId = Object.fromEntries(metrics.zones.map((z) => [z.id, z]));

  const upper = byId.upper;
  const club = byId.club;
  const lowerBase = byId.lower_base;
  const lowerSide = byId.lower_side;
  const courtside = byId.courtside;

  const sUpper = getZoneFillStyle(upper, selectedZoneId === 'upper');
  const sClub = getZoneFillStyle(club, selectedZoneId === 'club');
  const sBase = getZoneFillStyle(lowerBase, selectedZoneId === 'lower_base');
  const sSide = getZoneFillStyle(lowerSide, selectedZoneId === 'lower_side');
  const sCourt = getZoneFillStyle(courtside, selectedZoneId === 'courtside');

  // Subtle section divider ticks for Upper Deck & Club Suites
  const upperDividers = [
    'M120 12 L132 38', 'M180 12 L180 38', 'M240 12 L228 38',
    'M120 258 L132 232', 'M180 258 L180 232', 'M240 258 L228 232',
    'M12 102 L42 108', 'M12 168 L42 162',
    'M348 102 L318 108', 'M348 168 L318 162',
    'M48 42 L68 62', 'M312 42 L292 62',
    'M48 228 L68 208', 'M312 228 L292 208'
  ].join(' ');

  const clubDividers = [
    'M140 38 L146 60', 'M180 38 L180 60', 'M220 38 L214 60',
    'M140 232 L146 210', 'M180 232 L180 210', 'M220 232 L214 210',
    'M42 114 L68 118', 'M42 156 L68 152',
    'M318 114 L292 118', 'M318 156 L292 152'
  ].join(' ');

  const sideDividers = [
    'M138 60 L138 88', 'M180 60 L180 88', 'M222 60 L222 88',
    'M138 182 L138 210', 'M180 182 L180 210', 'M222 182 L222 210'
  ].join(' ');

  const baseDividers = [
    'M68 112 L104 114', 'M68 158 L104 156',
    'M292 112 L256 114', 'M292 158 L256 156'
  ].join(' ');

  return `
    <div class="arena-map-stage" id="arena-map-stage">
      <svg class="arena-svg" viewBox="0 0 360 270" role="img" aria-label="${escapeHtml(metrics.arenaName)} interactive seating map">
        <defs>
          <radialGradient id="arenaBowlGlow" cx="50%" cy="50%" r="54%">
            <stop offset="0%" stop-color="${theme.primary}" stop-opacity="0.22"/>
            <stop offset="68%" stop-color="#141418" stop-opacity="0.1"/>
            <stop offset="100%" stop-color="#08080A" stop-opacity="0"/>
          </radialGradient>
          <linearGradient id="hardwoodGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stop-color="#C89456"/>
            <stop offset="50%" stop-color="#B68043"/>
            <stop offset="100%" stop-color="#9A6832"/>
          </linearGradient>
        </defs>

        <!-- Ambient stadium glow -->
        <rect x="0" y="0" width="360" height="270" fill="url(#arenaBowlGlow)"/>

        <!-- ZONE 5: UPPER DECK (Outer Bowl Ring) -->
        <g class="arena-zone-g ${selectedZoneId === 'upper' ? 'selected' : ''}" id="svg-zone-upper" data-action="select-arena-zone" data-zone="upper" role="button" tabindex="0" aria-label="Upper Deck">
          <rect x="12" y="12" width="336" height="246" rx="84"
                fill="#141418" stroke="rgba(255,255,255,0.12)" stroke-width="1"/>
          <rect x="12" y="12" width="336" height="246" rx="84"
                fill="${sUpper.fill}" stroke="${sUpper.stroke}" stroke-width="${sUpper.strokeWidth}"/>
          <path d="${upperDividers}" stroke="rgba(255,255,255,0.11)" stroke-width="0.9" fill="none"/>
        </g>

        <!-- ZONE 4: CLUB & LUXURY SUITES (Mid-Tier Hospitality Ring) -->
        <g class="arena-zone-g ${selectedZoneId === 'club' ? 'selected' : ''}" id="svg-zone-club" data-action="select-arena-zone" data-zone="club" role="button" tabindex="0" aria-label="Club and Luxury Suites">
          <rect x="42" y="38" width="276" height="194" rx="60"
                fill="#17171D" stroke="rgba(255,255,255,0.12)" stroke-width="1"/>
          <rect x="42" y="38" width="276" height="194" rx="60"
                fill="${sClub.fill}" stroke="${sClub.stroke}" stroke-width="${sClub.strokeWidth}"/>
          <path d="${clubDividers}" stroke="rgba(255,255,255,0.12)" stroke-width="0.9" fill="none"/>
        </g>

        <!-- ZONE 3: LOWER BOWL BASELINE (Behind the Baskets — Left & Right Ends) -->
        <g class="arena-zone-g ${selectedZoneId === 'lower_base' ? 'selected' : ''}" id="svg-zone-lower_base" data-action="select-arena-zone" data-zone="lower_base" role="button" tabindex="0" aria-label="Lower Bowl Baseline">
          <rect x="68" y="60" width="224" height="150" rx="38"
                fill="#1A1A22" stroke="rgba(255,255,255,0.12)" stroke-width="1"/>
          <rect x="68" y="60" width="224" height="150" rx="38"
                fill="${sBase.fill}" stroke="${sBase.stroke}" stroke-width="${sBase.strokeWidth}"/>
          <path d="${baseDividers}" stroke="rgba(255,255,255,0.14)" stroke-width="0.9" fill="none"/>
        </g>

        <!-- ZONE 2: LOWER BOWL SIDELINE (Prime North & South Lower Sidelines) -->
        <g class="arena-zone-g ${selectedZoneId === 'lower_side' ? 'selected' : ''}" id="svg-zone-lower_side" data-action="select-arena-zone" data-zone="lower_side" role="button" tabindex="0" aria-label="Lower Bowl Sideline">
          <!-- North Sideline -->
          <rect x="106" y="60" width="148" height="28" rx="6" fill="#1B1B24"/>
          <rect x="106" y="60" width="148" height="28" rx="6"
                fill="${sSide.fill}" stroke="${sSide.stroke}" stroke-width="${sSide.strokeWidth}"/>
          <!-- South Sideline -->
          <rect x="106" y="182" width="148" height="28" rx="6" fill="#1B1B24"/>
          <rect x="106" y="182" width="148" height="28" rx="6"
                fill="${sSide.fill}" stroke="${sSide.stroke}" stroke-width="${sSide.strokeWidth}"/>
          <path d="${sideDividers}" stroke="rgba(255,255,255,0.16)" stroke-width="0.9" fill="none"/>
        </g>

        <!-- ZONE 1: COURTSIDE VIP (Innermost Hardwood Perimeter Ring) -->
        <g class="arena-zone-g ${selectedZoneId === 'courtside' ? 'selected' : ''}" id="svg-zone-courtside" data-action="select-arena-zone" data-zone="courtside" role="button" tabindex="0" aria-label="Courtside VIP">
          <rect x="104" y="88" width="152" height="94" rx="10" fill="#111116"/>
          <rect x="104" y="88" width="152" height="94" rx="10"
                fill="${sCourt.fill}" stroke="${sCourt.stroke}" stroke-width="${sCourt.strokeWidth}"/>
          <!-- Subtle courtside row markers -->
          <line x1="120" y1="91.5" x2="240" y2="91.5" stroke="rgba(255,255,255,0.26)" stroke-width="1.2" stroke-dasharray="3 4"/>
          <line x1="120" y1="178.5" x2="240" y2="178.5" stroke="rgba(255,255,255,0.26)" stroke-width="1.2" stroke-dasharray="3 4"/>
        </g>

        <!-- STYLIZED BASKETBALL HARDWOOD COURT (Dynamically Team-Tinted) -->
        <g class="arena-court" pointer-events="none">
          <!-- Outer hardwood apron -->
          <rect x="114" y="96" width="132" height="78" rx="3" fill="url(#hardwoodGrad)" stroke="rgba(255,255,255,0.82)" stroke-width="1.2"/>
          <!-- Subtle hardwood floorboards -->
          <line x1="114" y1="109" x2="246" y2="109" stroke="rgba(0,0,0,0.08)" stroke-width="0.7"/>
          <line x1="114" y1="122" x2="246" y2="122" stroke="rgba(0,0,0,0.08)" stroke-width="0.7"/>
          <line x1="114" y1="148" x2="246" y2="148" stroke="rgba(0,0,0,0.08)" stroke-width="0.7"/>
          <line x1="114" y1="161" x2="246" y2="161" stroke="rgba(0,0,0,0.08)" stroke-width="0.7"/>

          <!-- Left & Right Paint Keys (Team Primary Color) -->
          <rect x="114" y="121" width="24" height="28" fill="${theme.primary}" fill-opacity="0.88" stroke="rgba(255,255,255,0.85)" stroke-width="1"/>
          <rect x="222" y="121" width="24" height="28" fill="${theme.primary}" fill-opacity="0.88" stroke="rgba(255,255,255,0.85)" stroke-width="1"/>

          <!-- Free-throw Circles -->
          <circle cx="138" cy="135" r="9.5" fill="none" stroke="rgba(255,255,255,0.8)" stroke-width="0.9"/>
          <circle cx="222" cy="135" r="9.5" fill="none" stroke="rgba(255,255,255,0.8)" stroke-width="0.9"/>

          <!-- 3-Point Arcs -->
          <path d="M114 102 H124 A33 33 0 0 1 124 168 H114" fill="none" stroke="rgba(255,255,255,0.85)" stroke-width="1"/>
          <path d="M246 102 H236 A33 33 0 0 0 236 168 H246" fill="none" stroke="rgba(255,255,255,0.85)" stroke-width="1"/>

          <!-- Half-Court Line -->
          <line x1="180" y1="96" x2="180" y2="174" stroke="rgba(255,255,255,0.85)" stroke-width="1.1"/>

          <!-- Rims & Backboards -->
          <line x1="118.5" y1="130" x2="118.5" y2="140" stroke="#FFFFFF" stroke-width="1.2"/>
          <circle cx="121.5" cy="135" r="2.2" fill="none" stroke="#FF9F0A" stroke-width="1.1"/>
          <line x1="241.5" y1="130" x2="241.5" y2="140" stroke="#FFFFFF" stroke-width="1.2"/>
          <circle cx="238.5" cy="135" r="2.2" fill="none" stroke="#FF9F0A" stroke-width="1.1"/>

          <!-- Center Court Logo Medallion (Team Primary Color) -->
          <circle cx="180" cy="135" r="14.5" fill="${theme.primary}" stroke="rgba(255,255,255,0.92)" stroke-width="1.4"/>
          <text x="180" y="138.8" text-anchor="middle" fill="${theme.onPrimary}" font-size="9.5" font-weight="900" letter-spacing="0.04em" font-family="-apple-system, 'SF Pro Rounded', sans-serif">${escapeHtml(mt.id)}</text>
        </g>
      </svg>

      <!-- SeatGeek-Inspired Floating Liquid Glass Price Pins -->
      <div class="arena-pin-layer">
        ${metrics.zones.map((z) => {
          const sel = z.id === selectedZoneId;
          return `
            <button type="button"
              class="arena-price-pin status-${z.deal.statusKey} ${sel ? 'selected' : ''}"
              id="arena-pin-${z.id}"
              data-action="select-arena-zone"
              data-zone="${z.id}"
              style="left:${z.pinPos.left}%;top:${z.pinPos.top}%"
              aria-pressed="${sel ? 'true' : 'false'}"
              aria-label="${escapeHtml(z.name)} $${z.price}">
              <span class="pin-dot" style="background:${z.deal.statusColor}"></span>
              <span class="pin-price">$${z.price.toLocaleString('en-US')}</span>
            </button>`;
        }).join('')}
      </div>
    </div>

    <div class="arena-legend">
      <span class="arena-legend-item"><span class="pin-dot" style="background:#30D158"></span> 90%+ Great Value</span>
      <span class="arena-legend-item"><span class="pin-dot" style="background:#FF9F0A"></span> 70–89% Balanced</span>
      <span class="arena-legend-item"><span class="pin-dot" style="background:#FF3B30"></span> &lt;70% Overpriced</span>
    </div>`;
}

export function renderArenaView(state, ui) {
  const mt = getMyTeam(state);
  const theme = getTeamTheme(mt.id, false);
  const contextMode = ui.arenaContext || 'live';
  const metrics = evaluateArenaMetrics(state, { contextMode });
  const selectedId = metrics.zones.some((z) => z.id === ui.arenaZoneId) ? ui.arenaZoneId : 'lower_side';
  const selZone = metrics.zones.find((z) => z.id === selectedId) || metrics.zones[1];

  const canPrice = canControlArenaPricing(state);
  const hasOwner = hasArenaOwnershipControl(state);
  const ovr = getPlayerOVR(state);
  const canBuyRights = !canPrice && ovr >= ARENA_RIGHTS_MIN_OVR && state.cash >= ARENA_RIGHTS_COST;

  const accessPill = hasOwner
    ? `<span class="pill sm lime">OWNER CONTROL</span>`
    : (canPrice
      ? `<span class="pill sm green">RIGHTS OWNED</span>`
      : `<span class="pill sm">VIEW ONLY</span>`);

  const modeButtons = [
    { id: 'live', label: 'Next Game' },
    { id: 'regular', label: 'Regular' },
    { id: 'rivalry', label: 'Rivalry +25%' },
    { id: 'playoff', label: 'Playoffs 1.6×' }
  ];

  const fanImpactText = metrics.fanGrowthMod > 0
    ? `+${Math.round(metrics.fanGrowthMod * 100)}% Fan Growth`
    : (metrics.fanGrowthMod < 0
      ? `${Math.round(metrics.fanGrowthMod * 100)}% Fan Penalty`
      : 'Baseline Fans');

  const controlsSection = canPrice
    ? `
      <div class="arena-price-ctrl">
        <button type="button" class="arena-step-btn" id="btn-price-minus" data-action="arena-step-price" data-zone="${selZone.id}" data-delta="${-selZone.step}" ${selZone.price <= selZone.minPrice ? 'disabled' : ''}>
          −$${selZone.step}
        </button>
        <div class="arena-price-display">
          <span class="apd-val" id="arena-selected-price">$${selZone.price.toLocaleString('en-US')}</span>
          <span class="apd-sub">per seat • range $${selZone.minPrice}–$${selZone.maxPrice.toLocaleString('en-US')}</span>
        </div>
        <button type="button" class="arena-step-btn" id="btn-price-plus" data-action="arena-step-price" data-zone="${selZone.id}" data-delta="${selZone.step}" ${selZone.price >= selZone.maxPrice ? 'disabled' : ''}>
          +$${selZone.step}
        </button>
      </div>

      <div class="arena-slider-wrap">
        <input type="range"
          class="arena-slider"
          id="arena-price-slider"
          data-action="arena-slide-price"
          data-zone="${selZone.id}"
          min="${selZone.minPrice}"
          max="${selZone.maxPrice}"
          step="${selZone.step}"
          value="${selZone.price}"
          aria-label="Adjust ${escapeHtml(selZone.name)} ticket price" />
        <div class="arena-slider-bounds">
          <span>$${selZone.minPrice}</span>
          <span style="color:var(--sky)">Market Fair $${selZone.fairPrice}</span>
          <span>$${selZone.maxPrice.toLocaleString('en-US')}</span>
        </div>
      </div>

      <div class="btn-row" style="margin-top:10px">
        <button type="button" class="sec-btn" id="btn-arena-preset-pack" data-action="arena-preset" data-preset="pack">Pack House (95%+)</button>
        <button type="button" class="sec-btn" id="btn-arena-preset-bal" data-action="arena-preset" data-preset="balanced">Balanced Margin</button>
      </div>`
    : `
      <div class="arena-lock-strip" id="arena-lock-strip">
        <div class="arena-lock-top">
          <span class="arena-lock-title">${icon('lock', 13)} Ticket Pricing Control Locked</span>
          <span class="pill sm gold">$${selZone.price.toLocaleString('en-US')} Fixed</span>
        </div>
        <div class="arena-lock-desc">
          Inspect live Deal Scores and crowd projections now. Unlock pricing control &amp; home gate revenue share via <b style="color:#FFFFFF">Franchise Ownership</b> (1 Ring or 90 OVR + $25M) OR acquire <b style="color:#FFFFFF">Arena Ticketing Rights</b>:
        </div>
        <div class="arena-req-pills">
          <span class="pill sm ${ovr >= ARENA_RIGHTS_MIN_OVR ? 'green' : ''}">OVR ${ovr}/${ARENA_RIGHTS_MIN_OVR}</span>
          <span class="pill sm ${state.cash >= ARENA_RIGHTS_COST ? 'green' : ''}">Cash $${fmt(state.cash)}/$10M</span>
        </div>
        <button type="button" class="full-btn" id="btn-buy-arena-rights" data-action="buy-arena-rights" ${canBuyRights ? '' : 'disabled'}>
          ${canBuyRights ? 'Acquire Arena Ticketing Rights ($10.0M)' : 'Requires 85 OVR + $10.0M Cash (or 1 Ring)'}
        </button>
      </div>`;

  const lastHome = state.arena?.lastHomeGame;
  const seasonAvgPct = (state.arena?.seasonHomeGames || 0) > 0
    ? Math.round((state.arena.seasonTotalAttendance / (state.arena.seasonHomeGames * metrics.capacity)) * 1000) / 10
    : null;

  return `
    <div class="card hero-card arena-hero-card">
      <div class="card-header" style="margin-bottom:6px">
        <span class="card-title">${icon('arena', 13)} ${escapeHtml(metrics.arenaName)}</span>
        ${accessPill}
      </div>
      <div class="arena-sub-row">
        <span>${escapeHtml(mt.city)} ${escapeHtml(mt.name)} • ${metrics.capacity.toLocaleString('en-US')} Seats</span>
        <span style="color:var(--sky);font-weight:750">Demand ${Math.round(metrics.effectiveDemand * 100)}%</span>
      </div>

      ${renderRaftersBanners(state, mt.id, theme)}

      <div class="arena-context-bar" role="tablist" aria-label="Demand scenario preview">
        ${modeButtons.map((m) => `
          <button type="button" class="arena-ctx-pill ${contextMode === m.id ? 'active' : ''}" data-action="set-arena-context" data-ctx="${m.id}">
            ${m.label}
          </button>`).join('')}
      </div>

      ${renderArenaBowlSvg(state, metrics, selZone.id)}
    </div>

    <!-- Selected Section Deal Score & Pricing Card -->
    <div class="card arena-control-card" id="arena-zone-card">
      <div class="arena-zone-head">
        <div style="min-width:0">
          <div class="arena-zone-title" id="arena-zone-title">${escapeHtml(selZone.name)}</div>
          <div class="arena-zone-sub">${escapeHtml(selZone.sections)} • ${selZone.capacity.toLocaleString('en-US')} seats</div>
        </div>
        <span class="deal-score-badge" id="arena-deal-badge" style="--deal-hex:${selZone.deal.scoreColor}">
          ${escapeHtml(selZone.deal.badgeText)}
        </span>
      </div>

      <div class="fitness-grid-4" style="margin-top:0;border-top:none;padding-top:0;grid-template-columns:repeat(3,1fr);margin-bottom:12px">
        <div class="fitness-metric center">
          <span class="fm-label">SECTION FILL</span>
          <span class="fm-val" id="arena-zone-fill" style="color:${selZone.deal.statusColor}">${selZone.fillPct}%</span>
        </div>
        <div class="fitness-metric center">
          <span class="fm-label">EST. GATE</span>
          <span class="fm-val sm green" id="arena-zone-rev" style="padding-top:3px">$${fmt(selZone.revenue)}</span>
        </div>
        <div class="fitness-metric center">
          <span class="fm-label">SOLD SEATS</span>
          <span class="fm-val sm" id="arena-zone-sold" style="padding-top:3px">${selZone.sold.toLocaleString('en-US')}</span>
        </div>
      </div>

      ${controlsSection}
    </div>

    <!-- Arena-Wide Atmosphere, Home-Court Advantage & Revenue Projections -->
    <div class="card" id="arena-summary-card">
      <div class="card-header">
        <span class="card-title">${icon('fire', 13)} Home Atmosphere &amp; Gate Projection</span>
        <span class="pill sm" style="background:rgba(255,255,255,0.08);color:${metrics.atmosphereColor}">${escapeHtml(metrics.atmosphereLabel)}</span>
      </div>

      <div class="fitness-grid-4" style="margin-top:0;border-top:none;padding-top:0;grid-template-columns:repeat(3,1fr)">
        <div class="fitness-metric center">
          <span class="fm-label">ATTENDANCE</span>
          <span class="fm-val" id="arena-total-att" style="color:${metrics.atmosphereColor}">${metrics.attendancePct.toFixed(0)}%</span>
        </div>
        <div class="fitness-metric center">
          <span class="fm-label">HOME GATE</span>
          <span class="fm-val sm green" id="arena-total-rev" style="padding-top:3px">$${fmt(metrics.grossRevenue)}</span>
        </div>
        <div class="fitness-metric center">
          <span class="fm-label">HOME BOOST</span>
          <span class="fm-val" id="arena-home-boost" style="color:${metrics.homeOvrBoost >= 1.5 ? 'var(--lime)' : (metrics.homeOvrBoost <= 0 ? 'var(--red)' : 'var(--sky)')}">${metrics.homeOvrBoost > 0 ? `+${metrics.homeOvrBoost.toFixed(1)}` : '0.0'}</span>
        </div>
      </div>

      <div class="arena-atmo-strip" style="--atmo-hex:${metrics.atmosphereColor}">
        <div>
          <div style="font-size:12px;font-weight:750;color:#FFFFFF">${escapeHtml(metrics.atmosphereDesc)}</div>
          <div style="font-size:11px;color:var(--muted);margin-top:2px">
            ${metrics.userNetRevenue > 0
              ? `Your Cut (${(metrics.userShare * 100).toFixed(1)}%): <b style="color:var(--green)">+$${fmt(metrics.userNetRevenue)} / home game</b> • ${fanImpactText}`
              : `${metrics.totalSold.toLocaleString('en-US')} / ${metrics.capacity.toLocaleString('en-US')} fans • ${fanImpactText}`}
          </div>
        </div>
      </div>

      <div class="arena-driver-pills">
        <span class="pill sm">Win ${metrics.drivers.winPct}%</span>
        <span class="pill sm">Star ${metrics.drivers.ovr} OVR</span>
        <span class="pill sm">Fans ${fmt(metrics.drivers.fans)}</span>
        <span class="pill sm">Chem ${metrics.drivers.chemRounded}%</span>
        ${metrics.isRivalry ? `<span class="rivalry-badge sm">${icon('fire', 9)} RIVALRY +25%</span>` : ''}
        ${metrics.isPlayoff ? `<span class="pill sm gold">PLAYOFFS 1.6×</span>` : ''}
        ${metrics.isPlayIn ? `<span class="pill sm accent">PLAY-IN 1.32×</span>` : ''}
      </div>

      ${lastHome ? `
        <div class="arena-last-home">
          <span>Last Home (${escapeHtml(lastHome.label)} vs ${escapeHtml(lastHome.oppId)}): <b style="color:#FFFFFF">${lastHome.attendancePct.toFixed(0)}%</b> • Gate <b style="color:var(--green)">$${fmt(lastHome.grossRevenue)}</b>${lastHome.userNetRevenue > 0 ? ` (Cut +$${fmt(lastHome.userNetRevenue)})` : ''}</span>
          ${seasonAvgPct !== null ? `<span style="color:var(--muted)">Season (${state.arena.seasonHomeGames}H): ${seasonAvgPct.toFixed(0)}% Avg • $${fmt(state.arena.seasonGrossRevenue)} Gate</span>` : ''}
        </div>` : ''}
    </div>

    <!-- SeatGeek-Style All Sections List -->
    <div class="card">
      <div class="card-header">
        <span class="card-title">${icon('ticket', 13)} All Seating Zones (5)</span>
        <span class="pill sm">Avg Deal ${metrics.avgDealScore.toFixed(1)}/10</span>
      </div>
      <div class="item-list">
        ${metrics.zones.map((z) => {
          const sel = z.id === selZone.id;
          return `
            <button type="button" class="arena-zone-row ${sel ? 'selected' : ''}" data-action="select-arena-zone" data-zone="${z.id}">
              <div class="row-info">
                <div class="row-title">
                  <span class="pin-dot" style="background:${z.deal.statusColor}"></span>
                  <span>${escapeHtml(z.name)}</span>
                  <span class="deal-score-pill" style="--deal-hex:${z.deal.scoreColor}">${escapeHtml(z.deal.badgeText)}</span>
                </div>
                <div class="row-desc">${z.fillPct}% Fill (${z.sold.toLocaleString('en-US')}/${z.capacity.toLocaleString('en-US')}) • Est. $${fmt(z.revenue)}</div>
              </div>
              <span class="arena-row-price">$${z.price.toLocaleString('en-US')}</span>
            </button>`;
        }).join('')}
      </div>
    </div>`;
}
