/**
 * LEGACY 99 v4.3 — SF-Symbol SVG Icon Kit, NBA Team Dynamic Glow Palette,
 * & NBA 2K27 Shield-Crest Badge Vector Renderer (Zero Emojis in UI Chrome)
 */

export const TEAM_THEMES = {
  BOS: { primary: '#00B862', rgb: '0, 184, 98', onPrimary: '#000000' },
  MIA: { primary: '#FF2D55', rgb: '255, 45, 85', onPrimary: '#FFFFFF' },
  NYK: { primary: '#FF7A18', rgb: '255, 122, 24', onPrimary: '#000000' },
  PHI: { primary: '#0A84FF', rgb: '10, 132, 255', onPrimary: '#FFFFFF' },
  DET: { primary: '#EF4444', rgb: '239, 68, 68', onPrimary: '#FFFFFF' },
  CLE: { primary: '#D9385A', rgb: '217, 56, 90', onPrimary: '#FFFFFF' },
  ORL: { primary: '#0EA5E9', rgb: '14, 165, 233', onPrimary: '#000000' },
  IND: { primary: '#FFD60A', rgb: '255, 214, 10', onPrimary: '#000000' },
  MIL: { primary: '#30D158', rgb: '48, 209, 88', onPrimary: '#000000' },
  ATL: { primary: '#FF3B30', rgb: '255, 59, 48', onPrimary: '#FFFFFF' },
  CHI: { primary: '#F43F5E', rgb: '244, 63, 94', onPrimary: '#FFFFFF' },
  TOR: { primary: '#E11D48', rgb: '225, 29, 72', onPrimary: '#FFFFFF' },
  BKN: { primary: '#E4E4E7', rgb: '228, 228, 231', onPrimary: '#000000' },
  CHA: { primary: '#00C2CB', rgb: '0, 194, 203', onPrimary: '#000000' },
  WAS: { primary: '#3B82F6', rgb: '59, 130, 246', onPrimary: '#FFFFFF' },
  OKC: { primary: '#00A3FF', rgb: '0, 163, 255', onPrimary: '#000000' },
  DEN: { primary: '#FBBF24', rgb: '251, 191, 36', onPrimary: '#000000' },
  MIN: { primary: '#38BDF8', rgb: '56, 189, 248', onPrimary: '#000000' },
  LAC: { primary: '#EF4444', rgb: '239, 68, 68', onPrimary: '#FFFFFF' },
  LAL: { primary: '#FFD60A', rgb: '255, 214, 10', onPrimary: '#000000' },
  GSW: { primary: '#FACC15', rgb: '250, 204, 21', onPrimary: '#000000' },
  PHX: { primary: '#FF9F0A', rgb: '255, 159, 10', onPrimary: '#000000' },
  DAL: { primary: '#0A84FF', rgb: '10, 132, 255', onPrimary: '#FFFFFF' },
  HOU: { primary: '#F43F5E', rgb: '244, 63, 94', onPrimary: '#FFFFFF' },
  MEM: { primary: '#60A5FA', rgb: '96, 165, 250', onPrimary: '#000000' },
  SAC: { primary: '#BF5AF2', rgb: '191, 90, 242', onPrimary: '#FFFFFF' },
  NOP: { primary: '#EAB308', rgb: '234, 179, 8', onPrimary: '#000000' },
  SAS: { primary: '#CBD5E1', rgb: '203, 213, 225', onPrimary: '#000000' },
  POR: { primary: '#FF375F', rgb: '255, 55, 95', onPrimary: '#FFFFFF' },
  UTA: { primary: '#38BDF8', rgb: '56, 189, 248', onPrimary: '#000000' }
};

export const FIBA_THEME = { primary: '#0A84FF', rgb: '10, 132, 255', onPrimary: '#FFFFFF' };

