import type { AreaDef, ClassDef, Item, Mission, PropertyDef, Req } from './types';

const item = (id: string, qty = 1): Req => ({ kind: 'item', id, qty });
const prop = (id: string, qty = 1): Req => ({ kind: 'property', id, qty });

function gear(partial: Omit<Item, 'sell' | 'buyable' | 'upkeep'> & { sell?: number; buyable?: boolean; upkeep?: number }): Item {
  const cost = partial.cost;
  return {
    ...partial,
    upkeep: partial.upkeep ?? 0,
    sell: partial.sell ?? Math.floor(cost * 0.5),
    buyable: partial.buyable ?? cost > 0,
  };
}

/** Equipment tables follow the July 30, 2009 fan-blog list. Mission drops are not sold in the shop. */
export const ITEMS: Item[] = [
  gear({ id: 'flick-knife', name: 'Flick Knife', slot: 'weapon', level: 1, cost: 150, atk: 1, def: 0 }),
  gear({ id: 'louisville', name: 'Louisville Slugger', slot: 'weapon', level: 1, cost: 200, atk: 1, def: 1 }),
  gear({ id: 'crowbar', name: 'Crowbar', slot: 'weapon', level: 1, cost: 250, atk: 2, def: 0 }),
  gear({ id: 'special-38', name: '.38 Special', slot: 'weapon', level: 1, cost: 950, atk: 2, def: 2 }),
  gear({ id: 'beretta', name: 'Beretta 9mm', slot: 'weapon', level: 1, cost: 1900, atk: 3, def: 1 }),
  gear({ id: 'ak47', name: 'AK-47', slot: 'weapon', level: 1, cost: 15000, atk: 6, def: 3 }),
  gear({ id: 'golf-club', name: 'Golf Club', slot: 'weapon', level: 1, cost: 0, sell: 400, atk: 2, def: 1, buyable: false }),
  gear({ id: 'shotgun-12', name: '12-Gauge Shotgun', slot: 'weapon', level: 2, cost: 2900, atk: 2, def: 4 }),
  gear({ id: 'uzi', name: 'Uzi', slot: 'weapon', level: 3, cost: 5000, atk: 4, def: 3 }),
  gear({ id: 'shotgun-8', name: '8-Gauge Shotgun', slot: 'weapon', level: 12, cost: 0, sell: 8000, atk: 15, def: 6, buyable: false }),
  gear({ id: 'minigun', name: 'Minigun', slot: 'weapon', level: 10, cost: 120000, atk: 12, def: 10, upkeep: 1500 }),
  gear({ id: 'metal-chain', name: 'Metal Chain', slot: 'weapon', level: 12, cost: 0, sell: 1125, atk: 2, def: 3, buyable: false }),
  gear({ id: 'garrotte', name: 'Garrotte', slot: 'weapon', level: 12, cost: 0, sell: 1400, atk: 4, def: 1, buyable: false }),
  gear({ id: 'taser', name: 'Taser', slot: 'weapon', level: 12, cost: 0, sell: 2000, atk: 5, def: 1, upkeep: 15, buyable: false }),
  gear({ id: 'winchester', name: 'Winchester 94', slot: 'weapon', level: 27, cost: 0, sell: 250000, atk: 18, def: 14, buyable: false }),
  gear({ id: 'rpg', name: 'RPG Launcher', slot: 'weapon', level: 15, cost: 150000, atk: 16, def: 6, upkeep: 2500 }),
  gear({ id: 'magnum', name: 'Gold-Plated Magnum', slot: 'weapon', level: 27, cost: 4500, atk: 3, def: 5, upkeep: 40 }),
  gear({ id: 'sawed-off', name: 'Sawed-Off Shotgun', slot: 'weapon', level: 27, cost: 6000, atk: 5, def: 3, upkeep: 30 }),
  gear({ id: 'tommy', name: 'Tommy Gun', slot: 'weapon', level: 27, cost: 6750, atk: 8, def: 2, upkeep: 120 }),
  gear({ id: 'flamethrower', name: 'Handheld Flamethrower', slot: 'weapon', level: 27, cost: 0, sell: 10000, atk: 8, def: 4, upkeep: 200, buyable: false }),
  gear({ id: 'laser-rifle', name: 'Laser-Targeted Rifle', slot: 'weapon', level: 27, cost: 0, sell: 90000, atk: 13, def: 7, upkeep: 400, buyable: false }),
  gear({ id: 'guided-missile', name: 'Guided Missile Launcher', slot: 'weapon', level: 40, cost: 500000, atk: 20, def: 5, upkeep: 10000 }),
  gear({ id: 'sarin', name: '10-Liter Sarin Gas Sprayer', slot: 'weapon', level: 85, cost: 2500000, atk: 18, def: 12, upkeep: 75000 }),

  gear({ id: 'vest', name: 'Bulletproof Vest', slot: 'armor', level: 1, cost: 5000, atk: 2, def: 4 }),
  gear({ id: 'rabbit-foot', name: "Lucky Rabbit's Foot", slot: 'armor', level: 5, cost: 10000, atk: 2, def: 5 }),
  gear({ id: 'trenchcoat', name: 'Steel-Lined Trenchcoat', slot: 'armor', level: 11, cost: 14500, atk: 3, def: 6, upkeep: 100 }),
  gear({ id: 'body-armor', name: 'Body Armor', slot: 'armor', level: 20, cost: 20000, atk: 5, def: 8, upkeep: 200 }),
  gear({ id: 'ballistic', name: 'Advanced Ballistic Armor', slot: 'armor', level: 45, cost: 200000, atk: 7, def: 15, upkeep: 2000 }),
  gear({ id: 'kgb-armor', name: 'KGB-Style Body Armor', slot: 'armor', level: 62, cost: 0, sell: 875000, atk: 8, def: 22, upkeep: 14000, buyable: false }),
  gear({ id: 'trans-kevlar', name: 'Trans-Kevlar Armed Suit', slot: 'armor', level: 70, cost: 1000000, atk: 10, def: 14, upkeep: 12500 }),
  gear({ id: 'exoskeleton', name: 'Exoskeleton', slot: 'armor', level: 200, cost: 0, sell: 5000000, atk: 20, def: 75, upkeep: 50000, buyable: false }),

  gear({ id: 'el-camino', name: 'El Camino', slot: 'vehicle', level: 1, cost: 18000, atk: 3, def: 3, upkeep: 20 }),
  gear({ id: 'bmw', name: 'BMW', slot: 'vehicle', level: 1, cost: 35000, atk: 4, def: 5, upkeep: 50 }),
  gear({ id: 'bentley', name: 'Bentley GTC', slot: 'vehicle', level: 1, cost: 50000, atk: 4, def: 6, upkeep: 100 }),
  gear({ id: 'escalade', name: 'Bulletproof Escalade', slot: 'vehicle', level: 1, cost: 90000, atk: 6, def: 7, upkeep: 200 }),
  gear({ id: 'ambulance', name: 'Ambulance', slot: 'vehicle', level: 8, cost: 0, sell: 4000, atk: 1, def: 10, upkeep: 300, buyable: false }),
  gear({ id: 'armored-truck', name: 'Armored Truck', slot: 'vehicle', level: 15, cost: 450000, atk: 11, def: 13, upkeep: 1000 }),
  gear({ id: 'yacht', name: 'Yacht', slot: 'vehicle', level: 15, cost: 5000000, atk: 0, def: 10, upkeep: 30000 }),
  gear({ id: 'ford-gt', name: 'Ford GT', slot: 'vehicle', level: 20, cost: 0, sell: 100000, atk: 16, def: 10, buyable: false }),
  gear({ id: 'swat', name: 'S.W.A.T. APC', slot: 'vehicle', level: 25, cost: 800000, atk: 16, def: 18 }),
  gear({ id: 'humvee', name: 'Humvee', slot: 'vehicle', level: 35, cost: 1750000, atk: 19, def: 17, upkeep: 10000 }),
  gear({ id: 'shelby', name: 'Ford Mustang Shelby Cobra', slot: 'vehicle', level: 66, cost: 0, sell: 200000, atk: 22, def: 10, upkeep: 7500, buyable: false }),
  gear({ id: 'hughes', name: 'Hughes 500 Helicopter', slot: 'vehicle', level: 80, cost: 5000000, atk: 20, def: 15, upkeep: 600000 }),
  gear({ id: 'rhino', name: 'Rhino Tank', slot: 'vehicle', level: 100, cost: 0, sell: 5000000, atk: 90, def: 45, upkeep: 100000, buyable: false }),
  gear({ id: 'surveillance-heli', name: 'Surveillance Helicopter', slot: 'vehicle', level: 134, cost: 0, sell: 500000, atk: 8, def: 26, upkeep: 40000, buyable: false }),
  gear({ id: 'gunboat', name: 'Cold War-Era Gunboat', slot: 'vehicle', level: 400, cost: 0, sell: 25000000, atk: 105, def: 40, upkeep: 2500000, buyable: false }),
  gear({ id: 'nyc-bus', name: 'NYC Shuttle Bus', slot: 'vehicle', level: 36, cost: 0, sell: 20000, atk: 4, def: 9, upkeep: 250, buyable: false }),
  gear({ id: 'benelli', name: 'Benelli Tornado 900', slot: 'vehicle', level: 56, cost: 0, sell: 40000, atk: 9, def: 9, buyable: false }),
  gear({ id: 'mito', name: 'Alfa Romeo MiTo', slot: 'vehicle', level: 56, cost: 0, sell: 80000, atk: 12, def: 10, buyable: false }),
  gear({ id: 'ypsilon', name: 'Lancia Ypsilon', slot: 'vehicle', level: 56, cost: 0, sell: 120000, atk: 15, def: 11, buyable: false }),
  gear({ id: 'gallardo', name: 'Lamborghini Gallardo', slot: 'vehicle', level: 56, cost: 0, sell: 400000, atk: 18, def: 12, buyable: false }),
  gear({ id: 'zonda', name: 'Pagani Zonda F', slot: 'vehicle', level: 56, cost: 0, sell: 2000000, atk: 75, def: 55, buyable: false }),

  gear({ id: 'city-map', name: 'City Map', slot: 'goods', level: 1, cost: 0, sell: 1000, atk: 0, def: 0, buyable: false }),
  gear({ id: 'moonshine', name: 'Bottle of Moonshine', slot: 'goods', level: 1, cost: 0, sell: 150, atk: 0, def: 0, buyable: false }),
  gear({ id: 'decoy-bomb', name: 'Decoy Bomb', slot: 'goods', level: 1, cost: 0, sell: 8000, atk: 0, def: 0, buyable: false }),
  gear({ id: 'police-badge', name: 'Police Badge', slot: 'goods', level: 1, cost: 0, sell: 2500, atk: 0, def: 0, buyable: false }),
  gear({ id: 'comic', name: 'Borscht-Belt Comic', slot: 'goods', level: 1, cost: 0, sell: 12000, atk: 0, def: 0, buyable: false }),
  gear({ id: 'liquor-case', name: 'Case of Top-Shelf Liquor', slot: 'goods', level: 1, cost: 0, sell: 4000, atk: 0, def: 0, buyable: false }),
  gear({ id: 'stolen-car', name: 'Stolen Car', slot: 'goods', level: 1, cost: 0, sell: 20000, atk: 0, def: 0, buyable: false }),
  gear({ id: 'car-parts', name: 'Pile of Car Parts', slot: 'goods', level: 1, cost: 0, sell: 5000, atk: 0, def: 0, buyable: false }),
  gear({ id: 'russian-connection', name: 'Russian Mob Connection', slot: 'goods', level: 1, cost: 0, sell: 80000, atk: 0, def: 0, buyable: false }),
  gear({ id: 'rolex', name: 'Counterfeit Rolex', slot: 'goods', level: 1, cost: 0, sell: 25000, atk: 0, def: 0, buyable: false }),
  gear({ id: 'poppy', name: 'Poppy Harvest', slot: 'goods', level: 1, cost: 0, sell: 60000, atk: 0, def: 0, buyable: false }),
  gear({ id: 'coast-guard', name: 'Coast Guard ID', slot: 'goods', level: 1, cost: 0, sell: 30000, atk: 0, def: 0, buyable: false }),
  gear({ id: 'apparatchik', name: 'Apparatchik', slot: 'goods', level: 1, cost: 0, sell: 15000, atk: 0, def: 0, buyable: false }),
];

