export type ClassId = 'nightowl' | 'soldato' | 'mogul' | 'renegade';
export type Pace = 'fast' | 'classic';
export type AreaId = 'bronx' | 'downtown' | 'jersey' | 'outta';
export type Slot = 'weapon' | 'armor' | 'vehicle' | 'goods';
export type SkillStat = 'attack' | 'defense' | 'maxHealth' | 'maxEnergy' | 'maxStamina';
export type CrewSource = 'start' | 'recruit' | 'mission' | 'turf';
export type Rng = () => number;

export interface CrewMember {
  id: string;
  name: string;
  nickname: string;
  role: string;
  source: CrewSource;
  atk: number;
  def: number;
}

export interface Rival {
  id: string;
  name: string;
  level: number;
  attack: number;
  defense: number;
  maxHealth: number;
  health: number;
  cash: number;
  income: number;
  grudge: boolean;
  dead: boolean;
}

export interface Bounty {
  id: string;
  rivalId: string;
  reward: number;
  placedByYou: boolean;
}

export interface GameState {
  v: 1;
  created: boolean;
  name: string;
  classId: ClassId | null;
  pace: Pace;
  cash: number;
  bank: number;
  bankUnlocked: boolean;
  level: number;
  xp: number;
  skillPoints: number;
  attack: number;
  defense: number;
  maxHealth: number;
  health: number;
  maxEnergy: number;
  energy: number;
  maxStamina: number;
  stamina: number;
  energyMs: number;
  staminaMs: number;
  healthMs: number;
  incomeMs: number;
  lastTick: number;
  inventory: Record<string, number>;
  properties: Record<string, number>;
  crew: CrewMember[];
  turfCrew: number;
  missionCounts: Record<string, number>;
  missionMastery: Record<string, number>;
  once: Record<string, boolean>;
  rivals: Rival[];
  bounties: Bounty[];
  wins: number;
  losses: number;
  kills: number;
  deaths: number;
  bountiesClaimed: number;
  log: string[];
}

export interface Item {
  id: string;
  name: string;
  slot: Slot;
  level: number;
  cost: number;
  sell: number;
  atk: number;
  def: number;
  upkeep: number;
  buyable: boolean;
}

export interface PropertyDef {
  id: string;
  name: string;
  kind: 'plot' | 'development';
  builtOn: string | null;
  level: number;
  cost: number;
  income: number;
  buyable: boolean;
}

export interface Req {
  kind: 'item' | 'property';
  id: string;
  qty: number;
}

export interface LootDrop {
  itemId?: string;
  propertyId?: string;
  qty: number;
  qtyMax?: number;
  chance?: number;
}

export interface Mission {
  id: string;
  area: AreaId;
  level: number;
  name: string;
  cashMin: number;
  cashMax: number;
  xp: number;
  energy: number;
  failEnergy: number;
  mob: number;
  reqs: Req[];
  success: number;
  once?: boolean;
  crew?: number;
  consumeCrew?: number;
  loot?: LootDrop[];
  lootPool?: string[];
  blurb: string;
}

export interface ClassDef {
  id: ClassId;
  name: string;
  perk: string;
  flavor: string;
  role: string;
}

export interface AreaDef {
  id: AreaId;
  name: string;
  level: number;
  blurb: string;
}

export interface FightReport {
  win: boolean;
  chance: number;
  playerAttack: number;
  playerDefense: number;
  rivalAttack: number;
  rivalDefense: number;
  damageTaken: number;
  damageDealt: number;
  cashDelta: number;
  xpDelta: number;
  bounty: number;
  killed: boolean;
  died: boolean;
  rivalName: string;
  rivalHealth: number;
  leveled: number;
}

export interface ActionResult {
  ok: boolean;
  message: string;
  success?: boolean;
  leveled?: number;
  fight?: FightReport;
}

export interface TickResult {
  energy: number;
  stamina: number;
  health: number;
  cycles: number;
  cash: number;
  repossessed: string[];
}

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}
