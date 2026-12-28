// book.js
// "Mi libro": acompaña las unidades del libro de cada grado con palabras, gramática, actividades y lectura.

import { $, $$, esc, api, render, isKids, modal, confetti, praise } from './ui.js';
import { runQuiz } from './quiz.js';
import { toQuestion } from './lessons.js';
import { makeCrossword } from './crossword.js';
import { checkAnswer, shuffle } from './answers.js';
import { speak, canSpeak, sfx } from './sound.js';
import { store } from './store.js';

const ROUND = 10;
const LEARNED = 3;
const ACTIVITIES = [
  { id: 'odd', emoji: '🕵️', title: 'Palabra intrusa', desc: 'Una no va con las otras' },
  { id: 'letters', emoji: '🔀', title: 'Ordená las letras', desc: 'Armá la palabra' },
  { id: 'crossword', emoji: '✏️', title: 'Crucigrama', desc: 'Cambia cada vez que jugás' },
  { id: 'code', emoji: '🔐', title: 'Mensaje en clave', desc: 'Cada número es una letra' },
  { id: 'mistakes', emoji: '🔎', title: 'Encontrá el error', desc: 'Hay una palabra mal' },
  { id: 'sounds', emoji: '👂', title: 'Sonidos y escritura', desc: '¿Cómo suena? ¿Cómo se escribe?' },
];
const FACES = ['😕', '🙂', '😀'];
const FACE_LABELS = ['Me cuesta', 'Más o menos', 'Me sale bien'];

// Las unidades se identifican con su clave (u.key), distinta en cada grado.
const wordKey = (key, w) => `${key}:${w.en}`;
const box = (key, w) => store.word(wordKey(key, w))?.box ?? 0;
const isPending = (key, w) => !!store.word(wordKey(key, w))?.pending;
const activityId = (u, id) => `${u.id}-${id}`;
const getUnit = (key) => api(`/api/book/${key}`);

// El libro del grado que eligió el jugador (si no eligió, 4.º)
export const getBook = () => api(`/api/book?grade=${store.current.grade || '4'}`);
const oneWord = (w) => /^[a-z]+$/.test(w.en);

// Avance de la unidad (0 a 100): palabras, gramática, actividades, lectura y prueba final.
function progress(u) {
  const done = store.current.lessons;
  const learned = u.words.filter((w) => box(u.key, w) >= LEARNED).length;
  const ids = [...u.grammarIds, ...ACTIVITIES.map((a) => activityId(u, a.id)), u.readingId, u.testId];
  const lessons = ids.reduce((sum, id) => sum + (done[id] || 0), 0) / ids.length;
  return { learned, pct: Math.round((learned / u.words.length) * 50 + lessons / 2) };
}

const badge = (id) => {
  const pct = store.current.lessons[id];
  return pct == null ? '' : `<span class="score-badge ${pct >= 80 ? 'good' : ''}">Mejor: ${pct}%</span>`;
};

// ---------- Lista de unidades ----------

