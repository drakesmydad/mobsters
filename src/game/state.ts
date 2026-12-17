import type { GameState } from './types';

export function createGame(now = Date.now()): GameState {
  return {
    v: 1,
    created: false,
    name: 'Dannie',
    classId: null,
    pace: 'fast',
    cash: 2000,
    bank: 0,
    bankUnlocked: false,
    level: 1,
    xp: 0,
    skillPoints: 0,
    attack: 1,
    defense: 1,
    maxHealth: 100,
    health: 100,
    maxEnergy: 5,
    energy: 5,
    maxStamina: 3,
    stamina: 3,
    energyMs: 0,
    staminaMs: 0,
    healthMs: 0,
    incomeMs: 0,
    lastTick: now,
    inventory: {},
    properties: {},
    crew: [],
    turfCrew: 0,
    missionCounts: {},
    missionMastery: {},
    once: {},
    rivals: [],
    bounties: [],
    wins: 0,
    losses: 0,
    kills: 0,
    deaths: 0,
    bountiesClaimed: 0,
    log: [],
  };
}

export function pushLog(state: GameState, line: string): void {
  state.log.unshift(line);
  if (state.log.length > 12) state.log.length = 12;
}
