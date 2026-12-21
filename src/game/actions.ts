import { classById, ITEMS, ITEMS_BY_ID, MISSIONS_BY_ID, PROPS_BY_ID } from './content';
import {
  attackBlockers,
  bountyCost,
  bountyReward,
  grossIncome,
  HOSPITAL_HP,
  hospitalFee,
  loadout,
  missionBlockers,
  OFFLINE_CAP_MS,
  openPlots,
  propertyPrice,
  propertyUnits,
  recruitCost,
  recruitRequiredLevel,
  regenIntervals,
  totalUpkeep,
  winChance,
  withinBountyRange,
  xpGain,
  xpToNext,
} from './formulas';
import { cleanName, makeCrew, rivalName, uid } from './names';
import { pushLog } from './state';
import type { ActionResult, ClassId, GameState, Rival, Rng, SkillStat, TickResult } from './types';

function fail(message: string): ActionResult {
  return { ok: false, message };
}

export function grantXp(state: GameState, amount: number): number {
  if (amount <= 0) return 0;
  state.xp += amount;
  let gained = 0;
  let guard = 0;
  while (state.xp >= xpToNext(state.level) && guard < 500) {
    state.xp -= xpToNext(state.level);
    state.level += 1;
    state.skillPoints += 6;
    gained += 1;
    guard += 1;
  }
  if (gained > 0) {
    state.health = state.maxHealth;
    state.energy = state.maxEnergy;
    state.stamina = state.maxStamina;
  }
  return gained;
}

function syncTurfCrew(state: GameState, rng: Rng): number {
  const should = Math.floor(propertyUnits(state) / 5);
  let gained = 0;
  while (state.turfCrew < should) {
    state.crew.push(makeCrew('turf', rng));
    state.turfCrew += 1;
    gained += 1;
  }
  return gained;
}

function giveItem(state: GameState, id: string, qty: number): string | null {
  const item = ITEMS_BY_ID[id];
  if (!item || qty <= 0) return null;
  state.inventory[id] = (state.inventory[id] || 0) + qty;
  return `${qty}× ${item.name}`;
}

export function startCareer(state: GameState, classId: ClassId, name: string, rng: Rng, now = Date.now()): ActionResult {
  const chosen = classById(classId);
  if (!chosen) return fail('Pick a class.');
  state.created = true;
  state.classId = classId;
  state.name = cleanName(name);
  state.skillPoints = 6;
  state.lastTick = now;
  state.energyMs = 0;
  state.staminaMs = 0;
  state.healthMs = 0;
  state.incomeMs = 0;
  state.crew = [
    { id: uid('crew'), name: state.name, nickname: 'The Boss', role: chosen.role, source: 'start', atk: 0, def: 0 },
    { id: uid('crew'), name: 'Rossi', nickname: 'Knuckles', role: 'Enforcer', source: 'start', atk: 1, def: 0 },
    { id: uid('crew'), name: 'Vito', nickname: 'Slim', role: 'Lookout', source: 'start', atk: 0, def: 1 },
  ];
  state.rivals = generateRivals(state.level, rng);
  state.bounties = [];
  seedContracts(state);
  const line = `${state.name} opens the books with $2,000. The ${chosen.name} life begins.`;
  state.log = [line];
  return { ok: true, message: line };
}

export function makeRival(level: number, arch: number, rng: Rng, grudge: boolean): Rival {
  const slots = 5 * level;
  const skill = 1 + Math.floor((level - 1) * 0.75);
  const gearAttack = level < 2 ? 0 : level < 5 ? 1 : level < 10 ? 3 : level < 20 ? 6 : 10;
  const gearDefense = level < 3 ? 0 : level < 8 ? 1 : level < 16 ? 4 : 8;
  const attack = Math.max(1, Math.round(slots * (skill + gearAttack) * arch));
  const defense = Math.max(1, Math.round(slots * (Math.max(1, skill - 1) + gearDefense) * arch));
  const maxHealth = 80 + level * 20;
  return {
    id: uid('rival'),
    name: rivalName(rng),
    level,
    attack,
    defense,
    maxHealth,
    health: maxHealth,
    cash: Math.round((100 + 150 * level) * (0.75 + rng() * 0.5)),
    income: 40 * level,
    grudge,
    dead: false,
  };
}

