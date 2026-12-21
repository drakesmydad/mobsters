# Mobsters — design

Solo portrait web port of the 2008–2009 Playdom game. One screen, five tabs, a sticky status bar. Save key: `mobsters.v1`.

## Core loop

Spend energy on missions for cash, XP, loot, and the occasional new soldier. Spend stamina to fight rivals for cash and XP. Buy weapons, armor, and vehicles; the fighting mob auto-equips the strongest piece of each, one per fighter, up to `min(crew, 5 × level)`. Buy plots, then build on them. Every three minutes (fast pace) turf income hits your pocket and upkeep comes out. If upkeep wins, the Godfather repossesses the hungriest gear. Level up, spend 6 skill points, repeat. Under 20 HP you cannot fight until the hospital bills the bank.

## Controls

Thumb targets are full-width buttons, at least 44px. Bottom nav: Missions, Fight, Equipment, Territory, Mob & HQ. Fight splits into Fight and Hit List. Equipment splits into Weapons, Armor, Vehicles. Mob & HQ splits into Crew, Skills, Bank, Hospital. A gear button opens pace and a new-family wipe. Timers on the status bar count down live.

## Progression

Start with $2,000, 100 HP, 5 energy, 3 stamina, attack 1, defense 1, and 6 skill points. XP to the next level is `round(12 × level^1.7)`. Fast Solo pays 10× XP from missions and fight wins, including hit-list fights. Classic 2008 keeps the original XP. A single payout can cross several levels: leftover XP carries, every level grants 6 skill points, and the last level-up refills health, energy, and stamina. One point buys +1 attack, defense, max health, max energy, or max stamina.

Classes, from the 2008–09 writeups: Nightowl heals 10% faster, Soldato regains energy 10% faster, Mogul earns 10% more turf income, Renegade gets +4% income and 4% faster regen.

Fast Solo (default): +1 energy / 1s, +1 stamina / 25s, +1 health / 15s, turf every 3:00. Soldato multiplies the energy interval by 0.9 (0.9s). Nightowl multiplies healing by 0.9. Renegade multiplies regen by 0.96 (energy every 0.96s). Classic 2008 keeps the original slow clock (energy about every 4:10) and is not rescaled when Fast Solo energy changes. Returning to the game catches up at most 12 hours. The save key stays `mobsters.v1`.

## Solo crew

MySpace friends are gone. You start with yourself, Knuckles, and Slim. Recruit more for cash; the price starts near $500 and rises 5% per soldier, and the level required climbs so respect still matters. Jobs and turf also hand you people: some missions say `+1 crew`, and every 5 properties send a turf soldier. Missions use total crew. Fights use only the first `min(crew, 5 × level)`.

## Scope cut

Not in this version: the Godfather, favor points, slots, henchmen, limited-edition and mastery-only exotics, achievements, and the favor-point casino job. Mastery is a light bronze/silver/gold/platinum track (cash, then skill points). Mission and shop numbers follow the 2009 equipment list and the Aug 17, 2009 mission table; property prices follow the revival plot table, with a separate Casino so High Stakes Gambling can be reached. Unlock levels above the early game are estimated. Fight math is the estimated curve: win chance `attack / (attack + their defense)` clamped to 5–95%, damage about 10–25% of the winner's max health, softened by your defense. "Fresh recruits" count as crew. The one job that consumes soldiers ties up everyone but you.
