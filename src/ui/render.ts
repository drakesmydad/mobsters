import { AREAS, CLASSES, ITEMS, MISSIONS, PROPS_BY_ID, PROPERTIES, classById, reqName } from '../game/content';
import {
  HOSPITAL_HP,
  PACE_MS,
  bountyCost,
  economy,
  fightingSlots,
  formatEnergyRemain,
  formatPace,
  formatRemain,
  hospitalFee,
  loadout,
  missionBlockers,
  money,
  openPlots,
  propertyPrice,
  recruitCost,
  recruitRequiredLevel,
  sumCounts,
  timeUntil,
  winChance,
  withinBountyRange,
  xpGain,
  xpToNext,
} from '../game/formulas';
import type { AreaId, Bounty, CrewMember, GameState, Item, Mission, PropertyDef, Rival } from '../game/types';
import { icon } from './icons';

export interface Banner {
  tone: 'good' | 'bad' | 'warn';
  text: string;
}

export interface UiState {
  tab: 'missions' | 'fight' | 'equipment' | 'territory' | 'mob';
  fight: 'fight' | 'hitlist';
  gear: 'weapon' | 'armor' | 'vehicle';
  mob: 'crew' | 'skills' | 'bank' | 'hospital';
  area: AreaId;
  modal: null | 'settings' | 'reset';
  banner: Banner | null;
  draft: string;
}

export function freshUi(): UiState {
  return {
    tab: 'missions',
    fight: 'fight',
    gear: 'weapon',
    mob: 'crew',
    area: 'bronx',
    modal: null,
    banner: null,
    draft: '',
  };
}

export function esc(value: string): string {
  return value.replace(/[&<>"']/g, (ch) => {
    if (ch === '&') return '&amp;';
    if (ch === '<') return '&lt;';
    if (ch === '>') return '&gt;';
    if (ch === '"') return '&quot;';
    return '&#39;';
  });
}

function pct(n: number, d: number): number {
  if (d <= 0) return 0;
  return Math.max(0, Math.min(100, Math.round((n / d) * 100)));
}

export function hudStructureKey(state: GameState): string {
  const net = economy(state).net;
  return [state.health < HOSPITAL_HP, state.level, state.classId, state.name, state.crew.length, state.maxHealth, state.maxEnergy, state.maxStamina, net < 0 ? 1 : 0].join('|');
}

export function hudPatch(state: GameState): { text: Record<string, string>; bars: Record<string, string> } {
  const book = economy(state);
  const need = xpToNext(state.level);
  const energyIn = timeUntil(state, 'energy');
  const staminaIn = timeUntil(state, 'stamina');
  const healthIn = timeUntil(state, 'health');
  const payIn = timeUntil(state, 'income');
  const slots = fightingSlots(state.crew.length, state.level);
  return {
    text: {
      cash: money(state.cash),
      bank: money(state.bank),
      level: `Lv ${state.level}`,
      xp: `${state.xp} / ${need}`,
      skill: state.skillPoints > 0 ? `${state.skillPoints} pts` : '',
      hp: `${state.health}/${state.maxHealth}`,
      'hp-time': healthIn === null ? 'FULL' : formatRemain(healthIn),
      en: `${state.energy}/${state.maxEnergy}`,
      'en-time': energyIn === null ? 'FULL' : formatEnergyRemain(energyIn),
      st: `${state.stamina}/${state.maxStamina}`,
      'st-time': staminaIn === null ? 'FULL' : formatRemain(staminaIn),
      crew: String(state.crew.length),
      slots: String(slots),
      net: `${book.net >= 0 ? '+' : '−'}${money(Math.abs(book.net))}`,
      pay: formatRemain(payIn ?? 0),
    },
    bars: {
      xp: `${pct(state.xp, need)}%`,
      hp: `${pct(state.health, state.maxHealth)}%`,
      en: `${pct(state.energy, state.maxEnergy)}%`,
      st: `${pct(state.stamina, state.maxStamina)}%`,
    },
  };
}