export function generateRivals(level: number, rng: Rng): Rival[] {
  const spreads = [-1, 0, 0, 1, 1, 2, 2, 3];
  const arches = [0.58, 0.72, 0.84, 0.95, 1.02, 1.1, 1.18, 0.66];
  const rivals = spreads.map((spread, index) => {
    const rivalLevel = Math.max(1, level + spread);
    const wobble = 0.94 + rng() * 0.12;
    return makeRival(rivalLevel, arches[index] * wobble, rng, false);
  });
  if (level >= 4) rivals.push(makeRival(Math.max(1, level - 2), 0.85, rng, true));
  return rivals;
}

function seedContracts(state: GameState): void {
  const taken = new Set(state.bounties.map((bounty) => bounty.rivalId));
  const picks = state.rivals.filter((rival) => !rival.dead && !rival.grudge && !taken.has(rival.id) && withinBountyRange(state.level, rival.level));
  for (const rival of picks.slice(0, 2)) {
    const cost = bountyCost(rival.income);
    state.bounties.push({ id: uid('bounty'), rivalId: rival.id, reward: bountyReward(cost), placedByYou: false });
  }
}

export function setPace(state: GameState, pace: GameState['pace']): void {
  state.pace = pace === 'classic' ? 'classic' : 'fast';
  const intervals = regenIntervals(state);
  state.energyMs = Math.min(state.energyMs, intervals.energy);
  state.staminaMs = Math.min(state.staminaMs, intervals.stamina);
  state.healthMs = Math.min(state.healthMs, intervals.health);
  state.incomeMs = Math.min(state.incomeMs, intervals.income);
}

export function doMission(state: GameState, missionId: string, rng: Rng): ActionResult {
  const mission = MISSIONS_BY_ID[missionId];
  if (!mission) return fail('That job walked off.');
  const blockers = missionBlockers(state, mission);
  if (blockers.length) return fail(blockers[0]);

  const success = rng() < mission.success;
  if (!success) {
    state.energy = Math.max(0, state.energy - mission.failEnergy);
    const message = `${mission.name} goes sideways. You burn ${mission.failEnergy} energy and come home empty.`;
    pushLog(state, message);
    return { ok: true, success: false, message };
  }

  state.energy = Math.max(0, state.energy - mission.energy);
  const span = mission.cashMax - mission.cashMin;
  const cash = mission.cashMin + (span > 0 ? Math.min(span, Math.floor(rng() * (span + 1))) : 0);
  state.cash += cash;
  const gained: string[] = [];
  for (const drop of mission.loot ?? []) {
    if (drop.chance !== undefined && rng() >= drop.chance) continue;
    const qty = drop.qtyMax && drop.qtyMax > drop.qty ? drop.qty + Math.floor(rng() * (drop.qtyMax - drop.qty + 1)) : drop.qty;
    if (drop.itemId) {
      const label = giveItem(state, drop.itemId, qty);
      if (label) gained.push(label);
    }
    if (drop.propertyId) {
      state.properties[drop.propertyId] = (state.properties[drop.propertyId] || 0) + qty;
      const property = PROPS_BY_ID[drop.propertyId];
      gained.push(property?.name ?? drop.propertyId);
    }
  }
  if (mission.lootPool && mission.lootPool.length) {
    const id = mission.lootPool[Math.min(mission.lootPool.length - 1, Math.floor(rng() * mission.lootPool.length))];
    const label = giveItem(state, id, 1);
    if (label) gained.push(label);
  }
  let crewGained = 0;
  if (mission.crew) {
    for (let i = 0; i < mission.crew; i += 1) {
      state.crew.push(makeCrew('mission', rng));
      crewGained += 1;
    }
  }
  if (mission.consumeCrew) {
    let left = mission.consumeCrew;
    for (let i = state.crew.length - 1; i >= 1 && left > 0; i -= 1) {
      state.crew.splice(i, 1);
      left -= 1;
    }
  }
  const turf = syncTurfCrew(state, rng);
  state.missionCounts[mission.id] = (state.missionCounts[mission.id] || 0) + 1;
  if (mission.once) state.once[mission.id] = true;
  const mastery = applyMastery(state, mission.id, mission.level);
  const xp = xpGain(state, mission.xp);
  const leveled = grantXp(state, xp);
  const bits = [`${mission.name} pays ${cash > 0 ? `$${cash.toLocaleString('en-US')}` : 'in loot'}. +${xp} XP.`];
  if (gained.length) bits.push(`Took ${gained.join(', ')}.`);
  if (crewGained) bits.push(`+${crewGained} crew.`);
  if (turf) bits.push(`Turf sends +${turf} crew.`);
  if (mission.consumeCrew) bits.push(`${mission.consumeCrew} crew do not come back.`);
  if (mastery) bits.push(mastery);
  if (leveled) bits.push(`Level ${state.level}. Health, energy, and stamina refilled. +${leveled * 6} skill points.`);
  const message = bits.join(' ');
  pushLog(state, message);
  return { ok: true, success: true, leveled, message };
}

