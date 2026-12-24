import {
  ATTR_META,
  BADGES,
  TIER_NAMES,
  resolveDilemmaByRef,
  getBadgeTier,
  getAllBadgeEffects,
  fmt,
  escapeHtml
} from '../data/badges.js';
import { getCountry } from '../data/fiba.js';
import {
  getPlayerOVR,
  getMyTeam,
  getPlayerRoleAndMinutes,
  getTeamOVR,
  getNetPayPerGame,
  getAttrCost
} from '../engine/simEngine.js';
import {
  getChemistryProfile,
  getActiveRivalry,
  ensureNextOpponent
} from '../engine/chemistryRivalry.js';
import { ALL_STAR_GAME_DAY, getConfStandings } from '../engine/seasonFlow.js';
import { previewDuoWorkout } from '../engine/tradeEngine.js';
import {
  isPlayerInjured,
  isUserSittingOut,
  isUserPlayingThrough,
  getMedicalStaffBenefits,
  PLAY_THROUGH_OVR_PENALTY
} from '../engine/injuryEngine.js';
import {
  icon,
  ATTR_COLORS,
  BADGE_CATEGORIES,
  renderBadgeShieldSvg,
  renderInjuryBadge
} from './icons.js';
import { renderTransactionsHub, renderSignFreeAgentsCard } from './transactionsView.js';
import { renderDraftRoomView, renderDraftRecapCard } from './draftScoutingView.js';
import { isCoachMode, canRetire, shouldShowRetirementReminder } from '../engine/dynastyEngine.js';
import { renderCoachDashboardView } from './dynastyView.js';

const ATTR_DISPLAY_ORDER = ['finishing', 'shooting', 'playmaking', 'perimDef', 'intDef', 'athleticism'];

function renderLastGameStrip(box) {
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
  const ul = myS.lines.find((x) => x.isUser);
  const won = myS.score > opS.score;
  const lineHtml = ul
    ? `${ul.pts} PTS • ${ul.reb} REB • ${ul.ast} AST`
    : (box.userDnp ? `<span style="color:var(--red);font-weight:800">DNP • INJURED</span>` : 'BOX');
  const rivTag = box.isRivalry
    ? `<span class="rivalry-badge sm">${icon('fire', 10)} RIVALRY</span>`
    : '';

  return `
    <button type="button" class="last-game" data-action="open-box" data-box-id="${escapeHtml(box.id)}">
      <span class="res-badge ${won ? 'win' : 'loss'}">${won ? 'W' : 'L'} ${myS.score}-${opS.score} ${escapeHtml(opS.id)}</span>
      ${rivTag}
      <span style="color:var(--text-2);font-size:11.5px;font-weight:600;flex:1;text-align:right;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${lineHtml}</span>
      <span style="color:var(--muted);display:inline-flex;align-items:center">${icon('chevronRight', 15)}</span>
    </button>`;
}

function getBoxTypeBadge(type) {
  switch (type) {
    case 'allstar': return `<span class="pill sm gold">ASG</span>`;
    case 'playin': return `<span class="pill sm accent">PLAY-IN</span>`;
    case 'playoff': return `<span class="pill sm red">PO</span>`;
    case 'fiba': return `<span class="pill sm blue">FIBA</span>`;
    default: return '';
  }
}

function renderAllStarView(state, ui) {
  const asg = state.allStar;
  const activeConf = ui.allStarTab || (asg.userConf || 'East');
  const roster = activeConf === 'East' ? asg.east : asg.west;

  const statusHtml = asg.userSelected
    ? `<div style="font-size:18px;font-weight:850;letter-spacing:-0.02em;color:var(--gold);margin-bottom:4px">
         ${asg.userConf} All-Star ${asg.userStarter ? 'Starter' : 'Reserve'}
       </div>
       <div style="font-size:12.5px;color:var(--muted);line-height:1.45;margin-bottom:14px">
         You earned a spot among the league's top 24 stars. Step onto the All-Star floor and chase All-Star Game MVP honors.
       </div>`
    : `<div style="font-size:17px;font-weight:850;letter-spacing:-0.02em;margin-bottom:4px">All-Star Break • Game 45/82</div>
       <div style="font-size:12.5px;color:var(--muted);line-height:1.45;margin-bottom:14px">
         You missed the ${asg.year} All-Star roster this season. Sim and spectate the showcase or jump straight into Game 46.
       </div>`;

  const actionHtml = !asg.played
    ? (asg.userSelected
        ? `<button type="button" class="hero-sim-cta" id="btn-sim-allstar" data-action="sim-allstar">${icon('starFill', 16)} Play ${asg.year} All-Star Game</button>`
        : `<div class="btn-row">
             <button type="button" class="full-btn team" id="btn-sim-allstar" data-action="sim-allstar">Sim & Spectate</button>
             <button type="button" class="sec-btn" id="btn-resume-allstar" data-action="resume-allstar">Skip to G46</button>
           </div>`)
    : `<div style="padding:12px 0;border-top:0.5px solid var(--hairline);border-bottom:0.5px solid var(--hairline);margin-bottom:12px">
         <div style="display:flex;justify-content:space-between;align-items:center;font-family:var(--font-rounded);font-size:17px;font-weight:850;margin-bottom:4px">
           <span>EAST ${asg.eastScore} – ${asg.westScore} WEST</span>
           <span class="pill sm gold">FINAL</span>
         </div>
         <div style="font-size:12.5px;color:var(--muted)">
           All-Star MVP: <b style="color:${asg.userWonMvp ? 'var(--gold)' : '#FFFFFF'}">${escapeHtml(asg.mvpName)}</b> (${escapeHtml(asg.mvpLine)})
         </div>
       </div>
       <div class="btn-row">
         <button type="button" class="sec-btn" data-action="open-box" data-box-id="${escapeHtml(asg.boxId)}">${icon('boxScore', 15)} Box Score</button>
         <button type="button" class="full-btn" id="btn-resume-allstar" data-action="resume-allstar">Resume Season</button>
       </div>`;

  return `
    <div class="card allstar-card">
      <div class="card-header">
        <span class="pill sm gold">${icon('starFill', 11)} MID-SEASON BREAK</span>
        <span class="pill sm blue">${asg.year} ALL-STAR</span>
      </div>
      ${statusHtml}
      ${actionHtml}
    </div>

    <div class="card">
      <div class="card-header">
        <span class="card-title">${activeConf}ern All-Stars (12)</span>
        <div style="display:flex;gap:5px">
          <button type="button" class="pill sm ${activeConf === 'East' ? 'lime' : ''}" data-action="set-allstar-tab" data-conf="East">East</button>
          <button type="button" class="pill sm ${activeConf === 'West' ? 'lime' : ''}" data-action="set-allstar-tab" data-conf="West">West</button>
        </div>
      </div>
      <div class="item-list">
        ${roster.map((p) => `
          <div class="row-item ${p.isUser ? 'highlight' : ''}">
            <div class="row-info">
              <div class="row-title">
                ${escapeHtml(p.name)}
                <span class="pill sm">${escapeHtml(p.team)}</span>
                <span class="pill sm ${p.starter ? 'gold' : ''}">${p.starter ? 'STARTER' : 'RES'}</span>
              </div>
              <div class="row-desc">${p.pos} • ${p.ppg.toFixed(1)} PPG • ${p.rpg.toFixed(1)} RPG • ${p.apg.toFixed(1)} APG</div>
            </div>
            <span class="ovr-chip">${p.ovr}</span>
          </div>`).join('')}
      </div>
    </div>`;
}

