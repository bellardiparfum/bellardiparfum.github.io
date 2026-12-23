/* Gera uma página por perfume em /perfume/<id>/ a partir dos dados do index.html.
   Uso: node ferramentas/gerar-paginas.js   (rodar depois de mudar a lista de perfumes) */
const fs = require("fs");
const path = require("path");
const ROOT = path.join(__dirname, "..");
const BASE = "https://bellardiparfum.github.io";
const HOJE = "2026-12-11";
const IG = "https://www.instagram.com/bellardiparfum/";
const html = fs.readFileSync(path.join(ROOT, "index.html"), "utf8");
const pick = (start, end) => { const a = html.indexOf(start); const b = html.indexOf(end, a); if (a < 0 || b < 0) throw new Error("não achei " + start); return html.slice(a, b + end.length); };
const code = [
  pick("const itens = [", "\n];"),
  pick("const PUB = {", "};"),
  pick("const LV = [", "];"),
  pick("const esc = s =>", '"&quot;"}[ch]));'),
  pick("function bottle(i){", "\n}"),
  pick("const dots = n =>", '.join("")}</div>`;'),
  "const preco = i => +i.fxr.match(/\\d+/)[0];",
  "return {itens, PUB, LV, esc, bottle, dots, preco};"
].join("\n");
const {itens, PUB, LV, esc, bottle, dots, preco} = new Function(code)();
const PRE_VENDA = new Function(pick("const PRE_VENDA = {", "};") + "\nreturn PRE_VENDA;")();
const ENCOMENDA = new Function(pick("const ENCOMENDA = {", "};") + "\nreturn ENCOMENDA;")();
const byId = Object.fromEntries(itens.map(i => [i.id, i]));
const nome = i => i.mk + " " + i.n;
const TAG = (JSON.parse(fs.readFileSync(path.join(ROOT, "afiliados.json"), "utf8")).amazon || "").trim();
const amz = a => "https://www.amazon.com.br/dp/" + a + (TAG ? "?tag=" + encodeURIComponent(TAG) : "");
const ml = i => "https://lista.mercadolivre.com.br/" + encodeURIComponent(nome(i).toLowerCase().replace(/\s+/g, "-"));
const porMl = i => (preco(i) / parseInt(i.ml)).toFixed(2).replace(".", ",");
const ICON = fs.readFileSync(path.join(ROOT, "index.html"), "utf8").match(/<link rel="icon"[^>]*>/)[0];
const FONTS = '<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>\n<link rel="preload" as="style" href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,500;0,600;1,400;1,500&display=swap" onload="this.onload=null;this.rel=\'stylesheet\'"><noscript><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,500;0,600;1,400;1,500&display=swap"></noscript>';
const LOGO = '<a class="logo" href="../../" aria-label="Bellardi Parfum, início"><span class="mono">B</span><span class="word">BELLARDI</span><span class="sub">Parfum</span></a>';
const TAGJS = `<script>
document.querySelectorAll("[data-fim]").forEach(a=>{const f=a.dataset.fim;if(f&&new Date()>new Date(f+"T23:59:59-03:00"))a.remove();});
fetch("../../afiliados.json",{cache:"no-store"}).then(r=>r.ok?r.json():null).then(j=>{
  const t=j&&typeof j.amazon==="string"&&/^[\\w-]{3,40}$/.test(j.amazon.trim())?j.amazon.trim():"";
  if(t) document.querySelectorAll("a[data-amz]").forEach(a=>{a.href=a.href.split("?")[0]+"?tag="+encodeURIComponent(t);});
}).catch(()=>{});
</script>`;
const FOOT = `<footer>
  <p class="sig">BELLARDI PARFUM</p>
  <p>Curadoria de perfumaria árabe · Divinópolis-MG</p>
  <p class="ig"><a href="${IG}" rel="me noopener" target="_blank">Siga @bellardiparfum no Instagram</a></p>
  <p class="ig"><a href="https://www.tiktok.com/@bellardi.perfume" rel="me noopener" target="_blank">Vídeos no TikTok: @bellardi.perfume</a></p>
  <p><b>Aviso:</b> os links são de afiliado. Se você comprar por eles, a Bellardi ganha uma pequena comissão e você não paga nada a mais. Como associado da Amazon, recebo por compras qualificadas. Preço, frete e garantia são da loja.</p>
  <p>Faixa de preço = referência do varejo online em dez/2026. A ilustração do frasco é própria e não reproduz a embalagem real. As marcas citadas como comparação pertencem aos seus donos; a comparação é a opinião de quem usa, não uma cópia.</p>
</footer>`;

