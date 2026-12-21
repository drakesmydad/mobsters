import { ITEMS, PROPERTIES, PROPS_BY_ID } from './content';
import type { GameState, Item, Mission, Pace, Rival } from './types';

/** Below this, you are in the hospital and cannot fight. */
export const HOSPITAL_HP = 20;

/**
 * Fast Solo energy is 1s per point. Stamina, health, and turf stay on the
 * previous fast clock. Classic 2008 is the original slow set and is not
 * rescaled when Fast Solo energy changes. Class perks multiply these bases:
 * Soldato energy ×0.9 (0.9s), Nightowl health ×0.9, Renegade regen ×0.96 (0.96s).
 */
export const PACE_MS: Record<Pace, { energy: number; stamina: number; health: number; income: number }> = {
  fast: { energy: 1_000, stamina: 25_000, health: 15_000, income: 180_000 },
  classic: { energy: 250_000, stamina: 250_000, health: 150_000, income: 1_800_000 },
};

/** Offline catch-up pays at most 12 hours of cycles and regen. */
export const OFFLINE_CAP_MS = 12 * 60 * 60 * 1000;

export function money(n: number): string {
  const sign = n < 0 ? '-' : '';
  const value = Math.abs(Math.round(n));
  return `${sign}$${value.toLocaleString('en-US')}`;
}

export function formatRemain(ms: number): string {
  const seconds = Math.max(0, Math.ceil(ms / 1000));
  const minutes = Math.floor(seconds / 60);
  const rest = seconds % 60;
  return `${minutes}:${rest.toString().padStart(2, '0')}`;
}

/** Short label for a pace interval: "1s", "0.9s", "0.96s", or "4:10". */
export function formatPace(ms: number): string {
  const seconds = ms / 1000;
  if (seconds < 60) {
    const rounded = Math.round(seconds * 100) / 100;
    return `${rounded}s`;
  }
  return formatRemain(ms);
}

/** Live energy countdown. Tenths keep a 1s timer readable as it steps. */
export function formatEnergyRemain(ms: number): string {
  const seconds = Math.max(0, ms) / 1000;
  if (seconds >= 10) return formatRemain(ms);
  return `${seconds.toFixed(1)}s`;
}

export function xpToNext(level: number): number {
  return Math.round(12 * Math.pow(Math.max(1, level), 1.7));
}

/** Fast Solo pays 10× XP. Classic 2008 keeps the original amounts. Losses are not multiplied. */
export const FAST_XP_MULT = 10;

export function xpGain(state: GameState, base: number): number {
  if (base <= 0) return base;
  return state.pace === 'fast' ? base * FAST_XP_MULT : base;
}

export function fightingSlots(crewCount: number, level: number): number {
  return Math.min(Math.max(0, crewCount), 5 * Math.max(0, level));
}

export function recruitCost(crewCount: number): number {
  return Math.round(500 * Math.pow(1.05, Math.max(0, crewCount)));
}

export function recruitRequiredLevel(crewCount: number): number {
  return Math.max(1, Math.ceil((crewCount - 2) / 2));
}

/** Next unit costs base + owned × 10% of the property's cycle income. */
export function propertyPrice(cost: number, income: number, owned: number): number {
  return Math.round(cost + owned * income * 0.1);
}

export function bountyCost(income: number): number {
  return Math.max(0, Math.round(income * 10));
}

export function bountyReward(cost: number): number {
  return Math.floor(cost * 0.8);
}

export function withinStrikeRange(playerLevel: number, targetLevel: number): boolean {
  return targetLevel >= playerLevel - 1;
}

export function withinBountyRange(playerLevel: number, targetLevel: number): boolean {
  return targetLevel >= Math.ceil(playerLevel / 2);
}

export function hospitalFee(state: GameState): number {
  const missing = Math.max(0, state.maxHealth - state.health);
  return Math.max(50, Math.round(200 * state.level * (missing / 20)));
}

/** Win chance is attack / (attack + defense), clamped to 5–95%. */
export function winChance(attack: number, defense: number): number {
  const atk = Math.max(0, attack);
  const def = Math.max(0, defense);
  if (atk + def <= 0) return 0.5;
  return Math.min(0.95, Math.max(0.05, atk / (atk + def)));
}

export function regenIntervals(state: GameState): { energy: number; stamina: number; health: number; income: number } {
  const base = PACE_MS[state.pace];
  let energy = base.energy;
  let stamina = base.stamina;
  let health = base.health;
  if (state.classId === 'soldato') energy = Math.round(energy * 0.9);
  if (state.classId === 'nightowl') health = Math.round(health * 0.9);
  if (state.classId === 'renegade') {
    energy = Math.round(energy * 0.96);
    stamina = Math.round(stamina * 0.96);
    health = Math.round(health * 0.96);
  }
  return { energy, stamina, health, income: base.income };
}

export function timeUntil(state: GameState, kind: 'energy' | 'stamina' | 'health' | 'income'): number | null {
  const intervals = regenIntervals(state);
  if (kind === 'energy') {
    if (state.energy >= state.maxEnergy) return null;
    return Math.max(0, intervals.energy - state.energyMs);
  }
  if (kind === 'stamina') {
    if (state.stamina >= state.maxStamina) return null;
    return Math.max(0, intervals.stamina - state.staminaMs);
  }
  if (kind === 'health') {
    if (state.health >= state.maxHealth) return null;
    return Math.max(0, intervals.health - state.healthMs);
  }
  return Math.max(0, intervals.income - state.incomeMs);
}

export function openPlots(state: GameState, plotId: string): number {
  const owned = state.properties[plotId] || 0;
  const used = PROPERTIES.filter((entry) => entry.builtOn === plotId).reduce((sum, entry) => sum + (state.properties[entry.id] || 0), 0);
  return Math.max(0, owned - used);
}

