// crossword.js
// Arma un crucigrama con una lista de palabras. Función pura (sin pantalla).

const key = (x, y) => `${x},${y}`;

function build(words) {
  const cells = new Map(); // "x,y" -> letra
  const placed = [];

  const fits = (word, x, y, dx, dy) => {
    let crosses = 0;
    if (cells.has(key(x - dx, y - dy)) || cells.has(key(x + dx * word.length, y + dy * word.length))) return 0;
    for (let i = 0; i < word.length; i++) {
      const cx = x + dx * i;
      const cy = y + dy * i;
      const there = cells.get(key(cx, cy));
      if (there) {
        if (there !== word[i]) return 0;
        crosses++;
      } else if (cells.has(key(cx + dy, cy + dx)) || cells.has(key(cx - dy, cy - dx))) return 0;
    }
    return crosses;
  };

  const put = (entry, x, y, dx, dy) => {
    [...entry.answer].forEach((ch, i) => cells.set(key(x + dx * i, y + dy * i), ch));
    placed.push({ ...entry, x, y, dx, dy });
  };

  for (const entry of words) {
    if (!placed.length) { put(entry, 0, 0, 1, 0); continue; }
    let best = null;
    for (const [k, ch] of cells) {
      const [cx, cy] = k.split(',').map(Number);
      [...entry.answer].forEach((c, i) => {
        if (c !== ch) return;
        for (const [dx, dy] of [[1, 0], [0, 1]]) {
          const x = cx - dx * i;
          const y = cy - dy * i;
          const crosses = fits(entry.answer, x, y, dx, dy);
          if (!crosses) continue;
          // Preferimos más cruces y una grilla compacta y angosta (para el celular)
          const xs = [...placed.flatMap((p) => [p.x, p.x + p.dx * (p.answer.length - 1)]), x, x + dx * (entry.answer.length - 1)];
          const ys = [...placed.flatMap((p) => [p.y, p.y + p.dy * (p.answer.length - 1)]), y, y + dy * (entry.answer.length - 1)];
          const w = Math.max(...xs) - Math.min(...xs) + 1;
          const h = Math.max(...ys) - Math.min(...ys) + 1;
          if (w > 11 || h > 13) continue;
          const score = crosses * 10 - w * 1.5 - h;
          if (!best || score > best.score) best = { score, x, y, dx, dy };
        }
      });
    }
    if (best) put(entry, best.x, best.y, best.dx, best.dy);
  }
  return placed;
}

// words: [{ answer, ... }]. Devuelve { width, height, entries } con número, posición y dirección.
export function makeCrossword(words, max = 7, shuffle = (l) => l) {
  let best = [];
  for (let t = 0; t < 25 && best.length < max; t++) {
    const list = shuffle(words).slice(0, max + 3).sort((a, b) => b.answer.length - a.answer.length);
    const placed = build(list).slice(0, max);
    if (placed.length > best.length) best = placed;
  }
  const minX = Math.min(...best.map((p) => p.x));
  const minY = Math.min(...best.map((p) => p.y));
  const entries = best.map((p) => ({ ...p, x: p.x - minX, y: p.y - minY }))
    .sort((a, b) => a.y - b.y || a.x - b.x);
  const numbers = new Map();
  entries.forEach((e) => {
    const k = key(e.x, e.y);
    if (!numbers.has(k)) numbers.set(k, numbers.size + 1);
    e.number = numbers.get(k);
    e.cells = [...e.answer].map((_, i) => key(e.x + e.dx * i, e.y + e.dy * i));
  });
  const all = entries.flatMap((e) => e.cells.map((c) => c.split(',').map(Number)));
  return {
    width: Math.max(...all.map((c) => c[0])) + 1,
    height: Math.max(...all.map((c) => c[1])) + 1,
    entries,
  };
}