export function getTeamTheme(teamId, isFiba = false) {
  if (isFiba) return FIBA_THEME;
  return TEAM_THEMES[teamId] || { primary: '#00C2CB', rgb: '0, 194, 203', onPrimary: '#000000' };
}

// NBA 2K27 Color-Coded Attributes
export const ATTR_COLORS = {
  finishing:   { hex: '#2E86FF', rgb: '46, 134, 255', label: 'Finishing', short: 'FIN' },
  shooting:    { hex: '#30D158', rgb: '48, 209, 88',  label: 'Shooting', short: 'SHO' },
  playmaking:  { hex: '#FF9F0A', rgb: '255, 159, 10', label: 'Playmaking', short: 'PLY' },
  perimDef:    { hex: '#FF3B30', rgb: '255, 59, 48',  label: 'Perimeter Def', short: 'PDEF' },
  intDef:      { hex: '#FF3B30', rgb: '255, 59, 48',  label: 'Interior Def', short: 'IDEF' },
  athleticism: { hex: '#FFD60A', rgb: '255, 214, 10', label: 'Physicals', short: 'ATH' }
};

// NBA 2K27 Badge Category Grouping Order & Colors
export const BADGE_CATEGORIES = [
  { key: 'Finishing',  label: 'Finishing',  hex: '#2E86FF', rgb: '46, 134, 255' },
  { key: 'Shooting',   label: 'Shooting',   hex: '#30D158', rgb: '48, 209, 88' },
  { key: 'Playmaking', label: 'Playmaking', hex: '#FF9F0A', rgb: '255, 159, 10' },
  { key: 'Defense',    label: 'Defense',    hex: '#FF3B30', rgb: '255, 59, 48' },
  { key: 'Rebounding', label: 'Rebounding', hex: '#BF5AF2', rgb: '191, 90, 242' },
  { key: 'Physical',   label: 'Physicals',  hex: '#FFD60A', rgb: '255, 214, 10' }
];