export function propertyUnits(state: GameState): number {
  return PROPERTIES.reduce((sum, entry) => sum + (state.properties[entry.id] || 0), 0);
}

export function grossIncome(state: GameState): number {
  let base = 0;
  for (const entry of PROPERTIES) {
    if (entry.kind === 'plot') base += openPlots(state, entry.id) * entry.income;
    else base += (state.properties[entry.id] || 0) * entry.income;
  }
  let mult = 1;
  if (state.classId === 'mogul') mult *= 1.1;
  if (state.classId === 'renegade') mult *= 1.04;
  const earners = state.crew.filter((member) => member.role === 'Earner').length;
  mult *= 1 + earners * 0.02;
  return Math.round(base * mult);
}

export function totalUpkeep(state: GameState): number {
  let total = 0;
  for (const item of ITEMS) {
    const count = state.inventory[item.id] || 0;
    if (count > 0 && item.upkeep > 0) total += count * item.upkeep;
  }
  return total;
}

export function economy(state: GameState): { income: number; upkeep: number; net: number } {
  const income = grossIncome(state);
  const upkeep = totalUpkeep(state);
  return { income, upkeep, net: income - upkeep };
}

function gearScore(item: Item): number {
  if (item.slot === 'weapon') return item.atk * 1000 + item.def;
  if (item.slot === 'armor') return item.def * 1000 + item.atk;
  return (item.atk + item.def) * 1000 + item.atk;
}

/** Strongest pieces first, one slot per fighting mobster, until the slots run out. */
export function autoEquip(items: Item[], inventory: Record<string, number>, slots: number): Record<string, number> {
  const equipped: Record<string, number> = {};
  if (slots <= 0) return equipped;
  const ranked = items
    .filter((item) => (inventory[item.id] || 0) > 0)
    .sort((a, b) => gearScore(b) - gearScore(a) || b.atk - a.atk || a.name.localeCompare(b.name));
  let left = slots;
  for (const item of ranked) {
    if (left <= 0) break;
    const take = Math.min(inventory[item.id] || 0, left);
    if (take > 0) {
      equipped[item.id] = take;
      left -= take;
    }
  }
  return equipped;
}

export interface Loadout {
  slots: number;
  cap: number;
  attack: number;
  defense: number;
  weapons: Record<string, number>;
  armors: Record<string, number>;
  vehicles: Record<string, number>;
}

export function loadout(state: GameState): Loadout {
  const slots = fightingSlots(state.crew.length, state.level);
  const weapons = autoEquip(ITEMS.filter((item) => item.slot === 'weapon'), state.inventory, slots);
  const armors = autoEquip(ITEMS.filter((item) => item.slot === 'armor'), state.inventory, slots);
  const vehicles = autoEquip(ITEMS.filter((item) => item.slot === 'vehicle'), state.inventory, slots);
  let attack = state.attack * slots;
  let defense = state.defense * slots;
  const add = (map: Record<string, number>) => {
    for (const [id, count] of Object.entries(map)) {
      const item = ITEMS.find((entry) => entry.id === id);
      if (!item) continue;
      attack += item.atk * count;
      defense += item.def * count;
    }
  };
  add(weapons);
  add(armors);
  add(vehicles);
  for (const member of state.crew.slice(0, slots)) {
    attack += member.atk;
    defense += member.def;
  }
  return { slots, cap: 5 * state.level, attack, defense, weapons, armors, vehicles };
}

export function equippedCount(map: Record<string, number>, id: string): number {
  return map[id] || 0;
}

export function missionBlockers(state: GameState, mission: Mission): string[] {
  if (mission.once && state.once[mission.id]) return ['Already pulled this job.'];
  const reasons: string[] = [];
  if (state.level < mission.level) reasons.push(`Requires level ${mission.level}.`);
  if (state.energy < mission.energy) reasons.push(`Need ${mission.energy} energy (you have ${state.energy}).`);
  if (mission.mob > 0 && state.crew.length < mission.mob) {
    reasons.push(`Need ${mission.mob} crew (you have ${state.crew.length}).`);
  }
  if (mission.consumeCrew && state.crew.length - 1 < mission.consumeCrew) {
    reasons.push(`Ties up ${mission.consumeCrew} crew besides you (you have ${Math.max(0, state.crew.length - 1)}).`);
  }
  for (const req of mission.reqs) {
    const have = req.kind === 'item' ? state.inventory[req.id] || 0 : state.properties[req.id] || 0;
    if (have < req.qty) {
      const name = req.kind === 'item' ? ITEMS.find((entry) => entry.id === req.id)?.name ?? req.id : PROPS_BY_ID[req.id]?.name ?? req.id;
      reasons.push(`Need ${req.qty} ${name} (have ${have}).`);
    }
  }
  return reasons;
}

export function attackBlockers(state: GameState, rival: Rival, viaHitList: boolean): string[] {
  const reasons: string[] = [];
  if (rival.dead) reasons.push('Already whacked.');
  if (state.health < HOSPITAL_HP) reasons.push('Health is under 20. The hospital has you.');
  if (state.stamina < 1) reasons.push('No stamina left.');
  const listed = state.bounties.some((bounty) => bounty.rivalId === rival.id);
  if (!viaHitList && !listed && !rival.grudge && !withinStrikeRange(state.level, rival.level)) {
    reasons.push(`Too far below you. You can attack down to level ${Math.max(1, state.level - 1)}.`);
  }
  return reasons;
}

export function sumCounts(map: Record<string, number>): number {
  return Object.values(map).reduce((sum, count) => sum + count, 0);
}
