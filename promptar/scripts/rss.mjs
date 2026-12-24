// Citirea și curățarea fluxurilor RSS/Atom. Doar funcții pure: fără rețea, fără fișiere.
import { createHash } from 'node:crypto';
import { DomUtils, parseDocument } from 'htmlparser2';

/**
 * Art. 94^1 din Legea 8/1996: dintr-o publicație de presă se pot folosi liber doar
 * „extrase foarte scurte, de maximum 120 de caractere”. Nu mări limita fără avocat.
 */
export const LIMITA_EXTRAS = 120;

const ORE = 3_600_000;

/** Textul curat dintr-un fragment care poate conține HTML și entități. */
export function textSimplu(html) {
  const doc = parseDocument(String(html ?? ''));
  return DomUtils.textContent(doc.children).replace(/\s+/g, ' ').trim();
}

/** Taie la limita legală, între cuvinte, cu tot cu „…”. */
export function scurteaza(text, limita = LIMITA_EXTRAS) {
  const caractere = [...text];
  if (caractere.length <= limita) return text;
  const taiat = caractere.slice(0, limita - 1).join('');
  const spatiu = taiat.lastIndexOf(' ');
  const capat = spatiu > limita * 0.6 ? taiat.slice(0, spatiu) : taiat;
  return capat.replace(/[\s,.;:–—-]+$/, '') + '…';
}

/** Descrierile WordPress se termină cu „The post X appeared first on Y”, care nu spune nimic. */
function curataDescrierea(html) {
  return textSimplu(html)
    .replace(/\s*(The post .+ (appeared first on|first appeared on) .+|Articolul .+ apare prima dată în .+)$/i, '')
    .replace(/\s*(\[…\]|\[\.\.\.\]|Read more…?|Citește mai mult.*)$/i, '')
    .trim();
}

// Prescurtările de fus orar pe care Date.parse nu le știe.
const FUSURI = { EET: '+0200', EEST: '+0300', CET: '+0100', CEST: '+0200', BST: '+0100' };

export function citesteData(text) {
  const t = (text ?? '').trim().replace(/\b(EEST|EET|CEST|CET|BST)$/, (f) => FUSURI[f]);
  const ms = Date.parse(t);
  return Number.isNaN(ms) ? null : new Date(ms);
}

/** Aceeași adresă fără parametri de urmărire, ca să recunoaștem articolul din mai multe fluxuri. */
export function adresaCanonica(url) {
  const u = new URL(url);
  u.hash = '';
  for (const p of [...u.searchParams.keys()]) {
    if (/^(utm_|at_|mc_)|^(fbclid|gclid|cmpid|ocid)$/i.test(p)) u.searchParams.delete(p);
  }
  return `${u.host.replace(/^www\./, '')}${u.pathname.replace(/\/$/, '')}${u.search}`;
}

function adresaValida(text) {
  const t = (text ?? '').trim();
  return /^https?:\/\//i.test(t) && URL.canParse(t) ? t : null;
}

/** Primul element cu unul dintre numele date care are conținut. */
function continut(element, ...nume) {
  for (const n of nume) {
    for (const copil of element.children) {
      if (copil.name !== n) continue;
      const text = DomUtils.textContent(copil).trim();
      if (text) return text;
    }
  }
  return '';
}

function adresaArticolului(element) {
  const linkuri = element.children.filter((c) => c.name === 'link');
  // Atom: <link rel="alternate" href="…">
  const atom = linkuri.find((l) => l.attribs?.href && (l.attribs.rel ?? 'alternate') === 'alternate');
  if (atom) return adresaValida(atom.attribs.href);
  // RSS: <link>…</link>, iar dacă lipsește, <guid> când e o adresă
  return adresaValida(continut(element, 'link')) ?? adresaValida(continut(element, 'guid'));
}

