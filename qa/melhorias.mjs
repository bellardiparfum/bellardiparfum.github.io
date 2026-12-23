// Robô de melhorias do site PUBLICADO: roda 1x por semana e só SUGERE (não muda nada no site).
// Lê os relatórios do Lighthouse (celular) gerados pelo workflow em $OUT/lh-*.json
// e faz checagens próprias: tamanho das imagens, descrição e prévia de cada página,
// perfumes sem encomenda direta. Saída: $OUT/melhorias.md (vira a issue "Ideias de melhoria do site").
import fs from 'node:fs';
const BASE = (process.argv[2] || 'https://bellardiparfum.github.io/').replace(/\/?$/, '/');
const OUT = process.env.OUT || '/tmp/qa';
const linhas = []; const ideias = [];
const nota = x => x == null ? '–' : Math.round(x * 100);

// 1. Lighthouse: notas e as maiores oportunidades por página
const lhs = fs.readdirSync(OUT).filter(f => /^lh-.*\.json$/.test(f));
if (lhs.length) {
  linhas.push('| Página | Velocidade | Acessibilidade | Boas práticas | Busca (SEO) |', '|---|---|---|---|---|');
  for (const f of lhs) {
    const r = JSON.parse(fs.readFileSync(`${OUT}/${f}`, 'utf8')); const c = r.categories || {};
    const pag = new URL(r.finalDisplayedUrl || r.finalUrl || BASE).pathname;
    linhas.push(`| ${pag} | ${nota(c.performance?.score)} | ${nota(c.accessibility?.score)} | ${nota(c['best-practices']?.score)} | ${nota(c.seo?.score)} |`);
    const ops = Object.values(r.audits || {})
      .filter(a => a.score != null && a.score < 0.9 && a.scoreDisplayMode !== 'informative' && a.scoreDisplayMode !== 'notApplicable')
      .sort((a, b) => (b.details?.overallSavingsMs || 0) - (a.details?.overallSavingsMs || 0) || a.score - b.score)
      .slice(0, 4);
    for (const a of ops) ideias.push(`- **${pag}**: ${a.title}${a.details?.overallSavingsMs ? ` (economia de ~${Math.round(a.details.overallSavingsMs)} ms)` : ''}`);
  }
} else linhas.push('_Lighthouse não rodou nesta semana (ver logs)._');

// 2. Checagens próprias nas páginas do sitemap
const sm = await (await fetch(BASE + 'sitemap.xml', { cache: 'no-store' })).text();
const urls = [...sm.matchAll(/<loc>([^<]+)<\/loc>/g)].map(m => BASE + new URL(m[1]).pathname.replace(/^\//, ''));
const imgs = new Set();
for (const u of urls) {
  const h = await (await fetch(u, { cache: 'no-store' })).text(); const pag = new URL(u).pathname;
  const desc = (h.match(/<meta name="description" content="([^"]*)"/) || [])[1] || '';
  if (!desc) ideias.push(`- **${pag}**: falta descrição para o Google.`);
  else if (desc.length > 160) ideias.push(`- **${pag}**: descrição com ${desc.length} letras; o Google corta depois de ~160.`);
  if (!/property="og:image"/.test(h)) ideias.push(`- **${pag}**: sem foto na prévia do link (WhatsApp, Instagram).`);
  for (const m of h.matchAll(/<img[^>]+src="([^"]+)"/g)) imgs.add(new URL(m[1], u).href);
  const semAlt = [...h.matchAll(/<img(?![^>]*\balt=)[^>]*>/g)].length;
  if (semAlt) ideias.push(`- **${pag}**: ${semAlt} imagem(ns) sem texto alternativo.`);
}
for (const i of imgs) {
  if (!i.startsWith(BASE)) continue;
  const r = await fetch(i, { method: 'HEAD', cache: 'no-store' }); const kb = Math.round(+(r.headers.get('content-length') || 0) / 1024);
  if (kb > 200) ideias.push(`- Imagem pesada (${kb} KB): ${new URL(i).pathname}. Comprimir deixa o site mais rápido no 4G.`);
}

// 3. Vendas: quais perfumes ainda não têm encomenda direta (decisão de preço é do JV)
const home = await (await fetch(BASE, { cache: 'no-store' })).text();
const enc = (home.match(/const ENCOMENDA = \{[^}]*preco:\{([^}]*)\}/) || [])[1] || '';
const comPreco = [...enc.matchAll(/"([a-z0-9-]+)"/g)].map(m => m[1]);
const todos = [...new Set([...home.matchAll(/\bid:"([a-z0-9-]+)"/g)].map(m => m[1]))];
const sem = todos.filter(i => !comPreco.includes(i));
if (sem.length) ideias.push(`- Encomenda direta com a Bellardi só em ${comPreco.join(', ') || 'nenhum'}. Sem preço de encomenda ainda: ${sem.join(', ')} (o preço é decisão sua).`);

const hoje = new Date().toLocaleDateString('pt-BR', { timeZone: 'America/Sao_Paulo' });
fs.writeFileSync(`${OUT}/melhorias.md`,
`Atualizado em ${hoje} pelo robô de melhorias. Ele só sugere: nada no site muda sem você.

### Notas no celular (0 a 100)
${linhas.join('\n')}

### Ideias desta semana (${ideias.length})
${ideias.slice(0, 25).join('\n') || '- Nada a melhorar encontrado.'}
`);
console.log(`${ideias.length} ideias`);
