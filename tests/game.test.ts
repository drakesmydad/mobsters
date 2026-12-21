import { describe, expect, it } from 'vitest';
import { applyTime, buyProperty, deposit, doMission, fight, grantXp, heal, placeBounty, withdraw } from '../src/game/actions';
import { ITEMS, ITEMS_BY_ID, MISSIONS, MISSIONS_BY_ID, PROPS_BY_ID } from '../src/game/content';
import {
  PACE_MS,
  autoEquip,
  fightingSlots,
  formatEnergyRemain,
  grossIncome,
  hospitalFee,
  loadout,
  missionBlockers,
  openPlots,
  propertyPrice,
  regenIntervals,
  timeUntil,
  xpGain,
  xpToNext,
} from '../src/game/formulas';
import { loadGame, SAVE_KEY, saveGame, type StorageLike } from '../src/game/save';
import { createGame } from '../src/game/state';
import type { GameState, Rival, Rng } from '../src/game/types';

class Memory implements StorageLike {
  map = new Map<string, string>();
  getItem(key: string): string | null {
    return this.map.has(key) ? this.map.get(key)! : null;
  }
  setItem(key: string, value: string): void {
    this.map.set(key, value);
  }
  removeItem(key: string): void {
    this.map.delete(key);
  }
}

function zero(): Rng {
  return () => 0;
}

function scripted(values: number[]): Rng {
  let index = 0;
  return () => {
    const value = values[Math.min(index, values.length - 1)];
    index += 1;
    return value;
  };
}

function playing(): GameState {
  const state = createGame(0);
  state.created = true;
  state.classId = 'nightowl';
  state.name = 'Dannie';
  state.skillPoints = 6;
  state.crew = [
    { id: 'a', name: 'Dannie', nickname: 'The Boss', role: 'Night Doctor', source: 'start', atk: 0, def: 0 },
    { id: 'b', name: 'Rossi', nickname: 'Knuckles', role: 'Enforcer', source: 'start', atk: 1, def: 0 },
    { id: 'c', name: 'Vito', nickname: 'Slim', role: 'Lookout', source: 'start', atk: 0, def: 1 },
  ];
  return state;
}

function rival(partial: Partial<Rival> = {}): Rival {
  return {
    id: 'rival-1',
    name: 'Vito "The Chin" Moretti',
    level: 5,
    attack: 20,
    defense: 20,
    maxHealth: 100,
    health: 100,
    cash: 1000,
    income: 200,
    grudge: false,
    dead: false,
    ...partial,
  };
}

describe('auto-equip and fighting mob size', () => {
  it('caps the fighting mob at min(crew, 5 × level)', () => {
    expect(fightingSlots(3, 1)).toBe(3);
    expect(fightingSlots(20, 2)).toBe(10);
    expect(fightingSlots(100, 10)).toBe(50);
    expect(fightingSlots(4, 1)).toBe(4);
  });

  it('equips the strongest weapons first, up to the fighting slots', () => {
    const weapons = ITEMS.filter((item) => item.id === 'ak47' || item.id === 'flick-knife');
    expect(autoEquip(weapons, { ak47: 3, 'flick-knife': 10 }, 10)).toEqual({ ak47: 3, 'flick-knife': 7 });
    expect(autoEquip(ITEMS.filter((item) => item.id === 'ak47'), { ak47: 10 }, 3)).toEqual({ ak47: 3 });

    const state = playing();
    state.level = 2;
    state.crew = Array.from({ length: 20 }, (_, index) => ({
      id: `c${index}`,
      name: 'Rossi',
      nickname: 'Knuckles',
      role: 'Lookout',
      source: 'recruit' as const,
      atk: 0,
      def: 0,
    }));
    state.inventory = { ak47: 3, 'flick-knife': 10 };
    const gear = loadout(state);
    expect(gear.slots).toBe(10);
    expect(gear.weapons.ak47).toBe(3);
    expect(gear.weapons['flick-knife']).toBe(7);
  });
});

