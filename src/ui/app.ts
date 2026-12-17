import {
  applyTime,
  buyItem,
  buyProperty,
  deposit,
  doMission,
  fight,
  heal,
  placeBounty,
  recruit,
  refreshRivals,
  sellItem,
  setPace,
  spendSkill,
  startCareer,
  withdraw,
} from '../game/actions';
import { clearSave, loadGame, saveGame } from '../game/save';
import type { ActionResult, ClassId, SkillStat } from '../game/types';
import { freshUi, hudStructureKey, renderHud, renderModal, renderNav, renderScreen, syncHud, type UiState } from './render';

const CLASSES: ClassId[] = ['nightowl', 'soldato', 'mogul', 'renegade'];
const SKILLS: SkillStat[] = ['attack', 'defense', 'maxHealth', 'maxEnergy', 'maxStamina'];

export function mount(root: HTMLElement): void {
  const storage = localStorage;
  let state = loadGame(storage, Date.now());
  const ui: UiState = freshUi();
  if (state.created) {
    const tick = applyTime(state, Date.now());
    if (tick.cash > 0 || tick.repossessed.length) {
      const bits: string[] = [];
      if (tick.cash > 0) bits.push(`While you were out, turf paid $${tick.cash.toLocaleString('en-US')}.`);
      if (tick.repossessed.length) bits.push(`The Godfather repossessed ${tick.repossessed.join(', ')}.`);
      ui.banner = { tone: tick.repossessed.length ? 'warn' : 'good', text: bits.join(' ') };
    }
    saveGame(state, storage);
  }

  root.innerHTML = `<header id="hud"></header><main id="screen"></main><nav id="nav"></nav><div id="modal"></div>`;
  const hud = root.querySelector('#hud') as HTMLElement;
  const screen = root.querySelector('#screen') as HTMLElement;
  const nav = root.querySelector('#nav') as HTMLElement;
  const modal = root.querySelector('#modal') as HTMLElement;
  let hudKey = '';

  function paintHud(force = false): void {
    if (!state.created) {
      hud.innerHTML = '';
      hudKey = '';
      return;
    }
    const key = hudStructureKey(state);
    if (force || key !== hudKey || !hud.querySelector('[data-live="cash"]')) {
      hud.innerHTML = renderHud(state);
      hudKey = key;
    } else {
      syncHud(hud, state);
    }
  }

  function paint(scroll: 'keep' | 'top'): void {
    const top = screen.scrollTop;
    root.classList.toggle('started', state.created);
    screen.innerHTML = renderScreen(state, ui);
    nav.innerHTML = state.created ? renderNav(state, ui) : '';
    modal.innerHTML = renderModal(state, ui);
    paintHud(true);
    screen.scrollTop = scroll === 'keep' ? top : 0;
  }

  function commit(result: ActionResult | undefined, scroll: 'keep' | 'top'): void {
    if (result) {
      const bad = !result.ok || result.success === false || result.fight?.win === false;
      ui.banner = { tone: !result.ok ? 'warn' : bad ? 'bad' : 'good', text: result.message };
    }
    saveGame(state, storage);
    paint(scroll);
  }

  root.addEventListener('input', (event) => {
    const target = event.target;
    if (target instanceof HTMLInputElement && target.id === 'bank-amt') ui.draft = target.value;
  });

  root.addEventListener('click', (event) => {
    const target = (event.target as HTMLElement | null)?.closest<HTMLElement>('[data-act]');
    if (!target || target.hasAttribute('disabled')) return;
    const act = target.dataset.act ?? '';
    const id = target.dataset.id ?? '';
    const qty = Number(target.dataset.qty ?? '1');
    if (act === 'sheet') return;
    if (act === 'close') {
      ui.modal = null;
      paint('keep');
      return;
    }
    if (act === 'settings') {
      ui.modal = 'settings';
      paint('keep');
      return;
    }
    if (act === 'reset-ask') {
      ui.modal = 'reset';
      paint('keep');
      return;
    }
    if (act === 'reset-yes') {
      clearSave(storage);
      state = loadGame(storage, Date.now());
      ui.modal = null;
      ui.banner = null;
      ui.tab = 'missions';
      ui.draft = '';
      ui.banner = { tone: 'warn', text: 'The books are ash. Start again.' };
      paint('top');
      return;
    }
    if (act === 'pace') {
      setPace(state, id === 'classic' ? 'classic' : 'fast');
      commit({ ok: true, message: id === 'classic' ? 'Classic 2008 timers. The city takes its time.' : 'Fast solo timers. The city keeps moving.' }, 'keep');
      ui.modal = 'settings';
      modal.innerHTML = renderModal(state, ui);
      return;
    }
    if (act === 'start') {
      if (!CLASSES.includes(id as ClassId)) return;
      const input = document.getElementById('boss-name');
      const name = input instanceof HTMLInputElement ? input.value : 'Dannie';
      commit(startCareer(state, id as ClassId, name, Math.random, Date.now()), 'top');
      return;
    }
    if (act === 'tab') {
      if (id === 'missions' || id === 'fight' || id === 'equipment' || id === 'territory' || id === 'mob') {
        ui.tab = id;
        ui.banner = null;
        paint('top');
      }
      return;
    }
    if (act === 'hospital') {
      ui.tab = 'mob';
      ui.mob = 'hospital';
      ui.banner = null;
      paint('top');
      return;
    }
    if (act === 'area') {
      if (id === 'bronx' || id === 'downtown' || id === 'jersey' || id === 'outta') ui.area = id;
      paint('keep');
      return;
    }
    if (act === 'sub') {
      if (ui.tab === 'fight') ui.fight = id === 'hitlist' ? 'hitlist' : 'fight';
      if (ui.tab === 'equipment' && (id === 'weapon' || id === 'armor' || id === 'vehicle')) ui.gear = id;
      if (ui.tab === 'mob' && (id === 'crew' || id === 'skills' || id === 'bank' || id === 'hospital')) ui.mob = id;
      paint('keep');
      return;
    }

    let result: ActionResult | undefined;
    if (act === 'mission') result = doMission(state, id, Math.random);
    else if (act === 'buy') result = buyItem(state, id, qty);
    else if (act === 'sell') result = sellItem(state, id, qty);
    else if (act === 'property') result = buyProperty(state, id, Math.random);
    else if (act === 'recruit') result = recruit(state, Math.random);
    else if (act === 'skill' && SKILLS.includes(id as SkillStat)) result = spendSkill(state, id as SkillStat);
    else if (act === 'fight') result = fight(state, id, Math.random, target.dataset.via === '1' || ui.fight === 'hitlist');
    else if (act === 'bounty') result = placeBounty(state, id);
    else if (act === 'refresh') result = refreshRivals(state, Math.random);
    else if (act === 'heal') result = heal(state, Math.random);
    else if (act === 'deposit' || act === 'deposit-frac') {
      const amount = act === 'deposit-frac' ? Math.floor(state.cash * Number(id || '1')) : readBank();
      result = deposit(state, amount);
      if (result.ok) ui.draft = '';
    } else if (act === 'withdraw') result = withdraw(state, readBank());
    else if (act === 'withdraw-all') result = withdraw(state, state.bank);
    if (result) commit(result, 'keep');
  });

  function readBank(): number {
    const input = document.getElementById('bank-amt');
    const raw = input instanceof HTMLInputElement ? input.value : ui.draft;
    return Math.floor(Number(raw));
  }

  paint('top');

  window.setInterval(() => {
    if (!state.created) return;
    const tick = applyTime(state, Date.now());
    const changed = tick.energy + tick.stamina + tick.health + tick.cycles > 0;
    if (changed) {
      if (tick.cycles && (tick.cash > 0 || tick.repossessed.length)) {
        const bits: string[] = [];
        if (tick.cash > 0) bits.push(`Turf paid $${tick.cash.toLocaleString('en-US')}.`);
        if (tick.repossessed.length) bits.push(`Repossessed ${tick.repossessed.join(', ')}.`);
        ui.banner = { tone: tick.repossessed.length ? 'warn' : 'good', text: bits.join(' ') };
      }
      saveGame(state, storage);
      const typing = document.activeElement instanceof HTMLInputElement && document.activeElement.id === 'bank-amt';
      if (!typing) paint('keep');
      else paintHud();
    } else {
      paintHud();
    }
  }, 100);
}
