// QA de hora em hora do site PUBLICADO (bellardiparfum.github.io).
// Confere: páginas do sitemap respondem 200; home e guias abrem sem erro de JS;
// o teste de 30s devolve sugestão; os 10 botões do Mercado Livre têm link de afiliado meli.la;
// nada estoura a largura no celular. NUNCA abre link de afiliado (seria clique falso) nem compra.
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
const travar = async ctx => ctx.route(/meli\.la|mercadolivre|mercadolibre|amazon\.|amzn\./, r => r.abort());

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