describe('fights', () => {
  it('wins, loses, and refuses targets more than one level down', () => {
    const winState = playing();
    winState.level = 5;
    winState.xp = 0;
    winState.cash = 5000;
    winState.bank = 8000;
    winState.bankUnlocked = true;
    winState.stamina = 3;
    winState.health = 100;
    const mark = rival();
    winState.rivals = [mark];

    const won = fight(winState, mark.id, zero());
    expect(won.ok).toBe(true);
    expect(won.fight?.win).toBe(true);
    expect(winState.cash).toBe(5120);
    expect(winState.bank).toBe(8000);
    expect(winState.stamina).toBe(2);
    expect(winState.health).toBeLessThan(100);
    expect(winState.wins).toBe(1);

    const loseState = playing();
    loseState.level = 5;
    loseState.xp = 0;
    loseState.cash = 5000;
    loseState.bank = 8000;
    loseState.bankUnlocked = true;
    loseState.stamina = 3;
    loseState.health = 100;
    const pigeon = rival();
    loseState.rivals = [pigeon];
    const lost = fight(loseState, pigeon.id, scripted([0.99, 0, 0, 0]));
    expect(lost.ok).toBe(true);
    expect(lost.fight?.win).toBe(false);
    expect(loseState.cash).toBe(4700);
    expect(loseState.bank).toBe(8000);
    expect(loseState.stamina).toBe(2);
    expect(loseState.losses).toBe(1);

    const blocked = playing();
    blocked.level = 5;
    blocked.stamina = 3;
    blocked.health = 100;
    const low = rival({ level: 3 });
    blocked.rivals = [low];
    const denied = fight(blocked, low.id, zero());
    expect(denied.ok).toBe(false);
    expect(blocked.stamina).toBe(3);
    expect(blocked.cash).toBe(2000);

    const edge = playing();
    edge.level = 5;
    edge.xp = 0;
    edge.stamina = 1;
    edge.health = 100;
    const close = rival({ level: 4, cash: 0 });
    edge.rivals = [close];
    expect(fight(edge, close.id, zero()).ok).toBe(true);

    const revenge = playing();
    revenge.level = 5;
    revenge.xp = 0;
    revenge.stamina = 1;
    revenge.health = 100;
    const grudge = rival({ level: 3, grudge: true, cash: 0 });
    revenge.rivals = [grudge];
    expect(fight(revenge, grudge.id, zero()).ok).toBe(true);
  });

  it('lets a listed rival be attacked below the normal level line', () => {
    const state = playing();
    state.level = 8;
    state.xp = 0;
    state.stamina = 2;
    state.health = 80;
    state.cash = 5000;
    const low = rival({ level: 4, income: 80, cash: 0 });
    state.rivals = [low];
    expect(fight(state, low.id, zero()).ok).toBe(false);
    expect(state.stamina).toBe(2);
    const posted = placeBounty(state, low.id);
    expect(posted.ok).toBe(true);
    expect(state.cash).toBe(5000 - 800);
    expect(state.bounties[0]?.reward).toBe(640);
    expect(fight(state, low.id, zero()).ok).toBe(true);
  });
});

describe('bank', () => {
  it('stays locked under $10,000 and takes a 10% deposit fee', () => {
    const state = playing();
    state.cash = 9999;
    expect(deposit(state, 100).ok).toBe(false);
    expect(state.cash).toBe(9999);
    expect(state.bankUnlocked).toBe(false);

    state.cash = 20000;
    expect(deposit(state, 10000).ok).toBe(true);
    expect(state.bank).toBe(9000);
    expect(state.cash).toBe(10000);
    expect(state.bankUnlocked).toBe(true);

    expect(withdraw(state, 9000).ok).toBe(true);
    expect(state.bank).toBe(0);
    expect(state.cash).toBe(19000);

    expect(deposit(state, 500).ok).toBe(true);
    expect(state.bank).toBe(450);
    expect(state.cash).toBe(18500);
  });
});