/* Encomenda direta com a Bellardi: botão de WhatsApp com o preço dele, nos perfumes do ENCOMENDA do index.html. */
function encBloco(i) {
  const pr = ENCOMENDA.preco[i.id]; if (!pr) return "";
  const t = "Oi! Vim pela Bellardi Parfum e quero encomendar o " + nome(i) + " " + i.ml + " (" + pr + "), com entrega em mão. Pode me passar o prazo?";
  return `<div class="enc"><a class="encbtn" href="https://wa.me/${ENCOMENDA.wa}?text=${encodeURIComponent(t)}" rel="noopener" target="_blank">Encomendar com a Bellardi · ${esc(pr)}</a><p>Original e lacrado, entregue em mão em ${esc(ENCOMENDA.cidades)}. Pagamento por Pix e prazo combinado no WhatsApp. Prefere comprar você mesmo? Ele também está nas lojas online, pelos botões abaixo.</p></div>`;
}
/* Pré-venda local: botão "Presente pronto" nos perfumes da pré-venda. Some sozinho depois de PRE_VENDA.fim. */
function pvBtn(i) {
  if (!PRE_VENDA.on || !PRE_VENDA.itens.includes(i.a)) return "";
  const pr = PRE_VENDA.preco[i.a] || "";
  const t = "Oi! Vim pela Bellardi Parfum e quero o " + nome(i) + " como presente pronto" + (pr ? " (" + pr + ")" : "") + ", com entrega em mão em " + PRE_VENDA.cidades + ".";
  return `<a class="pvbtn" data-fim="${esc(PRE_VENDA.fim || "")}" href="https://wa.me/${PRE_VENDA.wa}?text=${encodeURIComponent(t)}" rel="noopener" target="_blank">Presente pronto${pr ? " · " + esc(pr) : ""}</a>`;
}
function pagina(i) {
  const n = nome(i);
  const encPr = ENCOMENDA.preco[i.id]; // com encomenda direta, a página não mostra a faixa das lojas
  const titulo = `${n}: notas, fixação${i.lb ? " e com qual perfume parece" : " e para quem é"} · Bellardi Parfum`;
  const desc = `${i.w} Pirâmide olfativa, fixação ${LV[i.fx].toLowerCase()}, projeção ${LV[i.pj].toLowerCase()}, para quem é e ${encPr ? `encomenda com a Bellardi por ${encPr}, entregue em mão em ${ENCOMENDA.cidades}` : `faixa de preço (${i.fxr})`}.`;
  const url = `${BASE}/perfume/${i.id}/`;
  const vale = `Vale para quem procura ${i.fam.toLowerCase()} com fixação ${LV[i.fx].toLowerCase()} e projeção ${LV[i.pj].toLowerCase()}${encPr ? "" : `, na faixa de ${i.fxr} (≈ R$ ${porMl(i)} por ml)`}` +
    (i.lb ? `. Quem usa costuma comparar com o ${i.lb}${i.gp ? `, que custa ${i.gp}` : ""}; não é igual nem cópia, mas segue a mesma linha.` : ".") +
    (i.fx <= 3 ? " Se o que você mais quer é durar o dia inteiro, veja também os parecidos abaixo." : "");
  const faq = [
    i.lb && {q: `O ${n} lembra qual perfume?`, a: `Quem usa costuma comparar com o ${i.lb}. Não é igual nem cópia, mas segue a mesma linha: ${i.w}`},
    {q: `Quanto tempo dura o ${n}?`, a: `A fixação é ${LV[i.fx].toLowerCase()} e a projeção é ${LV[i.pj].toLowerCase()}, segundo a avaliação de quem usa (${i.src}).`},
    {q: `O ${n} é masculino ou feminino?`, a: `${PUB[i.c]}. ${i.quem}`},
    {q: `Quanto custa o ${n}?`, a: encPr ? `Com a Bellardi, o frasco de ${i.ml} sai por ${encPr}, original e lacrado, entregue em mão em ${ENCOMENDA.cidades}. Nas lojas online, confira o preço final na loja.` : `A faixa no varejo online em dezembro de 2026 é de ${i.fxr} pelo frasco de ${i.ml}. Confira o preço final na loja.`}
  ].filter(Boolean);
  const ld = [
    {"@context":"https://schema.org","@type":"BreadcrumbList","itemListElement":[
      {"@type":"ListItem","position":1,"name":"Bellardi Parfum","item":BASE + "/"},
      {"@type":"ListItem","position":2,"name":n,"item":url}]},
    {"@context":"https://schema.org","@type":"FAQPage","mainEntity":faq.map(f => ({"@type":"Question","name":f.q,"acceptedAnswer":{"@type":"Answer","text":f.a}}))}
  ];
  const sim = i.sim.map(k => byId[k]).map(s => `<a href="../${s.id}/">${bottle(s).replace('id="g' + s.id, 'id="s' + s.id).replace('url(#g' + s.id, 'url(#s' + s.id).replace('url(#g' + s.id, 'url(#s' + s.id)}<div><b>${esc(nome(s))}</b><small>${esc(s.fam)} · ${esc(s.fxr)}</small></div></a>`).join("");
  return `<!doctype html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(titulo)}</title>
<meta name="description" content="${esc(desc)}">
<meta property="og:title" content="${esc(n)} · Bellardi Parfum">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:type" content="article">
<meta property="og:url" content="${url}">
<meta property="og:image" content="${url}og.jpg">
<meta property="og:image:width" content="1200"><meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
${ICON}
<link rel="canonical" href="${url}">
${ld.map(x => `<script type="application/ld+json">${JSON.stringify(x)}</script>`).join("\n")}
<meta name="theme-color" content="#07070b">
${FONTS}
<link rel="stylesheet" href="../../estilo.css">
</head>
<body>
<div class="topline"><span class="tl-x">Originais dos Emirados</span><span>Curadoria <b>Bellardi</b> · Divinópolis · MG</span><span class="tl-x">Ficha olfativa em cada perfume</span></div>
<div class="wrap prod">
<header>
  ${LOGO}
  <nav class="crumb" aria-label="Você está em"><a href="../../">Coleção</a> / <span>${esc(i.n)}</span></nav>
</header>
<main>
  <div class="indicado" id="indicado" hidden></div>
  <div class="hero-prod">
    <div class="stage" style="--glow:${i.cor}55">${bottle(i)}<span class="tag fam">${esc(i.fam)}</span><span class="tag pub">${PUB[i.c]}</span><span class="ilu">Imagem ilustrativa</span><a class="real" data-amz href="${amz(i.a)}" rel="sponsored noopener" target="_blank">Ver foto real ↗</a></div>
    <div class="info">
      <div class="mk">${esc(i.mk)}</div>
      <h1>${esc(i.n)} <span class="ml">${esc(i.ml)}</span></h1>
      <p class="why">${esc(i.w)}</p>
      ${i.lb ? `<div class="lb">Lembra <b>${esc(i.lb)}</b>${i.gp ? `<span>, que custa ${esc(i.gp)}</span>` : ""}</div>` : ""}
      <div class="meters">
        <div class="meter"><small>Fixação <b>${LV[i.fx]}</b></small>${dots(i.fx)}</div>
        <div class="meter"><small>Projeção <b>${LV[i.pj]}</b></small>${dots(i.pj)}</div>
      </div>
      <div class="facts"><span>${encPr ? `<b>${esc(encPr)}</b> com a Bellardi` : `<b>${esc(i.fxr)}</b> · ≈ R$ ${porMl(i)}/ml`}</span><span class="proof">${esc(i.v)} avaliações na Amazon${i.fba ? " · enviado pela Amazon" : ""}</span></div>
      ${encBloco(i)}<div class="btns">${pvBtn(i)}<a class="${ENCOMENDA.preco[i.id] ? "" : "amz"}" data-amz href="${amz(i.a)}" rel="sponsored noopener" target="_blank">${ENCOMENDA.preco[i.id] ? "Comprar na Amazon" : "Ver na Amazon"}</a><a href="${i.ml_link || ml(i)}" rel="sponsored noopener" target="_blank">Mercado Livre</a></div>
      <a class="share" href="https://wa.me/?text=${encodeURIComponent(n + (i.lb ? ", o árabe que lembra " + i.lb : "") + ": " + url)}" target="_blank" rel="noopener">Mandar no WhatsApp</a>
    </div>
  </div>
  <section class="blk"><h2>Pirâmide olfativa</h2>
    <div class="pyr"><div><b>Saída · primeiros minutos</b>${esc(i.s)}</div><div><b>Coração · primeiras horas</b>${esc(i.h)}</div><div><b>Fundo · o que fica na pele</b>${esc(i.b)}</div></div>
    <p class="src">Fonte: ${esc(i.src)}.</p>
  </section>
  <section class="blk"><h2>Para quem é e quando usar</h2>
    <dl><dt>Para quem</dt><dd>${esc(i.quem)}</dd><dt>Quando</dt><dd>${esc(i.oc)}</dd><dt>Tamanho</dt><dd>${esc(i.ml)}</dd></dl>
  </section>
  <section class="blk"><h2>Vale a pena?</h2><p>${esc(vale)}</p></section>
  <section class="blk"><h2>Como comprar original</h2>
    <p>Prefira "enviado pela Amazon" ou loja oficial, desconfie de preço muito abaixo dos outros anúncios e peça nota fiscal. <a href="../../original/">Guia completo</a>.</p>
  </section>
  <section class="blk"><h2>Parecidos</h2><div class="res">${sim}</div></section>
  <p class="volta"><a href="../../">← Ver os 10 da coleção</a></p>
</main>
${FOOT}
</div>
${TAGJS}
<script>
/* Vindo do questionário: mostra por que este perfume foi indicado. As respostas ficam só no endereço da página; nada é guardado. */
(function(){
  const r = Object.fromEntries(new URLSearchParams(location.search)); if (!r.e) return;
  const EU = ${JSON.stringify({e:i.e, m:i.m, s:i.s, h:i.h, b:i.b})};
  const NOTA = {baunilha:/baunilha|fava-tonka|praliné|benjoim/, especiarias:/canela|cardamomo|pimenta|noz-moscada|açafrão|gengibre/, cafe:/café/, flores:/rosa|jasmim|flor|orquídea|tuberosa|gardênia|lavanda|gerânio|heliotrópio/, frutas:/frut|maçã|abacaxi|morango|groselha|tâmara|tangerina/, madeiras:/oud|madeira|cedro|sândalo|vetiver|patchouli|couro|bétula/, citricos:/limão|bergamota|tangerina/};
  const p = [];
  if (EU.e.includes(r.e)) p.push("é do estilo " + r.e);
  if (NOTA[r.n]) for (const [k,onde] of [["s","na saída"],["h","no coração"],["b","no fundo"]]) { const hit = EU[k].split(", ").find(x => NOTA[r.n].test(x)); if (hit) { p.push("tem " + hit + " " + onde); break; } }
  if (r.m && EU.m.includes(r.m)) p.push(r.m === "dia" ? "vai bem de dia e no trabalho" : "brilha à noite");
  if (r.o && /^[0-9]+$/.test(r.o) && +r.o < 999) p.push("cabe em até R$ " + r.o);
  const el = document.getElementById("indicado"), sm = document.createElement("small"), t = document.createElement("p"), a = document.createElement("a");
  sm.textContent = "Indicado pra você"; t.textContent = p.length ? "Você pediu e ele " + p.join(", ").replace(/, ([^,]*)$/, " e $1") + "." : "Combina com o que você respondeu.";
  a.href = "../../#qt"; a.textContent = "Refazer ou ver outras opções";
  el.append(sm, t, a); el.hidden = false;
})();
</script>
</body>
</html>
`;
}

