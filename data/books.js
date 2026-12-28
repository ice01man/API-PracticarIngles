// books.js
// Los libros de "Mi libro", uno por grado. Para sumar un grado: crear su archivo de unidades y agregarlo acá.
// id: prefijo con el que se guarda el progreso. No cambiarlo: se perdería lo que ya practicaron.

import { units as units2, activities as activities2 } from './book-sm2.js';
import { units as units3, activities as activities3 } from './book-starters.js';
import { units as units4 } from './book.js';
import { activities as activities4 } from './book-activities.js';
import { units as units5, activities as activities5 } from './book-pu4.js';
import { units as units6, activities as activities6 } from './book-key.js';

const makeBook = ({ grade, title, id, units, activities, unitName = 'Unit' }) => ({
  grade,
  title,
  units: units.map((u) => ({
    ...u,
    // 4.º fue el primero y sus unidades se guardan sin el grado: "1", "2"... Las demás: "5-1", "5-2"...
    key: grade === '4' ? `${u.n}` : `${grade}-${u.n}`,
    id: `${id}-u${u.n}`,
    label: `${unitName} ${u.n}`,
    words: u.words.map(([en, emoji, es, ex, alt = []]) => ({ en, emoji, es, ex, alt })),
    grammar: u.grammar.map((g, i) => ({ ...g, id: `${id}-u${u.n}-g${i + 1}` })),
    reading: { ...u.reading, id: `${id}-u${u.n}-r` },
    testId: `${id}-u${u.n}-test`,
    activities: activities[u.n],
  })),
});

export const books = [
  makeBook({ grade: '2', title: 'Super Minds 2', id: 'sm2', units: units2, activities: activities2 }),
  makeBook({ grade: '3', title: 'Fun for Starters', id: 'st', units: units3, activities: activities3, unitName: 'Tema' }),
  makeBook({ grade: '4', title: 'Power Up 3', id: 'pu3', units: units4, activities: activities4 }),
  makeBook({ grade: '5', title: 'Power Up 4', id: 'pu4', units: units5, activities: activities5 }),
  makeBook({ grade: '6', title: 'Complete Key for Schools', id: 'key', units: units6, activities: activities6 }),
];