describe('hospital', () => {
  it('heals only from the bank and blocks fights under 20 HP', () => {
    const state = playing();
    state.level = 1;
    state.health = 19;
    state.cash = 50000;
    state.bank = 0;
    state.stamina = 3;
    expect(heal(state, zero()).ok).toBe(false);
    expect(state.health).toBe(19);
    expect(state.cash).toBe(50000);

    const fee = hospitalFee(state);
    state.bank = fee;
    expect(heal(state, zero()).ok).toBe(true);
    expect(state.bank).toBe(0);
    expect(state.health).toBe(39);
    expect(state.cash).toBe(50000);

    state.health = 19;
    state.rivals = [rival({ cash: 0 })];
    const denied = fight(state, 'rival-1', zero());
    expect(denied.ok).toBe(false);
    expect(state.stamina).toBe(3);

    state.health = 20;
    state.xp = 0;
    state.level = 5;
    expect(fight(state, 'rival-1', zero()).ok).toBe(true);
  });
});

describe('properties', () => {
  it('raises the next price by 10% of income per unit owned', () => {
    expect(propertyPrice(4500, 100, 0)).toBe(4500);
    expect(propertyPrice(4500, 100, 1)).toBe(4510);
    expect(propertyPrice(4500, 100, 2)).toBe(4520);
    expect(propertyPrice(4500, 100, 10)).toBe(4600);

    const state = playing();
    state.cash = 20000;
    expect(buyProperty(state, 'vacant-lot', zero()).ok).toBe(true);
    expect(state.cash).toBe(15500);
    expect(buyProperty(state, 'vacant-lot', zero()).ok).toBe(true);
    expect(state.cash).toBe(15500 - 4510);
    expect(state.properties['vacant-lot']).toBe(2);
  });

  it('replaces plot income when a development is built and grants crew every 5 properties', () => {
    const built = playing();
    built.cash = 100000;
    buyProperty(built, 'vacant-lot', zero());
    buyProperty(built, 'townhomes', zero());
    expect(openPlots(built, 'vacant-lot')).toBe(0);
    expect(grossIncome(built)).toBe(300);
    expect(buyProperty(built, 'townhomes', zero()).ok).toBe(false);

    const turf = playing();
    turf.cash = 100000;
    const before = turf.crew.length;
    for (let i = 0; i < 5; i += 1) buyProperty(turf, 'vacant-lot', zero());
    expect(turf.crew.length).toBe(before + 1);
    expect(turf.turfCrew).toBe(1);
    expect(turf.cash).toBe(100000 - (4500 + 4510 + 4520 + 4530 + 4540));
  });
});

describe('missions', () => {
  it('enforces gear, pays the 2009 payout band, and spends less energy on a miss', () => {
    const state = playing();
    expect(missionBlockers(state, MISSIONS_BY_ID['back-alley']).some((line) => line.includes('Flick Knife'))).toBe(true);
    expect(doMission(state, 'back-alley', zero()).ok).toBe(false);
    expect(state.energy).toBe(5);

    state.inventory['flick-knife'] = 1;
    state.energy = 3;
    const mugging = doMission(state, 'back-alley', zero());
    expect(mugging.success).toBe(true);
    expect(state.cash).toBe(2000 + 850);
    expect(state.level).toBe(2);
    expect(state.xp).toBe(8);
    expect(state.energy).toBe(state.maxEnergy);

    const rich = playing();
    rich.inventory['flick-knife'] = 1;
    rich.energy = 3;
    doMission(rich, 'back-alley', scripted([0, 0.999]));
    expect(rich.cash).toBe(2000 + 1200);

    const petty = playing();
    const job = doMission(petty, 'petty', zero());
    expect(job.success).toBe(true);
    expect(petty.cash).toBe(2040);
    expect(petty.level).toBe(2);
    expect(petty.xp).toBe(18);
    expect(petty.energy).toBe(petty.maxEnergy);

    const miss = playing();
    const before = miss.cash;
    const failed = doMission(miss, 'petty', () => 0.99);
    expect(failed.success).toBe(false);
    expect(miss.energy).toBe(4);
    expect(miss.cash).toBe(before);

    expect(missionBlockers(playing(), MISSIONS_BY_ID.gta).some((line) => line.includes('level 2'))).toBe(true);
  });

  it('points every requirement and drop at a real item or property', () => {
    const ids = new Set(MISSIONS.map((mission) => mission.id));
    expect(ids.size).toBe(MISSIONS.length);
    for (const mission of MISSIONS) {
      expect(mission.cashMin).toBeLessThanOrEqual(mission.cashMax);
      expect(mission.failEnergy).toBeGreaterThan(0);
      expect(mission.failEnergy).toBeLessThanOrEqual(mission.energy);
      for (const req of mission.reqs) {
        if (req.kind === 'item') expect(ITEMS_BY_ID[req.id], mission.id).toBeTruthy();
        else expect(PROPS_BY_ID[req.id], mission.id).toBeTruthy();
      }
      for (const drop of mission.loot ?? []) {
        if (drop.itemId) expect(ITEMS_BY_ID[drop.itemId], mission.id).toBeTruthy();
        if (drop.propertyId) expect(PROPS_BY_ID[drop.propertyId], mission.id).toBeTruthy();
      }
      for (const id of mission.lootPool ?? []) expect(ITEMS_BY_ID[id], mission.id).toBeTruthy();
    }
  });
});