for (const i of itens) {
  const dir = path.join(ROOT, "perfume", i.id);
  fs.mkdirSync(dir, {recursive: true});
  fs.writeFileSync(path.join(dir, "index.html"), pagina(i));
}

/* sitemap */
const urls = ["/", "/presente/", "/original/", "/parecidos/", "/notas/", "/fixacao/", "/feminino/", "/masculino/", ...itens.map(i => `/perfume/${i.id}/`)];
fs.writeFileSync(path.join(ROOT, "sitemap.xml"),
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n` +
  urls.map(u => `  <url><loc>${BASE}${u}</loc><lastmod>${HOJE}</lastmod></url>`).join("\n") + `\n</urlset>\n`);
console.log("geradas", itens.length, "páginas");

/* página /parecidos/: árabe que lembra perfume de grife */
{
  const lst = itens.filter(i => i.lb);
  const faq = lst.map(i => ({q: `Qual perfume árabe lembra o ${i.lb}?`, a: `O ${nome(i)}. ${i.w} Faixa de ${i.fxr}${i.gp ? `, contra ${i.gp} do ${i.lb}` : ""}. Não é igual nem cópia: é a opinião de quem usa os dois.`}));
  const url = `${BASE}/parecidos/`;
  const linhas = lst.map(i => `    <a class="par" href="../perfume/${i.id}/">
      <span class="g"><small>Se você gosta de</small><b>${esc(i.lb)}</b>${i.gp ? `<em>${esc(i.gp)}</em>` : ""}</span>
      <span class="seta" aria-hidden="true">→</span>
      <span class="a"><small>experimente</small><b>${esc(nome(i))}</b><em>${esc(i.fxr)}</em></span>
    </a>
    <div class="par-btns btns"><a class="amz" data-amz href="${amz(i.a)}" rel="sponsored noopener" target="_blank">Ver na Amazon</a><a href="${i.ml_link || ml(i)}" rel="sponsored noopener" target="_blank">Mercado Livre</a></div>`).join("\n");
  const out = `<!doctype html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Perfume árabe parecido com Sauvage, Aventus e outros de grife · Bellardi Parfum</title>
<meta name="description" content="Qual árabe lembra o Creed Aventus, o Dior Sauvage Elixir, o Angels' Share e o YSL Y. Lado a lado, com faixa de preço e ficha olfativa.">
<meta property="og:title" content="Árabe que lembra perfume de grife">
<meta property="og:description" content="Aventus, Sauvage Elixir, Angels' Share, YSL Y: o árabe de cada um, lado a lado.">
<meta property="og:type" content="article">
<meta property="og:url" content="${url}">
<meta property="og:image" content="${BASE}/og.jpg">
<meta name="twitter:card" content="summary_large_image">
${ICON}
<link rel="canonical" href="${url}">
<script type="application/ld+json">${JSON.stringify({"@context":"https://schema.org","@type":"FAQPage","mainEntity":faq.map(f => ({"@type":"Question","name":f.q,"acceptedAnswer":{"@type":"Answer","text":f.a}}))})}</script>
<meta name="theme-color" content="#07070b">
${FONTS}
<link rel="stylesheet" href="../estilo.css">
</head>
<body>
<div class="topline"><span class="tl-x">Originais dos Emirados</span><span>Curadoria <b>Bellardi</b> · Divinópolis · MG</span><span class="tl-x">Ficha olfativa em cada perfume</span></div>
<div class="wrap guide guia">
<header>
  ${LOGO.replace('href="../../"', 'href="../"')}
  <p class="kicker">Lembra uma grife?</p>
  <h1>O árabe de cada <em>perfume de grife.</em></h1>
  <p class="lead">Quem usa os dois costuma comparar. Não é igual nem cópia: é a mesma linha de cheiro, por uma fração do preço. Toque para ver a ficha completa.</p>
</header>
<main>
  <div class="pares">
${linhas}
  </div>
  <p class="src">Preço das grifes: Drogasil, Raia e Drogaria São Paulo, 02/12/2026. Faixa dos árabes: varejo online, dez/2026. Onde o preço da grife não aparece, ele não foi conferido.</p>
  <h2>Por que o árabe custa menos?</h2>
  <p>Grande parte do preço de uma grife é marca, campanha e distribuição. As casas dos Emirados, como Lattafa e Armaf, vendem em volume e com menos custo de marketing. A fixação costuma ser alta porque a perfumaria árabe usa concentração forte, mas o cheiro muda de pele para pele.</p>
  <h2>Antes de comprar</h2>
  <p>Confira o vendedor e peça nota fiscal. <a href="../original/">Guia: como saber se é original</a>.</p>
  <p class="volta"><a href="../">← Ver os 10 da coleção</a></p>
</main>
${FOOT}
</div>
${TAGJS.replace("../../afiliados.json", "../afiliados.json")}
</body>
</html>
`;
  fs.mkdirSync(path.join(ROOT, "parecidos"), {recursive: true});
  fs.writeFileSync(path.join(ROOT, "parecidos", "index.html"), out);
}

/* página /notas/: escolher pela nota que você gosta */
{
  const NOTAS = [
    ["baunilha", "Baunilha", "Doce, quente e aconchegante. A nota que mais agrada no Brasil."],
    ["café", "Café", "Torrado e um pouco amargo. Fica elegante à noite."],
    ["canela", "Canela", "Especiada e quente, lembra doce de festa."],
    ["oud", "Oud", "Madeira resinosa e intensa, a assinatura da perfumaria árabe."],
    ["âmbar", "Âmbar", "Quente e envolvente, deixa rastro."],
    ["almíscar", "Almíscar", "Cheiro de pele limpa. Segura o perfume por horas."],
    ["patchouli", "Patchouli", "Terroso e amadeirado, dá profundidade."],
    ["lavanda", "Lavanda", "Fresca e aromática, cara de banho tomado."],
    ["bergamota", "Bergamota", "Cítrica e luminosa, a abertura clássica dos masculinos."],
    ["fava-tonka", "Fava-tonka", "Doce como amêndoa e baunilha, mais seca."],
    ["rosa", "Rosa", "Floral clássico, romântico."],
    ["sândalo", "Sândalo", "Madeira cremosa e macia."]
  ];
  const tem = (i, k) => [i.s, i.h, i.b].join(", ").toLowerCase().includes(k);
  const secoes = NOTAS.map(([k, t, d]) => {
    const l = itens.filter(i => tem(i, k));
    if (!l.length) return "";
    return `  <section class="nota" id="${k}"><h2>${t} <small>${l.length} ${l.length > 1 ? "perfumes" : "perfume"}</small></h2><p>${d}</p>
    <div class="res">${l.map(i => `<a href="../perfume/${i.id}/"><div><b>${esc(nome(i))}</b><small>${esc(i.fam)} · ${PUB[i.c]} · ${esc(i.fxr)}</small></div></a>`).join("")}</div></section>`;
  }).filter(Boolean);
  const indice = NOTAS.filter(([k]) => itens.some(i => tem(i, k))).map(([k, t]) => `<a href="#${k}">${t}</a>`).join("");
  const url = `${BASE}/notas/`;
  const out = `<!doctype html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Perfume árabe por nota: baunilha, café, oud, âmbar e mais · Bellardi Parfum</title>
<meta name="description" content="Escolha o perfume árabe pela nota que você gosta: baunilha, café, canela, oud, âmbar, almíscar, lavanda. Cada nota explicada em uma frase.">
<meta property="og:title" content="Perfume árabe pela nota que você gosta">
<meta property="og:description" content="Baunilha, café, oud, âmbar: escolha pelo cheiro que você já ama.">
<meta property="og:type" content="article">
<meta property="og:url" content="${url}">
<meta property="og:image" content="${BASE}/og.jpg">
<meta name="twitter:card" content="summary_large_image">
${ICON}
<link rel="canonical" href="${url}">
<meta name="theme-color" content="#07070b">
${FONTS}
<link rel="stylesheet" href="../estilo.css">
</head>
<body>
<div class="topline"><span class="tl-x">Originais dos Emirados</span><span>Curadoria <b>Bellardi</b> · Divinópolis · MG</span><span class="tl-x">Ficha olfativa em cada perfume</span></div>
<div class="wrap guide guia">
<header>
  ${LOGO.replace('href="../../"', 'href="../"')}
  <p class="kicker">Pela nota</p>
  <h1>Comece pelo cheiro <em>que você já ama.</em></h1>
  <p class="lead">Gosta de baunilha? De café? Toque na nota e veja os árabes da coleção que a têm na pirâmide.</p>
  <nav class="dupe notas-idx" aria-label="Notas"><div>${indice}</div></nav>
</header>
<main>
${secoes.join("\n")}
  <p class="src">Notas da pirâmide divulgada de cada perfume (fonte em cada ficha). O cheiro muda de pele pra pele.</p>
  <p class="volta"><a href="../">← Ver os 10 da coleção</a></p>
</main>
${FOOT}
</div>
</body>
</html>
`;
  fs.mkdirSync(path.join(ROOT, "notas"), {recursive: true});
  fs.writeFileSync(path.join(ROOT, "notas", "index.html"), out);
}

/* Páginas de busca: /fixacao/ (ranking de fixação), /feminino/ e /masculino/ */
function guia({dir, titulo, desc, kicker, h1, lead, lista, extra = "", faq = [], precoBellardi = false}) {
  const fx = i => precoBellardi && ENCOMENDA.preco[i.id] ? ENCOMENDA.preco[i.id] + " com a Bellardi" : i.fxr;
  const url = `${BASE}/${dir}/`;
  const card = (i, n) => `    <article class="rk" id="${i.id}">
      <span class="pos">${n}</span>
      <div><a href="../perfume/${i.id}/"><b>${esc(nome(i))}</b></a><small>${esc(i.fam)} · ${PUB[i.c]} · ${esc(fx(i))}</small>
      <p>${esc(i.w)}</p>
      <div class="meters"><div class="meter"><small>Fixação <b>${LV[i.fx]}</b></small>${dots(i.fx)}</div><div class="meter"><small>Projeção <b>${LV[i.pj]}</b></small>${dots(i.pj)}</div></div>
      <div class="btns">${pvBtn(i)}<a class="amz" data-amz href="${amz(i.a)}" rel="sponsored noopener" target="_blank">Ver na Amazon</a><a href="${i.ml_link || ml(i)}" rel="sponsored noopener" target="_blank">Mercado Livre</a></div></div>
    </article>`;
  const ld = [{"@context":"https://schema.org","@type":"ItemList","name":h1.replace(/<[^>]+>/g, ""),"itemListElement":lista.map((i, k) => ({"@type":"ListItem","position":k + 1,"name":nome(i),"url":`${BASE}/perfume/${i.id}/`}))}];
  if (faq.length) ld.push({"@context":"https://schema.org","@type":"FAQPage","mainEntity":faq.map(f => ({"@type":"Question","name":f.q,"acceptedAnswer":{"@type":"Answer","text":f.a}}))});
  const out = `<!doctype html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(titulo)}</title>