export const ITEMS_BY_ID: Record<string, Item> = Object.fromEntries(ITEMS.map((entry) => [entry.id, entry]));

function plot(partial: PropertyDef): PropertyDef {
  return partial;
}

/**
 * Plots and developments use the revival price/income table.
 * Price steps up by 10% of hourly income for each unit you already own.
 * A development replaces the income of the plot it sits on.
 * Unlock levels are estimated to follow the original curve.
 */
export const PROPERTIES: PropertyDef[] = [
  plot({ id: 'vacant-lot', name: 'Vacant Lot', kind: 'plot', builtOn: null, level: 1, cost: 4500, income: 100, buyable: true }),
  plot({ id: 'empty-storefront', name: 'Empty Storefront', kind: 'plot', builtOn: null, level: 5, cost: 45000, income: 300, buyable: true }),
  plot({ id: 'plaza', name: 'Plaza', kind: 'plot', builtOn: null, level: 12, cost: 900000, income: 2000, buyable: true }),
  plot({ id: 'seaside-lot', name: 'Seaside Lot', kind: 'plot', builtOn: null, level: 20, cost: 3500000, income: 8000, buyable: true }),
  plot({ id: 'overseas-lot', name: 'Overseas Lot', kind: 'plot', builtOn: null, level: 40, cost: 50000000, income: 50000, buyable: true }),
  plot({ id: 'empty-field', name: 'Empty Field', kind: 'plot', builtOn: null, level: 50, cost: 75000000, income: 100000, buyable: true }),

  plot({ id: 'newsstand', name: 'Newsstand', kind: 'development', builtOn: null, level: 1, cost: 1500, income: 100, buyable: true }),
  plot({ id: 'townhomes', name: 'Townhomes', kind: 'development', builtOn: 'vacant-lot', level: 1, cost: 9000, income: 300, buyable: true }),
  plot({ id: 'ristorante', name: 'Ristorante', kind: 'development', builtOn: 'vacant-lot', level: 1, cost: 25000, income: 700, buyable: true }),
  plot({ id: 'condo', name: 'Condo Complex', kind: 'development', builtOn: 'empty-storefront', level: 5, cost: 160000, income: 5000, buyable: true }),
  plot({ id: 'luxury-hotel', name: 'Luxury Hotel', kind: 'development', builtOn: 'empty-storefront', level: 8, cost: 350000, income: 10000, buyable: true }),
  plot({ id: 'office', name: 'Office Building', kind: 'development', builtOn: 'vacant-lot', level: 10, cost: 1200000, income: 20000, buyable: true }),
  plot({ id: 'yacht-harbor', name: 'Yacht Harbor', kind: 'development', builtOn: 'seaside-lot', level: 22, cost: 5000000, income: 50000, buyable: true }),
  plot({ id: 'shipyard', name: 'Shipyard', kind: 'development', builtOn: 'seaside-lot', level: 22, cost: 6000000, income: 20000, buyable: true }),
  plot({ id: 'skyscraper', name: 'Skyscraper', kind: 'development', builtOn: 'plaza', level: 25, cost: 18000000, income: 170000, buyable: true }),
  plot({ id: 'seaside-resort', name: 'Seaside Resort', kind: 'development', builtOn: 'seaside-lot', level: 28, cost: 20000000, income: 200000, buyable: true }),
  plot({ id: 'resort-casino', name: 'Resort Casino', kind: 'development', builtOn: 'plaza', level: 32, cost: 45000000, income: 350000, buyable: true }),
  plot({ id: 'mall', name: 'Downtown Shopping Mall', kind: 'development', builtOn: 'plaza', level: 34, cost: 50000000, income: 500000, buyable: true }),
  plot({ id: 'landmark-casino', name: 'Landmark Casino', kind: 'development', builtOn: 'empty-field', level: 45, cost: 100000000, income: 550000, buyable: true }),
  plot({ id: 'helipad', name: 'Helipad', kind: 'development', builtOn: 'plaza', level: 60, cost: 300000000, income: 600000, buyable: true }),
  plot({ id: 'airport', name: 'Airport', kind: 'development', builtOn: 'empty-field', level: 80, cost: 900000000, income: 1000000, buyable: true }),
  plot({ id: 'embassy', name: 'Foreign Embassy', kind: 'development', builtOn: 'overseas-lot', level: 70, cost: 1500000000, income: 2000000, buyable: true }),
  plot({ id: 'casino', name: 'Casino', kind: 'development', builtOn: 'plaza', level: 30, cost: 6000000, income: 40000, buyable: true }),
  plot({ id: 'foreign-safehouse', name: 'Foreign Safehouse', kind: 'development', builtOn: null, level: 30, cost: 0, income: 12000, buyable: false }),
  plot({ id: 'catskill', name: 'Catskill Resort', kind: 'development', builtOn: null, level: 37, cost: 0, income: 90000, buyable: false }),
];

