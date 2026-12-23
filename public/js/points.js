// points.js
// Puntos compartidos entre dispositivos. Solo se manda el nombre del jugador y sus puntos,
// y recién después de escribir el código del grupo. Sin conexión, los puntos quedan guardados
// en el dispositivo y se mandan cuando vuelve internet.

import { $, $$, esc, modal, render, renderTopbar } from './ui.js';
import { store } from './store.js';

const MESSAGES = {
  ok: '✅ Puntos guardados.',
  offline: '📴 Sin conexión. Los puntos se van a mandar cuando vuelva internet.',
  code: '🔑 El código no es correcto. Revisalo y probá de nuevo.',
  setup: '🛠️ Todavía falta configurar la base en Vercel.',
};

let status = '';
let family = null; // { group, owner, points: { nombre: puntos } }
let running = null;
let again = false;
let timer = null;

const cleanName = (name) => name.trim().replace(/\s+/g, ' ').toLowerCase().slice(0, 20);
const newId = () => [...crypto.getRandomValues(new Uint8Array(12))].map((b) => b.toString(16).padStart(2, '0')).join('');

async function post(body, path = '/api/points') {
  let res;
  try {
    res = await fetch(path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  } catch { throw new Error('offline'); }
  if (res.status === 401) throw new Error('code');
  if (res.status === 503 || res.status === 404) throw new Error('setup');
  if (res.status === 400) throw new Error((await res.json()).error);
  if (!res.ok) throw new Error('offline');
  return res.json();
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
    store.applyTotals((name) => family.points[cleanName(name)] || 0);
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

const MEDALS = ['🥇', '🥈', '🥉'];

export async function familyView() {
  const back = store.current ? '#/home' : '#/profiles';
  const here = () => location.hash === '#/family';
  if (!store.familyCode) {
    render(`
      <section class="narrow">
        <a href="${back}" class="link-back">← Volver</a>
        <h1 class="page-title">🏆 Puntos del grupo</h1>
        <p class="lead">Escribí el código de tu familia o grupo para competir y ver los puntos desde cualquier dispositivo.</p>
        <form class="card" id="code-form">
          <label class="family-label">Código del grupo
            <input id="code" class="answer-input" type="password" autocomplete="off" autocapitalize="off" required maxlength="60">
          </label>
          <p class="center"><button class="btn btn-primary btn-big">Entrar</button></p>
          <p class="muted">Tu grupo va a ver solo el nombre del jugador y sus puntos.</p>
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
      if (here()) familyView();
    };
    return;
  }

  const draw = () => {
    const list = Object.entries(family?.points || {}).sort((a, b) => b[1] - a[1]);
    const me = store.current ? cleanName(store.current.name) : '';
    render(`
      <section class="narrow">
        <a href="${back}" class="link-back">← Volver</a>
        <h1 class="page-title">🏆 ${esc(family?.group || 'Puntos del grupo')}</h1>
        <div class="card">
          ${list.length
            ? list.map(([name, points]) => {
              const place = list.findIndex((x) => x[1] === points); // con empate, mismo puesto
              return `<div class="family-row ${name === me ? 'me' : ''}"><span><span class="family-place">${MEDALS[place] || `${place + 1}.`}</span> <span class="family-name">${esc(name)}</span></span><b>⭐ ${points}</b></div>`;
            }).join('')
            : `<p class="muted">${family ? 'Todavía no hay puntos. ¡El primero que juegue queda arriba!' : 'Buscando los puntos…'}</p>`}
        </div>
        <p class="muted" aria-live="polite">${MESSAGES[status] || ''}</p>
        <p class="muted">Cada persona tiene que usar un nombre distinto. Si jugás en dos dispositivos, poné el mismo nombre en los dos y los puntos se suman.</p>
        <div class="row wrap">
          <button class="btn btn-primary" id="refresh">Actualizar</button>
          ${family?.owner ? '<a class="btn" href="#/groups">➕ Otras familias</a>' : ''}
          <button class="btn" id="leave">Salir del grupo</button>
        </div>
      </section>`);
    $('#refresh').onclick = refresh;
    $('#leave').onclick = () => modal('¿Salir del grupo?', '<p>Tus puntos no se borran. Para volver a entrar vas a necesitar el código.</p>', [
      { label: 'Cancelar' },
      { label: 'Salir', primary: true, onClick: () => { store.setFamilyCode(null); status = ''; family = null; familyView(); } },
    ]);
  };
  const refresh = async () => {
    const result = await syncPoints();
    if (!here()) return;
    if (result === 'code') { store.setFamilyCode(null); family = null; familyView(); return; }
    draw();
  };
  draw();
  refresh();
}

// Crear códigos para otras familias. Solo funciona con el código principal.
export async function groupsView() {
  if (!store.familyCode) { location.hash = '#/family'; return; }
  const call = (extra) => post({ code: store.familyCode, ...extra }, '/api/groups');

  const draw = (groups, message = '') => {
    if (location.hash !== '#/groups') return;
    render(`
      <section class="narrow">
        <a href="#/family" class="link-back">← Mi grupo</a>
        <h1 class="page-title">➕ Otras familias</h1>
        <p class="lead">Creá un grupo y pasale el código. Cada familia tiene su propia tabla y no ve a las demás.</p>
        <form class="card" id="new-group">
          <label class="family-label">Nombre del grupo
            <input id="group-name" class="answer-input" maxlength="30" required autocomplete="off" placeholder="Ej: Los primos">
          </label>
          <p class="center"><button class="btn btn-primary">Crear código</button></p>
          <p class="fb-retry" aria-live="polite">${esc(message)}</p>
        </form>
        ${groups.map((g, i) => `
          <div class="card group-card">
            <b>${esc(g.name)}</b>
            <code class="group-code">${esc(g.code)}</code>
            <div class="row wrap"><button class="btn btn-small btn-primary" data-share="${i}">📤 Compartir</button><button class="btn btn-small" data-remove="${i}">Borrar</button></div>
          </div>`).join('') || '<p class="muted center">Todavía no creaste ningún grupo.</p>'}
      </section>`);

    const act = async (extra) => {
      $$('button').forEach((b) => { b.disabled = true; });
      try { draw((await call(extra)).groups); } catch (err) { draw(groups, MESSAGES[err.message] || err.message); }
    };
    $('#new-group').onsubmit = (e) => { e.preventDefault(); act({ create: $('#group-name').value }); };
    $$('[data-share]').forEach((b) => {
      b.onclick = async () => {
        const g = groups[b.dataset.share];
        const text = `¡Sumate a "${g.name}" en English Practice! 🏆\n1. Entrá a ${location.origin}\n2. Tocá "Puntos del grupo"\n3. Escribí el código: ${g.code}`;
        try {
          if (navigator.share) await navigator.share({ text });
          else { await navigator.clipboard.writeText(text); b.textContent = '✅ Copiado'; }
        } catch { /* canceló o no hay permiso: el código queda a la vista */ }
      };
    });
    $$('[data-remove]').forEach((b) => {
      const g = groups[b.dataset.remove];
      b.onclick = () => modal('¿Borrar grupo?', `<p>Se borran <b>${esc(g.name)}</b>, su código y todos sus puntos. No se puede deshacer.</p>`, [
        { label: 'Cancelar', primary: true },
        { label: 'Borrar', onClick: () => act({ remove: g.code }) },
      ]);
    });
  };

  render('<section class="narrow"><a href="#/family" class="link-back">← Mi grupo</a><h1 class="page-title">➕ Otras familias</h1><p class="muted">Cargando…</p></section>');
  try { draw((await call({})).groups); } catch (err) { draw([], MESSAGES[err.message] || err.message); }
}