describe('offline catch-up', () => {
  it('refills pools, pays income cycles, and caps a long absence at 12 hours', () => {
    const state = playing();
    state.energy = 0;
    state.lastTick = 0;
    applyTime(state, 4_000);
    expect(state.energy).toBe(4);
    expect(regenIntervals(state).energy).toBe(1_000);
    expect(PACE_MS.classic.energy).toBe(250_000);

    const partial = playing();
    partial.energy = 2;
    partial.lastTick = 0;
    applyTime(partial, 400);
    expect(partial.energy).toBe(2);
    expect(timeUntil(partial, 'energy')).toBe(600);
    expect(formatEnergyRemain(600)).toBe('0.6s');
    expect(formatEnergyRemain(1_000)).toBe('1.0s');

    const soldato = playing();
    soldato.classId = 'soldato';
    soldato.energy = 0;
    soldato.lastTick = 0;
    applyTime(soldato, 900);
    expect(soldato.energy).toBe(1);
    expect(regenIntervals(soldato).energy).toBe(900);

    const renegade = playing();
    renegade.classId = 'renegade';
    expect(regenIntervals(renegade).energy).toBe(Math.round(1_000 * 0.96));
    expect(regenIntervals(renegade).stamina).toBe(Math.round(25_000 * 0.96));
    expect(regenIntervals(renegade).health).toBe(Math.round(15_000 * 0.96));

    const nightowl = playing();
    nightowl.classId = 'nightowl';
    expect(regenIntervals(nightowl).energy).toBe(1_000);
    expect(regenIntervals(nightowl).health).toBe(Math.round(15_000 * 0.9));

    const mogul = playing();
    mogul.classId = 'mogul';
    mogul.properties['vacant-lot'] = 1;
    mogul.cash = 0;
    mogul.lastTick = 0;
    mogul.incomeMs = 0;
    applyTime(mogul, 180_000);
    expect(mogul.cash).toBe(110);

    const income = playing();
    income.properties['vacant-lot'] = 1;
    income.cash = 2000;
    income.lastTick = 0;
    income.incomeMs = 0;
    applyTime(income, 360_000);
    expect(income.cash).toBe(2200);

    const away = playing();
    away.properties['vacant-lot'] = 1;
    away.cash = 0;
    away.energy = 0;
    away.lastTick = 0;
    away.incomeMs = 0;
    applyTime(away, 1000 * 60 * 60 * 1000);
    expect(away.cash).toBe(240 * 100);
    expect(away.energy).toBe(away.maxEnergy);
  });

  it('repossesses gear the income cannot feed', () => {
    const state = playing();
    state.inventory['el-camino'] = 1;
    state.cash = 100;
    state.lastTick = 0;
    applyTime(state, 180_000);
    expect(state.inventory['el-camino']).toBeUndefined();
    expect(state.cash).toBe(100);
  });
});