export const PROPS_BY_ID: Record<string, PropertyDef> = Object.fromEntries(PROPERTIES.map((entry) => [entry.id, entry]));

export const CLASSES: ClassDef[] = [
  {
    id: 'nightowl',
    name: 'Nightowl',
    perk: 'Heal 10% faster',
    flavor: 'The old Bulletproof. You get back up.',
    role: 'Night Doctor',
  },
  {
    id: 'soldato',
    name: 'Soldato',
    perk: 'Energy returns 10% faster',
    flavor: 'The old Insomniac. One more job tonight.',
    role: 'Street Soldier',
  },
  {
    id: 'mogul',
    name: 'Mogul',
    perk: 'Territory income +10%',
    flavor: 'The old Tycoon. Buy the block, then the view.',
    role: 'Landlord',
  },
  {
    id: 'renegade',
    name: 'Renegade',
    perk: '+4% income, regen 4% faster',
    flavor: 'A thumb on every scale.',
    role: 'Free Agent',
  },
];

export const AREAS: AreaDef[] = [
  { id: 'bronx', name: 'Da Bronx', level: 1, blurb: 'Stickups, burglaries, and the first real money.' },
  { id: 'downtown', name: 'Downtown', level: 5, blurb: 'Museums, banks, and people who can afford it.' },
  { id: 'jersey', name: 'Jersey', level: 9, blurb: 'Moonshine, fraud, and quiet roads.' },
  { id: 'outta', name: 'Outta Town', level: 20, blurb: 'Yachts, resorts, and problems with accents.' },
];

