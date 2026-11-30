// Guarda e devolve as listas compartilhadas. Usa o Redis (Upstash) conectado à Vercel.
// Cada "espaço" é identificado por um código secreto que vai no link (?c=CODIGO).
const U = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
const T = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;

async function pipe(cmds) {
  const r = await fetch(U.replace(/\/$/, '') + '/pipeline', {
    method: 'POST',
    headers: { Authorization: 'Bearer ' + T, 'Content-Type': 'application/json' },
    body: JSON.stringify(cmds)
  });
  if (!r.ok) throw new Error('redis ' + r.status);
  return r.json();
}
function pairs(x) {
  if (!x) return [];
  if (Array.isArray(x)) { const o = []; for (let i = 0; i < x.length; i += 2) o.push([x[i], x[i + 1]]); return o; }
  return Object.entries(x);
}
const s = (v, n) => String(v == null ? '' : v).slice(0, n);
const ID = /^[\w-]{1,40}$/;

function cleanItem(i) {
  if (!i || !ID.test(i.id || '') || !ID.test(i.listId || '')) return null;
  const photo = s(i.photo, 400000);
  return {
    id: i.id, listId: i.listId, name: s(i.name, 300), desc: s(i.desc, 1500), link: s(i.link, 1500),
    price: s(i.price, 20), store: s(i.store, 80), variant: s(i.variant, 120),
    prio: [1, 2, 3].includes(Number(i.prio)) ? Number(i.prio) : 2, notes: s(i.notes, 1000),
    photo: photo.startsWith('data:') ? photo : photo.slice(0, 1500), got: !!i.got, t: Number(i.t) || 0
  };
}
function cleanList(l) {
  if (!l || !ID.test(l.id || '')) return null;
  return { id: l.id, name: s(l.name, 80), emoji: s(l.emoji, 8) || '🎁', t: Number(l.t) || 0, ownerId: s(l.ownerId, 40), ownerName: s(l.ownerName, 40) };
}

module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  if (!U || !T) return res.status(200).json({ error: 'db' });
  const c = String(req.query.c || '');
  if (!/^[A-Za-z0-9]{8,40}$/.test(c)) return res.status(400).json({ error: 'codigo' });
  const kI = 'gifts:' + c + ':items', kL = 'gifts:' + c + ':lists';
  try {
    if (req.method === 'GET') {
      const out = await pipe([['HGETALL', kL], ['HGETALL', kI]]);
      const parse = x => pairs(x && x.result).map(p => { try { return JSON.parse(p[1]); } catch (e) { return null; } }).filter(Boolean);
      return res.status(200).json({ lists: parse(out[0]), items: parse(out[1]) });
    }
    if (req.method !== 'POST') return res.status(405).json({ error: 'metodo' });
    const b = typeof req.body === 'string' ? JSON.parse(req.body) : (req.body || {});
    const cmds = [];
    const putItem = i => { const x = cleanItem(i); if (x) cmds.push(['HSET', kI, x.id, JSON.stringify(x)]); };
    const putList = l => { const x = cleanList(l); if (x) cmds.push(['HSET', kL, x.id, JSON.stringify(x)]); };
    if (b.op === 'putItem') putItem(b.item);
    else if (b.op === 'delItem' && ID.test(b.id || '')) cmds.push(['HDEL', kI, b.id]);
    else if (b.op === 'putList') putList(b.list);
    else if (b.op === 'bulk') { putList(b.list); (b.items || []).slice(0, 300).forEach(putItem); }
    if (cmds.length) await pipe(cmds);
    return res.status(200).json({ ok: true });
  } catch (e) {
    return res.status(200).json({ error: 'erro' });
  }
};