function renderPlayInMatchRow(match, tag, myTeamId, state) {
  if (!match) return '';
  const isMine = match.a === myTeamId || match.b === myTeamId;
  const isRiv = isMine && !!getActiveRivalry(state, match.a, match.b);
  const done = !!match.winner;
  const scoreHtml = done
    ? `<span style="font-family:var(--font-rounded);font-weight:850;color:var(--lime)">${match.scoreA} – ${match.scoreB}</span>`
    : `<span style="font-size:11px;color:var(--muted)">vs</span>`;
  const boxBtn = match.boxId
    ? `<button type="button" class="pill sm blue" data-action="open-box" data-box-id="${escapeHtml(match.boxId)}">BOX</button>`
    : (isRiv ? `<span class="rivalry-badge sm">${icon('fire', 10)} RIVALRY</span>` : `<span class="pill sm">${tag}</span>`);

  return `
    <div class="series-box ${isMine ? 'mine' : ''}">
      <span style="min-width:74px"><b style="color:var(--muted)">(${match.sa})</b> <b style="${match.winner === match.a ? 'color:var(--green)' : ''}">${match.a}</b></span>
      ${scoreHtml}
      <span style="min-width:74px;text-align:right"><b style="${match.winner === match.b ? 'color:var(--green)' : ''}">${match.b}</b> <b style="color:var(--muted)">(${match.sb})</b></span>
      ${boxBtn}
    </div>`;
}

function renderPlayInView(state, lastBox) {
  const pi = state.playIn;
  const mt = getMyTeam(state);
  const myConfPi = pi[mt.conf];

  const userInCurrentStage = (() => {
    if (pi.stage === 0) {
      return [myConfPi.g78.a, myConfPi.g78.b, myConfPi.g910.a, myConfPi.g910.b].includes(mt.id);
    }
    if (pi.stage === 1 && myConfPi.g8Seed) {
      return [myConfPi.g8Seed.a, myConfPi.g8Seed.b].includes(mt.id);
    }
    return false;
  })();

  const statusPill = pi.mySeed <= 6
    ? `<span class="pill sm green">LOCKED #${pi.mySeed} SEED</span>`
    : (userInCurrentStage ? `<span class="pill sm accent">WIN OR GO HOME</span>` : `<span class="pill sm">WATCHING</span>`);

  const stageLabel = pi.stage === 0 ? 'Opening Round (7v8 & 9v10)' : 'Elimination Round (#8 Seed Decider)';

  return `
    <div class="card playin-card">
      <div class="card-header">
        <span class="card-title">${icon('bolt', 13)} NBA Play-In Tournament</span>
        ${statusPill}
      </div>
      <div style="font-size:17px;font-weight:850;letter-spacing:-0.02em;margin-bottom:4px">${stageLabel}</div>
      <div style="font-size:12px;color:var(--muted);line-height:1.45;margin-bottom:12px">
        7v8 winner locks the <b style="color:#FFFFFF">#7 seed</b>. 9v10 winner faces 7v8 loser for the <b style="color:#FFFFFF">#8 seed</b>.
      </div>

      <div style="display:flex;flex-direction:column;gap:12px;margin-bottom:4px">
        ${['East', 'West'].map((conf) => {
          const c = pi[conf];
          return `
            <div>
              <div style="font-size:10px;font-weight:800;color:var(--muted);letter-spacing:0.08em;text-transform:uppercase;margin-bottom:6px">${conf}ern Conference ${c.seed7 ? `• #7: ${c.seed7}` : ''}</div>
              <div class="item-list" style="gap:6px">
                ${renderPlayInMatchRow(c.g78, '7v8', mt.id, state)}
                ${renderPlayInMatchRow(c.g910, '9v10', mt.id, state)}
                ${c.g8Seed ? renderPlayInMatchRow(c.g8Seed, '#8 SEED', mt.id, state) : ''}
              </div>
            </div>`;
        }).join('')}
      </div>

      ${renderLastGameStrip(lastBox)}

      <div class="sim-grid-2">
        <button type="button" class="sim-pill accent-fill" id="btn-sim-playin-next" data-action="sim-playin" data-mode="next">
          ${userInCurrentStage ? 'Play Play-In Game' : 'Sim Round'}
        </button>
        <button type="button" class="sim-pill primary" id="btn-sim-playin-all" data-action="sim-playin" data-mode="all">
          Sim to Playoffs
        </button>
      </div>
    </div>`;
}