const ICON_PATHS = {
  // Bottom Nav (SF-Symbol Style)
  career: '<circle cx="12" cy="12" r="9"/><path d="M12 3v18"/><path d="M3 12h18"/><path d="M5.6 5.6c2.8 2.4 2.8 10.4 0 12.8"/><path d="M18.4 5.6c-2.8 2.4-2.8 10.4 0 12.8"/>',
  league: '<rect x="3" y="12" width="4.5" height="8" rx="1.2"/><rect x="9.75" y="5" width="4.5" height="15" rx="1.2"/><rect x="16.5" y="9" width="4.5" height="11" rx="1.2"/>',
  business: '<rect x="3" y="7" width="18" height="13" rx="2.5"/><path d="M8.5 7V5.2A1.7 1.7 0 0 1 10.2 3.5h3.6a1.7 1.7 0 0 1 1.7 1.7V7"/><path d="M3 12.5h18"/>',
  brand: '<path d="M6 8l6-5 6 5"/><path d="M4 10.5L12 15l8-4.5"/><path d="M4 10.5v7.5a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-7.5"/><path d="M12 15v5"/>',
  deals: '<path d="M14 2H7a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7z"/><path d="M14 2v5h5"/><path d="M9 13h6"/><path d="M9 17h4"/>',
  legacy: '<path d="M7 4h10v5a5 5 0 0 1-10 0V4z"/><path d="M7 6H4v2a3 3 0 0 0 3 3"/><path d="M17 6h3v2a3 3 0 0 1-3 3"/><path d="M12 14v5"/><path d="M8.5 21h7"/>',
  menu: '<path d="M4.5 7.5h15"/><path d="M4.5 12h15"/><path d="M4.5 16.5h10"/>',

  // UI Controls & Symbols
  close: '<path d="M18 6L6 18"/><path d="M6 6l12 12"/>',
  chevronRight: '<path d="M9 6l6 6-6 6"/>',
  chevronLeft: '<path d="M15 6l-6 6 6 6"/>',
  play: '<polygon points="6,4 20,12 6,20" fill="currentColor" stroke="none"/>',
  bolt: '<polygon points="13,2 4,14 11,14 10,22 20,10 13,10"/>',
  star: '<polygon points="12,2.5 14.9,8.4 21.4,9.3 16.7,13.9 17.8,20.4 12,17.3 6.2,20.4 7.3,13.9 2.6,9.3 9.1,8.4"/>',
  starFill: '<polygon points="12,2.5 14.9,8.4 21.4,9.3 16.7,13.9 17.8,20.4 12,17.3 6.2,20.4 7.3,13.9 2.6,9.3 9.1,8.4" fill="currentColor" stroke="none"/>',
  trophy: '<path d="M7 4h10v5a5 5 0 0 1-10 0V4z"/><path d="M7 6H4v2a3 3 0 0 0 3 3"/><path d="M17 6h3v2a3 3 0 0 1-3 3"/><path d="M12 14v5"/><path d="M8.5 21h7"/>',
  ring: '<circle cx="12" cy="14" r="6"/><path d="M9 7l3-4 3 4-3 2z"/>',
  medal: '<circle cx="12" cy="15" r="5.5"/><path d="M8.5 3h7l-2 6.5h-3z"/>',
  crown: '<path d="M3 18h18l-1.5-10-4.5 4-3-6-3 6-4.5-4z"/>',
  globe: '<circle cx="12" cy="12" r="9"/><ellipse cx="12" cy="12" rx="4" ry="9"/><path d="M3.5 9h17"/><path d="M3.5 15h17"/>',
  lock: '<rect x="5" y="11" width="14" height="10" rx="2.5"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
  users: '<circle cx="9" cy="8.5" r="3.2"/><path d="M3.5 19.5c0-3 2.5-5 5.5-5s5.5 2 5.5 5"/><circle cx="16.5" cy="9.5" r="2.5"/><path d="M15.5 14.8c2.4.4 4.5 2 4.5 4.7"/>',
  swap: '<path d="M7 7h11l-3-3"/><path d="M17 17H6l3 3"/>',
  ticket: '<path d="M3 8a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v2a2 2 0 0 0 0 4v2a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-2a2 2 0 0 0 0-4z"/><path d="M10 6v12" stroke-dasharray="2 2"/>',
  building: '<path d="M4 20h16"/><path d="M6 20V8l6-4 6 4v12"/><path d="M10 12h4"/><path d="M10 16h4"/>',
  tactics: '<rect x="4" y="3.5" width="16" height="17" rx="2.2"/><path d="M9 8.5l2 2m0-2l-2 2"/><circle cx="15" cy="9.5" r="1.3"/><path d="M8.5 15.5c2.2-1.8 4.8-1.8 7 0"/><path d="M14 13.8l1.8 1.8-2.3.5"/>',
  settings: '<circle cx="12" cy="12" r="3.2"/><path d="M19.4 15a1.6 1.6 0 0 0 .32 1.76l.06.06a1.9 1.9 0 0 1-2.68 2.68l-.06-.06a1.6 1.6 0 0 0-1.76-.32 1.6 1.6 0 0 0-.98 1.46V21a1.9 1.9 0 0 1-3.8 0v-.09a1.6 1.6 0 0 0-1.05-1.46 1.6 1.6 0 0 0-1.76.32l-.06.06a1.9 1.9 0 0 1-2.68-2.68l.06-.06a1.6 1.6 0 0 0 .32-1.76 1.6 1.6 0 0 0-1.46-.98H3a1.9 1.9 0 0 1 0-3.8h.09a1.6 1.6 0 0 0 1.46-1.05 1.6 1.6 0 0 0-.32-1.76l-.06-.06a1.9 1.9 0 0 1 2.68-2.68l.06.06a1.6 1.6 0 0 0 1.76.32h.08a1.6 1.6 0 0 0 .9-1.46V3a1.9 1.9 0 0 1 3.8 0v.09a1.6 1.6 0 0 0 .98 1.46 1.6 1.6 0 0 0 1.76-.32l.06-.06a1.9 1.9 0 0 1 2.68 2.68l-.06.06a1.6 1.6 0 0 0-.32 1.76v.08a1.6 1.6 0 0 0 1.46.9H21a1.9 1.9 0 0 1 0 3.8h-.09a1.6 1.6 0 0 0-1.51 1.05z"/>',
  backup: '<ellipse cx="12" cy="6" rx="7.5" ry="3"/><path d="M4.5 6v6c0 1.66 3.36 3 7.5 3s7.5-1.34 7.5-3V6"/><path d="M4.5 12v6c0 1.66 3.36 3 7.5 3s7.5-1.34 7.5-3v-6"/>',
  fire: '<path d="M12 2.5c2 3 5.5 5.3 5.5 10.2A5.5 5.5 0 0 1 6.5 12.7c0-2.5 1.3-4.6 2.8-6.2.2 1.8 1.2 2.7 2.2 2.7 0-2.4-.5-4.7.5-6.7z"/>',
  download: '<path d="M12 4v11"/><path d="M7.5 11.5L12 16l4.5-4.5"/><path d="M4 19h16"/>',
  upload: '<path d="M12 16V5"/><path d="M7.5 9.5L12 5l4.5 4.5"/><path d="M4 19h16"/>',
  refresh: '<path d="M20 11a8 8 0 1 0 2 5.3"/><path d="M20 4v7h-7"/>',
  scout: '<circle cx="11" cy="11" r="6.5"/><path d="M20 20l-4.3-4.3"/><path d="M11 8v6"/><path d="M8 11h6"/>',
  check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
  boxScore: '<rect x="3" y="4" width="18" height="16" rx="2.5"/><path d="M3 10h18"/><path d="M9 10v10"/>',
  shield: '<path d="M12 3l7.5 3v6c0 4.6-3.2 8.2-7.5 9.5-4.3-1.3-7.5-4.9-7.5-9.5V6z"/>',
  sliders: '<path d="M4 7h16"/><circle cx="9" cy="7" r="2" fill="currentColor"/><path d="M4 17h16"/><circle cx="15" cy="17" r="2" fill="currentColor"/>',
  sparkles: '<path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z"/>',
  alert: '<circle cx="12" cy="12" r="9"/><path d="M12 8v5"/><circle cx="12" cy="16.5" r="0.8" fill="currentColor" stroke="none"/>',
  medicalCross: '<rect x="9.5" y="4" width="5" height="16" rx="1.2" fill="currentColor" stroke="none"/><rect x="4" y="9.5" width="16" height="5" rx="1.2" fill="currentColor" stroke="none"/>',
  arena: '<rect x="2.5" y="5" width="19" height="14" rx="6"/><rect x="7" y="8.5" width="10" height="7" rx="1.5"/><path d="M12 8.5v7"/><circle cx="12" cy="12" r="1.5"/>',
  shuffle: '<path d="M16 4h4v4"/><path d="M4 20L20 4"/><path d="M20 16v4h-4"/><path d="M14 14l6 6"/><path d="M4 4l5 5"/>',
  records: '<path d="M4 20h16"/><rect x="5" y="11" width="4" height="9" rx="1"/><rect x="10" y="5" width="4" height="15" rx="1"/><rect x="15" y="14" width="4" height="6" rx="1"/>',
  tree: '<circle cx="12" cy="5" r="2.5"/><circle cx="6.5" cy="18.5" r="2.5"/><circle cx="17.5" cy="18.5" r="2.5"/><path d="M12 7.5v4.5"/><path d="M12 12H6.5v4"/><path d="M12 12h5.5v4"/>',
  jersey: '<path d="M7 3.5l2.2-1h5.6l2.2 1 3 4.5-3 1.5-1-2V21H8V7.5l-1 2-3-1.5 3-4.5z"/>'
};