export function syncHud(root: ParentNode, state: GameState): void {
  const patch = hudPatch(state);
  for (const [key, value] of Object.entries(patch.text)) {
    const node = root.querySelector(`[data-live="${key}"]`);
    if (node && node.textContent !== value) node.textContent = value;
  }
  for (const [key, value] of Object.entries(patch.bars)) {
    const node = root.querySelector(`[data-bar="${key}"]`);
    if (node instanceof HTMLElement) node.style.width = value;
  }
}

function live(name: string, value: string, tag = 'span'): string {
  return `<${tag} data-live="${name}">${esc(value)}</${tag}>`;
}

export function renderHud(state: GameState): string {
  const patch = hudPatch(state);
  const t = patch.text;
  const b = patch.bars;
  const cls = classById(state.classId);
  const hospital = state.health < HOSPITAL_HP;
  const netClass = economy(state).net >= 0 ? 'good' : 'bad';
  return `
    <div class="brandrow">
      <div class="brand">
        <div class="wordmark">Mobsters</div>
        <div class="who">${esc(state.name)} · ${esc(cls?.name ?? '')}</div>
      </div>
      <button type="button" class="iconbtn" data-act="settings" aria-label="Settings">${icon.gear}</button>
    </div>
    <div class="moneyline">
      <div><span class="k">Cash</span>${live('cash', t.cash, 'strong')}</div>
      <div><span class="k">Bank</span>${live('bank', t.bank, 'strong')}</div>
    </div>
    <div class="levelrow">
      ${live('level', t.level, 'b')}
      <div class="bar xp"><span data-bar="xp" style="width:${b.xp}"></span></div>
      ${live('xp', t.xp)}
      ${live('skill', t.skill, 'em')}
    </div>
    <div class="meters">
      <div class="meter ${hospital ? 'alert' : ''}">
        <div class="meter-top"><span>HP</span>${live('hp', t.hp, 'b')}</div>
        <div class="bar hp"><span data-bar="hp" style="width:${b.hp}"></span></div>
        <div class="meter-sub">${live('hp-time', t['hp-time'])}</div>
      </div>
      <div class="meter">
        <div class="meter-top"><span>EN</span>${live('en', t.en, 'b')}</div>
        <div class="bar en"><span data-bar="en" style="width:${b.en}"></span></div>
        <div class="meter-sub energy-tick">${live('en-time', t['en-time'])}</div>
      </div>
      <div class="meter">
        <div class="meter-top"><span>STA</span>${live('st', t.st, 'b')}</div>
        <div class="bar st"><span data-bar="st" style="width:${b.st}"></span></div>
        <div class="meter-sub">${live('st-time', t['st-time'])}</div>
      </div>
    </div>
    <div class="econ">
      <span>Crew ${live('crew', t.crew, 'b')} · Fight ${live('slots', t.slots, 'b')}</span>
      <span class="${netClass}">Net ${live('net', t.net, 'b')}</span>
      <span class="muted">${live('pay', t.pay)}</span>
    </div>
    ${hospital ? `<button type="button" class="alertbtn" data-act="hospital">Under 20 HP — the hospital has you</button>` : ''}
  `;
}

export function renderNav(state: GameState, ui: UiState): string {
  const hospital = state.health < HOSPITAL_HP;
  const items: { id: UiState['tab']; label: string; svg: string; badge?: string }[] = [
    { id: 'missions', label: 'Missions', svg: icon.list },
    { id: 'fight', label: 'Fight', svg: icon.target },
    { id: 'equipment', label: 'Equipment', svg: icon.gun },
    { id: 'territory', label: 'Territory', svg: icon.building },
    { id: 'mob', label: 'Mob & HQ', svg: icon.crew, badge: hospital ? '!' : state.skillPoints > 0 ? String(state.skillPoints) : '' },
  ];
  return items
    .map((item) => {
      const on = ui.tab === item.id ? ' on' : '';
      const badge = item.badge ? `<i class="badge">${esc(item.badge)}</i>` : '';
      return `<button type="button" class="navbtn${on}" data-act="tab" data-id="${item.id}">${item.svg}<span>${item.label}</span>${badge}</button>`;
    })
    .join('');
}

