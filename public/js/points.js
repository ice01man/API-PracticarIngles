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
let family = null; // { group, points: { nombre: puntos } }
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
        family = await post({ code, name: send.name, add: send.add, coins: send.coins || 0, id: send.id });
        store.confirmSent(id);
      }
    }
    family = await post({ code });
    store.applyTotals((name) => family.points[cleanName(name)] || 0, (name) => family.coins?.[cleanName(name)] || 0);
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

// Premios del grupo para el jugador actual. Con "redeem" canjea uno.
export async function fetchPrizes(redeem) {
  const body = { code: store.familyCode, name: store.current.name };
  if (redeem) {
    const result = await syncPoints(); // primero, que la base tenga todas las monedas
    if (result !== 'ok') throw new Error(MESSAGES[result] || MESSAGES.offline);
    Object.assign(body, { redeem, id: newId() });
  }
  try {
    const data = await post(body, '/api/prizes');
    if (redeem) await syncPoints();
    return data;
  } catch (err) { throw new Error(MESSAGES[err.message] || err.message); }
}

const MEDALS = ['🥇', '🥈', '🥉'];
const sorted = (points) => Object.entries(points || {}).sort((a, b) => b[1] - a[1]);

function ranking(list, me = '') {
  return list.map(([name, points]) => {
    const place = list.findIndex((x) => x[1] === points); // con empate, mismo puesto
    return `<div class="family-row ${name === me ? 'me' : ''}"><span><span class="family-place">${MEDALS[place] || `${place + 1}.`}</span> <span class="family-name">${esc(name)}</span></span><b>⭐ ${points}</b></div>`;
  }).join('');
}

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
          <p class="muted">Tu grupo y el administrador van a ver el nombre del jugador y sus puntos. El administrador ve también las monedas y los premios. Usá un apodo, sin apellido.</p>
          <p id="msg" class="fb-retry" aria-live="polite">${MESSAGES[status] && status !== 'ok' ? MESSAGES[status] : ''}</p>
        </form>
        <p class="center"><a class="admin-link" href="#/admin">🔒 Administración</a></p>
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
    const list = sorted(family?.points);
    const me = store.current ? cleanName(store.current.name) : '';
    render(`
      <section class="narrow">
        <a href="${back}" class="link-back">← Volver</a>
        <h1 class="page-title">🏆 ${esc(family?.group || 'Puntos del grupo')}</h1>
        <div class="card">
          ${list.length
            ? ranking(list, me)
            : `<p class="muted">${family ? 'Todavía no hay puntos. ¡El primero que juegue queda arriba!' : 'Buscando los puntos…'}</p>`}
        </div>
        <p class="muted" aria-live="polite">${MESSAGES[status] || ''}</p>
        <p class="muted">Cada persona tiene que usar un nombre distinto. Si jugás en dos dispositivos, poné el mismo nombre en los dos y los puntos se suman.</p>
        <div class="row wrap">
          <button class="btn btn-primary" id="refresh">Actualizar</button>
          <button class="btn" id="leave">Salir del grupo</button>
        </div>
        <p class="center"><a class="admin-link" href="#/admin">🔒 Administración</a></p>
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

// Premios de un grupo, dentro de la administración.
function prizesPanel(g) {
  const waiting = g.redeems.filter((r) => !r.done);
  const wallet = Object.entries(g.coins).filter(([, n]) => n).map(([name, n]) => `<span class="family-name">${esc(name)}</span> 🪙 ${n}`).join(' · ');
  return `
    <div class="prize-admin">
      ${wallet ? `<p class="muted">Monedas: ${wallet}</p>` : ''}
      ${waiting.length ? `<h3>🔔 Para entregar</h3>${waiting.map((r) => `
        <div class="prize-row"><span>${esc(r.emoji)} ${esc(r.title)} <small class="muted">· <span class="family-name">${esc(r.name)}</span> · 🪙 ${r.cost}</small></span>
          <span class="prize-actions"><button class="btn btn-small btn-primary" data-g="${g.id}" data-deliver="${esc(r.id)}">Entregado</button><button class="btn btn-small" data-g="${g.id}" data-refund="${esc(r.id)}">Devolver 🪙</button></span></div>`).join('')}` : ''}
      <details data-prizes="${g.id}"><summary>🎁 Premios (${g.prizes.length})</summary>
        ${g.prizes.map((p) => `<div class="prize-row"><span>${esc(p.emoji)} ${esc(p.title)} <small class="muted">· 🪙 ${p.cost}</small></span><button class="btn btn-small" data-g="${g.id}" data-unprize="${esc(p.id)}">Quitar</button></div>`).join('')}
        <form class="prize-form" data-g="${g.id}">
          <input name="emoji" maxlength="8" placeholder="🍦" aria-label="Emoji del premio" autocomplete="off">
          <input name="title" maxlength="40" required placeholder="Ej: Elegir la película" aria-label="Premio" autocomplete="off">
          <input name="cost" type="number" min="1" max="5000" step="1" required placeholder="🪙 5" aria-label="Precio en monedas">
          <button class="btn btn-small btn-primary">Agregar</button>
        </form>
      </details>
    </div>`;
}

// ---------- Administración ----------
// Pide una clave aparte. Se recuerda solo mientras la app está abierta: nunca se guarda en el dispositivo.

let adminKey = null;

async function adminCall(extra = {}) {
  let res;
  try {
    res = await fetch('/api/groups', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ admin: adminKey, ...extra }) });
  } catch { throw new Error('Sin conexión. Probá de nuevo.'); }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    if (res.status === 401) adminKey = null;
    throw new Error(data.error || 'Algo falló. Probá de nuevo.');
  }
  return data.groups;
}

export async function adminView() {
  const here = () => location.hash === '#/admin';
  const top = `<a href="#/family" class="link-back">← Puntos del grupo</a><h1 class="page-title">🔒 Administración</h1>`;

  const login = (message = '') => {
    if (!here()) return;
    render(`
      <section class="narrow">${top}
        <form class="card" id="admin-form">
          <label class="family-label">Clave de administrador
            <input id="admin-key" class="answer-input" type="password" autocomplete="off" autocapitalize="off" required maxlength="200">
          </label>
          <p class="center"><button class="btn btn-primary">Entrar</button></p>
          <p id="msg" class="fb-retry" aria-live="polite">${esc(message)}</p>
        </form>
      </section>`);
    $('#admin-form').onsubmit = async (e) => {
      e.preventDefault();
      adminKey = $('#admin-key').value.trim();
      $('button', e.target).disabled = true;
      try { draw(await adminCall()); } catch (err) { adminKey = null; login(err.message); }
    };
  };

  const draw = (groups, message = '') => {
    if (!here()) return;
    const open = $$('details[open]').map((d) => d.dataset.prizes);
    render(`
      <section class="narrow">${top}
        <p class="lead">Creá un grupo y pasale el código. Cada familia ve solo su propia tabla.</p>
        <form class="card" id="new-group">
          <label class="family-label">Nombre del grupo
            <input id="group-name" class="answer-input" maxlength="30" required autocomplete="off" placeholder="Ej: Los primos">
          </label>
          <p class="center"><button class="btn btn-primary">Crear código</button></p>
          <p class="fb-retry" aria-live="polite">${esc(message)}</p>
        </form>
        ${groups.map((g, i) => `
          <div class="card group-card">
            <b class="group-name">${esc(g.name)}</b>
            <div class="group-table">${ranking(sorted(g.points)) || '<p class="muted">Todavía no jugó nadie.</p>'}</div>
            ${prizesPanel(g)}
            ${g.main ? '' : `
            <small class="muted">Código para entrar</small>
            <code class="group-code">${esc(g.code)}</code>
            <div class="row wrap"><button class="btn btn-small btn-primary" data-share="${i}">📤 Compartir</button><button class="btn btn-small" data-remove="${i}">Borrar</button></div>`}
          </div>`).join('')}
        <div class="row wrap"><button class="btn" id="admin-refresh">Actualizar</button><button class="btn" id="admin-exit">Cerrar administración</button></div>
      </section>`);

    const act = async (extra) => {
      $$('#app button').forEach((b) => { b.disabled = true; });
      try { draw(await adminCall(extra)); } catch (err) { if (adminKey) draw(groups, err.message); else login(err.message); }
    };
    $$('details[data-prizes]').forEach((d) => { d.open = open.includes(d.dataset.prizes); });
    $$('.prize-form').forEach((f) => {
      f.onsubmit = (e) => {
        e.preventDefault();
        const fd = new FormData(f);
        act({ group: f.dataset.g, addPrize: { emoji: fd.get('emoji'), title: fd.get('title'), cost: Number(fd.get('cost')) } });
      };
    });
    $$('[data-deliver]').forEach((b) => { b.onclick = () => act({ group: b.dataset.g, deliver: b.dataset.deliver }); });
    $$('[data-refund]').forEach((b) => { b.onclick = () => act({ group: b.dataset.g, refund: b.dataset.refund }); });
    $$('[data-unprize]').forEach((b) => { b.onclick = () => act({ group: b.dataset.g, removePrize: b.dataset.unprize }); });
    $('#admin-refresh').onclick = () => act();
    $('#admin-exit').onclick = () => { adminKey = null; location.hash = '#/family'; };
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
      b.onclick = () => modal('¿Borrar grupo?', `<p>Se borran <b>${esc(g.name)}</b>, su código, sus puntos, sus monedas y sus premios. No se puede deshacer.</p>`, [
        { label: 'Cancelar', primary: true },
        { label: 'Borrar', onClick: () => act({ remove: g.code }) },
      ]);
    });
  };

  if (!adminKey) { login(); return; }
  render(`<section class="narrow">${top}<p class="muted">Cargando…</p></section>`);
  try { draw(await adminCall()); } catch (err) { if (adminKey) draw([], err.message); else login(err.message); }
}
