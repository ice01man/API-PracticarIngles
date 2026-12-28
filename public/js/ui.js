// ui.js
// Ayudas de interfaz: escapar texto, dibujar pantallas, modal, confeti y llamadas a la API.

import { store } from './store.js';
import { canInstall, promptInstall, isIOS, isStandalone } from './pwa.js';

export const $ = (sel, root = document) => root.querySelector(sel);
export const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

// Escapa texto para meterlo en HTML sin riesgos (por ejemplo, el nombre del jugador).
export function esc(text) {
  return String(text ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

// Avatares con dibujo propio (public/img/avatars). El jugador guarda el emoji; los que no están acá se ven como emoji.
const AVATAR_IMAGES = {
  '🐶': 'perro', '🐱': 'gato', '🐢': 'tortuga', '🦉': 'buho', '🦋': 'mariposa', '🦜': 'loro',
  '🐺': 'lobo', '🐬': 'delfin', '🦈': 'tiburon', '🦖': 'dinosaurio', '🤖': 'robot', '👽': 'alien',
  '🧚': 'hada', '🥷': 'ninja', '🧙': 'mago', '🐲': 'dragon', '👑': 'corona',
};
// Los que no tienen emoji se guardan con el nombre de su archivo.
const AVATAR_NAMES = {
  'perro-dj': 'Perro DJ',
  'gato-lentes': 'Gato con lentes',
  'tortuga-aviadora': 'Tortuga aviadora',
  'buho-lector': 'Búho lector',
  'loro-pirata': 'Loro pirata',
  'lobo-guardian': 'Lobo guardián',
  'capibara': 'Capibara',
  'tiburon-rapero': 'Tiburón rapero',
  'dino-explorador': 'Dino explorador',
  'robot-saludo': 'Robot amigo',
  'alien-viajero': 'Alien viajero',
  'gato-astronauta': 'Gato astronauta',
  'ninja-accion': 'Ninja en acción',
  'mago-aprendiz': 'Aprendiz de mago',
  'dragon-guardian': 'Dragón guardián',
};
export const avatarName = (a) => AVATAR_NAMES[a] || a;
export function avatarHtml(a) {
  const file = AVATAR_NAMES[a] ? a : AVATAR_IMAGES[a];
  return file ? `<img class="avatar-img" src="/img/avatars/${file}.webp" alt="${esc(avatarName(a))}">` : esc(a);
}

const cache = new Map();
export async function api(path) {
  if (!cache.has(path)) {
    cache.set(path, fetch(path).then((r) => {
      if (!r.ok) throw new Error(`Error ${r.status} en ${path}`);
      return r.json();
    }).catch((e) => { cache.delete(path); throw e; }));
  }
  return cache.get(path);
}

export const isKids = () => store.current?.level === 'kids';

// Dibuja una pantalla en el contenedor principal.
export function render(html) {
  const app = $('#app');
  app.innerHTML = html;
  app.focus({ preventScroll: true });
  window.scrollTo({ top: 0 });
  renderTopbar();
}

export function renderTopbar() {
  const p = store.current;
  document.body.classList.toggle('mode-kids', p?.level === 'kids');
  document.body.classList.toggle('mode-adult', p?.level === 'adult');
  $('#topbar').innerHTML = p ? `
    <a href="#/home" class="brand" aria-label="Inicio"><img src="/icons/icon.svg" alt="" class="brand-logo"> <span>English Practice</span></a>
    <div class="topbar-right">
      ${canInstall() ? '<button class="btn btn-small btn-primary" id="install-btn">📲 Instalar</button>' : ''}
      <span class="pill" title="Estrellas">⭐ ${p.stars}</span>
      <a class="pill pill-coins" href="#/rewards" title="Monedas y premios">🪙 ${Math.max(0, p.coins || 0)}</a>
      <span class="pill" title="Días seguidos practicando">🔥 ${p.streak}</span>
      <button class="icon-btn" id="sound-btn" aria-label="Sonido">${store.soundOn ? '🔊' : '🔇'}</button>
      <a href="#/profiles" class="avatar-btn" title="Cambiar jugador">${avatarHtml(p.avatar)}</a>
    </div>` : `<span class="brand"><img src="/icons/icon.svg" alt="" class="brand-logo"> <span>English Practice</span></span>`;
  $('#install-btn')?.addEventListener('click', promptInstall);
  const sb = $('#sound-btn');
  if (sb) sb.onclick = () => { store.toggleSound(); renderTopbar(); };
}

// Ventana emergente simple. "buttons" es una lista de { label, primary, onClick }.
export function modal(title, bodyHtml, buttons = [{ label: 'Continuar', primary: true }]) {
  const wrap = $('#modal');
  wrap.innerHTML = `
    <div class="modal-card" role="dialog" aria-modal="true" aria-labelledby="modal-title">
      <h2 id="modal-title">${title}</h2>
      <div class="modal-body">${bodyHtml}</div>
      <div class="modal-actions">
        ${buttons.map((b, i) => `<button class="btn ${b.primary ? 'btn-primary' : ''}" data-i="${i}">${b.label}</button>`).join('')}
      </div>
    </div>`;
  wrap.hidden = false;
  $$('button', wrap).forEach((btn) => {
    btn.onclick = () => {
      wrap.hidden = true;
      buttons[btn.dataset.i].onClick?.();
    };
  });
  $('button.btn-primary', wrap)?.focus();
}

// Aviso corto que se va solo.
export function toast(text) {
  const el = document.createElement('div');
  el.className = 'toast';
  el.setAttribute('role', 'status');
  el.textContent = text;
  document.body.appendChild(el);
  setTimeout(() => el.remove(), 4500);
}

// Confeti de festejo (sin librerías).
export function confetti() {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const colors = ['#ff6b6b', '#ffd93d', '#6bcB77', '#4d96ff', '#c77dff'];
  const layer = document.createElement('div');
  layer.className = 'confetti';
  for (let i = 0; i < 80; i++) {
    const s = document.createElement('i');
    s.style.left = Math.random() * 100 + 'vw';
    s.style.background = colors[i % colors.length];
    s.style.animationDelay = Math.random() * 0.6 + 's';
    s.style.animationDuration = 1.6 + Math.random() * 1.4 + 's';
    s.style.transform = `rotate(${Math.random() * 360}deg)`;
    layer.appendChild(s);
  }
  document.body.appendChild(layer);
  setTimeout(() => layer.remove(), 3500);
}

// Mensajes de ánimo: más juguetones para chicos, más sobrios para adultos.
const PRAISE_KIDS = ['¡Genial! 🎉', '¡Muy bien! ⭐', '¡Sos un crack! 🚀', '¡Excelente! 🌟', '¡Bien ahí! 🙌'];
const PRAISE_ADULT = ['Correcto ✓', '¡Bien!', 'Perfecto ✓', 'Exacto ✓'];
const RETRY_KIDS = ['¡Casi! Mirá bien 👀', 'Uy, no era esa 🙃', '¡No pasa nada, seguí! 💪'];
const RETRY_ADULT = ['No es correcto', 'Casi', 'Revisalo'];
const pick = (a) => a[Math.floor(Math.random() * a.length)];
export const praise = () => pick(isKids() ? PRAISE_KIDS : PRAISE_ADULT);
export const retryMsg = () => pick(isKids() ? RETRY_KIDS : RETRY_ADULT);

// Ayuda para instalar en iPhone/iPad (Safari no tiene botón automático).
export function iosInstallHint() {
  if (!isIOS() || isStandalone()) return '';
  return `<p class="center muted install-hint">📲 Para instalarla en el iPhone: tocá <b>Compartir</b> ⬆️ y después <b>Agregar a inicio</b>.</p>`;
}