export function renderScreen(state: GameState, ui: UiState): string {
  if (!state.created) {
    const note = ui.banner ? `<div class="banner ${ui.banner.tone}">${esc(ui.banner.text)}</div>` : '';
    return note + renderStart();
  }
  const banner = ui.banner ? `<div class="banner ${ui.banner.tone}">${esc(ui.banner.text)}</div>` : '';
  let body = '';
  if (ui.tab === 'missions') body = renderMissions(state, ui);
  else if (ui.tab === 'fight') body = ui.fight === 'hitlist' ? renderHitList(state) : renderFight(state);
  else if (ui.tab === 'equipment') body = renderGear(state, ui);
  else if (ui.tab === 'territory') body = renderTerritory(state);
  else body = renderMob(state, ui);
  return banner + body;
}

function renderStart(): string {
  const cards = CLASSES.map((entry) => {
    return `
      <button type="button" class="classcard" data-act="start" data-id="${entry.id}">
        <div class="classhead"><b>${esc(entry.name)}</b><span>${esc(entry.perk)}</span></div>
        <p>${esc(entry.flavor)}</p>
      </button>`;
  }).join('');
  return `
    <section class="start">
      <p class="eyebrow">New York, 2008</p>
      <h1 class="wordmark big">Mobsters</h1>
      <p class="lede">Two grand in your pocket. A city that owes you. Pick a life — it sticks.</p>
      <label class="namefield">Your name
        <input id="boss-name" maxlength="18" autocomplete="nickname" value="Dannie" />
      </label>
      <div class="startstats">$2,000 cash · 100 HP · 5 energy · 3 stamina · 6 skill points</div>
      ${cards}
      <p class="fine">Fan recreation. Original icons. No Playdom art.</p>
    </section>`;
}

function subs(current: string, options: { id: string; label: string }[]): string {
  return `<div class="subs">${options
    .map((option) => `<button type="button" class="sub${option.id === current ? ' on' : ''}" data-act="sub" data-id="${option.id}">${esc(option.label)}</button>`)
    .join('')}</div>`;
}

function renderMissions(state: GameState, ui: UiState): string {
  const chips = AREAS.map((area) => {
    const locked = state.level < area.level;
    const on = ui.area === area.id ? ' on' : '';
    return `<button type="button" class="chip${on}" data-act="area" data-id="${area.id}">${esc(area.name)}${locked ? ` · Lv ${area.level}` : ''}</button>`;
  }).join('');
  const area = AREAS.find((entry) => entry.id === ui.area) ?? AREAS[0];
  const jobs = MISSIONS.filter((mission) => mission.area === area.id);
  return `
    <h2>Missions</h2>
    <p class="hint">${esc(area.blurb)} Failed jobs burn less energy. Some jobs hand you a new soldier.</p>
    <div class="chips">${chips}</div>
    ${jobs.map((mission) => missionCard(state, mission)).join('')}
  `;
}

function masteryDots(tier: number): string {
  return `<span class="dots" aria-label="Mastery ${tier} of 4">${[0, 1, 2, 3].map((index) => `<i class="${index < tier ? 'on' : ''}"></i>`).join('')}</span>`;
}

function missionCard(state: GameState, mission: Mission): string {
  const blockers = missionBlockers(state, mission);
  const ready = blockers.length === 0;
  const count = state.missionCounts[mission.id] || 0;
  const tier = state.missionMastery[mission.id] || 0;
  const needs = mission.reqs.length
    ? mission.reqs.map((req) => `${req.qty}× ${reqName(req)}`).join(', ')
    : 'no gear';
  const extras = [
    mission.crew ? `+${mission.crew} crew` : '',
    mission.consumeCrew ? `ties up ${mission.consumeCrew}` : '',
    mission.once ? 'one time' : '',
    mission.loot?.some((drop) => drop.propertyId || drop.itemId) || mission.lootPool ? 'loot' : '',
  ].filter(Boolean);
  const pay = mission.cashMax > 0 ? `${money(mission.cashMin)}–${money(mission.cashMax)}` : 'Loot';
  return `
    <article class="card ${ready ? '' : 'locked'}">
      <header class="cardhead">
        <h3>${esc(mission.name)}</h3>
        <span class="lv">Lv ${mission.level}</span>
      </header>
      <p class="blurb">${esc(mission.blurb)}</p>
      <p class="stats">${pay} · +${xpGain(state, mission.xp)} XP · ${mission.energy} energy${mission.failEnergy < mission.energy ? ` (${mission.failEnergy} if it fails)` : ''}</p>
      <p class="needs">Needs ${esc(needs)} · ${mission.mob || 0} mob</p>
      ${extras.length ? `<p class="extras">${esc(extras.join(' · '))}</p>` : ''}
      <div class="cardfoot">
        ${masteryDots(tier)}
        <span class="muted">${count ? `Done ${count}×` : `${Math.round(mission.success * 100)}% shot`}</span>
      </div>
      ${ready ? `<button type="button" class="btn" data-act="mission" data-id="${mission.id}">Do Mission · ${mission.energy} Energy</button>` : `<p class="why">${blockers.map((line) => esc(line)).join('<br>')}</p>`}
    </article>`;
}

