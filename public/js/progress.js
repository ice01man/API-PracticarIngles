// progress.js
// "Mi seguimiento": qué verbos sabe, cuáles está practicando y cuáles tiene que repasar.

import { $, $$, esc, render, isKids } from './ui.js';
import { runQuiz } from './quiz.js';
import { speak } from './sound.js';
import { store } from './store.js';
import { loadVerbs, loadRegular, levelPool, verbQuestion, spellQuestion, soundQuestion, weakFirst, SOUNDS } from './verbs.js';

const TABS = [
  { id: 'verbs', label: 'Irregulares' },
  { id: 'regular', label: 'Regulares: escribir' },
  { id: 'sounds', label: 'Regulares: sonido' },
];
const STATES = [
  { id: 'review', emoji: '🔁', label: 'Para repasar', empty: 'No hay ninguno para repasar. 👏' },
  { id: 'learning', emoji: '🟡', label: 'Practicando', empty: 'Todavía no hay verbos en práctica.' },
  { id: 'done', emoji: '✅', label: 'Dominados', empty: 'Todavía no hay. Hay que acertarlos 4 veces seguidas.' },
  { id: 'new', emoji: '⚪', label: 'Sin practicar', empty: '¡Ya practicaste todos!' },
];
const BACK = '#/verbs/progress';

let tab = 'verbs';
let state = null; // null = el primero que tenga verbos

function when(day) {
  if (!day) return '';
  const days = Math.round((Date.parse(new Date().toISOString().slice(0, 10)) - Date.parse(day)) / 86400000);
  return days <= 0 ? 'hoy' : days === 1 ? 'ayer' : `hace ${days} días`;
}

export async function progressView() {
  const irregular = await loadVerbs();
  const list = tab === 'verbs' ? levelPool(irregular) : await loadRegular();
  const groups = Object.fromEntries(STATES.map((s) => [s.id, list.filter((v) => store.status(tab, v.base) === s.id)]));
  const current = state || STATES.find((s) => groups[s.id].length).id;
  const info = STATES.find((s) => s.id === current);
  const shown = groups[current];
  const data = store.current[tab] || {};
  const past = (v) => (Array.isArray(v.past) ? v.past.join(' / ') : v.past);
  const third = (v) => {
    if (tab === 'sounds') return SOUNDS.find((s) => s.id === v.sound).label;
    return tab === 'verbs' && !isKids() ? v.participle.join(' / ') : '';
  };

  render(`
    <section>
      <a href="#/verbs" class="link-back">← Verbos</a>
      <h1 class="page-title">📊 Mi seguimiento</h1>
      <div class="tabs">${TABS.map((t) => `<button class="tab ${t.id === tab ? 'on' : ''}" data-tab="${t.id}" aria-pressed="${t.id === tab}">${t.label}</button>`).join('')}</div>

      <div class="card">
        <p class="track-total"><b>${groups.done.length}</b> de ${list.length} dominados</p>
        <div class="track-bar" aria-hidden="true">${['done', 'learning', 'review'].map((s) => `<span class="track-${s}" style="width:${(groups[s].length / list.length) * 100}%"></span>`).join('')}</div>
        <div class="track-states">
          ${STATES.map((s) => `<button class="group ${s.id === current ? 'active' : ''}" data-state="${s.id}" aria-pressed="${s.id === current}"><b>${s.emoji} ${groups[s.id].length}</b><span>${s.label}</span></button>`).join('')}
        </div>
      </div>

      <h2 class="section-title">${info.emoji} ${info.label}</h2>
      ${shown.length ? `
        <p><button class="btn btn-primary" id="practice">Practicar ${shown.length > 10 ? '10 de estos' : shown.length === 1 ? 'este' : `estos ${shown.length}`}</button></p>
        <div class="track-list">
          ${shown.map((v) => {
            const d = data[v.base];
            return `<button class="track-row" data-say="${esc([v.base, [v.past].flat()[0]].join(', '))}">
              <span><span lang="en">${esc(v.base)} → <b>${esc(past(v))}</b>${third(v) ? ` ${tab === 'sounds' ? '·' : '→'} ${esc(third(v))}` : ''}</span><small>${esc(v.es)}</small></span>
              ${d ? `<span class="track-nums"><span><span class="n-ok">✓ ${d.ok}</span> <span class="n-bad">✗ ${d.bad}</span></span><small>${when(d.last)}</small></span>` : ''}
            </button>`;
          }).join('')}
        </div>` : `<p class="muted">${info.empty}</p>`}
    </section>`);

  $$('[data-tab]').forEach((b) => { b.onclick = () => { tab = b.dataset.tab; state = null; progressView(); }; });
  $$('[data-state]').forEach((b) => { b.onclick = () => { state = b.dataset.state; progressView(); }; });
  $$('[data-say]').forEach((b) => { b.onclick = () => speak(b.dataset.say); });
  $('#practice')?.addEventListener('click', () => {
    const picked = weakFirst(shown, tab).slice(0, 10);
    const ask = (v, i) => {
      if (tab === 'sounds') return soundQuestion(v);
      if (tab === 'regular') return spellQuestion(v);
      return verbQuestion(v, i % 2 ? 'input' : 'choice', irregular);
    };
    const go = () => runQuiz({ title: `${info.label} · ${TABS.find((t) => t.id === tab).label}`, back: BACK, questions: picked.map(ask), restart: go });
    state = null;
    go();
  });
}
