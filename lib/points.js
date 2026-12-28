// lib/points.js
// Puntos por grupo (familias) en Redis (Upstash): nombre -> puntos, nombre -> monedas, premios y canjes.
//
// Variables de entorno (se cargan en Vercel, nunca en el código):
//   KV_REST_API_URL y KV_REST_API_TOKEN  las agrega sola la integración de Upstash
//   FAMILY_CODE                          código del grupo principal; se escribe una vez en cada dispositivo
//   ADMIN_CODE                           clave privada para crear grupos y ver todas las tablas

import { createHash, randomBytes, timingSafeEqual } from 'crypto';

const KEY = 'puntos';
const MAX_ADD = 5000;

// Suma y devuelve todos los puntos y monedas. El id evita sumar dos veces si se repite un envío que ya había llegado.
// Las monedas pueden ser negativas (cuando se gastan en un avatar).
const SCRIPT = `
if (ARGV[2] ~= '0' or ARGV[3] ~= '0') and redis.call('SET', KEYS[2], '1', 'NX', 'EX', '604800') then
  if ARGV[2] ~= '0' then redis.call('HINCRBY', KEYS[1], ARGV[1], ARGV[2]) end
  if ARGV[3] ~= '0' then redis.call('HINCRBY', KEYS[3], ARGV[1], ARGV[3]) end
end
return { redis.call('HGETALL', KEYS[1]), redis.call('HGETALL', KEYS[3]) }`;

// Cada grupo tiene, además de sus puntos: monedas, premios y canjes.
const coinsKey = (key) => `${key}:monedas`;
const prizesKey = (key) => `${key}:premios`;
const redeemsKey = (key) => `${key}:canjes`;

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

// POST /api/points { code, name, add, coins, id }  -> suma y devuelve { group, points, coins } ({ nombre: total })
// POST /api/points { code }                 -> solo devuelve los puntos
export const pointsHandler = withGroup(async (req, res, group) => {
  const { name, add = 0, coins = 0, id } = req.body;
  if (!Number.isInteger(add) || add < 0 || add > MAX_ADD || !Number.isInteger(coins) || Math.abs(coins) > MAX_ADD) return res.status(400).json({ error: 'Puntos inválidos' });
  if ((add || coins) && (typeof name !== 'string' || !cleanName(name) || !/^[\w-]{8,64}$/.test(id || ''))) {
    return res.status(400).json({ error: 'Falta el nombre o el id' });
  }
  const [points, wallet] = await redis(['EVAL', SCRIPT, '3', group.key, `${KEY}:envio:${id || '-'}`, coinsKey(group.key),
    add || coins ? cleanName(name) : '-', String(add), String(coins)]);
  return res.json({ group: group.name, points: toPoints(points), coins: toPoints(wallet) });
});

// ---------- Premios ----------
// Los carga el administrador. El jugador los pide con sus monedas y el administrador los marca como entregados.

const MAX_PRIZES = 20;
const MAX_WAITING = 50;
const KEEP_DELIVERED = 30;

const REDEEM = `
if redis.call('HEXISTS', KEYS[2], ARGV[2]) == 1 then return 'ok' end
if tonumber(redis.call('HGET', KEYS[1], ARGV[1]) or '0') < tonumber(ARGV[3]) then return 'poor' end
redis.call('HINCRBY', KEYS[1], ARGV[1], '-' .. ARGV[3])
redis.call('HSET', KEYS[2], ARGV[2], ARGV[4])
return 'ok'`;

// Devuelve las monedas una sola vez, aunque se toque dos veces.
const REFUND = `
if redis.call('HDEL', KEYS[2], ARGV[2]) == 1 then redis.call('HINCRBY', KEYS[1], ARGV[1], ARGV[3]) end
return 'ok'`;

const readPrizes = async (key) => (await redis(['HVALS', prizesKey(key)])).map((x) => JSON.parse(x)).sort((a, b) => a.cost - b.cost);
const readRedeems = async (key) => (await redis(['HVALS', redeemsKey(key)])).map((x) => JSON.parse(x)).sort((a, b) => b.date.localeCompare(a.date));