export async function bookView() {
  const book = await getBook();
  const hard = hardWords(book);
  render(`
    <section>
      <a href="#/home" class="link-back">← Inicio</a>
      <h1 class="page-title">📕 Mi libro</h1>
      <div class="tabs" role="group" aria-label="Elegí tu grado">
        ${book.grades.map((g) => `<button class="btn btn-small ${g === book.grade ? 'btn-primary' : ''}" data-grade="${g}" aria-pressed="${g === book.grade}">${g}.º grado</button>`).join('')}
      </div>
      <p class="lead">Practicá lo que ves en ${esc(book.title)}. Elegí la unidad que estás viendo en clase.</p>
      ${hard.length ? `<p><button class="btn btn-primary" id="review">🔁 Repasar las que me costaron (${hard.length})</button></p>` : ''}
      <div class="tiles">
        ${book.units.map((u) => {
          const { learned, pct } = progress(u);
          return `
          <a class="tile" href="#/book/${u.key}">
            <span class="tile-emoji">${u.emoji}</span>
            <small class="tag">Unit ${u.n} · pág. ${u.page}</small>
            <b lang="en">${esc(u.title)}</b>
            <span>${esc(u.topic)}</span>
            <div class="bar tile-bar" role="img" aria-label="Avance ${pct}%"><span style="width:${pct}%"></span></div>
            <small class="muted">${learned} de ${u.words.length} palabras aprendidas</small>
          </a>`;
        }).join('')}
      </div>
    </section>`);
  $$('[data-grade]').forEach((b) => {
    b.onclick = () => { store.updateProfile({ grade: b.dataset.grade }); bookView(); };
  });
  $('#review')?.addEventListener('click', () => {
    const go = () => {
      const list = shuffle(hardWords(book)).slice(0, ROUND);
      if (!list.length) return bookView();
      return runQuiz({
        title: 'Las que me costaron',
        back: '#/book',
        questions: list.map(({ u, w }, i) => wordQuestion(u, w, i % 2 ? 'choose' : 'sentence')),
        restart: go,
      });
    };
    go();
  });
}

function hardWords(book) {
  return book.units.flatMap((u) => u.words
    .filter((w) => isPending(u.key, w) || (store.word(wordKey(u.key, w))?.bad && box(u.key, w) < LEARNED))
    .map((w) => ({ u, w })));
}

// ---------- Una unidad ----------

export async function unitView(n) {
  const u = await getUnit(n);
  const learned = u.words.filter((w) => box(u.key, w) >= LEARNED).length;
  const pending = u.words.filter((w) => isPending(u.key, w)).length;
  const diary = store.current.diary || {};
  const goals = [`Las palabras de la unidad`, ...u.grammar.map((g) => g.title), 'Leer el cuento'];

  render(`
    <section>
      <a href="#/book" class="link-back">← Mi libro</a>
      <h1 class="page-title">${u.emoji} <span lang="en">${esc(u.title)}</span></h1>
      <p class="lead">Unit ${u.n} · página ${u.page} del libro · ${esc(u.topic)}</p>

      <h2 class="section-title">1. Palabras <small class="muted">(${learned} de ${u.words.length} aprendidas${pending ? ` · ${pending} para repasar` : ''})</small></h2>
      <div class="groups">
        ${[
          ['cards', '🃏 Tarjetas', 'Mirá y escuchá'],
          canSpeak() && ['listen', '👂 Escuchá y elegí', '¿Qué palabra dijo?'],
          ['choose', '👆 Elegí la palabra', '¿Cómo se dice?'],
          ['sentence', '💬 En oraciones', 'Completá la frase'],
          ['write', '⌨️ Escribila', 'Con pistas'],
        ].filter(Boolean).map(([id, label, desc]) => `<button class="group" data-game="${id}"><b>${label}</b><span>${desc}</span></button>`).join('')}
      </div>

      <h2 class="section-title">2. Gramática</h2>
      <div class="tiles">
        ${u.grammar.map((g, i) => `
          <a class="tile" href="#/book/${u.key}/grammar/${i + 1}">
            <span class="tile-emoji">${g.emoji}</span><b>${esc(g.title)}</b><span>${esc(g.subtitle)}</span>${badge(g.id)}
          </a>`).join('')}
      </div>

      <h2 class="section-title">3. Actividades</h2>
      <div class="tiles">
        ${ACTIVITIES.map((a) => `
          <button class="tile" data-act="${a.id}">
            <span class="tile-emoji">${a.emoji}</span><b>${a.title}</b>
            <span>${a.id === 'sounds' ? esc(u.activities.sounds.title) : a.desc}</span>${badge(activityId(u, a.id))}
          </button>`).join('')}
      </div>

      <h2 class="section-title">4. Lectura y prueba final</h2>
      <div class="tiles">
        <a class="tile" href="#/book/${u.key}/reading"><span class="tile-emoji">📖</span><b lang="en">${esc(u.reading.title)}</b><span>Un cuento corto con preguntas</span>${badge(u.reading.id)}</a>
        <button class="tile" id="test"><span class="tile-emoji">🏆</span><b>Prueba de la unidad</b><span>12 preguntas mezcladas</span>${badge(u.testId)}</button>
      </div>

      <h2 class="section-title">5. Mi diario</h2>
      <div class="card">
        <p class="muted diary-intro">¿Cómo te sale cada cosa? Tocá una carita.</p>
        ${goals.map((g, i) => `
          <div class="diary-row">
            <span>${esc(g)}</span>
            <span class="faces">${FACES.map((f, v) => `<button class="face-btn ${diary[`${u.key}:${i}`] === v ? 'on' : ''}" data-d="${i}" data-v="${v}" aria-pressed="${diary[`${u.key}:${i}`] === v}" aria-label="${esc(g)}: ${FACE_LABELS[v]}">${f}</button>`).join('')}</span>
          </div>`).join('')}
      </div>
    </section>`);

  $$('[data-game]').forEach((b) => { b.onclick = () => startWords(u, b.dataset.game); });
  $$('[data-act]').forEach((b) => { b.onclick = () => startActivity(u, b.dataset.act); });
  $('#test').onclick = () => startTest(u);
  $$('.face-btn').forEach((b) => {
    b.onclick = () => {
      store.setDiary(`${u.key}:${b.dataset.d}`, Number(b.dataset.v));
      $$(`.face-btn[data-d="${b.dataset.d}"]`).forEach((x) => {
        x.classList.toggle('on', x === b);
        x.setAttribute('aria-pressed', x === b);
      });
    };
  });
}

