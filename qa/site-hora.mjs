// QA de hora em hora do site PUBLICADO (bellardiparfum.github.io).
// Confere: páginas do sitemap respondem 200; home e guias abrem sem erro de JS;
// o teste de 30s devolve sugestão; os 10 botões do Mercado Livre têm link de afiliado meli.la;
// nada estoura a largura no celular; abertura animada aparece; questionário completo abre o perfume indicado;
// botão de encomenda do Fakhar mostra o preço e aponta para o WhatsApp da Bellardi (sem abrir o WhatsApp).
// NUNCA abre link de afiliado (seria clique falso), nunca abre o WhatsApp nem compra.
// Saída: placar N/M PASS; falhas em $OUT/falhas.md; exit 1 se algo falhar.
import { chromium, devices } from 'playwright';
import fs from 'node:fs';
const BASE = (process.argv[2] || 'https://bellardiparfum.github.io/').replace(/\/?$/, '/');
const OUT = process.env.OUT || '/tmp/qa'; fs.mkdirSync(OUT, { recursive: true });
let ok = 0, tot = 0; const falhas = [];
const check = (nome, cond, det = '') => { tot++; if (cond) { ok++; console.log('PASS', nome); } else { falhas.push(`- ${nome}${det ? ': ' + det : ''}`); console.log('FAIL', nome, det); } };
const host = new URL(BASE).host;

// 1. sitemap: todas as URLs do próprio site respondem 200
const sm = await (await fetch(BASE + 'sitemap.xml', { cache: 'no-store' })).text();
const urls = [...sm.matchAll(/<loc>([^<]+)<\/loc>/g)].map(m => new URL(m[1])).filter(u => /github\.io$/.test(u.host) || u.host === host).map(u => BASE + u.pathname.replace(/^\//, ''));
check('sitemap tem páginas', urls.length >= 5, `${urls.length} URLs`);
for (const u of urls) { const r = await fetch(u, { cache: 'no-store' }); check(`200 ${new URL(u).pathname}`, r.status === 200, `status ${r.status}`); }

const b = await chromium.launch();
// bloqueia qualquer saída para lojas e afiliados: o teste nunca gera clique
const travar = async ctx => ctx.route(/meli\.la|mercadolivre|mercadolibre|amazon\.|amzn\.|wa\.me|whatsapp\./, r => r.abort());

// 2. home no celular: sem erro de JS, sem rolagem lateral, quiz responde, botões ML com afiliado
const cel = await b.newContext({ ...devices['iPhone 13'] }); await travar(cel);
const p = await cel.newPage(); const erros = [];
p.on('pageerror', e => erros.push(String(e))); p.on('console', m => { if (m.type() === 'error' && !/ERR_FAILED|net::/.test(m.text())) erros.push(m.text()); });
await p.goto(BASE, { waitUntil: 'networkidle' });
check('home sem erro de JS', erros.length === 0, erros.slice(0, 3).join(' | '));
const larg = await p.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
check('home sem rolagem lateral no celular', larg <= 1, `${larg}px a mais`);
const ml = await p.$$eval('a[href*="meli.la"]', as => as.map(a => a.href));
check('botões do Mercado Livre com afiliado', new Set(ml).size >= 10, `${new Set(ml).size} links meli.la distintos`);
check('links ML no formato meli.la/XXXX', ml.every(h => /^https:\/\/meli\.la\/\w{5,10}$/.test(h)));
await p.click('.opts[data-q="p"] button[data-v="F"]'); await p.click('.opts[data-q="e"] button[data-v="doce"]');
const res = await p.locator('#res').innerText();
check('teste de 30s devolve sugestão', res.trim().length > 10 && !/Nada nessa faixa/.test(res), res.slice(0, 60));
await p.screenshot({ path: OUT + '/home-celular.png' });

// 2b. abertura animada: cena com o frasco e as notas em volta
const cena = await p.evaluate(() => ({ tem: !!document.querySelector('#cena'), nome: (document.querySelector('#frasco-nome') || {}).textContent || '', notas: document.querySelectorAll('#notas > *').length }));
check('abertura animada aparece', cena.tem && cena.nome.trim().length > 2 && cena.notas >= 3, `cena ${cena.tem} · nome "${cena.nome}" · ${cena.notas} notas`);

// 2c. questionário completo leva ao perfume indicado, com o motivo no topo da página
for (const [q, v] of [['p','M'],['e','fresco'],['o','200'],['n','frutas'],['m','dia']]) { const bt = p.locator(`.opts[data-q="${q}"] button[data-v="${v}"]`); if (await bt.count()) await bt.click(); }
const go = await p.locator('#res .indic-go').getAttribute('href').catch(() => null);
check('questionário indica um perfume', !!go && /^perfume\/[a-z0-9-]+\/\?/.test(go), String(go));
if (go) {
  const ind = await cel.newPage(); const e3 = []; ind.on('pageerror', e => e3.push(String(e)));
  await ind.goto(BASE + go, { waitUntil: 'networkidle' });
  const txt = await ind.locator('#indicado').innerText().catch(() => '');
  check('página do indicado mostra o motivo', /Você pediu/.test(txt) && e3.length === 0, txt.slice(0, 80) || `erros ${e3.length}`);
  await ind.close();
}

// 2d. encomenda direta do Fakhar Black: preço certo e WhatsApp da Bellardi com o pedido escrito (sem clicar)
const fk = await cel.newPage(); await fk.goto(BASE + 'perfume/fakhar/', { waitUntil: 'networkidle' });
const enc = await fk.evaluate(() => { const a = document.querySelector('.encbtn'); return a ? { t: a.textContent, h: a.href } : null; });
check('botão de encomenda do Fakhar com R$ 235', !!enc && /R\$ 235/.test(enc.t), enc ? enc.t : 'sem botão');
check('encomenda vai ao WhatsApp da Bellardi com o pedido', !!enc && enc.h.startsWith('https://wa.me/5537991972904?text=') && /Fakhar Black/.test(decodeURIComponent(enc.h)), enc ? enc.h.slice(0, 60) : '');
const og = await fk.evaluate(() => ({ t: document.querySelector('meta[property="og:title"]')?.content, i: document.querySelector('meta[property="og:image"]')?.content }));
const ogr = og.i ? await fetch(og.i, { cache: 'no-store' }) : null;
check('prévia do link do Fakhar (título e foto)', !!og.t && !!ogr && ogr.status === 200, `${og.t} · foto ${ogr && ogr.status}`);
await fk.screenshot({ path: OUT + '/fakhar-celular.png' }); await fk.close();

// 3. guias e 1 página de perfume abrem sem erro e sem rolagem lateral
for (const path of ['presente/', 'parecidos/', 'notas/', 'original/', 'perfume/khamrah/']) {
  const e2 = []; const q = await cel.newPage(); q.on('pageerror', e => e2.push(String(e)));
  const r = await q.goto(BASE + path, { waitUntil: 'networkidle' });
  const l = await q.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  check(`/${path} abre ok no celular`, r && r.status() === 200 && e2.length === 0 && l <= 1, `status ${r && r.status()} · erros ${e2.length} · +${l}px`);
  await q.close();
}
await b.close();
console.log(`\n${ok}/${tot} PASS`);
if (falhas.length) { fs.writeFileSync(OUT + '/falhas.md', `**${ok}/${tot} PASS** em ${BASE}\n\n${falhas.join('\n')}\n`); process.exit(1); }
