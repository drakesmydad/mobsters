import { createGame } from './state';
import type { ClassId, GameState, Pace, StorageLike } from './types';

export const SAVE_KEY = 'mobsters.v1';

const CLASSES: ClassId[] = ['nightowl', 'soldato', 'mogul', 'renegade'];

function asRecord(value: unknown): Record<string, number> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return {};
  const out: Record<string, number> = {};
  for (const [key, count] of Object.entries(value as Record<string, unknown>)) {
    const n = Math.floor(Number(count));
    if (Number.isFinite(n) && n > 0) out[key] = n;
  }
  return out;
}

export function saveGame(state: GameState, storage: StorageLike): void {
  storage.setItem(SAVE_KEY, JSON.stringify(state));
}

export function clearSave(storage: StorageLike): void {
  storage.removeItem(SAVE_KEY);
}

export function loadGame(storage: StorageLike, now = Date.now()): GameState {
  const raw = storage.getItem(SAVE_KEY);
  if (!raw) return createGame(now);
  try {
    const data = JSON.parse(raw) as Partial<GameState>;
    if (!data || data.v !== 1) return createGame(now);
    const fresh = createGame(now);
    const pace: Pace = data.pace === 'classic' ? 'classic' : 'fast';
    const classId = CLASSES.includes(data.classId as ClassId) ? (data.classId as ClassId) : null;
    const merged: GameState = {
      ...fresh,
      ...data,
      v: 1,
      pace,
      classId,
      created: Boolean(data.created) && classId !== null,
      name: typeof data.name === 'string' && data.name.trim() ? data.name.slice(0, 18) : fresh.name,
      cash: Math.max(0, Math.floor(Number(data.cash ?? fresh.cash))),
      bank: Math.max(0, Math.floor(Number(data.bank ?? 0))),
      bankUnlocked: Boolean(data.bankUnlocked),
      level: Math.max(1, Math.floor(Number(data.level ?? 1))),
      xp: Math.max(0, Math.floor(Number(data.xp ?? 0))),
      skillPoints: Math.max(0, Math.floor(Number(data.skillPoints ?? 0))),
      attack: Math.max(1, Math.floor(Number(data.attack ?? 1))),
      defense: Math.max(1, Math.floor(Number(data.defense ?? 1))),
      maxHealth: Math.max(1, Math.floor(Number(data.maxHealth ?? 100))),
      health: Math.max(0, Math.floor(Number(data.health ?? 100))),
      maxEnergy: Math.max(1, Math.floor(Number(data.maxEnergy ?? 5))),
      energy: Math.max(0, Math.floor(Number(data.energy ?? 5))),
      maxStamina: Math.max(1, Math.floor(Number(data.maxStamina ?? 3))),
      stamina: Math.max(0, Math.floor(Number(data.stamina ?? 3))),
      energyMs: Math.max(0, Number(data.energyMs ?? 0)),
      staminaMs: Math.max(0, Number(data.staminaMs ?? 0)),
      healthMs: Math.max(0, Number(data.healthMs ?? 0)),
      incomeMs: Math.max(0, Number(data.incomeMs ?? 0)),
      lastTick: Number.isFinite(Number(data.lastTick)) ? Number(data.lastTick) : now,
      inventory: asRecord(data.inventory),
      properties: asRecord(data.properties),
      crew: Array.isArray(data.crew) ? data.crew : [],
      turfCrew: Math.max(0, Math.floor(Number(data.turfCrew ?? 0))),
      missionCounts: asRecord(data.missionCounts),
      missionMastery: asRecord(data.missionMastery),
      once: data.once && typeof data.once === 'object' ? (data.once as Record<string, boolean>) : {},
      rivals: Array.isArray(data.rivals) ? data.rivals : [],
      bounties: Array.isArray(data.bounties) ? data.bounties : [],
      wins: Math.max(0, Math.floor(Number(data.wins ?? 0))),
      losses: Math.max(0, Math.floor(Number(data.losses ?? 0))),
      kills: Math.max(0, Math.floor(Number(data.kills ?? 0))),
      deaths: Math.max(0, Math.floor(Number(data.deaths ?? 0))),
      bountiesClaimed: Math.max(0, Math.floor(Number(data.bountiesClaimed ?? 0))),
      log: Array.isArray(data.log) ? data.log.filter((line) => typeof line === 'string').slice(0, 12) : [],
    };
    merged.health = Math.min(merged.health, merged.maxHealth);
    merged.energy = Math.min(merged.energy, merged.maxEnergy);
    merged.stamina = Math.min(merged.stamina, merged.maxStamina);
    return merged;
  } catch {
    return createGame(now);
  }
}