function renderFight(state: GameState): string {
  const gear = loadout(state);
  const alive = state.rivals.filter((rival) => !rival.dead);
  const cards = alive.length ? alive.map((rival) => rivalCard(state, rival, gear.attack, gear.defense, false)).join('') : `<p class="empty">The block is quiet.</p>`;
  return `
    <h2>Fight</h2>
    ${subs('fight', [{ id: 'fight', label: 'Fight' }, { id: 'hitlist', label: 'Hit List' }])}
    <p class="hint">Fighting mob auto-equips your best weapon, armor, and vehicle for ${gear.slots} soldiers (crew ${state.crew.length}, cap ${gear.cap}). Armed ${sumCounts(gear.weapons)}/${gear.slots} · Armor ${sumCounts(gear.armors)}/${gear.slots} · Rides ${sumCounts(gear.vehicles)}/${gear.slots}. 1 stamina a fight. You can't hit more than one level below you unless they started it, or they're listed.</p>
    <div class="record">Record ${state.wins}–${state.losses} · Whacks ${state.kills} · Deaths ${state.deaths}</div>
    <button type="button" class="btn ghost" data-act="refresh">Scout the streets</button>
    ${cards}
  `;
}

function renderHitList(state: GameState): string {
  const gear = loadout(state);
  const rows: { bounty: Bounty; rival: Rival }[] = [];
  for (const bounty of state.bounties) {
    const rival = state.rivals.find((entry) => entry.id === bounty.rivalId);
    if (rival && !rival.dead) rows.push({ bounty, rival });
  }
  const cards = rows.length
    ? rows
        .map(({ bounty, rival }) => {
          return `${rivalCard(state, rival, gear.attack, gear.defense, true)}
            <p class="bountyline ${bounty.placedByYou ? 'yours' : ''}">${bounty.placedByYou ? 'Your contract' : 'Open contract'} · collect ${money(bounty.reward)} even if you lose, if you take the last of their health.</p>`;
        })
        .join('')
    : `<p class="empty">No open contracts. List a rival from the fight tab. It costs 10× their income. The Godfather keeps 20%.</p>`;
  return `
    <h2>Hit List</h2>
    ${subs('hitlist', [{ id: 'fight', label: 'Fight' }, { id: 'hitlist', label: 'Hit List' }])}
    <p class="hint">You can list rivals down to level ${Math.ceil(state.level / 2)}. Bounties are paid from cash on hand.</p>
    ${cards}
  `;
}