export function icon(name, size = 18, cls = '') {
  const path = ICON_PATHS[name] || ICON_PATHS.sparkles;
  const classAttr = cls ? ` class="ui-icon ${cls}"` : ' class="ui-icon"';
  return `<svg${classAttr} width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${path}</svg>`;
}

export function renderInjuryBadge(injury, compact = false) {
  if (!injury || !injury.gamesLeft || injury.gamesLeft <= 0) return '';
  if (injury.playingThrough) {
    return `<span class="injury-badge pain ${compact ? 'sm' : ''}">${icon('medicalCross', compact ? 9 : 10)} PAIN -5 (${injury.gamesLeft}G)</span>`;
  }
  return `<span class="injury-badge ${compact ? 'sm' : ''}">${icon('medicalCross', compact ? 9 : 10)} Out ${injury.gamesLeft}G</span>`;
}

// ================================================================
// NBA 2K27 SHIELD-CREST BADGE VECTOR GENERATOR
// ================================================================

const TIER_PALETTES = [
  // 0: Locked
  { bg1: '#232328', bg2: '#151518', rim1: '#44444E', rim2: '#2A2A32', fg: '#686876', glow: 'none' },
  // 1: Bronze
  { bg1: '#59331B', bg2: '#29150A', rim1: '#E8A86C', rim2: '#8A4F22', fg: '#F5C491', glow: 'rgba(205, 127, 50, 0.35)' },
  // 2: Silver
  { bg1: '#49525E', bg2: '#1E232B', rim1: '#F8FAFC', rim2: '#94A3B8', fg: '#F1F5F9', glow: 'rgba(226, 232, 240, 0.35)' },
  // 3: Gold
  { bg1: '#6B4F0A', bg2: '#2B1F04', rim1: '#FFF08A', rim2: '#D99300', fg: '#FFE55C', glow: 'rgba(255, 214, 10, 0.45)' },
  // 4: Hall of Fame (Purple-Magenta)
  { bg1: '#6D1D8F', bg2: '#280A38', rim1: '#F59CFF', rim2: '#A21CAF', fg: '#F8B4FF', glow: 'rgba(217, 70, 239, 0.58)' },
  // 5: Legend (Fiery Red-Orange)
  { bg1: '#9E1F18', bg2: '#3B0907', rim1: '#FFD166', rim2: '#FF3B30', fg: '#FFE8A3', glow: 'rgba(255, 79, 48, 0.68)' }
];

