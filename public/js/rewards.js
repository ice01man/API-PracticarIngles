// rewards.js
// Desafíos sorpresa, monedas, avatares, premios de la familia y logros.

import { $, $$, api, avatarHtml, avatarName, esc, isKids, modal, render, renderTopbar, toast } from './ui.js';
import { runQuiz } from './quiz.js';
import { shuffle } from './answers.js';
import { sfx } from './sound.js';
import { store } from './store.js';
import { loadVerbs, levelPool, verbQuestion, weakFirst } from './verbs.js';
import { toQuestion } from './lessons.js';
import { getBook, wordQuestion } from './book.js';
import { fetchPrizes } from './points.js';

// Cada cuántos juegos terminados aparece un desafío.
export const GAMES_PER_CHALLENGE = 5;
const QUESTIONS = 3;
// Cada desafío da 1 moneda como máximo, con esta cantidad de aciertos o más.
const TO_WIN = 2;

export const AVATARS = ['🦊', '🐼', '🦁', '🐸', '🐙', '🦄', '🐯', '🐧', '🚀', '⚽', '🎸', '😎'];
const SHOP = [
  ['🐶', 2], ['🐱', 2], ['🐢', 3], ['🦉', 3], ['🦋', 3], ['🦜', 3], ['🐺', 4], ['🐬', 4], ['🦈', 5],
  ['🦖', 5], ['🤖', 6], ['👽', 6], ['🧚', 7], ['🧜‍♀️', 7], ['🥷', 8], ['🧙', 8], ['🐲', 10], ['👑', 12],
  ['perro-dj', 4], ['gato-lentes', 4], ['tortuga-aviadora', 4], ['buho-lector', 4],
  ['loro-pirata', 5], ['lobo-guardian', 5], ['capibara', 6], ['tiburon-rapero', 6],
  ['dino-explorador', 6], ['robot-saludo', 7], ['alien-viajero', 7], ['gato-astronauta', 9],
  ['ninja-accion', 9], ['mago-aprendiz', 9], ['dragon-guardian', 11],
].sort((a, b) => a[1] - b[1]);

const THEMES = [
  { id: 'verbs', emoji: '🦸', name: 'Verbos irregulares' },
  { id: 'sentences', emoji: '🧩', name: 'Armá la oración' },
  { id: 'words', emoji: '📕', name: 'Palabras de Mi libro' },
  { id: 'mix', emoji: '🌪️', name: 'Mezcla total' },
];

const count = (group, box) => Object.values(store.current[group] || {}).filter((v) => v.box >= box).length;
const ACHIEVEMENTS = [
  { id: 'first', emoji: '⚡', name: 'Primer desafío', goal: 1, value: (p) => p.challenges || 0 },
  { id: 'ch10', emoji: '🌋', name: '10 desafíos', goal: 10, value: (p) => p.challenges || 0 },
  { id: 'perfect', emoji: '💎', name: 'Desafío perfecto', goal: 1, value: (p) => p.perfects || 0 },
  { id: 'streak3', emoji: '🔥', name: '3 días seguidos', goal: 3, value: (p) => p.streak || 0 },
  { id: 'streak7', emoji: '☄️', name: '7 días seguidos', goal: 7, value: (p) => p.streak || 0 },
  { id: 'verbs10', emoji: '🦸', name: '10 verbos dominados', goal: 10, value: () => count('verbs', 4) },
  { id: 'verbs40', emoji: '🏅', name: '40 verbos dominados', goal: 40, value: () => count('verbs', 4) },
  { id: 'words25', emoji: '📗', name: '25 palabras aprendidas', goal: 25, value: () => count('words', 3) },
  { id: 'words75', emoji: '📚', name: '75 palabras aprendidas', goal: 75, value: () => count('words', 3) },
  { id: 'stars100', emoji: '⭐', name: '100 estrellas', goal: 100, value: (p) => p.stars },
  { id: 'stars500', emoji: '🌟', name: '500 estrellas', goal: 500, value: (p) => p.stars },
  { id: 'avatar', emoji: '🎭', name: 'Primer avatar comprado', goal: 1, value: (p) => (p.avatars || []).length },
];

const coins = () => Math.max(0, store.current.coins || 0);
const isReady = () => (store.current?.games || 0) >= GAMES_PER_CHALLENGE;
const nextTheme = () => THEMES[(store.current.challenges || 0) % THEMES.length];

function checkAchievements() {
  const p = store.current;
  const fresh = ACHIEVEMENTS.filter((a) => !p.achievements?.[a.id] && a.value(p) >= a.goal);
  fresh.forEach((a) => store.unlock(a.id));
  if (fresh.length) toast(fresh.length === 1 ? `🏅 ¡Logro nuevo! ${fresh[0].emoji} ${fresh[0].name}` : `🏅 ¡${fresh.length} logros nuevos!`);
}