function rivalCard(state: GameState, rival: Rival, attack: number, defense: number, viaHitList: boolean): string {
  const chance = winChance(attack, rival.defense);
  const listed = state.bounties.some((bounty) => bounty.rivalId === rival.id);
  const blockers = fightReasons(state, rival, viaHitList || listed);
  const ready = blockers.length === 0;
  const tone = chance >= 0.6 ? 'good' : chance >= 0.45 ? 'gold' : 'bad';
  const cost = bountyCost(rival.income);
  const canList = !listed && !rival.dead && withinBountyRange(state.level, rival.level);
  return `
    <article class="card">
      <header class="cardhead">
        <h3>${esc(rival.name)}</h3>
        <span class="lv">Lv ${rival.level}</span>
      </header>
      <div class="tags">
        ${rival.grudge ? '<span class="tag">Retaliation</span>' : ''}
        ${listed ? '<span class="tag gold">On the hit list</span>' : ''}
      </div>
      <div class="vs">
        <div><span>Your attack</span><b>${attack}</b></div>
        <div><span>Their defense</span><b>${rival.defense}</b></div>
        <div><span>Win chance</span><b class="${tone}">${Math.round(chance * 100)}%</b></div>
      </div>
      <p class="stats">Their attack ${rival.attack} vs your defense ${defense} · HP ${rival.health}/${rival.maxHealth} · Cash ${money(rival.cash)} · Income ${money(rival.income)}</p>
      <div class="bar hp thin"><span style="width:${pct(rival.health, rival.maxHealth)}%"></span></div>
      ${ready ? `<button type="button" class="btn" data-act="fight" data-id="${esc(rival.id)}" data-via="${viaHitList ? '1' : '0'}">Fight · 1 Stamina</button>` : `<p class="why">${blockers.map((line) => esc(line)).join('<br>')}</p>`}
      ${canList ? `<button type="button" class="btn ghost" data-act="bounty" data-id="${esc(rival.id)}">Put on Hit List · ${money(cost)}</button>` : ''}
    </article>`;
}

function fightReasons(state: GameState, rival: Rival, viaHitList: boolean): string[] {
  const reasons: string[] = [];
  if (rival.dead) reasons.push('Already whacked.');
  if (state.health < HOSPITAL_HP) reasons.push('Health is under 20. Get stitched up first.');
  if (state.stamina < 1) reasons.push('No stamina left.');
  const listed = state.bounties.some((bounty) => bounty.rivalId === rival.id);
  if (!viaHitList && !listed && !rival.grudge && rival.level < state.level - 1) {
    reasons.push(`Too far below you. Limit is level ${Math.max(1, state.level - 1)}.`);
  }
  return reasons;
}

function renderGear(state: GameState, ui: UiState): string {
  const gear = loadout(state);
  const map = ui.gear === 'armor' ? gear.armors : ui.gear === 'vehicle' ? gear.vehicles : gear.weapons;
  const items = ITEMS.filter((item) => item.slot === ui.gear && (item.buyable || (state.inventory[item.id] || 0) > 0)).sort((a, b) => a.level - b.level || a.cost - b.cost || a.name.localeCompare(b.name));
  const book = economy(state);
  const stash = ITEMS.filter((item) => item.slot === 'goods' && (state.inventory[item.id] || 0) > 0);
  return `
    <h2>Equipment</h2>
    ${subs(ui.gear, [{ id: 'weapon', label: 'Weapons' }, { id: 'armor', label: 'Armor' }, { id: 'vehicle', label: 'Vehicles' }])}
    <p class="hint">The fight takes your strongest ${gear.slots} of each. Bare hands fill the empty slots. Upkeep comes out of turf income. ${book.upkeep > book.income ? 'Upkeep is over income — the Godfather repossesses what you cannot feed.' : ''}</p>
    ${items.map((item) => itemCard(state, item, map[item.id] || 0)).join('')}
    ${stash.length ? `<h3 class="subhead">Job stash</h3>${stash.map((item) => itemCard(state, item, 0)).join('')}` : ''}
  `;
}

function itemCard(state: GameState, item: Item, equipped: number): string {
  const owned = state.inventory[item.id] || 0;
  const locked = state.level < item.level;
  const canBuy = item.buyable && !locked && state.cash >= item.cost;
  const canBuy10 = item.buyable && !locked && state.cash >= item.cost * 10;
  return `
    <article class="card ${locked ? 'locked' : ''}">
      <header class="cardhead">
        <h3>${esc(item.name)}</h3>
        ${equipped > 0 ? `<span class="tag gold">In the fight · ${equipped}</span>` : ''}
      </header>
      <p class="stats">ATK ${item.atk} · DEF ${item.def} · ${item.buyable ? money(item.cost) : 'Not sold'} · Upkeep ${money(item.upkeep)} · Lv ${item.level}</p>
      <p class="needs">Owned ${owned}${item.sell ? ` · Sells for ${money(item.sell)}` : ''}</p>
      <div class="btnrow">
        ${item.buyable ? `<button type="button" class="btn" data-act="buy" data-id="${item.id}" data-qty="1" ${canBuy ? '' : 'disabled'}>${locked ? `Lv ${item.level}` : 'Buy'}</button>` : ''}
        ${item.buyable ? `<button type="button" class="btn ghost" data-act="buy" data-id="${item.id}" data-qty="10" ${canBuy10 ? '' : 'disabled'}>Buy ×10</button>` : ''}
        ${owned > 0 ? `<button type="button" class="btn ghost" data-act="sell" data-id="${item.id}" data-qty="1">Sell</button>` : ''}
        ${owned > 1 ? `<button type="button" class="btn ghost" data-act="sell" data-id="${item.id}" data-qty="${owned}">Sell all</button>` : ''}
      </div>
    </article>`;
}