function applyMastery(state: GameState, missionId: string, level: number): string | null {
  const count = state.missionCounts[missionId] || 0;
  const tiers = [5, 15, 40, 100];
  let tier = 0;
  for (const mark of tiers) if (count >= mark) tier += 1;
  const prev = state.missionMastery[missionId] || 0;
  if (tier <= prev) return null;
  state.missionMastery[missionId] = tier;
  const names = ['Bronze', 'Silver', 'Gold', 'Platinum'];
  if (tier === 1) {
    const bonus = 500 * level;
    state.cash += bonus;
    return `${names[tier - 1]} mastery. +$${bonus.toLocaleString('en-US')}.`;
  }
  if (tier === 2) {
    const bonus = 2000 * level;
    state.cash += bonus;
    return `${names[tier - 1]} mastery. +$${bonus.toLocaleString('en-US')}.`;
  }
  const points = tier === 3 ? 1 : 3;
  state.skillPoints += points;
  return `${names[tier - 1]} mastery. +${points} skill point${points > 1 ? 's' : ''}.`;
}

export function buyItem(state: GameState, itemId: string, qty = 1): ActionResult {
  const item = ITEMS_BY_ID[itemId];
  if (!item || !item.buyable) return fail('Not for sale.');
  const count = Math.floor(qty);
  if (count < 1) return fail('Buy at least one.');
  if (state.level < item.level) return fail(`Unlocks at level ${item.level}.`);
  const cost = item.cost * count;
  if (state.cash < cost) return fail(`Need $${cost.toLocaleString('en-US')} cash.`);
  state.cash -= cost;
  state.inventory[itemId] = (state.inventory[itemId] || 0) + count;
  const message = `Bought ${count}× ${item.name} for $${cost.toLocaleString('en-US')}.`;
  pushLog(state, message);
  return { ok: true, message };
}

export function sellItem(state: GameState, itemId: string, qty = 1): ActionResult {
  const item = ITEMS_BY_ID[itemId];
  if (!item) return fail('You do not have that.');
  const have = state.inventory[itemId] || 0;
  const count = Math.min(have, Math.floor(qty));
  if (count < 1) return fail('Nothing to sell.');
  state.inventory[itemId] = have - count;
  if (state.inventory[itemId] <= 0) delete state.inventory[itemId];
  const payout = item.sell * count;
  state.cash += payout;
  const message = `Sold ${count}× ${item.name} for $${payout.toLocaleString('en-US')}.`;
  pushLog(state, message);
  return { ok: true, message };
}

export function buyProperty(state: GameState, propertyId: string, rng: Rng): ActionResult {
  const property = PROPS_BY_ID[propertyId];
  if (!property || !property.buyable) return fail('That turf is not for sale.');
  if (state.level < property.level) return fail(`Unlocks at level ${property.level}.`);
  if (property.builtOn) {
    const open = openPlots(state, property.builtOn);
    const plot = PROPS_BY_ID[property.builtOn];
    if (open < 1) return fail(`Need a free ${plot?.name ?? 'lot'} to build on.`);
  }
  const owned = state.properties[propertyId] || 0;
  const price = propertyPrice(property.cost, property.income, owned);
  if (state.cash < price) return fail(`Need $${price.toLocaleString('en-US')} cash.`);
  state.cash -= price;
  state.properties[propertyId] = owned + 1;
  const turf = syncTurfCrew(state, rng);
  const message = `Bought ${property.name} for $${price.toLocaleString('en-US')}.${turf ? ` Turf sends +${turf} crew.` : ''}`;
  pushLog(state, message);
  return { ok: true, message };
}

export function recruit(state: GameState, rng: Rng): ActionResult {
  const cost = recruitCost(state.crew.length);
  const need = recruitRequiredLevel(state.crew.length);
  if (state.level < need) return fail(`Respect too thin. Need level ${need} to recruit again.`);
  if (state.cash < cost) return fail(`A new soldier wants $${cost.toLocaleString('en-US')}.`);
  state.cash -= cost;
  const member = makeCrew('recruit', rng);
  state.crew.push(member);
  const message = `"${member.nickname}" ${member.name} joins as ${member.role}. Paid $${cost.toLocaleString('en-US')}.`;
  pushLog(state, message);
  return { ok: true, message };
}