function renderOffseasonView(state, ui = {}) {
  const os = state.offseason;
  const p = state.player;
  const c = getCountry(p.nat);
  const ovr = getPlayerOVR(state);

  if (os.step === 'recap') {
    return renderTransactionsHub(state, ui, { isOffseasonRecap: true });
  }

  if (os.step === 'draft_room' && os.draftRoom) {
    return renderDraftRoomView(state, ui);
  }

  if (os.step === 'fiba_invite') {
    const cleanAwards = (os.awardsWon || []).map((a) => a.replace(/[^\x20-\x7E]/g, '').trim()).filter(Boolean);
    return `
      <div class="card">
        <div class="card-header">
          <span class="card-title">${icon('trophy', 13)} ${state.seasonYear} Season Recap</span>
          <span class="pill sm gold">Season ${state.seasonNum}</span>
        </div>
        <div class="fitness-grid-2" style="margin-bottom:10px">
          <div class="fitness-metric">
            <span class="fm-label">NBA CHAMPIONS</span>
            <span class="fm-val sm gold">${escapeHtml(os.champName)}</span>
          </div>
          <div class="fitness-metric">
            <span class="fm-label">LEAGUE MVP</span>
            <span class="fm-val sm sky">${escapeHtml(os.mvpName)}</span>
          </div>
        </div>
        <div style="padding-top:10px;border-top:0.5px solid var(--hairline);font-size:12.5px;color:var(--muted)">
          Your Honors: <b style="color:#FFFFFF">${cleanAwards.length ? escapeHtml(cleanAwards.join(' • ')) : 'None yet — keep grinding!'}</b>
        </div>
      </div>

      <div class="card fiba-card">
        <div class="card-header">
          <span class="pill sm blue">${icon('globe', 12)} INTERNATIONAL</span>
          <span class="pill sm gold">${escapeHtml(os.fibaEvent)}</span>
        </div>
        ${os.invitedFiba ? `
          <div style="font-size:18px;font-weight:850;letter-spacing:-0.02em;margin-bottom:5px">${c.flag} Team ${escapeHtml(c.name)} Call-Up</div>
          <div style="font-size:12.5px;color:var(--muted);line-height:1.45;margin-bottom:14px">
            Your national federation selected you for the <b style="color:#FFFFFF">${escapeHtml(os.fibaEvent)}</b>. Compete for Gold Medals, FIBA MVP, and massive global fans.
          </div>
          <div class="btn-row">
            <button type="button" class="full-btn blue" id="btn-accept-fiba" data-action="accept-fiba">Play for ${c.flag} ${escapeHtml(c.name)}</button>
            <button type="button" class="sec-btn" id="btn-decline-fiba" data-action="decline-fiba">Train (+130 TP)</button>
          </div>` : `
          <div style="font-size:17px;font-weight:850;letter-spacing:-0.02em;margin-bottom:5px">${c.flag} ${isPlayerInjured(p) && p.injury.gamesLeft > 15 ? `Rehabbing — Out for ${escapeHtml(c.name)}` : `Not Selected for ${escapeHtml(c.name)}`}</div>
          <div style="font-size:12.5px;color:var(--muted);line-height:1.45;margin-bottom:14px">
            ${isPlayerInjured(p) && p.injury.gamesLeft > 15
              ? `Team doctors held you out of national team camp to focus on <b style="color:var(--red)">${escapeHtml(p.injury.name)}</b> recovery. Summer rehab continues into preseason.`
              : `Team ${escapeHtml(c.name)} requires <b style="color:#FFFFFF">${c.callOvr}+ OVR</b> for international selection (Current: ${ovr} OVR). Hit the summer lab!`}
          </div>
          <button type="button" class="full-btn" id="btn-decline-fiba" data-action="decline-fiba">Summer Workout (+130 TP)</button>`}
      </div>`;
  }

  if (os.step === 'fiba_play' && os.fiba) {
    const f = os.fiba;
    const stages = ['Group Game 1', 'Group Game 2', 'Quarterfinal', 'Semifinal', f.eliminated ? 'Bronze Medal Game' : 'Gold Medal Game', 'Tournament Complete'];
    const nextOpp = f.teams.find((t) => t.id === f.oppOrder[Math.min(f.stage, f.oppOrder.length - 1)]) || f.teams[1];
    const cleanMedal = (f.medal || '').replace(/[^\x20-\x7E]/g, '').trim();

    return `
      <div class="card fiba-card">
        <div class="card-header">
          <span class="pill sm blue">${f.teams[0].flag} ${escapeHtml(f.event)}</span>
          <span class="pill sm gold">${f.w}-${f.l} • ${stages[Math.min(f.stage, 5)]}</span>
        </div>
        <div style="font-size:15px;font-weight:750;margin-bottom:12px">
          ${f.stage < 5
            ? `${escapeHtml(f.teams[0].fullName)} <span style="color:var(--muted);font-weight:500">vs</span> ${escapeHtml(nextOpp.fullName)}`
            : `Final Result: <span style="color:var(--gold)">${escapeHtml(cleanMedal)}</span> (${(f.ptsTot / Math.max(1, f.gp)).toFixed(1)} PPG)`}
        </div>
        ${f.stage < 5 ? `
          <div class="btn-row">
            <button type="button" class="full-btn blue" id="btn-fiba-next" data-action="sim-fiba" data-rest="false">${icon('play', 14)} Sim Next Game</button>
            <button type="button" class="sec-btn" id="btn-fiba-all" data-action="sim-fiba" data-rest="true">Sim Tournament</button>
          </div>` : `
          <button type="button" class="full-btn" id="btn-fiba-continue" data-action="proceed-draft">Continue to Draft &amp; Free Agency</button>`}
      </div>

      <div class="card">
        <div class="card-header"><span class="card-title">${icon('boxScore', 13)} Tournament Box Scores</span></div>
        ${f.logs.length === 0
          ? `<div style="font-size:12.5px;color:var(--muted)">Sim your first FIBA game above to log box scores.</div>`
          : `<div class="item-list">${f.logs.map((l) => `
              <button type="button" class="last-game flush" data-action="open-box" data-box-id="${escapeHtml(l.boxId)}">
                <span class="res-badge ${l.won ? 'win' : 'loss'}">${l.won ? 'W' : 'L'} ${escapeHtml(l.score)}</span>
                <span style="flex:1;font-size:12px;margin-left:4px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${escapeHtml(l.label)} vs ${escapeHtml(l.opp)}</span>
                <span style="color:var(--gold);font-size:11.5px;font-weight:750">${escapeHtml(l.line)}</span>
              </button>`).join('')}</div>`}
      </div>`;
  }

  // Step: draft_fa (NBA Draft + Interactive User Free Agency + GM Free Agent Signing)
  const allPicks = os.draftClass || [];
  const topLottery = allPicks.slice(0, 10);
  const myTeamPicks = allPicks.filter((d) => d.ownerTeamId === p.teamId);
  const termMode = ui.faTermMode === 'proveit' ? 'proveit' : 'max';

  return `
    ${os.fibaSummary ? `
      <div class="card fiba-card">
        <div class="card-title" style="margin-bottom:5px">${icon('globe', 13)} Summer International Report</div>
        <div style="font-size:13px;color:#FFFFFF;line-height:1.45">${escapeHtml(os.fibaSummary.replace(/[^\x20-\x7E]/g, '').trim())}</div>
      </div>` : ''}

    ${os.needsContract && !os.signed ? `
      <div class="card hero-card" id="user-fa-offers-card">
        <div class="card-header">
          <span class="card-title">${icon('deals', 13)} NBA Free Agency • Your Offers</span>
          <span class="pill sm accent">Contract Expired</span>
        </div>
        <div style="font-size:12px;color:var(--muted);line-height:1.4;margin-bottom:10px">
          Compare team tiers, star teammates, cap space, and promised roles. Toggle between <b style="color:#FFFFFF">Max Years</b> or a short <b style="color:var(--lime)">1+1 Prove-It (+4% AAV)</b> deal.
        </div>
        <div class="subtabs" style="margin-bottom:12px">
          <button type="button" class="subtab-btn ${termMode === 'max' ? 'active' : ''}" id="btn-fa-term-max" data-action="set-fa-term-mode" data-mode="max">Max Years (Security)</button>
          <button type="button" class="subtab-btn ${termMode === 'proveit' ? 'active' : ''}" id="btn-fa-term-proveit" data-action="set-fa-term-mode" data-mode="proveit">1+1 Prove-It (+4% AAV)</button>
        </div>
        <div class="item-list">
          ${os.offers.map((o, i) => {
            const dispYears = termMode === 'proveit' ? (o.proveItYears || 2) : o.years;
            const dispAnnual = termMode === 'proveit' ? (o.proveItAnnual || o.annual) : o.annual;
            return `
            <div class="fa-offer-card">
              <div class="fa-offer-top">
                <div style="min-width:0">
                  <div class="row-title">
                    ${escapeHtml(o.teamName)}
                    <span class="pill sm ${o.tierTone || 'blue'}">${escapeHtml(o.tier || 'Playoff Team')}</span>
                    ${o.isIncumbent
                      ? '<span class="pill sm gold">Bird Rights</span>'
                      : (o.capTag ? `<span class="pill sm green">${escapeHtml(o.capTag)}</span>` : '')}
                  </div>
                  <div class="row-desc" style="margin-top:3px">
                    OVR <b style="color:#FFFFFF">${o.teamOvr}</b>${o.record ? ` (${escapeHtml(o.record)})` : ''} • Role: <b style="color:var(--sky)">${escapeHtml(o.promisedRole || 'Starter')}</b>
                  </div>
                  ${o.starTeammates ? `<div class="row-desc" style="margin-top:2px">Core: <b style="color:var(--text-2)">${escapeHtml(o.starTeammates)}</b></div>` : ''}
                </div>
                <button type="button" class="buy-btn lime-btn" data-action="accept-offer" data-idx="${i}" data-term-mode="${termMode}">Sign</button>
              </div>
              <div class="fa-offer-bottom">
                <span>${termMode === 'proveit' ? '1+1 Prove-It (2 yrs)' : `${dispYears} Years Guaranteed`}</span>
                <span style="font-family:var(--font-rounded);font-weight:900;color:var(--green)">$${fmt(dispAnnual)}/yr</span>
              </div>
            </div>`;
          }).join('')}
        </div>
      </div>` : `
      <div class="card hero-card">
        <div class="card-header">
          <span class="card-title">${icon('sparkles', 13)} ${state.seasonYear} Offseason Free Agency</span>
          <span class="pill sm green">${p.contract.yearsLeft} yr(s) left</span>
        </div>
        <div style="font-size:12.5px;color:var(--muted);margin-bottom:12px;line-height:1.45">
          AI franchises completed Wave 1 signings &amp; offseason blockbuster trades. Pitch available Free Agents below (if GM power is unlocked), then finalize the market to view the <b style="color:#FFFFFF">Top 10 League Moves</b>!
        </div>
        <button type="button" class="full-btn" id="btn-offseason-recap" data-action="finalize-offseason-recap">
          Finalize Free Agency &amp; View Offseason Recap
        </button>
      </div>`}

    ${renderSignFreeAgentsCard(state, ui)}

    ${renderDraftRecapCard(state)}`;
}