function renderTerritory(state: GameState): string {
  const book = economy(state);
  const pay = timeUntil(state, 'income');
  const plots = PROPERTIES.filter((entry) => entry.kind === 'plot' && (entry.buyable || (state.properties[entry.id] || 0) > 0));
  const devs = PROPERTIES.filter((entry) => entry.kind === 'development' && (entry.buyable || (state.properties[entry.id] || 0) > 0));
  return `
    <h2>Territory</h2>
    <div class="summary">
      <div><span>Income</span><b class="good">${money(book.income)}</b></div>
      <div><span>Upkeep</span><b>${money(book.upkeep)}</b></div>
      <div><span>Net</span><b class="${book.net >= 0 ? 'good' : 'bad'}">${money(book.net)}</b></div>
      <div><span>Next payout</span><b>${formatRemain(pay ?? 0)}</b></div>
    </div>
    <p class="hint">Each copy you own raises the next price by 10% of that property's income. Build on a free lot and the lot stops paying — the building pays instead. Every 5 properties, a new soldier shows up.</p>
    <h3 class="subhead">Plots</h3>
    ${plots.map((entry) => propertyCard(state, entry)).join('')}
    <h3 class="subhead">Developments</h3>
    ${devs.map((entry) => propertyCard(state, entry)).join('')}
  `;
}

function propertyCard(state: GameState, entry: PropertyDef): string {
  const owned = state.properties[entry.id] || 0;
  const price = propertyPrice(entry.cost, entry.income, owned);
  const locked = state.level < entry.level;
  const plot = entry.builtOn ? PROPS_BY_ID[entry.builtOn] : null;
  const open = entry.builtOn ? openPlots(state, entry.builtOn) : 0;
  const needsLot = Boolean(entry.builtOn) && open < 1;
  const canBuy = entry.buyable && !locked && !needsLot && state.cash >= price;
  const openLine = entry.kind === 'plot' ? `Free lots ${openPlots(state, entry.id)}` : '';
  return `
    <article class="card ${locked ? 'locked' : ''}">
      <header class="cardhead">
        <h3>${esc(entry.name)}</h3>
        <span class="lv">${owned} owned</span>
      </header>
      <p class="stats">${entry.buyable ? money(price) : 'Held'} · ${money(entry.income)} / cycle · Lv ${entry.level}</p>
      <p class="needs">${plot ? `Built on ${esc(plot.name)} · ${open} free` : 'Stands on its own'}${openLine ? ` · ${openLine}` : ''}</p>
      ${entry.buyable ? `<button type="button" class="btn" data-act="property" data-id="${entry.id}" ${canBuy ? '' : 'disabled'}>${locked ? `Unlocks Lv ${entry.level}` : needsLot ? 'Need a free lot' : `Buy · ${money(price)}`}</button>` : ''}
    </article>`;
}

function renderMob(state: GameState, ui: UiState): string {
  const tabs = [
    { id: 'crew', label: 'Crew' },
    { id: 'skills', label: 'Skills' },
    { id: 'bank', label: 'Bank' },
    { id: 'hospital', label: 'Hospital' },
  ];
  let body = '';
  if (ui.mob === 'skills') body = renderSkills(state);
  else if (ui.mob === 'bank') body = renderBank(state, ui);
  else if (ui.mob === 'hospital') body = renderHospital(state);
  else body = renderCrew(state);
  const jobs = Object.values(state.missionCounts).reduce((sum, count) => sum + count, 0);
  return `
    <h2>Mob &amp; HQ</h2>
    ${subs(ui.mob, tabs)}
    <div class="record">${esc(state.name)} · ${esc(classById(state.classId)?.name ?? '')} · ${esc(classById(state.classId)?.perk ?? '')}<br>Jobs ${jobs} · Fights ${state.wins}–${state.losses} · Bounties ${state.bountiesClaimed}</div>
    ${body}
  `;
}