// ---------- Palabras ----------

// Primero las pendientes, después las que menos sabe; entre iguales, al azar.
const pickWords = (u, n = ROUND, list = u.words) => {
  const order = (w) => (isPending(u.key, w) ? -1 : box(u.key, w));
  return shuffle(list).sort((a, b) => order(a) - order(b)).slice(0, n);
};

export function wordQuestion(u, w, kind) {
  const others = shuffle(u.words.filter((x) => x.en !== w.en)).slice(0, 3);
  const base = {
    answers: [w.en, ...w.alt],
    show: w.en,
    speak: w.ex,
    explain: `${w.emoji} <b lang="en">${esc(w.en)}</b> = ${esc(w.es)}<br><span lang="en">${esc(w.ex)}</span>`,
    review: `${w.emoji} ${esc(w.es)}`,
    onResult: (ok) => store.recordWord(wordKey(u.key, w), ok),
  };
  if (kind === 'listen') {
    const label = (x) => `${x.emoji} ${x.es}`;
    return { ...base, kind: 'choice', prompt: '¿Qué palabra escuchaste?', speakPrompt: w.en, autoSpeak: true, options: [w, ...others].map(label), answers: [label(w)], show: label(w), review: esc(w.en) };
  }
  if (kind === 'sentence') {
    const at = w.ex.toLowerCase().indexOf(w.en.toLowerCase());
    const prompt = `${esc(w.ex.slice(0, at))}<span class="blank">_____</span>${esc(w.ex.slice(at + w.en.length))}`;
    return { ...base, kind: 'choice', prompt, sub: `${w.emoji} ${esc(w.es)}`, options: [w, ...others].map((x) => x.en) };
  }
  if (kind === 'write') return { ...base, kind: 'input', emoji: w.emoji, prompt: esc(w.es), sub: 'Escribilo en inglés' };
  return { ...base, kind: 'choice', emoji: w.emoji, prompt: esc(w.es), sub: '¿Cómo se dice en inglés?', options: [w, ...others].map((x) => x.en) };
}

function startWords(u, game) {
  if (game === 'cards') return flashcards(u);
  const titles = { listen: 'Escuchá y elegí', choose: 'Elegí la palabra', sentence: 'En oraciones', write: 'Escribila' };
  return runQuiz({
    title: titles[game],
    back: `#/book/${u.key}`,
    questions: pickWords(u).map((w) => wordQuestion(u, w, game)),
    restart: () => startWords(u, game),
  });
}