// POST /api/prizes { code, name }              -> premios del grupo y pedidos de ese jugador
// POST /api/prizes { code, name, redeem, id }  -> canjea el premio "redeem"
export const prizesHandler = withGroup(async (req, res, group) => {
  const { redeem, id } = req.body;
  const name = typeof req.body.name === 'string' ? cleanName(req.body.name) : '';
  if (!name) return res.status(400).json({ error: 'Falta el nombre' });
  if (redeem !== undefined) {
    if (!/^[\w-]{8,64}$/.test(id || '')) return res.status(400).json({ error: 'Falta el id' });
    const prize = (await readPrizes(group.key)).find((p) => p.id === redeem);
    if (!prize) return res.status(400).json({ error: 'Ese premio ya no está.' });
    if ((await readRedeems(group.key)).filter((r) => !r.done).length >= MAX_WAITING) return res.status(400).json({ error: 'Hay muchos premios esperando. Pedile a un adulto que los revise.' });
    const order = { id, name, title: prize.title, emoji: prize.emoji, cost: prize.cost, date: new Date().toISOString(), done: false };
    const result = await redis(['EVAL', REDEEM, '2', coinsKey(group.key), redeemsKey(group.key), name, id, String(prize.cost), JSON.stringify(order)]);
    if (result === 'poor') return res.status(400).json({ error: 'Todavía no te alcanzan las monedas.' });
  }
  const [prizes, redeems] = await Promise.all([readPrizes(group.key), readRedeems(group.key)]);
  return res.json({ prizes, redeems: redeems.filter((r) => r.name === name).slice(0, 15) });
});

// Cambios del administrador sobre los premios de un grupo. Devuelve un texto si algo está mal.
async function managePrizes(key, { addPrize, removePrize, deliver, refund }) {
  if (addPrize) {
    const title = String(addPrize.title ?? '').trim().replace(/\s+/g, ' ').slice(0, 40);
    const emoji = [...String(addPrize.emoji ?? '').trim()].slice(0, 7).join('') || '🎁';
    const cost = Number(addPrize.cost);
    if (!title) return 'Falta el nombre del premio';
    if (!Number.isInteger(cost) || cost < 1 || cost > MAX_ADD) return 'El precio tiene que ser un número entero desde 1';
    if ((await readPrizes(key)).length >= MAX_PRIZES) return `El máximo es de ${MAX_PRIZES} premios`;
    const id = randomBytes(6).toString('hex');
    await redis(['HSET', prizesKey(key), id, JSON.stringify({ id, title, emoji, cost })]);
  }
  if (removePrize) await redis(['HDEL', prizesKey(key), String(removePrize)]);
  if (deliver || refund) {
    const all = await readRedeems(key);
    const order = all.find((r) => r.id === (deliver || refund) && !r.done);
    if (order && deliver) {
      await redis(['HSET', redeemsKey(key), order.id, JSON.stringify({ ...order, done: true })]);
      const old = all.filter((r) => r.done).slice(KEEP_DELIVERED - 1).map((r) => r.id);
      if (old.length) await redis(['HDEL', redeemsKey(key), ...old]);
    }
    if (order && refund) await redis(['EVAL', REFUND, '2', coinsKey(key), redeemsKey(key), order.name, order.id, String(order.cost)]);
  }
  return null;
}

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
// POST /api/groups { admin, remove: "código" }  -> borra el grupo y todo lo suyo
// POST /api/groups { admin, group: id, addPrize | removePrize | deliver | refund }  -> premios de un grupo
export async function groupsHandler(req, res) {
  res.set('Cache-Control', 'no-store');
  try {
    const denied = await adminError(req);
    if (denied) return res.status(denied[0]).json({ error: denied[1] });

    const { create, remove, group } = req.body;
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
      const key = pointsKey(id);
      await redis(['DEL', key, coinsKey(key), prizesKey(key), redeemsKey(key)]);
    }
    if (group !== undefined) {
      const exists = group === 'main' || (/^[a-f0-9]{32}$/.test(group) && await redis(['HEXISTS', GROUPS, group]));
      if (!exists) return res.status(400).json({ error: 'Ese grupo no existe' });
      const problem = await managePrizes(group === 'main' ? KEY : pointsKey(group), req.body);
      if (problem) return res.status(400).json({ error: problem });
    }

    const groups = [{ id: 'main', name: 'Mi familia', main: true }, ...(await list()).map((g) => ({ ...g, id: groupId(g.code) }))];
    const keys = groups.flatMap((g) => {
      const key = g.main ? KEY : pointsKey(g.id);
      return [key, coinsKey(key), prizesKey(key), redeemsKey(key)];
    });
    const tables = await redis(['EVAL', TABLES, String(keys.length), ...keys]);
    const values = (flat) => flat.filter((_, i) => i % 2).map((x) => JSON.parse(x));
    groups.forEach((g, i) => {
      const [points, coins, prizes, redeems] = tables.slice(i * 4, i * 4 + 4);
      g.points = toPoints(points);
      g.coins = toPoints(coins);
      g.prizes = values(prizes).sort((a, b) => a.cost - b.cost);
      g.redeems = values(redeems).sort((a, b) => b.date.localeCompare(a.date));
    });
    return res.json({ groups });
  } catch (err) {
    console.error('Grupos:', err.message);
    return res.status(502).json({ error: 'No se pudo hablar con la base' });
  }
}