export function renderAttributesCard(state) {
  const p = state.player;
  const orderedAttrs = ATTR_DISPLAY_ORDER
    .map((k) => ATTR_META.find((m) => m.k === k))
    .filter(Boolean);

  return `
    <div class="card">
      <div class="card-header">
        <span class="card-title">${icon('sliders', 13)} 2K27 Attributes • ${escapeHtml(p.archetype)}</span>
        <span class="pill sm blue">${fmt(state.tp)} TP</span>
      </div>
      <div class="attr-list">
        ${orderedAttrs.map((m) => {
          const v = p.attrs[m.k];
          const c = getAttrCost(state, m.k);
          const cap = c.cap || 95;
          const max = v >= cap;
          const locked = max || state.tp < c.tp || state.cash < c.cash;
          const duoProg = (p.skillProgress && p.skillProgress[m.k]) || 0;
          const col = ATTR_COLORS[m.k] || { hex: '#38BDF8', label: m.label };
          const pctWidth = Math.min(100, Math.max(4, (v / 99) * 100));
          const capWidth = Math.min(100, Math.max(pctWidth, (cap / 99) * 100));
          const linkedBadges = BADGES.filter((b) => b.attr === m.k).slice(0, 2);

          return `
            <div class="attr-row">
              <div class="attr-main">
                <div class="attr-top-line">
                  <div class="attr-label-group">
                    <span class="attr-name" style="color:${col.hex}">${escapeHtml(m.label)}</span>
                    <span class="attr-rating" style="color:#FFFFFF">${v}<span style="font-size:11px;font-weight:700;color:var(--muted)">/${cap}</span></span>
                  </div>
                  ${!max && duoProg > 0 ? `<span class="attr-duo-tag">Duo ${duoProg}%</span>` : ''}
                </div>
                <div class="attr-bar-wrap">
                  <div class="attr-bar-track">
                    <div class="attr-cap-zone" style="width:${capWidth}%"></div>
                    <div class="attr-bar-fill" style="width:${pctWidth}%;background:${col.hex}">
                      <span class="attr-cap-marker"></span>
                    </div>
                  </div>
                  ${linkedBadges.length > 0 ? `
                    <div class="attr-mini-shields">
                      ${linkedBadges.map((b) => {
                        const t = getBadgeTier(b, p.attrs, p.inheritedBadgeId);
                        return `<button type="button" class="mini-shield-btn" data-action="open-badge" data-badge-id="${b.id}" title="${escapeHtml(b.name)} (${TIER_NAMES[t]})">${renderBadgeShieldSvg(b.id, t, 22)}</button>`;
                      }).join('')}
                    </div>` : ''}
                </div>
              </div>
              ${max
                ? `<button type="button" class="upgrade-pill maxed" disabled>CAP</button>`
                : `<button type="button" class="upgrade-pill" data-action="buy-attr" data-attr="${m.k}" ${locked ? 'disabled' : ''}>${fmt(c.tp)} TP<span class="sub-cost">$${fmt(c.cash)}</span></button>`}
            </div>`;
        }).join('')}
      </div>
    </div>`;
}