// Tarjetas: "Repasar después" manda la palabra al final del mazo y la deja pendiente para los juegos.
function flashcards(u) {
  const back = `#/book/${u.key}`;
  const pile = pickWords(u);
  const total = pile.length;
  const later = new Set();
  const leave = () => window.dispatchEvent(new HashChangeEvent('hashchange'));

  const show = () => {
    if (!pile.length) {
      confetti();
      sfx.win();
      modal('¡Terminaste las tarjetas! 🎉', `<p>${later.size ? `Quedaron <b>${later.size}</b> para repasar. Van a salir primero en los juegos.` : 'Ahora probá un juego de palabras para ganar estrellas.'}</p>`, [{ label: 'Volver', primary: true, onClick: leave }]);
      return;
    }
    const w = pile[0];
    render(`
      <section class="quiz">
        <div class="quiz-head">
          <a href="${back}" class="link-back" id="quit">← Salir</a>
          <h1 class="quiz-title">Tarjetas · Unit ${u.n}</h1>
          <div class="counter">Quedan ${pile.length}</div>
        </div>
        <div class="bar"><span style="width:${((total - pile.length) / total) * 100}%"></span></div>
        <button class="flashcard" id="card" aria-label="${esc(w.en)}. Dar vuelta la tarjeta">
          <div class="face front">
            <div class="q-emoji">${w.emoji}</div>
            <div class="fc-verb fc-word" lang="en">${esc(w.en)}</div>
            <div class="fc-tap">Tocá para dar vuelta</div>
          </div>
          <div class="face back">
            <div class="fc-verb fc-word">${esc(w.es)}</div>
            <p class="fc-example" lang="en">${esc(w.ex)}</p>
          </div>
        </button>
        <div class="row wrap">
          ${canSpeak() ? '<button class="btn" id="say">🔊 Escuchar</button>' : ''}
          <button class="btn" id="no">🔁 Repasar después</button>
          <button class="btn btn-primary" id="yes">Siguiente →</button>
        </div>
      </section>`);
    $('#quit').onclick = (e) => { e.preventDefault(); leave(); };
    $('#card').onclick = () => {
      const flipped = $('#card').classList.toggle('flipped');
      $('#card').setAttribute('aria-label', flipped ? `${w.es}. ${w.ex}` : `${w.en}. Dar vuelta la tarjeta`);
    };
    $('#say')?.addEventListener('click', () => speak($('#card').classList.contains('flipped') ? w.ex : w.en));
    $('#yes').onclick = () => { pile.shift(); show(); };
    $('#no').onclick = () => { later.add(w.en); store.markPending(wordKey(u.key, w)); pile.push(pile.shift()); show(); };
  };
  show();
}

// ---------- Gramática, lectura y prueba ----------

export async function bookGrammar(n, i) {
  const u = await getUnit(n);
  const g = u.grammar[i - 1];
  if (!g) { location.hash = `#/book/${n}`; return; }
  tipsView({ back: `#/book/${u.key}`, backLabel: `Unit ${u.n}`, title: `${g.emoji} ${g.title}`, subtitle: g.subtitle, tips: g.tips, count: g.exercises.length },
    () => startExercises(g.title, `#/book/${u.key}`, g.id, g.exercises));
}

function tipsView({ back, backLabel, title, subtitle, tips, count }, onStart) {
  render(`
    <section>
      <a href="${back}" class="link-back" id="tips-back">← ${esc(backLabel)}</a>
      <h1 class="page-title">${esc(title)}</h1>
      <p class="lead">${esc(subtitle)}</p>
      <div class="card tips"><h2>Recordá</h2><ul>${tips.map((t) => `<li>${esc(t)}</li>`).join('')}</ul></div>
      <p class="center"><button class="btn btn-primary btn-big" id="start">Empezar a practicar (${count})</button></p>
    </section>`);
  $('#tips-back').onclick = (e) => {
    if (location.hash !== back) return;
    e.preventDefault();
    window.dispatchEvent(new HashChangeEvent('hashchange'));
  };
  $('#start').onclick = onStart;
}