describe('save and load', () => {
  it('persists under mobsters.v1 and restores the career', () => {
    const memory = new Memory();
    const state = playing();
    state.cash = 4242;
    state.pace = 'classic';
    state.level = 4;
    state.inventory['flick-knife'] = 2;
    saveGame(state, memory);
    expect(memory.getItem(SAVE_KEY)).toContain('"cash":4242');
    const loaded = loadGame(memory, 50);
    expect(loaded.cash).toBe(4242);
    expect(loaded.pace).toBe('classic');
    expect(loaded.level).toBe(4);
    expect(loaded.inventory['flick-knife']).toBe(2);
    expect(loaded.classId).toBe('nightowl');
    expect(loaded.crew).toHaveLength(3);

    memory.setItem(SAVE_KEY, '{not json');
    const fresh = loadGame(memory, 60);
    expect(fresh.created).toBe(false);
    expect(fresh.cash).toBe(2000);
  });
});

describe('level curve', () => {
  it('asks for more XP as the level rises', () => {
    expect(xpToNext(1)).toBe(12);
    expect(xpToNext(5)).toBeGreaterThan(xpToNext(1));
    expect(xpToNext(10)).toBeGreaterThan(xpToNext(5));
  });
});

describe('XP pace', () => {
  it('pays 10× mission and fight XP in Fast Solo and keeps Classic at the base amount', () => {
    const fast = playing();
    fast.pace = 'fast';
    expect(xpGain(fast, 3)).toBe(30);
    doMission(fast, 'petty', zero());
    expect(fast.level).toBe(2);
    expect(fast.xp).toBe(18);

    const classic = playing();
    classic.pace = 'classic';
    expect(xpGain(classic, 3)).toBe(3);
    doMission(classic, 'petty', zero());
    expect(classic.xp).toBe(3);
    expect(classic.level).toBe(1);

    const fightFast = playing();
    fightFast.pace = 'fast';
    fightFast.level = 5;
    fightFast.xp = 0;
    fightFast.stamina = 1;
    fightFast.health = 100;
    const mark = rival({ level: 5, cash: 0 });
    fightFast.rivals = [mark];
    const won = fight(fightFast, mark.id, zero());
    expect(won.fight?.xpDelta).toBe(100);
    expect(fightFast.xp).toBe(100);

    const fightClassic = playing();
    fightClassic.pace = 'classic';
    fightClassic.level = 5;
    fightClassic.xp = 0;
    fightClassic.stamina = 1;
    fightClassic.health = 100;
    const classicMark = rival({ level: 5, cash: 0 });
    fightClassic.rivals = [classicMark];
    const classicWin = fight(fightClassic, classicMark.id, zero());
    expect(classicWin.fight?.xpDelta).toBe(10);
    expect(fightClassic.xp).toBe(10);
  });

  it('carries overflow XP across several level-ups and awards every skill point', () => {
    const state = playing();
    state.level = 1;
    state.xp = 0;
    state.skillPoints = 0;
    state.health = 8;
    state.energy = 0;
    state.stamina = 0;
    const grant = xpToNext(1) + xpToNext(2) + xpToNext(3) + 7;
    expect(grantXp(state, grant)).toBe(3);
    expect(state.level).toBe(4);
    expect(state.xp).toBe(7);
    expect(state.xp).toBeLessThan(xpToNext(state.level));
    expect(state.skillPoints).toBe(18);
    expect(state.health).toBe(state.maxHealth);
    expect(state.energy).toBe(state.maxEnergy);
    expect(state.stamina).toBe(state.maxStamina);

    let need = 5;
    for (let level = 1; level <= 45; level += 1) need += xpToNext(level);
    state.level = 1;
    state.xp = 0;
    state.skillPoints = 0;
    expect(grantXp(state, need)).toBe(45);
    expect(state.level).toBe(46);
    expect(state.xp).toBe(5);
    expect(state.skillPoints).toBe(270);
  });
});