export function renderBadgesCard(state) {
  const p = state.player;
  const inheritedId = p.inheritedBadgeId || null;
  const bFx = getAllBadgeEffects(p.attrs, inheritedId);
  return `
    <div class="card">
      <div class="card-header">
        <span class="card-title">${icon('shield', 13)} 2K27 Shield Loadout</span>
        <span class="pill sm ${bFx.legendCount > 0 ? 'accent' : 'purple'}">${bFx.legendCount} Legend</span>
      </div>
      <div style="font-size:12px;color:var(--muted);margin-bottom:6px;line-height:1.4">
        Tap any shield crest to inspect requirements and live game buffs. Tiers scale from Bronze to Hall of Fame &amp; Legend.
      </div>
      ${BADGE_CATEGORIES.map((cat) => {
        const items = BADGES.filter((b) => b.cat === cat.key);
        if (items.length === 0) return '';
        const unlockedInCat = items.filter((b) => getBadgeTier(b, p.attrs, inheritedId) > 0).length;
        return `
          <div class="badge-cat-block">
            <div class="badge-cat-header">
              <span class="badge-cat-title" style="color:${cat.hex}">
                <span class="badge-cat-dot" style="background:${cat.hex}"></span>
                ${escapeHtml(cat.label)}
              </span>
              <span style="font-size:11px;font-weight:700;color:var(--muted)">${unlockedInCat}/${items.length}</span>
            </div>
            <div class="shield-grid">
              ${items.map((b) => {
                const tier = getBadgeTier(b, p.attrs, inheritedId);
                const isLegacy = inheritedId === b.id;
                return `
                  <button type="button" class="shield-tile tier-${tier} ${isLegacy ? 'legacy-dna' : ''}" data-action="open-badge" data-badge-id="${b.id}">
                    ${renderBadgeShieldSvg(b.id, tier, 44)}
                    <span class="shield-name">${escapeHtml(b.name)}</span>
                    <span class="tier-tag t${tier}">${TIER_NAMES[tier]}${isLegacy ? ' • DNA' : ''}</span>
                  </button>`;
              }).join('')}
            </div>
          </div>`;
      }).join('')}
    </div>`;
}

export function renderBoxLogsCard(state) {
  return `
    <div class="card">
      <div class="card-header">
        <span class="card-title">${icon('boxScore', 13)} Recent Box Scores</span>
        <span class="pill sm gold">Last ${state.gameLogs.length}</span>
      </div>
      ${state.gameLogs.length === 0
        ? `<div style="font-size:12.5px;color:var(--muted)">Sim games to record full 10-man box scores.</div>`
        : `<div class="item-list">${state.gameLogs.map((box) => {
            const typeBadge = getBoxTypeBadge(box.type);
            const rivBadge = box.isRivalry ? `<span class="rivalry-badge sm">${icon('fire', 10)} RIVALRY</span>` : '';
            if (!box.userSide) {
              return `
                <button type="button" class="last-game flush" data-action="open-box" data-box-id="${escapeHtml(box.id)}">
                  <span class="res-badge neutral">${escapeHtml(box.a.id)} ${box.a.score}-${box.b.score} ${escapeHtml(box.b.id)}</span>
                  <span style="flex:1;font-size:12px;display:flex;align-items:center;gap:5px;min-width:0;overflow:hidden">${typeBadge} <span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${escapeHtml(box.label)}</span></span>
                  <span style="color:var(--sky);font-size:10.5px;font-weight:750">SPEC</span>
                </button>`;
            }
            const myS = box.userSide === 'A' ? box.a : box.b;
            const opS = box.userSide === 'A' ? box.b : box.a;
            const ul = myS.lines.find((x) => x.isUser);
            const won = myS.score > opS.score;
            const coachTop = box.isCoachGame ? [...myS.lines].sort((x, y) => y.pts - x.pts)[0] : null;
            const rightStat = ul
              ? `${ul.pts}P/${ul.reb}R/${ul.ast}A`
              : (box.isCoachGame && coachTop
                ? `${coachTop.name.split(' ').slice(-1)[0]} ${coachTop.pts}P`
                : (box.userDnp ? 'DNP • INJ' : 'BOX'));
            return `
              <button type="button" class="last-game flush" data-action="open-box" data-box-id="${escapeHtml(box.id)}">
                <span class="res-badge ${won ? 'win' : 'loss'}">${won ? 'W' : 'L'} ${myS.score}-${opS.score}</span>
                <span style="flex:1;font-size:12px;display:flex;align-items:center;gap:5px;min-width:0;overflow:hidden">${typeBadge}${rivBadge} <span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${escapeHtml(box.label)} vs <b>${escapeHtml(opS.id)}</b></span></span>
                <span style="font-family:var(--font-rounded);color:${ul ? 'var(--lime)' : (box.isCoachGame ? 'var(--sky)' : (box.userDnp ? 'var(--red)' : 'var(--muted)'))};font-size:11.5px;font-weight:800;flex-shrink:0">${escapeHtml(rightStat)}</span>
              </button>`;
          }).join('')}</div>`}
    </div>`;
}