function startExercises(title, back, id, exercises) {
  runQuiz({
    title,
    back,
    questions: shuffle(exercises).map(toQuestion),
    onFinish: ({ pct }) => store.recordLesson(id, pct),
    restart: () => startExercises(title, back, id, exercises),
  });
}

export async function bookReading(n) {
  const u = await getUnit(n);
  const r = u.reading;
  render(`
    <section class="narrow">
      <a href="#/book/${u.key}" class="link-back">← Unit ${u.n}</a>
      <h1 class="page-title" lang="en">📖 ${esc(r.title)}</h1>
      <p class="lead">Leelo con calma. En las preguntas vas a poder volver a mirarlo.</p>
      <div class="card reading" lang="en">${r.text.map((t) => `<p>${esc(t)}</p>`).join('')}</div>
      <div class="row wrap">
        ${canSpeak() ? '<button class="btn" id="listen">🔊 Escuchar el cuento</button>' : ''}
        <button class="btn btn-primary" id="start">Responder ${r.questions.length} preguntas</button>
      </div>
    </section>`);
  $('#listen')?.addEventListener('click', () => speak(r.text.join(' ')));
  const start = () => runQuiz({
    title: r.title,
    back: `#/book/${u.key}`,
    questions: r.questions.map((q) => ({ ...toQuestion(q), passage: r.text, speak: q.answer })),
    onFinish: ({ pct }) => store.recordLesson(r.id, pct),
    restart: start,
  });
  $('#start').onclick = () => { if (canSpeak()) speechSynthesis.cancel(); start(); };
}

function startTest(u) {
  const words = pickWords(u, 6).map((w, i) => wordQuestion(u, w, ['choose', 'sentence', isKids() ? 'choose' : 'write'][i % 3]));
  const grammar = u.grammar.flatMap((g) => shuffle(g.exercises).slice(0, 3).map(toQuestion));
  runQuiz({
    title: `Prueba · Unit ${u.n}`,
    back: `#/book/${u.key}`,
    questions: shuffle([...words, ...grammar]),
    onFinish: ({ pct }) => store.recordLesson(u.testId, pct),
    restart: () => startTest(u),
  });
}

// ---------- Actividades ----------

function startActivity(u, id) {
  const back = `#/book/${u.key}`;
  const a = u.activities;
  const title = ACTIVITIES.find((x) => x.id === id).title;
  const lessonId = activityId(u, id);

  if (id === 'crossword') return crosswordGame(u, lessonId);
  if (id === 'sounds') {
    return tipsView({ back, backLabel: `Unit ${u.n}`, title: `👂 ${a.sounds.title}`, subtitle: 'Sonidos y escritura', tips: a.sounds.tips, count: a.sounds.exercises.length },
      () => startExercises(a.sounds.title, back, lessonId, a.sounds.exercises));
  }

  let questions;
  if (id === 'odd') {
    questions = shuffle(a.odd).map(([options, answer, why]) => ({
      kind: 'choice', prompt: '¿Cuál es la intrusa?', options, answers: [answer], explain: `💡 ${esc(why)}`, speak: answer, review: esc(options.join(' · ')),
    }));
  }
  if (id === 'mistakes') {
    questions = shuffle(a.mistakes).map(([wrong, word, right, why]) => ({
      kind: 'choice',
      keepOrder: true,
      prompt: 'Tocá la palabra que está mal',
      sub: `<span class="wrong-sentence" lang="en">${esc(wrong)}</span>`,
      options: [...new Set(wrong.split(' '))],
      answers: [word],
      explain: `✅ <b lang="en">${esc(right)}</b><br>💡 ${esc(why)}`,
      speak: right,
      review: esc(wrong),
      show: word,
    }));
  }
  if (id === 'letters') {
    questions = pickWords(u, 8, u.words.filter(oneWord)).map((w) => ({
      ...wordQuestion(u, w, 'write'), letterHint: false, sub: `<span class="scrambled">${esc(scramble(w.en))}</span>`,
    }));
  }
  if (id === 'code') {
    questions = pickWords(u, 6, u.words.filter(oneWord)).map((w) => {
      const { code, legend } = encode(w.en);
      return {
        ...wordQuestion(u, w, 'write'),
        emoji: '',
        letterHint: false,
        prompt: 'Descubrí la palabra secreta',
        sub: `<span class="code-word">${code.map((c) => `<b>${c}</b>`).join('')}</span><span class="code-key">${legend.map(([l, c]) => `<span>${c} = ${l}</span>`).join('')}</span>`,
      };
    });
  }
  runQuiz({ title, back, questions, onFinish: ({ pct }) => store.recordLesson(lessonId, pct), restart: () => startActivity(u, id) });
}