function renderCrew(state: GameState): string {
  const cost = recruitCost(state.crew.length);
  const need = recruitRequiredLevel(state.crew.length);
  const slots = fightingSlots(state.crew.length, state.level);
  const locked = state.level < need || state.cash < cost;
  const rows = state.crew
    .map((member, index) => {
      const active = index < slots;
      return `
        <article class="card slim">
          <header class="cardhead">
            <h3>"${esc(member.nickname)}" ${esc(member.name)}</h3>
            ${active ? '<span class="tag gold">In the fight</span>' : ''}
          </header>
          <p class="stats">${esc(member.role)} · ${esc(sourceLabel(member))} · ${crewNote(member)}</p>
        </article>`;
    })
    .join('');
  return `
    <p class="hint">Recruit with cash and respect, or earn bodies from jobs and turf. Only the first ${slots} fight. The rest still count for missions.</p>
    <button type="button" class="btn" data-act="recruit" ${locked ? 'disabled' : ''}>Recruit · ${money(cost)} · Lv ${need}</button>
    ${rows}
    ${state.log.length ? `<h3 class="subhead">The books</h3><ul class="log">${state.log.map((line) => `<li>${esc(line)}</li>`).join('')}</ul>` : ''}
  `;
}

function sourceLabel(member: CrewMember): string {
  if (member.source === 'mission') return 'From a job';
  if (member.source === 'turf') return 'From the turf';
  if (member.source === 'recruit') return 'Recruited';
  return 'Day one';
}

function crewNote(member: CrewMember): string {
  if (member.role === 'Earner') return 'Income +2%';
  if (member.role === 'Medic') return 'Hospital heals a little more';
  if (member.atk || member.def) return `+${member.atk} atk, +${member.def} def while fighting`;
  return 'The name on the door';
}

function renderSkills(state: GameState): string {
  const rows: { id: string; label: string; value: string }[] = [
    { id: 'attack', label: 'Attack', value: String(state.attack) },
    { id: 'defense', label: 'Defense', value: String(state.defense) },
    { id: 'maxHealth', label: 'Max Health', value: String(state.maxHealth) },
    { id: 'maxEnergy', label: 'Max Energy', value: String(state.maxEnergy) },
    { id: 'maxStamina', label: 'Max Stamina', value: String(state.maxStamina) },
  ];
  return `
    <p class="hint">Six points at level 1, and six more every level. One point buys +1. Leveling refills health, energy, and stamina.</p>
    <p class="points">${state.skillPoints} unspent</p>
    ${rows
      .map(
        (row) => `
        <article class="card slim rowcard">
          <div><b>${row.label}</b><span>${row.value}</span></div>
          <button type="button" class="btn" data-act="skill" data-id="${row.id}" ${state.skillPoints > 0 ? '' : 'disabled'}>+1</button>
        </article>`,
      )
      .join('')}
  `;
}

function renderBank(state: GameState, ui: UiState): string {
  const opened = state.bankUnlocked;
  const ready = opened || state.cash >= 10_000;
  return `
    <p class="hint">The bank takes a 10% laundering fee on every deposit. Withdrawals are free. Money in the bank cannot be stolen, and it is the only money the hospital accepts.</p>
    <div class="summary">
      <div><span>On hand</span><b>${money(state.cash)}</b></div>
      <div><span>Clean</span><b class="good">${money(state.bank)}</b></div>
      <div><span>Account</span><b>${opened ? 'Open' : 'Locked'}</b></div>
    </div>
    ${ready ? '' : `<p class="why">Bring ${money(10_000)} cash to open the account. You have ${money(state.cash)}.</p>`}
    <label class="namefield">Amount
      <input id="bank-amt" inputmode="numeric" pattern="[0-9]*" placeholder="0" value="${esc(ui.draft)}" />
    </label>
    <div class="btnrow">
      <button type="button" class="btn" data-act="deposit" ${ready ? '' : 'disabled'}>Deposit</button>
      <button type="button" class="btn ghost" data-act="deposit-frac" data-id="1" ${ready && state.cash > 0 ? '' : 'disabled'}>All cash</button>
      <button type="button" class="btn ghost" data-act="withdraw" ${opened && state.bank > 0 ? '' : 'disabled'}>Withdraw</button>
      <button type="button" class="btn ghost" data-act="withdraw-all" ${opened && state.bank > 0 ? '' : 'disabled'}>Withdraw all</button>
    </div>
  `;
}