export function spendSkill(state: GameState, stat: SkillStat): ActionResult {
  if (state.skillPoints < 1) return fail('No skill points left.');
  state.skillPoints -= 1;
  if (stat === 'attack') state.attack += 1;
  else if (stat === 'defense') state.defense += 1;
  else if (stat === 'maxHealth') {
    state.maxHealth += 1;
    state.health += 1;
  } else if (stat === 'maxEnergy') {
    state.maxEnergy += 1;
    state.energy += 1;
  } else if (stat === 'maxStamina') {
    state.maxStamina += 1;
    state.stamina += 1;
  } else return fail('Unknown stat.');
  const labels: Record<SkillStat, string> = {
    attack: 'Attack',
    defense: 'Defense',
    maxHealth: 'Max Health',
    maxEnergy: 'Max Energy',
    maxStamina: 'Max Stamina',
  };
  const message = `${labels[stat]} +1. ${state.skillPoints} point${state.skillPoints === 1 ? '' : 's'} left.`;
  return { ok: true, message };
}

export function deposit(state: GameState, amount: number): ActionResult {
  const dollars = Math.floor(amount);
  if (!Number.isFinite(dollars) || dollars <= 0) return fail('Enter an amount to launder.');
  if (!state.bankUnlocked && state.cash < 10_000) {
    return fail('The bank wants $10,000 on hand before it opens an account.');
  }
  if (dollars > state.cash) return fail('You do not have that much cash on hand.');
  const fee = Math.floor(dollars * 0.1);
  const cleaned = dollars - fee;
  state.cash -= dollars;
  state.bank += cleaned;
  state.bankUnlocked = true;
  const message = `Laundered $${dollars.toLocaleString('en-US')}. The bank kept $${fee.toLocaleString('en-US')}. $${cleaned.toLocaleString('en-US')} is clean.`;
  pushLog(state, message);
  return { ok: true, message };
}

export function withdraw(state: GameState, amount: number): ActionResult {
  const dollars = Math.floor(amount);
  if (!Number.isFinite(dollars) || dollars <= 0) return fail('Enter an amount to withdraw.');
  if (!state.bankUnlocked) return fail('Open an account first.');
  if (dollars > state.bank) return fail('The account is shorter than that.');
  state.bank -= dollars;
  state.cash += dollars;
  const message = `Withdrew $${dollars.toLocaleString('en-US')}. No fee.`;
  pushLog(state, message);
  return { ok: true, message };
}

export function heal(state: GameState, rng: Rng): ActionResult {
  if (state.health >= state.maxHealth) return fail('You are already in one piece.');
  if (state.bank <= 0) return fail('The hospital only takes bank money. Launder some first.');
  const fee = hospitalFee(state);
  if (state.bank < fee) return fail(`The stitch costs $${fee.toLocaleString('en-US')} from the bank.`);
  state.bank -= fee;
  const ownsAmbulance = (state.inventory.ambulance || 0) > 0;
  const full = ownsAmbulance && rng() < 0.35;
  const medics = state.crew.filter((member) => member.role === 'Medic').length;
  const gained = full ? state.maxHealth - state.health : 20 + Math.floor(rng() * 11) + medics * 2;
  const before = state.health;
  state.health = Math.min(state.maxHealth, state.health + gained);
  const healed = state.health - before;
  const message = full
    ? `The ambulance boys haul you in. Healed to full for $${fee.toLocaleString('en-US')}.`
    : `Stitched for $${fee.toLocaleString('en-US')}. +${healed} HP.`;
  pushLog(state, message);
  return { ok: true, message };
}

function mitigate(defense: number, incoming: number): number {
  const atk = Math.max(1, incoming);
  const portion = atk / (atk + Math.max(0, defense));
  return Math.min(1, Math.max(0.4, portion));
}