function scramble(word) {
  let out = word;
  for (let i = 0; i < 20 && out === word; i++) out = shuffle([...word]).join('');
  return [...out].join(' ');
}

// Clave distinta en cada palabra. La tabla incluye algunas letras de más para que haya que buscar.
function encode(word) {
  const abc = [...'abcdefghijklmnopqrstuvwxyz'];
  const nums = shuffle(abc.map((_, i) => i + 1));
  const map = new Map(abc.map((l, i) => [l, nums[i]]));
  const used = [...new Set(word)];
  const extra = shuffle(abc.filter((l) => !used.includes(l))).slice(0, 4);
  const legend = [...used, ...extra].sort().map((l) => [l, map.get(l)]);
  return { code: [...word].map((l) => map.get(l)), legend };
}

function crosswordGame(u, lessonId) {
  const words = u.words.filter((w) => oneWord(w) && w.en.length <= 10).map((w) => ({ answer: w.en, w }));
  const cw = makeCrossword(words, 7, shuffle);
  const filled = new Map(); // celda -> letra escrita
  const solved = new Set();
  const missed = new Set(); // palabras con algún error o ayuda
  let selected = 0;

  const starts = new Map(cw.entries.map((e) => [e.cells[0], e.number]));
  const active = new Set(cw.entries.flatMap((e) => e.cells));
  const cell = (k) => $(`[data-cell="${k}"]`);
  const clue = (e, i) => `<button class="clue" data-clue="${i}"><b>${e.number} ${e.dx ? '→' : '↓'}</b> <span>${e.w.emoji} ${esc(e.w.es)}</span> <small>(${e.answer.length})</small></button>`;
  let grid = '';
  for (let y = 0; y < cw.height; y++) {
    for (let x = 0; x < cw.width; x++) {
      const k = `${x},${y}`;
      grid += active.has(k)
        ? `<button class="cw-cell" data-cell="${k}" tabindex="-1" aria-hidden="true">${starts.has(k) ? `<i>${starts.get(k)}</i>` : ''}<span></span></button>`
        : '<div></div>';
    }
  }

  render(`
    <section class="quiz">
      <div class="quiz-head">
        <a href="#/book/${u.key}" class="link-back" id="quit">← Salir</a>
        <h1 class="quiz-title">Crucigrama · Unit ${u.n}</h1>
        <div class="counter" id="cw-count">0 / ${cw.entries.length}</div>
      </div>
      <div class="card">
        <div class="cw-grid" style="--cols:${cw.width}">${grid}</div>
        <form id="cw-form" class="cw-form" autocomplete="off">
          <label for="cw-input" id="cw-label"></label>
          <input id="cw-input" class="answer-input" type="text" autocapitalize="off" autocorrect="off" spellcheck="false" placeholder="Escribí la palabra…">
          <div class="row"><button type="button" class="btn" id="cw-hint">💡 Una letra</button><button class="btn btn-primary">Poner</button></div>
        </form>
        <div class="feedback" id="feedback" aria-live="polite"></div>
        <div class="clues">${cw.entries.map(clue).join('')}</div>
      </div>
    </section>`);

  const input = $('#cw-input');
  const leave = () => window.dispatchEvent(new HashChangeEvent('hashchange'));
  const paint = () => {
    const e = cw.entries[selected];
    $$('.cw-cell').forEach((c) => {
      c.classList.toggle('sel', e.cells.includes(c.dataset.cell));
      $('span', c).textContent = filled.get(c.dataset.cell) || '';
    });
    $$('.clue').forEach((c, i) => {
      c.classList.toggle('sel', i === selected);
      c.classList.toggle('done', solved.has(i));
    });
    $('#cw-count').textContent = `${solved.size} / ${cw.entries.length}`;
    $('#cw-label').textContent = `${e.number} ${e.dx ? '→' : '↓'} ${e.w.emoji} ${e.w.es} (${e.answer.length} letras)`;
  };
  const select = (i, focus = true) => {
    selected = i;
    input.value = '';
    input.maxLength = cw.entries[i].answer.length;
    paint();
    if (focus) input.focus({ preventScroll: true });
  };

  const solve = () => {
    const e = cw.entries[selected];
    solved.add(selected);
    e.cells.forEach((k, i) => { filled.set(k, e.answer[i]); cell(k).classList.add('ok'); });
    if (!missed.has(selected)) store.addStars(1);
    store.recordWord(wordKey(u.key, e.w), !missed.has(selected));
    speak(e.answer);
    if (solved.size < cw.entries.length) {
      sfx.ok();
      $('#feedback').innerHTML = `<p class="fb fb-ok">${praise()}</p>`;
      select(cw.entries.findIndex((_, i) => !solved.has(i)));
      return;
    }
    const good = cw.entries.length - missed.size;
    store.recordLesson(lessonId, Math.round((good / cw.entries.length) * 100));
    window.dispatchEvent(new Event('game-finished'));
    confetti();
    sfx.win();
    paint();
    $('#cw-form').hidden = true;
    $('#feedback').innerHTML = `
      <div class="fb fb-ok"><p class="fb-title">¡Completaste el crucigrama! 🎉</p><p>${good} de ${cw.entries.length} sin ayuda ni errores.</p>
      <div class="row"><button class="btn" id="cw-back">Volver</button><button class="btn btn-primary" id="cw-again">Otro crucigrama</button></div></div>`;
    $('#cw-back').onclick = leave;
    $('#cw-again').onclick = () => crosswordGame(u, lessonId);
  };

  $('#quit').onclick = (ev) => { ev.preventDefault(); leave(); };
  $$('.clue').forEach((c, i) => { c.onclick = () => { if (!solved.has(i)) select(i); }; });
  $$('.cw-cell').forEach((c) => {
    c.onclick = () => {
      const options = cw.entries.map((e, i) => i).filter((i) => !solved.has(i) && cw.entries[i].cells.includes(c.dataset.cell));
      if (options.length) select(options[(options.indexOf(selected) + 1) % options.length]);
    };
  });
  $('#cw-hint').onclick = () => {
    const e = cw.entries[selected];
    missed.add(selected);
    const typed = input.value.toLowerCase();
    let n = 0;
    while (n < e.answer.length && typed[n] === e.answer[n]) n++;
    input.value = e.answer.slice(0, n + 1);
    input.focus({ preventScroll: true });
  };
  $('#cw-form').onsubmit = (ev) => {
    ev.preventDefault();
    if (!input.value.trim()) return;
    if (checkAnswer(input.value, [cw.entries[selected].answer])) return solve();
    missed.add(selected);
    sfx.bad();
    input.classList.add('shake');
    setTimeout(() => input.classList.remove('shake'), 400);
    $('#feedback').innerHTML = '<p class="fb-retry">Esa no es. Probá otra vez o pedí una letra.</p>';
  };
  select(0, false);
}