export function renderInjuryRecoveryCard(state) {
  if (!isPlayerInjured(state.player)) return '';
  const inj = state.player.injury;
  const med = getMedicalStaffBenefits(state.staff?.medical || 1);
  const doneGames = Math.max(0, (inj.gamesTotal || inj.gamesLeft) - inj.gamesLeft);
  const pct = Math.min(96, Math.max(6, Math.round((doneGames / Math.max(1, inj.gamesTotal || inj.gamesLeft)) * 100)));
  const isPlayingHurt = isUserPlayingThrough(state);

  const medNote = med.level > 1
    ? `Bio-Lab Lv.${med.level}: -${Math.round(med.riskReduction * 100)}% risk, -${Math.round(med.recoverySpeedup * 100)}% recovery time`
    : 'Bio-Lab Lv.1: Upgrade Medical Staff to shorten recovery by 10–25%';

  const modeToggleHtml = inj.canPlayThrough
    ? `
      <div class="injury-mode-row" role="group" aria-label="Injury management choice">
        <button type="button" class="injury-mode-btn ${!isPlayingHurt ? 'active' : ''}" id="btn-injury-rest" data-action="set-injury-mode" data-mode="rest">
          <span class="imb-title">Rest &amp; Heal 100%</span>
          <span class="imb-sub">DNP – Injured • Zero setback risk</span>
        </button>
        <button type="button" class="injury-mode-btn ${isPlayingHurt ? 'active pain' : ''}" id="btn-injury-play" data-action="set-injury-mode" data-mode="play">
          <span class="imb-title">Play Through Pain</span>
          <span class="imb-sub">-${PLAY_THROUGH_OVR_PENALTY} OVR • Aggravation risk</span>
        </button>
      </div>`
    : `<div class="injury-locked-note">Team doctors require full rest for this ${escapeHtml(inj.tierLabel.toLowerCase())} injury (DNP – Injured).</div>`;

  return `
    <div class="card injury-card" id="injury-recovery-card">
      <div class="card-header">
        <span class="card-title" style="color:var(--red)">${icon('medicalCross', 13)} Injury Recovery</span>
        ${renderInjuryBadge(inj)}
      </div>
      <div class="injury-hero-row">
        <div>
          <div class="injury-name">${escapeHtml(inj.name)}</div>
          <div class="injury-meta">
            <span class="pill sm ${inj.tier === 'major' ? 'red' : (inj.tier === 'moderate' ? 'accent' : '')}">${escapeHtml(inj.tierLabel)}</span>
            <span>${inj.gamesLeft} of ${inj.gamesTotal} game${inj.gamesTotal === 1 ? '' : 's'} remaining</span>
          </div>
        </div>
      </div>
      <div class="progress-track injury-track">
        <div class="progress-fill injury-fill" style="width:${pct}%"></div>
      </div>
      <div class="injury-med-note">${escapeHtml(medNote)}</div>
      ${modeToggleHtml}
      <button type="button" class="full-btn injury-cta" id="btn-sim-healthy" data-action="sim-until-healthy">
        ${icon('medicalCross', 14)} Sim Until Healthy (${inj.gamesLeft}G)
      </button>
    </div>`;
}

export function renderSkillsNestedView(state, ui) {
  const bFx = getAllBadgeEffects(state.player.attrs, state.player.inheritedBadgeId);
  const active = ui.skillsSub === 'badges' ? 'badges' : 'train';
  const subBar = `
    <div class="subtabs">
      <button type="button" class="subtab-btn ${active === 'train' ? 'active' : ''}" data-action="set-skills-sub" data-sub="train">Attributes</button>
      <button type="button" class="subtab-btn ${active === 'badges' ? 'active' : ''}" data-action="set-skills-sub" data-sub="badges">Badges (${bFx.unlockedCount}/${BADGES.length})</button>
    </div>`;
  return subBar + (active === 'badges' ? renderBadgesCard(state) : renderAttributesCard(state));
}