export function fight(state: GameState, rivalId: string, rng: Rng, viaHitList = false): ActionResult {
  const rival = state.rivals.find((entry) => entry.id === rivalId);
  if (!rival) return fail('They are not on the street anymore.');
  const blockers = attackBlockers(state, rival, viaHitList);
  if (blockers.length) return fail(blockers[0]);

  state.stamina -= 1;
  const gear = loadout(state);
  const chance = winChance(gear.attack, rival.defense);
  const win = rng() < chance;
  let damageDealt = 0;
  let damageTaken = 0;
  let cashDelta = 0;

  if (win) {
    const dealtPct = 0.1 + rng() * 0.15;
    const takenPct = 0.04 + rng() * 0.06;
    damageDealt = Math.max(1, Math.round(state.maxHealth * dealtPct));
    damageTaken = Math.max(1, Math.round(state.maxHealth * takenPct * mitigate(gear.defense, rival.attack)));
    const stolen = Math.min(rival.cash, Math.round(rival.cash * (0.12 + rng() * 0.18)));
    rival.cash -= stolen;
    state.cash += stolen;
    cashDelta = stolen;
    state.wins += 1;
  } else {
    const takenPct = 0.1 + rng() * 0.15;
    const dealtPct = 0.03 + rng() * 0.05;
    damageTaken = Math.max(1, Math.round(rival.maxHealth * takenPct * mitigate(gear.defense, rival.attack)));
    damageDealt = Math.max(0, Math.round(rival.maxHealth * dealtPct));
    const lost = Math.min(state.cash, Math.round(state.cash * (0.06 + rng() * 0.08)));
    state.cash -= lost;
    cashDelta = -lost;
    state.losses += 1;
  }

  rival.health = Math.max(0, rival.health - damageDealt);
  state.health = Math.max(0, state.health - damageTaken);
  let killed = false;
  let died = false;
  if (rival.health <= 0) {
    rival.health = 0;
    rival.dead = true;
    killed = true;
    state.kills += 1;
  }
  if (state.health <= 0) {
    state.health = 0;
    died = true;
    state.deaths += 1;
  }

  let bounty = 0;
  if (killed) {
    const posted = state.bounties.find((entry) => entry.rivalId === rival.id);
    if (posted) {
      bounty = posted.reward;
      state.cash += bounty;
      cashDelta += bounty;
      state.bounties = state.bounties.filter((entry) => entry.id !== posted.id);
      state.bountiesClaimed += 1;
    }
  }

  const baseXp = win ? Math.round(4 + rival.level * 1.2) : -Math.max(1, Math.round(rival.level * 0.5));
  const xpDelta = baseXp > 0 ? xpGain(state, baseXp) : baseXp;
  let leveled = 0;
  if (xpDelta >= 0) leveled = grantXp(state, xpDelta);
  else state.xp = Math.max(0, state.xp + xpDelta);

  const hospital = state.health < HOSPITAL_HP ? ' You are under 20 HP. The hospital wants you.' : '';
  const levelLine = leveled ? ` Level ${state.level}. Vitals refilled.` : '';
  const bountyLine = bounty ? ` Bounty collected: $${bounty.toLocaleString('en-US')}.` : '';
  const cashLine = cashDelta >= 0 ? `+$${cashDelta.toLocaleString('en-US')}` : `-$${Math.abs(cashDelta).toLocaleString('en-US')}`;
  const verdict = win ? 'You win' : 'You lose';
  const message = `${verdict} vs ${rival.name}. Attack ${gear.attack} vs defense ${rival.defense}. Damage taken ${damageTaken}, dealt ${damageDealt}. Cash ${cashLine}. XP ${xpDelta >= 0 ? '+' : ''}${xpDelta}.${killed ? ' They are done.' : ''}${died ? ' You get whacked.' : ''}${bountyLine}${levelLine}${hospital}`;
  pushLog(state, message);
  return {
    ok: true,
    success: win,
    leveled,
    message,
    fight: {
      win,
      chance,
      playerAttack: gear.attack,
      playerDefense: gear.defense,
      rivalAttack: rival.attack,
      rivalDefense: rival.defense,
      damageTaken,
      damageDealt,
      cashDelta,
      xpDelta,
      bounty,
      killed,
      died,
      rivalName: rival.name,
      rivalHealth: rival.health,
      leveled,
    },
  };
}

export function placeBounty(state: GameState, rivalId: string): ActionResult {
  const rival = state.rivals.find((entry) => entry.id === rivalId);
  if (!rival || rival.dead) return fail('Nobody there to list.');
  if (state.bounties.some((bounty) => bounty.rivalId === rival.id)) return fail('Already on the hit list.');
  const floor = Math.ceil(state.level / 2);
  if (!withinBountyRange(state.level, rival.level)) return fail(`You can only list down to level ${floor}.`);
  const cost = bountyCost(rival.income);
  if (state.cash < cost) return fail(`Listing costs $${cost.toLocaleString('en-US')} cash.`);
  state.cash -= cost;
  const reward = bountyReward(cost);
  state.bounties.push({ id: uid('bounty'), rivalId: rival.id, reward, placedByYou: true });
  const message = `${rival.name} is on the hit list. You paid $${cost.toLocaleString('en-US')}. The Godfather keeps 20%. Collect $${reward.toLocaleString('en-US')} if they drop.`;
  pushLog(state, message);
  return { ok: true, message };
}