// Clean geometric emblem vectors centered inside 48x54 shield (drawn in 14..34 x 14..34 box)
const BADGE_EMBLEMS = {
  deadeye: '<circle cx="24" cy="24" r="7.2"/><circle cx="24" cy="24" r="2.2" fill="currentColor" stroke="none"/><path d="M24 13v4M24 31v4M13 24h4M31 24h4"/>',
  limitless: '<path d="M15 31a10.5 10.5 0 0 1 18 0"/><path d="M18.5 29a6.5 6.5 0 0 1 11 0"/><circle cx="24" cy="20" r="2.4" fill="currentColor" stroke="none"/>',
  smooth: '<path d="M15 29c3-9 6-12 9-12s6 3 9 12"/><path d="M19 23h10"/><circle cx="24" cy="17" r="2" fill="currentColor" stroke="none"/>',
  posterizer: '<path d="M25.5 13.5L17 25h6.5l-1 9.5L31 23h-6.5z" fill="currentColor" stroke="none"/>',
  paint_prodigy: '<rect x="16" y="16" width="16" height="11" rx="1.8"/><path d="M19.5 27l1.8 6h5.4l1.8-6"/><path d="M21 21h6"/>',
  physical_fin: '<path d="M16 28l4-10 4 4 4-4 4 10"/><path d="M17 32h14"/>',
  dimer: '<circle cx="17" cy="20" r="2.5"/><circle cx="31" cy="28" r="2.5"/><path d="M19.5 21.5l9 5"/><path d="M27 21l2.8 5.2-5.6.5"/>',
  ankle: '<path d="M15 29l5-5-4-4 7-6 6 5-4 4 5 6"/>',
  versatile: '<path d="M14 24c2.8-4.5 6.2-6.5 10-6.5s7.2 2 10 6.5c-2.8 4.5-6.2 6.5-10 6.5s-7.2-2-10-6.5z"/><circle cx="24" cy="24" r="3" fill="currentColor" stroke="none"/>',
  menace: '<rect x="18" y="23" width="12" height="9" rx="2"/><path d="M20.5 23v-3.5a3.5 3.5 0 0 1 7 0V23"/>',
  interceptor: '<path d="M15 24h18"/><path d="M26 17l7 7-7 7"/><path d="M21 15l-4 18"/>',
  patroller: '<path d="M24 14v19"/><path d="M17 20l7-6 7 6"/><path d="M17 31h14"/>',
  rebound: '<path d="M16 17h16v8H16z"/><path d="M24 26v8"/><path d="M20 30l4-4 4 4"/>',
  pogo: '<path d="M16 29l8-13 8 13"/><path d="M19.5 29l4.5-7 4.5 7"/><path d="M17 33h14"/>'
};

