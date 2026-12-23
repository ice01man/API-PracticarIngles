// lib/points.js
// Puntos por grupo (familias): guarda solamente "nombre -> puntos" en Redis (Upstash).
//
// Variables de entorno (se cargan en Vercel, nunca en el código):
//   KV_REST_API_URL y KV_REST_API_TOKEN  las agrega sola la integración de Upstash
//   FAMILY_CODE                          código del grupo principal; se escribe una vez en cada dispositivo
//   ADMIN_CODE                           clave privada para crear grupos y ver todas las tablas

import { createHash, randomBytes, timingSafeEqual } from 'crypto';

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
  admin: process.env.ADMIN_CODE,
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

const TABLES = `
local out = {}
for i, key in ipairs(KEYS) do out[i] = redis.call('HGETALL', key) end
return out`;

function toPoints(flat) {
  const points = {};
  for (let i = 0; i < flat.length; i += 2) points[flat[i]] = Number(flat[i + 1]);
  return points;
}

// ---------- Grupos ----------
// El grupo principal usa FAMILY_CODE. Los demás están en Redis: hash "grupos", huella del código -> { name, code }.

const GROUPS = 'grupos';
const MAX_GROUPS = 50;
const LETTERS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // sin 0/O ni 1/I

const plain = (code) => String(code).toUpperCase().replace(/[^A-Z0-9]/g, '');
const groupId = (code) => hash(plain(code)).toString('hex').slice(0, 32);
const pointsKey = (id) => `${KEY}:grupo:${id}`;
const newCode = () => {
  const l = [...randomBytes(10)].map((b) => LETTERS[b % LETTERS.length]).join('');
  return `${l.slice(0, 5)}-${l.slice(5)}`;
};

async function findGroup(code) {
  if (typeof code !== 'string' || !code.trim() || code.length > 60) return null;
  if (sameCode(code.trim(), config().code.trim())) return { key: KEY, name: 'Mi familia' };
  if (plain(code).length !== 10) return null;
  const id = groupId(code);
  const saved = await redis(['HGET', GROUPS, id]);
  return saved ? { key: pointsKey(id), name: JSON.parse(saved).name } : null;
}

// Revisa configuración y código antes de atender el pedido.
const withGroup = (handler) => async (req, res) => {
  res.set('Cache-Control', 'no-store');
  const { url, token, code } = config();
  if (!url || !token || !code) return res.status(503).json({ error: 'Falta configurar la base o FAMILY_CODE' });
  try {
    const group = await findGroup(req.body?.code);
    if (!group) return res.status(401).json({ error: 'Código incorrecto' });
    return await handler(req, res, group);
  } catch (err) {
    console.error('Puntos:', err.message);
    return res.status(502).json({ error: 'No se pudo hablar con la base' });
  }
};

// POST /api/points { code, name, add, id }  -> suma y devuelve { group, points: { nombre: total } }
// POST /api/points { code }                 -> solo devuelve los puntos
export const pointsHandler = withGroup(async (req, res, group) => {
  const { name, add = 0, id } = req.body;
  if (!Number.isInteger(add) || add < 0 || add > MAX_ADD) return res.status(400).json({ error: 'Puntos inválidos' });
  if (add > 0 && (typeof name !== 'string' || !cleanName(name) || !/^[\w-]{8,64}$/.test(id || ''))) {
    return res.status(400).json({ error: 'Falta el nombre o el id' });
  }
  const flat = await redis(['EVAL', SCRIPT, '2', group.key, `${KEY}:envio:${id || '-'}`, add ? cleanName(name) : '-', String(add)]);
  return res.json({ group: group.name, points: toPoints(flat) });
});

// ---------- Administración ----------
// Usa una clave aparte (ADMIN_CODE). El código familiar no sirve para administrar.

const MAX_FAILS = 10; // intentos fallidos por conexión cada 15 minutos

async function adminError(req) {
  const { url, token, code, admin } = config();
  if (!url || !token || !code) return [503, 'Falta configurar la base o FAMILY_CODE'];
  if (!admin || admin.trim().length < 12) return [503, 'Falta ADMIN_CODE en Vercel (12 caracteres o más)'];
  if (sameCode(admin.trim(), code.trim())) return [503, 'ADMIN_CODE tiene que ser distinto de FAMILY_CODE'];
  const who = req.get('x-real-ip') || req.ip || '-';
  const failsKey = `${KEY}:fallos:${hash(who).toString('hex').slice(0, 24)}`;
  if (Number(await redis(['GET', failsKey])) >= MAX_FAILS) return [429, 'Demasiados intentos. Probá de nuevo en 15 minutos.'];
  const given = req.body?.admin;
  if (typeof given === 'string' && given.length <= 200 && sameCode(given.trim(), admin.trim())) return null;
  await redis(['EVAL', "local n = redis.call('INCR', KEYS[1]) if n == 1 then redis.call('EXPIRE', KEYS[1], 900) end return n", '1', failsKey]);
  return [401, 'La clave no es correcta.'];
}

// POST /api/groups { admin }                    -> todos los grupos con sus puntos
// POST /api/groups { admin, create: "nombre" }  -> crea un grupo con código nuevo
// POST /api/groups { admin, remove: "código" }  -> borra el grupo y sus puntos
export async function groupsHandler(req, res) {
  res.set('Cache-Control', 'no-store');
  try {
    const denied = await adminError(req);
    if (denied) return res.status(denied[0]).json({ error: denied[1] });

    const { create, remove } = req.body;
    const list = async () => (await redis(['HVALS', GROUPS])).map((g) => JSON.parse(g)).sort((a, b) => a.name.localeCompare(b.name));

    if (create !== undefined) {
      const name = String(create).trim().replace(/\s+/g, ' ').slice(0, 30);
      if (!name) return res.status(400).json({ error: 'Falta el nombre del grupo' });
      const groups = await list();
      if (groups.length >= MAX_GROUPS) return res.status(400).json({ error: 'Llegaste al máximo de grupos' });
      if (groups.some((g) => g.name.toLowerCase() === name.toLowerCase())) return res.status(400).json({ error: 'Ya hay un grupo con ese nombre' });
      const code = newCode();
      await redis(['HSET', GROUPS, groupId(code), JSON.stringify({ name, code })]);
    }
    if (remove !== undefined) {
      const id = groupId(remove);
      await redis(['HDEL', GROUPS, id]);
      await redis(['DEL', pointsKey(id)]);
    }

    const groups = [{ name: 'Mi familia', main: true }, ...await list()];
    const keys = groups.map((g) => (g.main ? KEY : pointsKey(groupId(g.code))));
    const tables = await redis(['EVAL', TABLES, String(keys.length), ...keys]);
    groups.forEach((g, i) => { g.points = toPoints(tables[i]); });
    return res.json({ groups });
  } catch (err) {
    console.error('Grupos:', err.message);
    return res.status(502).json({ error: 'No se pudo hablar con la base' });
  }
}