export function refreshRivals(state: GameState, rng: Rng): ActionResult {
  const keep = new Set(state.bounties.map((bounty) => bounty.rivalId));
  const kept = state.rivals.filter((rival) => keep.has(rival.id) && !rival.dead);
  state.bounties = state.bounties.filter((bounty) => kept.some((rival) => rival.id === bounty.rivalId));
  state.rivals = [...kept, ...generateRivals(state.level, rng)];
  if (state.bounties.length === 0) seedContracts(state);
  const message = 'New faces on the block.';
  return { ok: true, message };
}

function repossessOne(state: GameState): string | null {
  let worst: (typeof ITEMS)[number] | null = null;
  for (const item of ITEMS) {
    const count = state.inventory[item.id] || 0;
    if (count > 0 && item.upkeep > 0 && (!worst || item.upkeep > worst.upkeep)) worst = item;
  }
  if (!worst) return null;
  state.inventory[worst.id] -= 1;
  if (state.inventory[worst.id] <= 0) delete state.inventory[worst.id];
  return worst.name;
}

function payoutOnce(state: GameState): { net: number; repossessed: string[] } {
  const repossessed: string[] = [];
  let guard = 0;
  while (totalUpkeep(state) > grossIncome(state) && guard < 80) {
    const removed = repossessOne(state);
    if (!removed) break;
    repossessed.push(removed);
    guard += 1;
  }
  const income = grossIncome(state);
  const upkeep = totalUpkeep(state);
  const net = Math.max(0, income - upkeep);
  state.cash += net;
  return { net, repossessed };
}

function fillPool(current: number, max: number, acc: number, interval: number, elapsed: number): { current: number; acc: number; gain: number } {
  if (current >= max) return { current, acc: 0, gain: 0 };
  acc += elapsed;
  let gain = Math.floor(acc / interval);
  const room = max - current;
  if (gain > room) gain = room;
  acc -= gain * interval;
  current += gain;
  if (current >= max) acc = 0;
  return { current, acc, gain };
}

export function applyTime(state: GameState, now: number): TickResult {
  const result: TickResult = { energy: 0, stamina: 0, health: 0, cycles: 0, cash: 0, repossessed: [] };
  if (!state.created) {
    state.lastTick = now;
    return result;
  }
  let elapsed = now - state.lastTick;
  if (!Number.isFinite(elapsed) || elapsed < 0) elapsed = 0;
  if (elapsed > OFFLINE_CAP_MS) elapsed = OFFLINE_CAP_MS;
  state.lastTick = now;
  const intervals = regenIntervals(state);

  const energy = fillPool(state.energy, state.maxEnergy, state.energyMs, intervals.energy, elapsed);
  state.energy = energy.current;
  state.energyMs = energy.acc;
  result.energy = energy.gain;

  const stamina = fillPool(state.stamina, state.maxStamina, state.staminaMs, intervals.stamina, elapsed);
  state.stamina = stamina.current;
  state.staminaMs = stamina.acc;
  result.stamina = stamina.gain;

  const health = fillPool(state.health, state.maxHealth, state.healthMs, intervals.health, elapsed);
  state.health = health.current;
  state.healthMs = health.acc;
  result.health = health.gain;

  state.incomeMs += elapsed;
  let cycles = Math.floor(state.incomeMs / intervals.income);
  const maxCycles = Math.max(1, Math.floor(OFFLINE_CAP_MS / intervals.income));
  if (cycles > maxCycles) {
    cycles = maxCycles;
    state.incomeMs = 0;
  } else {
    state.incomeMs -= cycles * intervals.income;
  }
  const before = state.cash;
  for (let i = 0; i < cycles; i += 1) {
    const paid = payoutOnce(state);
    result.repossessed.push(...paid.repossessed);
  }
  result.cycles = cycles;
  result.cash = state.cash - before;
  if (result.repossessed.length) {
    pushLog(state, `The Godfather repossessed ${result.repossessed.join(', ')}.`);
  } else if (result.cash > 0) {
    pushLog(state, `Turf paid $${result.cash.toLocaleString('en-US')}.`);
  }
  return result;
}