<meta name="description" content="${esc(desc)}">
<meta property="og:title" content="${esc(titulo.split(" · ")[0])}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:type" content="article">
<meta property="og:url" content="${url}">
<meta property="og:image" content="${BASE}/og.jpg">
<meta name="twitter:card" content="summary_large_image">
${ICON}
<link rel="canonical" href="${url}">
${ld.map(x => `<script type="application/ld+json">${JSON.stringify(x)}</script>`).join("\n")}
<meta name="theme-color" content="#07070b">
${FONTS}
<link rel="stylesheet" href="../estilo.css">
<style>.rk{display:flex;gap:16px;background:var(--card);border:1px solid var(--line);border-radius:4px;padding:16px 18px;margin:12px 0}.rk .pos{font:500 34px/1 var(--serif);color:var(--gold-tx);min-width:30px}.rk b{font:600 22px/1.2 var(--serif)}.rk small{display:block;color:var(--muted);font-size:13.5px;margin-top:2px}.rk p{margin:8px 0}.rk .meters{display:flex;gap:22px;margin:6px 0 10px}.rk a{text-decoration:none}.rk .btns{display:flex;gap:8px;flex-wrap:wrap}.rk .btns a{border:1px solid var(--line);border-radius:999px;padding:9px 16px;min-height:44px;display:inline-flex;align-items:center;font-size:14px}.rk .btns a.amz{background:var(--btn);color:var(--btn-tx);border-color:var(--btn)}</style>
</head>
<body>
<div class="topline"><span class="tl-x">Originais dos Emirados</span><span>Curadoria <b>Bellardi</b> · Divinópolis · MG</span><span class="tl-x">Ficha olfativa em cada perfume</span></div>
<div class="wrap guide guia">
<header>
  ${LOGO.replace('href="../../"', 'href="../"')}
  <p class="kicker">${kicker}</p>
  <h1>${h1}</h1>
  <p class="lead">${lead}</p>