function renderHospital(state: GameState): string {
  const fee = hospitalFee(state);
  const locked = state.health < HOSPITAL_HP;
  const full = state.health >= state.maxHealth;
  const ambulance = (state.inventory.ambulance || 0) > 0;
  const can = !full && state.bank >= fee;
  return `
    <p class="hint">Under ${HOSPITAL_HP} HP you cannot fight. Each visit heals 20–30 HP and bills the bank, not your pocket. The fee scales with level and how hurt you are.</p>
    <div class="summary">
      <div><span>Health</span><b class="${locked ? 'bad' : ''}">${state.health}/${state.maxHealth}</b></div>
      <div><span>Bank</span><b>${money(state.bank)}</b></div>
      <div><span>Stitch</span><b>${full ? '—' : money(fee)}</b></div>
    </div>
    ${locked ? '<p class="why">You are in the hospital. No fights until you are back over 20.</p>' : ''}
    ${ambulance ? '<p class="extras">Ambulance on the curb. About a 35% chance a visit puts you back to full.</p>' : '<p class="muted">An ambulance from Infiltrate Hospital sometimes heals you to full. It has upkeep.</p>'}
    <button type="button" class="btn" data-act="heal" ${can ? '' : 'disabled'}>${full ? 'You are fine' : state.bank <= 0 ? 'Need bank money' : can ? `Get stitched · ${money(fee)}` : `Need ${money(fee)} in the bank`}</button>
  `;
}

export function renderModal(state: GameState, ui: UiState): string {
  if (!ui.modal) return '';
  if (ui.modal === 'reset') {
    return `
      <div class="scrim" data-act="close">
        <div class="sheet" data-act="sheet">
          <h2>Burn the books?</h2>
          <p class="hint">This wipes the family on this phone. There is no uncle who kept a copy.</p>
          <div class="btnrow">
            <button type="button" class="btn bad" data-act="reset-yes">Wipe the save</button>
            <button type="button" class="btn ghost" data-act="close">Keep playing</button>
          </div>
        </div>
      </div>`;
  }
  const fast = state.pace === 'fast';
  const classic = PACE_MS.classic;
  const quick = PACE_MS.fast;
  const soldatoEnergy = Math.round(quick.energy * 0.9);
  const renegadeEnergy = Math.round(quick.energy * 0.96);
  return `
    <div class="scrim" data-act="close">
      <div class="sheet" data-act="sheet">
        <h2>Settings</h2>
        <p class="hint">Fast Solo refills +1 energy every ${formatPace(quick.energy)}. Soldato still does that 10% faster (${formatPace(soldatoEnergy)}). Renegade regens 4% faster (${formatPace(renegadeEnergy)}). Stamina every ${formatPace(quick.stamina)}, health every ${formatPace(quick.health)}, turf every ${formatPace(quick.income)}. Classic 2008 keeps the slow clock: energy ${formatPace(classic.energy)}. Catch-up stops at 12 hours.</p>
        <div class="btnrow">
          <button type="button" class="btn ${fast ? '' : 'ghost'}" data-act="pace" data-id="fast">Fast Solo</button>
          <button type="button" class="btn ${fast ? 'ghost' : ''}" data-act="pace" data-id="classic">Classic 2008</button>
        </div>
        <p class="fine">Fast Solo pays 10× XP. Classic 2008 keeps the original XP. Classic pace: energy ${formatPace(classic.energy)}, stamina ${formatPace(classic.stamina)}, health ${formatPace(classic.health)}, turf ${formatPace(classic.income)}.</p>
        <button type="button" class="btn ghost" data-act="reset-ask">New family</button>
        <button type="button" class="btn ghost" data-act="close">Close</button>
      </div>
    </div>`;
}
