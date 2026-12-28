// store.js
// Guarda jugadores y progreso en el navegador (localStorage).
// Cada jugador tiene su propio progreso: un chico y un adulto pueden usar la misma compu.

const KEY = 'english-practice-v2';

function load() {
  try {
    const data = JSON.parse(localStorage.getItem(KEY));
    if (data && Array.isArray(data.profiles)) return data;
  } catch { /* sin storage o datos rotos: arrancamos de cero */ }
  return { profiles: [], currentId: null, sound: true };
}

let state = load();

function save() {
  try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* modo privado, etc. */ }
}

const today = () => new Date().toISOString().slice(0, 10);

export const store = {
  get profiles() { return state.profiles; },
  get current() { return state.profiles.find((p) => p.id === state.currentId) || null; },
  get soundOn() { return state.sound !== false; },

  toggleSound() { state.sound = !this.soundOn; save(); return state.sound; },

  createProfile({ name, avatar, level }) {
    const profile = {
      id: Date.now().toString(36),
      name: name.trim().slice(0, 20) || 'Jugador',
      avatar,
      level, // 'kids' | 'adult'
      stars: 0,
      unsent: 0, // estrellas que todavía no se mandaron a la base
      streak: 0,
      lastDay: null,
      verbs: {}, // base -> { box, ok, bad }
      lessons: {}, // id -> mejor porcentaje
      best60: 0,
    };
    state.profiles.push(profile);
    state.currentId = profile.id;
    save();
    return profile;
  },

  selectProfile(id) { state.currentId = id; save(); },
  logout() { state.currentId = null; save(); },

  deleteProfile(id) {
    state.profiles = state.profiles.filter((p) => p.id !== id);
    if (state.currentId === id) state.currentId = null;
    save();
  },

  updateProfile(changes) {
    Object.assign(this.current, changes);
    save();
  },

  // Suma estrellas y actualiza la racha de días seguidos.
  addStars(n) {
    const p = this.current;
    if (!p) return;
    p.unsent = (p.unsent ?? p.stars) + n;
    p.stars += n;
    const t = today();
    if (p.lastDay !== t) {
      const yesterday = new Date(Date.now() - 86400000).toISOString().slice(0, 10);
      p.streak = p.lastDay === yesterday ? p.streak + 1 : 1;
      p.lastDay = t;
    }
    save();
    window.dispatchEvent(new Event('stars'));
  },

  // ---------- Desafíos, monedas y logros (ver rewards.js) ----------
  addCoins(n) {
    const p = this.current;
    if (!p || !n) return;
    p.coins = (p.coins || 0) + n;
    p.unsentCoins = (p.unsentCoins || 0) + n;
    save();
    window.dispatchEvent(new Event('stars'));
  },

  // Cuenta un juego terminado. Devuelve true justo cuando se desbloquea un desafío.
  countGame(every) {
    const p = this.current;
    if (!p) return false;
    const before = p.games || 0;
    p.games = Math.min(every, before + 1);
    save();
    return before < every && p.games >= every;
  },

  finishChallenge(perfect) {
    const p = this.current;
    p.games = 0;
    p.challenges = (p.challenges || 0) + 1;
    if (perfect) p.perfects = (p.perfects || 0) + 1;
    save();
  },

  buyAvatar(avatar, cost) {
    const p = this.current;
    if ((p.coins || 0) < cost) return false;
    p.avatars = [...(p.avatars || []), avatar];
    p.avatar = avatar;
    this.addCoins(-cost);
    return true;
  },

  unlock(id) {
    const p = this.current;
    p.achievements = { ...p.achievements, [id]: today() };
    save();
  },

  // ---------- Puntos de la familia (ver points.js) ----------
  get familyCode() { return state.familyCode || null; },
  setFamilyCode(code) { state.familyCode = code; save(); },

  // Próximo envío de un jugador. Queda anotado hasta confirmarse: si se corta, se repite con el mismo id.
  takeUnsent(id) {
    const p = state.profiles.find((x) => x.id === id);
    if (!p) return null;
    if (!p.sending) {
      const pending = p.unsent ?? p.stars;
      const pendingCoins = p.unsentCoins || 0;
      if (!pending && !pendingCoins) return null;
      const add = Math.min(pending, 5000);
      const coins = Math.max(-5000, Math.min(pendingCoins, 5000));
      p.sending = { id: this.newId(), add, coins };
      p.unsent = pending - add;
      p.unsentCoins = pendingCoins - coins;
      save();
    }
    return { ...p.sending, name: p.name };
  },

  confirmSent(id) {
    const p = state.profiles.find((x) => x.id === id);
    if (p) { delete p.sending; save(); }
  },

  // El total de la base más lo que se ganó mientras tanto. Nunca baja los puntos del dispositivo.
  // Las monedas sí pueden bajar: se gastan. Cada grupo lleva su propia cuenta de monedas.
  applyTotals(totalOf, coinsOf) {
    state.profiles.forEach((p) => {
      p.stars = Math.max(p.stars, totalOf(p.name) + (p.unsent ?? 0) + (p.sending?.add ?? 0));
      p.coins = coinsOf(p.name) + (p.unsentCoins || 0) + (p.sending?.coins || 0);
    });
    save();
  },

  // Sistema de cajas (Leitner): si acertás sube de caja, si errás vuelve a la 1.
  // Caja 4 o más = verbo dominado.
  // Se lleva por separado: 'verbs' (irregulares), 'regular' (escribir la -ed) y 'sounds' (cómo suena la -ed).
  record(group, base, correct) {
    const p = this.current;
    if (!p) return;
    p[group] = p[group] || {};
    const v = p[group][base] || { box: 0, ok: 0, bad: 0 };
    if (correct) { v.ok++; v.box = Math.min(5, v.box + 1); } else { v.bad++; v.box = 1; }
    v.last = today();
    p[group][base] = v;
    save();
  },

  recordVerb(base, correct) { this.record('verbs', base, correct); },

  // Estado de un verbo: 'new' (sin ver), 'review' (falló la última vez), 'learning' o 'done' (dominado)
  status(group, base) {
    const v = this.current?.[group]?.[base];
    if (!v || !v.box) return 'new';
    if (v.box >= 4) return 'done';
    return v.bad > 0 && v.box === 1 ? 'review' : 'learning';
  },

  verbBox(base) { return this.current?.verbs[base]?.box ?? 0; },

  // Palabras de "Mi libro": mismas cajas que los verbos. Caja 3 o más = palabra aprendida.
  recordWord(key, correct) {
    const p = this.current;
    if (!p) return;
    p.words = p.words || {};
    const w = p.words[key] || { box: 0, ok: 0, bad: 0 };
    if (correct) { w.ok++; w.box = Math.min(5, w.box + 1); w.pending = false; } else { w.bad++; w.box = 1; w.pending = true; }
    p.words[key] = w;
    save();
  },

  // Marcada con "Repasar después" en las tarjetas: queda pendiente hasta que la acierte en un juego.
  markPending(key) {
    const p = this.current;
    if (!p) return;
    p.words = p.words || {};
    p.words[key] = { ...(p.words[key] || { box: 0, ok: 0, bad: 0 }), pending: true };
    save();
  },

  word(key) { return this.current?.words?.[key] || null; },

  // Diario: cómo se sintió con cada tema (0 difícil, 1 más o menos, 2 fácil)
  setDiary(key, value) {
    const p = this.current;
    if (!p) return;
    p.diary = { ...p.diary, [key]: value };
    save();
  },

  recordLesson(id, percent) {
    const p = this.current;
    if (!p) return;
    p.lessons[id] = Math.max(p.lessons[id] || 0, percent);
    save();
  },

  recordBest60(score) {
    const p = this.current;
    const isRecord = score > (p.best60 || 0);
    if (isRecord) { p.best60 = score; save(); }
    return isRecord;
  },
};