let shieldUid = 0;

export function renderBadgeShieldSvg(badgeId, tier, size = 48) {
  const t = Math.max(0, Math.min(5, tier || 0));
  const pal = TIER_PALETTES[t];
  const uid = `sh_${badgeId}_${t}_${++shieldUid}`;
  const emblem = BADGE_EMBLEMS[badgeId] || BADGE_EMBLEMS.deadeye;
  const glowStyle = pal.glow !== 'none' ? `filter: drop-shadow(0 0 ${size >= 60 ? 12 : 6}px ${pal.glow});` : '';

  return `
    <svg class="shield-svg tier-svg-${t}" width="${size}" height="${Math.round(size * 1.125)}" viewBox="0 0 48 54" style="${glowStyle}" aria-hidden="true">
      <defs>
        <linearGradient id="${uid}_bg" x1="15%" y1="0%" x2="85%" y2="100%">
          <stop offset="0%" stop-color="${pal.bg1}"/>
          <stop offset="100%" stop-color="${pal.bg2}"/>
        </linearGradient>
        <linearGradient id="${uid}_rim" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="${pal.rim1}"/>
          <stop offset="100%" stop-color="${pal.rim2}"/>
        </linearGradient>
      </defs>
      <!-- Outer Heraldic Shield Crest -->
      <path d="M24 2.5L43 9.5V26.5C43 38.2 34.8 46.8 24 51.5C13.2 46.8 5 38.2 5 26.5V9.5L24 2.5Z"
            fill="url(#${uid}_bg)" stroke="url(#${uid}_rim)" stroke-width="2.6" stroke-linejoin="round"/>
      <!-- Faceted inner highlight bevel -->
      <path d="M24 6.5L39.2 12.1V26.2C39.2 35.8 32.5 43.1 24 47.2C15.5 43.1 8.8 35.8 8.8 26.2V12.1L24 6.5Z"
            fill="none" stroke="${pal.rim1}" stroke-opacity="${t === 0 ? '0.14' : '0.32'}" stroke-width="1"/>
      <!-- Top sheen -->
      <path d="M24 6.5L39.2 12.1V17L24 12.8L8.8 17V12.1L24 6.5Z"
            fill="#FFFFFF" fill-opacity="${t === 0 ? '0.03' : '0.12'}"/>
      <!-- Badge Emblem -->
      <g color="${pal.fg}" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" fill="none" opacity="${t === 0 ? '0.45' : '1'}">
        ${emblem}
      </g>
    </svg>`;
}