export function initRewards() {
  window.addEventListener('game-finished', () => {
    const unlocked = store.countGame(GAMES_PER_CHALLENGE);
    checkAchievements();
    if (!unlocked) return;
    // Dejamos ver el resultado un momento antes de avisar
    const screen = $('#app').firstElementChild;
    setTimeout(() => {
      if ($('#app').firstElementChild !== screen || !$('#modal').hidden) return;
      const theme = nextTheme();
      sfx.win();
      modal('⚡ ¡Apareció un desafío!', `<p class="challenge-emoji">${theme.emoji}</p><p><b>${theme.name}</b></p><p>${QUESTIONS} preguntas. Con ${TO_WIN} bien ganás 🪙 1 moneda.</p>`, [
        { label: 'Después' },
        { label: '¡Lo juego!', primary: true, onClick: () => { location.hash = '#/challenge'; } },
      ]);
    }, 1200);
  });
}

// Tarjeta del inicio: cuánto falta para el próximo desafío.
export function challengeCard() {
  if (isReady()) {
    const theme = nextTheme();
    return `<a class="challenge-card ready" href="#/challenge"><span class="tile-emoji">⚡</span><span><b>¡Tenés un desafío!</b><small>${theme.emoji} ${theme.name} · ganá 🪙 1</small></span></a>`;
  }
  const done = store.current.games || 0;
  const left = GAMES_PER_CHALLENGE - done;
  return `<div class="challenge-card"><span class="tile-emoji">⚡</span><span><b>Próximo desafío</b><small>${left === 1 ? 'Te falta 1 juego' : `Te faltan ${left} juegos`} para ganar una moneda</small></span>
    <span class="dots" aria-hidden="true">${Array.from({ length: GAMES_PER_CHALLENGE }, (_, i) => `<i class="${i < done ? 'on' : ''}"></i>`).join('')}</span></div>`;
}

// ---------- Desafío ----------

async function verbQuestions(n) {
  const all = await loadVerbs();
  return weakFirst(levelPool(all), 'verbs').slice(0, n).map((v, i) => verbQuestion(v, i % 2 ? 'input' : 'choice', all));
}

async function sentenceQuestions(n) {
  const all = shuffle(await api('/api/challenges'));
  const choices = Math.round(n * 0.3);
  return [...all.filter((x) => x.type === 'order').slice(0, n - choices), ...all.filter((x) => x.type === 'choice').slice(0, choices)].map(toQuestion);
}

// Palabras de las unidades que ya empezó; si no empezó ninguna, de la primera.
async function wordQuestions(n) {
  const { units } = await getBook();
  const seen = new Set(Object.keys(store.current.words || {}).map((k) => k.split(':')[0]));
  const mine = units.filter((u) => seen.has(u.key));
  const pool = (mine.length ? mine : units.slice(0, 1)).flatMap((u) => u.words.map((w) => ({ u, w })));
  return shuffle(pool).slice(0, n).map(({ u, w }, i) => wordQuestion(u, w, ['choose', 'sentence', 'write'][i % 3]));
}

export async function challengeView() {
  if (!isReady()) { location.hash = '#/home'; return; }
  const theme = nextTheme();
  const build = {
    verbs: () => verbQuestions(QUESTIONS),
    sentences: () => sentenceQuestions(QUESTIONS),
    words: () => wordQuestions(QUESTIONS),
    mix: async () => (await Promise.all([verbQuestions(1), sentenceQuestions(1), wordQuestions(1)])).flat(),
  }[theme.id];
  const questions = shuffle(await build());
  runQuiz({
    title: `⚡ ${theme.name}`,
    back: '#/home',
    questions,
    noCount: true,
    once: true,
    onFinish: ({ correct, pct }) => {
      const won = correct >= TO_WIN;
      store.finishChallenge(pct === 100);
      if (won) store.addCoins(1);
      checkAchievements();
      return won
        ? `<p class="coins-won">🪙 +1 moneda</p><p><a class="btn btn-small" href="#/rewards">🎁 Usar mis monedas</a></p>`
        : `<p class="coins-won"><small>Con ${TO_WIN} bien ganabas la moneda. ¡En el próximo desafío sale! 💪</small></p>`;
    },
  });
}

// ---------- Premios y logros ----------