/** Articolele dintr-un document RSS 2.0, RSS 1.0 (RDF) sau Atom. */
export function citesteFlux(xml) {
  const doc = parseDocument(xml, { xmlMode: true });
  const radacina = doc.children.find((n) => ['rss', 'feed', 'rdf:RDF'].includes(n.name));
  if (!radacina) throw new Error('răspunsul nu e RSS sau Atom');

  const numeArticol = radacina.name === 'feed' ? 'entry' : 'item';
  return DomUtils.getElementsByTagName(numeArticol, radacina, true)
    .map((el) => ({
      titlu: textSimplu(continut(el, 'title')),
      url: adresaArticolului(el),
      data: citesteData(continut(el, 'pubDate', 'published', 'dc:date', 'updated')),
      descriere: curataDescrierea(continut(el, 'description', 'summary', 'content')),
    }))
    .filter((a) => a.titlu && a.url && a.data);
}

/** Octeții în text, după codarea declarată (unele site-uri nu folosesc UTF-8). */
export function decodeaza(octeti, tipContinut = '') {
  const inceput = new TextDecoder('latin1').decode(octeti.subarray(0, 200));
  const codare =
    /charset=["']?([\w-]+)/i.exec(tipContinut)?.[1] ??
    /<\?xml[^>]*encoding=["']([\w-]+)["']/i.exec(inceput)?.[1] ??
    'utf-8';
  try {
    return new TextDecoder(codare).decode(octeti);
  } catch {
    return new TextDecoder().decode(octeti);
  }
}

const faraDiacritice = (text) => text.normalize('NFD').replace(/\p{M}/gu, '');

/** Reduceri, topuri interne și urări: apar în fluxuri, dar nu sunt știri. */
export function eStire(titlu) {
  return !/\b(percent off|gift guide|gifts? (you|for)|best .*deals|coupon|promo codes?|cele mai citite|cele mai interesante articole|va ureaza|horoscop)\b|% off\b/i.test(
    faraDiacritice(titlu),
  );
}

/**
 * Sursele de AI sunt toate în engleză, așa că știrile românești despre AI vin din celelalte
 * categorii. „AI” se caută cu majuscule: „ai” e și cuvânt românesc.
 */
export function categoria(titlu, sursa) {
  const despreAI =
    /\bAI\b/.test(titlu) ||
    /\b(inteligent\S* artificial\S*|chatgpt|openai|anthropic|claude|gemini|copilot|deepseek|nvidia)\b/i.test(faraDiacritice(titlu));
  return sursa.limba === 'ro' && despreAI ? 'ai' : sursa.categorie;
}

/**
 * Articolele unei surse, în forma publicată. Pentru presă păstrăm doar titlul; extrasul apare
 * numai la instituții și companii, care își publică singure comunicatele.
 */
export function pregateste(articole, sursa, acum, { zile = 7, maxim = 12 } = {}) {
  const limitaVeche = acum.getTime() - (sursa.zile ?? zile) * 24 * ORE;
  return articole
    .filter((a) => a.data.getTime() >= limitaVeche && eStire(a.titlu))
    .sort((a, b) => b.data - a.data)
    .slice(0, maxim)
    .map((a) => {
      const titlu = scurteaza(a.titlu);
      const extras = sursa.presa ? '' : scurteaza(a.descriere);
      return {
        id: createHash('sha1').update(adresaCanonica(a.url)).digest('hex').slice(0, 10),
        titlu,
        url: a.url,
        sursa: sursa.nume,
        categorie: categoria(a.titlu, sursa),
        limba: sursa.limba,
        // Unele fluxuri trimit ora locală fără fus: nu arătăm știri „din viitor”.
        data: new Date(Math.min(a.data.getTime(), acum.getTime())).toISOString(),
        ...(extras && extras !== titlu && { extras }),
      };
    });
}

const CUVINTE_GOALE = new Set(
  `the and for with from into over after that this its are was has have will new how why what says you not can now all more than about
   din pentru care este sunt mai dupa cum cat catre prin spre fost sau ale lui lor intre fata una unui unei cel cea cele cei fara doar inca avea are iar acest aceasta
   video foto analiza interviu`.split(/\s+/),
);

/** Rădăcinile cuvintelor din titlu: primele 5 litere, ca „Rusia” și „Rusiei” sau „ban” și „bans” să se întâlnească. */
export function radacini(titlu) {
  const simplu = faraDiacritice(titlu).toLowerCase();
  const cuvinte = simplu.split(/[^a-z0-9]+/).filter((c) => (c.length > 2 || /\d/.test(c)) && !CUVINTE_GOALE.has(c));
  return new Set(cuvinte.map((c) => c.slice(0, 5)));
}

/**
 * Cât de mult vorbesc două titluri despre același lucru, de la 0 la 1. Cuvintele rare în titlurile
 * zilei („Verbund”) cântăresc mai mult decât cele care apar peste tot („OpenAI”, „România”).
 */
export function comparator(titluri) {
  const frecventa = new Map();
  for (const t of titluri) for (const r of t) frecventa.set(r, (frecventa.get(r) ?? 0) + 1);
  const greutate = (r) => Math.log(1 + titluri.length / (frecventa.get(r) ?? 1)) ** 2;
  const norma = (t) => Math.sqrt([...t].reduce((suma, r) => suma + greutate(r), 0));
  return (a, b) => {
    const comune = [...a].filter((r) => b.has(r));
    if (comune.length < 2) return 0;
    return comune.reduce((suma, r) => suma + greutate(r), 0) / (norma(a) * norma(b));
  };
}

// Ales pe titluri reale: sub 0,3 apar grupări greșite, peste 0,4 se pierd subiecte evidente.
const PRAG_ACELASI_SUBIECT = 0.3;

/** Știrile unei categorii, luate pe rând de la fiecare sursă, ca publicațiile care scriu mult să nu le acopere pe celelalte. */
function echilibreaza(stiri, maxim) {
  const peSurse = Object.values(Object.groupBy(stiri, (s) => s.sursa));
  const alese = stiri.filter((s) => s.altele);
  for (let rand = 0; alese.length < maxim && peSurse.some((s) => s.length > rand); rand++) {
    const urmatoarele = peSurse.flatMap((s) => s[rand] ?? []).filter((s) => !s.altele);
    alese.push(...urmatoarele.slice(0, maxim - alese.length));
  }
  return alese;
}

const dupaData = (a, b) => b.data.localeCompare(a.data);

/**
 * Scoate dublurile și adună sub cel mai nou titlu sursele care scriu despre același subiect în
 * 48 de ore. Câte surse îl acoperă e cel mai bun semn că subiectul contează.
 */
export function aduna(stiri, { maximPeCategorie = 36 } = {}) {
  const unice = [...new Map([...stiri].reverse().map((s) => [s.id, s])).values()].sort(dupaData);
  const titluri = new Map(unice.map((s) => [s, radacini(s.titlu)]));
  const asemanare = comparator([...titluri.values()]);

  const grupuri = [];
  for (const stire of unice) {
    const grup = grupuri.find(
      (g) =>
        Date.parse(g.data) - Date.parse(stire.data) <= 48 * ORE &&
        asemanare(titluri.get(g.cap), titluri.get(stire)) >= PRAG_ACELASI_SUBIECT,
    );
    if (!grup) grupuri.push({ cap: stire, data: stire.data, altele: [] });
    else if (![grup.cap, ...grup.altele].some((s) => s.sursa === stire.sursa)) grup.altele.push(stire);
    else grupuri.push({ cap: stire, data: stire.data, altele: [] });
  }

  const adunate = grupuri.map(({ cap, altele }) =>
    altele.length ? { ...cap, altele: altele.map(({ sursa, url }) => ({ sursa, url })) } : cap,
  );
  return Object.values(Object.groupBy(adunate, (s) => s.categorie))
    .flatMap((s) => echilibreaza(s, maximPeCategorie))
    .sort(dupaData);
}
