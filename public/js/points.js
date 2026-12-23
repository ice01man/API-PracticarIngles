// points.js
// Puntos compartidos entre dispositivos. Solo se manda el nombre del jugador y sus puntos,
// y recién después de escribir el código familiar. Sin conexión, los puntos quedan guardados
// en el dispositivo y se mandan cuando vuelve internet.

import { $, esc, render, renderTopbar } from './ui.js';
import { store } from './store.js';

const MESSAGES = {
  ok: '✅ Puntos guardados.',
  offline: '📴 Sin conexión. Los puntos se van a mandar cuando vuelva internet.',
  code: '🔑 El código no es correcto. Revisalo y probá de nuevo.',
  setup: '🛠️ Todavía falta configurar la base en Vercel.',
};

let status = '';
let family = null; // { nombre: puntos }
let running = null;
let again = false;
let timer = null;

const cleanName = (name) => name.trim().replace(/\s+/g, ' ').toLowerCase().slice(0, 20);
const newId = () => [...crypto.getRandomValues(new Uint8Array(12))].map((b) => b.toString(16).padStart(2, '0')).join('');

async function post(body) {
  let res;
  try {
    res = await fetch('/api/points', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  } catch { throw new Error('offline'); }
  if (res.status === 401) throw new Error('code');
  if (res.status === 503 || res.status === 404) throw new Error('setup');
  if (!res.ok) throw new Error('offline');
  return (await res.json()).points;
}

async function run(code) {
  try {
    for (const { id } of [...store.profiles]) {
      for (let send = store.takeUnsent(id); send; send = store.takeUnsent(id)) {
        family = await post({ code, name: send.name, add: send.add, id: send.id });
        store.confirmSent(id);
      }
    }
    family = await post({ code });
    store.applyTotals((name) => family[cleanName(name)] || 0);
    status = 'ok';
  } catch (err) {
    status = MESSAGES[err.message] ? err.message : 'offline';
  }
  renderTopbar();
  return status;
}

// Manda lo pendiente y trae los totales. Nunca corre dos veces a la vez.
export function syncPoints() {
  if (!store.familyCode) return Promise.resolve('');
  if (running) { again = true; return running; }
  running = run(store.familyCode).finally(() => {
    running = null;
    if (again) { again = false; syncPoints(); }
  });
  return running;
}

export function initPoints() {
  store.newId = newId;
  window.addEventListener('stars', () => { clearTimeout(timer); timer = setTimeout(syncPoints, 2500); });
  window.addEventListener('online', syncPoints);
  document.addEventListener('visibilitychange', syncPoints);
  syncPoints();
}

export async function familyView() {
  const back = store.current ? '#/home' : '#/profiles';
  if (!store.familyCode) {
    render(`
      <section class="narrow">
        <a href="${back}" class="link-back">← Volver</a>
        <h1 class="page-title">👨‍👩‍👧 Puntos de la familia</h1>
        <p class="lead">Escribí el código familiar para guardar los puntos y verlos desde cualquier dispositivo.</p>
        <form class="card" id="code-form">
          <label class="family-label">Código familiar
            <input id="code" class="answer-input" type="password" autocomplete="off" autocapitalize="off" required maxlength="60">
          </label>
          <p class="center"><button class="btn btn-primary btn-big">Conectar</button></p>
          <p class="muted">Se guardan solo el nombre del jugador y sus puntos.</p>
          <p id="msg" class="fb-retry" aria-live="polite">${MESSAGES[status] && status !== 'ok' ? MESSAGES[status] : ''}</p>
        </form>
      </section>`);
    $('#code-form').onsubmit = async (e) => {
      e.preventDefault();
      const code = $('#code').value.trim();
      if (!code) return;
      $('button', e.target).disabled = true;
      store.setFamilyCode(code);
      const result = await syncPoints();
      if (result === 'code' || result === 'setup') store.setFamilyCode(null);
      if (location.hash === '#/family') familyView();
    };
    return;
  }

  const draw = () => {
    const list = Object.entries(family || {}).sort((a, b) => b[1] - a[1]);
    render(`
      <section class="narrow">
        <a href="${back}" class="link-back">← Volver</a>
        <h1 class="page-title">👨‍👩‍👧 Puntos de la familia</h1>
        <div class="card">
          ${list.length
            ? list.map(([name, points]) => `<div class="family-row"><span class="family-name">${esc(name)}</span><b>⭐ ${points}</b></div>`).join('')
            : `<p class="muted">${family ? 'Todavía no hay puntos guardados.' : 'Buscando los puntos…'}</p>`}
        </div>
        <p class="muted" aria-live="polite">${MESSAGES[status] || ''}</p>
        <p class="muted">Para sumar en el mismo lugar desde otro dispositivo, usá el mismo código y el mismo nombre de jugador.</p>
        <div class="row wrap"><button class="btn btn-primary" id="refresh">Actualizar</button><button class="btn" id="leave">Desconectar este dispositivo</button></div>
      </section>`);
    $('#refresh').onclick = refresh;
    $('#leave').onclick = () => { store.setFamilyCode(null); status = ''; family = null; familyView(); };
  };
  const refresh = async () => {
    const result = await syncPoints();
    if (location.hash !== '#/family') return;
    if (result === 'code') { store.setFamilyCode(null); familyView(); return; }
    draw();
  };
  draw();
  refresh();
}