export function renderCareerView(state, ui) {
  // Head Coach & GM Mode transforms the Career tab into a full Coach Dashboard
  if (isCoachMode(state)) {
    return renderCoachDashboardView(state, ui, {
      renderAllStarView,
      renderPlayInView,
      renderBoxLogsCard
    });
  }

  if (state.phase === 'offseason' && state.offseason) {
    return renderOffseasonView(state, ui);
  }

  const p = state.player;
  const mt = getMyTeam(state);
  const g = Math.max(1, p.seasonStats.gp);
  const { mpg } = getPlayerRoleAndMinutes(state);
  const seed = getConfStandings(state, mt.conf).findIndex((t) => t.id === mt.id) + 1;
  const lastBox = state.gameLogs[0] || null;
  const chem = getChemistryProfile(state.chemistry);
  const sittingOut = isUserSittingOut(state);
  const playingHurt = isUserPlayingThrough(state);

  // Gentle Age 38+ Veteran Retirement Reflection Reminder
  const retireReminderHTML = shouldShowRetirementReminder(state) ? `
    <div class="card retire-reminder-card" id="retirement-reminder-banner">
      <div class="card-header" style="margin-bottom:6px">
        <span class="card-title" style="color:var(--gold)">${icon('crown', 13)} Veteran Twilight • Age ${p.age}</span>
        <button type="button" class="pill sm" data-action="dismiss-retire-reminder">Later</button>
      </div>
      <div style="font-size:12px;color:var(--text-2);line-height:1.45;margin-bottom:10px">
        Father Time is undefeated — your athleticism is winding down. Step into <b style="color:var(--sky)">Head Coach &amp; GM Mode</b> or pass your empire to a <b style="color:var(--lime)">Next-Gen Heir</b> whenever you are ready.
      </div>
      <button type="button" class="full-btn" data-action="nav-route" data-route="sys-retirement">
        ${icon('crown', 14)} Open Retirement Ceremony
      </button>
    </div>` : '';

  // Career Decision Card (General + Low-Chemistry Locker Room Crisis)
  let dilemmaHTML = '';
  if (state.pendingDilemma) {
    const d = resolveDilemmaByRef(state.pendingDilemma);
    if (d) {
      const isCrisis = state.pendingDilemma.pool === 'locker';
      dilemmaHTML = `
        <div class="card dilemma-card ${isCrisis ? 'crisis-card' : ''}">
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

  // Active Injury Recovery Card (shown in Regular Season, Play-In, and Playoffs)
  const injuryHTML = (state.phase === 'regular' || state.phase === 'playin' || state.phase === 'playoffs')
    ? renderInjuryRecoveryCard(state)
    : '';

  const chemPillHtml = `
    <button type="button" class="chem-pill" id="btn-open-chem" data-action="open-chemistry" style="--chem-hex:${chem.hex};--chem-rgb:${chem.rgb}">
      <span class="chem-dot"></span>
      <span>Chem ${chem.rounded}% • ${chem.name}</span>
      ${icon('chevronRight', 12)}
    </button>`;

  // Primary Phase Card
  let simPanel = '';
  if (state.phase === 'allstar' && state.allStar) {
    simPanel = renderAllStarView(state, ui);
  } else if (state.phase === 'playin' && state.playIn) {
    simPanel = renderPlayInView(state, lastBox);
  } else if (state.phase === 'regular') {
    const pct = (state.gameDay / 82) * 100;
    const fgPct = p.seasonStats.fga > 0 ? ((p.seasonStats.fgm / p.seasonStats.fga) * 100).toFixed(1) : '0.0';
    const seedTone = seed <= 6 ? 'green' : (seed <= 10 ? 'accent' : 'red');
    const milestoneTxt = !state.allStarDone && state.gameDay < ALL_STAR_GAME_DAY
      ? `All-Star in ${ALL_STAR_GAME_DAY - state.gameDay}G`
      : `${82 - state.gameDay}G to Play-In`;

    const nextOppId = ensureNextOpponent(state);
    const nextOpp = state.league.find((t) => t.id === nextOppId);
    const nextRiv = nextOpp ? getActiveRivalry(state, mt.id, nextOpp.id) : null;

    // Quick Duo Workout summary card
    const duoPartnerId = mt.roster.some((r) => r.id === ui.duoPartnerId)
      ? ui.duoPartnerId
      : (mt.roster.find((r) => !isPlayerInjured(r))?.id || mt.roster[0]?.id || '');
    const duoPrev = previewDuoWorkout(state, duoPartnerId);
    const duoQuickCard = duoPrev ? `
      <button type="button" class="duo-quick-card" data-action="jump-duo">
        <div class="duo-quick-left">
          <div class="duo-quick-kicker">
            DUO WORKOUT • ${duoPrev.userOut ? '<span style="color:var(--red)">INJURED</span>' : (duoPrev.cooldown === 0 ? '<span style="color:var(--green)">READY</span>' : `${duoPrev.cooldown}G COOLDOWN`)}
          </div>
          <div class="duo-quick-title">${escapeHtml(duoPrev.teammate.name)} <span style="color:var(--muted);font-weight:600">(${duoPrev.teammate.pos} • ${duoPrev.teammate.ovr} OVR)</span></div>
          <div class="duo-quick-sub">
            <span style="color:var(--green)">+${duoPrev.tpGain} TP</span> • POT ${duoPrev.teammate.pot} • ${escapeHtml(duoPrev.focus.label)}
          </div>
        </div>
        <span style="color:var(--muted);display:inline-flex">${icon('chevronRight', 18)}</span>
      </button>` : '';

    const simBtnLabel = sittingOut
      ? `SIM NEXT GAME (DNP • OUT ${p.injury.gamesLeft}G)`
      : (playingHurt
        ? `PLAY THROUGH PAIN (-${PLAY_THROUGH_OVR_PENALTY} OVR)`
        : (nextRiv ? `PLAY RIVALRY GAME (${nextOpp.id})` : 'SIM NEXT GAME'));

    simPanel = `
      <div class="card hero-card">
        <div class="hero-kicker">
          <span>GAME ${Math.min(82, state.gameDay + 1)} OF 82 • REGULAR SEASON</span>
          <span class="pill sm ${seedTone}" id="career-seed-pill">#${seed} ${mt.conf} (${mt.w}-${mt.l})</span>
        </div>
        <h2 class="hero-title">${escapeHtml(mt.city)} ${escapeHtml(mt.name)}</h2>
        <div class="hero-status-bar">
          ${chemPillHtml}
          <span class="hero-meta-compact">Team <b>${Math.round(getTeamOVR(state, mt))}</b> • <b style="color:${sittingOut ? 'var(--red)' : 'var(--team-primary)'}">${sittingOut ? 'DNP' : `${mpg} MPG`}</b> • FG <b>${fgPct}%</b></span>
        </div>
        ${nextOpp ? `
          <div class="next-matchup-strip ${nextRiv ? 'rivalry' : ''}" id="next-matchup-strip">
            <span style="font-size:11.5px;color:var(--text-2);font-weight:650;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">
              Next: <b style="color:#FFFFFF">vs ${escapeHtml(nextOpp.city)} ${escapeHtml(nextOpp.name)}</b> <span style="color:var(--muted)">(${nextOpp.w}-${nextOpp.l})</span>
            </span>
            <span style="display:inline-flex;align-items:center;gap:5px;flex-shrink:0">
              ${nextRiv ? `<span class="rivalry-badge sm">${icon('fire', 10)} RIVALRY${nextRiv.levelName ? ` • ${escapeHtml(nextRiv.levelName.toUpperCase())}` : ''}</span>` : `<span style="font-size:10.5px;color:var(--muted);font-weight:650">${milestoneTxt}</span>`}
            </span>
          </div>` : ''}
        <div class="progress-track"><div class="progress-fill" style="width:${pct}%"></div></div>

        <button type="button" class="hero-sim-cta" id="btn-sim-1" data-action="sim-games" data-count="1">
          ${icon('play', 14)} ${simBtnLabel}
        </button>
        <div class="sim-secondary-row">
          <button type="button" class="sim-pill" id="btn-sim-5" data-action="sim-games" data-count="5">+5G</button>
          <button type="button" class="sim-pill" id="btn-sim-15" data-action="sim-games" data-count="15">+15G</button>
          <button type="button" class="sim-pill" id="btn-sim-season" data-action="sim-games" data-count="82">SEASON</button>
        </div>

        <div class="fitness-grid-4">
          <div class="fitness-metric center">
            <span class="fm-label">PPG</span>
            <span class="fm-val lime" id="stat-ppg">${(p.seasonStats.pts / g).toFixed(1)}</span>
          </div>
          <div class="fitness-metric center">
            <span class="fm-label">RPG</span>
            <span class="fm-val purple" id="stat-rpg">${(p.seasonStats.reb / g).toFixed(1)}</span>
          </div>
          <div class="fitness-metric center">
            <span class="fm-label">APG</span>
            <span class="fm-val amber" id="stat-apg">${(p.seasonStats.ast / g).toFixed(1)}</span>
          </div>
          <div class="fitness-metric center">
            <span class="fm-label">/ GAME</span>
            <span class="fm-val sm green" id="stat-pay" style="padding-top:3px">+$${fmt(getNetPayPerGame(state))}</span>
          </div>
        </div>

        ${renderLastGameStrip(lastBox)}
      </div>
      ${duoQuickCard}`;
  } else if (state.phase === 'playoffs' && state.playoffs) {
    const rNames = ['First Round', 'Conference Semis', 'Conference Finals', 'NBA FINALS'];
    const po = state.playoffs;
    const mySer = po.series.find((x) => x.a === mt.id || x.b === mt.id);
    const poRiv = mySer ? getActiveRivalry(state, mySer.a, mySer.b) : null;
    simPanel = `
      <div class="card playoff-card">
        <div class="card-header">
          <span class="card-title">${icon('trophy', 13)} NBA Playoffs • ${rNames[po.round]}</span>
          ${poRiv
            ? `<span class="rivalry-badge sm">${icon('fire', 10)} ${escapeHtml((poRiv.levelName || 'Heated').toUpperCase())} RIVALRY</span>`
            : `<span class="pill sm ${mySer ? 'red' : ''}">${mySer ? 'IN CONTENTION' : 'WATCHING'}</span>`}
        </div>
        ${mySer ? `
          <div style="font-family:var(--font-rounded);font-size:20px;font-weight:900;letter-spacing:-0.02em;margin-bottom:8px">
            (${mySer.sa}) ${mySer.a} <span style="color:var(--lime)">${mySer.wa} – ${mySer.wb}</span> ${mySer.b} (${mySer.sb})
          </div>
          <div style="margin-bottom:8px">${chemPillHtml}</div>` : `
          <div style="font-size:12.5px;color:var(--muted);margin-bottom:6px">Eliminated from Playoffs. Sim forward to enter Offseason &amp; FIBA.</div>`}
        ${renderLastGameStrip(lastBox)}
        <div class="sim-grid-3">
          <button type="button" class="sim-pill primary" id="btn-po-game" data-action="sim-playoff" data-mode="game">Sim Game</button>
          <button type="button" class="sim-pill" id="btn-po-round" data-action="sim-playoff" data-mode="round">Sim Round</button>
          <button type="button" class="sim-pill" id="btn-po-all" data-action="sim-playoff" data-mode="all">Sim All</button>
        </div>
      </div>`;
  }

  // Retirement Ceremony quick strip when Age 34+ or Season 8+ (and not already showing Age 38+ card)
  const retireStripHTML = (canRetire(state) && !retireReminderHTML) ? `
    <button type="button" class="duo-quick-card" id="btn-career-retirement" data-action="nav-route" data-route="sys-retirement">
      <div class="duo-quick-left">
        <div class="duo-quick-kicker">RETIREMENT &amp; LEGACY • UNLOCKED</div>
        <div class="duo-quick-title">Hall of Fame Ceremony &amp; Dynasty Paths</div>
        <div class="duo-quick-sub">Retire into Head Coach &amp; GM Mode or draft your Gen ${(state.dynasty?.generation || 1) + 1} Heir</div>
      </div>
      <span style="color:var(--gold);display:inline-flex">${icon('chevronRight', 18)}</span>
    </button>` : '';

  // iOS Segmented Control: Attributes | Badges | Box Logs
  const bFx = getAllBadgeEffects(p.attrs, p.inheritedBadgeId);
  const subBar = `
    <div class="subtabs">
      <button type="button" class="subtab-btn ${ui.careerSub === 'train' ? 'active' : ''}" id="sub-train" data-action="set-career-sub" data-sub="train">Attributes</button>
      <button type="button" class="subtab-btn ${ui.careerSub === 'badges' ? 'active' : ''}" id="sub-badges" data-action="set-career-sub" data-sub="badges">Badges (${bFx.unlockedCount}/${BADGES.length})</button>
      <button type="button" class="subtab-btn ${ui.careerSub === 'gamelog' ? 'active' : ''}" id="sub-gamelog" data-action="set-career-sub" data-sub="gamelog">Box Logs (${state.gameLogs.length})</button>
    </div>`;

  const subBody = ui.careerSub === 'train'
    ? renderAttributesCard(state)
    : (ui.careerSub === 'badges' ? renderBadgesCard(state) : renderBoxLogsCard(state));

  return retireReminderHTML + dilemmaHTML + injuryHTML + simPanel + retireStripHTML + subBar + subBody;
}