export async function rewardsView() {
  const p = store.current;
  const here = () => location.hash === '#/rewards' && store.current === p;
  checkAchievements();
  const owned = [...new Set([...AVATARS, ...(p.avatars || []), p.avatar])];
  const forSale = SHOP.filter(([a]) => !owned.includes(a));

  render(`
    <section>
      <a href="#/home" class="link-back">← Inicio</a>
      <h1 class="page-title">🎁 Premios y logros</h1>
      <div class="card wallet"><span class="wallet-coins">🪙 <b>${coins()}</b></span><span>${isKids() ? 'Ganás monedas en los desafíos ⚡' : 'Las monedas se ganan en los desafíos.'}</span></div>

      <h2 class="section-title">Premios de la familia</h2>
      <div id="prizes"><p class="muted">Buscando los premios…</p></div>

      <h2 class="section-title">Mi avatar</h2>
      <div class="shop">
        ${owned.map((a) => `<button class="shop-item ${a === p.avatar ? 'on' : ''}" data-use="${a}" aria-pressed="${a === p.avatar}" aria-label="Usar ${avatarName(a)}"><span>${avatarHtml(a)}</span></button>`).join('')}
      </div>
      ${forSale.length ? `
        <h2 class="section-title">Avatares para comprar</h2>
        <div class="shop">
          ${forSale.map(([a, cost]) => `<button class="shop-item ${coins() < cost ? 'locked' : ''}" data-buy="${a}" data-cost="${cost}" aria-label="Comprar ${avatarName(a)} por ${cost} monedas"><span>${avatarHtml(a)}</span><small>🪙 ${cost}</small></button>`).join('')}
        </div>` : ''}

      <h2 class="section-title">Logros <small class="muted">(${ACHIEVEMENTS.filter((a) => p.achievements?.[a.id]).length} de ${ACHIEVEMENTS.length})</small></h2>
      <div class="badges">
        ${ACHIEVEMENTS.map((a) => {
          const done = p.achievements?.[a.id];
          return `<div class="badge ${done ? 'done' : ''}"><span>${a.emoji}</span><b>${a.name}</b><small>${done ? '✅ ¡Logrado!' : `${Math.min(a.value(p), a.goal)} de ${a.goal}`}</small></div>`;
        }).join('')}
      </div>
    </section>`);

  $$('[data-use]').forEach((b) => { b.onclick = () => { store.updateProfile({ avatar: b.dataset.use }); rewardsView(); }; });
  $$('[data-buy]').forEach((b) => {
    b.onclick = () => {
      const cost = Number(b.dataset.cost);
      if (coins() < cost) { toast(`Te faltan 🪙 ${cost - coins()} para ${avatarName(b.dataset.buy)}`); return; }
      modal('¿Lo comprás?', `<p class="challenge-emoji">${avatarHtml(b.dataset.buy)}</p><p>Cuesta 🪙 ${cost}. Después te quedan 🪙 ${coins() - cost}.</p>`, [
        { label: 'Cancelar' },
        { label: 'Comprar', primary: true, onClick: () => { if (store.buyAvatar(b.dataset.buy, cost)) { sfx.win(); rewardsView(); } } },
      ]);
    };
  });

  const box = $('#prizes');
  if (!store.familyCode) {
    box.innerHTML = '<p class="muted">Para ver los premios, entrá a tu grupo con el código. <a href="#/family">Entrar</a></p>';
    return;
  }

  const draw = ({ prizes, redeems }) => {
    if (!here()) return;
    box.innerHTML = `
      ${prizes.length ? `<div class="prize-list">${prizes.map((x) => {
        const missing = x.cost - coins();
        return `<div class="prize"><span class="tile-emoji">${esc(x.emoji)}</span><b>${esc(x.title)}</b><small>🪙 ${x.cost}</small>
          <button class="btn btn-small ${missing > 0 ? '' : 'btn-primary'}" data-prize="${esc(x.id)}" ${missing > 0 ? 'disabled' : ''}>${missing > 0 ? `Te faltan ${missing}` : 'Canjear'}</button></div>`;
      }).join('')}</div>` : '<p class="muted">Todavía no hay premios cargados. ¡Pedile a un adulto que agregue uno!</p>'}
      ${redeems.length ? `<ul class="redeems">${redeems.map((r) => `<li>${esc(r.emoji)} ${esc(r.title)} <small>${r.done ? '✅ Entregado' : '⏳ Esperando que te lo den'}</small></li>`).join('')}</ul>` : ''}`;
    $$('[data-prize]', box).forEach((b) => {
      const prize = prizes.find((x) => x.id === b.dataset.prize);
      b.onclick = () => modal('¿Canjear el premio?', `<p class="challenge-emoji">${esc(prize.emoji)}</p><p><b>${esc(prize.title)}</b> cuesta 🪙 ${prize.cost}.</p>`, [
        { label: 'Cancelar' },
        { label: 'Canjear', primary: true, onClick: async () => {
          $$('button', box).forEach((x) => { x.disabled = true; });
          try {
            await fetchPrizes(prize.id);
            sfx.win();
            toast(`🎉 ¡Pediste ${prize.emoji} ${prize.title}!`);
          } catch (err) { toast(err.message); }
          if (here()) rewardsView();
        } },
      ]);
    });
  };
  try { draw(await fetchPrizes()); } catch (err) { if (here()) box.innerHTML = `<p class="muted">${esc(err.message)}</p>`; }
  renderTopbar();
}
