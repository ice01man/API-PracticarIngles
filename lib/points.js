// lib/points.js
// Puntos de la familia: guarda solamente "nombre -> puntos" en Redis (Upstash).
//
// Variables de entorno (se cargan en Vercel, nunca en el código):
//   KV_REST_API_URL y KV_REST_API_TOKEN  las agrega sola la integración de Upstash
//   FAMILY_CODE                          código que se escribe una vez en cada dispositivo

import { createHash, timingSafeEqual } from 'crypto';

const KEY = 'puntos';
const MAX_ADD = 5000;

// Suma y devuelve todos los puntos. El id evita sumar dos veces si se repite un envío que ya había llegado.
const SCRIPT = `
if tonumber(ARGV[2]) > 0 and redis.call('SET', KEYS[2], '1', 'NX', 'EX', '604800') then
  redis.call('HINCRBY', KEYS[1], ARGV[1], ARGV[2])
end
return redis.call('HGETALL', KEYS[1])`;

const config = () => ({
  url: process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL,
  token: process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN,
  code: process.env.FAMILY_CODE,
});

const hash = (text) => createHash('sha256').update(text).digest();
const sameCode = (a, b) => timingSafeEqual(hash(a), hash(b));

export const cleanName = (name) => String(name).trim().replace(/\s+/g, ' ').toLowerCase().slice(0, 20);

async function redis(command) {
  const { url, token } = config();
  const res = await fetch(url, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(command),
    signal: AbortSignal.timeout(8000),
  });
  const data = await res.json();
  if (!res.ok || data.error) throw new Error(data.error || `Redis respondió ${res.status}`);
  return data.result;
}

// POST /api/points { code, name, add, id }  -> suma y devuelve { points: { nombre: total } }
// POST /api/points { code }                 -> solo devuelve los puntos
export async function pointsHandler(req, res) {
  res.set('Cache-Control', 'no-store');
  const { url, token, code: familyCode } = config();
  if (!url || !token || !familyCode) return res.status(503).json({ error: 'Falta configurar la base o FAMILY_CODE' });

  const { code, name, add = 0, id } = req.body || {};
  if (typeof code !== 'string' || !sameCode(code.trim(), familyCode.trim())) {
    return res.status(401).json({ error: 'Código incorrecto' });
  }
  if (!Number.isInteger(add) || add < 0 || add > MAX_ADD) return res.status(400).json({ error: 'Puntos inválidos' });
  if (add > 0 && (typeof name !== 'string' || !cleanName(name) || !/^[\w-]{8,64}$/.test(id || ''))) {
    return res.status(400).json({ error: 'Falta el nombre o el id' });
  }

  try {
    const flat = await redis(['EVAL', SCRIPT, '2', KEY, `${KEY}:envio:${id || '-'}`, add ? cleanName(name) : '-', String(add)]);
    const points = {};
    for (let i = 0; i < flat.length; i += 2) points[flat[i]] = Number(flat[i + 1]);
    return res.json({ points });
  } catch (err) {
    console.error('Puntos:', err.message);
    return res.status(502).json({ error: 'No se pudo hablar con la base' });
  }
}
