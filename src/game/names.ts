import type { CrewMember, CrewSource, Rng } from './types';

const FIRST = ['Vito', 'Carmine', 'Sal', 'Nicky', 'Paulie', 'Rocco', 'Enzo', 'Gio', 'Louie', 'Frankie', 'Tony', 'Marco', 'Dino', 'Bruno', 'Carlo', 'Rico', 'Angelo', 'Mikey', 'Joey', 'Gino'];
const NICK = ['Knuckles', 'The Chin', 'Ice Pick', 'Two-Times', 'Lucky', 'The Mouth', 'Fingers', 'No-Nose', 'The Barber', 'Sleeps', 'The Bull', 'Short Fuse', 'Dead-Eye', 'The Priest', 'Smokes', 'The Whale', 'Tiny', 'The Blade', 'Lefty', 'Cold Cuts', 'Soft Shoes', 'Midnight', 'The Oven', 'Matches'];
const LAST = ['Moretti', 'Rossi', 'Bianchi', 'Conti', 'Ferrara', 'Greco', 'Lombardi', 'Marino', 'Romano', 'Esposito', 'Colombo', 'Ricci', 'Santoro', 'Vitale', 'Rizzo', 'Gallo', 'Serra', 'Costa', 'Falcone', 'Bianco'];

export const ROLES: { role: string; atk: number; def: number }[] = [
  { role: 'Enforcer', atk: 2, def: 0 },
  { role: 'Trigger', atk: 3, def: 0 },
  { role: 'Lookout', atk: 0, def: 1 },
  { role: 'Wheelman', atk: 1, def: 1 },
  { role: 'Bagman', atk: 0, def: 1 },
  { role: 'Safecracker', atk: 1, def: 0 },
  { role: 'Capo', atk: 2, def: 2 },
  { role: 'Medic', atk: 0, def: 2 },
  { role: 'Consigliere', atk: 1, def: 2 },
  { role: 'Earner', atk: 0, def: 0 },
];

let seq = 0;

export function uid(prefix: string): string {
  seq += 1;
  return `${prefix}-${seq.toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

export function cleanName(raw: string): string {
  const name = raw.replace(/[^a-zA-Z0-9 '\-]/g, '').trim().slice(0, 18);
  return name || 'Dannie';
}

function pick<T>(list: T[], rng: Rng): T {
  const index = Math.min(list.length - 1, Math.floor(rng() * list.length));
  return list[index];
}

export function rivalName(rng: Rng): string {
  return `${pick(FIRST, rng)} "${pick(NICK, rng)}" ${pick(LAST, rng)}`;
}

export function makeCrew(source: CrewSource, rng: Rng): CrewMember {
  const role = pick(ROLES, rng);
  return {
    id: uid('crew'),
    name: pick(LAST, rng),
    nickname: pick(NICK, rng),
    role: role.role,
    source,
    atk: role.atk,
    def: role.def,
  };
}