</header>
<main>
${lista.map((i, k) => card(i, k + 1)).join("\n")}
${extra}
  ${faq.length ? `<h2>Perguntas</h2>${faq.map(f => `<details><summary>${esc(f.q)}</summary><p>${esc(f.a)}</p></details>`).join("")}` : ""}
  <p class="src">Fixação e projeção: avaliação de quem usa, com a fonte em cada ficha (Parfumo, Scento, lojas). O cheiro e a duração mudam de pele para pele.</p>
  <p class="volta"><a href="../">← Ver os 10 da coleção</a> · <a href="../#qt">Fazer o teste de 30 s</a></p>
</main>
${FOOT}
</div>
${TAGJS.replace("../../afiliados.json", "../afiliados.json")}
</body>
</html>
`;
  fs.mkdirSync(path.join(ROOT, dir), {recursive: true});
  fs.writeFileSync(path.join(ROOT, dir, "index.html"), out);
}
const porFix = [...itens].sort((a, b) => b.fx - a.fx || b.pj - a.pj);
guia({dir: "fixacao", titulo: "Perfume árabe que dura o dia todo: ranking de fixação · Bellardi Parfum",
  desc: "Os perfumes árabes da coleção em ordem de fixação, com projeção, faixa de preço e fonte da avaliação. E 4 jeitos de fazer o perfume durar mais na pele.",
  kicker: "Ranking de fixação", h1: "O perfume árabe <em>que dura o dia todo.</em>",
  lead: "Os 10 da coleção em ordem de fixação, pela avaliação de quem usa. Fixação é quanto tempo o cheiro fica na pele; projeção é o quanto ele se espalha ao seu redor.",
  lista: porFix,
  extra: `  <h2>Como fazer o perfume durar mais</h2>
  <ol><li>Passe logo depois do banho, com a pele hidratada: pele seca segura menos o perfume.</li><li>Borrife no pescoço, atrás da orelha e no pulso, onde a pele é mais quente.</li><li>Não esfregue os pulsos: só espere secar.</li><li>Guarde o frasco longe do sol e do calor do banheiro.</li></ol>`,
  faq: [{q: "Qual perfume árabe tem a maior fixação?", a: `${porFix.slice(0, 2).map(nome).join(" e ")}, com fixação ${LV[porFix[0].fx].toLowerCase()} na avaliação de quem usa.`},
        {q: "Perfume árabe dura mais que o nacional?", a: "Costuma durar mais porque muitos são EDP (concentração alta) com fundo de baunilha, âmbar, resinas e madeiras, que evaporam devagar. Mas depende do perfume e da pele."}]});
const fem = itens.filter(i => i.c !== "M").sort((a, b) => (a.c === "F" ? 0 : 1) - (b.c === "F" ? 0 : 1) || b.fx - a.fx);
guia({dir: "feminino", titulo: "Perfume árabe feminino: os mais vendidos, do doce ao floral · Bellardi Parfum",
  desc: "Yara, Yara Candy, Sabah Al Ward e os unissex que elas mais usam. Notas, fixação, projeção e faixa de preço de cada um.",
  kicker: "Pra ela", h1: "Perfume árabe <em>feminino.</em>",
  lead: "Os femininos da coleção primeiro, depois os unissex que elas mais usam. Toque no nome para ver a ficha completa.",
  lista: fem,
  faq: [{q: "Qual o perfume árabe feminino mais vendido?", a: "O Lattafa Yara, com mais de 48 mil avaliações na Amazon: orquídea, frutas e baunilha cremosa."},
        {q: "Qual perfume árabe feminino é mais barato?", a: "O Sabah Al Ward, da Al Wataniah, na faixa de " + byId.sabah.fxr + ": flor de laranjeira, cacau e baunilha."}]});
const masc = itens.filter(i => i.c !== "F").sort((a, b) => (a.c === "M" ? 0 : 1) - (b.c === "M" ? 0 : 1) || b.fx - a.fx);
guia({dir: "masculino", precoBellardi: true, titulo: "Perfume árabe masculino: os mais vendidos, do fresco ao marcante · Bellardi Parfum",
  desc: "Asad, Club de Nuit Intense, Fakhar Black e os unissex que eles mais usam. Notas, fixação, projeção e faixa de preço de cada um.",
  kicker: "Pra ele", h1: "Perfume árabe <em>masculino.</em>",
  lead: "Os masculinos da coleção primeiro, depois os unissex que eles mais usam. Toque no nome para ver a ficha completa.",
  lista: masc,
  faq: [{q: "Qual perfume árabe masculino projeta mais?", a: "O Armaf Club de Nuit Intense Man: abacaxi, bétula defumada e almíscar, com projeção muito alta. Duas ou três borrifadas bastam."},
        {q: "Qual perfume árabe masculino usar no trabalho?", a: "O Lattafa Fakhar Black: maçã, lavanda e madeiras, fresco e discreto, bom para o calor."}]});
console.log("guias de busca geradas");
