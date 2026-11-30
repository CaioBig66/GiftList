// Manifesto dinâmico: faz o app instalado na tela inicial abrir já na lista compartilhada.
module.exports = (req, res) => {
  const c = String(req.query.c || '');
  if (!/^[A-Za-z0-9]{8,40}$/.test(c)) return res.status(400).end();
  res.setHeader('Content-Type', 'application/manifest+json');
  res.setHeader('Cache-Control', 'no-store');
  res.status(200).send(JSON.stringify({
    name: 'Lista de Presentes', short_name: 'Presentes', start_url: '/?c=' + c, scope: '/',
    display: 'standalone', background_color: '#ffffff', theme_color: '#7c4dff', lang: 'pt-BR',
    icons: [
      { src: '/icon-192.png', sizes: '192x192', type: 'image/png' },
      { src: '/icon-512.png', sizes: '512x512', type: 'image/png' },
      { src: '/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' }
    ]
  }));
};
