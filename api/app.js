// Entrega a página do app já com o "manifesto" certo para a lista compartilhada.
// Assim, ao adicionar à Tela de Início, o iPhone guarda o endereço COM o código da lista.
module.exports = async (req, res) => {
  let c = String((req.query && req.query.c) || '');
  if (!c) { try { c = new URL(req.url, 'http://x').searchParams.get('c') || ''; } catch (e) { /* ignora */ } }
  if (!/^[A-Za-z0-9]{8,40}$/.test(c)) {
    res.statusCode = 302; res.setHeader('Location', '/'); return res.end();
  }
  try {
    const host = req.headers['x-forwarded-host'] || req.headers.host;
    const r = await fetch('https://' + host + '/index.html');
    if (!r.ok) throw new Error('index indisponível');
    let html = await r.text();
    html = html.replace(/<link rel="manifest" href="[^"]*">/, '<link rel="manifest" href="/api/manifest?c=' + c + '">');
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.setHeader('Cache-Control', 'no-store');
    return res.status(200).send(html);
  } catch (e) {
    res.statusCode = 302; res.setHeader('Location', '/?c=' + c); return res.end();
  }
};
