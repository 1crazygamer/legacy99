import {
  ATTR_META,
  BADGES,
  TIER_NAMES,
  DILEMMAS,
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
import { ALL_STAR_GAME_DAY, getConfStandings } from '../engine/seasonFlow.js';

function renderLastGameStrip(box) {
  if (!box) return '';
  if (!box.userSide) {
    return `
      <button type="button" class="last-game" data-action="open-box" data-box-id="${escapeHtml(box.id)}">
        <span class="res-badge neutral">${escapeHtml(box.a.id)} ${box.a.score}-${box.b.score} ${escapeHtml(box.b.id)}</span>
        <span style="color:var(--muted);font-size:11px;flex:1;text-align:right">${escapeHtml(box.label)}</span>
        <span class="pill blue" style="font-size:9px;padding:2px 6px">BOX</span>
      </button>`;
  }

  const myS = box.userSide === 'A' ? box.a : box.b;
  const opS = box.userSide === 'A' ? box.b : box.a;
  const ul = myS.lines.find((x) => x.isUser);
  const won = myS.score > opS.score;
  const lineTxt = ul ? `${ul.pts}P • ${ul.reb}R • ${ul.ast}A` : '';

  return `
    <button type="button" class="last-game" data-action="open-box" data-box-id="${escapeHtml(box.id)}">
      <span class="res-badge ${won ? 'win' : 'loss'}">${won ? 'W' : 'L'} ${myS.score}-${opS.score} vs ${escapeHtml(opS.id)}</span>
      <span style="color:var(--muted);font-size:11px;flex:1;text-align:right">${lineTxt}</span>
      <span class="pill blue" style="font-size:9px;padding:2px 6px">BOX</span>
    </button>`;
}

function getBoxTypeBadge(type) {
  switch (type) {
    case 'allstar': return `<span class="pill gold" style="font-size:8.5px;padding:1px 5px">ASG</span>`;
    case 'playin': return `<span class="pill accent" style="font-size:8.5px;padding:1px 5px">PLAY-IN</span>`;
    case 'playoff': return `<span class="pill red" style="font-size:8.5px;padding:1px 5px">PO</span>`;
    case 'fiba': return `<span class="pill blue" style="font-size:8.5px;padding:1px 5px">FIBA</span>`;
    default: return '';
  }
}

function renderAllStarView(state, ui) {
  const asg = state.allStar;
  const activeConf = ui.allStarTab || (asg.userConf || 'East');
  const roster = activeConf === 'East' ? asg.east : asg.west;

  const statusHtml = asg.userSelected
    ? `<div style="font-size:15px;font-weight:850;color:var(--gold);margin-bottom:4px">🌟 Selected as ${asg.userConf} All-Star ${asg.userStarter ? 'Starter' : 'Reserve'}!</div>
       <div style="font-size:12px;color:var(--muted);line-height:1.4;margin-bottom:10px">You earned a spot among the league's top 24 stars. Step onto the All-Star floor and chase All-Star Game MVP honors.</div>`
    : `<div style="font-size:14.5px;font-weight:800;margin-bottom:4px">All-Star Break • Game 45/82</div>
       <div style="font-size:12px;color:var(--muted);line-height:1.4;margin-bottom:10px">You did not make the ${asg.year} All-Star roster this season. Sim & spectate the All-Star Game box score or jump straight into the second half.</div>`;

  const actionHtml = !asg.played
    ? (asg.userSelected
        ? `<button type="button" class="full-btn" id="btn-sim-allstar" data-action="sim-allstar">Play ${asg.year} All-Star Game</button>`
        : `<div class="btn-row">
             <button type="button" class="full-btn" id="btn-sim-allstar" data-action="sim-allstar">Sim & Spectate ASG</button>
             <button type="button" class="sec-btn" id="btn-resume-allstar" data-action="resume-allstar">Skip to Game 46</button>
           </div>`)
    : `<div style="background:var(--surface-2);border:1px solid var(--border);border-radius:10px;padding:10px;margin-bottom:10px">
         <div style="display:flex;justify-content:space-between;align-items:center;font-size:14px;font-weight:850;margin-bottom:4px">
           <span>EAST ${asg.eastScore} — ${asg.westScore} WEST</span>
           <span class="pill gold">FINAL</span>
         </div>
         <div style="font-size:12px;color:var(--muted)">
           All-Star MVP: <b style="color:${asg.userWonMvp ? 'var(--gold)' : 'var(--text)'}">${escapeHtml(asg.mvpName)}</b> (${escapeHtml(asg.mvpLine)})
         </div>
       </div>
       <div class="btn-row">
         <button type="button" class="sec-btn" data-action="open-box" data-box-id="${escapeHtml(asg.boxId)}">View Box Score</button>
         <button type="button" class="full-btn" id="btn-resume-allstar" data-action="resume-allstar">Resume Season (G46)</button>
       </div>`;

  return `
    <div class="allstar-banner">
      <div class="card-header">
        <span class="pill gold">⭐ MID-SEASON BREAK</span>
        <span class="pill blue">${asg.year} NBA ALL-STAR</span>
      </div>
      ${statusHtml}
      ${actionHtml}
    </div>

    <div class="card">
      <div class="card-header">
        <span class="card-title">${activeConf}ern All-Stars (12)</span>
        <div style="display:flex;gap:5px">
          <button type="button" class="pill ${activeConf === 'East' ? 'gold' : ''}" data-action="set-allstar-tab" data-conf="East">East</button>
          <button type="button" class="pill ${activeConf === 'West' ? 'gold' : ''}" data-action="set-allstar-tab" data-conf="West">West</button>
        </div>
      </div>
      <div class="item-list">
        ${roster.map((p) => `
          <div class="row-item alt ${p.isUser ? 'highlight' : ''}" style="padding:8px 10px">
            <div class="row-info">
              <div class="row-title">
                ${escapeHtml(p.name)}
                <span class="pill" style="font-size:9px">${escapeHtml(p.team)}</span>
                <span class="pill ${p.starter ? 'gold' : ''}" style="font-size:9px">${p.starter ? 'STARTER' : 'RES'}</span>
              </div>
              <div class="row-desc">${p.pos} • ${p.ppg.toFixed(1)} PPG • ${p.rpg.toFixed(1)} RPG • ${p.apg.toFixed(1)} APG</div>
            </div>
            <span class="row-lvl">${p.ovr}</span>
          </div>`).join('')}
      </div>
    </div>`;
}

function renderPlayInMatchRow(match, tag, myTeamId) {
  if (!match) return '';
  const isMine = match.a === myTeamId || match.b === myTeamId;
  const done = !!match.winner;
  const scoreHtml = done
    ? `<span style="font-weight:850;color:var(--gold)">${match.scoreA} - ${match.scoreB}</span>`
    : `<span style="font-size:10px;color:var(--muted)">vs</span>`;
  const boxBtn = match.boxId
    ? `<button type="button" class="pill blue" style="font-size:9px;padding:2px 6px" data-action="open-box" data-box-id="${escapeHtml(match.boxId)}">BOX</button>`
    : `<span class="pill" style="font-size:9px">${tag}</span>`;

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
    ? `<span class="pill green">LOCKED #${pi.mySeed} SEED</span>`
    : (userInCurrentStage ? `<span class="pill accent">WIN OR GO HOME</span>` : `<span class="pill">WATCHING</span>`);

  const stageLabel = pi.stage === 0 ? 'Opening Round (7v8 & 9v10)' : 'Elimination Round (#8 Seed Decider)';

  return `
    <div class="playin-banner">
      <div class="card-header">
        <span class="card-title">NBA Play-In Tournament</span>
        ${statusPill}
      </div>
      <div style="font-size:13.5px;font-weight:800;margin-bottom:4px">${stageLabel}</div>
      <div style="font-size:11.5px;color:var(--muted);line-height:1.4;margin-bottom:8px">
        7v8 winner takes the <b>#7 seed</b>. 9v10 winner faces 7v8 loser for the <b>#8 seed</b>.
      </div>

      <div style="display:flex;flex-direction:column;gap:8px;margin-bottom:8px">
        ${['East', 'West'].map((conf) => {
          const c = pi[conf];
          return `
            <div>
              <div style="font-size:10px;font-weight:800;color:var(--muted);letter-spacing:0.08em;text-transform:uppercase;margin-bottom:4px">${conf}ern Conference ${c.seed7 ? `• #7: ${c.seed7}` : ''}</div>
              <div class="item-list" style="gap:5px">
                ${renderPlayInMatchRow(c.g78, '7v8', mt.id)}
                ${renderPlayInMatchRow(c.g910, '9v10', mt.id)}
                ${c.g8Seed ? renderPlayInMatchRow(c.g8Seed, '#8 SEED', mt.id) : ''}
              </div>
            </div>`;
        }).join('')}
      </div>

      ${renderLastGameStrip(lastBox)}

      <div class="sim-grid-2">
        <button type="button" class="sim-btn accent-fill" id="btn-sim-playin-next" data-action="sim-playin" data-mode="next">
          ${userInCurrentStage ? 'Play Next Play-In Game' : 'Sim Play-In Round'}
        </button>
        <button type="button" class="sim-btn primary" id="btn-sim-playin-all" data-action="sim-playin" data-mode="all">
          Sim Play-In → Playoffs
        </button>
      </div>
    </div>`;
}

function renderOffseasonView(state) {
  const os = state.offseason;
  const p = state.player;
  const c = getCountry(p.nat);
  const ovr = getPlayerOVR(state);

  if (os.step === 'fiba_invite') {
    return `
      <div class="card" style="border-color:rgba(229,192,123,0.42)">
        <div class="card-header">
          <span class="card-title">${state.seasonYear} Season Recap</span>
          <span class="pill gold">Season ${state.seasonNum}</span>
        </div>
        <div style="font-size:12.5px;line-height:1.7">
          🏆 <b>NBA Champions:</b> ${escapeHtml(os.champName)}<br>
          🏅 <b>League MVP:</b> ${escapeHtml(os.mvpName)}<br>
          🌟 <b>Your Honors:</b> ${os.awardsWon.length ? os.awardsWon.join(' • ') : 'None yet — keep grinding!'}
        </div>
      </div>

      <div class="fiba-banner">
        <div class="card-header">
          <span class="pill blue">🌍 INTERNATIONAL BASKETBALL</span>
          <span class="pill gold">${escapeHtml(os.fibaEvent)}</span>
        </div>
        ${os.invitedFiba ? `
          <div style="font-size:15px;font-weight:850;margin-bottom:5px">${c.flag} Team ${escapeHtml(c.name)} Call-Up!</div>
          <div style="font-size:12px;color:var(--muted);line-height:1.45;margin-bottom:12px">
            Your national federation selected you for the <b>${escapeHtml(os.fibaEvent)}</b>. Compete for Gold Medals, FIBA MVP, and massive global fans.
          </div>
          <div class="btn-row">
            <button type="button" class="full-btn blue" id="btn-accept-fiba" data-action="accept-fiba">Represent ${c.flag} ${escapeHtml(c.name)}</button>
            <button type="button" class="sec-btn" id="btn-decline-fiba" data-action="decline-fiba">Skip & Train (+130 TP)</button>
          </div>` : `
          <div style="font-size:14px;font-weight:800;margin-bottom:4px">${c.flag} Not Selected for Team ${escapeHtml(c.name)}</div>
          <div style="font-size:12px;color:var(--muted);line-height:1.45;margin-bottom:12px">
            Team ${escapeHtml(c.name)} requires <b>${c.callOvr}+ OVR</b> for international selection (Current: ${ovr} OVR). Use the summer to hit the lab!
          </div>
          <button type="button" class="full-btn" id="btn-decline-fiba" data-action="decline-fiba">Summer Workout (+130 TP) & Continue</button>`}
      </div>`;
  }

  if (os.step === 'fiba_play' && os.fiba) {
    const f = os.fiba;
    const stages = ['Group Game 1', 'Group Game 2', 'Quarterfinal', 'Semifinal', f.eliminated ? 'Bronze Medal Game' : 'Gold Medal Game', 'Tournament Complete'];
    const nextOpp = f.teams.find((t) => t.id === f.oppOrder[Math.min(f.stage, f.oppOrder.length - 1)]) || f.teams[1];

    return `
      <div class="fiba-banner">
        <div class="card-header">
          <span class="pill blue">${f.teams[0].flag} ${escapeHtml(f.event)}</span>
          <span class="pill gold">${f.w}-${f.l} • ${stages[Math.min(f.stage, 5)]}</span>
        </div>
        <div style="font-size:12.5px;margin-bottom:10px">
          ${f.stage < 5
            ? `Next Matchup: <b>${escapeHtml(f.teams[0].fullName)}</b> vs <b>${escapeHtml(nextOpp.fullName)}</b>`
            : `<b>Final Result:</b> <span style="color:var(--gold)">${escapeHtml(f.medal)}</span> (${(f.ptsTot / Math.max(1, f.gp)).toFixed(1)} PPG)`}
        </div>
        ${f.stage < 5 ? `
          <div class="btn-row">
            <button type="button" class="sim-btn blue-fill" id="btn-fiba-next" data-action="sim-fiba" data-rest="false">Sim Next Game</button>
            <button type="button" class="sim-btn" id="btn-fiba-all" data-action="sim-fiba" data-rest="true">Sim Tournament</button>
          </div>` : `
          <button type="button" class="full-btn" id="btn-fiba-continue" data-action="proceed-draft">Continue to NBA Draft & Free Agency</button>`}
      </div>

      <div class="card">
        <div class="card-header"><span class="card-title">Tournament Results (Tap for Box Score)</span></div>
        ${f.logs.length === 0
          ? `<div style="font-size:12px;color:var(--muted)">Sim your first FIBA game above.</div>`
          : `<div class="item-list">${f.logs.map((l) => `
              <button type="button" class="last-game" style="margin-top:0" data-action="open-box" data-box-id="${escapeHtml(l.boxId)}">
                <span class="res-badge ${l.won ? 'win' : 'loss'}">${l.won ? 'W' : 'L'} ${escapeHtml(l.score)}</span>
                <span style="flex:1;font-size:11.5px;margin-left:4px">${escapeHtml(l.label)} vs ${escapeHtml(l.opp)}</span>
                <span style="color:var(--gold);font-size:11px;font-weight:700">${escapeHtml(l.line)}</span>
              </button>`).join('')}</div>`}
      </div>`;
  }

  // Step: draft_fa
  const allPicks = os.draftClass || [];
  const topLottery = allPicks.slice(0, 10);
  const myTeamPicks = allPicks.filter((d) => d.ownerTeamId === p.teamId);

  return `
    ${os.fibaSummary ? `
      <div class="card" style="border-color:rgba(96,165,250,0.4)">
        <div class="card-title" style="margin-bottom:4px">Summer International Report</div>
        <div style="font-size:12px;color:var(--text)">${escapeHtml(os.fibaSummary)}</div>
      </div>` : ''}

    ${myTeamPicks.length > 0 ? `
      <div class="card" style="border-color:rgba(229,192,123,0.4)">
        <div class="card-header">
          <span class="card-title">${p.teamId} Draft Selections</span>
          <span class="pill gold">${myTeamPicks.length} Owned Pick(s)</span>
        </div>
        <div class="item-list">
          ${myTeamPicks.map((d) => `
            <div class="row-item alt" style="padding:8px 10px">
              <div class="row-info">
                <div class="row-title">
                  <span style="color:var(--gold)">#${d.pick} (R${d.round})</span>
                  ${escapeHtml(d.player.name)}
                  ${d.viaTrade ? `<span class="pill blue" style="font-size:9px">via ${d.origTeamId}</span>` : ''}
                </div>
                <div class="row-desc">${d.player.pos} • Age 19 • Joins ${escapeHtml(d.ownerTeamName)}</div>
              </div>
              <span style="display:flex;gap:4px"><span class="row-lvl">${d.player.ovr}</span><span class="row-pot">${d.player.pot}P</span></span>
            </div>`).join('')}
        </div>
      </div>` : ''}

    ${topLottery.length > 0 ? `
      <div class="card">
        <div class="card-header">
          <span class="card-title">${state.seasonYear} NBA Draft Top 10</span>
          <span class="pill blue">Owned Picks Order</span>
        </div>
        <div class="item-list">
          ${topLottery.map((d) => `
            <div class="row-item alt ${d.ownerTeamId === p.teamId ? 'highlight' : ''}" style="padding:8px 10px">
              <div class="row-info">
                <div class="row-title">
                  <span style="color:var(--gold)">#${d.pick}</span>
                  ${escapeHtml(d.player.name)}
                  <span class="pill">${d.ownerTeamId}</span>
                  ${d.viaTrade ? `<span class="pill blue" style="font-size:9px">via ${d.origTeamId}</span>` : ''}
                </div>
                <div class="row-desc">${d.player.pos} • Age 19 • Drafted by ${escapeHtml(d.ownerTeamName)}</div>
              </div>
              <span style="display:flex;gap:4px"><span class="row-lvl">${d.player.ovr}</span><span class="row-pot">${d.player.pot}P</span></span>
            </div>`).join('')}
        </div>
      </div>` : ''}

    ${os.needsContract && !os.signed ? `
      <div class="card">
        <div class="card-header">
          <span class="card-title">Free Agency • Choose Your Deal</span>
          <span class="pill accent">Contract Expired</span>
        </div>
        <div class="item-list">
          ${os.offers.map((o, i) => `
            <div class="row-item alt">
              <div class="row-info">
                <div class="row-title">${escapeHtml(o.teamName)} ${o.isIncumbent ? '<span class="pill gold">Re-Sign</span>' : ''}</div>
                <div class="row-desc">Team OVR: <b>${o.teamOvr}</b> • ${o.years} yrs / <b style="color:var(--green)">$${fmt(o.annual)}/yr</b></div>
              </div>
              <button type="button" class="buy-btn gold-btn" data-action="accept-offer" data-idx="${i}">Sign</button>
            </div>`).join('')}
        </div>
      </div>` : `
      <div class="card">
        <div class="card-header">
          <span class="card-title">Tip-Off ${state.seasonYear}-${String(state.seasonYear + 1).slice(2)}</span>
          <span class="pill green">${p.contract.yearsLeft} yr(s) left</span>
        </div>
        <div style="font-size:12px;color:var(--muted);margin-bottom:12px;line-height:1.45">
          All 30 full 13-man rosters will process NBA 2K-style OVR/POT development, prime plateaus, gentle veteran regression, draft rookies, and fresh future draft picks.
        </div>
        <button type="button" class="full-btn" id="btn-start-next-season" data-action="start-next-season">Start Next NBA Season</button>
      </div>`}`;
}

export function renderCareerView(state, ui) {
  if (state.phase === 'offseason' && state.offseason) {
    return renderOffseasonView(state);
  }

  const p = state.player;
  const mt = getMyTeam(state);
  const g = Math.max(1, p.seasonStats.gp);
  const { mpg } = getPlayerRoleAndMinutes(state);
  const seed = getConfStandings(state, mt.conf).findIndex((t) => t.id === mt.id) + 1;
  const lastBox = state.gameLogs[0] || null;

  // Dilemma banner
  let dilemmaHTML = '';
  if (state.pendingDilemma) {
    const d = DILEMMAS[state.pendingDilemma.idx];
    dilemmaHTML = `
      <div class="decision-card">
        <div class="decision-tag">⚡ ${escapeHtml(d.tag)}</div>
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

  // Primary phase panel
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
      ? `All-Star Break in ${ALL_STAR_GAME_DAY - state.gameDay}G`
      : `${82 - state.gameDay}G to Play-In`;

    simPanel = `
      <div class="card">
        <div class="card-header">
          <span class="card-title">${escapeHtml(mt.city)} ${escapeHtml(mt.name)} • Game ${state.gameDay}/82</span>
          <span class="pill ${seedTone}" id="career-seed-pill">#${seed} ${mt.conf} (${mt.w}-${mt.l})</span>
        </div>
        <div style="display:flex;justify-content:space-between;font-size:11.5px;color:var(--muted);gap:6px;flex-wrap:wrap">
          <span>Team: <b style="color:var(--text)">${Math.round(getTeamOVR(state, mt))}</b> • Chem: <b style="color:var(--text)">${Math.round(state.chemistry)}%</b></span>
          <span><b style="color:var(--gold)">${mpg} MPG</b> • FG: <b style="color:var(--text)">${fgPct}%</b> • ${milestoneTxt}</span>
        </div>
        <div class="progress-track"><div class="progress-fill" style="width:${pct}%"></div></div>
        ${renderLastGameStrip(lastBox)}
        <div class="avg-grid">
          <div class="avg-cell"><div class="avg-val" id="stat-ppg">${(p.seasonStats.pts / g).toFixed(1)}</div><div class="avg-lbl">PPG</div></div>
          <div class="avg-cell"><div class="avg-val" id="stat-rpg">${(p.seasonStats.reb / g).toFixed(1)}</div><div class="avg-lbl">RPG</div></div>
          <div class="avg-cell"><div class="avg-val" id="stat-apg">${(p.seasonStats.ast / g).toFixed(1)}</div><div class="avg-lbl">APG</div></div>
          <div class="avg-cell"><div class="avg-val" id="stat-pay">+$${fmt(getNetPayPerGame(state))}</div><div class="avg-lbl">/ GAME</div></div>
        </div>
        <div class="sim-grid">
          <button type="button" class="sim-btn primary" id="btn-sim-1" data-action="sim-games" data-count="1">+1G</button>
          <button type="button" class="sim-btn" id="btn-sim-5" data-action="sim-games" data-count="5">+5G</button>
          <button type="button" class="sim-btn" id="btn-sim-15" data-action="sim-games" data-count="15">+15G</button>
          <button type="button" class="sim-btn" id="btn-sim-season" data-action="sim-games" data-count="82">Season</button>
        </div>
      </div>`;
  } else if (state.phase === 'playoffs' && state.playoffs) {
    const rNames = ['First Round', 'Conference Semis', 'Conference Finals', 'NBA FINALS'];
    const po = state.playoffs;
    const mySer = po.series.find((x) => x.a === mt.id || x.b === mt.id);
    simPanel = `
      <div class="card" style="border-color:rgba(249,115,22,0.45)">
        <div class="card-header">
          <span class="card-title">NBA Playoffs • ${rNames[po.round]}</span>
          <span class="pill accent">${mySer ? 'IN CONTENTION' : 'WATCHING'}</span>
        </div>
        ${mySer ? `
          <div style="font-size:15px;font-weight:850;margin-bottom:4px">
            (${mySer.sa}) ${mySer.a} ${mySer.wa} — ${mySer.wb} ${mySer.b} (${mySer.sb})
          </div>` : `
          <div style="font-size:12px;color:var(--muted);margin-bottom:6px">Eliminated from Playoffs. Sim forward to enter Offseason & FIBA.</div>`}
        ${renderLastGameStrip(lastBox)}
        <div class="sim-grid-3">
          <button type="button" class="sim-btn accent-fill" id="btn-po-game" data-action="sim-playoff" data-mode="game">Sim Game</button>
          <button type="button" class="sim-btn" id="btn-po-round" data-action="sim-playoff" data-mode="round">Sim Round</button>
          <button type="button" class="sim-btn" id="btn-po-all" data-action="sim-playoff" data-mode="all">Sim All</button>
        </div>
      </div>`;
  }

  // Career Subtabs: Train | Badges | Box Logs
  const bFx = getAllBadgeEffects(p.attrs);
  const subBar = `
    <div class="subtabs">
      <button type="button" class="subtab-btn ${ui.careerSub === 'train' ? 'active' : ''}" id="sub-train" data-action="set-career-sub" data-sub="train">Train</button>
      <button type="button" class="subtab-btn ${ui.careerSub === 'badges' ? 'active' : ''}" id="sub-badges" data-action="set-career-sub" data-sub="badges">Badges (${bFx.unlockedCount}/${BADGES.length})</button>
      <button type="button" class="subtab-btn ${ui.careerSub === 'gamelog' ? 'active' : ''}" id="sub-gamelog" data-action="set-career-sub" data-sub="gamelog">Box Logs (${state.gameLogs.length})</button>
    </div>`;

  let subBody = '';
  if (ui.careerSub === 'train') {
    subBody = `
      <div class="card">
        <div class="card-header">
          <span class="card-title">Skill Development (${escapeHtml(p.archetype)})</span>
          <span class="pill blue">${fmt(state.tp)} TP Available</span>
        </div>
        <div class="item-list">
          ${ATTR_META.map((m) => {
            const v = p.attrs[m.k];
            const c = getAttrCost(state, m.k);
            const max = v >= 99;
            const locked = state.tp < c.tp || state.cash < c.cash;
            const duoProg = (p.skillProgress && p.skillProgress[m.k]) || 0;
            return `
              <div class="row-item alt">
                <div class="row-info">
                  <div class="row-title">
                    ${escapeHtml(m.label)}
                    <span class="row-lvl">${v}</span>
                    ${!max && duoProg > 0 ? `<span class="row-pot">Duo ${duoProg}%</span>` : ''}
                  </div>
                  <div class="row-desc">${escapeHtml(m.desc)}</div>
                </div>
                ${max
                  ? `<button type="button" class="buy-btn owned" disabled>MAX</button>`
                  : `<button type="button" class="buy-btn" data-action="buy-attr" data-attr="${m.k}" ${locked ? 'disabled' : ''}>${fmt(c.tp)} TP<br><span style="font-weight:600;opacity:0.85">$${fmt(c.cash)}</span></button>`}
              </div>`;
          }).join('')}
        </div>
      </div>`;
  } else if (ui.careerSub === 'badges') {
    const attrShort = { shooting: 'SHO', finishing: 'FIN', playmaking: 'PLY', perimDef: 'PDEF', intDef: 'IDEF', athleticism: 'ATH' };
    subBody = `
      <div class="card">
        <div class="card-header">
          <span class="card-title">2K Badge Loadout</span>
          <span class="pill ice">${bFx.legendCount} Legend</span>
        </div>
        <div style="font-size:11px;color:var(--muted);margin-bottom:10px">
          Badges auto-unlock from attributes (Bronze → Silver → Gold → HOF → Legend) and directly buff box scores & team wins.
        </div>
        <div class="badge-grid">
          ${BADGES.map((b) => {
            const tier = getBadgeTier(b, p.attrs);
            const nextIdx = tier < 5 ? tier : null;
            let nextTxt = 'MAX TIER REACHED';
            if (nextIdx !== null) {
              nextTxt = `Next (${TIER_NAMES[nextIdx + 1]}): ${attrShort[b.attr]} ${b.req[nextIdx]}`;
              if (b.attr2 && nextIdx >= 3) {
                nextTxt += ` + ${attrShort[b.attr2]} ${nextIdx === 4 ? b.req2 : b.req2 - 6}`;
              }
            }
            return `
              <div class="badge-card ${tier > 0 ? 'unlocked' : ''} ${tier === 5 ? 'legend' : ''}">
                <div class="badge-top">
                  <span class="badge-cat">${escapeHtml(b.cat)}</span>
                  <span class="tier-badge tier-${tier}">${TIER_NAMES[tier]}</span>
                </div>
                <div class="badge-name">${escapeHtml(b.name)}</div>
                <div class="badge-req">${escapeHtml(b.desc)}</div>
                <div class="badge-req" style="color:${tier === 5 ? 'var(--gold)' : 'var(--blue)'};font-weight:700">${nextTxt}</div>
              </div>`;
          }).join('')}
        </div>
      </div>`;
  } else {
    subBody = `
      <div class="card">
        <div class="card-header">
          <span class="card-title">Recent Box Scores (Tap Any Game)</span>
          <span class="pill gold">Last ${state.gameLogs.length}</span>
        </div>
        ${state.gameLogs.length === 0
          ? `<div style="font-size:12px;color:var(--muted)">Sim games to record full box scores.</div>`
          : `<div class="item-list">${state.gameLogs.map((box) => {
              const typeBadge = getBoxTypeBadge(box.type);
              if (!box.userSide) {
                return `
                  <button type="button" class="last-game" style="margin-top:0" data-action="open-box" data-box-id="${escapeHtml(box.id)}">
                    <span class="res-badge neutral">${escapeHtml(box.a.id)} ${box.a.score}-${box.b.score} ${escapeHtml(box.b.id)}</span>
                    <span style="flex:1;font-size:11.5px;display:flex;align-items:center;gap:5px">${typeBadge} ${escapeHtml(box.label)}</span>
                    <span style="color:var(--blue);font-size:10.5px;font-weight:700">SPECTATED</span>
                  </button>`;
              }
              const myS = box.userSide === 'A' ? box.a : box.b;
              const opS = box.userSide === 'A' ? box.b : box.a;
              const ul = myS.lines.find((x) => x.isUser);
              const won = myS.score > opS.score;
              return `
                <button type="button" class="last-game" style="margin-top:0" data-action="open-box" data-box-id="${escapeHtml(box.id)}">
                  <span class="res-badge ${won ? 'win' : 'loss'}">${won ? 'W' : 'L'} ${myS.score}-${opS.score}</span>
                  <span style="flex:1;font-size:11.5px;display:flex;align-items:center;gap:5px">${typeBadge} ${escapeHtml(box.label)} vs <b>${escapeHtml(opS.id)}</b></span>
                  <span style="color:var(--gold);font-size:11px;font-weight:750">${ul ? `${ul.pts}P/${ul.reb}R/${ul.ast}A` : 'BOX'}</span>
                </button>`;
            }).join('')}</div>`}
      </div>`;
  }

  return dilemmaHTML + simPanel + subBar + subBody;
}
