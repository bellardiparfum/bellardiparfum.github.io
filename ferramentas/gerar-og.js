/* Gera a imagem de compartilhamento (1200x630) de cada perfume em /perfume/<id>/og.jpg.
   Uso: node ferramentas/gerar-og.js  (precisa do Playwright instalado) */
const fs = require("fs"), path = require("path");
const {chromium} = require("playwright");
const ROOT = path.join(__dirname, "..");
const html = fs.readFileSync(path.join(ROOT, "index.html"), "utf8");
const pick = (s, e) => { const a = html.indexOf(s), b = html.indexOf(e, a); return html.slice(a, b + e.length); };
const {itens, PUB, LV, esc, bottle} = new Function([
  pick("const itens = [", "\n];"), pick("const PUB = {", "};"), pick("const LV = [", "];"),
  pick("const esc = s =>", '"&quot;"}[ch]));'), pick("function bottle(i){", "\n}"),
  "return {itens, PUB, LV, esc, bottle};"].join("\n"))();
const card = i => `<!doctype html><html><head><meta charset="utf-8">
<link href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,500;1,500&display=swap" rel="stylesheet"><style>
body{margin:0;width:1200px;height:630px;background:#f6f1e7;font-family:"Cormorant Garamond",serif;color:#1b1713;display:grid;grid-template-columns:520px 1fr}
.st{background:radial-gradient(circle at 50% 70%,${i.cor}66,transparent 62%),#efe6d4;display:grid;place-items:center}
.st svg{height:400px;width:auto;filter:drop-shadow(0 18px 22px #0004)}
.tx{padding:64px 64px 0 60px;display:flex;flex-direction:column;justify-content:center;gap:18px}
.br{font:600 17px system-ui,sans-serif;letter-spacing:.42em;color:#7a5c28}
.mk{font:600 18px system-ui,sans-serif;letter-spacing:.3em;text-transform:uppercase;color:#6b6257}
h1{font-size:${i.n.length > 16 ? 72 : 92}px;line-height:1;margin:0;font-weight:500}
.lb{font-size:36px;font-style:italic;color:#7a5c28;line-height:1.15}
.ft{font:500 21px system-ui,sans-serif;color:#6b6257;border-top:1px solid #e2d7c3;padding-top:18px;margin-top:8px}
</style></head><body><div class="st">${bottle(i)}</div><div class="tx">
<div class="br">BELLARDI PARFUM</div><div class="mk">${esc(i.mk)}</div><h1>${esc(i.n)}</h1>
${i.lb ? `<div class="lb">Lembra ${esc(i.lb)}</div>` : `<div class="lb">${esc(i.fam)}</div>`}
<div class="ft">Fixação ${LV[i.fx].toLowerCase()} · ${PUB[i.c]} · ficha olfativa completa</div></div></body></html>`;
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({viewport: {width: 1200, height: 630}});
  for (const i of itens) {
    await p.setContent(card(i)); await p.evaluate(() => document.fonts.ready);
    await p.screenshot({path: path.join(ROOT, "perfume", i.id, "og.jpg"), type: "jpeg", quality: 82});
  }
  await b.close(); console.log("og geradas", itens.length);
})();