const CACHE = ['metal-chain', 'garrotte', 'taser', 'golf-club', 'special-38'];
const HEAVY = ['winchester', 'flamethrower', 'laser-rifle', 'magnum', 'tommy'];
const CARS = ['benelli', 'mito', 'ypsilon', 'gallardo', 'zonda'];

/** Mission list updated to the Aug 17, 2009 fan-blog table. Favor-point casino jobs are out of scope. */
export const MISSIONS: Mission[] = [
  { id: 'back-alley', area: 'bronx', level: 1, name: 'Back-Alley Mugging', cashMin: 850, cashMax: 1200, xp: 2, energy: 3, failEnergy: 2, mob: 1, reqs: [item('flick-knife')], success: 0.78, blurb: 'A wallet, a warning, and nobody calls it in.' },
  { id: 'petty', area: 'bronx', level: 1, name: 'Petty Theft', cashMin: 40, cashMax: 175, xp: 3, energy: 2, failEnergy: 1, mob: 1, reqs: [], success: 0.9, blurb: 'Newspapers, cigarettes, the loose change of the block.' },
  { id: 'burglary', area: 'bronx', level: 1, name: 'Residential Burglary', cashMin: 300, cashMax: 800, xp: 1, energy: 1, failEnergy: 1, mob: 1, reqs: [], success: 0.86, loot: [{ itemId: 'golf-club', qty: 1 }], blurb: 'Someone left a club by the door. Rude not to take it.' },
  { id: 'newsstand', area: 'bronx', level: 1, name: 'Inherit a Newsstand', cashMin: 500, cashMax: 2000, xp: 18, energy: 5, failEnergy: 3, mob: 1, reqs: [], success: 0.72, once: true, crew: 1, loot: [{ propertyId: 'newsstand', qty: 1 }], blurb: 'One time. A relative left you a corner and a problem.' },
  { id: 'gta', area: 'bronx', level: 2, name: 'Grand Theft Auto', cashMin: 1000, cashMax: 2000, xp: 7, energy: 6, failEnergy: 4, mob: 2, reqs: [item('crowbar')], success: 0.7, crew: 1, blurb: 'Pop the lock, drive two blocks, ditch the plates.' },
  { id: 'convenience', area: 'bronx', level: 3, name: 'Convenience Store Robbery', cashMin: 900, cashMax: 6000, xp: 8, energy: 7, failEnergy: 5, mob: 1, reqs: [item('beretta'), item('shotgun-12')], success: 0.66, blurb: 'The register, the safe, and the clerk who knows your cousin.' },
  { id: 'protection', area: 'bronx', level: 4, name: 'Collect Protection Money', cashMin: 3000, cashMax: 5750, xp: 16, energy: 12, failEnergy: 8, mob: 1, reqs: [item('louisville'), item('el-camino')], success: 0.62, crew: 1, blurb: 'Smile, swing the bat, remind them what the week costs.' },
  { id: 'old-navy', area: 'bronx', level: 11, name: 'Rob an Old Navy Store', cashMin: 500, cashMax: 2500, xp: 15, energy: 7, failEnergy: 5, mob: 2, reqs: [item('vest')], success: 0.7, once: true, blurb: 'One time. Khakis were not the point. The back room was.' },
  { id: 'army-navy', area: 'bronx', level: 11, name: 'Rob an Army/Navy Store', cashMin: 500, cashMax: 2500, xp: 15, energy: 7, failEnergy: 5, mob: 2, reqs: [item('vest')], success: 0.7, once: true, blurb: 'One time. Surplus coats, surplus cash, surplus trouble.' },
  { id: 'memorabilia', area: 'bronx', level: 17, name: 'Sell Counterfeit Sports Memorabilia', cashMin: 400000, cashMax: 900000, xp: 15, energy: 7, failEnergy: 5, mob: 3, reqs: [item('louisville', 40), item('golf-club', 2)], success: 0.55, blurb: 'Signed bats. The signatures are confident. The buyers are not careful.' },
  { id: 'liquors', area: 'bronx', level: 36, name: 'Hijack a Shipment of Fine Liquors', cashMin: 0, cashMax: 0, xp: 48, energy: 32, failEnergy: 20, mob: 8, reqs: [], success: 0.5, loot: [{ itemId: 'liquor-case', qty: 5, chance: 0.65 }], blurb: 'The truck thinks it is going to a wedding.' },
  { id: 'mob-war', area: 'bronx', level: 44, name: 'Mob War!', cashMin: 800000, cashMax: 3600000, xp: 95, energy: 56, failEnergy: 36, mob: 200, reqs: [item('humvee', 10), item('body-armor', 10), item('uzi', 10)], success: 0.42, blurb: 'Bring the street. All of it.' },
  { id: 'armory', area: 'bronx', level: 100, name: 'Raid National Guard Armory', cashMin: 0, cashMax: 0, xp: 275, energy: 150, failEnergy: 90, mob: 190, reqs: [item('humvee', 10), item('rpg', 20)], success: 0.4, loot: [{ itemId: 'rhino', qty: 1 }], blurb: 'They have a tank. You would like a tank.' },

  { id: 'cache', area: 'downtown', level: 5, name: 'Loot a Weapons Cache', cashMin: 2250, cashMax: 3000, xp: 8, energy: 8, failEnergy: 5, mob: 3, reqs: [], success: 0.75, crew: 1, lootPool: CACHE, blurb: 'A basement full of things that used to be legal.' },
  { id: 'museum', area: 'downtown', level: 7, name: 'Art Museum Heist', cashMin: 5000, cashMax: 14000, xp: 18, energy: 14, failEnergy: 9, mob: 2, reqs: [item('crowbar', 2), item('escalade')], success: 0.64, blurb: 'The frame is worth less than the silence around it.' },
  { id: 'hospital-job', area: 'downtown', level: 8, name: 'Infiltrate Hospital', cashMin: 0, cashMax: 0, xp: 3, energy: 1, failEnergy: 1, mob: 2, reqs: [], success: 0.8, loot: [{ itemId: 'ambulance', qty: 1 }], blurb: 'Borrow an ambulance. The doctors can bill you later.' },
  { id: 'custom-shop', area: 'downtown', level: 12, name: 'Visit a Custom Weapons Shop', cashMin: 0, cashMax: 0, xp: 30, energy: 12, failEnergy: 8, mob: 3, reqs: [item('shotgun-12', 10), item('metal-chain', 3), item('ak47')], success: 0.6, once: true, loot: [{ itemId: 'shotgun-8', qty: 1 }], blurb: 'One time. The man in the back builds things that cough.' },
  { id: 'bank-rob', area: 'downtown', level: 15, name: 'Bank Robbery', cashMin: 100000, cashMax: 350000, xp: 29, energy: 23, failEnergy: 15, mob: 12, reqs: [item('armored-truck', 3), item('ak47', 8), item('shotgun-12', 10)], success: 0.58, crew: 1, blurb: 'Three trucks, a lot of shotguns, and a clock.' },
  { id: 'identity', area: 'downtown', level: 22, name: 'Identity Theft', cashMin: 175000, cashMax: 400000, xp: 60, energy: 52, failEnergy: 34, mob: 3, reqs: [], success: 0.6, blurb: 'Paper cuts deeper than a knife if you file it right.' },
  { id: 'police', area: 'downtown', level: 25, name: 'Infiltrate Police Department', cashMin: 0, cashMax: 0, xp: 5, energy: 2, failEnergy: 1, mob: 4, reqs: [], success: 0.72, loot: [{ itemId: 'police-badge', qty: 1 }], blurb: 'A badge opens doors that money only knocks on.' },
  { id: 'distract', area: 'downtown', level: 30, name: 'Distract City Police', cashMin: 0, cashMax: 0, xp: 4, energy: 15, failEnergy: 10, mob: 20, reqs: [], success: 0.7, loot: [{ itemId: 'decoy-bomb', qty: 1 }], blurb: 'Make a noise on the wrong block.' },
  { id: 'gold', area: 'downtown', level: 30, name: 'Federal Gold Reserve Heist', cashMin: 2000000, cashMax: 3000000, xp: 42, energy: 28, failEnergy: 18, mob: 20, reqs: [prop('foreign-safehouse'), item('decoy-bomb'), item('swat', 5)], success: 0.5, blurb: 'The bars are heavy. That is the point.' },
  { id: 'escort', area: 'downtown', level: 33, name: 'Open High-Class Escort Agency', cashMin: 600000, cashMax: 4500000, xp: 54, energy: 42, failEnergy: 28, mob: 40, reqs: [item('bmw', 40), item('beretta', 40), prop('seaside-resort')], success: 0.48, blurb: 'Discretion, German cars, and a view of the water.' },
  { id: 'sanitation', area: 'downtown', level: 34, name: 'Negotiate City Sanitation Contract', cashMin: 300000, cashMax: 800000, xp: 45, energy: 38, failEnergy: 24, mob: 5, reqs: [item('city-map'), item('louisville', 7)], success: 0.55, blurb: 'The city pays someone to haul the mess. Be that someone.' },
  { id: 'bus', area: 'downtown', level: 36, name: 'Muscle an NYC Bus Company', cashMin: 0, cashMax: 0, xp: 56, energy: 37, failEnergy: 24, mob: 8, reqs: [], success: 0.55, loot: [{ itemId: 'nyc-bus', qty: 2 }], blurb: 'Routes change when you ask nicely with eight friends.' },
  { id: 'mayor', area: 'downtown', level: 150, name: "Elect Capo to Mayor's Office", cashMin: 0, cashMax: 5000000, xp: 350, energy: 170, failEnergy: 110, mob: 230, reqs: [item('escalade', 5), prop('mall', 8), prop('skyscraper', 100)], success: 0.35, blurb: 'Democracy, if you own the skyline.' },

  { id: 'plan-smuggle', area: 'jersey', level: 9, name: 'Plan Smuggling Operation', cashMin: 500, cashMax: 1000, xp: 7, energy: 5, failEnergy: 3, mob: 1, reqs: [], success: 0.8, crew: 1, loot: [{ itemId: 'city-map', qty: 1 }], blurb: 'Draw the route. Mark the exits. Hire the quiet ones.' },
  { id: 'smuggle', area: 'jersey', level: 10, name: 'Smuggle Stolen Goods', cashMin: 6000, cashMax: 12000, xp: 17, energy: 13, failEnergy: 8, mob: 12, reqs: [item('city-map'), item('rabbit-foot')], success: 0.66, blurb: 'Luck in the glovebox, a map on the dash.' },
  { id: 'distill', area: 'jersey', level: 12, name: 'Distill Moonshine', cashMin: 0, cashMax: 0, xp: 14, energy: 11, failEnergy: 7, mob: 4, reqs: [], success: 0.74, loot: [{ itemId: 'moonshine', qty: 8 }], blurb: 'Eight bottles. Do not drink the inventory.' },
  { id: 'bootleg', area: 'jersey', level: 12, name: 'Moonshine Bootlegging', cashMin: 40000, cashMax: 68000, xp: 20, energy: 16, failEnergy: 10, mob: 4, reqs: [item('bentley', 2), item('moonshine', 20)], success: 0.6, blurb: 'Nice cars, ugly jars, excellent margins.' },
  { id: 'fraud', area: 'jersey', level: 16, name: 'Credit Card Fraud', cashMin: 45000, cashMax: 150000, xp: 42, energy: 35, failEnergy: 22, mob: 2, reqs: [], success: 0.62, blurb: 'Plastic lies better than people do.' },
  { id: 'ransom', area: 'jersey', level: 28, name: 'Kidnapping & Ransom', cashMin: 350000, cashMax: 740000, xp: 68, energy: 50, failEnergy: 32, mob: 4, reqs: [item('uzi', 4), item('trenchcoat', 4)], success: 0.55, blurb: 'A weekend in the country. They pay for the ride home.' },
  { id: 'bribe', area: 'jersey', level: 36, name: 'Bribe an Entertainer', cashMin: 0, cashMax: 0, xp: 40, energy: 27, failEnergy: 18, mob: 8, reqs: [], success: 0.6, loot: [{ itemId: 'comic', qty: 1 }], blurb: 'He tells jokes. You tell him which ones.' },
  { id: 'carjack', area: 'jersey', level: 54, name: 'Carjacking', cashMin: 0, cashMax: 0, xp: 175, energy: 86, failEnergy: 56, mob: 9, reqs: [item('winchester')], success: 0.5, loot: [{ itemId: 'stolen-car', qty: 1 }], blurb: 'One rifle, one driveway, one car that is not yours yet.' },
  { id: 'chop', area: 'jersey', level: 55, name: 'Run a Chop Shop', cashMin: 0, cashMax: 0, xp: 100, energy: 52, failEnergy: 34, mob: 9, reqs: [item('stolen-car')], success: 0.55, loot: [{ itemId: 'car-parts', qty: 1, chance: 0.7 }], blurb: 'The car goes in. The car does not come out.' },
  { id: 'pimp', area: 'jersey', level: 56, name: 'Pimp My Ride', cashMin: 0, cashMax: 0, xp: 150, energy: 64, failEnergy: 40, mob: 9, reqs: [item('car-parts', 10)], success: 0.45, lootPool: CARS, blurb: 'Ten piles of parts. One very loud result.' },
  { id: 'prison', area: 'jersey', level: 58, name: 'Engineer a Prison Breakout', cashMin: 0, cashMax: 7500000, xp: 110, energy: 70, failEnergy: 46, mob: 70, reqs: [item('rpg', 20), item('ballistic', 20)], success: 0.4, blurb: 'Walls are a suggestion with the right launchers.' },
  { id: 'witness', area: 'jersey', level: 62, name: 'Eliminate an Unfriendly Witness', cashMin: 1000000, cashMax: 2000000, xp: 66, energy: 44, failEnergy: 28, mob: 7, reqs: [item('russian-connection', 3)], success: 0.5, loot: [{ itemId: 'kgb-armor', qty: 1 }], blurb: 'Three introductions and a man who will not testify.' },
  { id: 'infiltrate-mob', area: 'jersey', level: 66, name: 'Infiltrate a Rival Mob', cashMin: 0, cashMax: 0, xp: 65, energy: 20, failEnergy: 12, mob: 6, reqs: [item('guided-missile', 5), item('ford-gt')], success: 0.48, consumeCrew: 5, loot: [{ itemId: 'shelby', qty: 1 }], blurb: 'Five soldiers go in and do not clock out. You keep the car.' },
  { id: 'import-rolex', area: 'jersey', level: 72, name: 'Import Counterfeit Rolexes', cashMin: 0, cashMax: 0, xp: 36, energy: 20, failEnergy: 12, mob: 120, reqs: [item('yacht', 8), prop('yacht-harbor', 8)], success: 0.5, loot: [{ itemId: 'rolex', qty: 8 }], blurb: 'Eight yachts, eight harbors, eight very shiny lies.' },
  { id: 'sell-rolex', area: 'jersey', level: 72, name: 'Sell Counterfeit Rolexes', cashMin: 5000000, cashMax: 20000000, xp: 180, energy: 134, failEnergy: 80, mob: 120, reqs: [item('minigun', 10), prop('mall'), item('rolex', 50)], success: 0.42, blurb: 'Retail, with a minigun in the stockroom.' },

  { id: 'maritime', area: 'outta', level: 20, name: 'Maritime Trafficking', cashMin: 300000, cashMax: 800000, xp: 35, energy: 29, failEnergy: 18, mob: 20, reqs: [item('yacht'), prop('shipyard')], success: 0.58, crew: 1, blurb: 'The tide does the driving. You do the invoice.' },
  { id: 'cousin', area: 'outta', level: 24, name: 'Set up your Cousin as a Street Racer', cashMin: 50000, cashMax: 80000, xp: 175, energy: 5, failEnergy: 3, mob: 0, reqs: [], success: 0.85, once: true, loot: [{ itemId: 'ford-gt', qty: 1 }], blurb: 'One time. He wins a car. You keep the keys.' },
  { id: 'procure', area: 'outta', level: 27, name: 'Unregistered Weapons Procurement', cashMin: 50000, cashMax: 200000, xp: 35, energy: 26, failEnergy: 16, mob: 45, reqs: [item('taser', 2), item('garrotte', 3), item('trenchcoat', 50)], success: 0.5, lootPool: HEAVY, blurb: 'No receipts. Fifty coats. A crate with your name almost on it.' },
  { id: 'safehouse', area: 'outta', level: 30, name: 'Locate Foreign Safehouse', cashMin: 0, cashMax: 0, xp: 4, energy: 10, failEnergy: 6, mob: 20, reqs: [], success: 0.7, loot: [{ propertyId: 'foreign-safehouse', qty: 1 }], blurb: 'A door in another country that still answers to you.' },
  { id: 'catskill-job', area: 'outta', level: 37, name: 'Take Over a Catskill Resort', cashMin: 10000000, cashMax: 12000000, xp: 76, energy: 47, failEnergy: 30, mob: 8, reqs: [item('comic', 2), item('liquor-case', 10), item('nyc-bus', 4)], success: 0.45, loot: [{ propertyId: 'catskill', qty: 1 }], blurb: 'Comics, liquor, buses. The mountains do the rest.' },
  { id: 'gamble', area: 'outta', level: 40, name: 'High Stakes Gambling', cashMin: 0, cashMax: 2000000, xp: 24, energy: 15, failEnergy: 10, mob: 44, reqs: [prop('casino')], success: 0.5, blurb: 'Your table. Their money. Sometimes the other way around.' },
  { id: 'russians', area: 'outta', level: 46, name: 'Smuggle in Russian Hit Men', cashMin: 650000, cashMax: 1200000, xp: 60, energy: 46, failEnergy: 30, mob: 5, reqs: [item('yacht')], success: 0.55, loot: [{ itemId: 'russian-connection', qty: 1, chance: 0.55 }], blurb: 'They travel light and invoice heavy.' },
  { id: 'realty', area: 'outta', level: 50, name: 'Realty Speculation', cashMin: 4000000, cashMax: 9000000, xp: 140, energy: 90, failEnergy: 58, mob: 65, reqs: [prop('plaza', 10), prop('seaside-lot', 10)], success: 0.48, blurb: 'Buy the rumor. Sell the zip code.' },
  { id: 'colombian', area: 'outta', level: 110, name: 'Establish a Colombian Connection', cashMin: 3000000, cashMax: 4800000, xp: 140, energy: 93, failEnergy: 60, mob: 9, reqs: [], success: 0.5, loot: [{ itemId: 'poppy', qty: 1, chance: 0.6 }], blurb: 'A long flight and a short handshake.' },
  { id: 'coast', area: 'outta', level: 122, name: 'Infiltrate Coast Guard', cashMin: 500000, cashMax: 700000, xp: 150, energy: 82, failEnergy: 52, mob: 10, reqs: [], success: 0.48, loot: [{ itemId: 'coast-guard', qty: 1, chance: 0.55 }], blurb: 'The water has a uniform. Borrow it.' },
  { id: 'opium', area: 'outta', level: 134, name: 'Opium Trade', cashMin: 3600000, cashMax: 6000000, xp: 180, energy: 120, failEnergy: 78, mob: 13, reqs: [item('poppy', 3), item('coast-guard', 5)], success: 0.42, loot: [{ itemId: 'surveillance-heli', qty: 1 }], blurb: 'Three harvests, five IDs, one eye in the sky.' },
  { id: 'party', area: 'outta', level: 175, name: 'Infiltrate Party Machinery', cashMin: 0, cashMax: 0, xp: 37, energy: 25, failEnergy: 16, mob: 17, reqs: [prop('embassy')], success: 0.5, loot: [{ itemId: 'apparatchik', qty: 1, qtyMax: 5 }], blurb: 'The embassy throws a party. You leave with the guest list.' },
  { id: 'soviet', area: 'outta', level: 175, name: 'Take Over a Former Soviet Republic', cashMin: 10000000, cashMax: 12000000, xp: 225, energy: 120, failEnergy: 78, mob: 17, reqs: [item('apparatchik', 125)], success: 0.4, crew: 1, blurb: 'One hundred twenty-five bureaucrats and a flag that needs a new owner.' },
  { id: 'lockheed', area: 'outta', level: 200, name: 'Raid Lockheed Research Lab', cashMin: 2500000, cashMax: 8000000, xp: 460, energy: 190, failEnergy: 120, mob: 280, reqs: [item('hughes', 20), prop('helipad', 2), item('trans-kevlar')], success: 0.35, loot: [{ itemId: 'exoskeleton', qty: 1 }], blurb: 'They built a suit. It looks better on you.' },
  { id: 'revolution', area: 'outta', level: 400, name: 'Revolution in Central America', cashMin: 3000000, cashMax: 85000000, xp: 700, energy: 230, failEnergy: 150, mob: 375, reqs: [item('hughes', 75), prop('airport', 3), item('sarin', 200)], success: 0.3, loot: [{ itemId: 'gunboat', qty: 1 }], blurb: 'The last job is a country.' },
];

export const MISSIONS_BY_ID: Record<string, Mission> = Object.fromEntries(MISSIONS.map((mission) => [mission.id, mission]));

export function classById(id: string | null): ClassDef | undefined {
  return CLASSES.find((entry) => entry.id === id);
}

export function reqName(req: Req): string {
  if (req.kind === 'item') return ITEMS_BY_ID[req.id]?.name ?? req.id;
  return PROPS_BY_ID[req.id]?.name ?? req.id;
}
