// Elenca i cibi del calcolatore la cui energia cambia di più rispetto al valore scritto a mano (k0) con i valori CREA.
// Uso: node tools/kcal_report.cjs [soglia, default 0.25]
const { chromium } = require('playwright');
const path = require('path');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage();
  await p.goto('file://' + path.resolve(__dirname, '..', 'index.html')); await p.waitForTimeout(300);
  const th = +(process.argv[2] || .25);
  const rows = await p.evaluate(th => FOODS.filter(f => f.crea && f.k0).map(f => ({ n: f.n, k0: f.k0, k: f.k, d: Math.abs(f.k - f.k0) / Math.max(f.k, f.k0, 1), m: JSON.stringify(FOOD_CREA[f.n]) }))
    .filter(r => r.d > th).sort((a, b) => b.d - a.d), th);
  const notCrea = await p.evaluate(() => FOODS.filter(f => !f.crea && !f.prod && !f.mine).map(f => f.n));
  rows.forEach(r => console.log(`${Math.round(r.d * 100)}%\t${r.k0} → ${r.k}\t${r.n}\t${r.m}`));
  console.log(`\n${rows.length} cibi oltre ${th * 100}%; senza tabella (${notCrea.length}): ${notCrea.join(', ')}`);
  await b.close();
})();
