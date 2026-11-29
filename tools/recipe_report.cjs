// Ricette le cui calorie (da p/c/f scritti a mano) si discostano di oltre il 20% da quelle dei loro ingredienti CREA.
// Uso: node tools/recipe_report.cjs [soglia, default 0.2]
const { chromium } = require('playwright');
const path = require('path');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage();
  await p.goto('file://' + path.resolve(__dirname, '..', 'index.html')); await p.waitForTimeout(300);
  const th = +(process.argv[2] || .2);
  const rows = await p.evaluate(th => R.filter(r => !r.tags.includes('mia')).map(r => { const x = recipeMacros(r); return { id: r.id, k: r.k, p: r.p, c: r.c, f: r.f, x }; })
    .filter(o => o.x.cov >= .9 && Math.abs(o.x.k - o.k) / o.x.k > th).sort((a, b) => Math.abs(b.x.k - b.k) / b.x.k - Math.abs(a.x.k - a.k) / a.x.k), th);
  rows.forEach(o => console.log(`${Math.round((o.k - o.x.k) / o.x.k * 100)}%\t${o.id}\tscritto ${o.k} (${o.p}/${o.c}/${o.f})\tCREA ${Math.round(o.x.k)} (${Math.round(o.x.p)}/${Math.round(o.x.c)}/${Math.round(o.x.f)})`));
  console.log(rows.length + ' ricette fuori soglia');
  await b.close();
})();
