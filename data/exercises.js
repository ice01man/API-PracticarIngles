// exercises.js
// Ayudas cortas para escribir ejercicios. Arman el mismo formato que data/lessons.js.

// Elegir: primero la respuesta correcta, después las otras opciones (la app las mezcla).
export const pick = (q, answer, ...others) => ({ type: 'choice', q, options: [answer, ...others], answer });

// Escribir: el espacio se marca con ___ y puede haber más de una respuesta válida.
export const fill = (q, ...answer) => ({ type: 'fill', q, answer });

// Ordenar: las partes van en el orden correcto, separadas con |. Se entregan desordenadas.
export const order = (parts) => {
  const words = parts.split('|');
  const half = Math.ceil(words.length / 2);
  return { type: 'order', words: [...words.slice(half), ...words.slice(0, half)], answer: words.join(' ') };
};
