// Ia știrile din sursele din date/surse.json și scrie date/stiri.json.
//   npm run stiri                            toate sursele
//   npm run stiri -- https://site.ro/feed    doar verifică un flux nou, fără să scrie nimic
import { readFile, writeFile } from 'node:fs/promises';
import { aduna, citesteFlux, decodeaza, pregateste } from './rss.mjs';

const SURSE = new URL('../date/surse.json', import.meta.url);
const STIRI = new URL('../date/stiri.json', import.meta.url);
const MAXIM_OCTETI = 5_000_000;

async function descarca(url) {
  for (let incercare = 1; ; incercare++) {
    try {
      const r = await fetch(url, {
        headers: {
          'User-Agent': 'Mozilla/5.0 (compatible; RSSReader/1.0)',
          Accept: 'application/rss+xml, application/atom+xml, application/xml;q=0.9, */*;q=0.5',
        },
        signal: AbortSignal.timeout(20_000),
      });
      if (!r.ok) throw Object.assign(new Error(`HTTP ${r.status}`), { status: r.status });
      const octeti = new Uint8Array(await r.arrayBuffer());
      if (octeti.length > MAXIM_OCTETI) throw new Error('răspuns prea mare');
      return decodeaza(octeti, r.headers.get('content-type') ?? '');
    } catch (e) {
      const trecator = !e.status || e.status === 429 || e.status >= 500;
      if (!trecator || incercare === 2) throw e;
      await new Promise((gata) => setTimeout(gata, 2000));
    }
  }
}

function mesaj(e) {
  if (e.name === 'TimeoutError') return 'nu a răspuns în 20 de secunde';
  return e.cause?.code ?? e.message;
}

async function iaSursa(sursa, acum) {
  const stare = { nume: sursa.nume, categorie: sursa.categorie, limba: sursa.limba, site: sursa.site, url: sursa.url };
  try {
    const stiri = pregateste(citesteFlux(await descarca(sursa.url)), sursa, acum);
    return { stiri, stare: { ...stare, ok: true, articole: stiri.length } };
  } catch (e) {
    return { stiri: [], stare: { ...stare, ok: false, eroare: mesaj(e) } };
  }
}

async function stirileDinainte() {
  try {
    return JSON.parse(await readFile(STIRI, 'utf8')).stiri;
  } catch {
    return [];
  }
}

/** În GitHub Actions, starea surselor apare direct pe pagina rulării. */
function raporteaza(stari) {
  const bune = stari.filter((s) => s.ok);
  const cazute = stari.filter((s) => !s.ok);
  for (const s of stari) {
    console.log(`${s.ok ? 'ok    ' : 'EROARE'} ${s.categorie.padEnd(7)} ${s.nume}: ${s.ok ? `${s.articole} articole` : s.eroare}  ${s.url}`);
  }
  if (process.env.GITHUB_ACTIONS) {
    console.log(`::notice title=Surse care merg (${bune.length}/${stari.length})::${bune.map((s) => `${s.nume} ${s.articole}`).join(' · ')}`);
    if (cazute.length) {
      console.log(`::warning title=Surse căzute (${cazute.length})::${cazute.map((s) => `${s.url}: ${s.eroare}`).join(' · ')}`);
    }
  }
}

async function verificaFlux(url) {
  const articole = citesteFlux(await descarca(url));
  console.log(`${articole.length} articole citite din ${url}`);
  for (const a of articole.slice(0, 5)) console.log(`- ${a.data.toISOString()}  ${a.titlu}\n  ${a.url}`);
}

async function main() {
  const surse = JSON.parse(await readFile(SURSE, 'utf8'));
  const acum = new Date();
  const rezultate = await Promise.all(surse.map((s) => iaSursa(s, acum)));
  const stari = rezultate.map((r) => r.stare);
  raporteaza(stari);

  if (!stari.some((s) => s.ok)) {
    throw new Error('Nicio sursă nu a răspuns, așa că las știrile vechi neatinse.');
  }

  // O sursă căzută o oră nu trebuie să-și piardă știrile: le păstrăm pe cele de data trecută.
  const cheie = (nume, categorie) => `${nume}|${categorie}`;
  const cazute = new Set(stari.filter((s) => !s.ok).map((s) => cheie(s.nume, s.categorie)));
  const limita = new Date(acum - 7 * 24 * 3_600_000).toISOString();
  const pastrate = (await stirileDinainte()).filter((s) => cazute.has(cheie(s.sursa, s.categorie)) && s.data >= limita);

  const stiri = aduna([...rezultate.flatMap((r) => r.stiri), ...pastrate]);
  await writeFile(STIRI, JSON.stringify({ generat: acum.toISOString(), surse: stari, stiri }, null, 1) + '\n');
  console.log(`\n${stiri.length} știri scrise în date/stiri.json`);
}

const [adresa] = process.argv.slice(2);
await (adresa ? verificaFlux(adresa) : main());
